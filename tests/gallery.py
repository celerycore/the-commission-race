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
        page = browser.new_page(viewport=dict(width=width,height=800), is_mobile=width<600, has_touch=True)
        page.set_default_timeout(5000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.click("nav [data-value=gallery]:visible")
        search = page.locator("#gallery-search")
        results = page.locator("#gallery-results button")
        if width == 360:
            # Exercise the same detail dialog for every card, including GC and tokens.
            checked = page.evaluate("""async () => {
              const {cardCatalog} = await import('/card-catalog.mjs');
              const button = document.querySelector('#gallery-results button').cloneNode(false);
              document.querySelector('#app').append(button);
              const dialog = document.querySelector('#card-details');
              for (const {definition:d} of cardCatalog) {
                button.dataset.value = d.id;
                button.click();
                const rules = [...dialog.querySelectorAll('.details-terms details')];
                if (!dialog.open || !rules.length || !rules.every(el => el.lastChild.textContent.trim()) ||
                  dialog.querySelectorAll('.req-help').length !== (d.requirements?.length ?? 0))
                  throw Error(d.id);
                dialog.close();
              }
              button.remove();
              return cardCatalog.length;
            }""")
            assert checked >= 158
        search.fill("Eclipse Knight")
        assert results.count() == 1
        results.tap()
        page.tap("#card-details .req-help summary")
        assert "Paying extra mana" in page.inner_text("#card-details")
        assert "Quickstrike" in page.locator(".details-terms summary").all_text_contents()
        assert "Can’t be Blinded" in page.inner_text("#card-details")
        page.locator("#card-details img[src*=eclipse-knight]").first.evaluate("img => img.decode()")
        page.tap("#card-details form button")
        search.fill("")
        page.check("#gallery-tokens")
        assert results.count() == 8
        search.fill("#155")
        assert results.count() == 1 and results.get_attribute("data-value") == "marionette-prototype"
        results.tap()
        assert "Marionette Prototype" in page.inner_text("#card-details")
        page.tap("#card-details form button")
        page.uncheck("#gallery-tokens")
        search.fill("Anti-Air")
        assert page.locator('.gallery-card[data-value="mira-golden-howitzer"]').count() == 1
        for number, card_id in [("#131", "tidal-insight"), ("#132", "celia-ivory-vanguard")]:
            search.fill(number)
            assert results.count() == 1 and results.get_attribute("data-value") == card_id
        for key, name in [("celia-ivory-vanguard", "Celia, Ivory Vanguard"), ("rene-verdant-witch", "René, Verdant Witch"), ("mira-golden-howitzer", "Mira, Golden Howitzer")]:
            search.fill(name)
            assert results.count() == 1
            art = page.locator(f".gallery-card[data-value={key}] img[src*='{key}']")
            art.evaluate("img => img.decode()")
        search.fill("rUsH")
        assert results.count() >= 10
        assert all("Rush" in text for text in results.all_text_contents())
        search.fill("before combat")
        assert page.locator(".gallery-card[data-value=brass-charger]").count()
        search.fill("")
        page.check("#gallery-gc")
        assert results.count() == 37
        assert page.locator('.gallery-card[data-value="chihiro"]').count() == 1
        assert sum("🏅" in text for text in results.all_text_contents()) == 25
        assert all("· GC" in text for text in results.all_text_contents())
        search.fill("player draws 3")
        page.select_option("#gallery-affinity", label="Water")
        page.click('[data-action=gallery-layout][data-value=list]')
        assert page.is_checked("#gallery-gc")
        assert results.count() == 1 and results.get_attribute("data-value") == "tidal-insight"
        page.select_option("#gallery-affinity", label="Fire")
        assert results.count() == 0
        search.fill("Flicker Blade")
        assert results.count() == 0
        page.uncheck("#gallery-gc")
        assert results.count() == 1
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
    server.shutdown()
