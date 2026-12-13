import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { card } from "../dist/cards.mjs";
import { rollArtwork } from "../dist/game.mjs";

test("Glacial Blade Adept rolls 50/48/1/1 and has both Soaked Special portraits", () => {
  const adept = card("adept");
  const counts = { false: 0, alternate: 0, true: 0, "alternate-special": 0 };
  for (let i = 0; i < 10_000; i++) {
    counts[rollArtwork(adept, () => i / 10_000)]++;
  }
  assert.deepEqual(counts, { false: 5000, alternate: 4800, true: 100, "alternate-special": 100 });

  const { alternateArt, specialArt, alternateSpecialArt } = adept;
  const images = [
    adept.art, alternateArt.path, specialArt.path, alternateSpecialArt.path,
    specialArt.soakedPath, alternateSpecialArt.soakedPath,
  ];
  assert.equal(new Set(images).size, 6);
  assert.ok(images.every(path => path && existsSync(new URL(path, new URL("../dist/", import.meta.url)))));
  assert.equal(adept.soakedArt, undefined);
  assert.equal(alternateArt.soakedPath, undefined);
});
