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
        page.click("nav [data-value=gallery]:visible")
        page.fill("#gallery-search", "#160")
        result = page.locator("#gallery-results button")
        assert result.count() == 1 and result.get_attribute("data-value") == "chitose-ishioka"
        variants = page.evaluate("""async () => (await import('/cards.mjs')).card('chitose-ishioka').artVariants""")
        assert len(variants) == 8
        result.locator("img").evaluate("img => img.decode()")
        for variant in variants:
            result.evaluate("(el,id) => el.dataset.specialArt = id", variant["id"])
            result.click()
            dialog = page.locator("#card-details")
            assert "1 ATK / 1 HP" in dialog.inner_text()
            assert "When defeated, return this Unit to your hand." in dialog.inner_text()
            assert "Remove and Delete do not trigger" in dialog.inner_text()
            img = dialog.locator(".details-portrait img")
            assert img.get_attribute("src") == variant["path"]
            assert img.evaluate("async img => {await img.decode(); return img.naturalWidth === 1024 && img.naturalHeight === 1536;}")
            frame = dialog.locator(".details-portrait > .card-art").bounding_box()
            assert abs(frame["width"]/frame["height"] - 2/3) < .04, frame
            dialog.locator("[data-action=full-card-art]").click()
            full = page.locator("#full-card-art img")
            assert full.get_attribute("src") == variant["path"]
            full.evaluate("img => img.decode()")
            page.locator("#full-card-art").evaluate("el => el.close()")
            dialog.evaluate("el => el.close()")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
    server.shutdown()
