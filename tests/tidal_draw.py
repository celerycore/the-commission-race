"""Verify Tidal Insight replay, hidden rival draws, fatigue and cancellation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    url = f"http://127.0.0.1:{server.server_port}/"
    for mobile in (True, False):
        page = browser.new_page(viewport=dict(width=360,height=690) if mobile else dict(width=1280,height=800),
                                is_mobile=mobile, has_touch=True, reduced_motion="no-preference")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(15000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        for case in ["forced","rival","short","cancel"]:
            page.evaluate("""async scenario => {
              const c = await import("./commission.mjs?v=1.5.1");
              const {play} = await import("./game.mjs?v=1.5.1");
              const r = c.beginRun("rush");
              c.faceOpponent(r,c.routes(r)[0]);
              const g=r.duel, [p,q]=g.players;
              g.turn=7; g.active=1; g.phase="deploy";
              const entry = id => ({id,uid:++g.seq});
              p.hand=[entry("void")]; p.mana=5;
              q.hand=[entry("tidal-insight")]; q.mana=1; q.affinities=["Water"];
              const top=["riki","edelweiss","runner"].map(entry);
              if (scenario==="rival") q.deck.unshift(...top);
              else if (scenario==="forced") {
                p.deck.unshift(...top);
                if(!play(g,q.hand[0].uid,"p0")) throw Error("Failed to prepare pending draw");
              } else { p.hp=2; p.deck=top.slice(0,1); }
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
            }""", case)
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")
            if case in ("short","cancel"):
                page.wait_for_selector(".tidal-warning")
            page.wait_for_selector("#app:not([inert]) [data-action=pass]")
            if case=="cancel":
                page.tap('.hand-card[aria-label^="Void Screen"]')
                page.tap('#battle-action [data-action=cast]')
                page.wait_for_selector('.field-card-reveal.stopped[data-card=tidal-insight]')
                page.wait_for_selector('#app:not([inert]) .battlefield-screen')
                assert not page.locator(".tidal-draw").count()
                assert page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.players[0].deck.length")==1
                continue
            page.tap("[data-action=pass]")
            layer=page.locator(".tidal-draw")
            layer.wait_for()
            tiles=layer.locator(".tidal-card")
            assert tiles.count()==(1 if case=="short" else 3)
            assert tiles.first.evaluate("el=>el.getAnimations().length>0")
            if case=="rival":
                assert layer.get_attribute("data-recipient")=="rival"
                assert not layer.locator("img").count()
                assert "Riki" not in layer.inner_html()
            else:
                assert layer.get_attribute("data-forced")=="true"
                assert "Riki" in layer.inner_text()
                assert ("Fatigue ×2" in layer.inner_text())==(case=="short")
            layer.wait_for(state="detached")
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
