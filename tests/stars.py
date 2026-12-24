"""Check character hints on touch, mouse and keyboard."""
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
    page = browser.new_page(viewport=dict(width=375, height=667), has_touch=True, is_mobile=True)
    page.set_default_timeout(4000)
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.tap('nav [data-value=gallery]:visible')
    for card_id, labels in [("gart", ["Human", "Homunculus"]), ("archer-barrier-elf", ["Elf", "Construct"])]:
        icons = page.locator(f".gallery-card[data-value={card_id}] .identity-icon")
        assert icons.evaluate_all("els => els.map(el => el.ariaLabel)") == labels
    for card_id, positions in [("elysra", ["0%"]), ("gloamroot-wind-scout", ["12.5%", "87.5%"]), ("gloamroot-pathfinder", ["12.5%", "87.5%"])]:
        icons = page.locator(f".gallery-card[data-value={card_id}] .identity-icon")
        assert icons.evaluate_all("els => els.map(el => getComputedStyle(el).backgroundPositionX)") == positions
    page.fill("#gallery-search", "Sister Celestine")
    token = page.locator('.gallery-card[data-value="theocracy-initiate"]')
    assert token.count() == 1
    assert token.locator(".identity-icon").get_attribute("aria-label") == "Human"
    page.tap('.gallery-card[data-value="celestine"]')
    page.tap('#card-details [data-value="theocracy-initiate"]')
    assert page.inner_text("#card-details-title") == "Theocracy Initiate"
    assert "2 ATK / 1 HP" in page.inner_text("#card-details")
    assert "Heal 1 HP to your Workshop" in page.inner_text("#card-details")
    page.tap("#card-details form button")
    page.fill("#gallery-search", "")
    star = page.locator('.gallery-card[data-value=gart] .named-unit-star')
    hint = page.locator('.character-hint')
    star.tap()
    assert hint.inner_text() == 'This is a Gart card.'
    assert not page.is_visible('#card-details')
    page.tap('.gallery-card[data-value=gart] .card-art')
    title = page.locator('#card-details-title .named-unit-star')
    title.tap()
    assert page.locator("#card-details .identity").all_text_contents() == ["Human", "Homunculus"]
    assert hint.inner_text() == 'This is a Gart card.'
    title.focus()
    page.keyboard.press('Escape')
    assert page.is_visible('#card-details') and not hint.is_visible()
    title.hover()
    assert hint.inner_text() == 'This is a Gart card.'
    page.mouse.move(1, 1)
    assert not hint.is_visible()
    browser.close()
    server.shutdown()
