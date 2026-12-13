import assert from "node:assert/strict";
import test from "node:test";
import { card } from "../dist/cards.mjs";
import { chooseDepthCard, deckCounts, depthChoices, isFrozen, newGame, passEmptyInterrupts,
  play, unitKey, validCommissionDeck, validDeck } from "../dist/game.mjs";
import { beginRun, commitReward, editReward, faceOpponent, finishDuel, opponentDeck, restoreRun,
  rivalPicks, rivalSingles, routes, serializeRun, starter, starterOffers } from "../dist/commission.mjs";

const duo = "riki-edelweiss";
const signature = ["riki", "edelweiss", "elu-guild-assistant"];
const ordered = () => 0.99999;
// Swap the last school into a chosen slot, leaving the rest of the shuffle in order.
function swapLast(fraction = 0) {
  let first = true;
  return () => {
    if (!first) return ordered();
    first = false;
    return fraction;
  };
}
const resume = run => restoreRun(serializeRun(run));

test("Riki & Edelweiss is a full Duel preset and a selectable Commission starter", () => {
  const { cards } = starter(duo);
  assert.ok(validDeck(cards) && validCommissionDeck(cards));
  assert.equal(cards.filter(id => card(id).type === "Unit").length, 13);
  assert.deepEqual(signature.map(id => deckCounts(cards).get(id)), [2, 2, 1]);
  assert.ok(starterOffers(swapLast()).includes(duo));
  const run = resume(beginRun(duo, ordered));
  assert.deepEqual(run.deck, cards);
  assert.equal(new Set(run.route).size, 8);
  assert.ok(!run.route.includes(duo));
  const oldRoute = beginRun("rush", ordered);
  assert.ok(!oldRoute.route.includes(duo));
  assert.deepEqual(resume(oldRoute).route, oldRoute.route);
});

test("Elu can find either Assassin and they combine Freeze with Shatterstorm's rescue", () => {
  const { cards } = starter(duo);
  const g = newGame([cards, cards], { random: ordered });
  g.phase = "deploy";
  g.turn = 7;
  const [p, q] = g.players;
  p.affinities = ["Wind", "Ice"];
  p.deck.unshift(...p.hand.splice(0));
  const uid = id => p.hand.find(entry => entry.id === id).uid;
  function deal(id) {
    p.hand.push(...p.deck.splice(p.deck.findIndex(entry => entry.id === id), 1));
  }
  deal("elu-guild-assistant");
  p.mana = 3;
  assert.ok(play(g, uid("elu-guild-assistant")));
  const choices = depthChoices(g);
  for (const id of ["riki", "edelweiss"]) assert.ok(choices.some(entry => entry.id === id));
  assert.ok(chooseDepthCard(g, choices.find(entry => entry.id === "riki").uid));
  p.mana = 5;
  assert.ok(play(g, uid("riki"), "skip-return"));
  deal("edelweiss");
  p.mana = 5;
  assert.ok(play(g, uid("edelweiss"), "draw-card"));
  for (const id of ["icicle", "wind-blade", "mega-tornado", "shatterstorm"]) deal(id);
  const target = { id: "automaton", uid: ++g.seq, hp: 5, ward: 0, items: [], boost: 0 };
  q.board.push(target);
  p.mana = 4;
  assert.ok(play(g, uid("icicle")));
  passEmptyInterrupts(g);
  assert.equal(target.hp, 3);
  assert.ok(isFrozen(target));
  assert.equal(p.mana, 0);
  const rescue = p.board.find(unit => unit.id === "edelweiss");
  assert.ok(play(g, uid("shatterstorm"), "", [], [unitKey(rescue.uid)], [uid("wind-blade"), uid("mega-tornado")]));
  passEmptyInterrupts(g);
  assert.equal(q.board.length, 0);
  assert.ok(p.hand.some(entry => entry.id === "edelweiss"));
  assert.equal(p.board.find(unit => unit.id === "riki").hp, 3);
});

function win(run, id) {
  assert.ok(faceOpponent(run, id, ordered));
  run.duel.phase = "over";
  run.duel.winner = 0;
  assert.ok(finishDuel(run));
}

test("the paired rival keeps both Assassins and every required single at each fork", () => {
  for (const [fork, size] of [21, 24, 27, 30].entries()) {
    const run = beginRun("rush", swapLast(2 * fork / 9));
    for (let i = 0; i < fork; ++i) {
      win(run, routes(run)[0]);
      assert.ok(commitReward(run));
    }
    const deck = opponentDeck(run, duo);
    assert.ok(validCommissionDeck(deck));
    assert.equal(deck.length, size);
    const counts = deckCounts(deck);
    for (const id of rivalSingles) assert.equal(counts.get(id), 1, id);
    for (const id of signature) assert.ok(counts.has(id), id);
    if (fork > 0) {
      for (const id of ["wind-blade", "mega-tornado", "shatterstorm"]) assert.ok(counts.has(id), id);
    }
    assert.ok(faceOpponent(run, duo, ordered));
    assert.deepEqual(resume(run).encounter, deck);
  }
});

test("beating the pair lets you recruit both and passing them gives them to the Commissioner", () => {
  for (const fight of [true, false]) {
    const run = beginRun("rush", swapLast());
    const alternative = routes(run).find(id => id !== duo);
    assert.ok(routes(run).includes(duo));
    assert.deepEqual(rivalPicks(run, duo), signature);
    win(run, fight ? duo : alternative);
    if (fight) {
      assert.ok(editReward(run, "take", "riki"));
      assert.ok(editReward(run, "take", "edelweiss"));
    }
    assert.ok(commitReward(run));
    const cards = resume(run)[fight ? "deck" : "rival"];
    assert.ok(cards.includes("riki") && cards.includes("edelweiss"));
  }
});
