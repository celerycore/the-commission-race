import test from "node:test";
import assert from "node:assert/strict";
import { cards, card, namedCharacter } from "../dist/cards.mjs?v=1.1.5";
import { bearerAutoEffect, controlsEdelweiss } from "../dist/game.mjs";

test("Named cards carry explicit character identities independently of card type", () => {
  for (const definition of cards.filter(c => c.named)) {
    assert.equal(namedCharacter(definition.characterId).characterName, definition.characterName);
  }
  const variant = { type: "Tactic", ...namedCharacter("gart") };
  assert.equal(variant.characterId, card("gart").characterId);
  assert.equal(variant.characterName, "Gart");
  assert.equal(card("shiori-brush").characterId, undefined);
});

test("character bonuses follow identity even when titles change", () => {
  const sasha = card("sasha-navarro");
  const ice = card("edelweiss");
  const game = { players: [{ board: [{ id: ice.id, hp: 1 }] }] };
  const ward = () => bearerAutoEffect(card("breakwater"), { id: sasha.id });
  const originals = [sasha.name, ice.name];
  try {
    sasha.name = ice.name = "Test title";
    assert.equal(ward().amount, 1);
    assert.equal(controlsEdelweiss(game, 0), true);
    game.players[0].board[0].id = sasha.id;
    sasha.name = "Edelweiss";
    ice.name = "Sasha";
    assert.equal(controlsEdelweiss(game, 0), false);
    assert.equal(bearerAutoEffect(card("breakwater"), { id: ice.id }), undefined);
  } finally {
    [sasha.name, ice.name] = originals;
  }
});
