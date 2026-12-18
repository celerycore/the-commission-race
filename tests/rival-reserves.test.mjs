import test from "node:test";
import assert from "node:assert/strict";
import { card, ELEMENTS, presets } from "../dist/cards.mjs";
import { actor, lockAttacks, lockBlocks, lockDeployment, newGame, passInterrupt, play, unitKey } from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";

function duel(hand, mana, { active = 1, commission = false, phase = "deploy" } = {}) {
  const g = newGame(presets.slice(0, 2).map(p => p.cards), { first: active, commission, random: () => .5 });
  g.phase = phase;
  g.turn = 6;
  for (const p of g.players) {
    p.mana = p.capacity = 6;
    p.affinities = [...ELEMENTS];
    p.hand = [];
  }
  g.players[1].mana = mana;
  g.players[1].hand = hand.map(id => ({ id, uid: ++g.seq }));
  return g;
}

function unit(g, side, id, props = {}) {
  const u = { id, uid: ++g.seq, hp: card(id).hp, items: [], boost: 0, ward: 0, fresh: false, exhausted: false, ...props };
  g.players[side].board.push(u);
  return u;
}

function runUntil(g, phase) {
  for (let i = 0; i < 30 && g.phase !== phase; i++) {
    if (actor(g) === 1) assert.ok(rivalStep(g));
    else assert.ok(passInterrupt(g), "Unexpected human choice in " + g.phase);
  }
  assert.equal(g.phase, phase);
}

const ids = g => g.players[1].hand.map(e => e.id);

test("reserves Lightning Punch through Deployment and Pre-Block, then hits the assigned blocker", () => {
  for (const commission of [false, true]) {
    const g = duel(["lightning-punch","glider","sentry"], 2, { commission });
    const a = unit(g, 1, "duelist"), b = unit(g, 0, "runner");
    runUntil(g, "block");
    assert.deepEqual(ids(g), ["lightning-punch","glider"]);
    assert.equal(g.players[1].mana, 1);
    assert.ok(lockBlocks(g, [{attack:a.uid,block:b.uid}]));
    assert.ok(rivalStep(g));
    assert.equal(g.window.queue[0].entry.id, "lightning-punch");
    assert.equal(g.window.queue[0].target, unitKey(b.uid));
    assert.ok(passInterrupt(g));
    assert.equal(g.players[0].hp,18);
  }
});

test("waits for actual assignments to use Slipstream for lethal on the open lane", () => {
  const g = duel(["slipstream","sentry"],1);
  const a = unit(g,1,"duelist"), b = unit(g,1,"runner"), guard = unit(g,0,"sentry");
  g.players[0].hp = 2;
  runUntil(g,"block");
  assert.deepEqual(ids(g),["slipstream","sentry"]);
  assert.ok(lockBlocks(g,[{attack:a.uid,block:guard.uid}]));
  assert.ok(rivalStep(g));
  assert.equal(g.window.queue[0].target,unitKey(b.uid));
  assert.ok(passInterrupt(g));
  assert.equal(g.winner,1);
});

test("saves Elysra until attackers are declared and uses her to block Aerial", () => {
  const g = duel(["elysra","earth-wall"],3,{active:0,commission:true});
  const a = unit(g,0,"clockwork-swift");
  g.players[1].hp = 2;
  assert.ok(lockDeployment(g));
  runUntil(g,"attack");
  assert.equal(g.players[1].mana,3);
  assert.ok(lockAttacks(g,[a.uid]));
  runUntil(g,"block");
  assert.equal(g.players[1].board[0].id,"elysra");
  assert.ok(rivalStep(g));
  assert.equal(g.blocks[0].block,g.players[1].board[0].uid);
  runUntil(g,"post-deploy");
  assert.equal(g.players[1].hp,2);
});

test("keeps Earth Wall for Pre-Block and Ward for Clash, spending only against a real hit", () => {
  const g = duel(["earth-wall","luminous"],4,{active:0});
  const a = unit(g,0,"automaton"), b = unit(g,0,"duelist");
  g.players[1].hp = 2;
  assert.ok(lockDeployment(g));
  runUntil(g,"attack");
  assert.equal(g.players[1].mana,4);
  assert.ok(lockAttacks(g,[a.uid,b.uid]));
  runUntil(g,"block");
  assert.deepEqual(ids(g),["luminous"]);
  assert.equal(g.players[1].board[0].id,"earthen-rampart");
  runUntil(g,"post-deploy");
  assert.equal(g.players[1].hp,2);
  assert.deepEqual(ids(g),[]);
});

test("keeps Radiant Barrier with its off-affinity cost across the end of the turn", () => {
  const g = duel(["radiant-barrier","glider"],3,{phase:"post-deploy"});
  const q = g.players[1];
  q.affinities = ["Wind"];
  q.hp = 2;
  const a = unit(g,0,"duelist",{fresh:true,exhausted:true});
  runUntil(g,"attune");
  assert.equal(q.mana,3);
  assert.deepEqual(ids(g),["radiant-barrier","glider"]);
  g.phase = "deploy";
  assert.ok(lockDeployment(g));
  runUntil(g,"attack");
  assert.ok(lockAttacks(g,[a.uid]));
  runUntil(g,"post-deploy");
  assert.equal(q.hp,2);
  assert.deepEqual(ids(g),["glider"]);
});

test("expiring mana pays for Deployment without being counted toward the saved Clash response", () => {
  const g = duel(["lightning-punch","sentry","glider"],2,{commission:true});
  const q = g.players[1];
  q.usableMana = 1;
  unit(g,1,"duelist");
  unit(g,0,"runner");
  runUntil(g,"block");
  assert.equal(q.board[1].id,"sentry");
  assert.deepEqual([q.mana,q.usableMana],[1,0]);
});

test("protects the Ritual and its starting mana for an otherwise unaffordable response", () => {
  const g = duel(["garts-dank-ritual","radiant-barrier","sentry"],1,{commission:true, phase:"post-deploy"});
  g.players[1].hp = 2;
  const a = unit(g,0,"clockwork-swift");
  runUntil(g,"attune");
  assert.equal(g.players[1].mana,1);
  assert.deepEqual(ids(g),["garts-dank-ritual","radiant-barrier","sentry"]);
  g.phase = "attack";
  assert.ok(lockAttacks(g,[a.uid]));
  runUntil(g,"post-deploy");
  assert.equal(g.players[1].hp,2);
  assert.deepEqual(ids(g),["sentry"]);
  assert.equal(g.players[1].usableMana,0);
});

test("does not hoard mana with no combat, an unaffordable response, or no legal target", () => {
  for (const id of ["earth-wall","radiant-barrier","lightning-punch"]) {
    const g=duel([id,"glider"],2);
    if (id === "radiant-barrier") {
      g.players[1].affinities = ["Wind"];
      unit(g,0,"duelist");
    } else if (id === "lightning-punch") unit(g,1,"duelist");
    assert.ok(rivalStep(g));
    assert.equal(g.players[1].board.at(-1).id,"glider");
  }
});

test("takes a guaranteed win immediately and spends a held defensive card against lethal damage", () => {
  const g = duel(["arc","lightning-punch"],3);
  g.players[0].hp = 3;
  unit(g,1,"duelist");
  unit(g,0,"runner");
  assert.ok(rivalStep(g));
  assert.equal(g.window.queue[0].entry.id,"arc");
  assert.ok(passInterrupt(g));
  assert.equal(g.winner,1);

  const h = duel(["luminous"],2,{active:0,commission:true});
  h.players[1].hp = 2;
  unit(h,0,"duelist");
  h.players[0].hand = [{id:"arc",uid:++h.seq}];
  assert.ok(play(h,h.players[0].hand[0].uid,"p1"));
  assert.ok(rivalStep(h));
  assert.equal(h.window.queue.at(-1).entry.id,"luminous");
  assert.ok(passInterrupt(h));
  assert.equal(h.players[1].hp,2);
});

test("a harmless Deployment response cannot bait out the only Aerial blocker", () => {
  const g = duel(["elysra"],3,{active:0,commission:true});
  unit(g,0,"clockwork-swift");
  g.players[1].hp=2;
  const e={id:"luminous",uid:++g.seq};
  g.players[0].hand=[e];
  assert.ok(play(g,e.uid,"p0"));
  assert.ok(rivalStep(g));
  assert.equal(g.phase,"deploy");
  assert.deepEqual(ids(g),["elysra"]);
  assert.equal(g.players[1].mana,3);
});

test("reserves the combined cost of Pre-Block and Clash across turns when both are needed", () => {
  const g = duel(["earth-wall","luminous","glider"],4,{phase:"post-deploy"});
  const a=unit(g,0,"automaton"), b=unit(g,0,"duelist");
  g.players[1].hp=2;
  runUntil(g,"attune");
  assert.equal(g.players[1].mana,4);
  g.phase="deploy";
  assert.ok(lockDeployment(g));
  runUntil(g,"attack");
  assert.ok(lockAttacks(g,[a.uid,b.uid]));
  runUntil(g,"post-deploy");
  assert.equal(g.players[1].hp,2);
  assert.deepEqual(ids(g),["glider"]);
});

test("keeps the Ward for an actual clash and avoids spending it on an unopposed attacker", () => {
  const g = duel(["brace"],1);
  unit(g,1,"duelist");
  runUntil(g,"block");
  assert.ok(lockBlocks(g,[]));
  runUntil(g,"post-deploy");
  assert.deepEqual(ids(g),["brace"]);
  assert.equal(g.players[1].mana,1);
});

test("holding an Interrupt never inspects hidden cards, runs real randomness or emits trial effects", () => {
  const g = duel(["earth-wall"],2,{active:0});
  const a=unit(g,0,"automaton",{confusedUntil:7});
  g.players[0].hand=[{get id(){throw Error("read hidden hand")},uid:++g.seq}];
  g.players[0].deck=[{get id(){throw Error("read hidden deck")},uid:++g.seq}];
  g.random=()=>{throw Error("read real roll")};
  g.onBattleStep=()=>{throw Error("trial replayed")};
  g.battleEffects=[];
  assert.ok(lockDeployment(g));
  assert.ok(rivalStep(g));
  assert.equal(actor(g),0);
  assert.equal(a.exhausted,false);
  assert.deepEqual(g.battleEffects,[]);
  assert.equal(g.players[1].mana,2);
});
