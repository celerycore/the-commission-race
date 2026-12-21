"""Check the opening prompt against the painted battlefield and command row."""
from pathlib import Path
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
css = "\n".join((dist / f"{name}.css").read_text() for name in ("styles", "commission", "atelier", "lobby"))
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.set_content(f"""<!doctype html><style>{css}</style>
        <main id="app"><div class="duel-layout battlefield-screen sunset" data-phase="mulligan">
          <div class="battle-actions"><div class="phase-strip"><div class="phase-label">
            <p role="status">Select cards to replace, or keep your hand.</p>
          </div></div></div>
        </div></main>""")
    for width, height in [(320, 568), (360, 637), (390, 844), (720, 1274)]:
        page.set_viewport_size({"width": width, "height": height})
        board = page.locator(".sunset").bounding_box()
        prompt = page.get_by_role("status").bounding_box()
        top = (prompt["y"] - board["y"]) / board["height"]
        assert top >= .627, (width, top)
        assert top + prompt["height"] / board["height"] < .665, (width, prompt)
        assert prompt["x"] - board["x"] >= .185 * board["width"], (width, prompt)
    import re
    page.add_style_tag(content="\n".join(re.findall(r"<style[^>]*>(.*?)</style>", (dist/"index.html").read_text(), re.S)))
    page.add_script_tag(content=(dist/"dialogue.mjs").read_text().replace("export function ", "function "))
    page.evaluate("""() => {
      const app=document.querySelector('#app');
      const g={phase:'attune',turn:1,active:0,players:[0,1].map(()=>({board:[],hp:20,hand:[]}))};
      app.querySelector('[role=status]').textContent='Tap an unblocked gray element or gain +1 Mana.';
      showDialogue(app,g,0,false);
    }""")
    page.evaluate("document.fonts.ready")
    for width,height in [(320,568),(360,637),(360,720),(390,844),(720,1274)]:
        page.set_viewport_size({"width":width,"height":height})
        panel=page.locator(".match-dialogue")
        box=panel.bounding_box()
        hint=panel.get_by_role("status").bounding_box()
        line=panel.locator("span").bounding_box()
        name=panel.locator("strong").bounding_box()
        assert hint["x"] >= name["x"]+name["width"]
        assert hint["y"] >= box["y"]
        assert hint["y"]+hint["height"] <= line["y"]
        assert line["y"]+line["height"] <= box["y"]+box["height"], width
    browser.close()
