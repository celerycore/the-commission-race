"""Verify the permanent Alchemist Trio preset in all three deck selectors."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from support.decks import choose_deck
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
trio = "alchemist-trio"
heroes = ("celia-ivory-vanguard", "rene-verdant-witch", "mira-golden-howitzer")
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for width, height in [(390, 844), (1340, 820)]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True,
                                is_mobile=width < 600, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")

        choose_deck(page, "#yours", trio)
        choose_deck(page, "#rival", trio)
        page.select_option("[data-setting=first]", "0")
        assert page.get_attribute("#yours", "value") == page.get_attribute("#rival", "value") == trio
        page.tap("[data-action=start]")
        page.wait_for_selector("[data-action=mulligan]")
        page.reload()

        page.tap("nav [data-value=builder]")
        choose_deck(page, "#template", trio)
        page.tap("[data-action=load]")
        assert "21 / 21" in page.inner_text("#builder-deck")
        for key in heroes:
            assert page.inner_text(f".deck-row:has([data-value={key}]) > b") == "×1"
        assert page.is_enabled("[data-action=save]")

        page.tap("nav [data-value=commission]")
        page.tap(f".gc-{trio} [data-action=gc-choose]")
        page.wait_for_selector("[data-action=gc-fight]")
        run = page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1'))")
        assert run["starter"] == trio and len(run["deck"]) == 21
        assert all(run["deck"].count(key) == 1 for key in heroes)
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
