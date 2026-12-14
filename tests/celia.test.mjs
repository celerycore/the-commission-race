import test from "node:test";
import assert from "node:assert/strict";
import { card, cards, copyLimit, presets, ELEMENTS } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import { newGame, play, passEmptyInterrupts, lockAttacks, lockBlocks } from "../dist/game.mjs";

const id = "celia-ivory-vanguard";
function duel() {
  const g = newGame(presets.slice(0, 2).map(p => p.cards), { first: 0, random: () => .5 });
  g.turn = 5;
  for (const p of g.players) {
    p.hand = []; p.affinities = [...ELEMENTS]; p.mana = p.capacity = 6;
  }
  return g;
}
test("Celia is a collectible named Unique Light 5-cost 2/4 Unit with permanent slot 132", () => {
  const c = card(id);
  assert.ok(cards.includes(c));
  assert.deepEqual([c.type, c.element, c.cost, c.attack, c.hp, c.subtype], ["Unit", "Light", 5, 2, 4, "Alchemist Paladin"]);
  assert.equal(c.characterName, "Celia");
  assert.equal(copyLimit(id), 1);
  assert.equal(catalogEntry(id).number, 132);
  assert.deepEqual(c.identities, ["Human"]);
  assert.deepEqual(c.enter, { kind: "healWorkshop", amount: 2, recoverLatest: { cardType: "Item" } });
  assert.equal(c.blockWard, 1);
  for (const flag of ["interrupt", "restless", "antiAir", "auto"]) assert.ok(!c[flag]);
});
test("Celia heals her own Workshop on deploy, capped at max HP", () => {
  for (const hp of [12, 19]) {
    const g = duel(); g.phase = "deploy"; g.players[0].hp = hp;
    const entry = { id, uid: ++g.seq }; g.players[0].hand.push(entry);
    assert.ok(play(g, entry.uid));
    passEmptyInterrupts(g);
    assert.equal(g.players[0].hp, Math.min(20, hp + 2));
    assert.equal(g.players[1].hp, 20);
    assert.equal(g.players[0].board.at(-1).ward, 0);
  }
});
test("Celia gains Ward 1 when blocking but not when attacking", () => {
  for (const blocks of [true, false]) {
    const g = duel(); g.phase = "attack";
    const put = (side, id) => {
      const u = { id, uid: ++g.seq, hp: card(id).hp, items: [], ward: 0, boost: 0, exhausted: false, fresh: false };
      g.players[side].board.push(u); return u;
    };
    const attacker = put(0, blocks ? "adept" : id);
    const blocker = put(1, blocks ? id : "adept");
    const celia = blocks ? blocker : attacker;
    assert.ok(lockAttacks(g, [attacker.uid]));
    passEmptyInterrupts(g);
    assert.ok(lockBlocks(g, [{ attack: attacker.uid, block: blocker.uid }]));
    assert.equal(celia.ward, blocks ? 1 : 0);
    passEmptyInterrupts(g);
    assert.equal(celia.hp, blocks ? 3 : 2);
  }
});

test("Celia recovers the latest Item independently of Workshop healing", () => {
  const g = duel(); g.phase = "deploy"; g.players[0].hp = 20;
  const p = g.players[0];
  const older = {id: "rally-horn", uid: ++g.seq};
  const newestItem = {id: "defense-potion", uid: ++g.seq};
  const latestOther = {id: "volley", uid: ++g.seq};
  p.discard = [older, newestItem, latestOther];
  const rivalItem = {id: "bottled-starlight", uid: ++g.seq};
  g.players[1].discard = [rivalItem];
  const entry = {id, uid: ++g.seq}; p.hand.push(entry);
  assert.ok(play(g, entry.uid));
  passEmptyInterrupts(g);
  assert.equal(p.hp, 20);
  assert.equal(p.mana, 1);
  assert.deepEqual(p.hand, [newestItem]);
  assert.deepEqual(p.discard, [older, latestOther]);
  assert.deepEqual(g.players[1].discard, [rivalItem]);
});
