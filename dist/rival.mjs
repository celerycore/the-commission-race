import {decide,abilities,hasQuickstrike} from "./game.mjs?v=dawn1";
import { card, ELEMENTS, FIELD_LIMIT } from "./cards.mjs?v=dawn1";
import { combatPreview, removableStatuses, deployableCards, manaActions, useManaAction, incomingDamage, resolutionMana, canBlockAttacker, facilityOptions,useFacility,actor, attune, cardEffect, cardElements, chooseDepthCard, depthChoices, bearerAutoEffect, blockableAttackers, controlsEdelweiss, damageBeforeWard, effectForTarget, executeOutcome, isBound, isFrozen, isShatterable, statusCanAffect, eligibleAttackers, eligibleBlockers, fireballDamage, isDeploymentPhase, lockAttacks, lockBlocks, lockDeployment, manaBoostAmount, manaCost, maxHp, missingAffinities, mulligan, passInterrupt, play, playable, power, RANDOM_ENEMY_UNIT, recyclable, recycle, resolveThaw, thawTargets, unitKey, wardWhenBlocking, workshopKey } from "./game.mjs?v=dawn1";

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
    if (definition.effect?.kind === "drawForPlayer" && player.deck.length >= 3) return sum + 10;
    return sum + (manaCost({...player, affinities: [...player.affinities, element]}, definition) <= mana ? 4 : 1) + Number(definition.type === "Unit");
  }, 0);
}

// Predict public combat only. Rally Horn boosts the current board without targeting.
function hornCombat(game, side, bonus) {
  const trial = planningCopy(game, side);
  const mine = trial.players[side];
  for (const unit of mine.board) unit.boost += bonus;
  trial.phase = "attack";
  trial.attacks = attackIds(trial);
  trial.phase = "block";
  const lanes = combatPreview(trial, buildBlocks(trial));
  let damage = 0, trades = 0;
  for (const { attacker, blocker, damageToDefender, damageToAttacker } of lanes) {
    if (!blocker) damage += damageToDefender;
    else if (damageToDefender >= blocker.hp) trades += 1 + card(blocker.id).cost;
    if (damageToAttacker >= attacker.hp) trades -= 1 + card(attacker.id).cost;
  }
  return { damage, trades };
}

function hornValue(game, side, option) {
  if (game.phase !== "deploy" || side !== game.active) return 0;
  const hp = game.players[1 - side].hp;
  const before = hornCombat(game, side, 0);
  if (before.damage >= hp) return 0;
  const after = hornCombat(game, side, option.definition.effect.amount);
  if (after.damage >= hp) return 60;
  const available = playable(game, side).filter(next =>
    next.entry.uid !== option.entry.uid && next.cost + option.cost <= game.players[side].mana);
  if (available.some(next => next.definition.effect?.kind === "boostAll") &&
      hornCombat(game, side, 2 * option.definition.effect.amount).damage >= hp) return 55;
  // A Rush Unit deployed after the Horn would miss the boost.
  if (available.some(next => next.definition.rush && !next.definition.enter)) return 0;
  const extra = after.damage - before.damage;
  const trades = after.trades - before.trades;
  if (trades > 0 && extra >= 0) return 4 + trades + extra;
  if (extra <= 0 || trades + extra < 0) return 0;
  // Save a lone Fragile attacker's small bonus for a wider attack or a finish.
  if (extra === 1 && eligibleAttackers(game).some(u => card(u.id).fragile) &&
      hp - after.damage > 2 && option.cost > 0) return 0;
  return extra * 1.8;
}

function rateEffect(game, side, option, key, returns = []) {
  const mine = game.players[side];
  const enemy = game.players[1 - side];
  const instruction = effectForTarget(game, side, cardEffect(option.definition, option.mode), key);
  if (instruction.kind === "freezeExhaustedOrDraw" && key === "draw-card") {
    return mine.deck.length ? 2 : -mine.fatigue - 1;
  }
  const { amount } = instruction;
  const kind = instruction.kind === "freezeExhaustedOrDraw" ? "freeze" : instruction.kind;
  if(kind==="windDraw")return mine.deck.length>=2?4:0;
  if(kind==="windRestore")return mine.loss?2:0;
  if(kind==="structure")return key===workshopKey(side)?-10:enemy.loss?6:3;
  if(option.definition.id==="collapsing-vortex")return key===workshopKey(side)?-10:enemy.capacity>=mine.capacity?3:0;
  const target = targetUnit(game, key);
  const involved = answerThreat(game, target);
  const pending = game.window?.queue.at(-1);
  if (pending && (card(pending.entry.id).unpreventable || (pending.entry.id==="starlight-javelin"&&game.players[pending.side].board.some(u=>u.hp>0&&card(u.id).named))) &&
      ["ward", "windWall", "protectWorkshop"].includes(kind)) return 0;
  const sweepValue = enemy.board.reduce((sum, unit) =>
    sum + (unit.hp + unit.ward <= amount ? 3 + power(unit, game) / 2 : 0.5), 0);
  switch (kind) {
    case "starlightJavelin": {
      const star=mine.board.some(u=>u.hp>0&&card(u.id).named);
      if(!target)return enemy.hp+(star?0:enemy.ward)<=4?60:2;
      if(card(target.id).aerial)return 5+power(target,game);
      return target.hp+(star?0:target.ward)<=4?4+power(target,game)+involved:2+involved;
    }
    case "borrowedSalvation":case "radiantHeal":
      return (Math.min(kind==="borrowedSalvation"?4:2,(mine.maxHP??20)-mine.hp)*(mine.hp<=8?1.7:0.9))-(target?.exhausted||target?.fresh?0:1+power(target,game)*0.4);
    case "radiantBlind":return target?.blinded?3+power(target,game)*0.5:involved?4:2;
    case "clearStasis":return target&&mine.board.includes(target)?3+power(target,game)*0.3:0;
    case "lightbearer":return target?.blinded?3:0;
    case "stonePulse": return mine.deck.length?2:0;
    case "earthClay": return mine.board.length<FIELD_LIMIT?2:0;
    case "earthWard": case "rootGuard": return involved?4:0;
    case "earthPause": return enemy.board.includes(target)&&target.time!=="Stasis"?(game.attacks.includes(target.uid)?5:game.active===side&&game.phase==="deploy"?2:0):0;
    case "passage": return target.petrified||target.time==="Stasis"?5:mine.deck.length?1:0;
    case "faultline": return enemy.board.includes(target)?6:0;
    case "wedge": return game.active!==side&&game.attacks.length?5:0;
    case "circuit": return 3*Math.min(3,enemy.board.filter(u=>!u.hidden&&!u.petrified&&u.time!=="Stasis").length);
    case "cryo": case "wildfire":
      return key===workshopKey(1-side) ? (kind==="cryo" && enemy.hp+enemy.ward<=3 ? 60 : 3.5) : 0;
    case "brew":return key===workshopKey(1-side)?(enemy.hp+enemy.ward<=1?60:1):0;
    case "stormBolt":{
      const n=1+[...mine.board,...enemy.board].filter(x=>card(x.id).element==="Lightning").length;
      if(key===workshopKey(1-side))return enemy.hp+enemy.ward<=n?60:n*0.8;
      return enemy.board.includes(target)?(target.hp+target.ward<=n?4:2)+power(target,game)/2:0;
    }
    case "overdrive":return game.phase==="deploy"&&mine.board.length>=2?mine.board.length*1.8:0;
    case "shortCircuit":case "haltFast":
      return enemy.board.includes(target)&&target.time!=="Stasis"?1+Number(target.time==="Haste")*2+involved:0;
    case "restart":return 3;
    case "haste":return mine.board.includes(target)&&!target.exhausted&&target.time!=="Haste"?2:0;
    case "tempestPierce":
    case "plus2":return mine.board.includes(target)&&(!target.exhausted||involved)?2:0;
    case "noBlock":return enemy.board.includes(target)&&!target.exhausted&&game.active===side?1.5:0;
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
      if (option.definition.unpreventable) {
        if (instruction.draw && !mine.deck.length) return 0;
        const drawValue = instruction.draw ? 1.6 : 0;
        if (!target) return (enemy.hp <= damage ? 30 : 1.8) + drawValue;
        return (target.hp <= damage ? 4 + power(target, game) + involved : 1.5) + drawValue;
      }
      if (isFrozen(target) && option.definition.element === "Fire") return 0;
      if (!target && option.definition.type === "Tactic") {
        const players = [...game.players];
        players[side] = { ...mine, mana: mine.mana - option.cost };
        const hit = incomingDamage({ ...game, players, window: null }, 1 - side,
          { side, entry: option.entry, mode: option.mode, target: key });
        if (hit) return hit.lethal ? 30 : !hit.damage ? 0 : kind === "fireball" ? hit.damage * 0.68 : 1.8;
      }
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
    case "heal": {
      const healValue = target ? Math.min(amount, maxHp(target) - target.hp) * (involved ? 1.1 : 0.7)
        : Math.min(amount, 20 - mine.hp) * (mine.hp <= 8 ? 1.5 : 0.6);
      const follow = instruction.afterHeal;
      const extra = follow?.kind === "draw" ? (mine.deck.length ? 1.6 : -mine.fatigue - 1)
        : follow?.kind === "ward" ? follow.amount * (involved ? 0.8 : 0.4)
        : follow?.kind === "boost" ? follow.amount * (target && !target.exhausted ? 1.2 : 0.2) : 0;
      const cleanse = instruction.cleanse && target && removableStatuses(target).length ? 2 : 0;
      return healValue + extra + cleanse;
    }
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
      const lead = game.window?.queue.at(-1);
      const threat = lead && effectForTarget(game, lead.side, cardEffect(card(lead.entry.id), lead.mode), lead.target);
      const directDamage = ["damage", "fireball", "starlightJavelin"].includes(threat?.kind) ||
        (threat?.kind === "shatter" && target && !isShatterable(target));
      const direct = directDamage && lead.target === key;
      const sweep = target && (["icicleDisaster", "fireWall", "galeVolley"].includes(threat?.kind) ||
        (threat?.kind === "shatterstorm" && !isShatterable(target) && !lead.returns?.includes(key)));
      if (direct || sweep) {
        if (direct && !incomingDamage(game, side, lead)?.damage) return 0;
        if (isFrozen(target) && card(lead.entry.id).element === "Fire") return 0;
        const ward = (target ?? mine).ward;
        const damage = threat.kind === "fireball" ? fireballDamage(resolutionMana(game, lead.side)) : threat.amount;
        const prevented = Math.min(amount, Math.max(0, damage - ward));
        return prevented ? 2 + prevented : 0;
      }
      if (!target) return game.attacks.length && game.active !== side ? 2.4 : 0;
      return involved ? 3 + power(target, game) / 2 : 0;
    }
    case "boost": {
      return involved ? 4 : 0;
    }
    case "boostAll": return hornValue(game, side, option);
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
      if(["air-taser","hand-taser"].includes(option.definition.id))
        return mine.board.includes(target)?1+power(target,game)/2:0;
      const { hpBonus, onBearerLeaveDamage, preventsCombat } = option.definition;
      if (option.definition.statusImmune) {
        return 2 + card(target.id).attack * 0.45 + target.hp * 0.2;
      }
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
    case "quickstrike": {
      if (!target || !mine.board.includes(target) || hasQuickstrike(target)) return 0;
      const lane = combatPreview(game).find(l => l.blocker && (l.attacker === target || l.blocker === target));
      if (!lane) return 0;
      const foe = lane.attacker === target ? lane.blocker : lane.attacker;
      const damage = lane.attacker === target ? lane.damageToDefender : lane.damageToAttacker;
      return !hasQuickstrike(foe) && damage >= foe.hp ? 4 + power(foe, game) : 0;
    }
    case "exhaust":
      return target && enemy.board.includes(target) && !target.exhausted && !card(target.id).restless
        ? 1 + power(target, game) * 0.5 + involved : 0;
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
      if (kind === "burn" && isFrozen(target)) {
        if (!mine.board.includes(target) || !statusCanAffect(kind, target)) return 0;
        return card(target.id).onThaw ? 5 : isBound(target) || target.sleepTurns != null ? 0 : 1 + power(target, game) / 2;
      }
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
      sum + (unit.hp + unit.ward > amount && !isFrozen(unit) && statusCanAffect("freeze", unit) ? 1.5 + power(unit, game) * 0.5 : 0), 0) : 0);
    case "absoluteZero": {
      if (game.absoluteZeroSources.has(side)) return 0;
      const susceptible = unit => statusCanAffect("freeze", unit);
      const pressure = enemy.board.filter(susceptible).reduce((sum, unit) => sum + power(unit, game) * 0.8 + 0.65, 0);
      const lostAttacks = game.phase === "deploy" ? eligibleAttackers(game).filter(susceptible).length * 1.7 : 0;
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
    case "gambit": return mine.deck.length >= 4 ? (mine.board.length < FIELD_LIMIT ? 8 : 5) : -10;
    case "soundDepths": return mine.deck.length ? (mine.hand.length < 4 ? 3.4 : 2.1) : 0;
    case "drawForPlayer": {
      if (key === workshopKey(side)) return mine.deck.length >= amount ? 6 : 0;
      const missed = Math.max(0, amount - enemy.deck.length);
      const fatigue = missed * enemy.fatigue + missed * (missed + 1) / 2;
      if (!missed || enemy.protectedThroughTurn != null) return 0;
      const damage = Math.max(0, fatigue - enemy.ward);
      return damage >= enemy.hp ? 100 : damage - 2 * (amount - missed);
    }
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
    case "assess": {
      const move=game.window?.queue.find(m=>"i"+m.entry.uid===key);
      if(move) return move.side===side ? -100 : 7;
      return game.phase==="post-deploy" ? 4 : 0;
    }
    case "cancelOrRemove":
      if (key !== RANDOM_ENEMY_UNIT) return 5;
      return enemy.board.reduce((sum, unit) =>
        sum + 2.5 + card(unit.id).cost * 0.6 + power(unit, game) * 0.6 + answerThreat(game, unit), 0) / enemy.board.length;
    default: return 0;
  }
}

function bestPlay(game, side, { funds, passing, reserve, forecast }, sources, expense) {
  const mine = game.players[side];
  const rival = game.players[1 - side];
  const choices = playable(game, side);
  const combat = game.window?.lane === "pre-block" || game.window?.lane === "clash";
  let best = null;
  const plays = choices.flatMap((option) => option.modes
    ? option.modes.map(({ id, targets }) => ({ ...option, mode: id, targets })) : [option]);
  for (const option of plays) for (const target of option.targets) {
    const definition = option.definition;
    // Targeting happens before the effect, even for friendly Ward, healing or equipment.
    const recipient = targetUnit(game, target);
    if(definition.id==="demolitionist"&&target===workshopKey(side))continue;
    if (mine.board.includes(recipient) && card(recipient.id).fragile) continue;
    if (definition.effect?.kind === "usableMana") continue;
    // Fireball converts remaining mana into damage. Funding a counter with
    // Interrupt mana can also preserve the damage of our pending Fireball.
    if (!reserve && mine.mana > funds && option.cost <= funds && definition.effect?.kind !== "fireball" &&
        !(game.window?.resumePhase && game.active === side && game.window.queue[0].entry.id === "fireball")) continue;
    const returns = option.returnTargets?.filter((key) => {
      const unit = targetUnit(game, key);
      return mine.board.includes(unit) && !card(unit.id).fragile && !card(unit.id).token &&
        (isShatterable(unit) || unit.hp + unit.ward <= definition.effect.amount);
    }) ?? [];
    const impact = definition.type === "Unit"
      ? 3 + definition.attack * 0.75 + definition.hp * 0.3 + Number(Boolean(definition.rush)) / 2
      : rateEffect(game, side, option, target, returns);
    const enterKind = definition.enter?.kind;
    const enterScore = ["assess", "damage", "attune", "bounce", "velmiraSupport", "freeze", "freezeExhaustedOrDraw", "lightbearer"].includes(enterKind) ? rateEffect(game, side, option, target) : 0;
    let wardScore = 0;
    if (enterKind === "ward") {
      const friendlyTarget = target === workshopKey(side) || mine.board.includes(targetUnit(game, target));
      wardScore = friendlyTarget ? rateEffect(game, side, option, target) : -2;
    }
    const manaPenalty = option.cost * 0.23;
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
    const move = { uid: option.entry.uid, target, sacrifices, returns, deletions, mode: option.mode };
    let score = impact + enterScore + wardScore - paymentPenalty
      + (sacrifices.length ? sacrificeScore : 0);
    // Prefer useful expiring plays, without rewarding harmful targets.
    if (mine.faceDown?.includes(option.entry) && score > 0) score += 1.8;
    const cost = deletions.length ? 0 : option.cost;
    const effect = cardEffect(definition, option.mode);
    const directWin = target === workshopKey(1 - side) && impact >= 30;
    if (forecast) {
      const unit = targetUnit(game, target);
      if (target === workshopKey(1 - side)) continue;
      if (game.window.lane === "clash" && rival.board.includes(unit) && !answerThreat(game, unit)) continue;
    }
    if (passing !== null) {
      const delta = windowOutcome(game, side, move) - passing;
      // A random removal with multiple targets cannot guarantee a rescue.
      const gain = target === RANDOM_ENEMY_UNIT && rival.board.length > 1 ? Math.min(0, delta) : delta;
      if (forecast && gain <= 0) continue;
      if (combat && gain <= 0 && definition.type !== "Unit" &&
          ["ward", "windWall", "boost", "blind", "blindAll", "radiantBarrier"].includes(effect?.kind)) continue;
      score += gain;
    }
    if (reserve && !directWin) {
      // A Deployment discount can only be used once. Mana paid now consumes
      // the current window's Usable Mana before touching the amount held back.
      const discount = reserve.discount && !mine.faceDown?.includes(option.entry) && definition.type === "Unit" && !deletions.length ? 1 : 0;
      const breaksPlan = reserve.ids.has(move.uid) || mine.mana - cost < reserve.mana + discount ||
        sources.some(action => reserve.ids.has(action.uid)) || deletions.some(uid => reserve.ids.has(uid)) ||
        sacrifices.some(key => reserve.ids.has(Number(key.slice(1))));
      if (breaksPlan && score - expense <= reserve.score) continue;
    }
    if (score > 0.9 && (!best || score > best.score)) best = { ...move, cost, score, unit: definition.type === "Unit" };
  }
  return best;
}

function executePlay(game, move) {
  if (move.kind === "exhaust" || move.kind === "delete") return useManaAction(game, move.uid);
  return play(game, move.uid, move.target, move.sacrifices, move.returns, move.deletions, move.mode);
}

// Evaluate legal plays with the duel engine. Strip callbacks, hidden cards and
// future rolls. Only the size of a draw pile matters for fatigue in this window.
function planningCopy(game, side) {
  const players = game.players.map((p, owner) => ({
    ...p, faceDown: owner === side ? p.faceDown : [], hand: owner === side ? p.hand : [],
    deck: p.deck.map(({ uid }) => ({ uid, id: "luna-slime" })),
  }));
  const copy = structuredClone({ ...game, players, log: [], lastClash: [],
    random: undefined, battleEffects: undefined, onBattleStep: undefined });
  copy.random = () => 0.5;
  return copy;
}

// Compare closing the window now with resolving one response. Actually resolving
// the queue accounts for counter-Interrupts, Ward, Barrier, and lost blockers.
function windowOutcome(game, side, move) {
  const trial = planningCopy(game, side);
  if (move && !executePlay(trial, move)) return -Infinity;
  passWindow(trial);
  // Before blocks, account for new blockers and the cost of exhausting one
  // for mana. Project an uncontested Clash using the normal blocking choices.
  if (trial.phase === "block") {
    lockBlocks(trial, buildBlocks(trial));
    passWindow(trial);
  }
  if (trial.phase === "over") {
    if (trial.winner === null) return -50;
    if (trial.winner === side) return 150;
    // Keep partial defenses distinguishable if it takes both windows to survive.
    return -150 + trial.players[side].hp;
  }
  const loss = owner => {
    const after = trial.players[owner];
    let value = game.players[owner].hp - after.hp;
    if (game.attacks.length) for (const unit of game.players[owner].board) {
      const survivor = after.board.find(u => u.uid === unit.uid);
      value += survivor ? (unit.hp - survivor.hp) * 0.35 : 1 + card(unit.id).cost * 0.6;
    }
    return value;
  };
  return loss(1 - side) - loss(side);
}

function manaOptions(game, side) {
  const actions = manaActions(game, side);
  if (deployableCards(game.players[side]).some(entry => card(entry.id).effect?.kind === "usableMana")) {
    for (const { entry, definition } of playable(game, side)) {
      if (definition.effect?.kind === "usableMana") actions.unshift({ kind: "ritual", uid: entry.uid });
    }
  }
  return actions;
}

// Each source is Unique and consumed or exhausted by its action. Search through
// affordable sequences, including ones where the Ritual isn't affordable yet.
// Return only the first step so priority, counters and saved duels are respected.
function findPlay(game, side, reserve = null, forecast = false) {
  const funds = game.players[side].mana;
  const pending = game.window && (game.window.queue.length || game.window.lane === "clash" || game.window.lane === "pre-block");
  const passing = pending ? windowOutcome(game, side) : null;
  const context = { funds, passing, reserve, forecast };
  let chosen = null;
  function consider(state, expense, sources) {
    const move = bestPlay(state, side, context, sources, expense);
    if (move && move.score - expense > (chosen?.score ?? 0.9)) {
      const p = state.players[side];
      // Reserve the cost to start a Ritual, never its leftover Usable Mana.
      const mana = funds - p.mana + Math.max(move.cost, p.usableMana ?? 0);
      const steps = [...sources, move];
      chosen = { steps, score: move.score - expense, mana, discount: p.deploymentDiscount && move.unit && !p.faceDown?.some(entry => entry.uid === move.uid),
        ids: new Set(steps.map(step => step.uid)) };
    }
    for (const action of manaOptions(state, side)) {
      const trial = planningCopy(state, side);
      if (!executePlay(trial, action)) continue;
      // A deployed Ritual is a normal, counterable Tactic. Estimate its payoff
      // if unopposed. During Interrupts it already resolved without using a slot.
      if (isDeploymentPhase(state.phase) && action.kind === "ritual") passInterrupt(trial);
      if (actor(trial) !== side || state.phase !== trial.phase) continue;
      const blocking = action.kind === "exhaust" && state.blocks.some(pair => pair.block === action.uid);
      const cost = action.kind === "delete" ? 1.8 : action.kind === "ritual" ? 0.8 : blocking ? 4 : 0.3;
      consider(trial, expense + cost, [...sources, action]);
    }
  }
  consider(game, 0, []);
  return chosen;
}

function passWindow(trial) {
  while (trial.phase === "interrupt") {
    if(trial.requests?.length) decide(trial,trial.requests[0].choices[0].id);
    else passInterrupt(trial);
  }
}

function hasInterrupt(player, held) {
  return deployableCards(player).some(({id, uid}) =>
    !held?.has(uid) && card(id).interrupt && card(id).effect?.kind !== "usableMana");
}

// Forecast only our own legal decisions. Unknown opposing plays are passes.
// If the same trick works in either window, wait to see the actual blockers.
function forecastWindow(trial, side) {
  if (actor(trial) !== side) passInterrupt(trial);
  return findPlay(trial, side, null, true);
}

function forecastClash(trial, side) {
  if (trial.phase !== "block") return null;
  lockBlocks(trial, buildBlocks(trial));
  const plan = forecastWindow(trial, side);
  passWindow(trial);
  return plan;
}

function forecastCombat(trial, side) {
  if (trial.phase === "block") return forecastClash(trial, side);
  if (trial.phase !== "attack") return null;
  lockAttacks(trial, attackIds(trial));
  if (trial.phase !== "interrupt" || trial.window.lane === "post-deployment") return null;
  const early = forecastWindow(trial, side);
  // Try both windows in sequence on a separate board. This spends each
  // source once, expires Usable Mana and rechecks targets after blocks.
  let both = null;
  if (early && hasInterrupt(trial.players[side], early.ids)) {
    const follow = planningCopy(trial, side);
    for (const step of early.steps) executePlay(follow, step);
    passWindow(follow);
    const late = forecastClash(follow, side);
    if (late) both = { ids: new Set([...early.ids, ...late.ids]), mana: early.mana + late.mana,
      score: early.score + late.score, discount: early.discount || late.discount };
  }
  passWindow(trial);
  const late = forecastClash(trial, side);
  const first = both ?? early;
  return !first || late && late.score >= first.score ? late : first;
}

function combatReserve(game, side) {
  const lane = game.window?.lane;
  if (lane === "clash" || !hasInterrupt(game.players[side])) return null;
  // There is no reason to save mana through our own next refill.
  if (game.active !== side && (lane === "post-deployment" || game.window?.resumePhase === "post-deploy")) return null;
  const trial = planningCopy(game, side);
  passWindow(trial);
  if (trial.phase === "deploy") {
    lockDeployment(trial);
    passWindow(trial);
  }
  const current = forecastCombat(trial, side);
  if (lane === "pre-block" || game.active !== side) return current;
  // Ordinary mana carries through the opponent's turn. Let the engine clear
  // temporary mana, ready exhausted enemies and expire end-of-turn effects.
  if (trial.phase === "post-deploy") {
    lockDeployment(trial);
    passWindow(trial);
  }
  if (trial.active !== side && (trial.phase === "attune" || trial.phase === "deploy")) {
    trial.phase = "attack";
    const defense = forecastCombat(trial, side);
    if (defense && (!current || defense.score > current.score)) return defense;
  }
  return current;
}

// Fragile attackers can threaten a much larger trade next turn.
function fragileStriker(game, unit) {
  return game.commission && unit.hp + unit.ward === 1 && (power(unit, game) >= 3 || unit.id === "falkirk-gale-dancer");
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
    const blocker = choices.find(unit => {
      if (!fragileStriker(game, unit)) return true;
      const defender = game.players[1 - game.active];
      const incoming = combatPreview(game, chosen).reduce((sum, lane) =>
        sum + (lane.blocker ? 0 : lane.damageToDefender), 0);
      if (defender.hp - incoming <= 3) return true;
      const lane = combatPreview(game, [...chosen, { attack: attacker.uid, block: unit.uid }])
        .find(l => l.attacker.uid === attacker.uid);
      return lane.damageToDefender < unit.hp || (lane.damageToAttacker >= attacker.hp && power(attacker, game) > 1)
        || power(attacker, game) >= power(unit, game);
    });
    if (!blocker) continue;
    available.splice(available.indexOf(blocker), 1);
    chosen.push({ attack: attacker.uid, block: blocker.uid });
  }
  return chosen;
}

function attackIds(game) {
  const side = game.active;
  const player = game.players[side];
  const ready = eligibleAttackers(game).filter((unit) => power(unit, game) > 0 && unit.stunnedUntil == null);
  const rival = game.players[1 - side];
  const blocks = eligibleBlockers(game);
  // Raw attack alone cannot finish through a blocker that survives the hit.
  if (ready.length === 1 && fragileStriker(game, ready[0]) && !ready[0].unblockable &&
      blocks.some(b => canBlockAttacker(b, ready[0]) && power(b, game) > 0 &&
        b.stunnedUntil == null && (power(ready[0], game) < b.hp + wardWhenBlocking(b) ||
        (card(b.id).blockBlind && statusCanAffect("blind", ready[0]))))) return [];
  const urgent = rival.hp <= ready.reduce((sum, unit) => sum + power(unit, game), 0) || ready.length > blocks.length;
  const army = urgent ? ready : ready.filter((unit) => unit.unblockable ||
    blocks.filter((blocker) => canBlockAttacker(blocker, unit)).every((blocker) => power(unit, game) >= blocker.hp + wardWhenBlocking(blocker) || unit.hp + unit.ward > power(blocker, game)));
  // Keep a mana producer ready for a response if we are one mana short.
  // Still attack with it when its damage could finish the Workshop.
  const canFinish = army.reduce((sum, unit) => sum + power(unit, game), 0) >= rival.hp + rival.ward;
  const keepReady = !canFinish && player.hand.some(({ id }) => {
    const c = card(id);
    return c.interrupt && c.effect?.kind !== "usableMana" && manaCost(player, c) === player.mana + 1;
  });
  return army.filter(unit => !keepReady || !card(unit.id).exhaustMana).map(unit => unit.uid);
}

function rivalStep(game) {
  if(game.requests?.length)return decide(game,game.requests[0].choices[0].id)
  if(isDeploymentPhase(game.phase)){const use=abilities(game).find(a=>a.k==="mana"&&game.players[game.active].hand.some(e=>card(e.id).cost===game.players[game.active].mana+1)||a.k==="windReady"||a.k==="recharge"||a.k==="shaman"&&a.t===game.players[1-game.active]&&game.players[game.active].hp>1||a.k==="release"||a.k==="wake"||a.k==="halt"&&!game.players[game.active].board.includes(a.t));if(use)return decide(game,use.id)}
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
      if(player.loss&&player.capacity<12)return attune(game,"recover")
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
        const available = facilityOptions(game, side).filter(o =>
          o.id !== "medical" || !card(player.board.find(u => String(u.uid) === o.target).id).fragile);
        const f=available.find(o=>o.id==="repair"||o.id==="medical"||o.id==="research"||o.id==="observe"&&o.target==="keep"||o.id==="deploy"&&player.hand.some(e=>card(e.id).type==="Unit"&&manaCost(player,card(e.id))>0&&manaCost(player,card(e.id))<=player.mana+1)||o.id==="mana"&&player.hand.some(e=>manaCost(player,card(e.id))===player.mana+1));
        if(f)return useFacility(game,f.id,f.target);
      }
      const reserve = combatReserve(game, side);
      const best = findPlay(game, side, reserve);
      if (best) return executePlay(game, best.steps[0]);
      if (game.phase === "post-deploy" && player.deck.length) {
        const entry = recyclable(game, side).find(e => !reserve ||
          (!reserve.ids.has(e.uid) && player.mana - card(e.id).recycleCost >= reserve.mana));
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
      return chooseDepthCard(game, options[0]?.uid ?? 0);
    }
    case "thaw": {
      const value = (key) => {
        const unit = targetUnit(game, key);
        return (isFrozen(unit) ? -6 : 0) + power(unit, game) + answerThreat(game, unit);
      };
      const [target] = thawTargets(game).sort((a, b) => value(b) - value(a));
      return resolveThaw(game, target);
    }
    case "attack": return lockAttacks(game, attackIds(game));
    case "block": return lockBlocks(game, buildBlocks(game));
    default: return false;
  }
}


export { rivalStep };
