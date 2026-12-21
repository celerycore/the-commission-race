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
        page = browser.new_page(viewport=dict(width=width, height=800), is_mobile=width<600, has_touch=True)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.click("nav [data-value=commission]:visible")
        page.click("[data-action=gc-build]")
        d = page.locator("#gc-builder")
        assert d.evaluate("e=>e.scrollWidth <= e.clientWidth+1")
        d.locator("input").fill("Clockwork Swift")
        d.locator("[data-add=clockwork-swift]").click()
        assert d.locator("#start").is_disabled()
        d.locator("#exit").click()
        page.click("[data-action=gc-random]")
        d.locator("#start").click()
        page.wait_for_selector(".gc-top")
        assert "Custom deck" in page.locator(".gc-top").inner_text()
        page.locator("[data-action=gc-fight]").first.click()
        page.wait_for_selector(".gc-top", state="detached")
        page.close()
    browser.close()
    server.shutdown()
