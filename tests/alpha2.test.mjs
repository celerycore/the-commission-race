import test from "node:test"
import assert from "node:assert/strict"
import {presets,card} from "../dist/cards.mjs"
import {newGame,validDeck,play,passEmptyInterrupts,lockAttacks,lockBlocks,lockDeployment,abilities,decide,syncAttachments,canBlockAttacker} from "../dist/game.mjs"

const packs=["stormguard","scorched-earth"].map(id=>presets.find(p=>p.id===id).cards)
function setup(){
 const g=newGame(packs,{first:0,random:()=>0.25})
 g.phase="deploy";g.turn=1
 for(const p of g.players)Object.assign(p,{hand:[],capacity:5,mana:50,affinities:["Fire","Water","Lightning"]})
 return g
}
function cast(g,id,target="",mode){
 const uid=++g.seq
 g.players[0].hand.push({id,uid})
 assert.ok(play(g,uid,target,[],[],[],mode),id)
 passEmptyInterrupts(g)
 return g.players[0].board.find(x=>x.uid===uid)
}
test("Alpha 2 starter composition and copy limits",()=>{
 assert.deepEqual(packs.map(deck=>deck.filter(id=>card(id).type==="Unit").length),[12,8])
 for(const deck of packs)assert.ok(validDeck(deck))
})
test("Tidal Bind and Hand Taser restore continuous effects in attachment order",()=>{
 const g=setup(),u=cast(g,"fenna","self"),key="u"+u.uid
 assert.equal(u.time,"Haste")
 cast(g,"tidal-bind",key)
 assert.equal(u.time,"Stasis")
 cast(g,"hand-taser",key)
 assert.equal(u.time,"Haste")
 assert.ok(u.soaked)
 cast(g,"short-circuit",key)
 assert.equal(u.hp,2)
 assert.equal(u.time,"Haste")
 u.items.pop();syncAttachments(u)
 assert.equal(u.time,"Stasis")
 u.items.pop();syncAttachments(u)
 assert.ok(!u.time&&!u.soaked&&!u.fresh)
})
test("Pierce counts post-Ward excess and Hopper is sacrificed",()=>{
 for(const ward of [0,1,3]){
  const g=setup(),a=cast(g,"spark-hopper"),p=g.players[1],hp=p.hp
  const b={id:"runner",hp:1,uid:++g.seq,items:[],boost:0,time:"Haste",ward}
  p.board.push(b)
  lockDeployment(g);passEmptyInterrupts(g)
  assert.ok(lockAttacks(g,[a.uid]));passEmptyInterrupts(g)
  assert.ok(lockBlocks(g,[{attack:a.uid,block:b.uid}]));passEmptyInterrupts(g)
  assert.equal(hp-p.hp,Math.max(0,2-ward))
  assert.equal(g.players[0].board.length,0)
 }
})
test("Goblin Shaman requires a ready Unit and damages both Workshops",()=>{
 const g=setup(),u=cast(g,"goblin-shaman"),hp=g.players[0].hp
 assert.equal(abilities(g).length,0)
 u.fresh=false
 assert.ok(decide(g,u.uid+"/shaman/p1"))
 assert.deepEqual(g.players.map(p=>p.hp),[hp-1,hp-1])
 assert.equal(abilities(g).length,0)
})
test("Demolitionist denies both boosts and Cinder Snap draws one",()=>{
 const g=setup(),p=g.players[1],cap=p.capacity
 cast(g,"demolitionist","p1")
 assert.equal(p.capacity,cap-1)
 assert.ok(g.players.every(x=>x.boostBlocked))
 p.board.push({id:"runner",uid:++g.seq,hp:1,ward:0,items:[]})
 cast(g,"snap","u"+g.seq)
 assert.equal(g.players[0].hand.length,1)
 assert.equal(p.board.length,0)
})
test("Overdrive delays Stasis until turn end",()=>{
 const g=setup(),a=cast(g,"overcharger","decline"),u=cast(g,"thunderstep","","alone")
 cast(g,"overdrive")
 assert.equal(u.time,"Haste")
 const hp=g.players[1].hp
 lockDeployment(g);passEmptyInterrupts(g);lockAttacks(g,[]);passEmptyInterrupts(g)
 assert.equal(a.time,"Stasis")
 assert.equal(u.time,"Stasis")
 assert.equal(g.players[1].hp,hp-1)
})
test("Tasers apply only on combat damage to a Unit and Anti-Air permits a block",()=>{
 for(const id of ["hand-taser","air-taser"])for(const roll of [0.1,0.9]){
  const g=setup(),a=cast(g,"runner"),p=g.players[1]
  cast(g,id,"u"+a.uid)
  if(id==="air-taser"){
   const flyer=presets.flatMap(p=>p.cards).find(k=>card(k).aerial)
   assert.ok(flyer&&canBlockAttacker(a,{id:flyer}))
  }
  const b={id:"capacitor",fresh:true,hp:4,uid:++g.seq,items:[],boost:0,time:"Haste",ward:0}
  p.board.push(b)
  g.random=()=>roll
  lockDeployment(g);passEmptyInterrupts(g)
  assert.ok(lockAttacks(g,[a.uid]));passEmptyInterrupts(g)
  assert.ok(lockBlocks(g,[{attack:a.uid,block:b.uid}]));passEmptyInterrupts(g)
  if(id==="hand-taser"&&roll>0.5)assert.equal(b.time,"Stasis")
  else assert.ok(b.stunnedUntil)
 }
})
test("Storm Bolt counts both fields and escalates Stun",()=>{
 const g=setup()
 cast(g,"capacitor")
 const b={id:"capacitor",fresh:true,hp:4,uid:++g.seq,items:[],ward:0,stunnedUntil:3}
 g.players[1].board.push(b)
 cast(g,"storm-bolt","u"+b.uid)
 assert.equal(b.hp,1)
 assert.equal(b.time,"Stasis")
})

import { rivalStep } from "../dist/rival.mjs"
import { attune } from "../dist/game.mjs"

test("Demolitionist prevents immediate mana from Recover on turn 4",()=>{
 const g=setup(),p=g.players[1]
 cast(g,"demolitionist","p1")
 Object.assign(g,{active:1,phase:"attune",turn:4})
 Object.assign(p,{baseCapacity:2,capacity:1,mana:1,hand:[{id:"thunderstep",uid:++g.seq}]})
 assert.equal(attune(g,"mana"),false)
 assert.ok(rivalStep(g))
 assert.equal(p.capacity,2)
 assert.equal(p.mana,1)
 assert.equal(p.manaBoosts,0)
 assert.ok(g.log.some(e=>e.text.includes("no mana added")))
 assert.equal(play(g,g.seq,"",[],[],[],"charge"),false)
 assert.ok(!p.boostBlocked && g.players[0].boostBlocked)
 g.phase="attune"
 assert.ok(attune(g,"mana"))
 assert.equal(p.mana,2)
})

test("Recover still readies mana without a boost restriction",()=>{
 const g=setup(),p=g.players[0]
 g.phase="attune"
 Object.assign(p,{loss:1,capacity:1,mana:1})
 assert.ok(attune(g,"recover"))
 assert.equal(g.manaRecoveries,1)
 assert.equal(p.mana,2)
 assert.equal(p.capacity,2)
})

import { ELEMENTS } from "../dist/cards.mjs"
import { applyMove, guestView } from "../dist/rooms.mjs"

function blockedTurn(id,all=false){
 const g=setup(),p=g.players[1]
 p.baseCapacity=1
 if(all)p.affinities=[...ELEMENTS]
 cast(g,id,"p1")
 lockDeployment(g);passEmptyInterrupts(g);lockAttacks(g,[]);passEmptyInterrupts(g)
 assert.equal(g.active,1)
 assert.equal(p.mana,1)
 assert.ok(guestView(g).players.every(w=>w.boostBlocked))
 return g
}
for(const id of ["cryoclasm","cleansing-wildfire","demolitionist"]){
 test(id+" allows only recovery or an available element while blocked",()=>{
  for(const choice of ["recover","Earth"]){
   const g=blockedTurn(id),p=g.players[1]
   if(id==="cleansing-wildfire")assert.ok(decide(g,"skip"))
   for(const bad of ["mana","skip","Fire"])assert.equal(applyMove(g,"attune",[bad]),false)
   assert.ok(applyMove(g,"attune",[choice]))
   assert.equal(p.mana,1)
   assert.equal(guestView(g).manaRecoveries||0,choice==="recover"?1:0)
   assert.equal(p.capacity,choice==="recover"?2:1)
   assert.equal(p.affinities.includes("Earth"),choice==="Earth")
   assert.equal(p.manaBoosts,0)
   assert.ok(!p.boostBlocked && g.players[0].boostBlocked)
   lockDeployment(g);passEmptyInterrupts(g);lockAttacks(g,[]);passEmptyInterrupts(g)
   assert.equal(g.active,0)
   assert.equal(attune(g,"mana"),false)
   assert.ok(attune(g,"Earth"))
   assert.ok(!g.players[0].boostBlocked)
  }
 })
 test(id+" requires recovery if all elements are attuned",()=>{
  const g=blockedTurn(id,true)
  if(id==="cleansing-wildfire")assert.ok(decide(g,"skip"))
  assert.equal(applyMove(g,"attune",["skip"]),false)
  assert.ok(rivalStep(g))
  assert.equal(g.players[1].mana,1)
  assert.equal(g.players[1].capacity,2)
 })
}
test("Wildfire free recovery respects denial and leaves only legal choices",()=>{
 for(const all of [false,true]){
  const g=blockedTurn("cleansing-wildfire",all),p=g.players[1]
  assert.ok(applyMove(g,"decide",["restore"]))
  assert.equal(g.manaRecoveries,1)
  assert.equal(p.capacity,2)
  assert.equal(p.mana,1)
  if(!all){
   assert.equal(attune(g,"mana"),false)
   assert.equal(attune(g,"recover"),false)
   assert.equal(g.manaRecoveries,1)
   assert.ok(attune(g,"Earth"))
  }
  assert.equal(g.phase,"deploy")
  assert.ok(!p.boostBlocked)
 }
})

test("Ice Storm triggers one glass cue per resolved break in both modes",()=>{
 const g=setup()
 g.players[0].affinities.push("Ice")
 cast(g,"ice-storm","p1","loss")
 assert.equal(g.glassBreaks,1)
 cast(g,"ice-storm","zWater","breakElement")
 assert.ok(!g.players[1].affinities.includes("Water"))
 assert.equal(guestView(g).glassBreaks,2)
 assert.equal(attune(g,"Water"),false)
 assert.equal(g.glassBreaks,2)
})

test("Only a successful element selection triggers the Attune sample",()=>{
 const g=setup()
 g.phase="attune"
 assert.equal(attune(g,"Fire"),false)
 assert.equal(g.elementAttunes,undefined)
 assert.ok(attune(g,"Earth"))
 assert.equal(guestView(g).elementAttunes,1)
 g.phase="attune"
 assert.ok(attune(g,"mana"))
 assert.equal(g.elementAttunes,1)
})
