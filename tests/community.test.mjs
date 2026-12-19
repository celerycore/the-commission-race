import test from "node:test"
import assert from "node:assert/strict"
import {card,presets} from "../dist/cards.mjs"
import {newGame,validDeck,play,passEmptyInterrupts,lockAttacks,lockDeployment,canBlockAttacker,glitchOdds,attune,actor} from "../dist/game.mjs"
import {guestView,applyMove} from "../dist/rooms.mjs"
const packs=presets.slice(-6)
function match(){
 const g=newGame(packs.slice(0,2).map(p=>p.cards))
 g.phase="deploy";g.turn=1;Object.assign(g.players[0],{mana:40,affinities:["Dark","Water","Ice","Wind"]})
 g.players[1].hand=[]
 return g
}
function cast(g,id,key="",mode){
 const uid=++g.seq
 g.players[0].hand.push({uid,id})
 assert.ok(play(g,uid,key,[],[],[],mode),id)
 passEmptyInterrupts(g)
}
test("Alpha starter lists and GC exclusion",()=>{
 for(const p of packs){assert.ok(validDeck(p.cards));assert.equal(p.cards.length,21);assert.ok(!p.cards.includes("tidal-insight"))}
 assert.equal(card("frigid").attack,6)
 assert.equal(card("glacier-colossus").attack,9)
})
test("Haste replaces Slow and removes New but preserves exhaustion",()=>{
 const g=match()
 cast(g,"swamp")
 const x=g.players[0].board[0]
 assert.equal(x.time,"Slow")
 cast(g,"flowing","u"+x.uid,"haste")
 assert.equal(x.time,"Haste");assert.equal(x.fresh,false);assert.ok(x.exhausted)
 assert.ok(!canBlockAttacker({id:"runner"},x))
})
test("temporary HP loss defeats and stays defeated",()=>{
 const g=match()
 cast(g,"sprinter");cast(g,"fractured","u"+g.players[0].board[0].uid,"trade")
 assert.equal(g.players[0].board.length,0);assert.equal(g.lastDefeatTurn,1)
})
test("Glitchy odds are normalized and severe is capped",()=>{
 const g=match()
 for(const n of [1,4,10,24]){
 g.turn=n;const w=glitchOdds(g)
 assert.ok(Math.abs(w.reduce((a,b)=>a+b)-100)<1e-8);assert.ok(w[3]<=10)
 }
})
test("room snapshots mask host cards and reject illegal actions",()=>{
 const g=match(),v=guestView(g)
 assert.ok(v.players[0].hand.every(e=>!e.id));assert.ok(v.players[0].deck.every(e=>!e.uid))
 assert.equal(applyMove(g,"newGame",[]),false)
 assert.equal(applyMove(g,"lockAttacks",[[123]]),false)
})
test("skip ends turn and recovery costs no boost",()=>{
 const g=match()
 g.players[1].loss=1;g.players[1].baseCapacity=3
 lockDeployment(g);passEmptyInterrupts(g);lockAttacks(g,[]);passEmptyInterrupts(g)
 assert.equal(actor(g),1);assert.ok(attune(g,"recover"));assert.equal(g.players[1].manaBoosts,0)
})
test("independent catalog imports print each deployment requirement once",async()=>{
 const other=await import("../dist/cards.mjs?v=gallery-check")
 for(const get of [card,other.card])for(const id of ["stray","swamp"]){
   const c=get(id)
   assert.equal(c.rule.split("\n").filter(line=>c.requirements.includes(line)).length,1)
 }
})
