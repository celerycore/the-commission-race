"""Check portrait deck selection, hit targets and workshop changes without page scrolling."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from support.decks import choose_deck
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    url = f"http://127.0.0.1:{server.server_port}/"
    page = browser.new_page(viewport=dict(width=360, height=679), has_touch=True, is_mobile=True)
    page.set_default_timeout(7000)
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(url)
    page.wait_for_selector(".duel-lobby")
    for width, height in [(320, 568), (360, 679), (375, 667), (390, 844), (412, 915)]:
        page.set_viewport_size(dict(width=width, height=height))
        choose_deck(page, "#yours", "all-element" if width == 320 else "rush")
        choose_deck(page, "#rival", "control")
        bounds = page.evaluate("""() => {
          const root = document.documentElement;
          const covered = [...document.querySelectorAll('.masthead button, .duel-lobby button, .duel-lobby select')]
            .filter(el => el.getClientRects().length).filter(el => {
              const r = el.getBoundingClientRect();
              return r.bottom > innerHeight + 1 || r.top < 0 ||
                !el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
            }).map(el => el.outerHTML.slice(0,80));
          return [root.scrollWidth, root.scrollHeight, scrollY, covered];
        }""")
        print(width, height, bounds)
        assert bounds == [width, height, 0, []], bounds
        page.tap("[data-action=workshops]")
        page.select_option('[data-setting=format]', 'competitive')
        page.tap('[data-action=preview-facility][data-value=mana]')
        sheet = page.locator("#workshop-sheet")
        assert "temporary mana" in sheet.inner_text()
        assert sheet.evaluate("el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth")
        page.tap("[data-action=config-toggle]")
        assert "Remove facility" in sheet.inner_text()
        page.tap("[data-action=config-toggle]")
        page.select_option('[data-setting=format]', 'casual')
        page.tap("#workshop-sheet form button")
    page.tap(".yours [data-action=view-deck]")
    page.tap("#gc-deck form button")
    page.tap("[data-action=workshops]")
    page.tap('[data-action=config-hp][data-value="0:1"]')
    page.tap('[data-action=workshop-tab][data-value="1"]')
    page.tap('[data-action=config-hp][data-value="1:1"]')
    page.tap("#workshop-sheet form button")
    assert all("21 HP" in hp for hp in page.locator(".champion strong").all_inner_texts())
    page.tap("[data-action=start]")
    page.wait_for_selector(".battlefield-screen")
    browser.close()
