"""Check the paired preset in Duel, Deck Lab and the mandatory fourth duel."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from support.decks import choose_deck
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
duo = "riki-edelweiss"
pair = ("riki", "edelweiss")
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

        choose_deck(page, "#yours", duo)
        choose_deck(page, "#rival", duo)
        page.select_option("[data-setting=first]", "0")
        assert page.get_attribute("#yours", "value") == page.get_attribute("#rival", "value") == duo
        page.tap("[data-action=start]")
        page.wait_for_selector("[data-action=mulligan]")
        page.reload()

        page.tap("nav [data-value=builder]")
        choose_deck(page, "#template", duo)
        page.tap("[data-action=load]")
        assert "21 / 21" in page.inner_text("#builder-deck")
        for key in pair:
            assert page.inner_text(f".deck-row:has([data-value={key}]) > b") == "×2"
        assert page.is_enabled("[data-action=save]")

        page.tap("nav [data-value=commission]")
        assert not page.locator(f".gc-{duo}").count()
        page.locator("[data-action=gc-choose]").first.tap()
        page.evaluate("""async () => {
          const c = await import("./commission.mjs?v=1.5.1");
          const r = c.restoreRun(localStorage.getItem(c.SAVE_KEY));
          for(let i=0;i<3;i++){
            c.faceOpponent(r,c.routes(r)[0]);
            r.duel.phase="over";
            r.duel.winner=0;
            c.finishDuel(r);
            c.commitReward(r);
          }
          localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
        }""")
        page.reload()
        page.tap("nav [data-value=commission]")
        portrait = page.locator(f".gc-{duo}")
        assert portrait.locator("h3").inner_text() == "Riki & Edelweiss"
        assert page.locator("[data-action=gc-fight]").count() == 2
        alt = page.locator(".gc-stormglass-stampede")
        alt.locator(".gc-art img").evaluate("img=>img.decode()")
        alt.locator("[data-action=gc-inspect]").tap()
        assert "Rally Horn" in page.inner_text("#gc-deck")
        page.tap("#gc-deck form button")
        images = portrait.locator(".gc-art img")
        assert images.count() == 2
        images.evaluate_all("images => Promise.all(images.map(img => img.decode()))")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        portrait.locator("[data-action=gc-inspect]").tap()
        page.tap("#gc-deck [data-value=tidal-insight]")
        assert "Grand Commission only" in page.inner_text("#card-details")
        page.tap("#card-details form button")
        page.tap("#gc-deck form button")
        portrait.locator("[data-action=gc-fight]").tap()
        page.wait_for_selector("[data-action=mulligan]")
        run = page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1'))")
        assert run["opponent"] == duo
        assert len(run["encounter"]) == 30 and run["encounter"].count("tidal-insight") == 1
        assert all(key in run["encounter"] for key in pair)
        page.evaluate("""() => {
          const key="cr-grand-commission-v1";
          const r=JSON.parse(localStorage.getItem(key)), g=r.duel, [p,q]=g.players;
          g.phase="deploy"; g.turn=4; p.mana=1; p.affinities=["Water"];
          p.hand=[{id:"tidal-insight",uid:++g.seq}]; q.hand=[]; q.mana=0;
          localStorage.setItem(key,JSON.stringify(r));
        }""")
        page.reload()
        page.tap("nav [data-value=commission]")
        page.tap("[data-action=gc-resume]")
        page.tap('.hand-card[aria-label^="Tidal Insight"]')
        recipient = 0 if width < 600 else 1
        page.tap(f"#battlefields [data-action=target][data-value=p{recipient}]")
        page.tap(".field-confirm [data-action=cast]")
        page.wait_for_function("i => JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.players[i].hand.length===3",arg=recipient)
        layer = page.locator(".tidal-draw")
        layer.wait_for()
        assert layer.locator(".tidal-card").count() == 3
        assert layer.locator(".tidal-card").first.evaluate("el=>el.getAnimations().length===0")
        layer.wait_for(state="detached")
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
