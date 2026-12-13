import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import { incomingDamage, newGame } from "../dist/game.mjs";

function pending(id, target = "p0") {
  const game = newGame(presets.slice(0,2).map(p => p.cards));
  game.window = { queue: [{ side: 1, target, entry: { id } }] };
  return game;
}

test("preview reflects remaining mana, Ward and Emergency Barrier without spending them", () => {
  const game = pending("fireball");
  const [mine, caster] = game.players;
  mine.ward = 1;
  mine.hp = 3;
  mine.config = { modules: ["barrier"], reinforce: 0 };
  caster.mana = 5;
  const before = JSON.stringify(game);
  const hit = incomingDamage(game, 0);
  assert.equal(hit.amount, 6);
  assert.equal(hit.damage, 3);
  assert.ok(hit.lethal);
  assert.equal(JSON.stringify(game), before);
  caster.mana = 3;
  assert.equal(incomingDamage(game, 0).damage, 1);
  mine.facilitiesUsed.push("barrier");
  assert.equal(incomingDamage(game, 0).damage, 3);
});

test("warning follows the latest direct hit and ignores friendly, canceled and non-damage moves", () => {
  const game = pending("arc");
  const queue = game.window.queue;
  assert.equal(incomingDamage(game, 0).damage, 3);
  assert.equal(incomingDamage(game, 1), null);
  queue.push({ side: 0, entry: { id: "void" }, target: "i1" });
  assert.equal(incomingDamage(game, 0), null);
  queue.pop();
  queue[0].canceled = true;
  assert.equal(incomingDamage(game, 0), null);
  assert.equal(incomingDamage(pending("luminous"), 0), null);
  assert.equal(incomingDamage(pending("arc","p1"), 0), null);
});

test("Unit previews include conditional damage, immunity and disappearing targets", () => {
  const game = pending("photonic-lance", "u777");
  const unit = { uid: 777, id: "runner", hp: 2, ward: 0, blinded: true };
  game.players[0].board.push(unit);
  assert.equal(incomingDamage(game, 0).damage, 3);
  unit.blinded = false;
  assert.equal(incomingDamage(game, 0).damage, 1);
  unit.protectedThroughTurn = game.turn;
  assert.equal(incomingDamage(game, 0).damage, 0);
  game.players[0].board.pop();
  assert.equal(incomingDamage(game, 0), null);
});
