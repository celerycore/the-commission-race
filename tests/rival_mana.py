"""The solo rival funds Void Screen in the UI, preserving the human counter step."""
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
    for fresh in [False, True]:
        page = browser.new_page(viewport=dict(width=360, height=690) if fresh else dict(width=1280, height=800),
                                is_mobile=fresh, has_touch=True, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(15000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        page.evaluate("""async fresh => {
          const c = await import("./commission.mjs");
          const {play} = await import("./game.mjs");
          const run = c.beginRun("rush");
          c.faceOpponent(run, c.routes(run)[0]);
          const g = run.duel;
          delete g.commission; // A save from before the AI update
          g.active = 0;
          g.phase = "deploy";
          g.turn = 7;
          const [p,q] = g.players;
          p.hand = ["fireball","luminous"].map(id => ({id,uid:++g.seq}));
          p.mana = p.capacity = 6;
          p.affinities = ["Fire","Light"];
          q.hand = ["elysra","garts-dank-ritual","void"].map(id => ({id,uid:++g.seq}));
          q.hp = 4;
          q.mana = 0;
          q.capacity = 4;
          q.affinities = ["Dark"];
          q.board = [{id:"rosewood-elf",uid:++g.seq,hp:1,items:[],ward:0,boost:0,exhausted:false,fresh}];
          if (!play(g,p.hand[0].uid,"p1")) throw Error("Fireball failed");
          localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
        }""", fresh)
        page.reload()
        page.tap('nav [data-value=commission]')
        page.tap('[data-action=gc-resume]')

        def duel():
            return page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel")

        ritual = page.locator('.field-card-reveal[data-source=rival][data-card=garts-dank-ritual]')
        assert "MANA ACTION" in ritual.inner_text() and "+3 Usable Mana" in ritual.inner_text()
        counter = page.locator('.field-card-reveal[data-source=rival][data-card=void]')
        assert "Cancel Fireball" in counter.inner_text()
        page.wait_for_selector('#app:not([inert]) [data-action=pass]:enabled')
        g = duel()
        q = g["players"][1]
        assert g["window"]["used"] == [False, True]
        assert [m["entry"]["id"] for m in g["window"]["queue"]] == ["fireball","void"]
        assert q["board"][0]["exhausted"] == (not fresh)
        assert [c["id"] for c in q["hand"]] == ([] if fresh else ["elysra"])
        assert q["usableMana"] == q["mana"] == 1
        page.tap('[data-action=pass]')
        page.wait_for_selector('#app:not([inert]) [data-action=deploy]')
        q = duel()["players"][1]
        assert [q["hp"],q["mana"],q["usableMana"],q["capacity"]] == [4,0,0,4]
        assert [c["id"] for c in q["discard"]] == ["garts-dank-ritual","void"]
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
