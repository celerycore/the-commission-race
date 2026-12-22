import test from "node:test";
import assert from "node:assert/strict";
import {card,presets} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {newGame,validDeck,play,playable,unitKey,passEmptyInterrupts,passInterrupt,lockDeployment,lockAttacks,lockBlocks,decide,recycle,power,maxHp,actor,combatPreview} from "../dist/game.mjs";
import {existsSync} from "node:fs";
const list=presets.find(p=>p.id==="guiding-light");
const setup=()=>{
 const g=newGame([list.cards,list.cards],{first:0,random:()=>.5});
 g.phase="deploy";g.turn=5;
 for(const p of g.players){p.hand=[];p.affinities=["Light","Dark","Ice","Water"];p.mana=p.capacity=12}
 return g
};
function put(g,s,id,props={}){
 const u={id,uid:++g.seq,hp:card(id).hp,ward:0,items:[],boost:0,exhausted:false,fresh:false,...props};
 g.players[s].board.push(u);return u;
}
function give(g,s,id){const e={id,uid:++g.seq};g.players[s].hand.push(e);return e.uid}
function cast(g,id,key="",mode){assert.ok(play(g,give(g,actor(g),id),key,[],[],[],mode),id);passEmptyInterrupts(g)}
const finishTurn=g=>{if(g.phase==="deploy"){lockDeployment(g);passEmptyInterrupts(g)}if(g.phase==="attack"){lockAttacks(g,[]);passEmptyInterrupts(g)}else if(g.phase==="post-deploy"){lockDeployment(g);passEmptyInterrupts(g)}}
test("Community Alpha 3 Light deck has 21 cards, one Celestine, no Celia, six new illustrated catalogue slots",()=>{
 assert.equal(list.role,"Community Alpha 3");assert.ok(validDeck(list.cards));assert.equal(list.cards.length,21);
 assert.equal(list.cards.filter(x=>x==="celestine").length,1);assert.ok(!list.cards.includes("celia-ivory-vanguard"));
 for(const [i,id] of ["noelle-sanctis","starlight-javelin","borrowed-salvation","radiant-hourglass","sacred-hilt","theocracy-lightbearer"].entries()){
  assert.equal(catalogEntry(id).number,229+i);assert.ok(existsSync(new URL("../dist/"+card(id).art,import.meta.url)))
 }
});
test("Javelin requires Light attunement, targets only rivals, Deletes Aerial without defeating",()=>{
 const g=setup(),ally=put(g,0,"white-slime"),bird=put(g,1,"bellgrave-raven",{ward:20,prevent:true});
 const j=give(g,0,"starlight-javelin");g.players[0].affinities=[];
 assert.ok(!playable(g).some(x=>x.entry.uid===j));g.players[0].affinities=["Light"];
 const option=playable(g).find(x=>x.entry.uid===j);
 assert.deepEqual(option.targets,[unitKey(bird.uid),"p1"]);assert.ok(!play(g,j,unitKey(ally.uid)));
 assert.ok(play(g,j,unitKey(bird.uid)));passEmptyInterrupts(g);
 assert.ok(!g.players[1].board.includes(bird));assert.ok(!g.players[1].discard.some(e=>e.uid===bird.uid));
 assert.notEqual(g.lastDefeatTurn,g.turn)
});
test("Javelin without a Star respects Ward; with a Star it bypasses Ward, prevention, conversion",()=>{
 const g=setup(),rival=g.players[1];rival.ward=3;
 cast(g,"starlight-javelin","p1");assert.equal(rival.hp,19);assert.equal(rival.ward,0);
 put(g,0,"celestine");rival.ward=8;rival.prevent=true;rival.convert=true;
 cast(g,"starlight-javelin","p1");assert.equal(rival.hp,15);assert.equal(rival.ward,8)
});
test("Borrowed Salvation requires a non-Stasis ally, charges at deployment and survives paid target loss",()=>{
 const g=setup(),p=g.players[0];p.hp=10;
 const uid=give(g,0,"borrowed-salvation");assert.ok(!playable(g).some(x=>x.entry.uid===uid));
 const u=put(g,0,"white-slime",{time:"Stasis",until:g.turn+1});assert.ok(!playable(g).some(x=>x.entry.uid===uid));
 delete u.time;delete u.until;
 assert.ok(play(g,uid,unitKey(u.uid)));assert.equal(u.time,"Stasis");assert.equal(u.until,6);assert.equal(p.hp,10);
 p.board=[];passEmptyInterrupts(g);assert.equal(p.hp,14);assert.equal(p.mana,10)
});
test("Borrowed Salvation's cost remains after a counter and Recycle needs no ally",()=>{
 const g=setup(),p=g.players[0];p.hp=10;const u=put(g,0,"white-slime");
 const uid=give(g,0,"borrowed-salvation");assert.ok(play(g,uid,unitKey(u.uid)));
 g.window.queue[0].canceled=true;passEmptyInterrupts(g);assert.equal(u.time,"Stasis");assert.equal(p.hp,10);
 p.board=[];let rid=give(g,0,"borrowed-salvation");assert.ok(recycle(g,rid));assert.ok(p.discard.some(e=>e.uid===rid));
});
test("Radiant Hourglass all modes, Lightbearer optional target, Stasis expires only at next End Step",()=>{
 const g=setup(),p=g.players[0];p.hp=10;
 const ally=put(g,0,"white-slime"),foe=put(g,1,"duelist");
 cast(g,"radiant-hourglass",unitKey(ally.uid),"radiantHeal");
 assert.equal(p.hp,12);assert.equal(ally.until,6);
 cast(g,"radiant-hourglass",unitKey(foe.uid),"radiantBlind");assert.ok(foe.blinded);assert.notEqual(foe.time,"Stasis");
 cast(g,"radiant-hourglass",unitKey(foe.uid),"radiantBlind");assert.equal(foe.until,6);
 cast(g,"theocracy-lightbearer",unitKey(foe.uid));assert.equal(foe.until,6);
 cast(g,"radiant-hourglass",unitKey(ally.uid),"clearStasis");assert.equal(ally.time,undefined);
 cast(g,"theocracy-lightbearer","skip-return");assert.equal(p.board.filter(x=>x.id==="theocracy-lightbearer").length,2);
 finishTurn(g);assert.equal(g.turn,6);assert.equal(foe.time,"Stasis");
 g.phase="attack";finishTurn(g);assert.equal(g.turn,7);assert.equal(foe.time,undefined);
});
test("Sacred Hilt gives only Noelle bonus HP and grants extra ATK when blocking; Noelle chooses survivor retaliation",()=>{
 const g=setup(),noelle=put(g,0,"noelle-sanctis"),other=put(g,0,"white-slime");
 cast(g,"sacred-hilt",unitKey(noelle.uid));cast(g,"sacred-hilt",unitKey(other.uid));
 assert.equal(noelle.hp,4);assert.equal(maxHp(noelle),4);assert.equal(other.hp,3);assert.equal(maxHp(other),3);
 assert.equal(power(noelle,g),3);assert.equal(power(other,g),2);
 g.active=1;g.phase="attack";
 const foe=put(g,1,"paladin"),second=put(g,1,"white-slime");
 assert.ok(lockAttacks(g,[foe.uid]));passEmptyInterrupts(g);
 const blocks=[{attack:foe.uid,block:noelle.uid}];
 assert.equal(combatPreview(g,blocks)[0].damageToAttacker,4);
 assert.ok(lockBlocks(g,blocks));assert.equal(noelle.ward,1);assert.equal(power(noelle,g),4);
 passEmptyInterrupts(g);assert.ok(g.requests?.[0]?.noelle);assert.equal(actor(g),0);
 assert.equal(noelle.hp,4);assert.ok(!g.players[1].board.includes(foe));
 assert.ok(decide(g,String(second.uid)));assert.equal(second.hp,2);assert.equal(g.phase,"post-deploy")
});
