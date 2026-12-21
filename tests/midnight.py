"""Exercise the three Midnight Elixir choices on touch and desktop."""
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
        page.set_default_timeout(6000)
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        page.tap('nav [data-value=gallery]')
        page.fill("#gallery-search","Midnight Elixir")
        page.tap("#gallery-results button")
        page.locator('#card-details img[src*=midnight-elixir]').evaluate('img => img.decode()')
        assert "Independent healing" in page.inner_text("#card-details")
        page.screenshot(path=f"/tmp/elixir-{mobile}.png")
        page.evaluate("""async () => {
          const c=await import("./commission.mjs");
          const r=c.beginRun("rush");
          c.faceOpponent(r,c.routes(r)[0]);
          const g=r.duel, [p,q]=g.players;
          g.turn=7; g.active=0; g.phase="deploy";
          const entry=id=>({id,uid:++g.seq});
          p.mana=6; p.hp=12; p.affinities=["Dark"];
          p.hand=Array.from({length:3},()=>entry("midnight-elixir"));
          p.board=[{...entry("automaton"),ward:0,hp:5,items:[],boost:0}];
          q.mana=0; q.hand=[];
          localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
        }""")
        page.reload()
        page.tap('nav [data-value=commission]')
        page.tap('[data-action=gc-resume]')
        for mode in ("quickstrike","exhaust","drain"):
            page.locator('.hand-card[aria-label^="Midnight Elixir"]').first.tap()
            assert not page.is_visible("#battle-action")
            page.tap(f'.field-modes [data-action=card-mode][data-value={mode}]')
            page.tap('#battlefields [data-action=target]')
            assert not page.is_visible("#battle-action")
            selected = page.locator(".board-target[aria-pressed=true]")
            try:
                selected.wait_for()
            except Exception:
                print(mode, mobile, errors, page.locator(".board-target, .field-confirm button").evaluate_all("els=>els.map(e=>e.outerHTML.slice(0,250))"))
                raise
            page.tap('.field-confirm [data-action=cast]')
            page.wait_for_function("n=>JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.players[0].hand.length===n",arg={"quickstrike":2,"exhaust":1,"drain":0}[mode])
            page.wait_for_selector('#app:not([inert]) .battlefield-screen')
        p=page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.players[0]")
        u=p["board"][0]
        assert u["quickstrikeThisTurn"] and u["exhausted"] and u["hp"]==4 and p["hp"]==13
        assert not errors, errors
        page.close()
