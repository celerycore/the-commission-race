import * as engine from "./game.mjs?v=light-alpha3a"
const protocol="cr-alpha2-"
const allowed=new Set(["mulligan","attune","play","recycle","lockDeployment","lockAttacks","lockBlocks","passInterrupt","chooseDepthCard","resolveThaw","useFacility","useManaAction","decide"])
export function applyMove(g,op,args){
 if(!allowed.has(op)||!Array.isArray(args)||args.length>6||g.phase==="over")return false
 if(g.requests?.length&&op!=="decide")return false
 if(op==="passInterrupt")args=[]
 if(op==="lockBlocks"&&Array.isArray(args[0]))args=[args[0].map(({attack,block})=>({attack,block}))]
 return engine[op](g,...args)
}
// Only the host runs the simulation. Mask private zones before serialization.
export function guestView(g){
 const copy=JSON.parse(JSON.stringify(g))
 copy.absoluteZeroSources=[...g.absoluteZeroSources]
 const [host,guest]=copy.players
 for(const zone of ["deck","hand","faceDown"])if(host[zone])host[zone]=host[zone].map(()=>({}))
 if(copy.requests)copy.requests=copy.requests.map(r=>r.side===1?r:{side:0})
 if(copy.depths?.side===0)copy.depths={side:0}
 const count=copy.depths?.side===1&&!copy.depths.searchUnit?copy.depths.count:
 engine.facilityOptions(g,1).some(x=>x.id==="observe")?2:0
 guest.deck=[...guest.deck.slice(0,count),...guest.deck.slice(count).sort((a,b)=>a.uid-b.uid)]
 copy.log=copy.log.slice(0,75)
 return copy
}
async function getPeer(){
 if(!window.Peer)await new Promise((resolve,reject)=>{
  const script=document.createElement("script")
  script.src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js"
  script.onload=resolve;script.onerror=()=>reject(Error("PeerJS unavailable. Check connectivity and retry."))
  document.head.append(script)
 })
 return window.Peer
}
const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join("")
export function openRoom(local,callbacks){
 const box=document.createElement("dialog")
 box.className="room-dialog"
 box.innerHTML=`<h2>Private duel</h2><p>Community Alpha 2 · Trusted friends only</p><p>Your selected deck and Workshop will be used. Random first player, no clock. PeerJS Cloud connects you and may relay encrypted traffic. The host can inspect both hands. Share codes privately.</p>
 <label>Display name <input maxlength="20" autocomplete="off" placeholder="Player"></label>
 <p><button id="host-room">Create room</button> or</p>
 <label>Room code <input id="room-code" maxlength="8" autocapitalize="characters" autocomplete="off"></label>
 <button id="join-room">Join</button><button id="copy-code" hidden>Copy</button>
 <p role="status"></p><button id="ready-room" hidden>Ready</button> <button id="close-room">Leave</button>`
 document.body.append(box)
 const el=q=>box.querySelector(q),msg=t=>el("p[role]").textContent=t
 let deadline,peer,conn,guest=false,started=false,closed=false,ready=false,remote=null,code,rev=0,timer,retry,paused=false
 const secret=crypto.randomUUID()
 const send=data=>{if(conn?.open)conn.send(data)}
 // A missed handoff leaves both players idle. Check even before the first
 // snapshot and never replay a move or pass an interrupt during repair.
 const check=setInterval(()=>{
  if(closed||!guest||!ready||!conn?.open)return
  const g=started?callbacks.current():null
  send({type:"sync",rev,position:g?position(g):null})
 },2000)
 function position(g){
  return JSON.stringify([g.roomRound,g.turn,g.active,g.phase,g.window?.lane,engine.actor(g)])
 }
 function repair(seen){
  const g=callbacks.current()
  // Reuse the revision for a missing snapshot. Only a divergent view at
  // the current revision needs a fresh number to pass the guest's guard.
  if(seen===rev)broadcast(g)
  else send({type:"state",rev,state:guestView(g)})
 }
 const stop=()=>{closed=true;clearInterval(check);clearTimeout(deadline);clearTimeout(timer);clearTimeout(retry);peer?.destroy();box.remove()}
 const leave=()=>{stop();if(started)callbacks.exit()}
 el("#close-room").onclick=leave
 box.oncancel=e=>{e.preventDefault();leave()}
 box.showModal()
 const lobby=()=>{if(!box.open)box.showModal()}
 function broadcast(g){
  if(!guest&&started&&conn?.open)send({type:"state",rev:++rev,state:guestView(g)})
 }
 function launch(){
  if(!guest&&ready&&remote&&!started){
   started=true;box.close()
   const g=engine.newGame([local.cards,remote.cards],{names:[local.name,remote.name],first:crypto.getRandomValues(new Uint8Array(1))[0]%2,configurations:[local.config,remote.config]})
   g.roomRound=rev+1;callbacks.start(g,0);broadcast(g)
  }
 }
 function control(type,side=Number(guest)){
  if(!started||closed||!conn?.open)return
  if(guest){send({type,round:callbacks.current().roomRound});return}
  const g=callbacks.current()
  if(type==="surrender"&&g.phase!=="over"){
   g.phase="over";g.winner=1-side;g.window=null;g.requests=[]
   g.log.unshift({turn:g.turn,text:g.players[side].name+" surrendered."})
  }else if(type==="rematch"&&g.phase==="over"){
   g.votes??=[false,false];g.votes[side]=true
   if(g.votes.every(Boolean)){started=false;launch();return}
  }else return
  callbacks.start(g,0);broadcast(g)
 }
 function watchConnection(){
  clearTimeout(deadline)
  deadline=setTimeout(()=>{
   if(started||closed)return
   const message=conn?.open?"Connected but the handshake failed.":"Could not connect. Try another network or a new room."
   closed=true;clearInterval(check);clearTimeout(timer);clearTimeout(retry);peer?.destroy()
   el("#ready-room").hidden=true;el("#copy-code").hidden=true
   msg(message+" Leave to retry.")
  },30000)
 }
 function pause(c){
  if(closed||c!==conn)return
  conn=null;lobby()
  msg("Connection interrupted. Waiting up to 120 seconds for your friend…")
  if(!paused)timer=setTimeout(()=>{clearInterval(check);clearTimeout(retry);msg("Match abandoned. Leave to start again.");peer.destroy()},120000)
  paused=true
  if(guest)retry=setTimeout(connect,2500)
 }
 function attach(c){
  if(closed||conn||(!guest&&remote&&c.metadata?.secret!==remote.secret)){c.close();return}
  conn=c
  if(!started){
   watchConnection()
   msg("Peer found. Opening an encrypted channel…")
   c.peerConnection?.addEventListener("iceconnectionstatechange",()=>{
    if(!closed&&!started&&c===conn&&c.peerConnection?.iceConnectionState==="failed")msg("No connection route. Leave and retry on another network.")
   })
  }
  c.on("open",()=>{
   if(closed||c!==conn)return
   if(!started)msg("Channel open. Checking duel setup…")
   clearTimeout(timer);clearTimeout(retry);paused=false
   if(guest)send({type:"hello",...local,secret})
   else if(started){box.close();broadcast(callbacks.current())}
   else send({type:"welcome",name:local.name})
   if(guest&&ready)send({type:"ready"})
  })
  c.on("data",m=>{
   if(closed||c!==conn||!m)return
   if(guest&&m.type==="state"&&ready&&m.rev>rev){
    box.close()
    m.state.absoluteZeroSources=new Set(m.state.absoluteZeroSources)
    callbacks.start(m.state,1)
    rev=m.rev;started=true;return
   }
   if(!guest&&started&&m.type==="sync"){
    if(m.rev!==rev||m.position!==position(callbacks.current()))repair(m.rev)
    return
   }
   if(!guest&&started&&(m.type==="surrender"||m.type==="rematch")&&m.round===callbacks.current().roomRound)return control(m.type,1)
   if(!guest&&m.type==="move"&&started){
    const g=callbacks.current()
    if(m.rev!==rev)return repair(m.rev)
    if(engine.actor(g)===1)callbacks.move(m.op,m.args)
    if(rev===m.rev)repair(m.rev)
    return
   }
   if(started)return
   if(guest&&m.type==="welcome"||!guest&&m.type==="hello"&&m.secret===c.metadata.secret&&Array.isArray(m.cards)&&m.cards.length===21&&m.cards.every(x=>typeof x==="string")&&engine.validDeck(m.cards)){
    clearTimeout(deadline);el("#ready-room").hidden=ready;msg("Connected to "+String(m.name).slice(0,20)+". Both players must be ready.")
    if(!guest)remote={...m,name:clean(m.name),ready:false}
   }
   if(!guest&&m.type==="ready"&&remote){remote.ready=true;if(ready)launch()}
  })
  c.on("close",()=>pause(c));c.on("error",()=>pause(c))
 }
 const clean=name=>String(name).replace(/[^\p{L}\p{N} _-]/gu,"").slice(0,20).trim()||"Player"
 function connect(){
  if(closed||peer.destroyed||conn)return
  attach(peer.connect(protocol+code,{reliable:true,metadata:{secret}}))
 }
 el("#ready-room").onclick=()=>{ready=true;el("#ready-room").hidden=true;msg("Waiting for your friend…");if(guest)send({type:"ready"});else if(remote?.ready)launch()}
 async function init(join){
  guest=join;code=join?el("#room-code").value.trim().toUpperCase():randomCode()
  if(!/^[A-Z2-9]{8}$/.test(code))return msg("Enter the eight-character room code.")
  local.name=clean(el("input").value)
  box.querySelectorAll("input, #host-room, #join-room").forEach(e=>e.disabled=true)
  watchConnection();msg("Contacting signaling service…")
  try{
   const Peer=await getPeer()
   if(closed)return
   peer=new Peer(guest?protocol+randomCode()+randomCode():protocol+code,{secure:true})
   peer.on("error",e=>{if(paused&&guest){conn=null;clearTimeout(retry);retry=setTimeout(connect,3000)}else msg("Room unavailable ("+e.type+"). Leave and try again.")})
   peer.on("disconnected",()=>{if(!closed&&!peer.destroyed)peer.reconnect()})
   peer.on("connection",c=>guest?c.close():attach(c))
   peer.on("open",()=>{
    if(guest){msg("Joining…");connect();return}
    clearTimeout(deadline);el("#room-code").disabled=false;el("#room-code").readOnly=true;el("#room-code").value=code
    el("#copy-code").hidden=false;el("#copy-code").onclick=()=>navigator.clipboard.writeText(code).catch(()=>el("#room-code").select())
    msg("Send this code to your friend.")
   })
  }catch(e){msg(e.message)}
 }
 el("#host-room").onclick=()=>init(false);el("#join-room").onclick=()=>init(true)
 return {control,stop,broadcast,send:(op,args)=>send({type:"move",rev,op,args})}
}
