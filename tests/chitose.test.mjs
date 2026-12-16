import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { card, cards, copyLimit, presets, ELEMENTS } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import { newGame, play, unitKey, passEmptyInterrupts, lockAttacks, lockBlocks, rollArtwork, RANDOM_ENEMY_UNIT } from "../dist/game.mjs";

const id = "chitose-ishioka";
const definition = card(id);
function setup() {
  const g = newGame(presets.slice(0,2).map(p=>p.cards), {first:0, random:()=>.5});
  g.phase = "deploy"; g.turn = 5; g.active = 0;
  for (const p of g.players) Object.assign(p,{hand:[],board:[],discard:[],mana:10,affinities:[...ELEMENTS]});
  const entry = (id, specialArt) => ({id,uid:++g.seq,...(specialArt ? {specialArt} : {})});
  const put = (side, name, art) => {
    const u = {...entry(name,art),hp:card(name).hp,items:[],boost:0,ward:0,exhausted:false,fresh:false};
    g.players[side].board.push(u); return u;
  };
  const cast = (side,name,target) => {
    g.active=side; const e=entry(name); g.players[side].hand.push(e);
    assert.ok(play(g,e.uid,target),name); passEmptyInterrupts(g); return e;
  };
  return {g,entry,put,cast};
}
test("Chitose is collectible Human Unique Dark Outlander #160, cost 2, 1/1", () => {
  assert.ok(cards.includes(definition));
  assert.deepEqual([definition.type,definition.element,definition.cost,definition.attack,definition.hp,definition.subtype],["Unit","Dark",2,1,1,"Outlander"]);
  assert.deepEqual(definition.identities,["Human"]);
  assert.equal(definition.characterId,"chitose");
  assert.equal(copyLimit(id),1);
  assert.equal(catalogEntry(id).number,160);
  assert.equal(definition.rule,"When defeated, return this Unit to your hand.");
});
test("The eight arts have exactly four 99/400 and four 1/400 appearance rates", () => {
  const counts = {};
  for(let ticket=0;ticket<400;ticket++){
    const art=rollArtwork(definition,()=> (ticket+.5)/400);
    counts[art]=(counts[art]??0)+1;
  }
  assert.deepEqual(Object.keys(counts),definition.artVariants.map(v=>v.id));
  assert.deepEqual(Object.values(counts),[99,99,99,99,1,1,1,1]);
  assert.equal(new Set(definition.artVariants.map(v=>v.path)).size,8);
  for (const v of definition.artVariants) assert.ok(existsSync(new URL("../dist/"+v.path,import.meta.url)),v.path);
});
test("Draw chooses a weighted artwork, defeat returns the same card, redeploy charges two Mana and clears combat state",()=>{
  const {g,entry,cast} = setup();
  const p=g.players[0]; const c=entry(id);
  p.deck=[c];
  g.random=()=>399.5/400;
  cast(0,"draw-bow","p1");
  assert.equal(p.hand[0].specialArt,"prayer-special");
  g.phase="deploy"; assert.ok(play(g,c.uid));
  assert.equal(p.board.find(u=>u.uid===c.uid).hp,1);
  const u=p.board.find(u=>u.uid===c.uid);
  const item=entry("ribbon"); u.items.push(item);
  u.exhausted=true; u.boost=4;
  cast(1,"volley",unitKey(u.uid));
  assert.equal(g.lastDefeatTurn,g.turn);
  assert.deepEqual(p.hand,[{id,uid:c.uid,specialArt:"prayer-special"}]);
  assert.ok(!p.discard.some(e=>e.uid===c.uid));
  assert.ok(p.discard.some(e=>e.uid===item.uid));
  g.active=0; g.phase="deploy";
  const mana=p.mana;
  assert.ok(play(g,c.uid));
  assert.equal(p.mana,mana-2);
  const next=p.board.find(u=>u.uid===c.uid);
  assert.equal(next.specialArt,"prayer-special");
  assert.deepEqual([next.hp,next.items.length,next.boost,next.exhausted,next.fresh],[1,0,0,false,true]);
});
test("Sacrifice returns Chitose AND draws two cards with Obsidian Offering",()=>{
  const {g,put,cast}=setup();
  const p=g.players[0], u=put(0,id,"spectral");
  const deckBefore=p.deck.length;
  cast(0,"offering",unitKey(u.uid));
  assert.ok(!p.board.length);
  assert.equal(p.hand.length,3);
  assert.equal(p.deck.length,deckBefore-2);
  assert.deepEqual(p.hand[0],{id,uid:u.uid,specialArt:"spectral"});
  assert.ok(!p.discard.some(e=>e.uid===u.uid));
});
test("Combat defeat works for either player",()=>{
  for (const side of [0,1]){
    const {g,put}=setup();
    const u=put(side,id,"alternate-special");
    const other=put(1-side,"duelist");
    const attacker=side===0?u:other, blocker=side===0?other:u;
    g.phase="attack";
    assert.ok(lockAttacks(g,[attacker.uid]));
    passEmptyInterrupts(g);
    assert.ok(lockBlocks(g,[{attack:attacker.uid,block:blocker.uid}]));
    passEmptyInterrupts(g);
    assert.deepEqual(g.players[side].hand,[{id,uid:u.uid,specialArt:"alternate-special"}]);
    assert.ok(!g.players[side].board.some(e=>e.uid===u.uid));
  }
});
test("Execute returns her on ordinary defeat and permanently Deletes her with a Light Star Unit",()=>{
  for (const enhanced of [false,true]){
    const {g,put,cast}=setup();
    const p=g.players[1], u=put(1,id,"spectral-special");
    if(enhanced) put(0,"celestine");
    cast(0,"execute",unitKey(u.uid));
    assert.equal(p.board.length,0);
    assert.equal(p.discard.length,0);
    assert.deepEqual(p.hand,enhanced?[]:[{id,uid:u.uid,specialArt:"spectral-special"}]);
  }
});
test("Void Screen Remove bypasses the defeat trigger and leaves her in discard",()=>{
  const {g,put,cast}=setup();
  const p=g.players[1], u=put(1,id,"regular");
  cast(0,"void",RANDOM_ENEMY_UNIT);
  assert.equal(p.board.length,0); assert.equal(p.hand.length,0);
  assert.deepEqual(p.discard,[{id,uid:u.uid,specialArt:"regular"}]);
});
