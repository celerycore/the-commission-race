"""Touch layout and saved deck regressions. Run with python tests/mobile.py."""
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
    page = browser.new_page()
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(url)
    page.evaluate("""async () => {
      const { presets } = await import('./cards.mjs');
      const cards = presets[0].cards;
      const decks = ['missing-id', 'riona-brawler'].map(id =>
        ({id, name: id, cards: [id, ...cards.slice(1)]}));
      decks.push({id: 'valid', name: 'Valid', cards});
      localStorage.setItem('metarikor-decks-v2', JSON.stringify(decks));
    }""")
    page.reload()
    page.click('nav [data-value=builder]:visible')
    page.wait_for_selector('#template')
    page.click('#template')
    for deck in ['missing-id', 'riona-brawler', 'valid']:
        assert page.locator(f'.deck-shelf .shelf-box[value="{deck}"]').count() == int(deck == 'valid')
    page.keyboard.press('Escape')
    choose_deck(page, '#template', 'rush')
    page.click('[data-action=load]')
    page.click('[data-action=save]')
    saved = page.evaluate("JSON.parse(localStorage.getItem('metarikor-decks-v2')).map(d => d.id)")
    assert len(saved) == 2 and 'valid' in saved and not {'missing-id', 'riona-brawler'}.intersection(saved)
    page.close()
    print('Unknown IDs rejected, valid deck preserved')

    for w, h in [(320, 568), (360, 679), (375, 667), (390, 844), (667, 375), (844, 390), (1280, 800)]:
        page = browser.new_page(viewport=dict(width=w, height=h), has_touch=True,
                                is_mobile=w < 1000, reduced_motion='reduce')
        page.set_default_timeout(6000)
        page.add_init_script('Math.random = () => 0.999999')
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        choose_deck(page, '#yours', 'rush')
        page.select_option('[data-setting=first]', '0')
        page.tap('[data-action=start]')
        def layout():
            return page.evaluate('''() => {
              const selectors = ['.arena', '.mana-panel', '.player-hand', '.pile-button[data-pile=deck]',
                                 '.duel-tools', '.slot-grid > :first-child', '.pile-button[data-pile=discard]'];
              return selectors.map(selector => {
                const {x,y,width,height} = document.querySelector(selector).getBoundingClientRect();
                return [x,y,width,height];
              });
            }''')

        initial = layout()
        assert page.locator('[data-action=mulligan]').count() == 1
        assert page.locator(".battlefield-screen").get_by_text("Shuffle", exact=True).count() == 0
        if w < h:
            arena, mana, hand, deck, tools, slot, discard = initial
            guide = page.locator("#app > .coach").bounding_box()
            # Probe the bottom edge of a mana button where it extends over dialogue.
            assert page.locator(".mana-actions").evaluate("""row => {
                const button = document.createElement("button");
                button.textContent = "Capacitor +1";
                row.append(button);
                const r = button.getBoundingClientRect();
                const y = r.bottom - 3;
                const bar = document.querySelector("#app > .coach").getBoundingClientRect();
                const hit = document.elementFromPoint(r.x + r.width / 2, y);
                button.remove();
                return y > bar.top && y < bar.bottom && hit === button;
            }""")
            assert abs(guide["height"] - .1*h) < 1
            table = h - guide["height"]
            assert arena[2] < arena[3] and .63*table < arena[3] < .66*table
            assert 0 <= guide["y"] - arena[1] - arena[3] <= .006*table
            assert .68*table < mana[1] + mana[3]/2 - guide["height"] < .71*table
            assert guide["y"] + guide["height"] <= mana[1] < hand[1] < mana[1] + mana[3]
            assert deck[0] + deck[2] <= tools[0] < tools[0]+tools[2] <= discard[0]
            assert deck[1] == discard[1] and deck[1] >= .89*h
            assert abs(slot[2] * 6 - .93*arena[2]) < 2
            assert abs(slot[3] * 2 - .643*arena[3]) < 2
            assert page.locator('.hand-card .jewel-cost').count() == 5
            assert page.locator('.hand-card .scroll-name').count() == 5
        page.tap('[data-action=mulligan]:enabled')
        page.wait_for_selector('[data-action=attune]')
        assert layout() == initial, (initial, layout())
        page.tap('[data-action=attune][data-value=mana]')
        page.get_by_role("button", name="Yes", exact=True).click()
        page.wait_for_selector('#app:not([inert]) [data-action=deploy]')
        page.tap('.hand-card[aria-label^="Flicker Blade"]')
        page.tap('[data-action=cast]')
        page.wait_for_selector('.viewer-side .field-card')
        page.wait_for_selector('#app[inert]', state='detached')
        assert layout() == initial, (initial, layout())
        for width, height in page.locator('.hand-card').evaluate_all(
                "els => els.map(el => [el.offsetWidth, el.offsetHeight])"):
            assert abs(width - height * 5 / 7) <= 2, (w, h, width, height)
        # Populate all slots with the same rendered card for a layout stress check.
        # The duel state is untouched, so restore the real slots before tapping.
        metrics = page.evaluate("""() => {
          const doc = document.documentElement;
          const screen = document.querySelector('.battlefield-screen');
          const entry = document.querySelector('.viewer-side .field-entry');
          const slots = [...document.querySelectorAll('.slot-grid .empty-slot')];
          const copies = slots.map(slot => {
            const copy = entry.cloneNode(true);
            copy.style.cssText = slot.style.cssText;
            copy.dataset.tile = slot.dataset.tile;
            slot.replaceWith(copy);
            return copy;
          });
          const stats = document.querySelector('.viewer-side .field-stats');
          const [left, right] = ['.viewer-side', '.rival-side'].map(selector =>
            document.querySelector(selector).getBoundingClientRect());
          const excess = copies.map(copy => {
            const rect = copy.getBoundingClientRect();
            const grid = copy.closest('.battlefield').getBoundingClientRect();
            return Math.max(grid.top-rect.top, rect.bottom-grid.bottom,
                            grid.left-rect.left, rect.right-grid.right);
          });
          const result = [screen.scrollHeight-screen.clientHeight,
                  screen.scrollWidth-screen.clientWidth, ...excess, doc.scrollWidth-innerWidth, doc.scrollHeight-innerHeight,
                  stats.scrollWidth-stats.clientWidth, left.right-right.left];
          copies.forEach((copy, i) => copy.replaceWith(slots[i]));
          return result;
        }""")
        print(w, h, "max overflow", max(metrics))
        assert max(metrics) <= 1, (w, h, metrics)
        assert page.locator('.viewer-side .field-entry .card-art').count() == 1
        page.tap('.viewer-side .field-entry .field-card')
        page.wait_for_selector('#card-details[open]')
        page.close()
    browser.close()
    server.shutdown()
