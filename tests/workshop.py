"""Check the visible Workshop actions on a phone."""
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
      const run = c.beginRun("rush");
      c.faceOpponent(run,c.routes(run)[0]);
      const g=run.duel, [p,q]=g.players;
      g.active=0; g.phase="deploy"; g.turn=5;
      p.config={modules:["mana"],reinforce:0};
      p.mana=p.capacity=3;
      p.board=["rosewood-elf","sanctuary-fowl","marionette-prototype"].map(id=>({
        id,uid:++g.seq,hp:1,items:[],ward:0,boost:0,exhausted:false,fresh:false
      }));
      localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
    }""")
    page.reload()
    page.tap('nav [data-value=commission]')
    page.tap('[data-action=gc-resume]')
    page.wait_for_selector('.skill-dock [data-action=facility-use]')
    page.tap('.skill-dock [data-action=facility-use]')
    page.wait_for_selector('.temporary')
    assert "+1 turn" in page.inner_text('.temporary')
    assert page.locator('.skill-dock [data-action=facility-use]').count()==0
    page.tap('[aria-label^="Exhaust Sanctuary Fowl"]')
    page.tap('[aria-label^="Exhaust Rosewood Elf"]')
    page.wait_for_selector('#app:not([inert]) .battlefield-screen')
    p=page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1')).duel.players[0]")
    assert (p["mana"],p["capacity"],p["usableMana"],p["temporaryMana"])==(6,3,2,1)
    assert not errors,errors
    browser.close()
    server.shutdown()
