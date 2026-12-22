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
    page = browser.new_page()
    page.set_default_timeout(10000)
    page.goto(url)
    def level(name):
        return page.locator('input[type=range]#' + name).input_value()
    assert [level(k) for k in ('music','master','effects')] == ['5','100','100']
    for volume in (0, 27):
        page.evaluate("""v => localStorage.setItem('commission-player-v1', JSON.stringify({music:v}))""", volume)
        page.reload()
        assert level('music') == str(volume)
    browser.close()
    server.shutdown()
