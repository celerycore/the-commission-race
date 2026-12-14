import test from "node:test";
import assert from "node:assert/strict";
import { card, copyLimit, FIELD_LIMIT } from "../dist/cards.mjs";
import { play, playable, passInterrupt, lockDeployment, recyclable, manaActions, validDeck } from "../dist/game.mjs";
import { beginRun, faceOpponent, restoreRun, serializeRun, routes, opponentDeck } from "../dist/commission.mjs";
import { rivalStep } from "../dist/rival.mjs";

const id = "fortunes-gambit";
function setup(top = ["riki", "edelweiss"]) {
  const run = beginRun("rush");
  faceOpponent(run, routes(run)[0]);
  const g = run.duel;
  g.phase = "deploy";
  g.turn = 6;
  const [p,q] = g.players;
  const entry = id => ({id, uid: ++g.seq});
  p.mana = 4;
  p.hand = [entry(id)];
  p.deck = [...top, "runner", "runner", "familiar", "glider"].map(entry);
  q.hand = [];
  return run;
}
function cast(g) {
  assert.ok(play(g,g.players[0].hand[0].uid));
  assert.equal(g.players[0].faceDown, undefined);
  passInterrupt(g);
}

test("Gambit is Unique and restricted to Commission, sets two aside before drawing and survives reload", () => {
  const run = setup();
  assert.equal(copyLimit(id), 1);
  assert.ok(card(id).commissionOnly && opponentDeck(run,"toolbox").includes(id));
  assert.equal(validDeck([id,...run.deck.slice(1)]), false);
  cast(run.duel);
  const g = restoreRun(serializeRun(run)).duel;
  const p = g.players[0];
  assert.deepEqual(p.hand.map(c=>c.id), ["runner","runner"]);
  assert.deepEqual(p.faceDown.map(c=>c.id), ["riki","edelweiss"]);
  assert.equal(p.board.length, 0);
  assert.deepEqual(playable(g).map(o=>o.cost), [0,0]);
  p.deploymentDiscount = true;
  assert.ok(play(g,p.faceDown[0].uid,"skip-return"));
  assert.ok(p.deploymentDiscount);
  assert.ok(play(g,p.faceDown[0].uid,"draw-card"));
  assert.equal(p.mana,0);
  assert.equal(p.faceDown.length,0);
  assert.equal(p.board.length,2);
});

test("a full field permits Gambit, blocks extra Units and protects face-down cards through the End Step", () => {
  const g = setup(["elysra","ribbon"]).duel;
  const p = g.players[0];
  p.board = Array.from({length:FIELD_LIMIT},()=>({id:"runner", uid:++g.seq, hp:1, items:[], ward:0}));
  cast(g);
  p.mana = 8;
  const [guide,ribbon] = p.faceDown;
  assert.ok(!playable(g).some(o=>o.entry.uid === guide.uid));
  assert.equal(playable(g).find(o=>o.entry.uid === ribbon.uid).targets.length,FIELD_LIMIT);
  assert.equal(recyclable(g).length,0);
  assert.equal(manaActions(g).length,0);
  g.phase = "post-deploy";
  assert.ok(lockDeployment(g));
  assert.equal(p.faceDown.length,2);
  while (g.phase === "interrupt") passInterrupt(g);
  assert.equal(p.faceDown.length,0);
  assert.deepEqual(p.discard.map(c=>c.id),[id]);
});

test("rival uses both free Units at zero Mana and avoids Gambit when it would cause fatigue", () => {
  const g = setup(["automaton","brass-charger"]).duel;
  assert.ok(rivalStep(g));
  assert.equal(g.window.queue[0].entry.id,id);
  passInterrupt(g);
  assert.ok(rivalStep(g) && rivalStep(g));
  assert.equal(g.players[0].board.length,2);
  assert.equal(g.players[0].mana,0);
  const low = setup().duel;
  low.players[0].deck.length = 2;
  assert.ok(rivalStep(low));
  assert.equal(low.players[0].hand[0].id,id);
});

test("free Interrupts obey priority and expire like other Gambit cards", () => {
  const g = setup(["elysra","automaton"]).duel;
  cast(g);
  lockDeployment(g);
  g.players[1].mana = 6;
  g.players[1].hand = [{id:"luminous",uid:++g.seq}];
  assert.ok(play(g,g.seq,"p1"));
  assert.deepEqual(playable(g).map(o=>o.entry.id), ["elysra"]);
  assert.ok(play(g,g.players[0].faceDown[0].uid));
  while (g.phase === "interrupt") passInterrupt(g);
  assert.equal(g.players[0].board[0].id,"elysra");
});
