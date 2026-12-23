import test from "node:test";
import assert from "node:assert/strict";
import {newGame,lockDeployment,passEmptyInterrupts,configCost} from "../dist/game.mjs";
import {presets} from "../dist/cards.mjs";
function run(ids,side=0){
 const deck=presets[0].cards,config={modules:["reclamation"],reinforce:0}
 assert.equal(configCost(config),2)
 const g=newGame([deck,deck],{first:0,random:()=>0,configurations:[config,{modules:[],reinforce:0}]})
 const p=g.players[0]
 for(const a of g.players)a.hand=[]
 p.discard=ids.map(id=>({id,uid:++g.seq}))
 const size=p.deck.length
 g.phase="post-deploy";g.turn=6;g.active=side
 assert.ok(lockDeployment(g));passEmptyInterrupts(g)
 return {p,size,g}
}
test("Reclamation Mill uses distinct cards on owner End Step",()=>{
 const {p,size}=run(["vela","riki","wind-blade","slipstream"])
 assert.equal(p.deck.length,size+1)
 assert.deepEqual(p.discard.map(e=>e.id),["wind-blade","slipstream"])
 assert.ok(p.deck.some(e=>e.id==="riki"))
 assert.ok(!p.deck.some(e=>e.id==="vela"))
})
test("Skip zero, odd and rival End Steps",()=>{
 for(const ids of [[],["vela"],["vela","riki","wind-blade"]])assert.equal(run(ids).p.discard.length,ids.length)
 assert.equal(run(["vela","riki"],1).p.discard.length,2)
})
test("Apotheosis returns on Delete and the other card recycles",()=>{
 const {p,g,size}=run(["apotheosis","vela"])
 assert.equal(g.backup,1);assert.equal(p.discard.length,0);assert.equal(p.deck.length,size+2)
})
