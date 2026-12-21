"""Verify shared portrait tabs and the persistent sound control through stacked dialogs."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    url = f"http://127.0.0.1:{server.server_port}/"
    page = browser.new_page(viewport=dict(width=360, height=679), has_touch=True, is_mobile=True)
    page.set_default_timeout(7000)
    page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
    page.goto(url)
    note = page.locator("#sound-note")
    def check_note():
        assert note.count() == 1 and note.is_visible()
        assert note.evaluate("""el => {
          const r=el.getBoundingClientRect()
          const glyph=el.querySelector("span")
          const still=matchMedia("(prefers-reduced-motion: reduce)").matches
          return glyph.textContent==="♪" && getComputedStyle(glyph).transform==="none" &&
            getComputedStyle(el).transform==="none" && innerWidth-r.right<=12 &&
            getComputedStyle(el.querySelector(".ruby")).animationName===(still?"none":"ruby-spin") &&
            r.height>r.width && r.width>=40 && r.top>=0 && r.left>=0 && r.bottom<=innerHeight &&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
        }""")
    def tab(view):
        page.tap('.masthead [data-value="'+view+'"]')
        check_note()
        assert page.evaluate("document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1")
    for w,h in [(320,568),(360,679),(390,844),(412,915)]:
        page.set_viewport_size(dict(width=w,height=h))
        tab("duel")
        assert page.locator(".deck-picker b").all_inner_texts() == ["Change deck ▾"]*2
        tab("commission")
        assert page.locator(".gc-start .gc-portrait").count()==4
        tab("builder")
        page.tap('[data-action=lab-pane][data-value=collection]')
        assert page.locator("#search").is_visible()
        page.tap('[data-action=lab-pane][data-value=deck]')
        assert page.locator("#template").is_visible()
        tab("gallery")
    page.tap(".gallery-card >> nth=0")
    page.wait_for_selector("#card-details[open]")
    check_note()
    page.tap('[data-action=full-card-art]')
    page.wait_for_selector("#full-card-art[open]")
    check_note()
    page.keyboard.press("Escape")
    page.wait_for_selector("#full-card-art[open]",state="detached")
    check_note()
    note.tap()
    radio = page.locator("#guild-radio[open]")
    radio.wait_for()
    check_note()
    radio.locator("#masterMute").tap()
    assert note.get_attribute("aria-pressed")=="false"
    page.keyboard.press("Escape")
    radio.wait_for(state="detached")
    assert page.locator("#card-details[open]").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_selector("#card-details[open]",state="detached")
    tab("duel")
    page.tap(".yours [data-action=view-deck]")
    check_note()
    page.locator("#gc-deck section [data-action=card-details]").first.tap()
    page.wait_for_selector("#card-details[open]")
    check_note()
    page.keyboard.press("Escape")
    page.wait_for_selector("#card-details[open]",state="detached")
    check_note()
    page.tap("#gc-deck form button")
    page.reload()
    page.wait_for_selector(".duel-lobby")
    assert note.get_attribute("aria-pressed")=="false"
    note.tap()
    radio.locator("#masterMute").tap()
    assert note.get_attribute("aria-pressed")=="true"
    radio.locator("#close").tap()
    page.tap('[data-action=start]')
    page.wait_for_selector(".battlefield-screen")
    check_note()
    browser.close()
