import test from "node:test";
import assert from "node:assert/strict";
import { card, FIELD_LIMIT, presets } from "../dist/cards.mjs";
import {
  actor, chooseDepthCard, depthChoices, lockAttacks, lockBlocks, lockDeployment, newGame,
  passEmptyInterrupts, play, power, randomDuelDeck, recycle, validDeck,
} from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";

const entry = (id, uid) => ({ id, uid });
const unit = (id, uid, hp) => ({ id, uid, hp, boost: 0, ward: 0, items: [] });

function duel() {
  const game = newGame([presets[0].cards, presets[1].cards], { random: () => 0.5 });
  game.phase = "deploy";
  game.players[0].affinities = ["Water", "Wind", "Fire"];
  game.players[0].mana = 6;
  game.players[0].hand = [];
  game.players[1].hand = [];
  return game;
}

test("all presets and generated decks meet the two-copy limit at 21 cards", () => {
  for (const { cards } of presets) assert.ok(validDeck(cards));
  for (let i = 0; i < 30; i++) assert.ok(validDeck(randomDuelDeck()));
  const list = presets.find(({ id }) => id === "rush").cards;
  assert.equal(list.length, 21);
  assert.equal(validDeck(list.with(0, "duelist")), false);
  assert.equal(validDeck(list.slice(1)), false);
  assert.equal(validDeck(list.with(0, "breakwater").with(1, "breakwater")), false);
});

test("Sound the Depths takes one card and respects the chosen bottom order", () => {
  const game = duel();
  const player = game.players[0];
  player.hand = [entry("sound-the-depths", 100)];
  player.deck = [entry("duelist", 101), entry("runner", 102), entry("strider", 103), entry("snap", 104)];
  assert.ok(play(game, 100));
  passEmptyInterrupts(game);
  assert.equal(actor(game), 0);
  assert.deepEqual(depthChoices(game).map(({ uid }) => uid), [101, 102, 103]);
  assert.equal(chooseDepthCard(game, 104), false);
  assert.ok(chooseDepthCard(game, 102));
  assert.equal(chooseDepthCard(game, 102), false);
  assert.ok(chooseDepthCard(game, 103));
  assert.equal(game.phase, "deploy");
  assert.deepEqual(player.hand.map(({ uid }) => uid), [102]);
  assert.deepEqual(player.deck.map(({ uid }) => uid), [104, 103, 101]);
  assert.equal(player.fatigue, 0);
});

test("Sound the Depths handles zero to two cards from post-attack deployment", () => {
  for (const count of [0, 1, 2]) {
    const game = duel();
    const player = game.players[0];
    game.phase = "post-deploy";
    player.hand = [entry("sound-the-depths", 100)];
    player.deck = [entry("runner", 101), entry("snap", 102)].slice(0, count);
    assert.ok(play(game, 100));
    passEmptyInterrupts(game);
    if (count) assert.ok(rivalStep(game));
    assert.equal(game.phase, "post-deploy");
    assert.equal(player.hand.length, Math.min(count, 1));
    assert.equal(player.deck.length, Math.max(count - 1, 0));
    assert.equal(player.fatigue, 0);
  }
});

test("Last-Light Courier has Rush and gains temporary ATK at five cards or fewer", () => {
  for (const count of [0, 5, 6]) {
    const game = duel();
    const player = game.players[0];
    player.hand = [entry("last-light-courier", 100)];
    player.deck = player.deck.slice(0, count);
    assert.ok(play(game, 100));
    assert.equal(power(player.board[0], game), count <= 5 ? 4 : 2);
    lockDeployment(game);
    passEmptyInterrupts(game);
    assert.ok(lockAttacks(game, [100]));
    assert.ok(lockBlocks(game, []));
    passEmptyInterrupts(game);
    lockDeployment(game);
    passEmptyInterrupts(game);
    assert.equal(power(player.board[0], game), 2);
  }
});

test("Flanking Courier draws only after damaging the Workshop while another attacker was blocked", () => {
  for (const [block, ward, drawn] of [[null, 0, 0], [100, 0, 0], [101, 2, 0], [101, 0, 1]]) {
    const game = duel();
    const player = game.players[0];
    player.hand = [entry("flanking-courier", 100)];
    player.board = [unit("runner", 101, 1)];
    game.players[1].board = [unit("sentry", 102, 3)];
    game.players[1].ward = ward;
    assert.ok(play(game, 100));
    lockDeployment(game);
    passEmptyInterrupts(game);
    assert.ok(lockAttacks(game, [100, 101]));
    assert.ok(lockBlocks(game, block === null ? [] : [{ attack: block, block: 102 }]));
    passEmptyInterrupts(game);
    assert.equal(player.hand.length, drawn);
  }
});

test("Astraeum Apprentice can hit either Workshop or another Unit, even another Apprentice", () => {
  const targets = ["u101", "p0", "u102", "p1"];
  for (const [index, target] of targets.entries()) {
    const game = duel();
    const [owner, rival] = game.players;
    owner.affinities.push("Lightning");
    owner.hand = [entry("spark", 100)];
    owner.board = [unit("spark", 101, 1)];
    rival.board = [unit("tidemote", 102, 2)];
    game.random = () => (index + 0.5) / targets.length;
    game.battleEffects = [];
    assert.ok(play(game, 100));
    assert.deepEqual(game.battleEffects.filter(({ kind }) => kind === "hit").map((hit) => hit.target), [target]);
    const apprentice = owner.board.find(({ uid }) => uid === 100);
    assert.ok(apprentice);
    assert.equal(power(apprentice, game), 2);
    assert.equal(apprentice.hp, 1);
  }
});

test("Astraeum Conductor still targets the rival side when it leaves", () => {
  const game = duel();
  const [owner, rival] = game.players;
  owner.hand = [entry("backwash", 100)];
  rival.board = [unit("conductor", 101, 2)];
  rival.board.push(unit("runner", 102, 1));
  game.random = () => 0.99;
  assert.ok(play(game, 100, "u101"));
  passEmptyInterrupts(game);
  assert.equal(owner.hp, 19);
  assert.equal(rival.hp, 20);
  assert.deepEqual(rival.hand, [entry("conductor", 101)]);
});

test("Sister Celestine checks the Workshop's current HP before giving Ward and healing", () => {
  for (const [hp, healed, ward] of [[8, 12, 3], [9, 13, 0], [19, 20, 0]]) {
    const game = duel();
    const player = game.players[0];
    player.hp = hp;
    player.baseCapacity = 4;
    player.mana = 7;
    player.affinities.push("Light");
    player.hand = [entry("celestine", 100)];
    assert.ok(play(game, 100));
    assert.equal(player.mana, 0);
    assert.equal(power(player.board[0], game), 3);
    assert.equal(player.board[0].hp, 5);
    assert.equal(player.ward, ward);
    assert.equal(player.hp, healed);
  }
});

test("Sister Celestine can save a Workshop during Clash Interrupt", () => {
  const game = duel();
  const [attacker, defender] = game.players;
  game.phase = "attack";
  attacker.board = [unit("marble-golem", 101, 7), unit("marble-golem", 102, 7), unit("runner", 103, 1)];
  defender.hp = 7;
  defender.mana = 7;
  defender.affinities = ["Light"];
  defender.hand = [entry("celestine", 100)];
  assert.ok(lockAttacks(game, [101, 102, 103]));
  assert.ok(lockBlocks(game, []));
  passEmptyInterrupts(game);
  assert.equal(actor(game), 1);
  assert.ok(play(game, 100));
  passEmptyInterrupts(game);
  assert.equal(game.phase, "post-deploy");
  assert.equal(defender.hp, 1);
  assert.equal(defender.ward, 0);
  assert.equal(defender.board[0].id, "celestine");
});

test("Recycling Celestine draws and deploys a healing Initiate if there is room", () => {
  for (const phase of ["deploy", "post-deploy"]) {
    for (const used of [0, FIELD_LIMIT]) {
      const game = duel();
      const player = game.players[0];
      game.phase = phase;
      player.hp = 7;
      player.mana = 3;
      player.hand = [entry("celestine", 100)];
      player.deck = [entry("runner", 101)];
      player.board = Array.from({ length: used }, (_, index) => unit("sentry", 110 + index, 3));
      assert.ok(recycle(game, 100));
      assert.equal(player.mana, 0);
      assert.deepEqual(player.hand, [entry("runner", 101)]);
      assert.deepEqual(player.discard, [entry("celestine", 100)]);
      assert.equal(player.ward, 0);
      assert.equal(player.hp, used ? 7 : 8);
      assert.equal(player.board.length, used || 1);
      if (!used) {
        const initiate = player.board[0];
        const definition = card(initiate.id);
        assert.equal(initiate.id, "theocracy-initiate");
        assert.equal(initiate.hp, 2);
        assert.equal(power(initiate, game), 1);
        assert.equal(definition.element, "Light");
        assert.equal(definition.subtype, "Cleric");
        assert.equal(definition.token, true);
      }
    }
  }
});

test("Lethal Fatigue during Recycle ends the duel before the Initiate deploys", () => {
  const game = duel();
  const player = game.players[0];
  player.hp = 1;
  player.hand = [entry("celestine", 100)];
  player.deck = [];
  assert.ok(recycle(game, 100));
  assert.equal(game.winner, 1);
  assert.equal(player.fatigue, 1);
  assert.equal(player.board.length, 0);
});
