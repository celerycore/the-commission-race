"""Touch layout and saved deck regressions. Run with python tests/mobile.py."""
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
    url = f"http://127.0.0.1:{server.server_port}/"
    page = browser.new_page()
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
    for deck in ['missing-id', 'riona-brawler', 'valid']:
        assert page.locator(f'#template option[value="{deck}"]').count() == int(deck == 'valid')
    page.select_option('#template', 'rush')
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
        page.goto(url)
        page.select_option('#yours', 'rush')
        page.select_option('[data-setting=first]', '0')
        page.tap('[data-action=start]')
        def layout():
            return page.evaluate('''() => {
              const selectors = ['.arena', '.battle-actions', '.player-hand', '.duel-resources',
                                 '.duel-tools', '.slot-grid > :first-child', '.card-inspector',
                                 '.inspector-art > .card-art'];
              return selectors.map(selector => {
                const {x,y,width,height} = document.querySelector(selector).getBoundingClientRect();
                return [x,y,width,height];
              });
            }''')

        initial = layout()
        _, _, art_width, art_height = initial[-1]
        assert abs(art_width - art_height * 2 / 3) <= 1, (w, h, art_width, art_height)
        assert page.locator('[data-action=mulligan]').count() == 1
        assert page.get_by_text("Shuffle", exact=True).count() == 0
        if w < h:
            arena, actions, hand, _, _, _, preview, _ = initial
            assert 0 <= hand[1] - (arena[1] + arena[3]) < 10
            assert 0 <= preview[1] - (hand[1] + hand[3]) < 10
            assert preview[1] == actions[1] and preview[0] + preview[2] <= actions[0]
            assert initial[0][2] < initial[0][3], initial
        page.tap('[data-action=mulligan]:enabled')
        page.wait_for_selector('[data-action=attune]')
        assert layout() == initial, (initial, layout())
        page.tap('[data-action=attune][data-value=mana]')
        page.tap('.hand-card[aria-label^="Cinder Runner"]')
        page.tap('[data-action=cast]')
        page.wait_for_selector('.viewer-side .field-card')
        page.wait_for_selector('#app[inert]', state='detached')
        assert layout() == initial, (initial, layout())
        for width, height in page.locator('.slot-grid > *, .field-card, .hand-card').evaluate_all(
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
        page.tap('.viewer-side .field-entry .card-info-button')
        assert page.is_visible('#card-details')
        page.close()
    browser.close()
    server.shutdown()
