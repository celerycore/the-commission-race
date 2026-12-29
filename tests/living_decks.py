"""Run from the repository root with Playwright and Chromium installed."""
import os, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory="dist"))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    t=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[]
    t.on("pageerror",lambda e: errors.append(str(e)))
    t.set_default_timeout(9000)
    t.goto(f"http://127.0.0.1:{server.server_port}/living.html")
    for side,index in [(0,8),(1,4)]:
        t.locator('.box').nth(side).tap()
        assert t.locator('.case').count()==20
        t.locator('.case').nth(index).tap()
        t.locator('.row32').first.tap()
        assert t.locator('.row32').first.get_attribute('aria-expanded')=='true'
        t.locator('#useDeck').tap()
    assert 'Gart' in t.locator('#versus').inner_text()
    t.locator('#begin32').tap()
    t.locator('.flight32').first.wait_for()
    t.set_viewport_size({'width':844,'height':390})
    t.locator('#rotatePhone').wait_for()
    t.set_viewport_size({'width':390,'height':844})
    t.locator('.flight32').first.wait_for(state='detached')
    t.locator('.hand-entry').first.wait_for()
    assert t.locator('.hand-entry').evaluate_all("cards => cards.length===5 && cards.every(c=>getComputedStyle(c).opacity!=='0')")
    assert not errors, errors
    print('Deck selection and rotation during deal passed')
    b.close()
server.shutdown()
