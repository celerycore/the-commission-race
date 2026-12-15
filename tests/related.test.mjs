import test from "node:test";
import assert from "node:assert/strict";
import { cardCatalog } from "../dist/card-catalog.mjs";
import { relatedMechanics } from "../dist/glossary.mjs";
import { card } from "../dist/cards.mjs";

test("every catalog card has distinct, expandable rules with definitions", () => {
  for (const {definition:d} of cardCatalog) {
    const links = relatedMechanics(d);
    assert.ok(links.length && links.every(([name, text]) => name && text?.trim()),d.id);
    assert.equal(new Set(links.map(([key]) => key)).size,links.length);
    if (d.requiresAttunement) {
      assert.equal(d.rule.split("\n")[0], "Requires " + d.element + " Attunement");
      assert.equal(links[0][0], "Required Attunement");
    }
  }
});
for (const [id, terms] of Object.entries({
  "bellgrave-raven":["Aerial","On Hit Workshop","Drop","Random"],
  "death-knight":["Interrupt","Defeat"],
  "eclipse-knight":["Light Immunity","Quickstrike","Blind","Can’t be Blinded"],
  "sound-the-depths":["Look at cards"], "blueprint":["Token"], "snap":["Damage"],
  "wind-walk":["Unblockable","Recycle"]
})) test(id + " links effect rules", () => {
  const links = new Map(relatedMechanics(card(id)));
  for (const term of terms) assert.ok(links.has(term),term);
});

test("similar phrases stay distinct from canceling cards and removing Units", () => {
  for (const [id, unrelated] of [["wind-walk","Cancel"],["recall","Return to Hand"],["golden-recovery-potion","Remove"]])
    assert.ok(!new Map(relatedMechanics(card(id))).has(unrelated));
});
