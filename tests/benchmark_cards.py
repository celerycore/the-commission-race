"""Verify deck access, Gallery artwork, friendly plays and the rival's unpreventable hit warning."""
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
                                is_mobile=mobile,has_touch=True,reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(15000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        page.tap("nav [data-value=builder]")
        ids = ["ribbon","rally-horn","brass-charger","clockwork-kestrel","magic-missile","fortunes-gambit"]
        for i,key in enumerate(ids):
            assert page.locator(f"#catalog [data-action=add][data-value={key}]").count() == int(i < 4)
        page.tap("nav [data-value=gallery]")
        for i,key in enumerate(ids):
            entry = page.locator(f".gallery-card[data-value={key}]")
            assert f"#{125+i}" in entry.inner_text()
            assert entry.locator("img").evaluate("async el => {await el.decode();return el.naturalWidth > 0}")
        page.tap(".gallery-card[data-value=magic-missile]")
        assert "Grand Commission only" in page.inner_text("#card-details")
        assert "Soaked" not in page.inner_text("#card-details")
        page.tap("#card-details form button")

        def resume(rival, gambit=False):
            page.evaluate("""async ([rival,gambit]) => {
              const c = await import("./commission.mjs");
              const r = c.beginRun("rush");
              c.faceOpponent(r,c.routes(r)[0]);
              const g=r.duel, [p,q]=g.players;
              g.turn=7;
              g.active=rival?1:0;
              g.phase="deploy";
              const entry = id => ({id,uid:++g.seq});
              p.mana = 6;
              p.hand = (rival ? ["void"] : ["ribbon","rally-horn","magic-missile"]).map(entry);
              p.board = rival ? [] : [{...entry("automaton"),ward:0,hp:5,items:[],boost:0,sleepTurns:1}];
              p.hp = 1;
              p.ward = 4;
              q.mana = rival ? 1 : 0;
              q.hand = rival ? [entry("magic-missile")] : [];
              q.ward = 3;
              if (gambit) {
                p.hand = [entry("fortunes-gambit")];
                p.mana = 4;
                p.deck.unshift(...["automaton","brass-charger","runner","runner"].map(entry));
              }
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
            }""", [rival, gambit])
            page.reload()
            page.tap('nav [data-value=commission]')
            page.tap('[data-action=gc-resume]')

        def duel():
            return page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel")

        def confirm(key):
            page.tap('.field-confirm [data-action=cast]' if key in ('magic-missile','ribbon') else '#battle-action [data-action=cast]')
            cue = page.locator(f'.field-card-reveal[data-card={key}][data-source=friendly]')
            text = cue.inner_text()
            assert cue.locator("img").is_visible()
            page.wait_for_selector('#app:not([inert]) .battlefield-screen')
            return text

        resume(False)
        page.tap('.hand-card[aria-label^="Ribbon"]')
        assert page.locator('[data-action=recycle]').is_enabled()
        page.tap('.viewer-side [data-action=target]')
        assert "Auto Ward 1" in confirm("ribbon")
        badge = page.inner_text(".viewer-side .field-items")
        assert "Status immune" in badge and "Auto Ward 1" in badge and "+0 ATK" not in badge
        page.tap('.hand-card[aria-label^="Rally Horn"]')
        assert "+1 ATK" in confirm("rally-horn")
        assert duel()["players"][0]["board"][0]["boost"] == 1
        page.tap('.hand-card[aria-label^="Magic Missile"]')
        mode = "draw" if mobile else "no-draw"
        page.tap(f'.field-modes [data-action=card-mode][data-value={mode}]')
        page.tap('#battlefields [data-action=target][data-value=p1]')
        reveal = confirm("magic-missile")
        assert "1 unpreventable damage" in reveal and ("Draw a card" if mobile else "Do not draw") in reveal
        p,q = duel()["players"]
        assert [p["mana"],len(p["hand"]),q["hp"],q["ward"]] == [1,int(mobile),19,3]

        resume(False, gambit=True)
        page.tap('.hand-card[aria-label^="Fortune"]')
        confirm("fortunes-gambit")
        page.wait_for_selector(".gambit-card")
        assert page.locator(".gambit-card").count() == 2
        assert len(duel()["players"][0]["hand"]) == 2
        for remaining in [1, 0]:
            page.locator('.gambit-card .hand-card[aria-label*="0 mana"]').first.tap()
            page.tap('#battle-action [data-action=cast]')
            page.wait_for_selector('#app:not([inert]) .battlefield-screen')
            p = duel()["players"][0]
            assert len(p["faceDown"]) == remaining and p["mana"] == 0
            assert len(p["board"]) == 3 - remaining

        resume(True)
        alert = page.locator(".incoming-hit .arena-message")
        assert "1 unpreventable damage" in alert.inner_text() and "Lethal" in alert.inner_text()
        assert alert.evaluate("el => el.scrollWidth <= el.clientWidth+1 && el.scrollHeight <= el.clientHeight+1")
        page.tap('.hand-card[aria-label^="Void Screen"]')
        page.tap('#battle-action [data-action=cast]')
        page.wait_for_selector('.field-card-reveal.stopped[data-card=magic-missile]')
        page.wait_for_selector('#app:not([inert]) .battlefield-screen')
        assert duel()["players"][0]["hp"] == 1
        assert not errors,errors
        page.close()
    browser.close()
    server.shutdown()
