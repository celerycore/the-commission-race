// Read-only sample for QA and Card Balance. Run with node studio/audit.mjs.
import assert from "node:assert/strict";
import { cards, presets } from "../dist/cards.mjs";
import { cardCatalog } from "../dist/card-catalog.mjs";
import { newGame, passEmptyInterrupts, randomDuelDeck, validDeck } from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";

function seeded(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const catalogIds = new Set(cardCatalog.map(entry => entry.definition.id));
assert.equal(catalogIds.size, cardCatalog.length, "Duplicate catalog ID");
for (const { id } of cards) assert.ok(catalogIds.has(id), "Missing collectible " + id);
for (const deck of presets) assert.ok(validDeck(deck.cards), deck.id);
const sampled = new Set(presets.flatMap(deck => deck.cards));
const omitted = cards.filter(c => !sampled.has(c.id)).map(c => c.id);
console.log(JSON.stringify({ catalog: catalogIds.size, collectibles: cards.length,
  presets: presets.length, presetCoverage: sampled.size, omitted }));

const random = seeded(1);
for (let i = 0; i < 1000; i++) {
  assert.ok(validDeck(randomDuelDeck(random)), "Invalid random deck at index " + i);
}
console.log("Validated 1000 random decks");

const results = [];
for (const [a, left] of presets.entries()) {
  for (const [b, right] of presets.entries()) {
    if (b <= a) continue;
    const seed = 1 + presets.length * a + b;
    for (const first of [0, 1]) {
      const label = [left.id, right.id, "seed", seed, "first", first].join(" ");
      const game = newGame([left.cards, right.cards], { first, random: seeded(seed) });
      let steps = 0;
      while (game.phase !== "over" && steps < 1200) {
        const phase = game.phase;
        assert.ok(rivalStep(game), label + " failed to advance at " + phase);
        passEmptyInterrupts(game);
        steps++;
      }
      assert.equal(game.phase, "over", label + " exceeded step limit");
      const row = { decks: [left.id, right.id], seed, first, winner: game.winner, turns: game.turn, steps };
      results.push(row);
      if (process.argv.includes("--details")) console.log(JSON.stringify(row));
    }
  }
}
assert.ok(results.length, "Need at least two presets");
console.log(JSON.stringify({
  duels: results.length,
  firstWins: results.filter(r => r.first === r.winner).length,
  draws: results.filter(r => r.winner === null).length,
  meanTurns: results.reduce((total, r) => total + r.turns, 0) / results.length
}));
