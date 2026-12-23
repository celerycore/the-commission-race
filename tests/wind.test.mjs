import test from "node:test";
import assert from "node:assert/strict";
import {card,presets} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {abilities,newGame,validDeck,play,playable,unitKey,passEmptyInterrupts,passInterrupt,lockDeployment,lockAttacks,lockBlocks,decide,recycle,power,maxHp,actor,combatPreview} from "../dist/game.mjs";
import {existsSync} from "node:fs";
const list=presets.find(p=>p.id==="unbound-tempest");
const setup=()=>{
 const g=newGame([list.cards,list.cards],{first:0,random:()=>.5});
 g.phase="deploy";g.turn=5;
 for(const p of g.players){p.hand=[];p.affinities=["Wind","Light"];p.mana=p.capacity=12}
 return g
};
function put(g,s,id,props={}){
 const u={id,uid:++g.seq,hp:card(id).hp,ward:0,items:[],boost:0,exhausted:false,fresh:false,...props};
 g.players[s].board.push(u);return u;
}
function give(g,s,id){const e={id,uid:++g.seq};g.players[s].hand.push(e);return e.uid}
function cast(g,id,key="",mode){assert.ok(play(g,give(g,actor(g),id),key,[],[],[],mode),id);passEmptyInterrupts(g)}
const finishTurn=g=>{if(g.phase==="deploy"){lockDeployment(g);passEmptyInterrupts(g)}if(g.phase==="attack"){lockAttacks(g,[]);passEmptyInterrupts(g)}else if(g.phase==="post-deploy"){lockDeployment(g);passEmptyInterrupts(g)}}
test("Wind preset and art",()=>{
 assert.ok(validDeck(list.cards));assert.equal(list.role,"Community Alpha 3")
 for(const id of ["vela","riki"])assert.equal(list.cards.filter(x=>x===id).length,1)
 for(const id of list.cards)assert.ok(existsSync(new URL("../dist/"+card(id).art,import.meta.url)),id)
 assert.equal(card("tempest-hourglass").type,"Item");assert.equal(card("collapsing-vortex").type,"Tactic");assert.equal(card("structural-weakness").type,"Tactic")
 assert.equal(catalogEntry("rampaging-sky-mammoth").number,235)
})
test("Mammoth cost turns Infiltrator on, Pathfinder restores only Capacity",()=>{
 const g=setup(),p=g.players[0],a=put(g,0,"sluice-gate-infiltrator",{exhausted:true})
 cast(g,"gloamroot-pathfinder");cast(g,"rampaging-sky-mammoth")
 assert.equal(power(a,g),4);assert.equal(p.loss,1)
 const mana=p.mana;assert.ok(decide(g,abilities(g)[0].id));assert.equal(p.mana,mana)
 assert.equal(p.loss,0);assert.equal(power(a,g),2);assert.equal(a.exhausted,false)
})
test("Vela triggers twice on Haste attack",()=>{
 const g=setup(),p=g.players[0],q=g.players[1]
 cast(g,"vela");assert.ok(decide(g,"remove/1/Light"));assert.deepEqual(q.affinities,["Wind"])
 const u=p.board[0];cast(g,"tempest-hourglass",unitKey(u.uid),"haste")
 g.phase="attack";assert.ok(lockAttacks(g,[u.uid]));passEmptyInterrupts(g)
 if(g.phase==="block"){lockBlocks(g,[]);passEmptyInterrupts(g)}
 assert.ok(decide(g,"loss/1"));assert.equal(q.loss,1)
})
test("Vortex pays, Structural Weakness damages, Pressure Release draws",()=>{
 const g=setup(),[p,q]=g.players
 cast(g,"collapsing-vortex","p1");assert.equal(q.loss,1);assert.equal(p.loss,1)
 const hp=q.hp;cast(g,"structural-weakness","p1");assert.equal(q.hp,hp-3)
 cast(g,"pressure-release");assert.equal(p.hand.length,2);assert.equal(p.loss,0)
})
test("Warrior fifth recovery, Vanguard sequencing and Fleeting",()=>{
 const g=setup(),p=g.players[0];g.manaRecoveries=4;p.loss=1;p.capacity--
 assert.equal(play(g,give(g,0,"vanguard-barrier-elf")),false)
 cast(g,"warrior-barrier-elf");assert.ok(decide(g,"recover"));const u=p.board[0]
 assert.equal(power(u,g),5);assert.equal(u.time,"Haste")
 cast(g,"vanguard-barrier-elf");assert.equal(p.board.length,2)
 g.phase="post-deploy";finishTurn(g);assert.ok(p.hand.some(e=>e.uid===u.uid))
})
test("Roc returns ally as cost and leaves at end",()=>{
 const g=setup(),p=g.players[0],u=put(g,0,"vela")
 cast(g,"cyclone-roc",unitKey(u.uid));assert.equal(p.hand[0].id,"vela")
 g.phase="post-deploy";finishTurn(g);assert.equal(p.board.length,0)
})
test("Tempest Hourglass grants temporary Pierce to either side and leaves the Unit in play",()=>{
 const g=setup(),d=card("tempest-hourglass")
 assert.deepEqual(d.modes.map(m=>m.id),["haste","tempestPierce","windRestore"])
 const ally=put(g,0,"vanguard-barrier-elf"),rival=put(g,1,"riki")
 for(const u of [ally,rival]){
  cast(g,d.id,unitKey(u.uid),"tempestPierce")
  assert.equal(power(u,g),5)
  assert.ok(u.pierceThisTurn)
 }
 g.phase="post-deploy";finishTurn(g)
 for(const [i,u] of [ally,rival].entries()){
  assert.ok(g.players[i].board.includes(u))
  assert.equal(power(u,g),4)
  assert.ok(!u.pierceThisTurn)
 }
 assert.ok(card(ally.id).pierce)
 assert.ok(!card(rival.id).pierce)
})
test("Tempest Hourglass delivers excess attack damage once through a blocker",()=>{
 const g=setup(),q=g.players[1],hp=q.hp
 const a=put(g,0,"riki"),b=put(g,1,"gloamroot-pathfinder")
 cast(g,"tempest-hourglass",unitKey(a.uid),"tempestPierce")
 g.phase="attack";assert.ok(lockAttacks(g,[a.uid]));passEmptyInterrupts(g)
 assert.ok(lockBlocks(g,[{attack:a.uid,block:b.uid}]));passEmptyInterrupts(g)
 assert.equal(q.hp,hp-3)
})
