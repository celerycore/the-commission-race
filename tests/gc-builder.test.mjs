import assert from "node:assert/strict";
import {pool,legalStart,randomStart} from "../dist/builder.mjs";
import {cards,commissionCards,tokens} from "../dist/cards.mjs";
import {beginRun,starterOffers,restoreRun,serializeRun,faceOpponent,routes} from "../dist/commission.mjs";
assert.deepEqual(new Set(pool.map(c=>c.id)),new Set([...cards,...commissionCards].map(c=>c.id)));
let seed = 75;
const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const seen = new Set();
for(let i=0;i<500;i++){
  const deck=randomStart(rng);
  assert.ok(legalStart(deck));
  deck.forEach(id=>seen.add(id));
  assert.ok(!legalStart([...deck.slice(1),tokens[0].id]));
}
assert.equal(seen.size,pool.length);
const run=beginRun(starterOffers(rng)[0],rng);
run.deck=[...commissionCards,...cards].slice(0,21).map(c=>c.id);
run.customStart=true;
assert.ok(legalStart(run.deck));
const saved=restoreRun(serializeRun(run));
assert.deepEqual(saved.deck,run.deck);
assert.ok(faceOpponent(saved,routes(saved)[0],rng));
assert.ok(restoreRun(serializeRun(saved)).customStart);
