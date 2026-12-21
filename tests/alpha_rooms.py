"""Exercise two independent pages over RTC. Replace only public peer discovery."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from support.decks import choose_deck
from playwright.sync_api import sync_playwright

signaling = """
class Events {
 on(k,f){this[k+'Handler']=f}
 emit(k,m){this[k+'Handler']?.(m)}
}
class Link extends Events {
 constructor(metadata){super();this.metadata=metadata;this.pc=new RTCPeerConnection()}
 bind(ch){
   this.ch=ch
   ch.onopen=()=>{this.open=true;this.emit('open')}
   ch.onmessage=e=>this.emit('data',JSON.parse(e.data))
 }
 send(m){this.ch.send(JSON.stringify(m))}
 async offer(bus,to,from){
   const pc=this.pc
   pc.onicecandidate=e=>{if(!e.candidate)bus.postMessage({to,from,metadata:this.metadata,sdp:pc.localDescription.toJSON()})}
   await pc.setLocalDescription()
 }
}
window.Peer=class extends Events{
 constructor(id){
  super();this.id=id
  this.bus=new BroadcastChannel('test-room')
  this.bus.onmessage=async ({data:m})=>{
   if(m.to!==id)return
   if(m.sdp.type==='answer')return this.link.pc.setRemoteDescription(m.sdp)
   const c=new Link(m.metadata)
   this.emit('connection',c)
   c.pc.ondatachannel=e=>c.bind(e.channel)
   await c.pc.setRemoteDescription(m.sdp)
   c.offer(this.bus,m.from,id)
  }
  setTimeout(()=>this.emit('open'),0)
 }
 connect(to,opts){
  const c=this.link=new Link(opts.metadata)
  c.bind(c.pc.createDataChannel('duel'))
  c.offer(this.bus,to,this.id)
  return c
 }
}
"""
root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    context=browser.new_context()
    context.add_init_script(signaling)
    errors=[]
    a,b=context.new_page(),context.new_page()
    b.set_viewport_size({"width":390,"height":844})
    for page,deck in [(a,"ebb-flow"),(b,"eternal-winter")]:
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.add_init_script("localStorage.setItem('cr-story-v1', '{}')")  # Returning player opens the lobby.
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        choose_deck(page, "#yours", deck)
        page.select_option("[data-setting=mode]","online")
        page.click("[data-action=start]")
    a.click("#host-room")
    a.wait_for_selector("#copy-code")
    b.fill("#room-code",a.input_value("#room-code"))
    b.click("#join-room")
    a.click("#ready-room")
    b.click("#ready-room")
    for page in (a,b):
        page.wait_for_selector(".hand-card")
        assert page.locator(".hand-card").count()==5
    first,second=(a,b) if a.locator("[data-action=mulligan]").count() else (b,a)
    first.click("[data-action=mulligan]")
    second.click("[data-action=mulligan]")
    first.click("[data-action=attune][data-value=mana]")
    first.get_by_role("button",name="Yes",exact=True).click()
    first.click("[data-action=deploy]")
    second.click("[data-action=pass]")
    first.click("[data-action=attacks]")
    second.click("[data-action=pass]")
    second.wait_for_selector("[data-action=attune]")
    b.once("dialog",lambda dialog:dialog.accept())
    b.click(".duel-tools [data-action=duel-menu]")
    b.click("#duel-menu [data-action=surrender]")
    a.click("[data-action=rematch]")
    b.click("[data-action=rematch]")
    for page in (a,b):
        page.wait_for_selector('.duel-layout[data-phase=mulligan]')
    assert not errors,errors
    browser.close()
