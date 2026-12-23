import {rewards} from "../dist/guild-rewards.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { card, unitTypes } from "../dist/cards.mjs";
import { cardCatalog } from "../dist/card-catalog.mjs";

test("Unit identity badges preserve display order and gameplay subtypes", () => {
  assert.deepEqual(card("gart").identities, ["Human", "Homunculus"]);
  assert.equal(card("gart").subtype, "Alchemist");
  assert.deepEqual(card("elu-guild-assistant").identities, ["Elf", "Construct"]);
  assert.deepEqual(card("velmira-vaelthorne").identities, ["Demon"]);
  for (const id of ["edelweiss", "riona", "celestine", "evelyne", "shiori-pictomancer", "riki", "sasha-navarro"]) {
    assert.deepEqual(card(id).identities, ["Human"]);
  }
  for (const role of ["spellblade", "archer", "radiant"]) {
    assert.deepEqual(card(role + "-barrier-elf").identities, ["Elf", "Construct"]);
  }
  for (const { definition: c } of cardCatalog) {
    if (c.type !== "Unit") {
      assert.equal(c.identities, undefined);
      continue;
    }
    assert.ok(c.identities.every(label => unitTypes.includes(label)));
    assert.equal(new Set(c.identities).size, c.identities.length);
    if (unitTypes.includes(c.subtype)) assert.ok(c.identities.includes(c.subtype));
  }
});

test("every registered card including tokens has exactly one Gallery number", async () => {
  const { cards, commissionCards, tokens } = await import("../dist/cards.mjs");
  const ids = [...cards, ...commissionCards, ...rewards, ...tokens].map(c => c.id).sort();
  assert.deepEqual(cardCatalog.map(c => c.definition.id).sort(), ids);
  assert.equal(new Set(cardCatalog.map(c => c.number)).size, ids.length);
});

test("Mira can block Aerial Units while keeping her deployment effect", async () => {
  const { canBlockAttacker } = await import("../dist/game.mjs");
  assert.ok(canBlockAttacker({id:"mira-golden-howitzer"}, {id:"sanctuary-fowl"}));
  assert.equal(card("mira-golden-howitzer").enter.discardedItemBonus, 1);
});
