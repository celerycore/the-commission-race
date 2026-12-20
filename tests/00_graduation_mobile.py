"""Graduation must mount the same portrait battlefield as a regular solo duel."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    page.set_default_timeout(10000)

    def battlefield():
        board = page.locator(".duel-layout.battlefield-screen.sunset")
        board.wait_for()
        board.locator("#battlefields").wait_for()
        assert board.locator("#battlefields .battlefield .slot-grid").count() == 2
        board.locator("#hand-cards").wait_for()
        board.locator(".duel-tools").wait_for()
        assert page.locator(".lane, .piece, .phase.window").count() == 0
        return board.locator("#battlefields").evaluate("e => e.offsetWidth")

    page.goto(base)
    page.locator('button[data-action="start"]').click()
    width = battlefield()
    for entry in ("", "chapter-7.html", "?chapter=7"):
        page.goto(base + entry)
        if not entry:
            page.locator("#graduation").click()
            assert page.url == base
            page.get_by_text("Register my deck", exact=True).click()
            for i in range(2):
                page.get_by_role("button", name=f"Defense Potion · {i} / 2").click()
            page.get_by_text("Borrow Lantern Acolyte", exact=True).click()
            page.get_by_text("Configure Workshop", exact=True).click()
            page.get_by_text("Duel Gart", exact=True).click()
        else:
            page.get_by_text("Duel Gart now", exact=True).click()
        assert battlefield() == width
        page.locator('[data-action="mulligan"]').click()
        page.locator('[data-action="attune"][data-value="mana"]').wait_for()
        print("Verified 360px graduation battlefield and Mana Boost", entry or "lobby")
    browser.close()
    server.shutdown()
