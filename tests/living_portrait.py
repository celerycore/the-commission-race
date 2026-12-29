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
    t.locator("#begin32").tap()
    t.locator("[data-action=mulligan]").tap()
    fire=t.locator('[data-action=attune][data-value=Fire]')
    fire.wait_for()
    for w,h in [(320,568),(360,740),(412,915),(430,932)]:
        t.set_viewport_size({"width":w,"height":h})
        fire.wait_for()
        assert t.locator(".empty-slot").count()==12
        assert t.evaluate("document.documentElement.scrollWidth <= innerWidth")
        t.set_viewport_size({"width":h,"height":w})
        t.locator("#rotatePhone").wait_for()
        assert not t.locator(".duel-layout").is_visible()
    t.set_viewport_size({"width":390,"height":844})
    fire.tap()
    t.get_by_text("Yes",exact=True).last.tap()
    t.locator('[data-action=deploy]').wait_for()
    t.locator('.gems32 i.on').first.wait_for(state="attached")
    runner=t.locator('.hand-card[data-id=runner]')
    deployed=bool(runner.count())
    if deployed:
        runner.first.tap()
        t.locator('[data-action=cast]:visible').first.tap()
        t.locator('.viewer-side .field-entry').first.wait_for()
        print("Flicker Blade deployed")
    t.locator('[data-action=deploy]').tap()
    t.wait_for_function("document.querySelector('.duel-layout').dataset.phase !== 'deploy'")
    if deployed:
        t.locator('[data-action=attacks]').wait_for()
        t.locator('.viewer-side .field-card').first.tap()
        t.locator('.lane-ray').first.wait_for(state="attached")
        t.locator('[data-action=attacks]').tap()
    for step in range(14):
        if t.locator('.duel-layout').get_attribute('data-turn') != '1':
            break
        action=t.locator('[data-action=pass]:visible,[data-action=deploy]:visible,[data-action=attacks]:visible')
        if action.count() and action.first.is_enabled():
            action.first.tap(timeout=3000)
        else:
            t.wait_for_timeout(350)
    print(t.locator('body').inner_text()[:210])
    assert t.locator('.duel-layout').get_attribute('data-turn') != '1' 
    assert not errors, errors
    b.close()
server.shutdown()
