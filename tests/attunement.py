"""Attunement and capacity cues for both players, with audio and reduced motion."""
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
          window.playedSamples=[];
          const start=AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start=function(...args){
            const result=start.apply(this,args);
            if(this.buffer) window.playedSamples.push(this.buffer.duration);
            return result;
          };
          const set=AudioParam.prototype.setValueAtTime;
          AudioParam.prototype.setValueAtTime=function(value,time){
            window.notes.push(value); return set.call(this,value,time);
          };""")
        for side, mana, auto in [(0,False,True),(0,False,False),(1,True,False),(0,True,False),(1,False,False)]:
            page.evaluate("""async ([side,mana,auto])=>{
              const c=await import("./commission.mjs?v=1.5.5");
              const r=c.beginRun("rush");
              c.faceOpponent(r,c.routes(r)[0]);
              const g=r.duel, p=g.players[side];
              g.active=side; g.turn=3; g.phase="attune";
              p.capacity=p.mana=3; p.manaBoosts=0; p.hand=[];
              p.affinities=["Water","Earth","Wind","Ice","Lightning","Dark","Light"];
              if(auto){p.manaBoosts=4;p.affinities.pop();p.broken={Light:5}}
              if(mana && side) p.affinities.push("Fire");
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
            }""",[side,mana,auto])
            page.emulate_media(reduced_motion="reduce" if not mobile else "no-preference")
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")
            if not side:
                page.tap('[data-action=attune][data-value='+('auto' if auto else 'mana' if mana else 'Fire')+']')
                confirm = page.get_by_role("button",name="Yes",exact=True)
                if not mana:
                    panel = page.locator(".confirm-element")
                    assert ("random element" if auto else "Fire") in panel.inner_text()
                    panel.get_by_role("button",name="No",exact=True).tap()
                    assert not page.locator(".attune-cue").is_visible()
                    page.tap('[data-action=attune][data-value='+('auto' if auto else 'Fire')+']')
                confirm.tap()
            cue=page.locator(".attune-cue")
            cue.wait_for()
            assert cue.get_attribute("data-owner")==("rival" if side else "self")
            assert ("+1 Mana" if mana else "Fire attuned") in cue.text_content()
            assert cue.evaluate("el=>el.getAnimations({subtree:true}).length>0")==mobile
            # Allow for the browser resampling the WAV to its output rate.
            duration = 0.632313 if mana else 0.400
            page.wait_for_function("d=>playedSamples.some(v=>Math.abs(v-d)<0.001)",arg=duration)
            if side:
                assert page.evaluate("notes.includes(294)")
            cue.wait_for(state="detached")
            if not side:
                page.wait_for_selector("[data-action=deploy]")
            assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
