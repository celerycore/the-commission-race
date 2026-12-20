import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import { newGame, play, passInterrupt, power } from "../dist/game.mjs";

test("Lantern Acolyte requires Light, enters as 1/1 and heals its Workshop by 3", () => {
  const g = newGame(presets.slice(0,2).map(p => p.cards), { first:0 });
  g.phase = "deploy";
  const [p,q] = g.players;
  p.hp = q.hp = 14;
  p.mana = 6;
  p.affinities = ["Fire"];
  q.hand = [];
  const uid = ++g.seq;
  p.hand = [{id:"acolyte",uid}];
  assert.ok(!play(g,uid));
  p.affinities.push("Light");
  p.mana = 1;
  assert.ok(play(g,uid));
  if (g.phase === "interrupt") passInterrupt(g);
  assert.deepEqual([power(p.board[0],g),p.board[0].hp],[1,1]);
  assert.deepEqual([p.hp,q.hp,p.mana],[17,14,0]);
});
