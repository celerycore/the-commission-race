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
    for width in (360, 1280):
        page = browser.new_page(viewport=dict(width=width,height=800), is_mobile=width<600, has_touch=True)
        page.set_default_timeout(5000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.evaluate("""async () => {
            const {presets} = await import('./cards.mjs');
            localStorage.setItem('metarikor-decks-v2', JSON.stringify([
              {id:'custom-test', name:'My deck', cards:presets[0].cards}
            ]));
        }""")
        page.reload()
        page.click("nav [data-value=duel]:visible")
        for side, deck in [("yours", "custom-test"), ("rival", "riona")]:
            if side == "rival":
                page.select_option("[data-setting=mode]", "local")
            choose_deck(page, "#"+side, deck)
            title = page.locator("#"+side+" span").last.inner_text()
            page.tap(f".setup-grid section:has(#{side}) [data-action=view-deck]")
            assert page.inner_text("#gc-deck-title") == title + " · 21"
            assert sum(int(n[1:]) for n in page.locator("#gc-deck .gc-row > b").all_text_contents()) == 21
            page.locator("#gc-deck .gc-card").first.tap()
            page.wait_for_selector("#card-details[open]")
            page.tap("#card-details form button")
            page.tap("#gc-deck form button")
            assert page.get_attribute("#"+side, "value") == deck
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        choose_deck(page, "#yours", "scorched-earth")
        choose_deck(page, "#rival", "stormguard")
        for side, image in [("yours","mira-golden-howitzer"), ("rival","fenna")]:
            portrait=page.locator(f'.setup-grid section:has(#{side}) img[src$="/{image}.webp"]').first
            portrait.evaluate("img=>img.decode()")
        page.tap('nav [data-value=builder]:visible')
        choose_deck(page, "#template", "stormguard")
        page.tap("[data-action=load]")
        page.tap("#face")
        page.fill(".deck-shelf input","Riona")
        assert page.locator(".shelf-box").count()==1
        page.tap('.shelf-box[value=riona]')
        page.fill("#deck-name","My Stormguard")
        page.tap("[data-action=save]")
        page.reload()
        page.tap("#yours")
        page.tap("[data-saved]")
        page.tap('.shelf-box:has-text("My Stormguard")')
        assert page.locator('.setup-grid section:has(#yours) img[src*="riona-volthazar"]').count()==1
        page.tap('nav [data-value=builder]:visible')
        page.tap("#template")
        page.tap('.shelf-box:has-text("My Stormguard")')
        page.tap("[data-action=load]")
        assert page.locator('#face img[src*="riona-volthazar"]').count()==1
        page.tap("[data-action=remove][data-value=riona]")
        assert not page.locator('#face img[src*="riona-volthazar"]').count()
        page.close()
    browser.close()
    server.shutdown()
