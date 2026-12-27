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
      check(getComputedStyle(a.firstElementChild).backgroundImage.includes('flicker-field'),'atlas');
      const {reactToImpact,impactPose}=await import('/unit-view.mjs');
      check(!impactPose(['0 damage','+2 Ward','Sleep prevented']),'non-damage cues');
      check(impactPose(['Damage prevented'])==='protected','prevention');
      check(!reactToImpact(b,['−1 HP']),'guard keeps its own frames');
      const atlas=new Image();
      atlas.src='/art/flicker-reactions.webp';
      await atlas.decode();
      check(atlas.naturalWidth*5*260===atlas.naturalHeight*6*400,'reaction grid');
      for(let i=0;i<5;i++){
        a.innerHTML=spriteMarkup({id:'runner',specialArt:i?'alternate-'+i:'regular'});
        for(const [label,column] of [['−1 HP · Ward absorbed 2',1],['Ward absorbed 1',4]]){
          const reaction=reactToImpact(a,[label]);
          reaction.pause();reaction.currentTime=180;
          const style=getComputedStyle(a.firstElementChild);
          check(style.backgroundImage.includes('flicker-reactions'),'reaction texture');
          check(parseFloat(style.backgroundPositionX)===column*20,'contact column');
          check(parseFloat(style.backgroundPositionY)===i*25,'variant row');
          reaction.finish();
          check(style.backgroundImage.includes('flicker-field'),'home restored');
        }
      }
      a.innerHTML=spriteMarkup({id:'runner'});
      const source=a.querySelector(".unit-sprite");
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
        const anim=el.getAnimations()[0];anim.pause();anim.currentTime=anim.effect.getTiming().duration*.5;
      }
      check(rect(moving[0]).left>initial+80 && rect(moving[1]).left<rect(b.firstChild).left-80,'both moved');
      const recoil=reactToImpact(a,['−1 HP']);
      check(recoil.effect.target===moving[0].firstElementChild,'react on moving actor');
    }""")
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("""async () => {
      const {reactToImpact}=await import('/unit-view.mjs');
      if(reactToImpact(document.querySelector('[data-battle-target="u1"]'),['−1 HP']))
        throw Error('reduced motion');
    }""")

    # Drive actual duel controls, including the render between declaring and hitting.
    page = browser.new_page(viewport={"width":390, "height":820}, reduced_motion="no-preference")
    page.goto(f"http://127.0.0.1:{server.server_port}/?chapter=1", wait_until="domcontentloaded")
    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    def lesson(action):
        page.locator(f'#app:not([inert]) .lesson-focus[data-action="{action}"]').first.click()

    for name in ["Catch the flask", "Next ▸", "Next ▸", "Take Gart’s chair"]:
        click(name)
    lesson("choose-card")
    lesson("cast")
    click("Details for Workshop Guard")
    click("Show this unit as a sprite")
    page.locator(".field-entry .unit-sprite").wait_for()
    for action in ["deploy", "attacks", "attune", "deploy"]:
        lesson(action)
    page.locator('.lesson-focus[data-action="attack-unit"]').wait_for()
    page.evaluate("""() => {
      const home = () => document.querySelector('.field-entry .unit-sprite');
      const start = home().getBoundingClientRect();
      window.travel = {step:0, strike:0, hit:false, double:false, frames:{}};
      // Sample the actual strike at contact even when CI drops animation frames.
      // Restore the original times so the live travel and cleanup still run.
      const contact = new MutationObserver(() => {
        const layer = document.querySelector('.sprite-flight[data-motion="strike"]');
        if (!layer) return;
        const move = layer.getAnimations()[0];
        const pose = layer.firstElementChild.getAnimations()[0];
        if (!move || !pose) return;
        contact.disconnect();
        const times = [move.currentTime, pose.currentTime];
        try {
          const midpoint = move.effect.getTiming().duration * .5;
          move.currentTime = midpoint;
          pose.currentTime = midpoint;
          sample(false);
        } finally {
          move.currentTime = times[0];
          pose.currentTime = times[1];
        }
      });
      contact.observe(document.body, {childList:true, subtree:true});
      function sample(schedule = true) {
        const layer = document.querySelector('.sprite-flight');
        if (layer) {
          const dx = layer.getBoundingClientRect().left - start.left;
          const phase = layer.dataset.motion;
          if (schedule !== false) travel[phase] = Math.max(travel[phase],dx);
          if (home() && getComputedStyle(home()).visibility === 'visible') travel.double = true;
          const actor = layer.firstElementChild;
          const style = getComputedStyle(actor);
          if (phase==='strike') {
            const pose = style.visibility + " " + style.backgroundPositionX;
            travel.frames[pose] = Math.max(travel.frames[pose] || 0,Math.round(dx));
          }
          if (phase==='strike' && dx > 100 && getComputedStyle(actor).visibility==='visible'
              && Math.abs(parseFloat(getComputedStyle(actor).backgroundPositionX)-300/7)<.1)
            travel.hit = true;
        }
        if (schedule !== false) requestAnimationFrame(sample);
      }
      sample();
    }""")
    lesson("attack-unit")
    page.wait_for_function("travel.step > 18")
    lesson("attacks")
    page.get_by_role("button", name="Continue", exact=True).wait_for()
    page.locator(".sprite-flight").wait_for(state="detached")
    measured = page.evaluate("travel")
    print("Guard melee", measured)
    assert measured["hit"] and not measured["double"], measured
    page.locator(".field-entry .unit-sprite").wait_for()
    browser.close()
