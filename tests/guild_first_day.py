"""Check the Guild save boundary, portrait controls and both Guards in Chapter 1."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(Quiet, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    base = f"http://127.0.0.1:{server.server_port}/"
    sizes = [(320, 568), (360, 800), (390, 844)]
    page = browser.new_page(viewport=dict(width=320, height=568), has_touch=True, is_mobile=True)
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    story = page.locator("#guild-home .guild-story")
    motion = page.locator(".guild-motion")
    mana = page.locator(".mana-panel strong")
    hand = page.locator(".hand-card")
    unit = page.locator(".viewer-side .field-card")
    coach = page.locator(".coach")

    def tap(label):
        page.get_by_text(label, exact=True).tap()

    def step(action):
        return page.locator(f"#app:not([inert]) .lesson-focus[data-action={action}]")

    def layout():
        for w, h in sizes:
            page.set_viewport_size(dict(width=w, height=h))
            # Check real hit boxes including the crystal in its separate dock.
            issues = page.evaluate("""() => {
              const elements = ['#sound-note','.tutorial-skip','.story-help',
                 '.decision-controls button','.hand-card','.field-card','.coach section',
                 '.mana-panel','.guild-mana','.workshop h3','.workshop-hp','.turn-progress']
              const boxes = elements.flatMap(s=>Array.from(document.querySelectorAll(s),
                e=>[s,e.getBoundingClientRect(),e]))
              const errors=[]
              boxes.forEach(([s,r,e],i)=>{
                if(r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1)
                  errors.push(s+' clipped')
                if(e.matches('button') && r.height < 43.9)errors.push(s+' too short')
                if(s==='.coach section' && e.scrollHeight>e.clientHeight+1)errors.push('coach overflow')
                for(const [other,b] of boxes.slice(i+1)){
                  if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1 &&
                     Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)
                    errors.push(s+' overlaps '+other)
                }
              })
              return errors
            }""")
            assert not issues, (w, h, issues)

    page.goto(base)
    page.locator("#sound-note").tap()
    page.locator("#guild-radio[open]").wait_for()
    page.keyboard.press("Escape")
    page.locator(".guild-settings").tap()
    # Observe actual portrait draws rather than only checking the setting.
    page.locator(".guild-portrait canvas").wait_for()
    page.evaluate("""() => {
        window.draws = 0
        const draw = CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage = function(...args){
          if(this.canvas.closest('.guild-portrait'))window.draws++
          return draw.apply(this,args)
        }
    }""")
    motion.tap()
    page.wait_for_function("window.draws > 0")
    page.evaluate("window.draws=0")
    page.wait_for_timeout(250)
    assert page.evaluate("window.draws") == 0
    motion.tap()
    page.wait_for_function("window.draws > 2")
    assert page.evaluate("localStorage.getItem('cr-guild-quality')") == "auto"

    story.tap()
    page.locator(".stage canvas[aria-label=Mizuki]").wait_for()
    page.locator(".register .flask").wait_for()
    tap("Catch both")
    page.reload()
    expect(story).to_contain_text("Resume scene")
    story.tap()
    expect(page.locator(".speech")).to_contain_text("my tea")
    tap("Next ▸")
    tap("Next ▸")
    tap("Take Gart’s chair")
    step("choose-card").tap()
    step("cast").wait_for()
    expect(mana).to_have_text("2/2")
    page.locator(".tutorial-skip").tap()
    tap("Cancel")
    expect(hand).to_have_attribute("aria-pressed", "true")
    step("cast").tap()
    step("deploy").wait_for()
    expect(mana).to_have_text("0/2")
    page.locator(".tutorial-skip").tap()
    tap("Skip to lobby")
    page.reload()
    expect(story).to_contain_text("Restart practice")
    story.tap()
    step("choose-card").wait_for()
    expect(mana).to_have_text("2/2")
    assert unit.count() == 0 and hand.count() == 1
    expect(coach).to_contain_text("Tap Workshop Guard")
    layout()
    step("choose-card").tap()
    step("cast").wait_for()
    layout()
    step("cast").tap()
    step("deploy").tap()
    step("attacks").wait_for()
    expect(page.locator(".guild-state")).to_have_text("New")
    unit.tap()
    expect(coach).to_contain_text("Ready on your next turn")
    step("attacks").tap()
    step("attune").wait_for()
    expect(mana).to_have_text("3/3")
    expect(page.locator(".guild-mana")).to_contain_text("4 boosts left")
    expect(page.locator(".guild-state")).to_have_text("Ready")
    expect(coach).to_contain_text("Tap Mana Boost")
    layout()
    step("attune").tap()
    step("deploy").tap()
    page.locator(".story-quiet [data-action=attack-unit]").wait_for()
    hand.tap()
    expect(coach.locator("strong")).to_have_text("Miko")
    expect(coach).to_contain_text("still in your hand")
    expect(mana).to_have_text("4/4")
    expect(page.locator(".guild-mana")).to_contain_text("3 boosts left")
    assert hand.count() == 1 and not page.locator(".lane-lines").count()
    layout()
    step("attack-unit").tap()
    page.locator('[data-strike=p1]').wait_for()
    expect(page.locator(".guild-damage")).to_have_text("3 damage")
    expect(page.locator(".rival-side .workshop-hp")).to_have_text("3/20")
    step("attacks").tap()
    result = page.locator("[data-action=graduation-result]")
    result.wait_for()
    expect(page.locator(".viewer-side .workshop-hp")).to_have_text("20/20")
    expect(page.locator(".rival-side .workshop-hp")).to_have_text("0/20")
    assert page.evaluate("localStorage.getItem('atelierLessons')") is None
    result.tap()
    assert page.evaluate("JSON.parse(localStorage.getItem('atelierLessons'))") == [1]
    tap("Back to Story")
    tap("Main menu")
    expect(story).to_contain_text("Nothing Is Free")
    # A graduated save should offer a copy, then feature Grand Commission.
    page.evaluate("localStorage.setItem('atelierLessons','[1,2,3,4,5,6,7]')")
    page.reload()
    page.locator(".guild-list").tap()
    tap("Deck Lab · Add Gart to a copy")
    for label in ["− Lantern Acolyte", "+ Gart Bernstein", "Save & use deck"]:
        page.locator(".edit-tip").get_by_text(label, exact=True).tap()
    page.locator(".guild-run.guild-feature").wait_for()
    saved = page.evaluate("JSON.parse(localStorage.getItem('metarikor-decks-v2'))")
    assert len(saved) == 1
    cards = saved[0]["cards"]
    assert len(cards) == 21 and cards.count("gart") == 1 and "acolyte" not in cards
    page.locator("#guild-home [data-tab=duel]").tap()
    expect(page.locator("#yours")).to_have_attribute("value", saved[0]["id"])
    assert not errors, errors
    browser.close()
    server.shutdown()
