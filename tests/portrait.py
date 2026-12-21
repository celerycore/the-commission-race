"""Check actual rendered card frames on compact and desktop displays."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1] / "dist"))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for width, height in [(320,568),(390,844),(844,390),(1280,800)]:
        page = browser.new_page(viewport=dict(width=width,height=height))
        page.set_default_timeout(4000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.click('[data-value=gallery]:visible')
        def check(selector):
            frames = page.locator(selector)
            frames.first.wait_for()
            assert frames.evaluate_all("""els => els.every(el => {
                const {width,height} = el.getBoundingClientRect()
                return width > 0 && Math.abs(width * 1.5 - height) < 1
            })"""), (width, selector)
            print(width, selector, frames.count())
        check('.gallery-card > .card-art')
        page.locator('.gallery-card').first.click()
        check('.details-portrait > .card-art')
        page.close()
    browser.close()
