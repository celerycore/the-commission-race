from pathlib import Path
from shutil import which
from os import environ
root=Path(__file__).resolve().parents[1]
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=environ.get('CHROMIUM') or which('chromium'),args=['--no-sandbox'])
 for width in [390,1280]:
  pg=b.new_page(viewport={'width':width,'height':844},has_touch=True)
  errors=[]
  pg.on('pageerror',lambda e:errors.append(e))
  pg.route('**/ui.mjs*',lambda r:r.fulfill(content_type="text/javascript",body=(root/'dist/ui.mjs').read_text()+"""
window.fixture=()=>{
 game=newGame([presets[0].cards,presets[0].cards]);
 game.players[0].board=['Haste','Stasis'].map((time,i)=>({id:'sprinter',uid:800+i,hp:1,boost:0,time,items:(i?['tidal-bind']:['evocation-gravity','knuckle-dusters']).map(id=>({id,owner:0}))}));
 app.innerHTML=battlefield(0,[],new Set(),{liveCombat:false});
};window.inspectDef=id=>showCardDetails(id);
"""))
  pg.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
  pg.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='load')
  pg.evaluate('fixture()')
  pg.set_default_timeout(2000)
  for i in range(2):
   pg.locator('.field-entry .card-info-button').nth(i).evaluate('n=>n.click()')
   assert ('Tidal Bind' in pg.locator('#card-details').inner_text()) == bool(i)
   assert pg.locator('.attached-card').count()==2-i
   pg.locator('.attached-card summary').first.tap()
   if i:
    pg.locator('.attached-card [data-effect-help=Soaked]').tap()
    assert 'Soaked' in pg.locator('.effect-definition').inner_text()
   pg.locator('.live-effects button span').first.tap()
   assert pg.locator('.effect-definition').count()==1
   pg.locator('.details-rule [data-effect-help="Haste"] strong').last.tap()
   assert 'Removes New' in pg.locator('.effect-definition').inner_text()
   assert pg.locator('#card-details').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
   pg.evaluate('document.querySelector("#card-details").close()')
  pg.evaluate("inspectDef('sprinter')")
  assert pg.locator('.attached-card').count()==0
  assert not errors,errors
  pg.close()
  print(width,'passed')
