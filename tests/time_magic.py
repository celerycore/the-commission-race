"""Verify time cues, grouped sounds, redraws, mute and reduced motion."""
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
    for width, height in [(360, 690), (1280, 800), (844, 390)]:
        page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True,
                                is_mobile=width < 900, reduced_motion="reduce" if height < 400 else "no-preference")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(16000)
        page.add_init_script("Math.random = () => 0.58")  # D6 face four
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)

        def resume(phase):
            page.evaluate("""async phase => {
              const c = await import("./commission.mjs");
              const run = c.beginRun("rush");
              c.faceOpponent(run, c.routes(run)[0]);
              const g = run.duel;
              g.active = 0;
              g.phase = phase;
              g.turn = 5;
              const [p,q] = g.players;
              p.hand = [];
              q.hand = [];
              p.mana = q.mana = 0;
              const unit = (id, extra) => ({id,uid:++g.seq,hp:5,ward:0,boost:0,items:[],fresh:false,exhausted:false,...extra});
              p.board = [unit("automaton")];
              q.board = [unit("sentry")];
              localStorage.setItem(c.SAVE_KEY,c.serializeRun(run));
            }""", phase)
            page.reload()
            page.tap("nav [data-value=commission]")
            page.tap("[data-action=gc-resume]")

        resume("deploy")
        page.wait_for_selector(".arena .field-entry")
        page.evaluate("""async reduced => {
          const {arrivals} = await import("./battle-effects.mjs?v=time1");
          const audio = await import("./sound.mjs?v=time1");
          audio.setSoundEnabled(true);
          const ctx = audio.mixerContext();
          await ctx.resume();
          const tones = [];
          const original = ctx.createOscillator.bind(ctx);
          ctx.createOscillator = () => {
            const node = original();
            const pitch = node.frequency.setValueAtTime.bind(node.frequency);
            node.frequency.setValueAtTime = (f,t) => { tones.push(f); return pitch(f,t); };
            return node;
          };
          const arena = document.querySelector(".arena");
          const live = document.querySelector("#battle-effect-announcement");
          const entries = [...arena.querySelectorAll(".field-entry")];
          if (entries.length !== 2) throw Error("missing Units");
          const snapshot = () => new Map(entries.map(({dataset:d})=>[d.battleTarget,d.time+":"+d.until]));
          for (const [time,hz] of [["Haste",440],["Slow",590],["Stasis",1175]]) {
            const before = snapshot();
            tones.length = 0;
            entries.forEach(e=>e.dataset.time=time);
            const done = arrivals(arena,before,live);
            const cues = [...arena.querySelectorAll(".time-pulse")];
            if (cues.length !== 2 || !live.textContent.includes(time)) throw Error("missing "+time);
            for (const cue of cues) {
              if (cue.dataset.effect!==time || getComputedStyle(cue).pointerEvents!=="none")
                throw Error("wrong effect");
              if (Boolean(cue.getAnimations({subtree:true}).length)===reduced) throw Error("motion setting");
            }
            await done;
            await arrivals(arena,snapshot(),live);
            if (tones.filter(f=>f===hz).length!==1) throw Error(time+" sound count "+tones);
            if (arena.querySelector(".time-pulse")) throw Error("cue leaked");
          }
          audio.setSoundEnabled(false);
          const before = snapshot();
          tones.length=0;
          entries[0].dataset.time="Haste";
          entries[1].dataset.time="";
          const done = arrivals(arena,before,live);
          if (arena.querySelectorAll(".time-pulse").length!==1) throw Error("mute or expiry");
          await done;
          if (tones.length) throw Error("muted cue played");
        }""",height < 400)
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
