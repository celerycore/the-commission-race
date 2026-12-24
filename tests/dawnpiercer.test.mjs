import test from "node:test";
import assert from "node:assert/strict";
import {presets} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {power, newGame, play, passEmptyInterrupts, lockBlocks, recycle, decide, hasQuickstrike, equippedPierce} from "../dist/game.mjs";

function setup() {
  const g = newGame(presets.slice(0,2).map(p=>p.cards),{first:0});
  g.phase="deploy";
  const [p,q]=g.players;
  p.affinities=["Light"];
  p.mana=8;
  const item={id:"dawnpiercer",uid:++g.seq};
  p.hand=[item];
  q.hand=[];
  const unit=id=>({id,uid:++g.seq,hp:1,items:[],ward:0,boost:0,fresh:false,exhausted:false});
  const a=unit("wg"), b=unit("runner");
  p.board=[a]; q.board=[b];
  return {g,p,q,a,b,item};
}

test("Dawnpiercer strikes first and carries excess damage to the Workshop",()=>{
  const {g,q,a,b,item}=setup();
  assert.equal(catalogEntry(item.id).number,247);
  assert.ok(play(g,item.uid,"u"+a.uid));
  passEmptyInterrupts(g);
  g.phase="block"; g.attacks=[a.uid];
  const hp=q.hp;
  assert.ok(lockBlocks(g,[{attack:a.uid,block:b.uid}]));
  passEmptyInterrupts(g);
  assert.equal(a.hp,1);
  assert.equal(q.board.length,0);
  assert.equal(hp-q.hp,3);
});

test("Gart’s Defense Potion removes all three equipment bonuses immediately",()=>{
  const {g,p,a,item}=setup();
  assert.ok(play(g,item.uid,"u"+a.uid));
  passEmptyInterrupts(g);
  assert.equal(power(a,g),4);
  assert.ok(hasQuickstrike(a) && equippedPierce(a));
  const potion={id:"defense-potion",uid:++g.seq};
  p.hand=[potion];
  assert.ok(play(g,potion.uid,"u"+a.uid));
  passEmptyInterrupts(g);
  assert.ok(decide(g,String(item.uid)));
  assert.equal(power(a,g),3);
  assert.equal(hasQuickstrike(a),false);
  assert.equal(equippedPierce(a),false);
});

test("Recycle 1 drops Dawnpiercer and draws one without Light Attunement",()=>{
  const {g,p,item}=setup();
  p.affinities=[]; p.mana=1;
  const next=p.deck[0];
  assert.ok(recycle(g,item.uid));
  assert.equal(p.mana,0);
  assert.deepEqual(p.hand,[next]);
  assert.equal(p.discard.at(-1).id,item.id);
});
