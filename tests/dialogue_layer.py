"""The table's transparent strip must pass wheel events without hiding a drag."""
from pathlib import Path
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.set_content("""
      <main id="app">
        <div class="duel-layout battlefield-screen sunset">
          <button class="tutorial-skip">Skip</button>
          <button class="hand-card drag-ghost">Fireball</button>
        </div>
        <aside class="coach"><div></div><section>Gart<br>""" + "More text<br>" * 30 + """</section></aside>
      </main>""")
    for name in ("styles.css", "commission.css", "atelier.css", "lobby.css"):
        page.add_style_tag(content=(dist / name).read_text())
    section = page.locator(".coach section")
    for width, height in [(1366, 768), (390, 780)]:
        page.set_viewport_size({"width": width, "height": height})
        section.evaluate("el => el.scrollTop = 0")
        box = section.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.mouse.move(x, y)
        page.mouse.wheel(0, 120)
        page.wait_for_function("document.querySelector('.coach section').scrollTop > 0", timeout=3000)
        # Temporarily enable hit testing on the normally inert preview to check paint order.
        assert page.evaluate("""([x,y]) => {
            const card = document.querySelector('.drag-ghost');
            card.style.cssText = 'position:fixed; width:60px; height:90px; transform:none; pointer-events:auto!important';
            card.style.left = (x - 30) + 'px';
            card.style.top = (y - 45) + 'px';
            const above = document.elementFromPoint(x,y) === card;
            card.removeAttribute('style');
            return above;
        }""", [x, y])
        page.locator('.tutorial-skip').click(timeout=3000)
    browser.close()
