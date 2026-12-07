import { card, ELEMENTS, FIELD_LIMIT } from "./cards.mjs?v=falkirk-marble-golem";
import {
  actor, attune, controlsEdelweiss, isBound, isFrozen, eligibleAttackers, eligibleBlockers, fireballDamage, isDeploymentPhase, lockAttacks, lockBlocks, lockDeployment,
  manaBoostAmount, manaCost, maxHp, mulligan, passInterrupt, play, playable, power, RANDOM_ENEMY_UNIT, resolveThaw, thawTargets, workshopKey,
} from "./game.mjs?v=falkirk-marble-golem";

function targetUnit(game, key) {
  if (key[0] !== "u") return null;
  return game.players.flatMap((player) => player.board).find((unit) => unit.uid === Number(key.slice(1)));
}

function answerThreat(game, target) {
  const id = target?.uid;
  return id && (game.attacks.includes(id) || game.blocks.some(({ block }) => block === id)) ? 2 : 0;
}

function rateEffect(game, side, option, key) {
  const mine = game.players[side];
  const enemy = game.players[1 - side];
  const { kind, amount } = option.definition.effect ?? option.definition.enter;
  const target = targetUnit(game, key);
  const involved = answerThreat(game, target);
  const sweepValue = enemy.board.reduce((sum, unit) =>
    sum + (unit.hp + unit.ward <= amount ? 3 + power(unit) / 2 : 0.5), 0);
  switch (kind) {
    case "fireball":
    case "damage": {
      if (key === workshopKey(side) || mine.board.includes(target)) return 0;
      const damage = kind === "fireball" ? fireballDamage(mine.mana - option.cost) : amount;
      if (isFrozen(target) && option.definition.element === "Fire") return 0;
      if (!target) return enemy.hp + enemy.ward <= damage ? 30 : kind === "fireball" ? damage * 0.68 : 1.8;
      return damage >= target.hp + target.ward ? 4 + power(target) + involved : 1 + damage / 2 + involved;
    }
    case "heal":
      return target ? Math.min(amount, maxHp(target) - target.hp) * (involved ? 1.1 : 0.7)
        : Math.min(amount, 20 - mine.hp) * (mine.hp <= 8 ? 1.5 : 0.6);
    case "ward": {
      const lead = game.window?.lane === "tactic-response" ? game.window.queue[0] : null;
      const threat = lead && card(lead.entry.id).effect;
      const direct = ["damage", "fireball"].includes(threat?.kind) && lead.target === key;
      const sweep = ["icicleDisaster", "fireWall"].includes(threat?.kind) && target;
      if (direct || sweep) {
        if (isFrozen(target) && card(lead.entry.id).element === "Fire") return 0;
        const ward = (target ?? mine).ward;
        const damage = threat.kind === "fireball" ? fireballDamage(game.players[lead.side].mana) : threat.amount;
        const prevented = Math.min(amount, Math.max(0, damage - ward));
        return prevented ? 2 + prevented : 0;
      }
      if (!target) return game.attacks.length && game.active !== side ? 2.4 : 0;
      const preparing = game.window?.lane === "deployment" && (game.active === side
        ? eligibleAttackers(game).includes(target) : !target.exhausted);
      return involved ? 3 + power(target) / 2 : preparing ? 1.7 : 0;
    }
    case "boost": {
      const canAttackLater = game.window?.lane === "deployment" && game.active === side && eligibleAttackers(game).includes(target);
      return involved ? 4 : canAttackLater ? 2.4 : 0;
    }
    case "attach": {
      const { hpBonus, onBearerLeaveDamage, preventsCombat } = option.definition;
      if (preventsCombat) {
        if (mine.board.includes(target) || isBound(target)) return 0;
        return 1.2 + power(target) * 0.75 + Math.min(target.hp, 4) * 0.35;
      }
      if (!hpBonus) return 1.4 + amount * 0.75 + involved;
      if (!mine.board.includes(target)) {
        const canDefeat = eligibleAttackers(game).some((unit) => power(unit) >= maxHp(target) + hpBonus + target.ward);
        if (!canDefeat) return 0;
        const vulnerable = enemy.board.filter((unit) =>
          unit !== target && unit.hp + unit.ward <= onBearerLeaveDamage).length;
        return vulnerable * 2 + (enemy.hp + enemy.ward <= onBearerLeaveDamage ? 8 : 0);
      }
      const collateral = mine.board.filter((unit) =>
        unit !== target && unit.hp + unit.ward <= onBearerLeaveDamage).length;
      return mine.hp + mine.ward <= onBearerLeaveDamage ? 0
        : 1 + (maxHp(target) - target.hp) * 1.5 + power(target) / 2 - collateral;
    }
    case "stun":
      return game.window?.lane === "post-deployment" || target.stunned || isFrozen(target) || isBound(target) ||
        (game.window?.lane === "deployment" && target.exhausted) ? 0
        : 1.5 + power(target) / 2 + involved;
    case "bounce": return 1.8 + card(target.id).cost * 0.6 + involved;
    case "icicleDisaster": return sweepValue + (controlsEdelweiss(game, side) ? enemy.board.reduce((sum, unit) =>
      sum + (unit.hp + unit.ward > amount && !isFrozen(unit) ? 1.5 + power(unit) * 0.5 : 0), 0) : 0);
    case "fireWall": return enemy.board.reduce((sum, unit) =>
      sum + (isFrozen(unit) ? -1 : unit.hp + unit.ward <= amount ? 3 + power(unit) / 2 : 0.5), 0) + (game.phase === "deploy" && eligibleAttackers(game).length
      ? Math.min(enemy.board.filter((unit) => !unit.exhausted && !unit.stunned && !isFrozen(unit) && !isBound(unit) && !unit.cannotBlock).length,
        eligibleAttackers(game).length) * 1.5 : 0);
    case "draw": return mine.deck.length < amount ? 0 : mine.hand.length < 4 ? 4.3 : 2.1;
    case "sacrifice": return mine.deck.length < amount ? 0 : 3.1 +
      Number(Boolean(card(target.id).fallen)) * 1.7 - power(target) / 2 - target.hp / 3;
    case "tokens": {
      const token = card(option.definition.effect.token ?? "clay");
      const value = 2.5 + (token.hp - 1) * 0.5 + (token.regenerate ? 1 : 0) + (token.enter ? 0.6 : 0);
      return Math.min(FIELD_LIMIT - mine.board.length, amount) * value;
    }
    case "recover": return mine.hand.length < 4 ? 3.4 : 1.7;
    case "cancelOrRemove":
      if (key !== RANDOM_ENEMY_UNIT) return 5;
      return enemy.board.reduce((sum, unit) =>
        sum + 2.5 + card(unit.id).cost * 0.6 + power(unit) * 0.6 + answerThreat(game, unit), 0) / enemy.board.length;
    default: return 0;
  }
}

function bestPlay(game, side) {
  const mine = game.players[side];
  const rival = game.players[1 - side];
  const choices = playable(game, side);
  const reserve = isDeploymentPhase(game.phase) && rival.board.length > 0 && mine.hand
    .filter((entry) => card(entry.id).interrupt)
    .map((entry) => manaCost(mine, card(entry.id)))
    .filter((cost) => cost <= mine.mana).sort((a, b) => a - b)[0];
  let best = null;
  for (const option of choices) for (const target of option.targets) {
    const definition = option.definition;
    const impact = definition.type === "Unit"
      ? 3 + definition.attack * 0.75 + definition.hp * 0.3 + Number(Boolean(definition.rush)) / 2
      : rateEffect(game, side, option, target);
    const wardTarget = definition.enter?.kind === "ward" ? targetUnit(game, target) : null;
    const wardScore = wardTarget ? (mine.board.includes(wardTarget) ? rateEffect(game, side, option, target) : -2) : 0;
    const removedEnemy = definition.enter?.kind === "removeExhaustedOrDraw"
      && rival.board.includes(targetUnit(game, target));
    const leavesReserve = !reserve || mine.mana - option.cost >= reserve;
    let sacrifices = [];
    let sacrificeScore = 0;
    if (option.sacrifices?.length) {
      const value = (key) => {
        const unit = targetUnit(game, key);
        return 0.4 + power(unit) * 0.45 + unit.hp * 0.28 - (card(unit.id).fallen ? 1 : 0);
      };
      const selected = [...option.sacrifices].sort((a, b) => value(a) - value(b))
        .slice(0, definition.deploySacrifice.count);
      const benefit = mine.deck.length >= definition.deploySacrifice.draw ? 3 : -4;
      sacrificeScore = benefit - selected.reduce((sum, key) => sum + value(key), 0);
      if (sacrificeScore > 0 || !option.canDeployNormally) sacrifices = selected;
    }
    const score = impact + wardScore + (removedEnemy ? 2 : 0) - option.cost * 0.23 - (leavesReserve ? 0 : 1.6)
      + (sacrifices.length ? sacrificeScore : 0);
    if (score > 0.9 && (!best || score > best.score)) best = { uid: option.entry.uid, target, score, sacrifices };
  }
  return best;
}

function buildBlocks(game) {
  const available = [...eligibleBlockers(game)];
  const enemies = game.players[game.active].board.filter((unit) => game.attacks.includes(unit.uid))
    .sort((a, b) => power(b) - power(a));
  const chosen = [];
  for (const attacker of enemies) {
    if (power(attacker) === 0 || !available.length) continue;
    const worth = (unit) => Number(power(unit) >= attacker.hp + attacker.ward) * 5 +
      Number(power(attacker) < unit.hp + unit.ward) * 3 - card(unit.id).cost / 4;
    available.sort((a, b) => worth(b) - worth(a));
    chosen.push({ attack: attacker.uid, block: available.shift().uid });
  }
  return chosen;
}

export function rivalStep(game) {
  const side = actor(game);
  if (side === null) return false;
  const player = game.players[side];
  switch (game.phase) {
    case "mulligan":
      return mulligan(game, player.hand.filter((entry) => {
        const definition = card(entry.id);
        return definition.type !== "Unit" || definition.cost >= 4;
      }).map((entry) => entry.uid));
    case "attune": {
      const value = (element) => player.hand.reduce((sum, entry) => {
        const definition = card(entry.id);
        if (definition.element !== element) return sum;
        return sum + (definition.cost <= player.mana ? 4 : 1) + Number(definition.type === "Unit");
      }, 0);
      const choices = ELEMENTS.filter((element) => !player.affinities.includes(element));
      choices.sort((a, b) => value(b) - value(a));
      const boost = manaBoostAmount(player);
      const unlocksUnit = player.hand.some(({ id }) => {
        const definition = card(id);
        const cost = manaCost(player, definition);
        return definition.type === "Unit" && definition.cost >= 2 && cost > player.mana && cost <= player.mana + boost;
      });
      if (boost && (unlocksUnit || !choices.length)) return attune(game, "mana");
      return attune(game, choices[0]);
    }
    case "deploy":
    case "post-deploy":
    case "interrupt": {
      const best = bestPlay(game, side);
      if (best) return play(game, best.uid, best.target, best.sacrifices);
      return isDeploymentPhase(game.phase) ? lockDeployment(game) : passInterrupt(game);
    }
    case "thaw": {
      const value = (key) => {
        const unit = targetUnit(game, key);
        return (isFrozen(unit) ? -6 : 0) + power(unit) + answerThreat(game, unit);
      };
      const [target] = thawTargets(game).sort((a, b) => value(b) - value(a));
      return resolveThaw(game, target);
    }
    case "attack": {
      const ready = eligibleAttackers(game).filter((unit) => power(unit) > 0);
      const rival = game.players[1 - side];
      const blocks = eligibleBlockers(game);
      const urgent = rival.hp <= ready.reduce((sum, unit) => sum + power(unit), 0) || ready.length > blocks.length;
      const army = urgent ? ready : ready.filter((unit) =>
        blocks.every((blocker) => power(unit) >= blocker.hp + blocker.ward || unit.hp + unit.ward > power(blocker)));
      return lockAttacks(game, army.map((unit) => unit.uid));
    }
    case "block": return lockBlocks(game, buildBlocks(game));
    default: return false;
  }
}
