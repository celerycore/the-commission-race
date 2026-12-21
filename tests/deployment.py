"""Exercise deployment overlays on real board markup."""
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
        assert page.locator(".summon-fx").count() == 0
        page.evaluate("""async reduced => {
          const {arrivals} = await import("./battle-effects.mjs?v=flight1");
          const arena = document.querySelector(".arena");
          const entries = [...arena.querySelectorAll(".field-entry")];
          const ids = entries.map(e=>e.dataset.battleTarget);
          if (ids.length !== 2) throw Error("fixture missing");
          for (const known of [ids,ids.slice(0,1),ids.slice(1),[]]) {
            const finished = arrivals(arena, new Set(known));
            const fx = [...arena.querySelectorAll(".summon-fx")];
            const expected = reduced ? 0 : ids.length - known.length;
            if (fx.length !== expected) throw Error("wrong arrival count");
            for (const el of fx) {
              if (!el.querySelector(".card-art") || getComputedStyle(el).pointerEvents !== "none")
                throw Error("missing portrait or intercepted input");
              if (expected === 1 && !el.querySelector("b")?.textContent.trim())
                throw Error("missing name");
            }
            const results = await finished;
            if (results?.some(r=>r.status==="rejected")) throw Error("animation failed");
            if (arena.querySelector(".summon-fx")) throw Error("uncleared overlay");
          }
        }""",height < 400)
        assert not errors, errors
        page.close()
    browser.close()
    server.shutdown()
