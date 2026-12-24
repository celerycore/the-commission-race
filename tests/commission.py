"""Play the final attack, edit the reward on touch screens, and check mode isolation."""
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
    page = browser.new_page(viewport={"width": 360, "height": 690}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.add_init_script("Math.random = () => 0.999999")
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(f"http://127.0.0.1:{server.server_port}/")

    def tap(action):
        page.locator(f'[data-action="{action}"]:enabled:visible').first.tap()

    def run():
        return page.evaluate("JSON.parse(localStorage.getItem('cr-grand-commission-v1'))")

    def open_run():
        page.tap('.masthead [data-value="commission"]')
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    open_run()
    assert page.locator('[data-action="gc-choose"]').count() == 4
    tap("gc-choose")
    assert page.locator('[data-action="gc-fight"]').count() == 2
    assert page.locator(".gc-track small").all_inner_texts() == ["21 max", "24 max", "27 max", "30 max", "33 max"]
    assert "Your deck · 21/21" in page.inner_text(".gc-heading")
    page.tap('[data-action="gc-inspect"][data-value="all-element"]')
    page.tap('#gc-deck [data-value="prism-slime"]')
    assert "Grand Commission only" in page.inner_text("#card-details")
    page.tap("#card-details form button")
    page.tap("#gc-deck form button")
    tap("gc-fight")
    tap("mulligan")
    page.wait_for_selector('[data-action="attune"]')
    tap("duel-menu")
    tap("restart")
    assert page.is_visible("#yours")
    assert run()["duel"]["phase"] == "attune"
    open_run()
    tap("gc-resume")
    page.wait_for_selector('[data-action="attune"]')

    # Resume a one-hit win to exercise the actual attack, rival response and
    # result button without an entire manual match in the browser test.
    page.evaluate("""() => {
      const key = "cr-grand-commission-v1";
      const run = JSON.parse(localStorage.getItem(key));
      const g = run.duel;
      const [p, q] = g.players;
      g.phase = "attack";
      p.board = [{ ...p.hand.shift(), hp: 3, items: [], boost: 0, ward: 0, fresh: false, exhausted: false }];
      q.hp = 1;
      p.mana = q.mana = 0;
      localStorage.setItem(key, JSON.stringify(run));
    }""")
    page.reload()
    open_run()
    tap("gc-resume")
    tap("attack-unit")
    tap("attacks")
    tap("gc-result")
    assert run()["phase"] == "reward"
    assert page.locator('[data-action="gc-cut"]:enabled').count() == 0
    assert "0/5 taken · 21/24 cards" in page.inner_text(".gc-tally")
    for _ in range(3):
        tap("gc-take")
    assert page.locator('[data-action="gc-take"]:enabled').count() == 0
    assert "3/5 taken · 24/24 cards" in page.inner_text(".gc-tally")
    for _ in range(2):
        tap("gc-cut")
        tap("gc-take")
    assert len(run()["edits"]["added"]) == 5
    assert page.locator('[data-action="gc-take"]:enabled').count() == 0
    tap("gc-cut")
    assert len(run()["edits"]["removed"]) == 3
    page.reload()
    open_run()
    assert "5/5 taken · 23/24 cards" in page.inner_text(".gc-tally")
    tap("gc-restore")
    tap("gc-return")
    tap("gc-commit")
    assert len(run()["deck"]) == 23
    assert "Your deck · 23/24" in page.inner_text(".gc-heading")
    assert len(run()["rival"]) == 24
    # A route saved under the previous 33-card limit keeps its cards until
    # the player chooses which ones to remove.
    page.evaluate("""() => {
      const key = "cr-grand-commission-v1";
      const run = JSON.parse(localStorage.getItem(key));
      run.deck.push("water-ball", "shock-capsule", "petrification");
      localStorage.setItem(key, JSON.stringify(run));
    }""")
    page.reload()
    open_run()
    assert "26/24 cards" in page.inner_text(".gc-tally")
    assert page.is_disabled('[data-action="gc-commit"]')
    tap("gc-cut")
    assert page.is_disabled('[data-action="gc-commit"]')
    tap("gc-cut")
    tap("gc-commit")
    assert len(run()["deck"]) == 24
    assert len(run()["history"]) == 1
    page.tap('[data-action="gc-facility"][data-value="barrier"]')
    tap("gc-fight")
    assert run()["duel"]["players"][0]["config"]["modules"] == ["barrier"]
    assert len(run()["encounter"]) == 24
    tap("duel-menu")
    tap("restart")
    page.tap('.masthead [data-value="builder"]')
    assert not page.locator('#catalog [data-value="prism-slime"]').count()
    assert not page.locator('#catalog [data-value="chihiro"]').count()
    page.tap('.masthead [data-value="gallery"]')
    page.fill("#gallery-search", "Grand Commission")
    assert page.locator(".gallery-card").count() == 37
    page.tap('.masthead [data-value="duel"]')
    assert "20 HP" in page.inner_text(".config-card:first-child")
    tap("start")
    assert page.inner_text(".player-hand [data-pile=deck] b") == "16"
    tap("duel-menu")
    tap("restart")
    open_run()
    tap("gc-abandon")
    page.tap("#gc-abandon button[autofocus]")
    assert run()["phase"] == "duel"
    tap("gc-abandon")
    tap("gc-forfeit")
    assert run() is None
    assert not errors, errors
    print("Commission victory, five picks, saved edits, removal, facilities and isolation passed")
    browser.close()
    server.shutdown()
