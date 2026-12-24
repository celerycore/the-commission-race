"""A phone player can fund a response with all three Grand Commission cards."""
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
    page = browser.new_page(viewport=dict(width=360, height=690), has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.evaluate("""async () => {
      const c = await import("./commission.mjs");
      const {play} = await import("./game.mjs");
      const run = c.beginRun("rush");
      c.faceOpponent(run, c.routes(run)[0]);
      const g = run.duel;
      g.active = 1;
      g.phase = "deploy";
      g.turn = 5;
      const [p,q] = g.players;
      p.hp = 4;
      p.mana = 0;
      p.capacity = p.baseCapacity = 3;
      p.affinities = ["Dark"];
      p.hand = ["elysra", "garts-dank-ritual", "void"].map(id => ({id,uid:++g.seq}));
      p.board = [{ id:"rosewood-elf",uid:++g.seq,hp:1,items:[],ward:0,boost:0,exhausted:false,fresh:false }];
      q.hand = [{id:"fireball",uid:++g.seq}];
      q.mana = 6;
      q.affinities = ["Fire"];
      if(!play(g,q.hand[0].uid,"p0")) throw Error("Fireball failed");
      localStorage.setItem(c.SAVE_KEY, c.serializeRun(run));
    }""")
    page.reload()
    page.tap('nav [data-value=commission]')
    page.tap('[data-action=gc-resume]')

    def state():
        page.wait_for_selector("#app:not([inert]) .battlefield-screen")
        return page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel")

    assert "Lethal" in page.inner_text(".incoming-hit .arena-message")
    page.tap('.skill-dock [data-action="mana-action"]')
    assert state()["players"][0]["usableMana"] == 1
    page.tap('.hand-card[aria-label^="Elysra, Dungeon Guide"]')
    assert page.locator('#battle-action [data-action=cast]').count() == 0
    page.tap('#battle-action [data-action="mana-action"]')
    assert state()["players"][0]["usableMana"] == 2
    page.tap('.hand-card:has(img[src*="#garts-dank-ritual"])')
    page.tap('#battle-action [data-action=cast]')
    duel = state()
    assert duel["players"][0]["usableMana"] == 4
    assert duel["players"][0]["capacity"] == 3
    assert duel["window"]["used"] == [False, False]
    assert "Lethal" in page.inner_text(".incoming-hit .arena-message")
    page.tap('.hand-card[aria-label^="Void Screen"]')
    page.tap('#battle-action [data-action=cast]')
    page.wait_for_selector('#app:not([inert]) .battlefield-screen:not(.incoming-hit)')
    p = state()["players"][0]
    assert p["hp"] == 4 and p["usableMana"] == 0 and p["mana"] == 0
    assert p["board"][0]["exhausted"]
    assert "elysra" not in [c["id"] for c in p["discard"]]
    assert not errors, errors
    browser.close()
    server.shutdown()
