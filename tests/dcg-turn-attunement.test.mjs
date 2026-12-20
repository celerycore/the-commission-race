import test from "node:test";
import assert from "node:assert/strict";
import { ELEMENTS, presets } from "../dist/cards.mjs";
import { newGame, mulligan, attune, manaCost, manaBoostAmount, lockDeployment, passInterrupt, passEmptyInterrupts, lockAttacks, play, playable, actor, lockBlocks } from "../dist/game.mjs";

function duel() {
  const g = newGame([presets[0].cards, presets[1].cards], { random: () => 0.5 });
  mulligan(g, []); mulligan(g, []);
  return g;
}
function finish(g) {
  lockDeployment(g); passInterrupt(g);
  lockAttacks(g, []); lockDeployment(g); passInterrupt(g);
}

test("one mana tax per missing affinity, zero for Elementless", () => {
  const card = { cost: 3, element: "Fire", elements: ["Fire", "Lightning"] };
  assert.equal(manaCost({ affinities: [] }, card), 5);
  assert.equal(manaCost({ affinities: ["Fire"] }, card), 4);
  assert.equal(manaCost({ affinities: ["Fire", "Lightning"] }, card), 3);
  assert.equal(manaCost({ affinities: [] }, { cost: 0, element: "Elementless" }), 0);
});

test("base caps at eight; only purchased bonuses raise capacity", () => {
  const g = duel();
  for (let i=0;i<22;i++) {
    const p = g.players[g.active];
    if (g.phase === "attune") {
      const next = ELEMENTS.find(e => !p.affinities.includes(e));
      assert.ok(attune(g, g.active === 0 && manaBoostAmount(p) ? "mana" : next ?? "skip"));
    }
    assert.equal(p.capacity, Math.min(8, p.baseCapacity) + p.manaBoosts);
    assert.ok(p.manaBoosts <= 4);
    finish(g);
  }
  assert.equal(g.players[0].baseCapacity, 8);
  assert.equal(g.players[0].capacity, 12);
  assert.equal(g.players[1].capacity, 8);
});

test("defender leads Deployment and Pre-Block windows, attacker leads Clash", () => {
  const g=duel(); attune(g,"Fire");
  g.players[0].board.push({id:"runner",uid:900,hp:1,items:[],boost:0,ward:0,fresh:false,exhausted:false});
  lockDeployment(g); assert.equal(actor(g),1); passInterrupt(g);
  assert.equal(g.phase,"attack");
  assert.ok(lockAttacks(g,[900]));
  assert.equal(g.window.lane, "pre-block");
  assert.equal(actor(g),1); passInterrupt(g);
  assert.equal(g.phase,"block");
  assert.equal(actor(g),1);
  assert.ok(lockBlocks(g,[]));
  assert.equal(g.window.lane, "clash");
  assert.equal(actor(g),0); passInterrupt(g);
  assert.equal(actor(g),1); passInterrupt(g);
  assert.equal(g.phase,"post-deploy");
  lockDeployment(g); assert.equal(actor(g),1); passInterrupt(g);
  assert.equal(g.active,1);
});

test("original Tactic plus one Interrupt each, last in first out", () => {
  const g=duel(); attune(g,"Fire");
  g.players[0].mana=10; g.players[1].mana=10;
  g.players[0].hand=[{id:"volley",uid:900},{id:"void",uid:901}];
  g.players[1].hand=[{id:"luminous",uid:902}];
  assert.ok(play(g,900,"p1")); assert.equal(actor(g),1);
  assert.ok(play(g,902,"p1")); assert.equal(actor(g),0);
  assert.equal(g.window.queue.length,2);
  assert.ok(play(g,901,"i902"));
  assert.equal(g.window,null);
  assert.equal(g.phase,"deploy");
  assert.equal(g.players[1].hp,18);
});

for (const manual of [false, true]) test(`after attacker ${manual ? "passes" : "auto-passes"} Clash, defender can lead and attacker can still counter`, () => {
  const g=duel(); attune(g,"Fire");
  g.players[0].mana=10; g.players[1].mana=10;
  g.players[0].hand=[{id:"void",uid:901}];
  if (manual) g.players[0].hand.push({id:"luminous",uid:903});
  g.players[1].hand=[{id:"luminous",uid:902}];
  g.players[0].board.push({id:"runner",uid:900,hp:1,items:[],boost:0,ward:0,fresh:false,exhausted:false});
  lockDeployment(g); passInterrupt(g);
  lockAttacks(g,[900]); passInterrupt(g);
  assert.ok(lockBlocks(g,[]));
  assert.equal(actor(g),0);
  if (manual) assert.ok(passInterrupt(g));
  else passEmptyInterrupts(g);
  assert.equal(actor(g),1); assert.ok(play(g,902,"p1"));
  passEmptyInterrupts(g);
  assert.equal(actor(g),0); assert.ok(play(g,901,"i902"));
  assert.equal(g.window,null); assert.equal(g.phase,"post-deploy");
  assert.equal(g.players[1].hp,19);
});

test("initial defender pass in Tactic Response resolves original immediately", () => {
  const g=duel(); attune(g,"Fire");
  g.players[0].mana=10; g.players[1].mana=10;
  g.players[0].hand=[{id:"volley",uid:900},{id:"void",uid:901}];
  assert.ok(play(g,900,"p1")); assert.equal(actor(g),1);
  assert.ok(passInterrupt(g)); assert.equal(g.window,null);
  assert.equal(g.phase,"deploy"); assert.equal(g.players[1].hp,18);
  assert.ok(g.players[0].hand.some(c=>c.uid===901));
});

for (const phase of ["deploy","post-deploy"]) {
  for (const [id, target] of [
    ["volley", "p1"], ["arc", "p1"], ["rally-horn", ""], ["defense-potion", "p0"], ["lookout", "p0"],
  ]) test(`${phase} pauses for an opponent response to ${id} and resumes after a pass`, () => {
    const g = duel();
    g.phase = phase;
    const [p, q] = g.players;
    for (const player of g.players) player.affinities = [...ELEMENTS];
    p.mana = q.mana = 6;
    p.hand = [{id: "runner", uid: ++g.seq}, {id, uid: ++g.seq}, {id: "luminous", uid: ++g.seq}];
    q.hand = [{id: "void", uid: ++g.seq}];
    assert.ok(play(g, p.hand[0].uid));
    assert.equal(g.window, null);
    const lead = p.hand[0].uid;
    assert.ok(play(g, lead, target));
    assert.equal(g.phase, "interrupt");
    assert.equal(actor(g), 1);
    assert.deepEqual(g.window.queue.map(m => m.entry.uid), [lead]);
    assert.deepEqual(g.window.used, [false, false]);
    assert.deepEqual([q.hp, p.ward, p.board.length, p.board[0].boost], [20, 0, 1, 0]);
    assert.equal(playable(g)[0].targets.includes("i" + lead), id !== "rally-horn");
    assert.ok(passInterrupt(g));
    assert.equal(g.window, null);
    assert.equal(g.phase, phase);
    assert.equal(actor(g), 0);
    assert.equal(p.hand[0].id, "luminous");
    if (id === "volley") assert.equal(q.hp, 18);
    if (id === "arc") assert.equal(q.hp, 17);
    if (id === "rally-horn") assert.equal(p.board[0].boost, 1);
    if (id === "defense-potion") assert.equal(p.ward, 3);
    if (id === "lookout") {
      assert.equal(p.board[1].uid, lead);
      assert.equal(p.ward, 1);
    }
  });

  test(`${phase} opponent auto-pass resolves a pending Interrupt Unit without offering its owner a play`, () => {
    const g = duel();
    g.phase = phase;
    const [p, q] = g.players;
    p.mana = 6;
    p.hand = [{id: "lookout", uid: ++g.seq}, {id: "luminous", uid: ++g.seq}];
    q.hand = [];
    assert.ok(play(g, p.hand[0].uid, "p0"));
    assert.equal(actor(g), 1);
    passEmptyInterrupts(g);
    assert.equal(g.window, null);
    assert.equal(g.phase, phase);
    assert.equal(p.board[0].id, "lookout");
    assert.deepEqual(playable(g).map(o => o.entry.id), ["luminous"]);
  });

  for (const canAnswer of [false, true]) test(`${phase} pending Interrupt Unit ${canAnswer ? "survives a legal counter" : "is canceled without enough mana to answer"}`, () => {
    const g = duel();
    g.phase = phase;
    const [p, q] = g.players;
    for (const player of g.players) player.affinities = [...ELEMENTS];
    p.mana = canAnswer ? 4 : 3;
    q.mana = 4;
    p.hand = [{id: "lookout", uid: ++g.seq}, {id: "void", uid: ++g.seq}];
    q.hand = [{id: "void", uid: ++g.seq}, {id: "luminous", uid: ++g.seq}];
    const [unit, answer] = p.hand;
    const [cancel] = q.hand;
    assert.ok(play(g, unit.uid, "p0"));
    assert.equal(p.board.length, 0);
    assert.ok(play(g, cancel.uid, "i" + unit.uid));
    assert.equal(actor(g), 0);
    assert.deepEqual(g.window.used, [false, true]);
    assert.equal(play(g, answer.uid, "i" + unit.uid), false);
    assert.equal(play(g, answer.uid, "i" + cancel.uid), canAnswer);
    if (!canAnswer) passEmptyInterrupts(g);
    assert.equal(g.window, null);
    assert.equal(g.phase, phase);
    assert.equal(p.mana, canAnswer ? 0 : 1);
    assert.equal(p.ward, canAnswer ? 1 : 0);
    assert.deepEqual(p.board.map(u => u.uid), canAnswer ? [unit.uid] : []);
    assert.equal(p.discard[0].uid, canAnswer ? answer.uid : unit.uid);
    assert.equal(q.hand[0].id, "luminous");
  });

  for (const manual of [false,true]) test(phase+" opening "+(manual?"pass":"auto-pass")+" skips the active player's Interrupt", () => {
    const g=duel(); attune(g,"Fire");
    g.phase=phase;
    const [p,q]=g.players;
    p.mana=q.mana=10;
    p.hand=[{id:"luminous",uid:++g.seq}];
    q.hand=manual ? [{id:"luminous",uid:++g.seq}] : [];
    lockDeployment(g);
    assert.equal(actor(g),1);
    if (manual) assert.ok(passInterrupt(g));
    else passEmptyInterrupts(g);
    assert.equal(g.window,null);
    assert.equal(g.phase,phase==="deploy"?"attack":"attune");
    assert.equal(p.hand[0].id,"luminous");
  });

  test(phase+" permits one active response to the non-active player's Interrupt", () => {
    const g=duel(); attune(g,"Fire");
    g.phase=phase;
    const [p,q]=g.players;
    p.mana=q.mana=10;
    p.hand=[{id:"luminous",uid:++g.seq}];
    q.hand=[{id:"arc",uid:++g.seq}];
    q.affinities=["Lightning"];
    lockDeployment(g);
    assert.ok(play(g,q.hand[0].uid,"p0"));
    assert.equal(actor(g),0);
    assert.ok(play(g,p.hand[0].uid,"p0"));
    assert.equal(g.window,null);
    assert.equal(g.phase,phase==="deploy"?"attack":"attune");
    assert.equal(p.hp,20);
  });
}

test("Lightning Bolt requires Lightning even with spare mana", () => {
  const g=duel();
  attune(g,"Fire");
  g.phase="deploy";
  const p=g.players[0];
  p.hand=[{id:"arc",uid:++g.seq}];
  p.mana=10;
  assert.equal(playable(g).length,0);
  p.affinities.push("Lightning");
  p.mana=1;
  assert.equal(playable(g)[0].cost,1);
  assert.ok(play(g,p.hand[0].uid,"p1"));
});
