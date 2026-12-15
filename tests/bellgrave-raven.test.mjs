import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import { newGame, play, lockAttacks, lockBlocks, passEmptyInterrupts, canBlockAttacker } from "../dist/game.mjs";

function deploy() {
  const g = newGame(presets.slice(0,2).map(p => p.cards), {first:0, random:()=>.8});
  g.phase = "deploy";
  const [p,q] = g.players;
  const raven = {id:"bellgrave-raven", uid:++g.seq};
  p.hand = [raven];
  q.hand = [];
  p.mana = 6;
  p.affinities = ["Wind"];
  assert.equal(play(g,raven.uid),false);
  p.affinities.push("Dark");
  assert.ok(play(g,raven.uid));
  assert.equal(p.mana,3);
  assert.equal(canBlockAttacker({id:"duelist"},raven),false);
  assert.ok(canBlockAttacker({id:"draw-bow"},raven));
  p.board[0].fresh = false;
  g.phase = "attack";
  return g;
}

test("Bellgrave Raven requires Dark and discards one random card only after Workshop damage", () => {
  for (const ward of [0,1,2]) for (const empty of [false,true]) {
    const g = deploy();
    const [p,q] = g.players;
    const cards = ["runner","duelist"].map(id=>({id,uid:++g.seq}));
    q.hand = empty ? [] : [...cards];
    q.ward = ward;
    assert.ok(lockAttacks(g,[p.board[0].uid]));
    passEmptyInterrupts(g);
    assert.ok(lockBlocks(g,[]));
    passEmptyInterrupts(g);
    assert.equal(q.hp,18+ward);
    const discarded = !empty && ward < 2;
    assert.deepEqual(q.discard, discarded ? [cards[1]] : []);
    assert.deepEqual(q.hand, empty ? [] : discarded ? [cards[0]] : cards);
  }
});
