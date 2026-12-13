import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { card } from "../dist/cards.mjs";
import { rollArtwork } from "../dist/game.mjs";

test("Gart has four distinct assets and 75/23/1/1 draw rates", () => {
  const g = card("gart");
  const paths = new Set([g.art, g.alternateArt.path, g.specialArt.path, g.alternateSpecialArt.path]);
  assert.equal(paths.size, 4);
  for (const path of paths) assert.ok(existsSync(new URL("../dist/" + path, import.meta.url)));
  const counts = {};
  for (let i = 0; i < 10000; i++) {
    const variant = rollArtwork(g, () => i / 10000);
    counts[variant] = (counts[variant] ?? 0) + 1;
  }
  assert.deepEqual(counts, {false: 7500, alternate: 2300, true: 100, "alternate-special": 100});
});
