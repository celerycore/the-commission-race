import assert from "node:assert/strict";
import {newGame,randomDuelDeck,play,passInterrupt,lockDeployment,decide,recycle,attune,manaBoostAmount} from "../dist/game.mjs";
import {card} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import * as gc from "../dist/commission.mjs";
function setup(id,affinities){
 const g=newGame([randomDuelDeck(),randomDuelDeck()],{first:0});
 Object.assign(g,{active:0,phase:"deploy",turn:3});
 const [p,q]=g.players;
 Object.assign(p,{hand:[{uid:++g.seq,id}],mana:6,capacity:6,affinities:[card(id).element]});
 Object.assign(q,{hand:[],mana:1,baseCapacity:1,capacity:1,affinities,hp:15});
 return g;
}
function settle(g){
 for(let i=0;i<8&&g.phase==="interrupt";i++)passInterrupt(g);
}
for(const [id,list,amount] of [
 ["sinkhole",[],0],["thermokarst",["Ice"],1],["thermokarst",[],0],
 ["choking-sands",[],0],["choking-sands",["Water"],-2],["choking-sands",["Dark","Fire"],null],
 ["cryoclasm",["Wind"],null],...["Ice","Light","Earth","Water"].map(e=>["cryoclasm",[e],-3]),
 ["cleansing-wildfire",[],0]
]){
 assert(catalogEntry(id).number>=196);
 const g=setup(id,list),[p,q]=g.players;
 assert.equal(play(g,p.hand[0].uid,"p1"),amount!==null,id);
 settle(g);
 assert.deepEqual([q.capacity,q.hp],[amount===null?1:0,15+amount],id);
 if(id==="cleansing-wildfire"){
  assert.equal(p.hand.length,1);
  g.phase="post-deploy";lockDeployment(g);settle(g);
  assert.equal(g.active,1);
  const skip=structuredClone({...g,random:null});
  assert(decide(skip,"skip"));assert.equal(skip.players[1].capacity,1);
  assert(decide(g,"restore"));assert.equal(q.capacity,2);assert.equal(g.phase,"attune");
 }
}
const g=setup("choking-sands",["Dark"]),p=g.players[0];
assert(recycle(g,p.hand[0].uid));assert.equal(p.mana,3);assert.equal(p.hand.length,1);
for(let i=0;i<100;i++){
 const r=gc.randomRun();
 assert(gc.hasBreak(r.deck)&&!r.deck.includes("mana-equalizer"));
 r.route.forEach((id,j)=>{
  const d=r.decks[id];
  assert(gc.hasBreak(d));
  if(j%3===0) assert.equal(r.route.slice(j,j+3).filter(key=>r.decks[key].includes("mana-equalizer")).length,j>=15?1:0);
  assert.equal(new Set(d).size,d.length);
 });
}

for(const id of ["cryoclasm","cleansing-wildfire"]){
 const match=setup(id,["Water"]);
 const [caster,rival]=match.players;
 assert(play(match,caster.hand[0].uid,"p1"));
 settle(match);
 for(const side of [1,0]){
  match.phase="post-deploy";
  assert(lockDeployment(match));
  settle(match);
  assert.equal(match.active,side);
  if(match.requests?.length)assert(decide(match,"restore"));
  const active=match.players[side];
  assert.equal(manaBoostAmount(active),0);
  assert.equal(attune(match,"mana"),false);
  assert(attune(match,side===1&&id==="cryoclasm"?"recover":"Earth"));
  assert.equal(manaBoostAmount(active),1);
  if(side===1)assert.equal(manaBoostAmount(caster),0);
 }
 assert.equal(manaBoostAmount(rival),1);
 match.phase="post-deploy";
 lockDeployment(match);settle(match);
 assert(attune(match,"mana"));
}
