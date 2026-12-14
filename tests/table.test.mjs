import test from "node:test";
import assert from "node:assert/strict";
import { cards, commissionCards, FIELD_LIMIT } from "../dist/cards.mjs";
import { figure, formation, reserve, cardTrim } from "../dist/table.mjs";

test("All regular and Grand Commission Units have a battlefield sprite", () => {
  for (const def of [...cards,...commissionCards]) {
    if (def.type === "Unit") assert.ok(figure(def.id), def.id);
    const label = cardTrim(def,7,String);
    assert.match(label, /jewel-cost"><b>7<\/b>/);
    assert.doesNotMatch(label, /undefined|NaN/, def.name);
  }
});

test("Tile choices preserve six distinct slots, surviving Units and independent duels", () => {
  const game = {};
  const units = Array.from({length: FIELD_LIMIT}, (_,i) => ({uid:i+1}));
  reserve(game,1,9);
  reserve(game,2,9);
  const tiles = formation(game,units,FIELD_LIMIT,false);
  assert.equal(tiles[0],9);
  assert.equal(new Set(tiles).size,6);
  assert.ok(tiles.every(t=>t>=0 && t<18));
  assert.deepEqual(formation(game,units.slice(1),FIELD_LIMIT,false).slice(0,5),tiles.slice(1));
  const home = formation({},units,FIELD_LIMIT,false);
  const rival = formation({},units,FIELD_LIMIT,true);
  assert.notEqual(home[0],9);
  assert.deepEqual(rival,home.map(t=>Math.floor(t/3)*3+2-t%3));
});
