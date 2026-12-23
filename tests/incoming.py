"""Real AI deployments, responses, and incoming damage on mobile and desktop."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    url = f"http://127.0.0.1:{server.server_port}/"
    for width, height, spell, expected in [(360, 690, "fireball", 6), (1280, 800, "arc", 3)]:
        page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True,
                                is_mobile=width < 800, reduced_motion="reduce" if width < 800 else "no-preference")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        page.evaluate("""async spell => {
          const c = await import("./commission.mjs");
          const run = c.beginRun("reclaim", () => .99);
          c.faceOpponent(run, c.routes(run)[0]);
          const g = run.duel;
          g.active = 1;
          g.phase = "deploy";
          g.turn = 8;
          const [p,q] = g.players;
          p.hp = 6;
          p.mana = 3;
          p.hand = ["runner", "void", "luminous"].map(id => ({id, uid: ++g.seq}));
          q.hand = [{id:spell, uid:++g.seq}];
          q.mana = 8;
          q.affinities = ["Fire","Lightning"];
          localStorage.setItem(c.SAVE_KEY, c.serializeRun(run));
        }""", spell)
        page.reload()
        page.tap('nav [data-value=commission]')
        page.tap('[data-action=gc-resume]')
        reveal = page.locator(f".field-card-reveal[data-source=rival][data-card={spell}]")
        assert f"{expected} damage" in reveal.inner_text()
        assert ("Lethal" in reveal.inner_text()) == (spell == "fireball")
        banner = page.locator('.incoming-hit .arena-message[role=alert]')
        assert f"Workshop · {expected} damage" in banner.inner_text()
        assert ("Lethal" in banner.inner_text()) == (spell == "fireball")
        assert page.locator('.incoming-hit .hand-card:not(.inspect-only)').count() == 2
        assert page.locator('.viewer-side .workshop.interrupt-target').count() == 1
        assert banner.evaluate("el => el.scrollWidth <= el.clientWidth")
        if spell == "fireball":
            page.tap('.hand-card[aria-label^="Void Screen"]')
            assert "Fireball" in page.inner_text(".interrupt-context.danger")
            page.tap('#battle-action [data-action=cast]')
            counter = page.locator('.field-card-reveal[data-source=friendly][data-card=void]')
            assert "INTERRUPT" in counter.inner_text()
            stopped = page.locator('.field-card-reveal.stopped[data-card=fireball]')
            assert "CANCELED" in stopped.inner_text()
        else:
            page.tap('[data-action=pass]')
            page.wait_for_selector('.effect-lightning')
        page.wait_for_selector('#app:not([inert]) .battlefield-screen:not(.incoming-hit)')
        hp = page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.players[0].hp")
        assert hp == (6 if spell == "fireball" else 3), hp
        assert not errors, errors
        page.close()

    # An Interrupt Unit played in Post-Attack Deployment can be canceled
    # before it enters play or performs its On Deploy effect.
    page = browser.new_page(viewport=dict(width=360, height=690), has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(url)
    page.evaluate("""async () => {
      const c = await import("./commission.mjs");
      const run = c.beginRun("reclaim", () => .99);
      c.faceOpponent(run, c.routes(run)[0]);
      const g = run.duel;
      g.active = 1;
      g.phase = "post-deploy";
      g.turn = 8;
      const [p,q] = g.players;
      p.mana = 3;
      p.hand = ["runner", "void"].map(id => ({id, uid: ++g.seq}));
      q.hp = 8;
      q.mana = 8;
      q.affinities = ["Light"];
      q.config = {reinforce: 0, modules: []};
      q.hand = [{id:"celestine", uid: ++g.seq}];
      localStorage.setItem(c.SAVE_KEY, c.serializeRun(run));
    }""")
    page.reload()
    page.tap("nav [data-value=commission]")
    page.tap("[data-action=gc-resume]")
    page.wait_for_selector("#app:not([inert]) [data-action=pass]:enabled")
    assert page.inner_text("#phase-title") == "Unit Response"
    prompt = page.locator('#app > .match-dialogue p[role="status"]')
    assert prompt.is_visible()
    assert "Before Sister Celestine resolves" in prompt.inner_text()
    assert page.locator(".hand-card:not(.inspect-only)").count() == 1
    state = "JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel"
    assert page.evaluate(f"{state}.players[1].board.length") == 0
    assert page.evaluate(f"{state}.players[1].hp") == 8
    page.tap('.hand-card[aria-label^="Void Screen"]')
    page.tap("#battle-action [data-action=cast]")
    page.wait_for_function(f"{state}.log.some(event => event.text === 'Sister Celestine is canceled.')")
    assert page.evaluate(f"{state}.players[1].hp") == 8
    assert page.evaluate(f"{state}.players[1].discard.some(card => card.id === 'celestine')")
    assert not errors, errors
    page.close()
    browser.close()
    server.shutdown()
