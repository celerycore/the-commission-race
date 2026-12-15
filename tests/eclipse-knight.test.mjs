import test from "node:test";
import assert from "node:assert/strict";
import { card, presets, ELEMENTS } from "../dist/cards.mjs";
import { newGame, play, unitKey, statusCanAffect, combatPreview, lockAttacks, lockBlocks, passEmptyInterrupts } from "../dist/game.mjs";

const knight = "eclipse-knight";
function setup() {
  const g = newGame(presets.slice(0,2).map(p => p.cards), {first:0});
  g.turn = 5;
  g.phase = "deploy";
  for (const p of g.players) {
    p.hand = [];
    p.affinities = [...ELEMENTS];
    p.mana = 8;
  }
  return g;
}
function put(g, side, id) {
  const unit = {id, uid: ++g.seq, hp: card(id).hp, items: [], ward: 0, boost: 0, exhausted: false, fresh: false};
  g.players[side].board.push(unit);
  return unit;
}

test("Eclipse Knight requires Dark even with spare mana and resists Blind independently", () => {
  const g = setup(), p = g.players[0];
  const entry = {id: knight, uid: ++g.seq};
  p.hand.push(entry);
  p.affinities = ["Fire"];
  assert.equal(play(g, entry.uid), false);
  p.affinities.push("Dark");
  assert.ok(play(g, entry.uid));
  assert.equal(p.mana, 6);
  assert.equal(statusCanAffect("blind", p.board[0]), false);
  assert.equal(statusCanAffect("burn", p.board[0]), true);
});

test("Light cannot target Eclipse Knight even for allied effects", () => {
  for (const [side, id] of [[1,"execute"],[1,"flash"],[0,"luminous"],[0,"renewal"]]) {
    const g = setup(), unit = put(g, side, knight);
    unit.hp = 1;
    const entry = {id, uid: ++g.seq};
    g.players[0].hand.push(entry);
    assert.equal(play(g, entry.uid, unitKey(unit.uid)), false);
    assert.equal(g.players[0].mana, 8);
  }
});

for (const [left,right,dealt,returned] of [
  [knight,"duelist",2,0], ["duelist",knight,0,2], [knight,knight,2,2],
  [knight,"adept",2,2], ["paladin",knight,0,2], [knight,"radiant-barrier-elf",2,0]
]) test(left+" vs "+right+" matches preview", () => {
  const g = setup(), a = put(g,0,left), b = put(g,1,right);
  if (left === "paladin") b.ward = 1;
  g.phase = "attack";
  assert.ok(lockAttacks(g,[a.uid]));
  passEmptyInterrupts(g);
  const blocks = [{attack:a.uid,block:b.uid}];
  const [lane] = combatPreview(g, blocks);
  assert.deepEqual([lane.damageToDefender,lane.damageToAttacker],[dealt,returned]);
  assert.ok(lockBlocks(g,blocks));
  passEmptyInterrupts(g);
  assert.equal(a.hp,card(left).hp-returned);
  assert.equal(b.hp,card(right).hp-dealt);
  if (left === "paladin") assert.equal(b.ward,1);
});
