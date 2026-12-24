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
  const { cards, commissionCards, encounterCards, tokens } = await import("../dist/cards.mjs");
  const ids = [...cards, ...commissionCards, ...encounterCards, ...rewards, ...tokens].map(c => c.id).sort();
  assert.deepEqual(cardCatalog.map(c => c.definition.id).sort(), ids);
  assert.equal(new Set(cardCatalog.map(c => c.number)).size, ids.length);
});

test("Mira can block Aerial Units while keeping her deployment effect", async () => {
  const { canBlockAttacker } = await import("../dist/game.mjs");
  assert.ok(canBlockAttacker({id:"mira-golden-howitzer"}, {id:"sanctuary-fowl"}));
  assert.equal(card("mira-golden-howitzer").enter.discardedItemBonus, 1);
});

test("race icons match the nine sprite positions and five standalone symbols",async()=>{
  const {identityBadges}=await import("../dist/identity-icons.mjs");
  const slots={Human:0,Elf:12.5,Demon:25,Slime:37.5,Beastkin:50,Undead:62.5,Homunculus:75,Construct:87.5,Bird:100};
  const symbols={Elemental:"💠",Beast:"🐾",Spirit:"👻",Siren:"🐚",Goblin:"👺"};
  for(const name of unitTypes){
    const html=identityBadges({identities:[name]},true);
    assert.ok(html.includes('aria-label="'+name+'"'));
    assert.ok(name in slots ? html.includes("background-position:"+slots[name]+"% 50%") : symbols[name] && html.includes(symbols[name]));
  }
  assert.match(identityBadges(card("elysra"),true),/background-position:0% 50%.*Human/);
  for(const id of ["gloamroot-wind-scout","gloamroot-pathfinder"])
    assert.match(identityBadges(card(id)),/background-position:12.5% 50%.*Elf.*background-position:87.5% 50%.*Construct/);
});
