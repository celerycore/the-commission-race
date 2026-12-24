"""Check target selection, landing, shot and impact in Grand Commission."""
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
    for name, hp, width in [("foxfire", 1, 390), ("draw-bow", 1, 390), ("mira-golden-howitzer", 3, 1280)]:
        page = browser.new_page(viewport=dict(width=width, height=800),has_touch=True)
        page.set_default_timeout(16000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("Math.random=()=>0.22;localStorage.setItem('cr-story-v1','{}')")
        page.goto(url)
        target = page.evaluate("""async ([id,hp])=>{
          const c=await import("./commission.mjs");
          const run=c.beginRun("rush");
          c.faceOpponent(run,c.routes(run)[0]);
          const g=run.duel, [p,q]=g.players;
          g.active=0; g.phase="deploy"; g.turn=5;
          p.mana=10; p.affinities=["Fire"]; p.hand=[{id,uid:++g.seq}]; p.board=[];
          q.hand=[]; q.mana=0;
          q.board=[{id:"automaton",uid:++g.seq,hp,ward:0,boost:0,items:[],fresh:false,exhausted:false}];
          localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
          return "u"+g.seq;
        }""",[name,hp])
        page.reload()
        page.tap("nav [data-value=commission]")
        page.tap("[data-action=gc-resume]")
        page.tap(".hand-card")
        if name == "draw-bow":
            page.tap(f'[data-action=target][data-value="{target}"]')
            assert not page.locator(".summon-fx,.deploy-bolt").count()
        page.evaluate("""target => {
          window.events=[];
          const selectors=[".field-card-reveal",".summon-fx","video[src*=Mira]",".deploy-bolt",
            '[data-battle-target="'+target+'"] .effect-hit'];
          new MutationObserver(()=>{
            for(const selector of selectors) {
              if(!document.querySelector(selector)||events.some(e=>e[0]===selector)) continue;
              events.push([selector,document.querySelectorAll(".field-entry").length,
                Boolean(document.querySelector(".summon-fx")),performance.now()]);
            }
          }).observe(document.body,{childList:true,subtree:true});
        }""",target)
        page.tap('[data-action=cast]:visible')
        page.wait_for_function("events.length && !document.querySelector('#app[inert]')")
        events = page.evaluate("events")
        print(events)
        expected = [".field-card-reveal", ".summon-fx"]
        if name.startswith("mira"):
            expected.append("video[src*=Mira]")
        expected.extend([".deploy-bolt",f'[data-battle-target="{target}"] .effect-hit'])
        assert [e[0] for e in events] == expected
        assert events[0][1] == 1 and all(e[1]==2 for e in events[1:])
        assert all(not e[2] for e in events[2:])
        assert events[-1][3] - events[-2][3] >= 300
        assert page.locator(".field-entry").count()==(1 if hp==1 else 2)
        assert not errors, errors
        print(name,"passed")
        page.close()
    browser.close()
