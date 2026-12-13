import { card, ELEMENTS, FIELD_LIMIT } from "./cards.mjs?v=1.2.3";
import { manaActions, useManaAction, resolutionMana, canBlockAttacker, facilityOptions,useFacility,actor, attune, cardEffect, cardElements, chooseDepthCard, depthChoices, bearerAutoEffect, blockableAttackers, controlsEdelweiss, damageBeforeWard, effectForTarget, executeOutcome, isBound, isFrozen, isShatterable, statusCanAffect, eligibleAttackers, eligibleBlockers, fireballDamage, isDeploymentPhase, lockAttacks, lockBlocks, lockDeployment, manaBoostAmount, manaCost, maxHp, missingAffinities, mulligan, passInterrupt, play, playable, power, RANDOM_ENEMY_UNIT, recyclable, recycle, resolveThaw, thawTargets, unitKey, wardWhenBlocking, workshopKey } from "./game.mjs?v=1.2.3";

function targetUnit(game, key) {
  if (key[0] !== "u") return null;
  return game.players.flatMap((player) => player.board).find((unit) => unit.uid === Number(key.slice(1)));
}

function answerThreat(game, target) {
  const id = target?.uid;
  return id && (game.attacks.includes(id) || game.blocks.some(({ block }) => block === id)) ? 2 : 0;
}

function affinityValue(player, element, mana = player.mana) {
  return player.hand.reduce((sum, { id }) => {
    const definition = card(id);
    if (!cardElements(definition).includes(element)) return sum;
    return sum + (manaCost({...player, affinities: [...player.affinities, element]}, definition) <= mana ? 4 : 1) + Number(definition.type === "Unit");
  }, 0);
}

function rateEffect(game, side, option, key, returns = []) {
  const mine = game.players[side];
  const enemy = game.players[1 - side];
  const instruction = effectForTarget(game, side, cardEffect(option.definition, option.mode), key);
  const { kind, amount } = instruction;
  const target = targetUnit(game, key);
  const involved = answerThreat(game, target);
  const sweepValue = enemy.board.reduce((sum, unit) =>
    sum + (unit.hp + unit.ward <= amount ? 3 + power(unit, game) / 2 : 0.5), 0);
  switch (kind) {
    case "execute": {
      if (!target || mine.board.includes(target)) return 0;
      const outcome = executeOutcome(game, side, target);
      const benefit = outcome === "Deleted" ? 1 : outcome === "Defeated" && card(target.id).fallen ? -1 : 0;
      return 3 + power(target, game) * 0.55 + target.hp * 0.4 + benefit + involved;
    }
    case "fireball":
    case "damage": {
      if (key === workshopKey(side) || mine.board.includes(target)) return 0;
      const damage = kind === "fireball" ? fireballDamage(mine.mana - option.cost) : amount;
      if (isFrozen(target) && option.definition.element === "Fire") return 0;
      if (!target) return enemy.hp + enemy.ward <= damage ? 30 : kind === "fireball" ? damage * 0.68 : 1.8;
      const effective = damageBeforeWard(target, damage, option.definition);
      return effective === 0 ? 0
        : effective >= target.hp + target.ward ? 4 + power(target, game) + involved : 1 + effective / 2 + involved;
    }
    case "shatter": {
      if (!target || mine.board.includes(target)) return 0;
      const drawValue = mine.deck.length ? 1.6 : -mine.fatigue - 1;
      if (isShatterable(target)) return 3 + power(target, game) * 0.7 + card(target.id).cost * 0.45 + drawValue;
      const damageValue = target.ward >= amount ? 0.3
        : target.hp <= amount - target.ward ? 3 + power(target, game) * 0.7 : 0.8;
      return damageValue + drawValue;
    }
    case "shatterstorm": {
      const boardLoss = (board, saved = []) => board.reduce((sum, unit) => {
        const damage = Math.max(0, amount - unit.ward);
        if (saved.includes(unitKey(unit.uid))) return sum + 0.8 + unit.items.length * 0.5;
        if (isShatterable(unit) || unit.hp <= damage) {
          return sum + 3 + power(unit, game) * 0.7 + card(unit.id).cost * 0.45;
        }
        return sum + (damage ? 0.8 : 0.3);
      }, 0);
      const drawValue = mine.deck.length ? 1.6 : -mine.fatigue - 1;
      return boardLoss(enemy.board) - boardLoss(mine.board, returns) + drawValue;
    }
    case "heal":
      return target ? Math.min(amount, maxHp(target) - target.hp) * (involved ? 1.1 : 0.7)
        : Math.min(amount, 20 - mine.hp) * (mine.hp <= 8 ? 1.5 : 0.6);
    case "protectWorkshop": {
      const lead = game.window?.queue[0];
      const direct = lead?.target === workshopKey(side) &&
        ["damage", "fireball"].includes(effectForTarget(game, lead.side, cardEffect(card(lead.entry.id), lead.mode), lead.target)?.kind);
      const incoming = direct || (game.window?.lane === "clash" && game.active !== side && game.attacks.length > game.blocks.length);
      const wardValue = incoming && mine.protectedThroughTurn == null ? 4 : 0;
      const fullProtection = mine.affinities.length === ELEMENTS.length && mine.protectedThroughTurn == null;
      const affinity = key ? 1 + affinityValue(mine, key.slice(1), mine.mana - option.cost) / 4 : 0;
      return wardValue + (fullProtection && (incoming || mine.hp <= 8) ? 5 : 0) + affinity;
    }
    case "galeVolley": return enemy.board.reduce((sum, unit) => {
      const damage = damageBeforeWard(unit, amount, option.definition);
      return sum + (damage <= unit.ward ? 0 : damage >= unit.hp + unit.ward ? 3 + power(unit, game) / 2 : 0.5);
    }, 0);
    case "windWall": {
      const lead = game.window?.queue[0];
      const threat = lead && effectForTarget(game, lead.side, cardEffect(card(lead.entry.id), lead.mode), lead.target);
      if (lead && lead.side !== side && ["galeVolley", "icicleDisaster", "fireWall"].includes(threat?.kind)) {
        return mine.board.reduce((sum, unit) => sum + (damageBeforeWard(unit, threat.amount, card(lead.entry.id)) > unit.ward ? 2 : 0), 0);
      }
      return mine.board.reduce((sum, unit) => sum + (answerThreat(game, unit) ? 2 : lead?.side !== side && lead?.target === unitKey(unit.uid) ? 2 : 0), 0);
    }
    case "ward": {
      const lead = game.window?.lane === "tactic-response" ? game.window.queue[0] : null;
      const threat = lead && effectForTarget(game, lead.side, cardEffect(card(lead.entry.id), lead.mode), lead.target);
      const directDamage = ["damage", "fireball"].includes(threat?.kind) ||
        (threat?.kind === "shatter" && target && !isShatterable(target));
      const direct = directDamage && lead.target === key;
      const sweep = target && (["icicleDisaster", "fireWall", "galeVolley"].includes(threat?.kind) ||
        (threat?.kind === "shatterstorm" && !isShatterable(target) && !lead.returns?.includes(key)));
      if (direct || sweep) {
        if (isFrozen(target) && card(lead.entry.id).element === "Fire") return 0;
        const ward = (target ?? mine).ward;
        const damage = threat.kind === "fireball" ? fireballDamage(resolutionMana(game, lead.side)) : threat.amount;
        const prevented = Math.min(amount, Math.max(0, damage - ward));
        return prevented ? 2 + prevented : 0;
      }
      if (!target) return game.attacks.length && game.active !== side ? 2.4 : 0;
      const preparing = game.window?.lane === "deployment" && (game.active === side
        ? eligibleAttackers(game).includes(target) : !target.exhausted);
      return involved ? 3 + power(target, game) / 2 : preparing ? 1.7 : 0;
    }
    case "boost": {
      const canAttackLater = game.window?.lane === "deployment" && game.active === side && eligibleAttackers(game).includes(target);
      return involved ? 4 : canAttackLater ? 2.4 : 0;
    }
    case "unblockable": {
      if (!target || !mine.board.includes(target) || game.active !== side || target.unblockable ||
          target.stunnedUntil != null || isShatterable(target) || target.sleepTurns != null || isBound(target)) return 0;
      const strike = power(target, game);
      const block = game.blocks.find(({ attack }) => attack === target.uid);
      if (game.window?.lane === "clash" && block) return 2 + strike;
      const beforeAttack = game.phase === "deploy" || game.window?.lane === "deployment" ||
        game.window?.resumePhase === "deploy";
      if (!beforeAttack || !eligibleAttackers(game).includes(target) || !eligibleBlockers(game).length) return 0;
      return 1 + strike;
    }
    case "attach": {
      const { hpBonus, onBearerLeaveDamage, preventsCombat } = option.definition;
      if (preventsCombat) {
        if (mine.board.includes(target) || isBound(target)) return 0;
        return 1.2 + power(target, game) * 0.75 + Math.min(target.hp, 4) * 0.35;
      }
      if (!hpBonus) {
        const auto = bearerAutoEffect(option.definition, target);
        const autoWard = auto?.kind === "selfWard" ? auto.amount : 0;
        return 1.4 + amount * 0.75 + involved + autoWard;
      }
      if (!onBearerLeaveDamage) return 1 + hpBonus * 0.5 + power(target, game) * 0.5;
      if (!mine.board.includes(target)) {
        const canDefeat = eligibleAttackers(game).some((unit) => power(unit, game) >= maxHp(target) + hpBonus + target.ward);
        if (!canDefeat) return 0;
        const vulnerable = enemy.board.filter((unit) =>
          unit !== target && unit.hp + unit.ward <= onBearerLeaveDamage).length;
        return vulnerable * 2 + (enemy.hp + enemy.ward <= onBearerLeaveDamage ? 8 : 0);
      }
      const collateral = mine.board.filter((unit) =>
        unit !== target && unit.hp + unit.ward <= onBearerLeaveDamage).length;
      return mine.hp + mine.ward <= onBearerLeaveDamage ? 0
        : 1 + (maxHp(target) - target.hp) * 1.5 + power(target, game) / 2 - collateral;
    }
    case "soak":
      if (!statusCanAffect(kind, target) || !mine.board.includes(target)) return 0;
      return target.petrified || target.sleepTurns != null ? 3 + power(target, game) * 0.5
        : target.burnTurns != null ? 2.5 : 0;
    case "blindAll": return enemy.board.reduce((sum, unit) => sum +
      (statusCanAffect("blind", unit) && answerThreat(game, unit) ? power(unit, game) + 1 : 0), 0);
    case "radiantBarrier": {
      if (!target || !enemy.board.includes(target)) return 0;
      const pair = game.blocks.find(({ attack }) => attack === target.uid);
      const wardValue = pair && mine.board.some(unit => unit.uid === pair.block) ? 1 : 0;
      return (statusCanAffect("blind", target) ? power(target, game) + involved : 0) + wardValue;
    }
    case "mandatoryBreak": {
      const drawValue = instruction.draw ? (mine.deck.length ? (mine.hand.length < 4 ? 3 : 1.8) : -mine.fatigue - 2) : 0;
      if (!target || card(target.id).restless) return drawValue;
      const effective = target.exhausted ? statusCanAffect("sleep", target) : true;
      if (!effective || target.sleepTurns != null || isShatterable(target) || isBound(target)) return drawValue;
      const control = 1.5 + power(target, game) * 0.65 + involved + (target.exhausted ? 0.5 : 0);
      return drawValue + (enemy.board.includes(target) ? control : -control);
    }
    case "burn":
    case "blind":
    case "sleep":
    case "freeze":
    case "petrify":
    case "confuse":
    case "stun": {
      if (!enemy.board.includes(target) || !statusCanAffect(kind, target)) return 0;
      const attack = power(target, game);
      if (kind === "burn") return target.sleepTurns != null ? 0 : target.hp <= 1 ? 4 + attack : 1.5 + attack / 4;
      if (kind === "blind") return involved ? attack + involved : 0;
      if (kind === "stun" && target.stunnedUntil != null) return 0;
      if (isBound(target) || isShatterable(target) || target.sleepTurns != null) return 0;
      return 1.5 + attack * 0.6 + involved;
    }
    case "bounce": {
      if (!target) return 0;
      if (mine.board.includes(target)) return -1;
      const drawValue = instruction.drawOnEnemy ? (mine.deck.length ? 1.5 : -mine.fatigue - 1) : 0;
      return 1.8 + card(target.id).cost * 0.6 + involved + drawValue;
    }
    case "icicleDisaster": return sweepValue + (controlsEdelweiss(game, side) ? enemy.board.reduce((sum, unit) =>
      sum + (unit.hp + unit.ward > amount && !isFrozen(unit) ? 1.5 + power(unit, game) * 0.5 : 0), 0) : 0);
    case "absoluteZero": {
      if (game.absoluteZeroSources.has(side)) return 0;
      const pressure = enemy.board.reduce((sum, unit) => sum + power(unit, game) * 0.8 + 0.65, 0);
      const lostAttacks = game.phase === "deploy" ? eligibleAttackers(game).length * 1.7 : 0;
      return pressure - lostAttacks;
    }
    case "returnAllUnits": {
      const boardValue = (board) => board.reduce((sum, unit) =>
        sum + 1 + power(unit, game) * 0.55 + unit.items.length * 0.6, 0);
      return boardValue(enemy.board) - boardValue(mine.board);
    }
    case "fireWall": return enemy.board.reduce((sum, unit) =>
      sum + (isFrozen(unit) ? -1 : unit.hp + unit.ward <= amount ? 3 + power(unit, game) / 2 : 0.5), 0) + (game.phase === "deploy" && eligibleAttackers(game).length
      ? Math.min(enemy.board.filter((unit) => !unit.exhausted && !isShatterable(unit) && unit.sleepTurns == null && !isBound(unit) && !unit.cannotBlock).length,
        eligibleAttackers(game).length) * 1.5 : 0);
    case "soundDepths": return mine.deck.length ? (mine.hand.length < 4 ? 3.4 : 2.1) : 0;
    case "draw": return mine.deck.length < amount ? 0 : mine.hand.length < 4 ? 4.3 : 2.1;
    case "attune": {
      const extraAffinity = key ? 1 + affinityValue(mine, key.slice(1), mine.mana - option.cost) / 4 : 0;
      const allAttuned = mine.affinities.length + Number(Boolean(key)) === ELEMENTS.length;
      const slimes = allAttuned && option.definition.allAffinitySlimeAttack
        ? mine.board.filter(({ id }) => card(id).subtype === "Slime").length : 0;
      const drawValue = option.definition.enter.draw ? (mine.deck.length ? 1.5 : -mine.fatigue - 1) : 0;
      return extraAffinity + slimes + drawValue;
    }
    case "sacrifice": return mine.deck.length < amount ? 0 : 3.1 +
      Number(Boolean(card(target.id).fallen)) * 1.7 - power(target, game) / 2 - target.hp / 3;
    case "tokens": {
      const token = card(option.definition.effect.token ?? "clay");
      const value = 2.5 + (token.hp - 1) * 0.5 + (token.regenerate ? 1 : 0) + (token.enter || token.onLeave ? 0.6 : 0);
      return Math.min(FIELD_LIMIT - mine.board.length, amount) * value;
    }
    case "velmiraSupport": {
      if (key === "heal-workshop") return mine.hp < (mine.maxHP ?? 20) ? (mine.hp <= 5 ? 4.5 : 0.9) : 0;
      if (key === "draw-card") return mine.deck.length ? (mine.hand.length < 4 ? 2.4 : 1.3) : -mine.fatigue - 1;
      const entry = mine.discard.find(({uid}) => key === `d${uid}`);
      return entry ? 2.5 + Math.min(1.5, card(entry.id).cost * 0.2) : 0;
    }
    case "recover": return mine.hand.length < 4 ? 3.4 : 1.7;
    case "cancelOrRemove":
      if (key !== RANDOM_ENEMY_UNIT) return 5;
      return enemy.board.reduce((sum, unit) =>
        sum + 2.5 + card(unit.id).cost * 0.6 + power(unit, game) * 0.6 + answerThreat(game, unit), 0) / enemy.board.length;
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
  const plays = choices.flatMap((option) => option.modes
    ? option.modes.map(({ id, targets }) => ({ ...option, mode: id, targets })) : [option]);
  for (const option of plays) for (const target of option.targets) {
    const definition = option.definition;
    const returns = option.returnTargets?.filter((key) => {
      const unit = targetUnit(game, key);
      return mine.board.includes(unit) && !card(unit.id).token &&
        (isShatterable(unit) || unit.hp + unit.ward <= definition.effect.amount);
    }) ?? [];
    const impact = definition.type === "Unit"
      ? 3 + definition.attack * 0.75 + definition.hp * 0.3 + Number(Boolean(definition.rush)) / 2
      : rateEffect(game, side, option, target, returns);
    const enterKind = definition.enter?.kind;
    const enterScore = ["damage", "attune", "bounce", "velmiraSupport"].includes(enterKind) ? rateEffect(game, side, option, target) : 0;
    let wardScore = 0;
    if (enterKind === "ward") {
      const friendlyTarget = target === workshopKey(side) || mine.board.includes(targetUnit(game, target));
      wardScore = friendlyTarget ? rateEffect(game, side, option, target) : -2;
    }
    const removedEnemy = definition.enter?.kind === "removeExhaustedOrDraw"
      && rival.board.includes(targetUnit(game, target));
    const manaPenalty = option.cost * 0.23 + (reserve && mine.mana - option.cost < reserve ? 1.6 : 0);
    let paymentPenalty = manaPenalty;
    let deletions = [];
    if (option.deleteCosts) {
      const deletePenalty = option.deleteCosts.reduce((sum, { id, choices: [choice] }) =>
        sum + (choice.zone === "discard" ? 0.1 : 0.95 + card(id).cost * 0.2), 0);
      if (option.cost > mine.mana || deletePenalty < manaPenalty) {
        paymentPenalty = deletePenalty;
        deletions = option.deleteCosts.map(({ choices }) => choices[0].uid);
      }
    }
    let sacrifices = [];
    let sacrificeScore = 0;
    if (option.sacrifices?.length) {
      const value = (key) => {
        const unit = targetUnit(game, key);
        return 0.4 + power(unit, game) * 0.45 + unit.hp * 0.28 - (card(unit.id).fallen ? 1 : 0);
      };
      const selected = [...option.sacrifices].sort((a, b) => value(a) - value(b))
        .slice(0, definition.deploySacrifice.count);
      const benefit = mine.deck.length >= definition.deploySacrifice.draw ? 3 : -4;
      sacrificeScore = benefit - selected.reduce((sum, key) => sum + value(key), 0);
      if (sacrificeScore > 0 || !option.canDeployNormally) sacrifices = selected;
    }
    const score = impact + enterScore + wardScore + (removedEnemy ? 2 : 0) - paymentPenalty
      + (sacrifices.length ? sacrificeScore : 0);
    if (score > 0.9 && (!best || score > best.score)) best = { uid: option.entry.uid, target, score, sacrifices, returns, deletions, mode: option.mode };
  }
  return best;
}

// Only pay a mana cost if the new total unlocks a better play. Evaluate
// without touching the real hand, current window or random generator.
function manaSetup(game, side, best) {
  const mine = game.players[side];
  const options = manaActions(game, side);
  if (mine.hand.some(entry => card(entry.id).effect?.kind === "usableMana")) {
    for (const { entry, definition, cost } of playable(game, side)) {
      if (definition.effect?.kind !== "usableMana") continue;
      options.push({ kind: "ritual", uid: entry.uid, amount: definition.effect.amount - cost });
    }
  }
  let choice;
  let score = best?.score ?? 0;
  for (const option of options) {
    const players = [...game.players];
    players[side] = { ...mine, mana: mine.mana + option.amount, hand: mine.hand.filter(entry => entry.uid !== option.uid) };
    const follow = bestPlay({ ...game, players }, side);
    if (!follow) continue;
    const value = follow.score - (option.kind === "delete" ? 1.8 : option.kind === "ritual" ? .6 : .3);
    if (value > score) {
      score = value;
      choice = option;
    }
  }
  return choice;
}

function buildBlocks(game) {
  const available = [...eligibleBlockers(game)];
  const enemies = blockableAttackers(game)
    .sort((a, b) => power(b, game) - power(a, game));
  const chosen = [];
  for (const attacker of enemies) {
    if (power(attacker, game) === 0 || !available.length) continue;
    const worth = (unit) => unit.stunnedUntil != null ? -100
      : Number(power(unit, game) >= attacker.hp + attacker.ward) * 5 +
        Number((card(unit.id).blockBlind && statusCanAffect("blind", attacker) ? 0 : power(attacker, game)) < unit.hp + wardWhenBlocking(unit)) * 3 -
        Number(unit.confusedUntil != null) * 2 - card(unit.id).cost / 4;
    const choices = available.filter((unit) => canBlockAttacker(unit, attacker)).sort((a,b) => worth(b) - worth(a));
    if (!choices.length) continue;
    const blocker = choices[0];
    available.splice(available.indexOf(blocker), 1);
    chosen.push({ attack: attacker.uid, block: blocker.uid });
  }
  return chosen;
}

function rivalStep(game) {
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
      const choices = missingAffinities(player);
      choices.sort((a, b) => affinityValue(player, b) - affinityValue(player, a));
      const boost = manaBoostAmount(player);
      const unlocksUnit = player.hand.some(({ id }) => {
        const definition = card(id);
        const cost = manaCost(player, definition);
        return definition.type === "Unit" && (!definition.requiresAttunement || cardElements(definition).every((element) => player.affinities.includes(element))) &&
          definition.cost >= 2 && cost > player.mana && cost <= player.mana + boost;
      });
      if (boost && (unlocksUnit || !choices.length)) return attune(game, "mana");
      return attune(game, choices[0] ?? "skip");
    }
    case "deploy":
    case "post-deploy":
    case "interrupt": {
      if(isDeploymentPhase(game.phase)){
        const available=facilityOptions(game,side);
        const f=available.find(o=>o.id==="repair"||o.id==="medical"||o.id==="research"||o.id==="observe"&&o.target==="keep"||o.id==="deploy"&&player.hand.some(e=>card(e.id).type==="Unit"&&manaCost(player,card(e.id))>0&&manaCost(player,card(e.id))<=player.mana+1)||o.id==="mana"&&player.hand.some(e=>manaCost(player,card(e.id))===player.mana+1));
        if(f)return useFacility(game,f.id,f.target);
      }
      const best = bestPlay(game, side);
      const setup = manaSetup(game, side, best);
      if (setup) return setup.kind === "ritual" ? play(game, setup.uid) : useManaAction(game, setup.uid);
      if (best) return play(game, best.uid, best.target, best.sacrifices, best.returns, best.deletions, best.mode);
      if (game.phase === "post-deploy" && player.deck.length) {
        const [entry] = recyclable(game, side);
        if (entry) return recycle(game, entry.uid);
      }
      return isDeploymentPhase(game.phase) ? lockDeployment(game) : passInterrupt(game);
    }
    case "sound-depths": {
      const options = depthChoices(game);
      if (game.depths.selected === undefined) {
        const value = (entry) => {
          const definition = card(entry.id);
          const cost = manaCost(player, definition);
          return (cost <= player.mana ? 4 : 0) + (definition.type === "Unit" ? 2 : 0) - cost * 0.25;
        };
        options.sort((a, b) => value(b) - value(a));
      }
      return chooseDepthCard(game, options[0].uid);
    }
    case "thaw": {
      const value = (key) => {
        const unit = targetUnit(game, key);
        return (isFrozen(unit) ? -6 : 0) + power(unit, game) + answerThreat(game, unit);
      };
      const [target] = thawTargets(game).sort((a, b) => value(b) - value(a));
      return resolveThaw(game, target);
    }
    case "attack": {
      const ready = eligibleAttackers(game).filter((unit) => power(unit, game) > 0 && unit.stunnedUntil == null);
      const rival = game.players[1 - side];
      const blocks = eligibleBlockers(game);
      const urgent = rival.hp <= ready.reduce((sum, unit) => sum + power(unit, game), 0) || ready.length > blocks.length;
      const army = urgent ? ready : ready.filter((unit) => unit.unblockable ||
        blocks.filter((blocker) => canBlockAttacker(blocker, unit)).every((blocker) => power(unit, game) >= blocker.hp + wardWhenBlocking(blocker) || unit.hp + unit.ward > power(blocker, game)));
      return lockAttacks(game, army.map((unit) => unit.uid));
    }
    case "block": return lockBlocks(game, buildBlocks(game));
    default: return false;
  }
}


export { rivalStep };
