"""A rival holds four mana, plays Earth Wall before blocks and uses Ward at Clash."""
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
        page = browser.new_page(viewport=dict(width=360, height=690) if mobile else dict(width=1280, height=800),
                                is_mobile=mobile, has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(18000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        page.evaluate("""async () => {
          const c = await import("./commission.mjs");
          const run = c.beginRun("rush");
          c.faceOpponent(run, c.routes(run)[0]);
          const g = run.duel;
          g.turn = 6;
          g.active = 0;
          g.phase = "deploy";
          const [p,q] = g.players;
          p.capacity = p.mana = 1;
          p.affinities = ["Wind"];
          p.hand = [{id:"slipstream", uid:++g.seq}];
          p.board = ["automaton","duelist"].map((id,i) =>
            ({id,uid:++g.seq,hp:i?1:5,items:[],ward:0,boost:0,exhausted:false,fresh:false}));
          q.hp = 2;
          q.capacity = q.mana = 4;
          q.affinities = ["Earth","Light"];
          q.hand = ["earth-wall","luminous"].map(id => ({id,uid:++g.seq}));
          localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
        }""")
        page.reload()
        page.tap("nav [data-value=commission]")
        page.tap("[data-action=gc-resume]")

        def tap(action, index=0):
            page.locator(f"#app:not([inert]) [data-action={action}]:enabled:visible").nth(index).tap()

        def duel():
            return page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel")

        def check_priority(lane, mana, pending):
            page.wait_for_selector("#app:not([inert]) [data-action=pass]:enabled")
            g = duel()
            assert g["window"]["actor"] == 0 and g["window"]["lane"] == lane
            assert g["players"][1]["mana"] == mana
            if lane == "clash":
                assert page.locator(".is-blocking .block-badge").first.inner_text() == "🛡️"
            assert [m["entry"]["id"] for m in g["window"]["queue"]] == pending
            tap("pass")

        tap("deploy")
        page.wait_for_selector("#app:not([inert]) [data-action=attack-unit]")
        assert duel()["phase"] == "attack" and duel()["players"][1]["mana"] == 4
        tap("attack-unit")
        tap("attack-unit", 1)
        tap("attacks")
        check_priority("pre-block", 2, ["earth-wall"])
        check_priority("clash", 2, [])
        check_priority("clash", 0, ["luminous"])
        page.wait_for_selector("#app:not([inert]) .battle-actions [data-action=deploy]")
        g = duel()
        assert g["phase"] == "post-deploy"
        assert g["players"][1]["hp"] == 2
        assert g["lastClash"][0]["blocker"]["id"] == "earthen-rampart"
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
