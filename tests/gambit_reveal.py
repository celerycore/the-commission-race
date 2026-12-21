"""Verify both perspectives of the private Fortune’s Gambit reveal."""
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
        page = browser.new_page(viewport=dict(width=360,height=690) if mobile else dict(width=1280,height=800),
                                is_mobile=mobile,has_touch=True,reduced_motion="no-preference")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(12000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        for rival in (False, True):
            page.evaluate("""async rival => {
              const c = await import("./commission.mjs");
              const r = c.beginRun("rush");
              c.faceOpponent(r,c.routes(r)[0]);
              const g=r.duel;
              g.turn=7;
              g.active=Number(rival);
              g.phase="deploy";
              const entry = id => ({id,uid:++g.seq});
              for (const p of g.players) { p.mana=0; p.hand=[]; }
              const p=g.players[g.active];
              p.mana=4;
              p.hand=[entry("fortunes-gambit")];
              p.deck.unshift(...["riki","edelweiss","runner","runner"].map(entry));
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
            }""", rival)
            page.reload()
            page.tap('nav [data-value=commission]')
            page.tap('[data-action=gc-resume]')
            if not rival:
                page.tap('.hand-card[aria-label^="Fortune"]')
                page.tap('#battle-action [data-action=cast]')
            panel = page.locator(".gambit-reveal")
            panel.wait_for()
            assert panel.locator(".gambit-back").count() == 2
            assert panel.locator(".gambit-front").count() == 0
            assert panel.get_attribute("data-source") == ("rival" if rival else "friendly")
            if rival:
                page.wait_for_timeout(1200)
                assert panel.locator(".gambit-front, img").count() == 0
                assert "Rival" in panel.inner_text()
                assert "Riki" not in panel.inner_html() and "Edelweiss" not in panel.inner_html()
            else:
                panel.locator(".gambit-front").first.wait_for()
                page.wait_for_timeout(720)
                assert "Riki" in panel.inner_text() and "Edelweiss" in panel.inner_text()
                assert panel.locator(".gambit-flip").first.evaluate(
                    "el => new DOMMatrix(getComputedStyle(el).transform).m11 < -0.99")
            assert panel.evaluate("""el => {
              const box=el.getBoundingClientRect(), field=el.parentElement.getBoundingClientRect();
              return box.width<=field.width && box.height<=field.height;
            }""")
            panel.wait_for(state="detached")
        assert not errors,errors
        page.close()
    browser.close()
    server.shutdown()
