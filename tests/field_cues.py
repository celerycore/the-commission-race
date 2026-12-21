"""Check real recovery, combat and Item replays on both mobile and desktop."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    url = f"http://127.0.0.1:{server.server_port}/"
    for width, height in [(360, 690), (1280, 800), (844, 390)]:
        page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True,
                                is_mobile=width < 900, reduced_motion="reduce" if height < 400 else "no-preference")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(16000)
        page.add_init_script("Math.random = () => 0.58")  # D6 face four
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)

        def resume(phase):
            page.evaluate("""async phase => {
              const c = await import("./commission.mjs");
              const run = c.beginRun("rush");
              c.faceOpponent(run, c.routes(run)[0]);
              const g = run.duel;
              g.active = 0;
              g.phase = phase;
              g.turn = 5;
              const [p,q] = g.players;
              p.hand = [];
              q.hand = [];
              p.mana = q.mana = 0;
              const unit = (id, extra) => ({id,uid:++g.seq,hp:5,ward:0,boost:0,items:[],fresh:false,exhausted:false,...extra});
              if (phase === "post-deploy") {
                p.board = [unit("automaton",{sleepTurns:2}),unit("clayguard",{burnTurns:0,hp:2}),unit("sentry",{sleepTurns:4,hp:3})];
              } else if (phase === "attack") {
                p.board = [unit("automaton",{confusedUntil:7})];
              } else {
                p.board = [unit("automaton")];
                p.mana = 4;
                p.hand = [{id:"counterweight",uid:++g.seq}];
              }
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
            }""", phase)
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")

        def centered(selector):
            panel = page.locator(selector)
            panel.wait_for()
            assert panel.evaluate("""el => {
              const a = el.closest('.arena').getBoundingClientRect();
              const b = el.getBoundingClientRect();
              return Math.abs(b.x + b.width/2 - a.x - a.width/2) < 2 &&
                Math.abs(b.y + b.height/2 - a.y - a.height/2) < 2 &&
                b.width <= a.width && b.height <= a.height && el.scrollHeight <= el.clientHeight + 1;
            }"""), (width, selector)
            return panel

        resume("post-deploy")
        page.tap('.battle-actions [data-action=deploy]')
        sleep = centered('.status-check[data-status="Sleep"][data-outcome=success]:has(.status-die)')
        assert "Rolled 4 · Needed 4+" in sleep.inner_text() and "Woke up" in sleep.inner_text()
        assert sleep.locator('.status-die[data-roll="4"] [data-face="4"] i').count() == 4
        assert sleep.locator(".status-die").evaluate("d => getComputedStyle(d).animationName") == (
            "none" if height < 400 else "tumble-die")
        burn = centered('.status-check[data-status="Burn"][data-outcome=failure]')
        assert "Still burning" in burn.inner_text() and "Rolled 4 · Needed 6+" in burn.inner_text()
        auto = centered('.status-check:has-text("Automatic recovery")')
        assert auto.locator(".status-die").count() == 0
        resume("attack")
        page.tap('[data-action=attack-unit]')
        attacker = page.locator(".field-card.is-attacking")
        attacker.wait_for()
        assert attacker.locator(".attack-badge").inner_text() == "⚔️"
        assert "Attacking" in attacker.get_attribute("aria-label")
        assert attacker.evaluate("el => getComputedStyle(el).outlineColor === 'rgb(255, 49, 49)'")
        attacker.tap()
        page.wait_for_selector(".attack-badge", state="detached")
        page.tap('[data-action=attack-unit]')
        page.tap('[data-action=attacks]')
        attack = centered('.status-check[data-status="Confuse"]')
        assert "Attack succeeds" in attack.inner_text() and "Rolled 4 · Needed 4+" in attack.inner_text()
        resume("deploy")
        page.tap('.hand-card[aria-label^="Falkirk Counterweight"]')
        page.tap("#battlefields [data-action=target]")
        page.tap('.field-confirm [data-action=cast]')
        item = '.field-card-reveal[data-card=counterweight][data-source=friendly]'
        page.wait_for_selector(item)
        # Measure the actual final pose, including when reduced motion skips the turn.
        page.locator(item).evaluate("""el => Promise.all(el.getAnimations()
          .filter(a => a.animationName === 'reveal-play').map(a => a.finished))""")
        played = centered(item)
        assert "ITEM" in played.inner_text() and "Automaton" in played.locator(".reveal-target").inner_text()
        assert played.locator(".card-art").is_visible()
        page.wait_for_selector('#app:not([inert]) .battlefield-screen')
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
