"""Verify Rival Fragile and Rally Horn feedback."""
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
        page.add_init_script("""localStorage.setItem('metarikor-sound','on');
          window.notes=[];
          const set=AudioParam.prototype.setValueAtTime;
          AudioParam.prototype.setValueAtTime=function(value,time){
            window.notes.push(value); return set.call(this,value,time);
          };""")
        for case in ("rally", "fragile"):
            page.evaluate("""async mode=>{
              const c=await import("./commission.mjs");
              const r=c.beginRun("alchemist-trio");
              c.faceOpponent(r,c.routes(r)[0]);
              const g=r.duel, [p,q]=g.players;
              g.active=1; g.turn=5; g.phase="deploy";
              const entry=id=>({id,uid:++g.seq});
              const unit=id=>({...entry(id),hp:3,ward:0,items:[],boost:0,exhausted:false,fresh:false});
              p.mana=0; p.hand=[];
              q.mana=6;
              const horn=mode==="rally";
              q.hand=[entry(horn?"rally-horn":"incendiary-flask")];
              q.board=horn?[unit("glacial-wolf"),unit("crystal-sabertooth")]:[];
              p.board=horn?[]:[unit("glacial-wolf")];
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
            }""",case)
            page.emulate_media(reduced_motion="no-preference" if mobile else "reduce")
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")
            notice = page.wait_for_selector(".status-"+case)
            print(mobile,notice.inner_text(),flush=True)
            assert "Rival" in notice.inner_text()
            horn = case == "rally"
            side = ".rival-side" if horn else ".viewer-side"
            markers = page.locator(side+" .effect-"+case)
            assert markers.count() == (2 if horn else 1)
            assert all(("+1 ATK" if horn else "Fragile") in label for label in markers.all_text_contents())
            assert page.evaluate("window.notes").count(292 if horn else 2970) == 1
            assert not errors, errors
            page.wait_for_selector(".status-"+case,state="detached")
        page.close()
    browser.close()
    server.shutdown()
