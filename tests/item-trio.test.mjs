import test from "node:test";
import assert from "node:assert/strict";
import { copyLimit, presets, ELEMENTS } from "../dist/cards.mjs";
import { newGame, play, chooseDepthCard, depthChoices, passEmptyInterrupts } from "../dist/game.mjs";

const id = "celia-ivory-vanguard";
function duel() {
  const g = newGame(presets.slice(0, 2).map(p => p.cards), { first: 0, random: () => .5 });
  g.turn = 5;
  for (const p of g.players) {
    p.hand = []; p.affinities = [...ELEMENTS]; p.mana = p.capacity = 6;
  }
  return g;
}
const earth = "rene-verdant-witch", fire = "mira-golden-howitzer";
function deploy(g, key) {
  const p = g.players[0];
  p.mana = 6;
  const entry = { id: key, uid: ++g.seq };
  p.hand.push(entry);
  assert.ok(play(g, entry.uid));
  passEmptyInterrupts(g);
}
test("René finds a Potion, Mira benefits from its use, Celia returns it", () => {
  const g = duel(), [p,q] = g.players;
  g.phase = "deploy";
  const item = { id: "defense-potion", uid: ++g.seq };
  p.deck = [{ id: "runner", uid: ++g.seq }, item, { id: "rally-horn", uid: ++g.seq }, { id: "duelist", uid: ++g.seq }];
  deploy(g, earth);
  assert.ok(chooseDepthCard(g,item.uid));
  assert.deepEqual(p.hand, [item]);
  assert.deepEqual(p.deck.map(c=>c.id), ["duelist","runner","rally-horn"]);
  assert.ok(play(g, item.uid, "p0"));
  passEmptyInterrupts(g);
  deploy(g, fire);
  assert.equal(q.hp, 18);
  deploy(g, id);
  assert.deepEqual(p.hand, [item]);
});
test("No Item means no fatigue or bonus damage", () => {
  const g = duel(), [p,q] = g.players;
  g.phase = "deploy";
  p.deck = [];
  q.discard.push({id:"rally-horn",uid:++g.seq});
  deploy(g, earth);
  assert.equal(p.hp,20);
  assert.equal(p.hand.length,0);
  deploy(g, fire);
  assert.equal(q.hp,19);
  for (const key of [earth, fire, id]) assert.equal(copyLimit(key),1);
});
test("René offers only top-three Potions and keeps the other cards in order", () => {
  const g = duel(), p = g.players[0];
  g.phase = "deploy";
  const entries = ["defense-potion","rally-horn","bottled-starlight","defense-potion"].map(id => ({id, uid: ++g.seq}));
  p.deck = entries.slice();
  deploy(g, earth);
  assert.deepEqual(depthChoices(g), [entries[0],entries[2]]);
  for (const uid of [0,entries[1].uid,entries[3].uid]) assert.equal(chooseDepthCard(g,uid),false);
  assert.ok(chooseDepthCard(g,entries[2].uid));
  assert.deepEqual(p.hand,[entries[2]]);
  assert.deepEqual(p.deck,[entries[3],entries[0],entries[1]]);
  assert.equal(g.phase,"deploy");
});
test("René bottoms all misses, even with a Potion fourth or a short deck", () => {
  for (const length of [1,2,4]) {
    const g = duel(), p = g.players[0];
    g.phase = "deploy";
    const entries = ["runner","rally-horn","duelist","defense-potion"].slice(0,length).map(id => ({id,uid:++g.seq}));
    p.deck = entries.slice();
    deploy(g,earth);
    assert.deepEqual(depthChoices(g),[]);
    assert.ok(chooseDepthCard(g,0));
    assert.deepEqual(p.deck,entries.slice(3).concat(entries.slice(0,3)));
    assert.equal(p.hand.length,0);
    assert.equal(p.hp,20);
    assert.equal(g.phase,"deploy");
  }
});
