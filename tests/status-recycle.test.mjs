import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { presets } from "../dist/cards.mjs";
import { cardCatalog } from "../dist/card-catalog.mjs";
import { newGame, recycle } from "../dist/game.mjs";

for (const [index, id] of ["disorientation-powder", "petrification", "incendiary-flask",
  "shock-capsule", "flash-bomb", "sleep-evocation"].entries()) {
  test(`#${95 + index} ${id} has art and recycles for one Mana without a target`, () => {
    const {definition} = cardCatalog.find(c => c.number === index + 95);
    assert.equal(definition.id, id);
    assert.equal(definition.recycleCost, 1);
    assert.match(definition.rule, /Recycle 1:/);
    assert.ok(existsSync(new URL("../dist/" + definition.art, import.meta.url)));
    for (const phase of ["deploy","post-deploy"]) {
      const g = newGame([presets[0].cards, presets[1].cards]);
      const p = g.players[0];
      const entry = {id,uid:++g.seq};
      p.hand = [entry];
      const next = p.deck[0];
      g.phase = phase;
      assert.equal(recycle(g,entry.uid),false);
      p.mana = 1;
      assert.ok(recycle(g,entry.uid));
      assert.equal(p.mana,0);
      assert.deepEqual(p.hand,[next]);
      assert.deepEqual(p.discard,[entry]);
    }
  });
}
