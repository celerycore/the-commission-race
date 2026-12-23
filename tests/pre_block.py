"""Respond to a declared attack, deploy Elysra, block, and get a separate Clash window."""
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
    for mobile in (True, False):
        page = browser.new_page(viewport=dict(width=360, height=690) if mobile else dict(width=1280, height=800),
                                is_mobile=mobile, has_touch=True, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(12000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        page.evaluate("""async () => {
          const c = await import("./commission.mjs");
          const run = c.beginRun("rush");
          c.faceOpponent(run, c.routes(run)[0]);
          const g = run.duel;
          g.turn = 4;
          g.active = 1;
          g.phase = "attack";
          const [p,q] = g.players;
          p.hp = 2;
          p.affinities = ["Wind","Light"];
          p.capacity = p.mana = 5;
          p.hand = ["elysra","radiant-barrier"].map(id => ({id,uid:++g.seq}));
          q.hand = [];
          q.mana = 0;
          q.board = [{id:"clockwork-swift",uid:++g.seq,hp:1,items:[],ward:0,boost:0,exhausted:false,fresh:false}];
          localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
        }""")

        def resume():
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")
            page.wait_for_selector('#app:not([inert]) [data-action=pass]:enabled')

        def duel():
            return page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel")

        resume()
        assert page.inner_text("#phase-title") == "Pre-Block Interrupt"
        prompt = page.locator('#app > .match-dialogue p[role="status"]')
        assert prompt.is_visible()
        assert "Before blockers are declared" in prompt.inner_text()
        assert prompt.evaluate("p => p.scrollHeight <= p.clientHeight + 1")
        assert "L1 ⚔️" in page.inner_text(".field-card.is-attacking .combat-link")
        assert not page.locator("[data-action=lane], [data-action=confirm-blocks]").count()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert duel()["window"]["actor"] == 0
        resume()
        assert duel()["window"]["lane"] == "pre-block"
        page.tap('.hand-card[aria-label^="Elysra, Dungeon Guide"]')
        page.tap("#battle-action [data-action=cast]")
        page.tap("#app:not([inert]) [data-action=lane]")
        page.tap("[data-action=block-unit]")
        blocker = page.locator(".field-card.is-blocking")
        assert blocker.locator(".block-badge").inner_text() == "🛡️"
        assert "Blocking" in blocker.get_attribute("aria-label")
        assert blocker.evaluate("el => getComputedStyle(el).outlineColor === 'rgb(57, 170, 255)'")
        assert "L1" in blocker.locator(".combat-link").inner_text()
        assert page.locator(".lane-lines .guarded").count() == 1
        assert blocker.locator(".field-stack .combat-link").is_visible()
        blocker.tap()
        blocker.wait_for(state="detached")
        assert page.locator(".lane-lines .direct").count() == 1
        page.tap("[data-action=block-unit]")
        page.tap("[data-action=confirm-blocks]")
        page.tap("[data-action=blocks]:enabled")
        page.wait_for_selector("#app:not([inert]) [data-action=pass]:enabled")
        g = duel()
        assert page.inner_text("#phase-title") == "Clash Interrupt"
        assert blocker.locator(".block-badge").is_visible()
        assert page.locator(".lane-lines .guarded").count() == 1
        assert g["window"]["used"] == [False, False]
        assert g["blocks"] == [{"attack": g["attacks"][0], "block": g["players"][0]["board"][0]["uid"]}]
        assert g["players"][0]["hp"] == 2
        page.tap('[data-action=pass]')
        page.wait_for_function("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.lastClash.length === 1")
        assert duel()["players"][0]["hp"] == 2
        blocker.wait_for(state="detached")
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
