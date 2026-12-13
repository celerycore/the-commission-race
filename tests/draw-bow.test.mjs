import test from "node:test";
import assert from "node:assert/strict";
import { card, copyLimit, presets, ELEMENTS } from "../dist/cards.mjs?v=1.2.12";
import { newGame, playable, play, rollArtwork, canBlockAttacker, lockBlocks, combatLanes, unitKey, workshopKey } from "../dist/game.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
function duel() {
  const g = newGame([presets[0].cards, presets[1].cards], {random:()=>0.42});
  g.active=0; g.phase="deploy";
  for (const p of g.players) {p.hand=[];p.deck=[];p.discard=[];p.board=[];p.affinities=[...ELEMENTS];p.mana=10;}
  return g;
}
const entry=(g,id)=>({id,uid:++g.seq});
const unit=(g,id)=>({...entry(g,id),hp:card(id).hp,items:[],boost:0,ward:0,fresh:false,exhausted:false});
test("Draw Bow card, catalog and exact artwork odds",()=>{
  const d=card("draw-bow");
  assert.deepEqual([d.element,d.cost,d.attack,d.hp,d.subtype,d.antiAir],["Elementless",3,1,2,"Archer",true]);
  assert.equal(copyLimit(d.id),2);
  assert.equal(catalogEntry(d.id).number,115);
  const counts={};
  for(let i=0;i<10000;i++){const k=rollArtwork(d,()=>i/10000);counts[k]=(counts[k]??0)+1;}
  assert.deepEqual(counts,{false:4400,alternate:4400,true:1200});
});
test("On Deploy damages chosen Unit or Workshop and draws one",()=>{
  for(const which of ["unit","workshop","ownWorkshop"]){
    const g=duel(),p=g.players[0],q=g.players[1],d=entry(g,"draw-bow"),next=entry(g,"runner"),victim=unit(g,"clayguard");
    p.hand=[d];p.deck=[next];q.board=[victim];p.affinities=[];
    const key=which==="unit"?unitKey(victim.uid):workshopKey(which==="workshop"?1:0);
    assert.ok(playable(g)[0].targets.includes(key));
    const before=which==="unit"?victim.hp:(which==="workshop"?q:p).hp;
    assert.ok(play(g,d.uid,key));
    assert.equal(which==="unit"?victim.hp:(which==="workshop"?q:p).hp,before-1);
    assert.equal(p.mana,7);assert.equal(p.hand.length,1);assert.equal(p.hand[0].uid,next.uid);
    assert.ok(p.board.some(x=>x.id==="draw-bow"));
  }
});
test("Anti-Air allows an otherwise legal block against an Aerial attacker",()=>{
  const def=card("glider");const original=def.aerial;def.aerial=true;
  try{
    const g=duel(),a=unit(g,"glider"),normal=unit(g,"clayguard"),anti=unit(g,"draw-bow");
    g.players[0].board=[a];g.players[1].board=[normal,anti];g.attacks=[a.uid];g.phase="block";
    assert.equal(canBlockAttacker(normal,a),false);assert.equal(canBlockAttacker(anti,a),true);
    assert.equal(lockBlocks(g,[{attack:a.uid,block:normal.uid}]),false);
    assert.equal(lockBlocks(g,[{attack:a.uid,block:anti.uid}]),true);
    assert.equal(combatLanes(g)[0].blocker.uid,anti.uid);
  } finally { if(original===undefined)delete def.aerial;else def.aerial=original; }
});

test("Aerial blocking matrix and combat restrictions",()=>{
  const flying=card("glider"), original=flying.aerial;
  flying.aerial=true;
  try {
    for(const attackId of ["clayguard","glider","draw-bow"]){
      for(const blockId of ["clayguard","glider","draw-bow"]){
        const g=duel(), a=unit(g,attackId), b=unit(g,blockId);
        g.players[0].board=[a];g.players[1].board=[b];g.attacks=[a.uid];g.phase="block";
        const expected=attackId!=="glider" || blockId!=="clayguard";
        assert.equal(canBlockAttacker(b,a),expected);
        assert.equal(lockBlocks(g,[{attack:a.uid,block:b.uid}]),expected);
        assert.equal(combatLanes(g)[0].blocker?.uid,expected?b.uid:undefined);
      }
    }
    for(const blockId of ["glider","draw-bow"]){
      for(const restriction of ["exhausted","cannotBlock"]){
        const g=duel(),a=unit(g,"glider"),b=unit(g,blockId);
        b[restriction]=true;
        g.players[0].board=[a];g.players[1].board=[b];g.attacks=[a.uid];g.phase="block";
        assert.equal(lockBlocks(g,[{attack:a.uid,block:b.uid}]),false);
      }
    }
  } finally { if(original===undefined)delete flying.aerial;else flying.aerial=original; }
});
