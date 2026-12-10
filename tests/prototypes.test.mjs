import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import {
  actor, chooseDepthCard, depthChoices, lockAttacks, lockBlocks, lockDeployment, newGame,
  passEmptyInterrupts, play, power, randomDuelDeck, validDeck,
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
