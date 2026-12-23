"""Graduation must mount the same portrait battlefield as a regular solo duel."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    page.set_default_timeout(10000)

    def battlefield():
        board = page.locator(".duel-layout.battlefield-screen.sunset")
        board.wait_for()
        board.locator("#battlefields").wait_for()
        assert board.locator("#battlefields .battlefield .slot-grid").count() == 2
        board.locator("#hand-cards").wait_for()
        board.locator(".duel-tools").wait_for()
        assert page.locator(".lane, .piece, .phase.window").count() == 0
        return board.locator("#battlefields").evaluate("e => e.offsetWidth")

    page.goto(base)
    page.get_by_role("button",name="Skip",exact=True).click()
    page.locator("#tutorial-exit").get_by_text("Cancel").click()
    page.get_by_role("button",name="Skip",exact=True).click()
    page.locator("#tutorial-exit").get_by_text("Skip to lobby").click()
    page.locator('button[data-action="start"]').click()
    width = battlefield()
    for entry in ("", "chapter-7.html", "?chapter=7"):
        page.goto(base + entry)
        if not entry:
            page.locator("#graduation").click()
            assert page.url == base
            page.get_by_text("The Real Deal", exact=False).click()
        for _ in range(2):
            page.get_by_text("Next ▸", exact=True).click()
        if not entry:
            page.get_by_text("Register my deck", exact=True).click()
            for i in range(2):
                page.get_by_role("button", name=f"Defense Potion · {i} / 2").click()
            page.get_by_text("Borrow Lantern Acolyte", exact=True).click()
            page.get_by_text("Configure Workshop", exact=True).click()
            page.get_by_text("Duel Gart", exact=True).click()
        else:
            page.get_by_text("Duel Gart now", exact=True).click()
        assert battlefield() == width
        page.locator('[data-action="mulligan"]').click()
        page.locator('[data-action="attune"][data-value="mana"]').wait_for()
        print("Verified 360px graduation battlefield and Mana Boost", entry or "lobby")
    page.goto(base+"?chapter=1")
    for _ in range(2):
        page.get_by_text("Next ▸",exact=True).click()
    page.get_by_text("To the battlefield",exact=True).click()
    page.locator(".tutorial-skip").click()
    page.locator("#tutorial-exit").get_by_text("Skip to lobby").click()
    page.locator('button[data-action="start"]').wait_for()
    page.goto(base+"?chapter=1")
    for _ in range(2):
        page.get_by_text("Next ▸",exact=True).click()
    page.get_by_text("To the battlefield",exact=True).click()
    next_page = page.locator(".tour-next")
    for topic in ["Table"]*4 + ["Rules"]*3 + ["Controls"]:
        assert topic in page.locator(".coach strong").inner_text()
        assert page.locator(".hand-card").is_disabled()
        page.locator(".tour-light mask rect").first.wait_for(state="attached")
        page.locator(".tour-pointer").first.wait_for(state="attached")
        if "Table 4/8" in page.locator(".coach strong").inner_text():
            strip = page.locator(".turn-progress")
            assert strip.locator("b").inner_text() == "Deploy"
            assert "Attack" in strip.locator("span").inner_text()
            for width,height in [(320,568),(390,844),(1366,768)]:
                page.set_viewport_size(dict(width=width,height=height))
                assert strip.evaluate("s=>[...s.children].every(e=>e.scrollWidth<=e.clientWidth+1)")
        if topic == "Controls":
            for width,height in [(320,568),(390,844),(360,800)]:
                page.set_viewport_size(dict(width=width,height=height))
                page.wait_for_function("""() => {
                  const tip=document.querySelector('.tour-pointer')?.getScreenCTM()
                  const gem=document.querySelector('.hand-card .jewel-cost').getBoundingClientRect()
                  return tip && Math.abs(tip.e-gem.left+5)<2 &&
                    Math.abs(tip.f-gem.top-gem.height/2)<2 &&
                    document.querySelectorAll('.tour-pointer').length===1
                }""")
        next_page.tap()
    def required(action):
        page.locator(".lesson-focus[data-action="+action+"]").wait_for()
        page.locator(".tour-pointer").first.wait_for(state="attached")
        page.locator(".lesson-focus[data-action="+action+"]").tap()
    for action in ["choose-card","cast","deploy","attacks"]:
        required(action)
    next_page.wait_for()
    assert "Rival turn" in page.locator(".coach strong").inner_text()
    next_page.tap()
    next_page.wait_for()
    assert "Your turn" in page.locator(".coach strong").inner_text()
    next_page.tap()
    for action in ["attune","deploy","attack-unit","attacks"]:
        required(action)
    page.locator("[data-action=graduation-result]").wait_for()
    assert "Your Guard landed" in page.locator(".coach").inner_text()
    page.goto(base+"?chapter=4")
    for _ in range(2):
        page.get_by_text("Next ▸",exact=True).click()
    page.get_by_text("To the battlefield",exact=True).click()
    brand = page.locator('.hand-card[data-id="capital-guild-firebrand"]')
    ball = page.locator('.hand-card[data-id="fireball"]')
    brand.locator(".attune-state.extra").wait_for()
    # Exercise future two-element hands without changing the tutorial deck.
    await_row = """async card => {
      const {handSeals}=await import(document.querySelector('script[src*="ui.mjs"]').src);
      const {elementCosts}=await import(new URL('game.mjs', document.baseURI));
      const dual={elements:['Fire','Water'],cost:3};
      const row=card.querySelector('.element-seals');
      const original=row.innerHTML;
      try {
        for(const affinities of [[],['Fire'],['Water'],['Fire','Water']]){
          const seals=elementCosts({affinities},dual);
          const html=handSeals(seals,false,false,5-affinities.length,false);
          const tmp=document.createElement('div');
          tmp.innerHTML=html;
          row.innerHTML=tmp.firstChild.innerHTML;
          const expected=['+2','+1',''][affinities.length];
          if(row.textContent!==expected || row.offsetLeft+row.offsetWidth>card.clientWidth*.87+1)
            throw Error('Surcharge or row width: '+row.textContent);
          const icons=row.querySelectorAll('.element-icon');
          if(icons.length!==2) throw Error('Missing element');
          icons.forEach((icon,i)=>{
            const gray=getComputedStyle(icon).filter.includes('grayscale');
            if(gray===affinities.includes(dual.elements[i])) throw Error('Wrong element color');
          });
        }
      } finally {row.innerHTML=original}
    }"""
    assert "+1" in brand.inner_text() and "2" in brand.locator(".jewel-cost").inner_text()
    assert ball.locator(".attune-state.blocked.required-element").is_visible()
    assert "🔒" in ball.inner_text()
    assert "Attuned" not in brand.inner_text() + ball.inner_text()
    for w,h in [(320,568),(390,844),(360,800)]:
        page.set_viewport_size({"width":w,"height":h})
        brand.evaluate(await_row)
        assert brand.evaluate("card=>card.querySelector('.element-seals').offsetTop < card.clientHeight*.1")
        assert page.locator(".attune-state").evaluate_all("els=>els.every(e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1)")
    assert page.locator('[data-action="attune"][data-value="mana"]').inner_text().strip().lower() == "mana boost"
    for topic in ["Attunement 1/7", "Extra Cost 2/7", "Locks 3/7", "Firebrand 4/7", "Fireball 5/7"]:
        assert topic in page.locator(".coach strong").inner_text()
        text = page.locator(".coach span").inner_text()
        if "Extra Cost" in topic:
            assert "costs 1 extra Mana" in text
        if "Firebrand" in topic:
            assert "2 + 1" in text
        if "Fireball" in topic:
            assert "5 Mana" in text
        next_page.tap()
    required("attune")
    brand.locator(".attune-state.attuned").wait_for()
    assert "2" in brand.locator(".jewel-cost").inner_text()
    assert ball.locator(".attune-state.attuned.required-element").is_visible()
    assert "+1" not in brand.inner_text() and "🔒" not in ball.inner_text()
    for topic in ["Attuned 6/7", "Unlocked 7/7"]:
        assert topic in page.locator(".coach strong").inner_text()
        next_page.tap()
    for action in ["choose-card","target","cast"]:
        required(action)
    page.locator("[data-action=graduation-result]").wait_for(timeout=20000)
    browser.close()
    server.shutdown()
