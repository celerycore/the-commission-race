"""Verify Potion and Ribbon cues on individual player and rival Units."""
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
        page.goto(url)
        page.add_init_script("""localStorage.setItem('metarikor-sound','on');
          window.notes=[];
          const set=AudioParam.prototype.setValueAtTime;
          AudioParam.prototype.setValueAtTime=function(value,time){
            window.notes.push(value); return set.call(this,value,time);
          };""")
        for case in ("cleanse", "ribbon", "thaw"):
            ribbon = case != "cleanse"
            page.evaluate("""async mode=>{
              const ribbon=mode!=="cleanse";
              const c=await import("./commission.mjs?v=1.5.6");
              const r=c.beginRun("alchemist-trio");
              c.faceOpponent(r,c.routes(r)[0]);
              const g=r.duel, [p,q]=g.players;
              g.active=0; g.turn=4; g.phase="deploy";
              const entry=id=>({id,uid:++g.seq});
              p.mana=6; p.hand=[entry(ribbon?"incendiary-flask":"golden-recovery-potion")];
              q.mana=0; q.hand=[];
              const u={...entry("automaton"),hp:3,ward:0,boost:0,items:[]};
              if(mode==="thaw") {u.id="number-five";u.frozenUntil=7;q.board=[u];}
              else if(ribbon) {u.items=[entry("ribbon")]; q.board=[u];}
              else {u.sleepTurns=0; p.board=[u];}
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(r));
            }""",case)
            page.emulate_media(reduced_motion="no-preference" if mobile else "reduce")
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")
            page.tap(".hand-card")
            side = ".rival-side" if ribbon else ".viewer-side"
            if ribbon:
                page.tap(side+" [data-action=target]")
            page.wait_for_selector("#battle-action[open]")
            if page.is_visible("#battle-action [data-action=target]"):
                page.locator("#battle-action [data-action=target]").first.tap()
            page.tap("#battle-action [data-action=cast]")
            cue = page.locator(".status-notice")
            cue.wait_for()
            if case == "thaw":
                assert "Thawed" in cue.inner_text() and "Number Five" in cue.inner_text()
                assert page.locator(side+" .effect-thaw i").count() == (10 if mobile else 0)
                page.wait_for_function("notes.includes(2240)")
                page.wait_for_selector(".status-on-thaw")
                assert "On Thaw triggered" in cue.inner_text() and "Number Five" in cue.inner_text()
                assert "On Thaw" in page.inner_text(side+" .battle-effect-label")
                page.wait_for_function("notes.includes(1976)")
                cue.wait_for(state="detached")
                assert not errors, errors
                continue
            label = "Burn prevented" if ribbon else "Sleep removed"
            assert label in cue.inner_text() and "Florez Automaton" in cue.inner_text()
            assert label in page.inner_text(side+" .battle-effect-label")
            assert page.locator(side+" .battle-effect-shapes").evaluate("el=>getComputedStyle(el,'::before').animationName!=='none'") == mobile
            page.wait_for_function("note=>notes.includes(note)",arg=1320 if ribbon else 1760)
            cue.wait_for(state="detached")
            assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
