import test from "node:test";
import assert from "node:assert/strict";
import { card, ELEMENTS, presets } from "../dist/cards.mjs";
import {
  actor, blockableAttackers, combatLanes, eligibleBlockers, lockDeployment, lockAttacks, lockBlocks,
  newGame, passEmptyInterrupts, passInterrupt, play, playable, unitKey, useManaAction,
} from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";
import { beginRun, faceOpponent, restoreRun, routes, serializeRun } from "../dist/commission.mjs";

function duel(commission = false, first = 0) {
  const g = newGame(presets.slice(0, 2).map(p => p.cards), { first, commission, random: () => .5 });
  g.phase = "attack";
  g.turn = 5;
  for (const p of g.players) {
    p.hand = [];
    p.affinities = [...ELEMENTS];
    p.mana = p.capacity = 6;
  }
  return g;
}

function give(g, side, id) {
  const entry = { id, uid: ++g.seq };
  g.players[side].hand.push(entry);
  return entry.uid;
}

function put(g, side, id) {
  const unit = { id, uid: ++g.seq, hp: card(id).hp, items: [], ward: 0, boost: 0, exhausted: false, fresh: false };
  g.players[side].board.push(unit);
  return unit;
}

test("declaring attackers commits them before defender priority in both modes and on either turn", () => {
  for (const commission of [false, true]) for (const side of [0, 1]) {
    const g = duel(commission, side);
    const a = put(g, side, "duelist"), restless = put(g, side, "revenant");
    assert.ok(lockAttacks(g, [a.uid, restless.uid]));
    assert.equal(g.phase, "interrupt");
    assert.equal(g.window.lane, "pre-block");
    assert.equal(actor(g), 1 - side);
    assert.deepEqual([a.exhausted, restless.exhausted], [true, false]);
    assert.deepEqual(g.attacks, [a.uid, restless.uid]);
    assert.equal(lockAttacks(g, []), false);
    assert.equal(lockBlocks(g, []), false);
    passEmptyInterrupts(g);
    assert.equal(g.phase, "block");
    assert.equal(actor(g), 1 - side);
    assert.ok(lockBlocks(g, []));
    assert.equal(g.window.lane, "clash");
    assert.equal(actor(g), side);
    assert.equal(g.players[1 - side].hp, 20);
    passEmptyInterrupts(g);
    assert.equal(g.players[1 - side].hp, 16);
  }
});

test("skipping the attack opens the final Interrupt and ends the turn", () => {
  const g = duel();
  give(g, 1, "earth-wall");
  assert.ok(lockAttacks(g, []));
  assert.equal(g.window.lane, "post-deployment");
  assert.ok(passInterrupt(g));
  assert.equal(g.active,1);
});

test("a new Rampart can block and each player has a fresh Interrupt in Clash", () => {
  const g = duel();
  const a = put(g, 0, "duelist");
  const wall = give(g, 1, "earth-wall");
  const barrier = give(g, 1, "radiant-barrier");
  const boost = give(g, 0, "slipstream");
  assert.ok(lockAttacks(g, [a.uid]));
  assert.deepEqual(playable(g).map(o => o.entry.uid), [wall, barrier]);
  assert.ok(play(g, wall));
  assert.equal(g.players[1].board.length, 0);
  assert.ok(play(g, boost, unitKey(a.uid)));
  const [rampart] = eligibleBlockers(g);
  assert.equal(rampart.id, "earthen-rampart");
  assert.ok(rampart.fresh);
  assert.ok(lockBlocks(g, [{attack: a.uid, block: rampart.uid}]));
  assert.deepEqual(g.window.used, [false, false]);
  assert.ok(passInterrupt(g));
  assert.ok(play(g, barrier, unitKey(a.uid)));
  passEmptyInterrupts(g);
  assert.equal(g.phase, "post-deploy");
  assert.equal(rampart.hp, 4);
  assert.equal(rampart.ward, 1);
});

for (const manual of [false, true]) test(`Pre-Block ${manual ? "pass" : "auto-pass"} protects the blocker from an unprompted Stasis`, () => {
  const g = duel();
  const a = put(g, 0, "duelist"), b = put(g, 1, "sentry");
  const freeze = give(g, 0, "stasis");
  if (manual) give(g, 1, "void");
  assert.ok(lockAttacks(g, [a.uid]));
  assert.equal(actor(g), 1);
  if (manual) assert.ok(passInterrupt(g));
  else passEmptyInterrupts(g);
  assert.equal(g.window, null);
  assert.equal(g.phase, "block");
  assert.equal(play(g, freeze, unitKey(b.uid)), false);
  assert.ok(lockBlocks(g, [{attack: a.uid, block: b.uid}]));
  assert.equal(g.window.lane, "clash");
  assert.ok(play(g, freeze, unitKey(b.uid)));
  if (manual) {
    const counter = g.players[1].hand[0].uid;
    assert.ok(play(g, counter, "i" + freeze));
    assert.equal(g.players[1].hp, 20);
    assert.equal(b.hp, 1);
  } else {
    passEmptyInterrupts(g);
    assert.equal(g.players[1].hp, 18);
  }
  assert.equal(g.phase, "post-deploy");
});

test("Pre-Block lets the attacker counter a defender's Stasis once, then blocks lock before simultaneous damage", () => {
  const g = duel();
  const a = put(g, 0, "duelist"), b = put(g, 1, "duelist");
  const freeze = give(g, 1, "stasis"), counter = give(g, 0, "void");
  give(g, 1, "void");
  assert.ok(lockAttacks(g, [a.uid]));
  assert.ok(play(g, freeze, unitKey(a.uid)));
  assert.equal(actor(g), 0);
  assert.ok(play(g, counter, "i" + freeze));
  assert.equal(g.phase, "block");
  assert.equal(g.players[1].hand[0].id, "void");
  assert.ok(lockBlocks(g, [{attack: a.uid, block: b.uid}]));
  assert.deepEqual([a.hp, b.hp], [1, 1]);
  assert.ok(passInterrupt(g));
  assert.ok(passInterrupt(g));
  assert.equal(g.phase, "post-deploy");
  assert.deepEqual(g.players.map(p => p.board.length), [0, 0]);
});

test("removed and frozen attackers lose their lanes before blocks, without admitting new attackers", () => {
  for (const id of ["backwash", "stasis", "lightning-punch"]) {
    const g = duel();
    const a = put(g, 0, "duelist"), b = put(g, 0, "runner");
    put(g, 0, "runner");
    const block = put(g, 1, "sentry");
    const answer = give(g, 1, id);
    assert.ok(lockAttacks(g, [a.uid, b.uid]));
    if (id === "lightning-punch") assert.deepEqual(playable(g)[0].targets, [unitKey(a.uid), unitKey(b.uid)]);
    assert.ok(play(g, answer, unitKey(a.uid)));
    passEmptyInterrupts(g);
    assert.deepEqual(blockableAttackers(g), [b]);
    assert.deepEqual(g.attacks, [b.uid]);
    assert.equal(lockBlocks(g, [{attack:a.uid, block:block.uid}]), false);
    assert.ok(lockBlocks(g, [{attack:b.uid, block:block.uid}]));
    assert.equal(combatLanes(g)[0].number, 1);
  }
});

test("stopping the only attack skips empty blocks and Clash, lethal damage ends the duel", () => {
  for (const lethal of [true, false]) {
    const g = duel();
    const a = put(g, 0, "duelist");
    g.players[0].hp = 3;
    const bolt = give(g, 1, "arc");
    assert.ok(lockAttacks(g, [a.uid]));
    assert.ok(play(g, bolt, lethal ? "p0" : unitKey(a.uid)));
    passEmptyInterrupts(g);
    assert.equal(g.window, null);
    assert.equal(g.phase, lethal ? "over" : "post-deploy");
    assert.equal(g.players[1].hp, 20);
    if (lethal) assert.equal(g.winner, 1);
    else assert.deepEqual(g.attacks, []);
  }
});

test("a saved Pre-Block Interrupt keeps the mana action and queue, then clears Usable Mana before blocks", () => {
  const run = beginRun("rush");
  faceOpponent(run, routes(run)[0]);
  const g = run.duel = duel(true);
  const a = put(g, 0, "clockwork-swift");
  const otherElf = put(g, 0, "rosewood-elf");
  const elf = put(g, 1, "rosewood-elf");
  const ritual = give(g, 1, "garts-dank-ritual");
  const guide = give(g, 1, "elysra");
  g.players[1].mana = 1;
  assert.ok(lockAttacks(g, [a.uid]));
  passEmptyInterrupts(g);
  assert.ok(useManaAction(g, elf.uid));
  assert.ok(play(g, ritual));
  assert.deepEqual(g.window.used, [false, false]);
  assert.ok(play(g, guide));
  const saved = restoreRun(serializeRun(run)).duel;
  assert.equal(saved.window.lane, "pre-block");
  assert.equal(actor(saved), 0);
  assert.equal(saved.players[1].usableMana, 0);
  assert.equal(saved.players[1].mana, 1);
  assert.ok(useManaAction(saved, otherElf.uid));
  assert.equal(saved.players[0].usableMana, 1);
  assert.ok(passInterrupt(saved));
  assert.deepEqual(saved.players.map(p => [p.usableMana, p.mana, p.capacity]), [[0,6,6],[0,1,6]]);
  assert.deepEqual(eligibleBlockers(saved).map(u => u.uid), [guide]);
  assert.ok(lockBlocks(saved, [{attack:a.uid, block:guide}]));
  assert.equal(saved.window.lane, "clash");
});

test("rivals use Pre-Block to deploy a legal blocker against an otherwise lethal attack", () => {
  for (const commission of [false, true]) {
    const g = duel(commission);
    const a = put(g, 0, commission ? "clockwork-swift" : "automaton");
    g.players[1].hp = 1;
    give(g, 1, "earth-wall");
    if (commission) {
      give(g, 1, "elysra");
      give(g, 1, "garts-dank-ritual");
      g.players[1].mana = 1;
    }
    assert.ok(lockAttacks(g, [a.uid]));
    for (let i = 0; i < 4 && g.phase === "interrupt"; i++) {
      assert.equal(actor(g), 1);
      assert.ok(rivalStep(g));
      passEmptyInterrupts(g);
    }
    assert.equal(g.phase, "block");
    assert.ok(rivalStep(g));
    assert.equal(combatLanes(g)[0].blocker?.id, commission ? "elysra" : "earthen-rampart");
    passEmptyInterrupts(g);
    assert.equal(g.players[1].hp, 1);
  }
});

test("the rival keeps its sole blocker ready instead of exhausting it for insufficient Ward", () => {
  const g = duel(true);
  const a = put(g, 0, "automaton"), elf = put(g, 1, "rosewood-elf");
  g.players[1].mana = 0;
  g.players[1].hp = 1;
  give(g, 1, "defense-potion");
  assert.ok(lockAttacks(g, [a.uid]));
  assert.ok(rivalStep(g));
  assert.equal(elf.exhausted, false);
  passEmptyInterrupts(g);
  assert.ok(rivalStep(g));
  assert.equal(combatLanes(g)[0].blocker, elf);
});

test("Radiant Barrier responds before combat but cannot lead a regular Deployment", () => {
  const g = duel();
  g.phase = "deploy";
  const rival = put(g, 1, "duelist");
  const barrier = give(g, 0, "radiant-barrier");
  assert.equal(play(g, barrier, unitKey(rival.uid)), false);
  const boost = give(g, 1, "slipstream");
  lockDeployment(g);
  assert.ok(play(g, boost, unitKey(rival.uid)));
  assert.ok(play(g, barrier, unitKey(rival.uid)));
  assert.ok(rival.blinded);
  assert.equal(g.phase, "attack");
});

test("Radiant Barrier can resolve before blockers or after damage without replaying combat", () => {
  for (const early of [true, false]) {
    const g = duel();
    const a = put(g, 0, "duelist"), b = put(g, 1, "sentry");
    const barrier = give(g, 1, "radiant-barrier");
    lockAttacks(g, [a.uid]);
    if (early) assert.ok(play(g, barrier, unitKey(a.uid)));
    passInterrupt(g);
    assert.ok(lockBlocks(g, [{ attack: a.uid, block: b.uid }]));
    passInterrupt(g);
    passInterrupt(g);
    if (!early) {
      assert.equal(g.window.lane, "after-damage");
      assert.equal(b.hp, 1);
      assert.ok(play(g, barrier, unitKey(a.uid)));
      passInterrupt(g);
    }
    assert.ok(a.blinded);
    assert.equal(g.phase, "post-deploy");
    assert.equal(b.hp, early ? 3 : 1);
    assert.equal(b.ward, early ? 0 : 1);
    assert.deepEqual(g.blocks, []);
  }
});
