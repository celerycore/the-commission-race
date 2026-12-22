import test from "node:test";
import assert from "node:assert/strict";
import {card} from "../dist/cards.mjs";
import {elementCosts, manaCost} from "../dist/game.mjs";

test("each distinct missing element adds one to the printed cost", () => {
  const dual={cost:3,elements:["Fire","Lightning","Fire"]};
  for (const [affinities,total] of [[[],5],[["Lightning"],4],[["Fire"],4],[["Lightning","Fire"],3]]) {
    const p={affinities};
    assert.equal(manaCost(p,dual),total);
    assert.equal(elementCosts(p,dual).filter(e=>e.extra).length,total-3);
    assert.equal(dual.cost,3);
  }
});
test("required Fire locks independently of optional Lightning", () => {
  const mixed={cost:3,elements:["Fire","Lightning"],requiredElements:["Fire"]};
  const p={affinities:[]};
  assert.deepEqual(elementCosts(p,mixed).map(e=>[e.locked,e.extra]),[[true,false],[false,true]]);
  p.affinities.push("Fire");
  assert.equal(manaCost(p,mixed),4);
  assert.equal(elementCosts(p,mixed).some(e=>e.locked),false);
  p.broken={Fire:true};
  assert.ok(elementCosts(p,mixed)[0].locked);
});
test("Firebrand pays extra while Fireball needs Fire", () => {
  const p={affinities:[]};
  assert.equal(manaCost(p,card("capital-guild-firebrand")),3);
  assert.ok(elementCosts(p,card("fireball"))[0].locked);
  p.affinities.push("Fire");
  assert.equal(manaCost(p,card("capital-guild-firebrand")),2);
  assert.equal(elementCosts(p,card("fireball"))[0].locked,false);
});
