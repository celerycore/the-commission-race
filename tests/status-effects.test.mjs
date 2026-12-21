import test from "node:test";
import assert from "node:assert/strict";
import { card, ELEMENTS, presets } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import {
  attune, eligibleAttackers, eligibleBlockers, isFrozen, lockAttacks, lockBlocks, lockDeployment,
  newGame, passInterrupt, play, playable, power, resolveThaw, unitKey,
} from "../dist/game.mjs";
import { rivalStep } from "../dist/rival.mjs";

function duel(random = () => 0) {
  const game = newGame([presets[0].cards, presets[1].cards], { random });
  game.phase = "deploy";
  for (const player of game.players) {
    player.hand = [];
    player.affinities = [...ELEMENTS];
    player.mana = 24;
  }
  return game;
}

function put(game, side, id, traits = {}) {
  const unit = { id, uid: ++game.seq, hp: card(id).hp, ward: 0, boost: 0, items: [], ...traits };
  game.players[side].board.push(unit);
  return unit;
}

function cast(game, id, target, mode) {
  const side = game.window?.actor ?? game.active;
  const entry = { id, uid: ++game.seq };
  const key = typeof target === "object" ? unitKey(target.uid) : target;
  game.players[side].hand.push(entry);
  assert.ok(play(game, entry.uid, key, [], [], [], mode));
  if (game.window) assert.ok(passInterrupt(game));
  return entry;
}

function endTurn(game) {
  game.phase = "post-deploy";
  assert.ok(lockDeployment(game));
  assert.ok(passInterrupt(game));
  if (game.phase === "attune") assert.ok(attune(game, "mana"));
}

function clash(game, attackers, blocks = []) {
  game.phase = "attack";
  assert.ok(lockAttacks(game, attackers.map(({ uid }) => uid)));
  assert.ok(passInterrupt(game));
  assert.ok(lockBlocks(game, blocks.map(([attack, block]) => ({ attack: attack.uid, block: block.uid }))));
  assert.ok(passInterrupt(game));
  assert.ok(passInterrupt(game));
}

test("Water Ball locks one mode before responses and distinguishes allies, Workshops and Fire Units", () => {
  const game = duel();
  const target = put(game, 0, "duelist", { hp: 4 });
  const entry = { id: "water-ball", uid: ++game.seq };
  game.players[0].hand.push(entry);
  const [damage, soak] = playable(game)[0].modes;
  assert.deepEqual(damage.targets, ["p1", unitKey(target.uid), "p0"]);
  assert.deepEqual(soak.targets, [unitKey(target.uid)]);
  assert.equal(play(game, entry.uid, "p0", [], [], [], "soak"), false);
  assert.equal(play(game, entry.uid, unitKey(target.uid), [], [], [], "unknown"), false);
  assert.ok(play(game, entry.uid, unitKey(target.uid), [], [], [], "soak"));
  assert.equal(game.window.queue[0].mode, "soak");
  assert.ok(passInterrupt(game));
  assert.equal(target.hp, 4);
  assert.equal(target.soaked, 1);
  cast(game, "water-ball", target, "damage");
  assert.equal(target.hp, 2);
  assert.equal(target.soaked, 1);
  cast(game, "water-ball", "p0", "damage");
  assert.equal(game.players[0].hp, 19);
});

test("Soaked stacks, prevents incompatible applications and loses one stack on real combat", () => {
  const game = duel();
  const unit = put(game, 0, "clayguard");
  cast(game, "water-ball", unit, "soak");
  cast(game, "water-ball", unit, "soak");
  cast(game, "incendiary-flask", unit);
  cast(game, "petrification", unit);
  cast(game, "sleep-evocation", unit);
  assert.equal(unit.soaked, 2);
  assert.equal(unit.petrified, undefined);
  assert.equal(unit.sleepTurns, undefined);
  assert.equal(unit.burnTurns, undefined);
  cast(game, "shock-capsule", unit);
  clash(game, [unit]);
  endTurn(game);
  assert.equal(unit.soaked, 2);
  endTurn(game);
  clash(game, [unit]);
  endTurn(game);
  assert.equal(unit.soaked, 1);
  assert.equal(game.players[1].hp, 18);
});

test("Burn can wake a sleeper, can be extinguished in either Water Ball mode, and cannot refresh", () => {
  const game = duel();
  const unit = put(game, 0, "automaton", { ward: 1 });
  cast(game, "sleep-evocation", unit);
  cast(game, "incendiary-flask", unit);
  assert.equal(unit.sleepTurns, undefined);
  assert.equal(unit.burnTurns, 0);
  endTurn(game);
  assert.equal(unit.hp, 5);
  assert.equal(unit.burnTurns, 1);
  game.players[game.active].mana = 6;
  cast(game, "incendiary-flask", unit);
  assert.equal(unit.burnTurns, 1);
  cast(game, "water-ball", unit, "soak");
  assert.equal(unit.burnTurns, undefined);
  assert.equal(unit.soaked, undefined);
  cast(game, "incendiary-flask", unit);
  cast(game, "water-ball", unit, "damage");
  assert.equal(unit.hp, 5);
  assert.equal(unit.burnTurns, undefined);
});

test("Sleep and Burn recover on their controller’s fifth turn at the latest", () => {
  for (const [id, status] of [["sleep-evocation", "sleepTurns"], ["incendiary-flask", "burnTurns"]]) {
    const game = duel(() => 0);
    const target = put(game, 1, "automaton", { hp: 10 });
    cast(game, id, target);
    for (let count = 1; count <= 5; count++) {
      endTurn(game);
      assert.equal(target[status], count - 1);
      endTurn(game);
      assert.equal(target[status], count < 5 ? count : undefined);
    }
    assert.equal(target.hp, status === "burnTurns" ? 5 : 10);
  }
});

test("Recovery checks the correct D6 threshold each turn, and Sleep reapplication resets it", () => {
  const needed = [6, 5, 4, 3];
  for (const [index, threshold] of needed.entries()) {
    const game = duel();
    const target = put(game, 0, "automaton");
    cast(game, "sleep-evocation", target);
    for (let elapsed = 0; elapsed < index; elapsed++) {
      endTurn(game);
      endTurn(game);
    }
    if (index === 3) {
      cast(game, "sleep-evocation", target);
      assert.equal(target.sleepTurns, 0);
      target.sleepTurns = index;
    }
    game.random = () => (threshold - 0.5) / 6;
    endTurn(game);
    assert.equal(target.sleepTurns, undefined);
  }
});

test("Petrify survives ordinary Water damage, blocks sacrifice, reduces damage and can be Shattered", () => {
  const game = duel();
  const unit = put(game, 0, "automaton", { ward: 1 });
  cast(game, "petrification", unit);
  cast(game, "water-ball", unit, "damage");
  cast(game, "arc", unit);
  assert.equal(unit.hp, 5);
  assert.equal(unit.ward, 1);
  assert.equal(unit.petrified, true);
  const offering = { id: "offering", uid: ++game.seq };
  game.players[0].hand.push(offering);
  assert.equal(playable(game).some(({ entry }) => entry === offering), false);
  cast(game, "water-ball", unit, "soak");
  assert.equal(unit.petrified, undefined);
  assert.equal(unit.soaked, undefined);
  cast(game, "petrification", unit);
  cast(game, "shatter", unit);
  assert.equal(game.players[0].board.includes(unit), false);
  assert.equal(game.players[0].discard.some(({ uid }) => uid === unit.uid), false);
});

test("Freeze can coexist with Sleep and Petrify, blocks Soaked, and thaws on Fire or at its deadline", () => {
  const game = duel();
  const target = put(game, 1, "automaton");
  cast(game, "sleep-evocation", target);
  cast(game, "stasis", target);
  assert.equal(target.sleepTurns, 0);
  cast(game, "water-ball", target, "soak");
  assert.equal(target.soaked, undefined);
  cast(game, "arc", target);
  assert.equal(target.sleepTurns, undefined);
  assert.equal(target.hp, 5);
  cast(game, "petrification", target);
  assert.equal(isFrozen(target), true);
  cast(game, "fireball", target);
  assert.equal(isFrozen(target), false);
  assert.equal(target.hp, 5);
  assert.equal(target.petrified, true);
  game.players[0].mana = 2;
  cast(game, "stasis", target);
  const freezingPlayer = game.active;
  endTurn(game);
  assert.notEqual(game.active, freezingPlayer);
  assert.equal(isFrozen(target), true);
  endTurn(game);
  assert.equal(game.active, freezingPlayer);
  assert.equal(isFrozen(target), false);
  assert.equal(target.petrified, true);
});

test("Blind fixes ATK at zero and suppresses On Hit while preserving legal attacks and blocks", () => {
  const game = duel();
  const unit = put(game, 0, "astra-slime", { boost: 9 });
  const blocker = put(game, 1, "clayguard");
  const hand = game.players[0].hand.length;
  cast(game, "flash-bomb", unit);
  cast(game, "flash-bomb", blocker);
  assert.ok(eligibleAttackers(game).includes(unit));
  assert.ok(eligibleBlockers(game).includes(blocker));
  assert.equal(power(unit, game), 0);
  clash(game, [unit]);
  assert.equal(game.players[1].hp, 20);
  assert.equal(game.players[0].hand.length, hand);
  endTurn(game);
  assert.equal(unit.blinded, undefined);
});

test("Stunned overrides Confuse and the next attempted block clears it and opens the lane", () => {
  const game = duel();
  const unit = put(game, 0, "clayguard");
  const block = put(game, 1, "clayguard");
  cast(game, "disorientation-powder", block);
  cast(game, "shock-capsule", block);
  assert.equal(block.confusedUntil, undefined);
  assert.notEqual(block.stunnedUntil, undefined);
  clash(game, [unit], [[unit, block]]);
  assert.equal(block.stunnedUntil, undefined);
  assert.equal(game.players[1].hp, 18);
  assert.equal(unit.hp, 2);
  assert.equal(block.hp, 2);
});

test("Confuse resolves once per attempt and expires at the end of the controller’s next turn", () => {
  const game = duel();
  const unit = put(game, 0, "clayguard");
  cast(game, "disorientation-powder", unit);
  assert.equal(unit.confusedUntil, 2);
  clash(game, [unit]);
  assert.equal(unit.exhausted, true);
  assert.equal(game.players[1].hp, 20);
  endTurn(game);
  endTurn(game);
  assert.equal(unit.confusedUntil, 2);
  game.random = () => 0.7;
  clash(game, [unit]);
  assert.equal(game.players[1].hp, 18);
  endTurn(game);
  assert.equal(unit.confusedUntil, undefined);
});

test("The rival chooses Soaked to cure its Petrified Unit and catalog IDs remain unique", () => {
  const game = duel();
  const unit = put(game, 0, "automaton");
  cast(game, "petrification", unit);
  game.players[0].hand = [{ id: "water-ball", uid: ++game.seq }];
  assert.ok(rivalStep(game));
  assert.equal(game.window.queue[0].mode, "soak");
  assert.ok(passInterrupt(game));
  assert.equal(unit.petrified, undefined);
  const ids = ["disorientation-powder", "petrification", "incendiary-flask", "shock-capsule", "flash-bomb", "sleep-evocation"];
  for (const [index, id] of ids.entries()) assert.equal(catalogEntry(id).number, index + 95);
  assert.equal(card("disorientation-powder").interrupt, true);
  assert.equal(card("incendiary-flask").interrupt, false);
});

test("Burn thaws Number Five and resolves On Thaw once for its controller", () => {
  const game = duel();
  const slime = put(game, 1, "number-five");
  const rival = put(game, 0, "automaton");
  cast(game, "stasis", slime);
  cast(game, "incendiary-flask", slime);
  assert.equal(isFrozen(slime), false);
  assert.equal(slime.burnTurns, undefined);
  assert.equal(slime.hp, 5);
  assert.equal(game.phase, "thaw");
  assert.ok(resolveThaw(game, unitKey(rival.uid)));
  assert.ok(isFrozen(rival));
  assert.equal(game.players[1].hand.length, 1);
  assert.equal(game.phase, "deploy");
  cast(game, "incendiary-flask", slime);
  assert.equal(slime.burnTurns, 0);
});

test("Absolute Zero and Ribbon each stop Burn from thawing Number Five", () => {
  for (const lock of [true, false]) {
    const game = duel();
    const slime = put(game, 1, "number-five");
    if (lock) cast(game, "absolute-zero", "");
    else {
      cast(game, "stasis", slime);
      slime.items.push({ id: "ribbon", uid: ++game.seq });
    }
    cast(game, "incendiary-flask", slime);
    assert.ok(isFrozen(slime));
    assert.equal(slime.burnTurns, undefined);
    assert.equal(game.players[1].hand.length, 0);
    assert.equal(game.thaws.length, 0);
  }
});

test("Fire and Burn show a thaw before any trigger, and stay silent under Absolute Zero", () => {
  for (const id of ["fireball", "incendiary-flask"]) {
    for (const locked of [false, true]) {
      const game = duel();
      const slime = put(game, 1, "number-five");
      if (locked) cast(game, "absolute-zero", "");
      else cast(game, "stasis", slime);
      game.battleEffects = [];
      cast(game, id, slime);
      const cues = game.battleEffects.filter(e => ["thaw", "on-thaw"].includes(e.kind));
      assert.deepEqual(cues.map(e => e.kind), locked ? [] : ["thaw", "on-thaw"]);
      assert.ok(cues.every(e => e.target === unitKey(slime.uid)));
    }
  }
});

test("Metarikor Units 138–141 preserve numbering and only Gale Dancer has an ability", () => {
  for (const [number, id, element, cost] of [
    [138, "falkirk-gale-dancer", "Wind", 2],
    [139, "astraeum-spark-adept", "Lightning", 2],
    [140, "capital-guild-firebrand", "Fire", 2],
    [141, "astraeum-stormcaller", "Lightning", 3],
  ]) {
    const { name, subtype, identities, art, flavor, ...stats } = card(id);
    assert.equal(catalogEntry(id).number, number);
    if(number===138){assert.deepEqual([stats.attack,stats.hp,stats.enter.kind],[2,1,"gale"]);continue}
    assert.deepEqual(stats, { id, element, cost, attack: cost + 1, hp: 1, type: "Unit", rule: "" });
  }
});
