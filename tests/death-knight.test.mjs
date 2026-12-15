import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import { newGame, play, unitKey, lockDeployment, passEmptyInterrupts } from "../dist/game.mjs";

for (const side of [0,1]) test("Death Knight checks attunement and either field's Defeat, including tokens", () => {
  const g = newGame(presets.slice(0,2).map(p=>p.cards), {first:0});
  g.turn = 4;
  g.phase = "deploy";
  const entry = id => ({id, uid:++g.seq});
  const bow = entry("draw-bow");
  for (const p of g.players) {
    p.hand = [entry("death-knight")];
    p.affinities = ["Dark"];
    p.mana = 6;
  }
  const [a,b] = g.players;
  const knight = a.hand[0], response = b.hand[0];
  a.hand.push(bow);
  const victim = {...entry(side ? "shade" : "duelist"), hp:1, ward:0, items:[]};
  g.players[side].board.push(victim);
  assert.equal(play(g,knight.uid),false);
  assert.ok(play(g,bow.uid,unitKey(victim.uid)));
  assert.equal(g.lastDefeatTurn,4);
  a.affinities = [];
  assert.equal(play(g,knight.uid),false);
  a.affinities = ["Dark"];
  g.turn++;
  assert.equal(play(g,knight.uid),false);
  g.turn--;
  assert.ok(play(g,knight.uid));
  assert.equal(a.mana,1);
  lockDeployment(g);
  assert.ok(play(g,response.uid));
  passEmptyInterrupts(g);
  assert.equal(b.board.at(-1).id,"death-knight");
  assert.equal(b.mana,4);
});
