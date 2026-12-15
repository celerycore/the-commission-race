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
    for width in (360, 1280):
        page = browser.new_page(viewport=dict(width=width,height=800), is_mobile=width<600, has_touch=True)
        page.set_default_timeout(5000)
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.evaluate("""async () => {
            const {presets} = await import('./cards.mjs');
            localStorage.setItem('metarikor-decks-v2', JSON.stringify([
              {id:'custom-test', name:'My deck', cards:presets[0].cards}
            ]));
        }""")
        page.reload()
        page.click("nav [data-value=duel]:visible")
        for side, deck in [("yours", "custom-test"), ("rival", "riona")]:
            if side == "rival":
                page.select_option("[data-setting=mode]", "local")
            page.select_option("#"+side, deck)
            title = page.inner_text("#"+side+" option:checked")
            page.tap(f".setup-grid section:has(#{side}) [data-action=view-deck]")
            assert page.inner_text("#gc-deck-title") == title + " · 21"
            assert sum(int(n[1:]) for n in page.locator("#gc-deck .gc-row > b").all_text_contents()) == 21
            page.locator("#gc-deck .gc-card").first.tap()
            page.wait_for_selector("#card-details[open]")
            page.tap("#card-details form button")
            page.tap("#gc-deck form button")
            assert page.input_value("#"+side) == deck
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
    server.shutdown()
