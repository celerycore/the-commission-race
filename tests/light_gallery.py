"""Render the six Community Alpha 3 Light cards and their exact artwork."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(5000)
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.click("nav [data-value=gallery]:visible")
    for number, id in enumerate(("noelle-sanctis", "starlight-javelin", "borrowed-salvation", "radiant-hourglass", "sacred-hilt", "theocracy-lightbearer"), 229):
        page.fill("#gallery-search", f"#{number}")
        card = page.locator(f".gallery-card[data-value='{id}']")
        assert card.count() == 1
        size = card.locator("img").evaluate("async img => {await img.decode(); return [img.naturalWidth,img.naturalHeight]}")
        assert size == [1024, 1536], (id, size)
        card.click()
        page.locator("#card-details img").first.evaluate("img => img.decode()")
        assert page.locator("#card-details").evaluate("el => el.open")
        if id == "radiant-hourglass":
            assert "Apply Soaked can only target a Unit" not in page.locator("#card-details").inner_text()
        page.locator("#card-details form button").first.click()
    browser.close()
