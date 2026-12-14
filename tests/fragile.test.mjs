import test from "node:test";
import assert from "node:assert/strict";
import { cards, presets } from "../dist/cards.mjs";
import { newGame, play, isFrozen, passInterrupt } from "../dist/game.mjs";
import { cardCatalog } from "../dist/card-catalog.mjs";

function setup(id, target = "glacial-wolf") {
  const g = newGame([presets[0].cards, presets[1].cards]);
  g.phase = "deploy";
  Object.assign(g.players[0], { mana: 10, hand: [{id, uid: 80}] });
  g.players[1].board = [{uid: 81, id: target, hp: 3, items: [], boost: 0, ward: 0}];
  return g;
}

test("Fragile set is collectible and numbered", () => {
  const set = cards.filter(c => c.fragile);
  assert.equal(set.length, 12);
  assert.deepEqual(cardCatalog.filter(c => c.number >= 142 && c.number <= 153).map(c => c.definition.id), set.map(c => c.id));
  assert.equal(set.filter(c => c.aerial).length, 5);
  assert.equal(set.filter(c => c.rush).length, 2);
});

test("targeting sacrifices immediately and the lost target fizzles", () => {
  const g = setup("stone-bullet");
  assert.ok(play(g, 80, "u81"));
  assert.equal(g.players[1].board.length, 0);
  assert.equal(g.players[1].discard.at(-1).id, "glacial-wolf");
  for (let i=0; i<3 && g.window; i++) passInterrupt(g);
  assert.equal(g.players[0].discard.at(-1).id, "stone-bullet");
});

test("Executioner freezes an ordinary rival but sacrifices Fragile targets", () => {
  for (const id of ["spark", "glacial-wolf"]) {
    const g = setup("frozen-executioner", id);
    assert.ok(play(g, 80, "u81"));
    assert.equal(g.players[0].board[0].id, "frozen-executioner");
    if (id === "spark") assert.ok(isFrozen(g.players[1].board[0]));
    else assert.equal(g.players[1].board.length, 0);
  }
});

test("Frozen and Petrified prevent Fragile sacrifice", () => {
  for (const flags of [{frozenUntil: 2}, {petrified: true}]) {
    const g = setup("stone-bullet");
    Object.assign(g.players[1].board[0], flags);
    assert.ok(play(g, 80, "u81"));
    assert.equal(g.players[1].board.length, 1);
  }
});
