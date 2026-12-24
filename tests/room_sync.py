"""Two browser peers on a deterministic in-memory transport with packet loss."""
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
 constructor(metadata,bus,to,from){
   super();this.metadata=metadata
   this.ch={send:data=>bus.postMessage({to,from,data})}
 }
 send(m){
   if(m.type==='state' && m.state.phase==='deploy')this.deploy=m
   if(m.type==='state' && m.state.window?.lane==='deployment' && !this.lost){
     // Simulate a lost priority handoff, then replay the old snapshot after repair.
     this.lost=true
     window.dropped=true
     this.replay=this.deploy
     return
   }
   this.ch.send(JSON.stringify(m))
   if(m.type==="move")this.ch.send(JSON.stringify(m)) // stale duplicate
   if(this.replay && m.type==='state'){
     this.ch.send(JSON.stringify(this.replay))
     this.replay=null
     window.repaired=true
   }
 }
}
window.Peer=class extends Events{
 constructor(id){
  super();this.id=id
  this.bus=new BroadcastChannel('sync-test')
  this.bus.onmessage=({data:m})=>{
   if(m.to!==id)return
   if(m.data)return this.link.emit('data',JSON.parse(m.data))
   if(m.metadata){
    this.link=new Link(m.metadata,this.bus,m.from,id)
    this.emit('connection',this.link)
    this.bus.postMessage({to:m.from,from:id})
   }
   this.link.open=true
   this.link.emit('open')
  }
  setTimeout(()=>this.emit('open'),0)
 }
 connect(to,opts){
  this.link=new Link(opts.metadata,this.bus,to,this.id)
  this.bus.postMessage({to,from:this.id,metadata:opts.metadata})
  return this.link
 }
}
"""
def check_buttons(page):
    page.wait_for_selector(".skill-dock [data-action=time-ability]")
    buttons = page.locator(".skill-dock [data-action=unit-ability], .skill-dock [data-action=time-ability], .decision-controls > button")
    boxes = buttons.evaluate_all("""items => items.map(b => {
        const r = b.getBoundingClientRect()
        return [r.left, r.right, r.top, r.bottom, b.scrollWidth - b.clientWidth, b.dataset.action]
    })""")
    assert len(boxes) == 4, boxes
    assert all(b[1]>b[0] and b[3]>b[2] and b[4]<=1 for b in boxes), boxes
    grid = page.locator(".affinity-rail").bounding_box()
    assert grid and grid["width"] > 0
    assert all(b[0] < grid["x"]+grid["width"] and b[3] < grid["y"]
               for b in boxes if b[5].endswith("-ability")), boxes
    boxes.append([grid["x"],grid["x"]+grid["width"],grid["y"],grid["y"]+grid["height"]])
    for i,a in enumerate(boxes):
        for b in boxes[i+1:]:
            assert a[1]<=b[0] or b[1]<=a[0] or a[3]<=b[2] or b[3]<=a[2], boxes

root = Path(__file__).resolve().parents[1] / "dist"
with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for side in (0,1):
        context=browser.new_context()
        context.set_default_timeout(5000)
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
        a.evaluate("""side=>{
            const random=crypto.getRandomValues.bind(crypto)
            crypto.getRandomValues=arr=>arr.length===1?arr.fill(side):random(arr)
        }""",side)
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
        assert first is (a,b)[side]
        first.click("[data-action=mulligan]")
        second.click("[data-action=mulligan]")
        first.click("[data-action=attune][data-value=mana]")
        first.get_by_role("button",name="Yes",exact=True).click()
        check_buttons(first)
        first.click("[data-action=deploy]")
        a.wait_for_function("window.dropped===true",timeout=5000)
        a.wait_for_function("window.repaired===true",timeout=8000)
        for page in (a,b):
            page.wait_for_selector('.duel-layout[data-phase=interrupt]')
        check_buttons(second)
        assert not first.locator("[data-action=pass]").count()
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
        context.close()
    browser.close()
