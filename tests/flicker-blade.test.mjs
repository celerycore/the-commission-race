import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { card } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import { rollArtwork } from "../dist/game.mjs";

test("Flicker Blade retains card #001 and its original mechanics", () => {
  const definition = card("runner");
  assert.equal(catalogEntry("runner").number, 1);
  assert.deepEqual([definition.name, definition.type, definition.element, definition.cost, definition.attack, definition.hp, definition.subtype, definition.rush],
    ["Flicker Blade", "Unit", "Fire", 1, 1, 1, "Scout", true]);
  assert.equal(definition.flavor, "Different blades, different beginnings, but the same instinct to charge ahead.");
  assert.equal(definition.art, definition.artVariants[0].path);
  assert.equal(definition.art, "./art/flicker-blade-regular.webp");
});

test("Flicker Blade's five arts each appear 20% of the time", () => {
  const definition = card("runner");
  const counts = {};
  for (let ticket = 0; ticket < 100; ticket++) {
    const id = rollArtwork(definition, () => (ticket + 0.5) / 100);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  assert.deepEqual(counts, { regular: 20, "alternate-1": 20, "alternate-2": 20, "alternate-3": 20, "alternate-4": 20 });
  assert.equal(new Set(definition.artVariants.map(v => v.path)).size, 5);
  for (const variant of definition.artVariants) {
    const bytes = readFileSync(new URL("../dist/" + variant.path, import.meta.url));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  }
});
