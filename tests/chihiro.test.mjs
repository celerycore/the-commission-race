import test from "node:test";
import assert from "node:assert/strict";
import {card,copyLimit,presets,ELEMENTS} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {pool} from "../dist/builder.mjs";
const list=presets.find(p=>p.id==="unbound-tempest").cards;
function setup(){
 const g=newGame([list,list],{commission:true,first:0,random:()=>.5});
 g.phase="deploy";g.turn=5;
 for(const p of g.players){p.hand=[];p.affinities=[...ELEMENTS];p.mana=p.capacity=12}
 return g;
}
function put(g,s,id="wg",props={}){
 const u={id,uid:++g.seq,hp:card(id).hp,ward:0,items:[],boost:0,exhausted:false,fresh:false,...props};
 g.players[s].board.push(u);return u;
}
function give(g,s,id){const e={id,uid:++g.seq};g.players[s].hand.push(e);return e.uid}
import {isFrozen,newGame,unitKey,play,playable,passInterrupt,rollArtwork,validDeck,RANDOM_ENEMY_UNIT,abilities} from "../dist/game.mjs";
import {randomRun,beginRun,opponentDeck,capacity,routes,deckPower,restoreRun,serializeRun,faceOpponent,finishDuel,editReward,commitReward} from "../dist/commission.mjs";
const id="chihiro", c=card(id);
test("GC only, 99 regular and 1 special per hundred art rolls",()=>{
 assert.equal(copyLimit(id),1);
 assert(!validDeck([id,...list.slice(1)]) && !pool.includes(c));
 assert.equal(catalogEntry(id).number,274);
 for(let i=0;i<100;i++)assert.equal(rollArtwork(c,()=>i/100),i===0);
});
test("one roll per eligible stage, fixed across previews, no slot or singleton loss",()=>{
 for(const n of [.3299,.33,.4999,.50]){
  for(const r of [beginRun("rush",()=>n),randomRun(()=>n)]){
   assert(!r.deck.includes(id));
   for(let s=1;s<=(r.randomizer?10:5);s++){
    const ds=routes(r).map(k=>opponentDeck(r,k));
    const hit=r.randomizer?s>=6&&s<=9&&n<.33:s>=3&&s<=4&&n<.50;
    assert.equal(ds.flat().filter(x=>x===id).length,Number(hit));
    assert(ds.every(d=>d.length===capacity(r)));
    if(r.randomizer){
     assert(ds.every(d=>Number.isFinite(deckPower(d))));
     assert.equal(new Set(ds.flat()).size,ds.flat().length);
    }
    r.history.push({gains:[]});
   }
  }
 }
});
test("recruited Chihiro survives save and stage changes",()=>{
 for(let r of [randomRun(()=>.2),beginRun("rush",()=>.2)]){
  for(let s=1;s<=(r.randomizer?6:3);s++){
   const keys=routes(r),key=keys.find(k=>opponentDeck(r,k).includes(id));
   assert(faceOpponent(r,key??keys[0],()=>.5));
   r.duel.phase="over";r.duel.winner=0;finishDuel(r);
   if(key)assert(editReward(r,"take",id));
   assert(commitReward(r));r=restoreRun(serializeRun(r));assert(r);
  }
  assert(r.deck.includes(id));
 }
});
test("Unanswerable stops counterplay, cancels targeted Items and Tactics, pays and draws once after combat",()=>{
 for(const [source,phase] of [["ribbon","deploy"],["fireball","post-deploy"],["coil","deploy"]]){
  const g=setup(),[a,b]=g.players;g.phase=phase;
  const u=put(g,0),uid=give(g,0,source),ch=give(g,1,id);
  give(g,0,"void");
  assert(play(g,uid,source==="fireball"?"p1":unitKey(u.uid)));
  assert(play(g,ch,"i"+uid));
  assert.equal(g.phase,phase);assert(!g.window);
  assert.equal(b.board[0].id,id);assert.equal(b.mana,8);
  assert.equal(b.hand.length,Number(phase==="post-deploy"));
  assert.equal(u.items.length,0);assert.equal(b.hp,20);
  assert(a.discard.some(x=>x.uid===uid));
 }
});
test("standalone play requires Light and skips Unit Response. Untargetable still allows area and random effects",()=>{
 const g=setup(),[a,b]=g.players;
 give(g,1,"void"); const uid=give(g,0,id);
 a.affinities=[];assert(!play(g,uid));a.affinities=[...ELEMENTS];
 assert(play(g,uid));assert(!g.window);assert.equal(a.hand.length,0);
 const u=a.board[0];
 assert(!play(g,give(g,0,"ribbon"),unitKey(uid)));
 g.active=1;
 assert(!play(g,give(g,1,"fireball"),unitKey(uid)));
 put(g,1,"goblin-shaman");
 assert(!abilities(g).some(x=>x.t===u));
 assert(play(g,give(g,1,"fire-wall")));passInterrupt(g);
 assert.equal(u.hp,2);
 assert(play(g,b.hand[0].uid,RANDOM_ENEMY_UNIT));passInterrupt(g);
 assert.equal(a.board.length,0);
});
test("field effects resolve after Chihiro enters",()=>{
 const g=setup(),uid=give(g,0,"absolute-zero"),ch=give(g,1,id);
 assert(play(g,uid));
 assert.deepEqual(playable(g)[0].targets,[""]);
 assert(play(g,ch));assert(isFrozen(g.players[1].board[0]));
});
test("targeted Interrupt Unit can be canceled, but ordinary Unit entry stays immediate",()=>{
 const g=setup(),u=put(g,0),ch=give(g,1,id);
 const pal=give(g,0,"paladin");
 assert(play(g,pal,unitKey(u.uid)));
 assert(play(g,ch,"i"+pal));
 assert.equal(u.ward,0);assert(g.players[0].discard.some(e=>e.uid===pal));
 assert(play(g,give(g,0,"wg")));assert(!g.window);
});
test("direct post-attack deployment draws; a full field prevents deployment",()=>{
 const g=setup();g.phase="post-deploy";
 assert(play(g,give(g,0,id)));assert.equal(g.players[0].hand.length,1);
 const h=setup();for(let i=0;i<6;i++)put(h,0);
 assert(!play(h,give(h,0,id)));
});
