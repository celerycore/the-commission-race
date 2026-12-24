"""Drag deployment and targeting with real Chromium touch and mouse events."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from support.decks import choose_deck
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    url = f"http://127.0.0.1:{server.server_port}/"

    for touch in (True, False):
        page = browser.new_page(viewport=dict(width=360, height=679), has_touch=touch, is_mobile=touch)
        page.clock.install()
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script("Math.random = () => .999999")
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(url)
        choose_deck(page, '#yours', 'rush')
        page.select_option('[data-setting=first]', '0')
        page.click('[data-action=start]')
        page.click('[data-action=mulligan]:enabled')
        page.click('[data-action=attune][data-value=mana]')
        page.get_by_role("button", name="Yes", exact=True).click()
        page.wait_for_selector('#app:not([inert]) [data-action=deploy]')
        page.wait_for_selector('dialog[open]',state='detached')
        page.evaluate('document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))')
        session = page.context.new_cdp_session(page)
        page.evaluate("""() => { window.gestures=[]; for(const k of ["pointerdown","pointermove","pointercancel","lostpointercapture"]) document.addEventListener(k,e=>gestures.push([k,e.target.tagName,Math.round(e.timeStamp),e.buttons,!!document.querySelector(".drag-ghost")]),true) }""")

        def center(selector):
            box = page.locator(selector).first.bounding_box()
            return box['x'] + box['width']/2, box['y'] + box['height']/2

        def drag(destination, name="Flicker Blade"):
            x, y = center(f'.hand-card[aria-label^="{name}"]')
            end_x, end_y = center(destination)
            assert not errors, errors
            hit = page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.closest(".hand-card")?.ariaLabel',[x,y])
            assert hit and hit.startswith(name), (hit,x,y,errors)
            # Keep real pointer events inside the 500 ms hold threshold even
            # when CI stalls between DevTools calls. Long holds have separate
            # coverage in quick_inspector.py.
            page.clock.pause_at(page.evaluate("new Date(Date.now() + 1000).toISOString()"))
            if touch:
                def send(kind, points):
                    session.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))
                send('touchStart', [dict(x=x, y=y)])
                send('touchMove', [dict(x=x, y=y-22)])
                send('touchMove', [dict(x=end_x, y=end_y)])
            else:
                page.mouse.move(x, y)
                page.mouse.down()
                page.mouse.move(end_x, end_y, steps=6)
            page.clock.resume()
            assert not errors, errors
            try:
                page.wait_for_selector('.drag-ghost')
            except Exception:
                print(page.evaluate('({events:gestures.slice(-10),peek:!document.querySelector("#quick-look").hidden})'),errors)
                raise
            if destination == '.viewer-side .battlefield':
                page.wait_for_selector('.landing .card-art')
                assert page.locator('.aim-line.locked').count() == 1
            assert not errors, errors
            hit = page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.closest(".hand-card")?.ariaLabel',[x,y])
            assert hit and hit.startswith(name), (hit,x,y,errors)
            if touch:
                send('touchEnd', [])
            else:
                page.mouse.up()
            assert not page.locator('.drag-ghost, .drop-zone, .aim-line, .landing').count()
            assert not errors, errors

        mana = page.inner_text('.mana-panel strong')
        drag('.rival-side .battlefield')
        assert page.inner_text('.mana-panel strong') == mana
        assert not page.is_visible('#battle-action')
        assert page.locator('.hand-card').count() == 5
        drag('.viewer-side .battlefield')
        page.wait_for_selector('.viewer-side .field-card')
        page.wait_for_selector('#app[inert]', state='detached')
        assert page.locator('.hand-card').count() == 4
        assert page.locator('.viewer-side .field-card').count() == 1
        assert not errors, errors
        page.evaluate('''async () => {
            const { presets } = await import('./cards.mjs');
            const cards = [...presets.find(d => d.id === 'barrier-elves').cards];
            const index = cards.indexOf('wind-arrow');
            [cards[0], cards[index]] = [cards[index], cards[0]];
            localStorage.setItem('metarikor-decks-v2', JSON.stringify([{id:'arrow', name:'Arrow', cards}]));
        }''')
        page.reload()
        choose_deck(page, '#yours', 'arrow')
        page.select_option('[data-setting=first]', '0')
        page.click('[data-action=start]')
        page.click('[data-action=mulligan]:enabled')
        page.click('[data-action=attune][data-value=Wind]')
        page.locator(".confirm-element").get_by_role("button", name="Yes", exact=True).click()
        page.wait_for_selector('#app:not([inert]) [data-action=deploy]')
        page.wait_for_selector('dialog[open]',state='detached')
        page.evaluate('document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))')
        drag('.viewer-side .workshop', 'Wind Arrow')
        assert page.locator('.hand-card').count() == 5
        drag('.rival-side .workshop', 'Wind Arrow')
        page.wait_for_selector('.rival-side .workshop-hp[aria-label="19 of 20 HP"]')
        assert not errors, errors
        print('Touch' if touch else 'Mouse', 'drag passed')
        page.close()
    browser.close()
    server.shutdown()
