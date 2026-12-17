import test from "node:test";
import assert from "node:assert/strict";
import { card, DECK_SIZE, FIELD_LIMIT, presets } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import {
  actor, chooseDepthCard, combatPreview, depthChoices, eligibleAttackers, eligibleBlockers, hasCollectibleCards,
  lockAttacks, lockBlocks, lockDeployment, manaCost, maxHp, newGame, passEmptyInterrupts, passInterrupt,
  play, playable, power, randomDuelDeck, recycle, validDeck,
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

test("the four Earth cards have permanent deckable slots and use the single-affinity tax", () => {
  const ids = ["stone-bullet", "earth-wall", "stone-skin", "spellblade-barrier-elf"];
  assert.ok(hasCollectibleCards(ids));
  for (const [i, id] of ids.entries()) {
    const definition = card(id);
    assert.equal(definition.element, "Earth");
    assert.equal(catalogEntry(id).number, 90 + i);
    assert.equal(manaCost({ affinities: ["Earth"] }, definition), definition.cost);
    assert.equal(manaCost({ affinities: ["Water"] }, definition), definition.cost + 1);
  }
  assert.equal(card(ids[3]).named, undefined);
  assert.equal(hasCollectibleCards(["earthen-rampart"]), false);
});

function declareAndPass(game, attackers) {
  assert.ok(lockAttacks(game, attackers));
  assert.equal(game.window.lane, "pre-block");
  assert.ok(passInterrupt(game));
  assert.equal(game.phase, "block");
}

test("Stone Bullet is a deployment spell that only hits a rival Unit and respects Ward", () => {
  const game = duel();
  const [mine, rival] = game.players;
  mine.hand = [entry("stone-bullet", 100), entry("stone-bullet", 101)];
  mine.board = [unit("sentry", 102, 3)];
  rival.board = [unit("clayguard", 103, 2)];
  rival.board[0].ward = 1;
  assert.deepEqual(playable(game)[0].targets, ["u103"]);
  assert.equal(play(game, 100, "p1"), false);
  assert.ok(play(game, 100, "u103"));
  passEmptyInterrupts(game);
  assert.equal(rival.board[0].hp, 1);
  assert.equal(rival.board[0].ward, 0);
  assert.ok(lockDeployment(game));
  assert.ok(passInterrupt(game));
  assert.equal(playable(game).some(({ entry }) => entry.id === "stone-bullet"), false);
});

test("Earth Wall can provide a blocker before combat, even though its token can never attack", () => {
  const game = duel();
  const [mine, rival] = game.players;
  mine.board = [unit("duelist", 100, 1)];
  rival.hand = [entry("earth-wall", 101)];
  rival.mana = 2;
  rival.affinities = ["Earth"];
  assert.ok(lockDeployment(game));
  assert.ok(play(game, 101));
  passEmptyInterrupts(game);
  const [rampart] = rival.board;
  assert.equal(rampart.id, "earthen-rampart");
  declareAndPass(game, [100]);
  assert.deepEqual(eligibleBlockers(game), [rampart]);
  assert.ok(lockBlocks(game, [{ attack: 100, block: rampart.uid }]));
  passEmptyInterrupts(game);
  assert.equal(rampart.hp, 2);
  assert.equal(rival.hp, 20);
  game.active = 1;
  game.phase = "attack";
  rampart.fresh = false;
  rampart.items.push(entry("counterweight", 102));
  assert.equal(power(rampart, game), 1);
  assert.equal(eligibleAttackers(game).includes(rampart), false);
  assert.equal(lockAttacks(game, [rampart.uid]), false);
});

test("Earth Wall respects six slots and cannot change an already open combat lane", () => {
  for (const full of [false, true]) {
    const game = duel();
    const [mine, rival] = game.players;
    mine.board = [unit("duelist", 100, 1)];
    rival.board = Array.from({ length: full ? FIELD_LIMIT : 0 }, (_, i) => unit("sentry", 110 + i, 3));
    rival.hand = [entry("earth-wall", 101)];
    rival.mana = 3;
    game.phase = "attack";
    declareAndPass(game, [100]);
    assert.ok(lockBlocks(game, []));
    assert.ok(passInterrupt(game));
    assert.ok(play(game, 101));
    passEmptyInterrupts(game);
    assert.equal(rival.hp, 18);
    assert.equal(rival.board.filter(({ id }) => id === "earthen-rampart").length, full ? 0 : 1);
  }
});

test("Stone Skin adds current and maximum HP, while Immolation Circle still heals first", () => {
  const game = duel();
  const [mine, rival] = game.players;
  mine.affinities.push("Earth");
  mine.mana = 9;
  mine.hand = [entry("stone-skin", 100), entry("immolation-circle", 101), entry("stone-skin", 103)];
  const bearer = unit("adept", 102, 2);
  mine.board = [bearer];
  assert.ok(play(game, 100, "u102"));
  passEmptyInterrupts(game);
  assert.deepEqual([bearer.hp, maxHp(bearer)], [5, 7]);
  assert.ok(play(game, 101, "u102"));
  passEmptyInterrupts(game);
  assert.deepEqual([bearer.hp, maxHp(bearer)], [9, 9]);
  rival.hand = [entry("backwash", 110)];
  rival.mana = 3;
  assert.ok(play(game, 103, "u102"));
  assert.ok(play(game, 110, "u102"));
  passEmptyInterrupts(game);
  assert.equal(mine.board.length, 0);
  assert.ok(mine.hand.some(({ uid }) => uid === 102));
  assert.deepEqual(mine.discard.map(({ uid }) => uid).sort(), [100, 101, 103]);
});

test("the Elf gains Ward once when blocks lock, including in the damage preview", () => {
  const game = duel();
  const [mine, rival] = game.players;
  mine.board = [unit("conductor", 100, 3)];
  const elf = unit("spellblade-barrier-elf", 101, 3);
  elf.ward = 1;
  rival.board = [elf];
  game.phase = "attack";
  declareAndPass(game, [100]);
  const blocks = [{ attack: 100, block: 101 }];
  assert.equal(combatPreview(game, blocks)[0].damageToDefender, 2);
  assert.equal(elf.ward, 1);
  assert.ok(lockBlocks(game, blocks));
  assert.equal(elf.ward, 2);
  assert.equal(combatPreview(game)[0].damageToDefender, 2);
  passEmptyInterrupts(game);
  assert.equal(elf.hp, 1);
  assert.equal(elf.ward, 0);
  assert.equal(mine.board[0].hp, 1);
});

test("Elf artwork rolls independently on deck-to-hand draws and survives a return to hand", () => {
  const elf = "spellblade-barrier-elf";
  const deck = [elf, elf, ...presets[0].cards.slice(2)];
  const shuffles = Array(2 * (DECK_SIZE - 1)).fill(0.999);
  const rolls = [...shuffles, 0.00999, 0.01];
  const game = newGame([deck, presets[1].cards], { random: () => rolls.shift() ?? 0.999 });
  const [mine, rival] = game.players;
  const [first, second] = mine.hand;
  assert.equal(rolls.length, 0);
  assert.equal(first.id, second.id);
  assert.equal(first.specialArt, true);
  assert.equal(second.specialArt, false);
  game.phase = "deploy";
  mine.mana = 12;
  mine.affinities = ["Earth", "Wind"];
  rival.hand = [];
  mine.hand.push(entry("mega-tornado", 110));
  assert.ok(play(game, first.uid));
  assert.equal(mine.board[0].specialArt, true);
  assert.ok(play(game, 110));
  passEmptyInterrupts(game);
  const returned = mine.hand.find(({ uid }) => uid === first.uid);
  assert.equal(returned.specialArt, true);
  assert.equal(card(returned.id).id, elf);
});

test("a deck-to-hand selection and a Recycle draw each roll Elf art only for the card taken", () => {
  const game = duel();
  const [mine] = game.players;
  const first = entry("spellblade-barrier-elf", 110);
  const second = entry("spellblade-barrier-elf", 111);
  mine.deck = [first, second];
  mine.hand = [entry("sound-the-depths", 100), entry("wind-walk", 101)];
  const rolls = [0, 0.99];
  game.random = () => rolls.shift();
  assert.ok(play(game, 100));
  passEmptyInterrupts(game);
  assert.deepEqual(rolls, [0, 0.99]);
  assert.ok(chooseDepthCard(game, first.uid));
  assert.equal(first.specialArt, true);
  assert.equal(second.specialArt, undefined);
  assert.ok(recycle(game, 101));
  assert.equal(second.specialArt, false);
  assert.deepEqual(rolls, []);
});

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
    declareAndPass(game, [100]);
    assert.ok(lockBlocks(game, []));
    passEmptyInterrupts(game);
    lockDeployment(game);
    passEmptyInterrupts(game);
    assert.equal(power(player.board[0], game), 2);
  }
});

test("Void Screen cannot cancel a regular Item but still offers random removal", () => {
  const game = duel();
  const [mine, rival] = game.players;
  mine.board = [unit("sasha-navarro", 100, 5)];
  mine.hand = [entry("breakwater", 101)];
  rival.hand = [entry("void", 102)];
  rival.mana = 3;
  assert.ok(play(game, 101, "u100"));
  assert.deepEqual(playable(game)[0].targets, ["random-enemy-unit"]);
  assert.equal(play(game, 102, "i101"), false);
  assert.equal(rival.mana, 3);
  assert.ok(passInterrupt(game));
  assert.equal(mine.board[0].items[0].id, "breakwater");
});

test("Void Screen can cancel both regular Tactics and Interrupt Items", () => {
  for (const [id, target] of [["volley", "p1"], ["defense-potion", "p0"]]) {
    const game = duel();
    const [mine, rival] = game.players;
    mine.hand = [entry(id, 100)];
    rival.hand = [entry("void", 101)];
    rival.mana = 3;
    assert.ok(play(game, 100, target));
    assert.ok(play(game, 101, "i100"));
    passEmptyInterrupts(game);
    assert.equal(rival.hp, rival.maxHP);
    assert.equal(mine.ward, 0);
    assert.equal(mine.discard[0].id, id);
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
    declareAndPass(game, [100, 101]);
    assert.ok(lockBlocks(game, block === null ? [] : [{ attack: block, block: 102 }]));
    passEmptyInterrupts(game);
    assert.equal(player.hand.length, drawn);
  }
});

test("Flanking Courier checks which blockers actually fought after Clash Interrupts", () => {
  for (const [id, roll, drawn] of [
    ["backwash", 0.5, 0],
    ["shock-capsule", 0.5, 0],
    ["disorientation-powder", 0, 0],
    ["disorientation-powder", 0.5, 1],
  ]) {
    const game = duel();
    const [mine, rival] = game.players;
    game.phase = "attack";
    game.random = () => roll;
    mine.board = [unit("flanking-courier", 100, 1), unit("runner", 101, 1)];
    mine.hand = [entry(id, 103)];
    rival.board = [unit("sentry", 102, 3)];
    declareAndPass(game, [100, 101]);
    assert.ok(lockBlocks(game, [{ attack: 101, block: 102 }]));
    assert.ok(play(game, 103, "u102"));
    passEmptyInterrupts(game);
    assert.equal(Boolean(game.lastClash[1].blocker), Boolean(drawn), id);
    assert.equal(mine.hand.length, drawn, id);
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
  rival.board = [unit("conductor", 101, 3)];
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
    assert.equal(player.board.length, 0);
    assert.equal(player.hp, hp);
    assert.ok(passInterrupt(game));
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
  declareAndPass(game, [101, 102, 103]);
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
      assert.deepEqual(player.hand, [{ ...entry("runner", 101), specialArt: "alternate-2" }]);
      assert.deepEqual(player.discard, [entry("celestine", 100)]);
      assert.equal(player.ward, 0);
      assert.equal(player.hp, used ? 7 : 8);
      assert.equal(player.board.length, used || 1);
      if (!used) {
        const initiate = player.board[0];
        const definition = card(initiate.id);
        assert.equal(initiate.id, "theocracy-initiate");
        assert.equal(initiate.hp, 1);
        assert.deepEqual(definition.identities, ["Human"]);
        assert.equal(power(initiate, game), 2);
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
