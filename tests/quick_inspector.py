"""Exercise real touch preview, slide, pin and dismissal without selecting a card."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from support.decks import choose_deck
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True)
    page.set_default_timeout(6000)
    page.add_init_script("Math.random = () => 0.999999")
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    choose_deck(page, "#yours", "rush")
    page.select_option("[data-setting=first]", "0")
    page.tap("[data-action=start]")
    page.wait_for_selector(".hand-card")
    page.wait_for_selector("[data-action=mulligan]")
    page.evaluate("Promise.all([...document.querySelectorAll('.hand-entry')].flatMap(el=>el.getAnimations().map(a=>a.finished)))")
    for grid in page.locator(".slot-grid").all():
        positions = grid.locator(":scope > *").evaluate_all("els=>els.map(e=>[e.offsetLeft,e.offsetTop])")
        assert len(positions) == 6
        assert len(set(map(tuple, positions))) == 6
        tiles = grid.locator(":scope > *").evaluate_all("els=>els.map(e=>+e.dataset.tile)")
        assert len(set(x for x,y in positions)) == 3 and len(set(y for x,y in positions)) == 2
        assert len(set(tiles)) == 6 and all(0 <= n < 6 for n in tiles)

    session = page.context.new_cdp_session(page)
    def touch(kind, index=None):
        points = []
        if index is not None:
            box = page.locator(".hand-card").nth(index).bounding_box()
            points.append(dict(x=box["x"]+20, y=box["y"]+42))
        session.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))

    touch("touchStart", 0)
    page.wait_for_selector("#quick-look strong")
    assert page.inner_text("#quick-look strong") == "Flicker Blade"
    touch("touchMove", 2)
    page.wait_for_function("document.querySelector('#quick-look strong').textContent === 'Capital Guild Vanguard'")
    touch("touchEnd")
    page.wait_for_selector("#quick-look", state="hidden")
    for _ in range(2):
        touch("touchStart", 2)
        touch("touchEnd")
    page.wait_for_selector("#card-details[open]")
    page.tap("[data-action=full-card-art]")
    page.wait_for_selector("#full-card-art[open] img")
    page.keyboard.press("Escape")
    page.touchscreen.tap(3, 3)
    page.wait_for_selector("#card-details", state="hidden")
    assert not page.locator('.hand-card[aria-pressed=true]').count()
    page.tap(".player-hand [data-browse=deck]")
    names = page.locator("#pile-view > button").all_text_contents()
    assert len(names) == 16
    assert not page.locator(".rival-side [data-browse=deck]").count()
    browser.close()
    server.shutdown()
