"""Miko accompanies both kinds of Commission, even after a reload."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for action in ("gc-choose", "gc-randomizer"):
        page = browser.new_page(viewport={"width": 360, "height": 670}, is_mobile=True, has_touch=True)
        page.add_init_script("localStorage.setItem('cr-story-v1','{}')")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        for resume in (False, True):
            if resume:
                page.reload()
            page.wait_for_selector(".duel-lobby")
            page.locator('.masthead [data-value="commission"]').first.evaluate("b => b.click()")
            if not resume:
                page.locator(f'[data-action="{action}"]').first.click()
            entry = "gc-resume" if resume else "gc-fight"
            page.locator(f'[data-action="{entry}"]').first.click()
            coach = page.locator('#app > .coach')
            expect(coach).to_have_count(1)
            expect(coach).to_have_attribute("data-speaker", "Miko")
            expect(coach).to_be_in_viewport()
            expect(coach.locator('p[role="status"]')).to_be_visible()
        page.context.close()
    browser.close()
