import test from "node:test";
import assert from "node:assert/strict";
import { cards, commissionCards, tokens } from "../dist/cards.mjs";

test("Slimes have at least 3 printed HP across all card pools", () => {
  const slimes = [...cards, ...commissionCards, ...tokens].filter(c =>
    c.subtype === "Slime" || c.identities?.includes("Slime"));
  assert.ok(slimes.length);
  for (const slime of slimes) assert.ok(slime.hp >= 3, slime.name);
});
