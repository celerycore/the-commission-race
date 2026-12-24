"""Run the Chapter 3 preview and Chapter 4 confirmation on a narrow phone."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport=dict(width=360, height=740), is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    for chapter in (4, 3):
        page.goto(f"http://127.0.0.1:{server.server_port}/?chapter={chapter}")
        if chapter == 4:
            expect(page.locator(".speech p")).to_contain_text("Good afternoon")
        for _ in range(2):
            page.get_by_text("Next ▸", exact=True).tap()
        page.get_by_text("Open the window" if chapter == 4 else "Save the glassware", exact=True).tap()
        focus = page.locator(".lesson-focus").first
        if chapter == 4:
            for _ in range(5):
                page.locator(".tour-next").tap()
            page.locator(".story-help").tap()
            expect(page.locator(".story-hand")).to_be_empty()
            expect(page.locator(".tour-pointer")).to_have_count(0)
            for choice in ("No", "Yes"):
                focus.tap()
                panel = page.locator(".confirm-element")
                expect(panel).to_contain_text("Confirm Attunement to Fire?")
                expect(panel).to_contain_text("Mana Capacity stays at 5.")
                panel.get_by_text(choice, exact=True).tap()
            for _ in range(2):
                page.locator(".tour-next").tap()
            expect(focus).to_have_attribute("data-id","fireball")
        else:
            if focus.get_attribute("data-action") == "pass":
                focus.tap()
            hand = page.locator(".story-hand")
            for label in ("Attacker","Blocker","Confirm","Lock Combat"):
                expect(hand).to_have_text(label)
                page.wait_for_timeout(1600)
                expect(hand).to_have_text(label)
            expect(hand).to_be_empty()
            for action in ("lane", "block-unit", "confirm-blocks", "blocks"):
                expect(focus).to_have_attribute("data-action", action)
                focus.tap()
        assert not errors, errors
    browser.close()
