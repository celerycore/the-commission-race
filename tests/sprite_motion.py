"""Check actual sprite travel, strike frame and cleanup in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":390, "height":820}, reduced_motion="no-preference")
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html")
    page.set_content('<link rel="stylesheet" href="/atelier.css"><section id="battlefields"><p class="arena-message"></p></section>')
    page.evaluate("""async () => {
      const {playBattleEffects} = await import('/battle-effects.mjs');
      const {spriteMarkup,onlineSprites} = await import('/unit-view.mjs');
      const arena = document.querySelector('#battlefields');
      const check=(b,s)=>{if(!b) throw Error(s)};
      function side(id,key,x,y,rival) {
        const entry=document.createElement('div');
        entry.className=rival?'rival-side':'viewer-side';
        entry.dataset.battleTarget=key;
        entry.style.cssText='position:fixed;left:'+x+'px;top:'+y+'px;width:55px;height:100px;overflow:hidden';
        entry.innerHTML=spriteMarkup({id,uid:1});
        arena.append(entry);
        return entry;
      }
      const a=side('runner','u1',24,390,false);
      const b=side('wg','u2',302,215,true);
      const workshop=side('other','p1',302,55,true);
      const rect=e=>e.getBoundingClientRect();
      const source=a.querySelector('.unit-sprite');
      check(getComputedStyle(source).backgroundImage.includes('flicker-field'),'atlas');
      const initial=rect(source).left;
      const effects=[{kind:'clash',target:'p1',name:'Rival',source:'Flicker Blade',label:'−1 HP',
                      strike:{origin:'u1',lane:1,blocked:false,counter:false}}];
      const replay=playBattleEffects(arena,effects,document.createElement('p'));
      const flight=document.querySelector('.sprite-flight');
      check(flight && source.style.visibility==='hidden','sprite left home');
      const motion=flight.getAnimations()[0], pose=flight.firstElementChild.getAnimations()[0];
      for(const anim of [motion,pose]){
        anim.pause(); anim.currentTime=anim.effect.getTiming().duration*.5;
      }
      check(rect(flight).left>initial+170 && rect(flight).top<150,'reached Workshop');
      check(Math.abs(parseFloat(getComputedStyle(flight.firstElementChild).backgroundPositionX)-300/7)<.1,'attack frame');
      check(rect(a).left===24,'slot did not move');
      motion.finish();pose.finish();
      await replay;
      check(!flight.isConnected && !source.style.visibility,'returned');
      const clash={active:0,lastClash:[{attacker:{uid:1},blocker:{uid:2},damageToAttacker:3}]};
      check(onlineSprites(arena,clash,0).length===2,'paired strike');
      const moving=[...document.querySelectorAll('.sprite-flight')];
      for(const el of moving) {
        const anim=el.getAnimations()[0];anim.pause();anim.currentTime=450;
      }
      check(rect(moving[0]).left>initial+80 && rect(moving[1]).left<rect(b.firstChild).left-80,'both moved');
    }""")
    browser.close()
