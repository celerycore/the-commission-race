import assert from "node:assert/strict";
import test from "node:test";
import { card } from "../dist/cards.mjs";
import { chooseDepthCard, deckCounts, depthChoices, isFrozen, newGame, passEmptyInterrupts,
  play, unitKey, validCommissionDeck, validDeck } from "../dist/game.mjs";
import { beginRun, commitReward, editReward, faceOpponent, finishDuel, opponentDeck, restoreRun,
  starterIds, rivalSingles, routes, serializeRun, starter, starterOffers } from "../dist/commission.mjs";

const duo = "riki-edelweiss";
const signature = ["riki", "edelweiss", "elu-guild-assistant"];
const ordered = () => 0.99999;
const resume = run => restoreRun(serializeRun(run));

test("Riki & Edelweiss is a full Duel preset but never a Commission starter", () => {
  const { cards } = starter(duo);
  assert.ok(validDeck(cards) && validCommissionDeck(cards));
  assert.equal(cards.filter(id => card(id).type === "Unit").length, 13);
  assert.deepEqual(signature.map(id => deckCounts(cards).get(id)), [2, 2, 1]);
  assert.equal(beginRun(duo), null);
  for (const rng of [ordered, () => 0, () => .5]) {
    assert.ok(!starterOffers(rng).includes(duo));
    for (const id of starterIds) {
      const run = resume(beginRun(id, rng));
      assert.equal(new Set(run.route).size, 8);
      assert.equal(run.route.indexOf(duo), 6);
      assert.ok(!run.route.includes(id));
    }
  }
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

test("Duel 4 offers the pair, allows recruitment and advances to a full boss deck", () => {
  let run = beginRun("rush", ordered);
  for (let i = 0; i < 3; ++i) {
    assert.equal(routes(run).length, 2);
    assert.ok(!faceOpponent(run, duo));
    win(run, routes(run)[0]);
    assert.ok(commitReward(run));
    run = resume(run);
  }
  assert.deepEqual(routes(run), [duo, "stormglass-stampede"]);
  assert.ok(!faceOpponent(run,"final"));
  const deck = opponentDeck(run, duo);
  assert.equal(deck.length, 30);
  const counts = deckCounts(deck);
  for (const id of [...rivalSingles,"tidal-insight"]) assert.equal(counts.get(id), 1, id);
  for (const id of [...signature,"wind-blade","mega-tornado","shatterstorm"]) assert.ok(counts.has(id), id);
  win(run, duo);
  run = resume(run);
  for (const id of ["riki","edelweiss","tidal-insight"]) assert.ok(editReward(run,"take",id));
  assert.ok(commitReward(run));
  assert.deepEqual(routes(run), ["final"]);
  assert.deepEqual(run.history[3].gains, ["icicle-lancer", "rally-horn", "open-contract"]);
  assert.equal(run.rival.length, 33);
  assert.ok(!run.rival.includes("tidal-insight"));
  assert.ok(faceOpponent(resume(run),"final"));
  assert.ok(run.deck.includes("tidal-insight"));
});

test("a legacy route moves an upcoming pair without disturbing the current encounter", () => {
  const run = beginRun("rush", ordered);
  run.route = [...run.route.slice(0,5), duo, "toolbox", "gart"];
  assert.ok(faceOpponent(run, routes(run)[0]));
  const saved = resume(run);
  assert.deepEqual(saved.encounter,run.encounter);
  assert.equal(saved.route.indexOf(duo),6);
});

test("Stormglass is exclusive to the fourth fork and supports saves, recruits and the final", () => {
  const alt = "stormglass-stampede";
  let run = beginRun("rush", ordered);
  assert.equal(beginRun(alt), null);
  run.route.pop(); // Prior version with only one semifinal.
  for (let i = 0; i < 3; i++) {
    assert.ok(!faceOpponent(run,alt));
    win(run, routes(run)[0]);
    assert.ok(commitReward(run));
  }
  run = resume(run);
  assert.deepEqual(routes(run), [duo,alt]);
  const deck = opponentDeck(run,alt);
  assert.ok(validCommissionDeck(deck));
  assert.equal(deck.length,30);
  for (const id of rivalSingles) assert.equal(deckCounts(deck).get(id),1);
  for (const id of ["rally-horn","open-contract"]) assert.equal(deckCounts(deck).get(id),2);
  assert.equal(deck.filter(id => card(id).attack >= 4).length >= 8,true);
  assert.ok(faceOpponent(run,alt));
  run = resume(run);
  assert.deepEqual(run.encounter,deck);
  run.duel.phase = "over";
  run.duel.winner = 0;
  assert.ok(finishDuel(run));
  assert.ok(editReward(run,"take","glacier-colossus"));
  assert.ok(commitReward(run));
  run = resume(run);
  assert.equal(run.history[3].passed,duo);
  assert.equal(run.history[3].gains.length,3);
  assert.equal(run.rival.length,33);
  assert.ok(faceOpponent(run,"final"));
});
