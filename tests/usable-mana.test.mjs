import test from "node:test";
import assert from "node:assert/strict";
import { card, cards, copyLimit, ELEMENTS, presets } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import { actor, attune, canBlockAttacker, incomingDamage, lockDeployment, manaActions, newGame,
  passEmptyInterrupts, passInterrupt, play, playable, useFacility, useManaAction, validCommissionDeck, validDeck } from "../dist/game.mjs";
import { beginRun, faceOpponent, opponentDeck, restoreRun, rivalSingles, routes, schools, serializeRun } from "../dist/commission.mjs";
import { rivalStep } from "../dist/rival.mjs";

const elf = "rosewood-elf", guide = "elysra", ritual = "garts-dank-ritual";
function setup(hand, rival = [], phase = "deploy") {
  const g = newGame(presets.slice(0, 2).map(p => p.cards), { commission: true, first: 0 });
  g.phase = phase;
  g.turn = 3;
  for (const [i,p] of g.players.entries()) {
    p.hand = (i ? rival : hand).map(id => ({id, uid: ++g.seq}));
    p.mana = p.capacity = p.baseCapacity = 6;
    p.affinities = [...ELEMENTS];
  }
  return g;
}
const uid = (g,id,side = actor(g)) => g.players[side].hand.find(c => c.id === id).uid;
const cast = (g, id, target) => assert.ok(play(g, uid(g,id), target), id);

test("mana cards retain their identities, format eligibility and gallery slots", () => {
  const run = beginRun("rush");
  for (const [i,id] of [elf,guide,ritual].entries()) {
    assert.equal(catalogEntry(id).number, 122 + i);
    assert.equal(copyLimit(id), 1);
    assert.equal(!!card(id).commissionOnly, id !== elf);
    assert.equal(cards.includes(card(id)), id === elf);
    const deck = [id, ...run.deck.slice(1)];
    assert.equal(validDeck(deck), id === elf);
    assert.ok(validCommissionDeck(deck));
    assert.equal(validCommissionDeck([id,...deck]), false);
    const sources = Object.keys(schools).filter(key => opponentDeck(run,key).includes(id));
    assert.equal(sources.length, 3);
    for (const key of sources) {
      const enemy = opponentDeck(run,key);
      assert.equal(enemy.length,21);
      for (const single of rivalSingles) assert.equal(enemy.filter(c => c === single).length,1);
    }
  }
  assert.deepEqual([elf, guide, ritual].map(id => {
    const c = card(id);
    return [c.element, c.cost, c.attack, c.hp, c.subtype, c.identities, !!c.interrupt, c.characterId];
  }), [
    ["Earth",2,1,1,"Druid",["Elf"],false,undefined],
    ["Wind",3,2,2,"Scout",["Human"],true,"elysra"],
    ["Dark",1,undefined,undefined,undefined,undefined,true,"gart"],
  ]);
});

test("Rosewood must be ready, no longer New and controlled by the player with priority", () => {
  const g = setup([elf]);
  const p = g.players[0];
  cast(g, elf);
  const unit = p.board[0];
  assert.equal(useManaAction(g,unit.uid),false);
  unit.fresh = false;
  g.phase = "attack";
  assert.equal(useManaAction(g,unit.uid),false);
  g.phase = "post-deploy";
  assert.ok(useManaAction(g,unit.uid));
  assert.ok(unit.exhausted);
  assert.equal(useManaAction(g,unit.uid),false);
  assert.deepEqual([p.mana,p.usableMana,p.capacity,p.manaBoosts],[5,1,6,0]);
  assert.ok(lockDeployment(g));
  assert.deepEqual([p.mana,p.usableMana],[4,0]);
});

test("Elysra deploys as an Interrupt, blocks Aerial, and gets Auto Ward only at the owner's Deployment", () => {
  const g = setup([], [guide]);
  lockDeployment(g);
  cast(g, guide);
  passInterrupt(g);
  const p = g.players[1], u = p.board[0];
  assert.ok(canBlockAttacker(u,{id:"clockwork-swift"}));
  assert.equal(u.ward,0);
  assert.equal(p.usableMana,0);
  assert.equal(useManaAction(g,u.uid),false);
  g.phase = "attune";
  g.active = 1;
  p.affinities = [];
  assert.ok(attune(g,"Wind"));
  assert.equal(u.ward,1);
});

test("Delete Elysra from hand for free, even without mana. The card never enters discard", () => {
  const g = setup([guide]);
  const p = g.players[0];
  p.mana = 0;
  const id = uid(g, guide);
  assert.ok(useManaAction(g,id));
  assert.equal(useManaAction(g,id),false);
  assert.deepEqual([p.hand.length,p.discard.length,p.mana,p.usableMana],[0,0,1,1]);
  lockDeployment(g);
  assert.equal(p.mana,0);
});

test("Ritual is counterable in Deployment. Its mana is spent before turn mana, never increasing capacity", () => {
  const g = setup([ritual,"runner"], [], "post-deploy");
  const p = g.players[0];
  p.config.modules = ["mana"];
  assert.ok(useFacility(g,"mana"));
  cast(g,ritual);
  assert.equal(p.usableMana,0);
  passInterrupt(g);
  assert.deepEqual([p.mana,p.usableMana,p.temporaryMana,p.capacity,p.baseCapacity,p.manaBoosts],[9,3,0,6,6,0]);
  cast(g,"runner");
  assert.deepEqual([p.mana,p.usableMana],[8,2]);
  lockDeployment(g);
  assert.deepEqual([p.mana,p.usableMana],[6,0]);
  const canceled = setup([ritual],["void"]);
  cast(canceled,ritual);
  cast(canceled,"void",playable(canceled)[0].targets.find(t => t.startsWith("i")));
  passInterrupt(canceled);
  assert.equal(canceled.players[0].mana,5);
  assert.equal(canceled.players[0].usableMana,0);
});

test("Interrupt mana actions retain priority and the normal slot, with no leftover mana after resolution", () => {
  const g = setup(["fireball"], [elf,guide,ritual,"void"]);
  const [p,q] = g.players;
  const source = q.hand.shift();
  q.board.push({...source, fresh:false, items:[], exhausted:false, ward:0, hp:1, boost:0});
  q.mana = 0;
  cast(g,"fireball","p1");
  passEmptyInterrupts(g);
  assert.equal(actor(g),1);
  assert.ok(useManaAction(g,source.uid));
  cast(g,ritual);
  assert.ok(useManaAction(g,uid(g, guide)));
  assert.deepEqual([q.mana,q.usableMana,q.capacity],[4,4,6]);
  assert.equal(actor(g),1);
  assert.deepEqual(g.window.used,[false,false]);
  assert.equal(g.window.queue.length,1);
  cast(g,"void",playable(g)[0].targets.find(t => t.startsWith("i")));
  assert.equal(g.window.used[1],true);
  passInterrupt(g);
  assert.equal(q.hp,20);
  assert.deepEqual([p.mana,q.mana,q.usableMana],[3,0,0]);
  assert.equal(g.phase,"deploy");
});

test("Deployment mana pauses through responses and survives a saved duel, but expires on lock", () => {
  const run = beginRun("rush");
  faceOpponent(run,routes(run)[0]);
  const g = run.duel = setup([ritual,"open-contract","elysra","fireball"],["flash"]);
  const p = g.players[0];
  cast(g, ritual);
  passInterrupt(g);
  assert.equal(p.usableMana,3);
  assert.ok(useManaAction(g,uid(g,guide)));
  cast(g,"open-contract");
  assert.equal(p.usableMana,0);
  assert.equal(g.window.deploymentMana,1);
  const restored = restoreRun(serializeRun(run)).duel;
  passInterrupt(restored);
  assert.equal(restored.players[0].usableMana,1);
  lockDeployment(restored);
  assert.equal(restored.players[0].mana,5);
  passInterrupt(g);
  cast(g,"fireball","p1");
  assert.equal(incomingDamage(g,1).damage,4);
  passInterrupt(g);
  assert.equal(g.players[1].hp,16);
  assert.deepEqual([p.mana,p.usableMana],[0,0]);
});

test("rival uses an immediate Ritual to fund a legal follow-up Interrupt", () => {
  const g = setup(["fireball"],[ritual,"void"]);
  g.players[1].mana = 1;
  cast(g,"fireball","p1");
  assert.ok(rivalStep(g));
  assert.equal(g.players[1].usableMana,3);
  assert.ok(rivalStep(g));
  assert.equal(g.window.queue.at(-1).entry.id,"void");
  passEmptyInterrupts(g);
  assert.equal(g.players[1].hp,20);
  assert.deepEqual(manaActions(g),[]);
});

test("an empty Interrupt step clears temporary mana without draining either Workshop", () => {
  const g = setup([guide], [ritual]);
  const [p,q] = g.players;
  assert.ok(lockDeployment(g));
  cast(g,ritual);
  assert.equal(q.usableMana,3);
  assert.equal(actor(g),1);
  assert.ok(passInterrupt(g));
  assert.equal(p.hand[0].id,guide);
  assert.equal(g.phase,"attack");
  assert.deepEqual([p.mana,q.mana,p.usableMana,q.usableMana],[6,5,0,0]);
});

test("phase mana is spent before the Mana Capacitor and may exceed 12", () => {
  const g = setup([guide,"runner"]);
  const p = g.players[0];
  p.capacity = 12;
  p.mana = 11;
  p.config.modules = ["mana"];
  assert.ok(useFacility(g,"mana"));
  assert.ok(useManaAction(g,uid(g,guide)));
  assert.deepEqual([p.mana,p.capacity,p.temporaryMana,p.usableMana],[13,12,1,1]);
  cast(g,"runner");
  assert.deepEqual([p.mana,p.capacity,p.temporaryMana,p.usableMana],[12,12,1,0]);
});

test("Sanctuary Fowl and Rosewood Elf are independent Unique mana sources in regular duels", () => {
  const bird = "sanctuary-fowl", c = card(bird);
  assert.deepEqual([catalogEntry(bird).number,c.element,c.cost,c.subtype,c.attack,c.hp,c.aerial], [154,"Wind",1,"Bird",0,1,true]);
  const deck = [bird, elf, ...presets[0].cards.slice(2)];
  for (const id of [bird, elf]) {
    assert.equal(copyLimit(id), 1);
    assert.ok(!validDeck([id, ...deck.slice(0,-1)]));
  }
  const g = newGame([deck, deck], { first: 0 });
  const p = g.players[0];
  g.phase = "deploy";
  p.affinities = ["Earth","Wind"];
  p.capacity = p.mana = 3;
  p.hand = [bird, elf].map(id => ({id,uid: ++g.seq}));
  for (const id of [bird, elf]) cast(g,id);
  assert.equal(manaActions(g).length,0);
  const [fowl,rose] = p.board;
  assert.ok(!canBlockAttacker(rose,fowl));
  assert.ok(canBlockAttacker(fowl,fowl));
  for (const u of p.board) u.fresh = false;
  assert.ok(useManaAction(g,rose.uid));
  assert.ok(!fowl.exhausted);
  assert.ok(useManaAction(g,fowl.uid));
  assert.deepEqual([p.usableMana,p.mana,p.capacity],[2,2,3]);
  lockDeployment(g);
  assert.deepEqual([p.usableMana,p.mana,p.capacity],[0,0,3]);
});
