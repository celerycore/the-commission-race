import test from "node:test";
import assert from "node:assert/strict";
import { ELEMENTS, presets } from "../dist/cards.mjs";
import { actor, lockAttacks, lockBlocks, lockDeployment, newGame, passInterrupt, play } from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";
import { beginRun, faceOpponent, restoreRun, routes, serializeRun } from "../dist/commission.mjs";

const elf = "rosewood-elf", guide = "elysra", ritual = "garts-dank-ritual";

function position(hand, mana, phase = "deploy") {
  const g = newGame(presets.slice(0, 2).map(p => p.cards), { commission: true, first: 0, random: () => .6 });
  g.phase = phase;
  g.turn = 5;
  for (const p of g.players) {
    p.hand = [];
    p.affinities = [...ELEMENTS];
    p.capacity = p.baseCapacity = 6;
    p.mana = 6;
  }
  g.players[1].hand = hand.map(id => ({ id, uid: ++g.seq }));
  g.players[1].mana = mana;
  return g;
}

function unit(g, side, id, props = {}) {
  const u = { uid: ++g.seq, id, hp: 1, items: [], ward: 0, boost: 0, exhausted: false, fresh: false, ...props };
  g.players[side].board.push(u);
  return u;
}

function cast(g, id, target) {
  const entry = { id, uid: ++g.seq };
  g.players[actor(g)].hand.push(entry);
  assert.ok(play(g, entry.uid, target));
  return entry;
}

function incoming(hand, mana) {
  const g = position(hand, mana);
  g.players[1].hp = 4;
  cast(g, "fireball", "p1");
  return g;
}

// Each action returns to the UI. The rival must make progress without
// consuming its one response until it actually queues the follow-up.
function respond(g) {
  let steps = 0;
  while (g.phase === "interrupt" && actor(g) === 1) {
    assert.ok(steps++ < 4);
    assert.ok(rivalStep(g));
  }
  if (g.phase === "interrupt") assert.ok(passInterrupt(g));
  return steps;
}

test("zero mana: Exhaust Rosewood, cast Ritual and counter lethal Fireball, saving Elysra", () => {
  const g = incoming([guide, ritual, "void"], 0);
  const rose = unit(g, 1, elf);
  const q = g.players[1];
  assert.equal(respond(g), 3);
  assert.ok(rose.exhausted);
  assert.deepEqual(q.hand.map(e => e.id), [guide]);
  assert.deepEqual(q.discard.map(e => e.id), [ritual, "void"]);
  assert.deepEqual([q.hp, q.mana, q.usableMana, q.capacity], [4, 0, 0, 6]);
});

test("Elysra pays for Ritual when Rosewood is New or exhausted, including after a reload", () => {
  for (const props of [{fresh:true}, {exhausted:true}]) {
    const run = beginRun("rush");
    faceOpponent(run, routes(run)[0]);
    const g = run.duel = incoming([guide, ritual, "luminous"], 0);
    unit(g, 1, elf, props);
    assert.ok(rivalStep(g));
    assert.equal(g.players[1].usableMana, 1);
    assert.equal(g.window.used[1], false);
    assert.ok(!g.players[1].hand.some(e => e.id === guide));
    const saved = restoreRun(serializeRun(run)).duel;
    assert.equal(respond(saved), 2);
    assert.equal(saved.players[1].hp, 3);
    assert.equal(saved.players[1].usableMana, 0);
  }
});

test("uses all three sources for a four-mana Blinding Radiance in a lethal Clash", () => {
  const g = position([ritual, guide, "blinding-radiance"], 0, "attack");
  const q = g.players[1];
  q.hp = 2;
  const rose = unit(g, 1, elf);
  const a = unit(g, 0, "duelist"), b = unit(g, 0, "duelist");
  assert.ok(lockAttacks(g, [a.uid,b.uid]));
  assert.ok(passInterrupt(g));
  assert.ok(passInterrupt(g));
  assert.ok(lockBlocks(g, []));
  passInterrupt(g);
  assert.equal(respond(g), 4);
  assert.ok(rose.exhausted);
  assert.equal(q.hp, 2);
  assert.equal(g.phase, "post-deploy");
  assert.deepEqual([q.mana,q.usableMana,q.hand.length], [0,0,0]);
});

test("does not tap the only blocker and expose the Workshop for an unrelated play", () => {
  const g = position(["slipstream"], 0, "attack");
  const a = unit(g, 0, "duelist");
  const rose = unit(g, 1, elf);
  g.players[1].hp = 1;
  assert.ok(lockAttacks(g, [a.uid]));
  assert.ok(passInterrupt(g));
  assert.ok(passInterrupt(g));
  assert.ok(lockBlocks(g, [{ attack: a.uid, block: rose.uid }]));
  passInterrupt(g);
  respond(g);
  assert.equal(g.players[1].hp, 1);
  assert.equal(rose.exhausted, false);
});

test("answers a Bolt in the Deployment Interrupt with mana from hand and Workshop Ward", () => {
  const g = position([guide, "luminous"], 1);
  g.players[1].hp = 2;
  g.active = 1;
  lockDeployment(g);
  cast(g, "arc", "p1");
  assert.equal(respond(g), 2);
  assert.equal(g.players[1].hp, 2);
  assert.equal(g.players[1].mana, 0);
});

test("counters the pending lethal spell instead of removing an expensive random Unit", () => {
  const g = incoming(["void", guide, ritual], 3);
  unit(g, 0, "automaton", { hp: 5 });
  const q = g.players[1];
  assert.equal(respond(g), 1);
  assert.equal(q.hp, 4);
  assert.equal(g.players[0].board.length, 1);
  assert.deepEqual(q.hand.map(c => c.id), [guide,ritual]);
});

test("prefers enough prevention to survive over spending the regular slot on a Unit", () => {
  const g = incoming([guide, "luminous", "defense-potion"], 3);
  g.players[1].hp = 2;
  respond(g);
  assert.equal(g.players[1].hp, 1);
  assert.deepEqual(g.players[1].hand.map(c => c.id), [guide,"defense-potion"]);
});

test("does not burn cards if off-affinity Ritual cannot fund the response", () => {
  const g = incoming([guide, ritual, "arc"], 0);
  const q = g.players[1];
  q.affinities = [];
  q.hp = 15;
  const rose = unit(g, 1, elf);
  respond(g);
  assert.equal(q.hand.length, 3);
  assert.equal(rose.exhausted, false);
  assert.equal(q.hp, 11);
});

test("chooses repeatable mana before using a one-shot source", () => {
  const g = incoming([guide, ritual, "void"], 1);
  const rose = unit(g, 1, elf);
  assert.equal(respond(g), 2);
  assert.ok(rose.exhausted);
  assert.deepEqual(g.players[1].hand.map(c => c.id), [guide, ritual]);
});

test("casts Elysra as a real Anti-Air blocker rather than deleting her for a one-point hit", () => {
  const g = position([guide,"wind-arrow"], 3);
  const swift = unit(g, 0, "clockwork-swift", {ward: 1});
  lockDeployment(g);
  respond(g);
  assert.deepEqual(g.players[1].hand.map(e => e.id), [guide,"wind-arrow"]);
  assert.ok(lockAttacks(g, [swift.uid]));
  respond(g);
  assert.equal(g.players[1].board[0]?.id, guide);
  assert.ok(rivalStep(g));
  assert.equal(g.blocks[0].attack, swift.uid);
});

test("combines mana to finish the enemy Workshop with an Interrupt before combat", () => {
  const g = position([guide, ritual, "arc"], 0);
  g.players[0].hp = 3;
  lockDeployment(g);
  assert.equal(respond(g), 3);
  assert.equal(g.winner, 1);
});

test("plans a deployment but re-evaluates if the Ritual is countered", () => {
  const g = position([guide, ritual, "automaton"], 2);
  g.active = 1;
  assert.ok(rivalStep(g));
  assert.equal(g.window?.queue[0].entry.id, ritual);
  assert.ok(g.players[1].hand.some(c => c.id === guide));
  cast(g, "void", "i" + g.window.queue[0].entry.uid);
  assert.ok(rivalStep(g));
  assert.equal(g.phase, "deploy");
  assert.ok(rivalStep(g));
  assert.ok(g.players[1].hand.some(c => c.id === guide));
  assert.equal(g.players[1].mana, 1);
});

test("multi-source planning never reads real random rolls or emits hypothetical battle steps", () => {
  const g = incoming([guide, ritual, "void"], 0);
  const steps = [];
  g.onBattleStep = stage => steps.push(stage);
  g.battleEffects = [];
  g.random = () => { throw Error("lookahead used a real roll"); };
  const lead = g.window.queue[0];
  assert.ok(rivalStep(g));
  assert.equal(g.players[1].mana, 1);
  assert.deepEqual(steps, []);
  assert.equal(g.battleEffects.length, 1);
  assert.equal(lead.canceled, false);
  assert.equal(g.window.queue.length, 1);
});

test("keeps the Elf ready to fund an Interrupt instead of attacking for one, unless that wins", () => {
  for (const lethal of [false, true]) {
    const g = position(["void"], 1, "attack");
    g.active = 1;
    g.players[0].hp = lethal ? 1 : 20;
    const rose = unit(g, 1, elf);
    assert.ok(rivalStep(g));
    assert.equal(rose.exhausted, lethal);
    assert.deepEqual(g.attacks, lethal ? [rose.uid] : []);
  }
});

test("does not Delete Elysra to prevent damage already absorbed by the Workshop", () => {
  const g = incoming([guide, "luminous"], 1);
  const q = g.players[1];
  q.protectedThroughTurn = g.turn;
  respond(g);
  assert.deepEqual(q.hand.map(c => c.id), [guide,"luminous"]);
  assert.equal(q.mana,1);
});

test("saves all sources if ordinary mana already pays for the right answer", () => {
  const g = incoming([guide, ritual, "void"], 2);
  const rose = unit(g, 1, elf);
  assert.equal(respond(g),1);
  assert.equal(rose.exhausted,false);
  assert.deepEqual(g.players[1].hand.map(c => c.id), [guide,ritual]);
  assert.equal(g.players[1].hp,4);
});

test("pays the unattuned Ritual cost with both free sources and uses the one regular slot", () => {
  const g = incoming([guide, ritual, "void"], 0);
  const q = g.players[1];
  q.affinities = [];
  const rose = unit(g, 1, elf);
  assert.equal(respond(g),4);
  assert.equal(rose.exhausted,true);
  assert.deepEqual([q.hp, q.mana, q.usableMana, q.capacity], [4,0,0,6]);
});

test("uses mana in either Deployment to play a Unit and never carries it across the lock", () => {
  for (const phase of ["deploy","post-deploy"]) {
    const g = position([ritual, "automaton"], 2, phase);
    g.active = 1;
    const q = g.players[1];
    const rose = unit(g, 1, elf);
    for (let i = 0; i < 3; i++) {
      assert.ok(rivalStep(g));
      if (g.phase === "interrupt") assert.ok(passInterrupt(g));
    }
    assert.ok(rose.exhausted);
    assert.equal(q.board[1]?.id,"automaton");
    assert.equal(q.mana,0);
    assert.equal(q.capacity,6);
    assert.ok(rivalStep(g));
    assert.equal(g.phase,"interrupt");
    assert.equal(q.usableMana,0);
  }
});

test("protects its own lethal Fireball from a Ward counter using Interrupt mana", () => {
  const g = position([guide, ritual,"void"], 6);
  g.active = 1;
  const p = g.players[0], q = g.players[1];
  p.hp = 4;
  cast(g,"fireball","p0");
  cast(g,"luminous","p0");
  // Ordinary mana spent here weakens Fireball. Interrupt mana does not.
  respond(g);
  assert.equal(g.winner,1);
  assert.equal(q.usableMana,0);
});

test("regular rivals can fund a lethal Fireball response with either mana Unit", () => {
  for (const id of [elf,"sanctuary-fowl"]) {
    const g = incoming(["void"], 1);
    g.commission = false;
    const source = unit(g,1,id);
    assert.equal(respond(g),2);
    assert.ok(source.exhausted);
    assert.equal(g.players[1].hp,4);
    assert.equal(g.players[1].usableMana,0);
  }
});
