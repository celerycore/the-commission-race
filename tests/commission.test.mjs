import test from "node:test";
import assert from "node:assert/strict";
import { card, cards, commissionCards, presets, copyLimit } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import { canBlockAttacker, cardElements, deckCounts, eligibleAttackers, manaCost, maxHp, mulligan,
  newGame, passEmptyInterrupts, passInterrupt, play, power, randomDuelDeck, validDeck,
  validCommissionDeck, wardWhenBlocking } from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";
import { beginRun, budget, commitReward, configure, deckLimit, editLimit, editedDeck, editReward, faceOpponent,
  finishDuel, opponentDeck, restoreRun, rivalPicks, rivalSingles, routes, schools, serializeRun,
  starter, starterOffers, starterIds } from "../dist/commission.mjs";

const random = () => 0.99999;
const resume = run => restoreRun(serializeRun(run));
function beat(run, winner = 0) {
  run.duel.winner = winner;
  run.duel.phase = "over";
  assert.ok(finishDuel(run));
}
function reward() {
  const run = beginRun("rush", random);
  assert.ok(faceOpponent(run, "barrier-elves", random));
  beat(run);
  return run;
}
function fill(run, target) {
  for (const id of opponentDeck(run, run.opponent)) {
    if (editedDeck(run).length === target) break;
    editReward(run, "take", id);
  }
  assert.equal(editedDeck(run).length, target);
}

test("only Commission duels accept 21–33 cards and exclusive recruits", () => {
  const base = starter("rush").cards;
  const extra = starter("reclaim").cards.slice(0, 12);
  for (const size of [20, 21, 22, 32, 33, 34]) {
    const ids = [...base, ...extra, "tidemote"].slice(0, size);
    assert.equal(validDeck(ids), size === 21);
    assert.equal(validCommissionDeck(ids), size >= 21 && size <= 33);
  }
  const full = [...base, ...extra];
  const exclusive = [...base.slice(1), "prism-slime"];
  assert.throws(() => newGame([base, full]));
  assert.throws(() => newGame([exclusive, base]));
  assert.throws(() => newGame([base, [...full, "tidemote"]], { commission: true }));
  const duel = newGame([full, exclusive], { commission: true });
  assert.deepEqual(duel.players.map(p => p.hand.length), [5, 5]);
  assert.deepEqual(duel.players.map(p => p.deck.length), [28, 16]);
  for (const extra of [["unknown"], ["shade"], ["runner"], ["elu-guild-assistant","elu-guild-assistant"]]) {
    assert.equal(validCommissionDeck([...base, ...extra]), false);
  }
  assert.ok(validDeck(randomDuelDeck(random)));
  assert.ok(cards.every(c => !c.commissionOnly));
  assert.ok(presets.every(p => validDeck(p.cards)));
});

test("all forks have real reward lists and compatible Commissioner picks", () => {
  assert.equal(new Set(starterOffers(random)).size, 4);
  const all = new Set();
  for (const id of starterIds) {
    const run = beginRun(id, random);
    assert.deepEqual(run.rival, opponentDeck(run, "final"));
    assert.notEqual(run.deck, run.rival);
    assert.equal(new Set([id, ...run.route]).size, 9);
    for (const other of Object.keys(schools)) {
      const deck = opponentDeck(run, other);
      assert.ok(validCommissionDeck(deck));
      const gains = rivalPicks(run, other);
      assert.equal(gains.length, 3);
      assert.ok(gains.every(p => deck.includes(p)));
      for (const id of schools[other].extras) all.add(id);
    }
  }
  assert.deepEqual(all, new Set(["rosewood-elf", ...commissionCards.map(c => c.id)]));
  for (const c of commissionCards.filter(c => c.element === "Elementless")) {
    assert.ok(c.commissionOnly && catalogEntry(c.id));
    assert.deepEqual(cardElements(c), []);
    assert.equal(manaCost({ affinities: [] }, c), c.cost);
  }
});

test("picks are bounded by the original stock, player copies, Unique, and five total", () => {
  const run = reward();
  assert.equal(editReward(run, "cut", "runner"), false);
  for (const id of ["gart", "shade", "missing"]) assert.equal(editReward(run, "take", id), false);
  for (const id of ["absolute-zero", "brass-sentinel", "rosewood-elf"]) {
    assert.ok(editReward(run, "take", id));
    assert.equal(editReward(run, "take", id), false);
  }
  assert.equal(editReward(run, "take", "draw-bow"), false);
  assert.ok(editReward(run, "cut", "runner"));
  assert.ok(editReward(run, "cut", "duelist"));
  assert.ok(editReward(run, "take", "spellblade-barrier-elf"));
  assert.equal(editReward(run, "take", "spellblade-barrier-elf"), false);
  assert.ok(editReward(run, "take", "draw-bow"));
  assert.equal(editReward(run, "take", "luna-slime"), false);
  assert.ok(editReward(run, "return", "spellblade-barrier-elf"));
  assert.ok(editReward(run, "take", "luna-slime"));
  assert.deepEqual(resume(run).edits, run.edits);
  assert.equal(editedDeck(run).length, 24);
  assert.ok(editReward(run, "reset"));
  assert.equal(editReward(run, "return", "luna-slime"), false);
  assert.ok(commitReward(run));
  assert.deepEqual(run.deck, starter("rush").cards);
  assert.equal(commitReward(run), false);
});

test("the editor supports swaps at both limits, removing without recruiting and undo", () => {
  const run = reward();
  assert.ok(editReward(run, "take", "brass-sentinel"));
  assert.ok(editReward(run, "cut", "duelist"));
  assert.equal(editedDeck(run).length, 21);
  assert.equal(editReward(run, "return", "brass-sentinel"), false);
  assert.ok(editReward(run, "restore", "duelist"));
  assert.ok(editReward(run, "return", "brass-sentinel"));
  run.deck.push(...starter("reclaim").cards.slice(0, 3));
  assert.equal(editReward(run, "take", "brass-sentinel"), false);
  assert.ok(editReward(run, "cut", "runner"));
  assert.ok(editReward(run, "take", "brass-sentinel"));
  assert.equal(editReward(run, "restore", "runner"), false);
  assert.equal(editedDeck(run).length, 24);
  assert.ok(editReward(run, "reset"));
  for (const id of run.deck.slice(0,3)) assert.ok(editReward(run, "cut", id));
  assert.equal(editReward(run, "cut", run.deck[3]), false);
  assert.ok(commitReward(run));
  assert.equal(run.history[0].added.length, 0);
  assert.equal(run.deck.length, 21);
});

test("five victories, including final picks, preserve decks but reset duel resources", () => {
  let run = beginRun("rush", random);
  for (const [i, size] of [24,27,30,33,33].entries()) {
    const [id, passed] = routes(run);
    const gains = passed ? rivalPicks(run, passed) : [];
    assert.equal(budget(run), Math.min(4, i * 2));
    if (i === 0) assert.equal(configure(run, {reinforce: 1, modules: []}), false);
    if (i === 1) assert.equal(configure(run, {reinforce: 0, modules: ["mana"]}), false);
    if (i > 0) assert.ok(configure(run, {reinforce: 0, modules: ["repair"]}));
    assert.equal(faceOpponent(run, "rush"), false);
    assert.ok(faceOpponent(run, id, random));
    assert.equal(finishDuel(run), false);
    assert.equal(faceOpponent(run, id), false);
    assert.equal(configure(run, {reinforce: 0, modules: []}), false);
    const [mine, enemy] = run.duel.players;
    assert.deepEqual(mine.affinities, []);
    assert.equal(mine.hp, 20);
    assert.equal(mine.manaBoosts, 0);
    assert.deepEqual(mine.facilitiesUsed, []);
    const current = [21, 24, 27, 30, 33][i];
    assert.equal(deckLimit(i + 1), current);
    assert.equal(mine.deck.length + 5, current);
    assert.equal(enemy.deck.length + 5, current);
    assert.deepEqual(mine.hand.concat(mine.deck).map(c => c.id), run.deck);
    mine.hp = 1;
    mine.manaBoosts = 4;
    mine.affinities.push("Fire");
    mine.facilitiesUsed.push("repair");
    enemy.deck = [];
    enemy.hand = [];
    beat(run);
    assert.equal(run.phase, "reward");
    assert.equal(finishDuel(run), false);
    if (i === 4) {
      assert.equal(id, "final");
      assert.ok(editReward(run, "cut", run.deck[0]));
    }
    assert.equal(editLimit(run), size);
    fill(run, size);
    const available = run.encounter.find(key => !editedDeck(run).includes(key));
    assert.ok(available);
    assert.equal(editReward(run, "take", available), false);
    run = resume(run);
    assert.ok(commitReward(run));
    assert.deepEqual(run.history[i].gains, gains);
    assert.equal(run.rival.length, 21 + 3*Math.min(i+1,4));
    for (const [id, n] of deckCounts(run.rival)) assert.ok(n <= copyLimit(id));
    assert.equal(run.deck.length, size);
    run = resume(run);
  }
  assert.equal(run.phase, "won");
  assert.equal(run.history.at(-1).added.length, 1);
  assert.equal(faceOpponent(run, "final"), false);
});

test("a draw rematches the same opponent, a loss ends play and a saved duel resumes", () => {
  const run = beginRun("rush", random);
  faceOpponent(run, "barrier-elves", random);
  mulligan(run.duel, []);
  run.duel.absoluteZeroSources.add(1);
  const saved = resume(run);
  assert.equal(typeof saved.duel.random, "function");
  assert.ok(saved.duel.absoluteZeroSources.has(1));
  assert.ok(rivalStep(saved.duel));
  beat(saved, null);
  assert.equal(saved.opponent, "barrier-elves");
  assert.equal(saved.duel.phase, "mulligan");
  assert.equal(saved.history.length, 0);
  beat(saved, 1);
  assert.equal(resume(saved).phase, "lost");
  assert.equal(faceOpponent(saved, "all-element"), false);
  assert.equal(editReward(saved, "take", "prism-slime"), false);
  assert.equal(restoreRun("corrupt"), null);
  const invalid = reward();
  invalid.edits.added = ["gart"];
  assert.equal(restoreRun(serializeRun(invalid)), null);
  assert.equal(commitReward(invalid), false);
});

test("saved empty Interrupt windows follow the current opening-pass rules", () => {
  for (const [lane, nextPhase] of [
    ["deployment", "attack"],
    ["pre-block", "block"],
    ["post-deployment", "attune"],
    ["clash", "interrupt"],
  ]) {
    const run = beginRun("rush", random);
    assert.ok(faceOpponent(run, "barrier-elves", random));
    const duel = run.duel;
    duel.active = 0;
    duel.turn = 3;
    duel.phase = "interrupt";
    const runner = { id: "runner", uid: ++duel.seq, hp: 1, items: [], exhausted: true };
    duel.players[0].board.push(runner);
    duel.attacks = [runner.uid];
    duel.window = {
      lane, actor: lane === "clash" ? 1 : 0, initialPass: true,
      used: [false, false], queue: [],
    };
    const saved = resume(run).duel;
    assert.equal(saved.phase, nextPhase, lane);
    assert.deepEqual(saved.window, lane === "clash" ? duel.window : null, lane);
    assert.equal(saved.active, lane === "post-deployment" ? 1 : 0, lane);
  }
});

test("each new Elementless card uses existing combat and response mechanics", () => {
  const base = starter("rush").cards;
  const g = newGame([[...commissionCards.map(c => c.id), ...base], base], { commission: true, random });
  const [mine, other] = g.players;
  g.phase = "deploy";
  mine.hand.push(mine.deck.shift());
  mine.mana = 12;
  other.hand = [];
  const deploy = (id, target) => {
    const entry = mine.hand.find(c => c.id === id);
    assert.ok(play(g, entry.uid, target));
    while (g.phase === "interrupt") passInterrupt(g);
  };
  deploy("clockwork-swift");
  const swift = mine.board[0];
  assert.ok(eligibleAttackers(g).includes(swift));
  assert.equal(canBlockAttacker({id: "runner"}, swift), false);
  deploy("brass-sentinel");
  assert.ok(canBlockAttacker(mine.board[1], swift));
  assert.equal(wardWhenBlocking(mine.board[1]), 1);
  deploy("prism-slime","aIce");
  assert.deepEqual(mine.affinities, ["Ice"]);
  deploy("guild-pennant", "u"+swift.uid);
  assert.equal(maxHp(swift), card(swift.id).hp + 1);
  assert.equal(power(swift,g), card(swift.id).attack + 1);
  mine.mana = 5;
  deploy("bottled-starlight", "p0");
  assert.equal(mine.ward, 2);
  deploy("open-contract");
  assert.equal(mine.hand.length, 2);
});

test("the rival AI can complete real Commission duels with every school", () => {
  let seed = 87;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const id of starterIds) {
    const run = beginRun(id, rng);
    faceOpponent(run, routes(run)[0], rng);
    for (let n = 0; run.duel.phase !== "over"; n++) {
      assert.ok(n < 2000 && rivalStep(run.duel), id);
      passEmptyInterrupts(run.duel);
      if (n % 19 === 0) {
        run.duel = resume(run).duel;
        run.duel.random = rng;
      }
    }
    assert.ok(finishDuel(run));
  }
});

test("optional honors score at victory without changing the five-pick reward", () => {
  const run = beginRun("rush", random);
  assert.equal(new Set(run.goals).size, 5);
  assert.ok(faceOpponent(run, routes(run)[0], random));
  run.duel.turn = 11;
  beat(run);
  assert.ok(run.honor);
  fill(run, 24);
  assert.ok(editReward(run, "cut", "duelist"));
  assert.ok(editReward(run, "cut", "runner"));
  fill(run, 24);
  assert.equal(run.edits.added.length, 5);
  assert.equal(editReward(run, "take", "luna-slime"), false);
  assert.ok(commitReward(run));
  assert.ok(resume(run).history[0].honor);
  assert.ok(faceOpponent(run, routes(run)[0], random));
  beat(run);
  assert.equal(run.honor, false);
  fill(run, 27);
});

test("every Commission opponent carries the full one-copy set and players earn it only once", () => {
  assert.equal(new Set(rivalSingles).size, 18);
  for (const id of starterIds) {
    const { cards } = starter(id);
    const run = beginRun(id, random);
    assert.deepEqual(run.deck, cards);
    for (const opponent of run.route) {
      const deck = opponentDeck(run, opponent);
      assert.equal(deck.length, 21);
      for (const key of rivalSingles) assert.equal(deckCounts(deck).get(key), 1, opponent + " " + key);
    }
    for (let round = 0; round < 5; round++) {
      assert.ok(faceOpponent(run, routes(run)[0], random));
      const stock = run.duel.players[1].hand.concat(run.duel.players[1].deck).map(c => c.id);
      assert.equal(stock.length, 21 + 3 * round);
      for (const key of rivalSingles) assert.equal(deckCounts(stock).get(key), 1, key);
      if (round === 4) {
        for (const [key, count] of deckCounts(run.history.flatMap(e => e.gains))) {
          assert.ok(deckCounts(stock).get(key) >= count, key);
        }
      }
      beat(run);
      assert.deepEqual(opponentDeck(resume(run), run.opponent), stock);
      for (const key of ["draw-bow", "luna-slime", "shock-capsule"]) {
        assert.equal(editReward(run, "take", key), round === 0 && !cards.includes(key));
      }
      assert.ok(commitReward(run));
    }
  }
});

test("the player may stay at 21 through the final while rival decks grow", () => {
  const run = beginRun("rush", random);
  for (const limit of [21, 24, 27, 30, 33]) {
    assert.equal(run.deck.length, 21);
    assert.equal(run.rival.length, limit);
    assert.ok(faceOpponent(run, routes(run)[0], random));
    assert.equal(run.encounter.length, limit);
    beat(run);
    assert.equal(editReward(run, "cut", run.deck[0]), false);
    assert.ok(commitReward(run));
  }
  assert.equal(run.deck.length, 21);
  assert.equal(run.phase, "won");
});

test("a legacy route requires player-chosen cuts before a duel, without granting a win", () => {
  let run = reward();
  fill(run, 24);
  assert.ok(commitReward(run));
  run.deck.push("water-ball", "number-five");
  assert.equal(faceOpponent(run, routes(run)[0]), false);
  run = resume(run);
  assert.equal(run.phase, "trim");
  assert.equal(editLimit(run), 24);
  assert.equal(commitReward(run), false);
  assert.equal(editReward(run, "take", "stasis"), false);
  assert.ok(editReward(run, "cut", "runner"));
  assert.equal(commitReward(run), false);
  run = resume(run);
  assert.ok(editReward(run, "cut", "duelist"));
  assert.ok(commitReward(run));
  assert.equal(run.history.length, 1);
  assert.equal(run.deck.length, 24);
  assert.ok(faceOpponent(run, routes(run)[0]));
});

test("a saved over-limit reward can be reduced but never committed over the next cap", () => {
  const run = reward();
  run.edits.added = ["luna-slime", "icicle", "draw-bow", "stasis", "water-ball"];
  const saved = resume(run);
  assert.equal(commitReward(saved), false);
  assert.ok(editReward(saved, "return", "stasis"));
  assert.equal(commitReward(saved), false);
  assert.ok(editReward(saved, "cut", "runner"));
  assert.equal(editReward(saved, "restore", "runner"), false);
  assert.ok(commitReward(saved));
  assert.equal(saved.deck.length, 24);
});

test("Alchemist Trio is always offered alongside three rotating decks", () => {
  const id = "alchemist-trio";
  for (let i = 0; i < 20; i++) {
    const offers = starterOffers(random);
    assert.equal(new Set(offers).size, 4);
    assert.ok(offers.includes(id));
  }
  const run = beginRun(id, random);
  assert.deepEqual(run.deck, starter(id).cards);
  assert.equal(new Set(run.deck).size, 21);
  for (const element of ["Fire", "Light", "Earth"]) {
    assert.equal(run.deck.filter(key => card(key).element === element).length, 6);
    for (const source of rivalSingles.filter(key => card(key).element === element)) {
      assert.equal(run.deck.filter(key => key === source).length, 1, source);
    }
  }
  assert.equal(run.deck.filter(key => card(key).subtype === "Potion").length, 3);
  assert.deepEqual(restoreRun(serializeRun(run)).deck, run.deck);
});

const strikers = ["capital-guild-firebrand", "falkirk-gale-dancer", "astraeum-spark-adept", "astraeum-stormcaller"];

test("Commission strikers fit their schools without replacing mandatory singles or starter cards", () => {
  const run = beginRun("gart", random);
  for (const [school, ids] of Object.entries({
    rush: strikers.slice(0, 2), riona: strikers.slice(2),
    "aelune-strategems": [strikers[0]], "riki-edelweiss": [strikers[1]],
  })) {
    for (const stage of school === "riki-edelweiss" ? [4] : [1, 2, 3]) {
      run.history = Array.from({length: stage - 1}, () => ({gains: []}));
      const deck = opponentDeck(run, school);
      assert.equal(deck.length, deckLimit(stage));
      assert.ok(validCommissionDeck(deck));
      for (const id of rivalSingles) assert.equal(deckCounts(deck).get(id), 1);
      assert.deepEqual(deck.filter(id => strikers.includes(id)), stage === 1 ? [] : ids);
      assert.ok(!starter(school).cards.some(id => strikers.includes(id)));
    }
  }
});

function strikerDuel(id, phase, enemyId) {
  const game = newGame([starter("rush").cards, starter("riona").cards],
    { commission: true, first: phase === "block" ? 0 : 1, random });
  game.phase = phase;
  const [enemy, rival] = game.players;
  const unit = id => ({id, uid: ++game.seq, hp: card(id).hp, ward: 0, boost: 0, items: []});
  enemy.hand = [];
  rival.hand = [];
  if (enemyId) enemy.board = [unit(enemyId)];
  if (phase === "block") game.attacks = [enemy.board[0].uid];
  if (phase === "deploy") {
    rival.hand = [{id, uid: ++game.seq}];
    rival.mana = card(id).cost;
    rival.affinities = [card(id).element];
  } else rival.board = [unit(id)];
  return game;
}

test("Rivals deploy all four strikers, attack open lanes and avoid false lethal into a surviving blocker", () => {
  for (const id of strikers) {
    const game = strikerDuel(id, "deploy");
    assert.ok(rivalStep(game));
    assert.equal(game.players[1].board[0]?.id, id);
    const open = strikerDuel(id, "attack");
    assert.ok(rivalStep(open));
    assert.deepEqual(open.attacks, [open.players[1].board[0].uid]);
    const blocked = strikerDuel(id, "attack", "automaton");
    blocked.players[0].hp = 1;
    assert.ok(rivalStep(blocked));
    assert.deepEqual(blocked.attacks, []);
  }
});

test("Rivals save fragile strikers against chip damage, trade up or block lethal", () => {
  for (const id of strikers) {
    for (const [enemy, hp, expected] of [["runner", 20, 0], ["runner", 1, 1], ["duelist", 20, 1]]) {
      const game = strikerDuel(id, "block", enemy);
      game.players[1].hp = hp;
      assert.ok(rivalStep(game));
      assert.equal(game.blocks.length, expected);
    }
  }
});
