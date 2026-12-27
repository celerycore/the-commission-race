import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,decide,mulligan,attune,play} from '../dist/game.mjs'
import {card,presets,copyLimit} from '../dist/cards.mjs'
import {cardCatalog} from '../dist/card-catalog.mjs'
const deck=presets[0].cards
const setup=(...ids)=>{
 const g=newGame([deck,deck]),[p,q]=g.players
 const unit=id=>({id,uid:++g.seq,hp:card(id).hp,items:[],boost:0,ward:0})
 p.board=ids.map(unit)
 const start=()=>{mulligan(g,[]);mulligan(g,[])}
 const pick=id=>assert.ok(decide(g,String(id)))
 return {g,p,q,start,pick,unit}
}
test("catalog",()=>{
 const a=cardCatalog.filter(c=>c.definition.cycle31)
 assert.equal(a.length,8)
 assert.equal(a.filter(c=>c.definition.cost===1).length,4)
 for(const {definition:d} of a){assert.equal(copyLimit(d.id),1);assert.ok(d.requiresAttunement)}
})
for(const order of [0,1])test("Gale / Tax order "+order,()=>{
 const {p,q,g,start,pick}=setup("gale-piercer","tax-collector")
 p.baseCapacity=4;q.capacity=5;start()
 assert.equal(attune(g,"mana"),false)
 pick(p.board[order].uid)
 if(!order)pick(3)
 assert.deepEqual([p.capacity,p.mana,p.loss,p.manaBoosts,g.phase],order?[3,3,2,0,"attune"]:[6,6,2,0,"deploy"])
})
test("Insufficient capacity",()=>{
 const {p,start}=setup("gale-piercer");start();assert.equal(p.board.length,0);assert.equal(p.capacity,1)
})
test("Return stolen Sentinel to owner and draw",()=>{
 const {p,q,start,pick}=setup("abyssal-songstress","turncoat-sentinel","inkspire-reaper")
 const t=p.board[1];t.originalSide=1;start();pick(p.board[0].uid)
 pick(t.uid);assert.ok(q.hand.some(x=>x.uid===t.uid))
 assert.equal(p.hp,19);assert.equal(p.hand.length,7)
})
test("Transfer and full field",()=>{
 for(const n of [0,6]){
 const {p,q,start,unit}=setup("turncoat-sentinel")
 p.hp=12;q.board=Array.from({length:n},()=>unit("wg"));start();assert.equal(p.board.length,n?1:0)
 }
})
test("Thaw and Freeze",()=>{
 for(const thaw of [true,false]){
 const {q,start,pick,unit}=setup("permafrost-maiden")
 const u=unit("ps");q.board=[u];if(thaw)u.frozenUntil=1;start()
 if(thaw)assert.equal(u.hp,1);else{pick(u.uid);assert.equal(u.frozenUntil,3)}
 }
})
test("Lightning",()=>{
 const {p,q,start,pick,unit}=setup("thunderstruck-duelist")
 const u=unit("ps");u.stunnedUntil=2;q.board=[u];start();pick(u.uid)
 assert.equal(u.hp,1);assert.ok(p.board[0].exhausted)
})
test("Courier return and deploy",()=>{
 const {g,p,q,start,pick,unit}=setup()
 const u=unit("hellfire-courier");p.discard=[u];p.baseCapacity=7;start();pick("pay")
 assert.equal(p.mana,3);attune(g,"Fire")
 assert.ok(play(g,u.uid,"p1"));assert.equal(q.hp,17)
})
test("Tax has independent capped choices and preserves recovery",()=>{
 const {p,q,g,start,pick}=setup("tax-collector")
 p.baseCapacity=7;p.manaBoosts=4;p.loss=1;q.capacity=12;start()
 assert.deepEqual(g.requests[0].choices.map(c=>c.id),["1","cancel:"+p.board[0].uid])
 pick(1);assert.deepEqual([p.capacity,p.mana,p.manaBoosts,p.loss],[12,12,4,1])
})
test("Songstress excludes tokens and Untargetable Units",()=>{
 const {p,g,start,unit,pick}=setup("abyssal-songstress","inkspire-reaper")
 p.board.push(unit("shade"));start();pick(p.board[0].uid)
 assert.equal(g.requests.length,0);assert.equal(p.hp,19)
})

for(const order of ["cancel first","courier first","tax first"])test("Independent Tax and Courier · "+order,()=>{
 const {p,q,g,start,pick,unit}=setup("tax-collector")
 const tax=p.board[0], courier=unit("hellfire-courier")
 p.discard.push(courier);p.baseCapacity=5;q.capacity=8;start()
 const cancel="cancel:"+courier.uid
 assert.ok(g.requests[0].choices.some(c=>c.id===cancel))
 if(order==="courier first")pick(courier.uid)
 if(order==="tax first")pick(tax.uid)
 else pick(cancel)
 assert.equal(g.requests[0].cycleUid,tax.uid)
 assert.equal(decide(g,cancel),false)
 pick(3)
 if(order==="tax first")pick(cancel)
 assert.deepEqual([p.capacity,p.mana,g.phase,g.requests.length],[9,9,"deploy",0])
 assert.ok(p.discard.includes(courier))
})
test("Cancel Tax only and keep Courier available",()=>{
 const {p,q,g,start,pick}=setup("tax-collector","hellfire-courier")
 p.baseCapacity=5;q.capacity=8;start()
 pick("cancel:"+p.board[0].uid)
 assert.equal(g.requests[0].cycleCard,"hellfire-courier")
 pick("pay")
 assert.deepEqual([p.capacity,p.mana,g.phase],[6,1,"attune"])
})
test("Mandatory triggers cannot be canceled",()=>{
 const {p,g,start,pick}=setup("gale-piercer","tax-collector")
 p.baseCapacity=5;start()
 assert.equal(decide(g,"cancel:"+p.board[0].uid),false)
 pick("cancel:"+p.board[1].uid)
 assert.equal(p.loss,2)
})
