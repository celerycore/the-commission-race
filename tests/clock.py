"""Run with python tests/clock.py using Playwright and local Chromium."""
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
    for seconds, width, height in [(20, 375, 667), (40, 844, 390)]:
        page = browser.new_page(viewport=dict(width=width, height=height),
                                has_touch=True, is_mobile=True)
        page.set_default_timeout(4000)
        page.clock.install()
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.select_option("[data-setting=first]", "0")
        page.select_option("[data-setting=seconds]", str(seconds))
        page.tap("[data-action=start]")
        page.tap("[data-action=mulligan]:enabled")
        page.wait_for_selector("[data-action=attune]")
        for view in ["gallery", "builder", "gallery"]:
            before = int(page.inner_text("#clock")[:-1])
            page.tap("[data-action=duel-menu]")
            page.tap(f"#duel-menu [data-value={view}]")
            page.clock.fast_forward(3000)
            page.tap("nav [data-value=duel]:visible")
            assert int(page.inner_text("#clock")[:-1]) <= before - 3
        page.tap("[data-action=duel-menu]")
        page.tap("#duel-menu [data-value=builder]")
        page.clock.fast_forward(seconds * 1000)
        page.tap("nav [data-value=duel]:visible")
        page.wait_for_selector("[data-action=deploy]")
        assert 0 < int(page.inner_text("#clock")[:-1]) <= seconds
        print(seconds, "second navigation and expiry passed")
        page.close()
    browser.close()
    server.shutdown()
