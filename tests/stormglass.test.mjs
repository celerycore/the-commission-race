import test from "node:test";
import assert from "node:assert/strict";
import { card, ELEMENTS, presets } from "../dist/cards.mjs";
import { newGame, lockBlocks, passEmptyInterrupts, power, unitKey } from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";

const horn = "rally-horn";
function setup(hand = [horn], ids = ["glacial-wolf"], blockers = []) {
  const g = newGame(presets.slice(0,2).map(p => p.cards), { commission:true, first:1 });
  g.turn = 6;
  g.phase = "deploy";
  const [foe, me] = g.players;
  const entry = id => ({ id, uid: ++g.seq });
  const unit = id => ({ ...entry(id), hp:card(id).hp, ward:0, items:[], boost:0, fresh:false, exhausted:false });
  foe.hand = [];
  foe.board = blockers.map(unit);
  me.board = ids.map(unit);
  me.affinities = [...ELEMENTS];
  me.hand = hand.map(entry);
  me.mana = 2;
  return { g, me, foe };
}

test("avoid allied Fragile targets for equipment, deploy effects and facilities", () => {
  const {g,me} = setup(["ribbon"], ["glacier-colossus","runner"]);
  me.config.modules = ["medical"];
  me.board[0].hp--;
  assert.ok(rivalStep(g));
  assert.equal(g.window.queue[0].target,unitKey(me.board[1].uid));
  const only = setup(["gloamroot-wind-scout"]);
  assert.ok(rivalStep(only.g));
  assert.equal(only.me.board.length,2);
  assert.equal(only.me.ward,1);
  const noTarget = setup(["ribbon"]);
  assert.ok(rivalStep(noTarget.g));
  assert.equal(noTarget.me.hand.length,1);
  assert.equal(noTarget.me.board.length,1);
});

test("save Horn for real combat value, including Ward and Barrier", () => {
  for (const kind of ["new","stun","blocked","protected","already lethal","single","ward","barrier","late"]) {
    const {g,me,foe} = setup([horn],["glacial-wolf"],kind==="blocked"?["glacier-colossus"]:[]);
    foe.hp = kind==="single" ? 20 : kind==="already lethal" ? 4 : 5;
    if(kind==="new") me.board[0].fresh=true;
    if(kind==="stun") me.board[0].stunnedUntil=9;
    if(kind==="protected") foe.protectedThroughTurn=g.turn;
    if(kind==="ward") foe.ward=4;
    if(kind==="barrier") {foe.config.modules=["barrier"];foe.hp=10;}
    if(kind==="late") g.phase="post-deploy";
    assert.ok(rivalStep(g));
    assert.equal(me.hand.length,1,kind);
  }
});

test("Horn takes lethal over a competing Unit, stops after lethal and stacks when needed", () => {
  for(const hp of [5,6]) {
    const {g,me,foe}=setup([horn,horn,"icicle-lancer"]);
    me.mana=4;
    foe.hp=hp;
    for(let i=4;i<hp;i++) {
      assert.ok(rivalStep(g));
      assert.equal(g.window.queue[0].entry.id,horn);
      passEmptyInterrupts(g);
    }
    assert.equal(power(me.board[0],g),hp);
    assert.ok(rivalStep(g));
    assert.equal(me.hand.filter(e=>e.id===horn).length,6-hp);
  }
});

test("Horn breaks a blocker and boosts a Rush deployment without targeting either Fragile Unit", () => {
  const trade=setup([horn],["glacial-wolf"],["automaton"]);
  assert.ok(rivalStep(trade.g));
  assert.equal(trade.g.window.queue[0].entry.id,horn);
  const {g,me}=setup([horn,"thunderclap-behemoth"]);
  me.mana=7;
  assert.ok(rivalStep(g));
  assert.equal(me.board.length,2);
  assert.ok(rivalStep(g));
  passEmptyInterrupts(g);
  assert.deepEqual(me.board.map(u=>power(u,g)),[5,8]);
});

test("Icicle Lancer has innate Pierce and remains Fragile", () => {
  const {g,me,foe} = setup([], ["icicle-lancer"], ["clayguard"]);
  const lancer = me.board[0];
  assert.equal(card(lancer.id).fragile, true);
  assert.equal(card(lancer.id).pierce, true);
  g.phase = "block";
  g.attacks = [lancer.uid];
  const before = foe.hp;
  assert.ok(lockBlocks(g, [{attack:lancer.uid, block:foe.board[0].uid}]));
  passEmptyInterrupts(g);
  assert.equal(foe.board.length, 0);
  assert.equal(before - foe.hp, 3);
});
