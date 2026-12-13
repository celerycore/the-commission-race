"""Check the paired preset in Duel, Deck Lab and both Grand Commission roles."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
duo = "riki-edelweiss"
pair = ("riki", "edelweiss")
# Put the new school first in the next shuffle.
offer_pair = "() => { let n = 0; Math.random = () => n++ === 0 ? 0 : .99999; }"

with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for width, height, starter in [(390, 844, duo), (1340, 820, "all-element")]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True,
                                is_mobile=width < 600, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        page.goto(f"http://127.0.0.1:{server.server_port}/")

        page.select_option("#yours", duo)
        page.select_option("#rival", duo)
        page.select_option("[data-setting=first]", "0")
        assert page.input_value("#yours") == page.input_value("#rival") == duo
        page.tap("[data-action=start]")
        page.wait_for_selector("[data-action=mulligan]")
        page.reload()

        page.tap("nav [data-value=builder]")
        page.select_option("#template", duo)
        page.tap("[data-action=load]")
        assert "21 / 21" in page.inner_text("#builder-deck")
        for key in pair:
            assert page.inner_text(f".deck-row:has([data-value={key}]) > b") == "×2"
        assert page.is_enabled("[data-action=save]")

        def inspect_pair(count):
            portrait = page.locator(f".gc-{duo}")
            assert portrait.locator("h3").inner_text() == "Riki & Edelweiss"
            images = portrait.locator(".gc-art img")
            assert images.count() == 2
            images.evaluate_all("images => Promise.all(images.map(img => img.decode()))")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            portrait.locator("[data-action=gc-inspect]").tap()
            for key in pair:
                assert page.inner_text(f"#gc-deck .gc-row:has([data-value={key}]) > b") == f"×{count}"
            page.tap("#gc-deck form button")

        page.evaluate(offer_pair)
        page.tap("nav [data-value=commission]")
        inspect_pair(2)
        page.evaluate(offer_pair)
        page.tap(f"[data-action=gc-choose][data-value={starter}]")
        if starter != duo:
            inspect_pair(1)
        page.locator("[data-action=gc-fight]").first.tap()
        page.wait_for_selector("[data-action=mulligan]")
        run = page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1'))")
        assert len(set(run["route"])) == 8 and starter not in run["route"]
        assert run["starter"] == starter
        if starter != duo:
            assert run["opponent"] == duo
        player = run["duel"]["players"][int(starter != duo)]
        ids = [card["id"] for card in player["deck"] + player["hand"]]
        assert all(ids.count(key) == (2 if starter == duo else 1) for key in pair)
        page.reload()
        page.tap("nav [data-value=commission]")
        page.tap("[data-action=gc-resume]")
        page.wait_for_selector("[data-action=mulligan]")
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
