import { card, cards, copyLimit, DECK_SIZE, ELEMENTLESS, ELEMENTS, FIELD_LIMIT, MANA_BOOST, MAX_COPIES, MAX_MANA, MAX_MANA_BOOSTS, START_HP } from "./cards.mjs?v=dawn1";

const BASE_MANA_CAP = 8;
const cardElements = (definition) => [...new Set(definition.elements ?? [definition.element])].filter((element) => ELEMENTS.includes(element));
const unitKey = (id) => `u${id}`;
const workshopKey = (side) => `p${side}`;
const RANDOM_ENEMY_UNIT = "random-enemy-unit";
const attachmentHpBonus = (unit, definition) => (definition.hpBonus ?? 0) +
  (definition.bearerHpBonus?.characterId === card(unit.id).characterId ? definition.bearerHpBonus?.amount ?? 0 : 0);
const blockAttackBonus = unit => unit.items.reduce((sum,item)=>sum+(card(item.id).blockAttack??0),0);
const controlsStar = (game, side) => game.players[side].board.some(u=>u.hp>0&&card(u.id).named);
const maxHp = (unit) => card(unit.id).hp + (unit.tempEarth||0) - (unit.penalty||0) +
  unit.items.reduce((total, item) => total + attachmentHpBonus(unit, card(item.id)), 0);
const fireballDamage = (mana) => 1 + mana;
const missingAffinities = player => ELEMENTS.filter(e=>!player.affinities.includes(e)&&!player.broken?.[e]);
function infiltrating(game,u) {
  return u.id==="sluice-gate-infiltrator" && !u.blank && game?.players.some(p=>p.loss>0)
}
function power(unit, game) {
  if (unit.blinded) return 0;
  const definition = card(unit.id);
  const equippedAttack = unit.items.reduce((total, item) => total + (card(item.id).effect?.amount||0), 0);
  const owner = definition.subtype === "Slime" ? game?.players.find((player) => player.board.includes(unit)) : undefined;
  const affinityAttack = owner?.affinities.length === ELEMENTS.length
    ? owner.board.reduce((total, ally) => total + (ally.hp > 0 ? card(ally.id).allAffinitySlimeAttack ?? 0 : 0), 0)
    : 0;
  return Math.max(0, (unit.blank?1:unit.id==="penguin"&&game?allUnits(game).reduce((n,x)=>n+Number(card(x.id).element==="Ice")+Number(isFrozen(x)),0):definition.attack) + (unit.id==="sentinel"&&stopped(unit)?2:0) + unit.boost + equippedAttack + affinityAttack + (infiltrating(game,unit)?2:0));
}
function bearerAutoEffect(attachment, unit) {
  if (!attachment.bearerAuto || !unit) return undefined;
  const { bearerId } = attachment.bearerAuto;
  if (!bearerId || card(unit.id).characterId === bearerId) return attachment.bearerAuto;
}
function immuneTo(target, source) {
  const element = target?.immuneElement ?? card(target?.id)?.immuneElement;
  return Boolean(element && source && cardElements(source).includes(element));
}
const statusImmune = unit => unit.items?.some(({ id }) => card(id).statusImmune);
const isBound = (unit) => unit.items.some(({ id }) => card(id).preventsCombat);
function executeOutcome(game, side, target) {
  const hasLightStar = game.players[side].board.some(({ id, hp }) =>
    hp > 0 && card(id).element === "Light" && card(id).named);
  if (!hasLightStar) return "Defeated";
  return card(target.id).element === "Dark" ? "Deleted" : "Removed";
}
const canFight = (unit) => !isFrozen(unit) && !unit.petrified && unit.sleepTurns == null && !isBound(unit);
const isFrozen = (unit) => unit?.frozenUntil != null || Boolean(unit?.thawLocked);
const isShatterable = (unit) => isFrozen(unit) || Boolean(unit?.petrified);
const controlsEdelweiss = (game, side) => game.players[side].board.some((unit) =>
  unit.hp > 0 && card(unit.id).characterId === "edelweiss");
const controlsShiori = (game, side) => game.players[side].board.some((unit) =>
  unit.hp > 0 && card(unit.id).characterId === "shiori");
const controlsRiki = (game, side) => game.players[side].board.some((unit) =>
  unit.hp > 0 && card(unit.id).characterId === "riki");
const isDeploymentPhase = (phase) => phase === "deploy" || phase === "post-deploy";
const INTERRUPT_TITLES = {
  deployment: "Deployment Interrupt",
  "pre-block": "Pre-Block Interrupt",
  clash: "Clash Interrupt",
  "after-damage": "After Damage Interrupt",
  "post-deployment": "Post-Attack Interrupt",
  "tactic-response": "Tactic Response",
};
const AFTER_INTERRUPT = {
  deployment: "attack",
  "pre-block": "block",
  clash: "combat",
  "after-damage": "finish-combat",
  "post-deployment": "end-turn",
};
export function interruptTitle({ lane, queue, earthPaused }) {
  if (earthPaused) return "Resolving";
  return lane === "tactic-response" ? `${card(queue[0].entry.id).type} Response` : INTERRUPT_TITLES[lane];
}

export const COMMISSION_MAX = 33;
const deckCards = ids => Array.isArray(ids) && ids.every(id => id!=="vending" && card(id) && !card(id).token);
const hasCollectibleCards = ids => deckCards(ids) && ids.every(id => !card(id).commissionOnly);

function deckCounts(ids) {
  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

const withinCopyLimits = ids => [...deckCounts(ids)].every(([id, count]) => count <= copyLimit(id));
const validDeck = ids => hasCollectibleCards(ids) && ids.length === DECK_SIZE && withinCopyLimits(ids);
export const validCommissionDeck = ids => deckCards(ids) && ids.length >= DECK_SIZE &&
  ids.length <= COMMISSION_MAX && withinCopyLimits(ids);

const other = (side) => 1 - side;
const bare = e=>baseEntry(e.original||e); const baseEntry = ({ id, uid, specialArt }) => specialArt || id==="chihiro" ? { id, uid, specialArt } : { id, uid };
const log = (game, text, sound) => game.log.unshift({ turn: game.turn, activeName: game.turn ? game.players[game.active].name : "", text, sound });
const name = (game, side) => game.players[side].name;

function battleEffect(game, target, source, label, kind = "status", strike, cue) {
  if (!game.battleEffects || !target) return;
  const unit = target.uid !== undefined;
  game.battleEffects.push({
    target: unit ? unitKey(target.uid) : workshopKey(game.players.indexOf(target)),
    name: unit ? card(target.id).name : target.name,
    source: source?.name,
    cardId: source?.id,
    ...(source?.aeluneCutIn && { aeluneCutIn: true }),
    ...(source?.deployOrigin && { deployOrigin: source.deployOrigin }),
    label,
    kind,
    strike,
    ...(cue && { cue }),
  });
}

function shuffled(entries, random) {
  const result = [...entries];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function randomDuelDeck(random = Math.random, source = cards) {
  const pool = shuffled(source.flatMap(({ id, type, cost }) =>
    Array.from({ length: copyLimit(id) }, () => ({ id, type, cost }))), random);
  const units = pool.filter(({ type }) => type === "Unit");
  const earlyUnits = new Set(units.filter(({ cost }) => cost <= 2).slice(0, 4));
  const otherUnits = units.filter((entry) => !earlyUnits.has(entry)).slice(0, 12 - earlyUnits.size);
  const otherCards = pool.filter(({ type }) => type !== "Unit").slice(0, DECK_SIZE - earlyUnits.size - otherUnits.length);
  return [...earlyUnits, ...otherUnits, ...otherCards].map(({ id }) => id);
}


const FACILITIES = {
  reclamation: {name:"Reclamation Mill", cp:2, passive:true, text:"At your End Step, if your Discard has an even number of cards and at least two, Delete one at random, then shuffle another random card from your Discard into your deck."},
  marionette: {name:"Marionette Workshop", cp:2, passive:true, text:"At the end of each of your turns, if you control no Units, deploy a Marionette Prototype (1/1 Construct token). On Leave, Delete it."},
  barrier: {passive:true, name:"Emergency Barrier", cp:2, text:"Automatically prevents up to 2 HP damage from the first hit that would damage your Workshop after Ward."},
  medical: {name:"Medical Station", cp:2, text:"Restore 2 HP to one allied Unit."},
  repair: {name:"Repair Station", cp:2, text:"Restore 2 Workshop HP."},
  research: {name:"Research Laboratory", cp:4, text:"Draw 1 additional card."},
  mana: {name:"Mana Capacitor", cp:4, text:"Once per match during either Deployment, tap Capacitor +1 to gain 1 temporary mana (up to 12). Unspent mana from it expires at turn end."},
  observe: {name:"Elemental Observatory", cp:2, text:"Inspect your top 2 cards and keep or reverse their order."},
  deploy: {name:"Deployment Facility", cp:4, text:"Reduce the cost of your next mana-paid Unit deployment by 1."}
};
function configCost(c) {return c.reinforce+c.modules.reduce((n,id)=>n+FACILITIES[id].cp,0);}
function normalizeConfig(c) {
  const base={reinforce:0,modules:[]};
  if(!c||!Number.isInteger(c.reinforce)||c.reinforce<0||c.reinforce>4||!Array.isArray(c.modules)||c.modules.length>2||new Set(c.modules).size!==c.modules.length||!c.modules.every(id=>Object.hasOwn(FACILITIES,id)))return base;
  return configCost(c)<=4?{reinforce:c.reinforce,modules:[...c.modules]}:base;
}
function facilityReady(p,id){return p.config?.modules.includes(id)&&!p.facilitiesUsed.includes(id);}
function facilityOptions(game,side) {
  const p=game.players[side];
  if(game.active!==side||actor(game)!==side||!isDeploymentPhase(game.phase))return [];
  return p.config.modules.filter(id=>!FACILITIES[id].passive&&facilityReady(p,id)).flatMap(id=>{
    if(id==="medical")return p.board.filter(u=>u.hp>0&&u.hp<maxHp(u)).map(u=>({id,target:String(u.uid)}));
    if(id==="repair"&&p.hp>=p.maxHP||id==="research"&&!p.deck.length||id==="mana"&&p.mana>=MAX_MANA||id==="observe"&&p.deck.length<2)return [];
    return id==="observe"?[{id,target:"keep"},{id,target:"swap"}]:[{id,target:""}];
  });
}
// Track restored HP separately from damage in the same action or room update.
function restoreHP(target, amount, cap) {
  const before = target.hp;
  target.hp = Math.min(cap, before + amount);
  if (target.uid === undefined && target.hp > before)
    target.workshopRestored = (target.workshopRestored ?? 0) + target.hp - before;
}

function useFacility(game,id,target="") {
  const side=actor(game);
  if(side===null||!facilityOptions(game,side).some(o=>o.id===id&&o.target===target))return false;
  const p=game.players[side];p.facilitiesUsed.push(id);
  switch(id){
    case "medical": {if (triggerFragile(game, unitKey(target), null, side)) break; const u=p.board.find(u=>String(u.uid)===target);u.hp=Math.min(maxHp(u),u.hp+2);break;}
    case "repair":restoreHP(p,2,p.maxHP);break;
    case "research":draw(game,side,1);break;
    case "mana":p.mana++;p.temporaryMana=1;break;
    case "observe":if(target==="swap")[p.deck[0],p.deck[1]]=[p.deck[1],p.deck[0]];break;
    case "deploy":p.deploymentDiscount=true;break;
  }
  log(game,p.name+" activates "+FACILITIES[id].name+".");
  return true;
}
// mana is the spendable total. Spend the shortest-lived source first, then
// the Workshop facility's turn-long mana, then ordinary mana.
function spendMana(player, cost) {
  const usable = Math.min(cost, player.usableMana ?? 0);
  player.usableMana = (player.usableMana ?? 0) - usable;
  player.temporaryMana = Math.max(0, (player.temporaryMana ?? 0) - (cost - usable));
  player.mana -= cost;
}

function clearUsableMana(player) {
  player.mana -= player.usableMana ?? 0;
  player.usableMana = 0;
}

function gainUsableMana(game, side, amount, source) {
  const player = game.players[side];
  player.usableMana = (player.usableMana ?? 0) + amount;
  player.mana += amount;
  const duration = game.phase === "interrupt" && !game.window.resolvingLead ? "Interrupt window" : "Deployment";
  log(game, `${source.name} gives ${player.name} ${amount} Usable Mana for this ${duration}.`, "tactic");
  battleEffect(game, player, source, `+${amount} Usable Mana`);
}

export function manaActions(game, side = actor(game)) {
  if (side === null || side !== actor(game) || game.window?.used[side] ||
      !(isDeploymentPhase(game.phase) || game.phase === "interrupt")) return [];
  return availableManaActions(game.players[side], game.players[other(side)]);
}

function availableManaActions({ board, hand, capacity }, rival) {
  const actions = [];
  for (const unit of board) {
    const { exhaustMana, behindCapacityBonus = 0 } = card(unit.id);
    const amount = (exhaustMana ?? 0) + (capacity < rival.capacity ? behindCapacityBonus : 0);
    if (amount && !stopped(unit)&& !unit.fresh && !unit.exhausted) actions.push({ kind: "exhaust", uid: unit.uid, amount });
  }
  for (const entry of hand) {
    const definition = card(entry.id);
    if (definition.deleteFromHand) actions.push({ kind: "delete", uid: entry.uid, amount: definition.onDeleteHand.amount });
  }
  return actions;
}

function deleteFromHand(game, side, uid) {
  const player = game.players[side];
  const index = player.hand.findIndex(entry => entry.uid === uid);
  if (index < 0) return;
  const [entry] = player.hand.splice(index, 1);
  const source = card(entry.id);
  if (source.onDeleteHand) {
    log(game, `${player.name} Deletes ${source.name} from hand.`);
    effect(game, side, source.onDeleteHand, "", source);
  }
}

export function useManaAction(game, uid) {
  const side = actor(game);
  const action = manaActions(game, side).find(option => option.uid === uid);
  if (!action) return false;
  if (action.kind === "delete") deleteFromHand(game, side, uid);
  else {
    const unit = game.players[side].board.find(entry => entry.uid === uid);
    unit.exhausted = true;
    log(game, `${name(game, side)} exhausts ${card(unit.id).name}.`);
    gainUsableMana(game, side, action.amount, card(unit.id));
  }
  return true;
}

// Fireball resolves in the original Deployment, after the response step ends.
export function resolutionMana(game, side) {
  const player = game.players[side];
  if (game.window?.resumePhase && game.active === side && !game.window.resolvingLead) {
    return player.mana - (player.usableMana ?? 0) + (game.window.deploymentMana ?? 0);
  }
  return player.mana;
}

function newGame(decks, { names = ["Workshop A", "Workshop B"], first = 0, random = Math.random, configurations = [], commission = false } = {}) {
  if (decks.length !== 2 || !decks.every(commission ? validCommissionDeck : validDeck)) {
    if (commission) throw new Error(`Commission decks need ${DECK_SIZE}–${COMMISSION_MAX} legal cards within copy limits.`);
    throw new Error(`Each deck needs exactly ${DECK_SIZE} valid cards and up to ${MAX_COPIES} copies of each card, or one for Unique cards.`);
  }
  const game = {
    initialDecks:decks.flat().length,seq: 0, first, active: first, commission, turn: 0, phase: "mulligan", choosing: first, winner: undefined, random,
    attacks: [], blocks: [], lastClash: [], window: null, thaws: [], thawResume: null, log: [], players: [],
    absoluteZeroSources: new Set(),
  };
  game.players = decks.map((ids, side) => ({
    name: names[side], config: normalizeConfig(configurations[side]), facilitiesUsed: [], temporaryMana:0, usableMana:0, deploymentDiscount:false, maxHP:START_HP+normalizeConfig(configurations[side]).reinforce, hp: START_HP+normalizeConfig(configurations[side]).reinforce, ward: 0, baseCapacity: 0, capacity: 0, mana: 0, manaBoosts: 0, fatigue: 0, affinities: [],
    deck: shuffled(ids.map((id) => ({ id, uid: ++game.seq })), random),
    hand: [], discard: [], board: [],
  }));
  // Roll once per Chihiro instance, even if revealed or deployed directly from deck.
  for (const player of game.players) for (const entry of player.deck) {
    if (entry.id==="chihiro") entry.specialArt=rollArtwork(card(entry.id),random);
  }
  game.players.forEach((_, side) => draw(game, side, 5));
  log(game, `${name(game, first)} has the first turn.`);
  return game;
}

function actor(game) {
  if(game.requests?.length&&game.phase!=="over")return game.requests[0].side; switch (game.phase) {
    case "over": return null;
    case "mulligan": return game.choosing;
    case "interrupt": return game.window.actor;
    case "block": return other(game.active);
    case "sound-depths": return game.depths.side;
    case "thaw": return game.thaws[0].side;
    default: return game.active;
  }
}

function checkWin(game) {
  const [a, b] = game.players.map((player) => player.hp <= 0);
  if (!a && !b) return false;
  game.winner = a && b ? null : a ? 1 : 0;
  game.players.forEach(clearUsableMana);
  game.phase = "over";
  game.window = null;
  log(game, game.winner === null ? "Both Workshops fell. Draw." : `${name(game, game.winner)} wins the duel.`, "result");
  return true;
}

const damageAfterWard = (amount, ward) => Math.max(0, amount - ward);

function hurt(target, amount, barrierAllowed=false) {
  if (target.protectedThroughTurn != null) return 0;
  let damage = damageAfterWard(amount, target.ward);
  target.ward -= amount - damage;
  if(barrierAllowed&&damage>0&&facilityReady(target,"barrier")){target.facilitiesUsed.push("barrier");damage=Math.max(0,damage-2);}
  target.hp -= damage;
  return damage;
}

function grantWard(game, recipient, amount, source) {
  if (immuneTo(recipient, source)) return;
  recipient.ward += amount;
  const name = recipient.uid === undefined ? recipient.name : card(recipient.id).name;
  log(game, `${source.name} gives Ward ${amount} to ${name}.`);
  battleEffect(game, recipient, source, `+${amount} Ward`);
}

const statusLabels = {
  burnTurns: "Burn", sleepTurns: "Sleep", confusedUntil: "Confuse", stunnedUntil: "Stun",
  blinded: "Blind", petrified: "Petrify", soaked: "Soaked", frozenUntil: "Freeze",
};

export function removableStatuses(unit) {
  // Absolute Zero prevents thawing. A newly applied Burn or Sleep starts at zero.
  return Object.keys(statusLabels).filter(field => unit[field] != null && unit[field] !== false &&
    !(field === "frozenUntil" && unit.thawLocked));
}

function cleanseStatus(game, side, unit, source) {
  const choices = removableStatuses(unit);
  if (!choices.length) return;
  const field = choices.length === 1 ? choices[0] : choices[Math.floor(game.random() * choices.length)];
  delete unit[field];
  const label = statusLabels[field];
  log(game, `${source.name} removes ${label} from ${card(unit.id).name}.`);
  battleEffect(game, unit, source, `${label} removed`, "cleanse");
  if (field === "frozenUntil") triggerOnThaw(game, side, unit);
}

function clearOverriddenStatuses(unit) {
  delete unit.confusedUntil;
  delete unit.stunnedUntil;
  delete unit.burnTurns;
  delete unit.soaked;
  delete unit.blinded;
}

const statusByEffect = {
  burn: "Burn", sleep: "Sleep", confuse: "Confuse", stun: "Stun",
  blind: "Blind", petrify: "Petrify", soak: "Soaked", freeze: "Freeze",
};

function ribbonPrevention(game, unit, kind) {
  if (!statusImmune(unit)) return false;
  const status = statusByEffect[kind];
  log(game, `Ribbon prevents ${status} on ${card(unit.id).name}.`);
  battleEffect(game, unit, card("ribbon"), `${status} prevented`, "ribbon");
  return true;
}

function applyFreeze(game, side, unit, source) {
  if (!statusCanAffect("freeze", unit)) {
    ribbonPrevention(game, unit, "freeze");
    return false;
  }
  clearOverriddenStatuses(unit);
  unit.frozenUntil = game.turn + (game.active === side ? 2 : 1);
  log(game, source.name + " freezes " + (unit.hidden ? "a hidden Unit" : card(unit.id).name) + " until the start of " + game.players[side].name + "’s next turn unless Thawed earlier.");
  battleEffect(game, unit, source, "Frozen");
  return true;
}

function statusCanAffect(kind, unit) {
  if (!unit || statusImmune(unit) || (unit.momentum && ["blind","stun"].includes(kind))) return false;
  const frozen = isFrozen(unit);
  switch (kind) {
    case "freeze": return true;
    case "petrify": return !unit.petrified && !unit.soaked;
    case "soak": return !frozen;
    case "burn": return frozen ? !unit.thawLocked : !unit.petrified && !unit.soaked && unit.burnTurns == null;
    case "sleep": return !card(unit.id).sleepImmune && !restless(unit) && !unit.petrified && !unit.soaked && unit.burnTurns == null;
    case "confuse": return !frozen && !unit.petrified && unit.sleepTurns == null &&
      unit.stunnedUntil == null && unit.confusedUntil == null;
    case "stun": return !frozen && !unit.petrified;
    case "blind": return !card(unit.id)?.blindImmune && !frozen && !unit.petrified && unit.sleepTurns == null && !unit.blinded;
    default: return false;
  }
}

function applyStatus(game, kind, unit, owner, source) {
  if (!unit || immuneTo(unit, source)) return;
  const unitName = card(unit.id).name;
  if (kind === "burn" && isFrozen(unit) && !statusImmune(unit)) {
    const reaction = fireThawReaction(unit);
    if (reaction === "Thawed") thawFromFire(game, unit, source);
    log(game, `${unitName} · ${reaction}. Burn does not apply.`, "impact");
    if (reaction !== "Thawed") battleEffect(game, unit, source, reaction);
    return;
  }
  if (!statusCanAffect(kind, unit)) {
    if (ribbonPrevention(game, unit, kind)) return;
    log(game, `${source.name} has no status effect on ${unitName}.`);
    return;
  }
  const nextOwnerTurn = game.turn + (game.active === owner ? 2 : 1);
  let label;
  switch (kind) {
    case "petrify":
      clearOverriddenStatuses(unit);
      delete unit.sleepTurns;
      unit.petrified = true;
      label = "Petrified";
      break;
    case "soak":
      if (unit.petrified) {
        delete unit.petrified;
        label = "Petrify removed";
      } else if (unit.burnTurns != null) {
        delete unit.burnTurns;
        label = "Burn removed";
      } else {
        const woke = unit.sleepTurns != null;
        delete unit.sleepTurns;
        unit.soaked = (unit.soaked ?? 0) + 1;
        label = woke ? "Woke up · Soaked" : `Soaked ×${unit.soaked}`;
      }
      break;
    case "burn":
      delete unit.sleepTurns;
      unit.burnTurns = 0;
      label = "Burning";
      break;
    case "sleep":
      delete unit.confusedUntil;
      delete unit.stunnedUntil;
      unit.sleepTurns = 0;
      label = "Sleeping";
      break;
    case "confuse":
      unit.confusedUntil = nextOwnerTurn;
      label = "Confused";
      break;
    case "stun":
      delete unit.confusedUntil;
      delete unit.sleepTurns;
      unit.stunnedUntil = nextOwnerTurn;
      label = "Stunned";
      break;
    case "blind":
      unit.blinded = true;
      label = "Blinded";
      break;
  }
  log(game, `${unitName} · ${label}.`);
  battleEffect(game, unit, source, label);
}

function fireThawReaction(unit) {
  return unit.thawLocked ? "Thaw locked" : "Thawed";
}

function thawFromFire(game, unit, source, strike) {
  battleEffect(game, unit, source, "Thawed", "thaw", strike);
  delete unit.frozenUntil;
  triggerOnThaw(game, findUnit(game, unit.uid).side, unit);
}

function damageReaction(target, amount, source, strike) {
  if (amount <= 0) return;
  if (immuneTo(target, source)) return "Light Immunity";
  if (isFrozen(target) && source?.element === "Fire") return fireThawReaction(target);
  if (source?.element === "Lightning") {
    if (target.petrified) return "Lightning immunity";
    if (target.sleepTurns != null) return "Woke up";
  }
  if (!strike && source?.element === "Water" && target.burnTurns != null) return "Burn extinguished";
}

function damageBeforeWard(target, amount, source, strike) {
  if (source?.unpreventable) return amount;
  if(target.prevent || target.divine)return 0;
  if (strike && target.id==="guardian-of-the-last-gate" && !target.blank && (strike===true || strike.blocked))
    amount=Math.max(0,amount-2);
  if (damageReaction(target, amount, source, strike)) return 0;
  return target.petrified ? Math.max(0, amount - 1) : amount;
}

// Share this path with the incoming-hit preview. An unpreventable hit
// leaves Ward, temporary protection and the Emergency Barrier intact.
function applyCardDamage(target, amount, source, strike) {
  if (source.unpreventable) {
    target.hp -= amount;
    return amount;
  }
  return hurt(target, damageBeforeWard(target, amount, source, strike), true);
}

function recordCue(game, name) {
  const counts = game.combatSounds ??= {};
  counts[name] = (counts[name] ?? 0) + 1;
}

function hitWithCard(game, target, amount, source, strike) {
  if (!strike) return resolveCardHit(game, target, amount, source, strike);
  // Keep each contact independent, including Pierce overflow.
  const contact = {...strike};
  const damage = resolveCardHit(game, target, amount, source, contact);
  if (contact.blocked && target.uid !== undefined) recordCue(game, "Blocked");
  if (amount > 0) {
    contact.sound = damage > 0 ? (target.uid === undefined ? "Breach" : "Wound") : "Shield";
    recordCue(game, contact.sound);
  }
  return damage;
}

function resolveCardHit(game, target, amount, source, strike) {
  if (target.divine && !source.unpreventable && amount>0 && target.protectedThroughTurn==null) {
    delete target.divine;
    const before=target.hp;
    restoreHP(target,Math.min(5,amount),target.maxHP??START_HP);
    log(game,"Divine Intervention prevents "+amount+" damage and heals "+(target.hp-before)+" HP.");
    battleEffect(game,target,card("divine-intervention"),"Damage prevented","clash",strike);
    return 0;
  }
  if(target.convert&&!(source.id==="starlight-javelin"&&source.unpreventable)){
    if (strike && amount > 0) battleEffect(game,target,source,"Damage converted","clash",strike);
    restoreHP(target,amount,target.maxHP??maxHp(target));return 0}
  if(target.prevent&&!source.unpreventable){
    if (strike && amount > 0) battleEffect(game,target,source,"Damage prevented","clash",strike);
    return 0;
  }
  const kind = strike ? "clash" : "hit";
  const reaction = !source.unpreventable && damageReaction(target, amount, source, strike);
  if (reaction) {
    if (reaction === "Thawed") {
      thawFromFire(game, target, source, strike);
    } else if (reaction === "Woke up") delete target.sleepTurns;
    else if (reaction === "Burn extinguished") delete target.burnTurns;
    log(game, `${card(target.id).name} · ${reaction}. ${source.name} deals no damage.`, "impact");
    if (reaction !== "Thawed") battleEffect(game, target, source, `${reaction} · No damage`, kind, strike);
    return 0;
  }
  const wardBefore = target.ward;
  const barrierReady=facilityReady(target,"barrier");
  const damage = applyCardDamage(target, amount, source, strike);
  if(barrierReady&&!facilityReady(target,"barrier"))log(game,target.name+" triggers Emergency Barrier.");
  const absorbed = wardBefore - target.ward;
  if (amount > 0 || (strike && !strike.counter)) {
    const wardLabel = absorbed > 0 ? `Ward absorbed ${absorbed}` : "";
    const label = damage > 0 ? `−${damage} HP${wardLabel ? ` · ${wardLabel}` : ""}`
      : amount === 0 ? "0 damage"
      : wardLabel || "Damage prevented";
    const owner = game.players.find(p => p.board.includes(target));
    const recipient = target.name || (owner ? owner.name + "’s " : "") + (target.hidden ? "hidden Unit" : card(target.id).name);
    const lane = strike ? "Lane " + strike.lane + (strike.counter ? " counter" : "") + " · " : "";
    log(game, lane + (source?.name || "Damage") + " → " + recipient + " · " + label + " (" + Math.max(0, target.hp) + " HP left).");
    battleEffect(game, target, source, label, kind, strike);
  }
  return damage;
}

function rollArtwork(definition, random) {
  if (definition.artVariants?.length) {
    const variants = definition.artVariants;
    const total = variants.reduce((sum, variant) => sum + variant.weight, 0);
    let ticket = Math.floor(random() * total);
    for (const variant of variants) {
      if (ticket < variant.weight) return variant.id;
      ticket -= variant.weight;
    }
    return variants.at(-1).id;
  }
  if (!definition.specialArt && !definition.alternateArt) return false;
  const roll = random(), special = definition.specialArt?.chance ?? 0;
  if (roll < special) return true;
  const rare = special + (definition.alternateSpecialArt?.chance ?? 0);
  if (roll < rare) return "alternate-special";
  if (roll < rare + (definition.alternateArt?.chance ?? 0)) return "alternate";
  return false;
}
function putDeckCardInHand(game, player, entry) {
  const definition = card(entry.id);
  if (!(entry.id==="chihiro" && entry.specialArt!=null) && (definition.artVariants?.length || definition.specialArt || definition.alternateArt)) entry.specialArt = rollArtwork(definition, game.random);
  player.hand.push(entry);
}

function draw(game, side, count) {
  const player = game.players[side];
  const drawn = Math.min(count, player.deck.length);
  if (drawn) log(game, player.name + " draws " + drawn + " card" + (drawn === 1 ? "" : "s") + " (" + (player.deck.length - drawn) + " left in deck).");
  for (let i = 0; i < count; i++) {
    if (player.deck.length) putDeckCardInHand(game, player, player.deck.shift());
    else {
      player.fatigue++;
      hurt(player, player.fatigue);
      log(game, `${player.name} takes ${player.fatigue} Fatigue damage.`, "impact");
    }
  }
}

function triggerOnThaw(game, side, unit) {
  unit.thawTurn=game.players[side].thawTurn=game.turn
  const definition = card(unit.id);
  log(game, game.players[side].name + "’s " + (unit.hidden ? "hidden Unit" : definition.name) + " thaws.");
  if (definition.onThaw) {
    battleEffect(game, unit, game.players[side], "On Thaw", "on-thaw");
    game.thaws.push({ side, id: unit.id });
    log(game, `${definition.name} triggers On Thaw.`);
  }
}

function thawTargets(game) {
  const pending = game.thaws[0];
  if (!pending) return [];
  return game.players[other(pending.side)].board.filter(unit => canTarget(unit) && statusCanAffect("freeze", unit))
    .map((unit) => unitKey(unit.uid));
}

function resumeAfterThaw(game, next) {
  while (game.thaws.length) {
    if (thawTargets(game).length) {
      game.thawResume = next;
      game.phase = "thaw";
      return;
    }
    draw(game, game.thaws.shift().side, 1);
    if (checkWin(game)) return;
  }
  game.thawResume = null;
  if(next==="cycle31")openCycle(game); else if (next === "block") beginBlocking(game);
  else if (next === "combat") combat(game);
  else if (next === "after-damage") {
    const defender = game.players[other(game.active)];
    const available = availableManaActions(defender, game.players[game.active]).reduce((mana, action) => mana + action.amount, defender.mana);
    if (game.lastClash.length && game.players[game.active].board.some(unit => !immuneTo(unit, card("radiant-barrier"))) && deployableCards(defender).some(entry =>
        entry.id === "radiant-barrier" && (defender.faceDown?.includes(entry) ||
        available >= manaCost(defender, card(entry.id))))) {
      openWindow(game, "after-damage");
    } else beginPostAttackDeployment(game);
  }
  else if (next === "finish-combat") beginPostAttackDeployment(game);
  else if (next === "end-turn") endTurn(game);
  else if (next === "start-deployment") beginDeployment(game);
  else game.phase = next;
}

// Only selected targets trigger Fragile. Combat, area and random effects bypass this path.
function triggerFragile(game, key, source, side) {
  if (key?.[0] !== "u") return false;
  const unit = findUnit(game, Number(key.slice(1)))?.unit;
  if (!unit || !card(unit.id).fragile || isShatterable(unit)) return false;
  log(game, "🍷 Fragile — " + card(unit.id).name + " is sacrificed.");
  battleEffect(game, unit, source, "Fragile", "leave", undefined, { style: "fragile", side });
  unit.hp = 0;
  cleanDefeated(game);
  return true;
}

function resolveThaw(game, target) {
  if (game.phase !== "thaw" || !thawTargets(game).includes(target)) return false;
  const { side, id } = game.thaws.shift();
  const unit = findUnit(game, Number(target.slice(1))).unit;
  if (!triggerFragile(game, target, card(id), side)) {
    applyFreeze(game, side, unit, card(id));
    log(game, `${card(id).name} freezes ${card(unit.id).name} and draws a card.`, "impact");
  }
  draw(game, side, 1);
  if (!checkWin(game)) resumeAfterThaw(game, game.thawResume);
  return true;
}

function depthChoices(game) {
  if (game.phase !== "sound-depths") return [];
  const { side, count, selected, searchUnit } = game.depths;
  if (game.depths.findPotion) return game.players[side].deck.slice(0, count).filter(entry => card(entry.id).subtype === "Potion");
  if(searchUnit)return game.players[side].deck.filter(entry=>card(entry.id).type==="Unit");
  return game.players[side].deck.slice(0, count).filter(({ uid }) => uid !== selected);
}

function chooseDepthCard(game, uid) {
  const choices = depthChoices(game);
  const noPotion = game.phase === "sound-depths" && game.depths.findPotion && !choices.length;
  if (noPotion ? uid !== 0 : !choices.some(entry => entry.uid === uid)) return false;
  const { side, count, selected, resume, searchUnit } = game.depths;
  if (game.depths.findPotion) {
    const player = game.players[side];
    const top = player.deck.splice(0, count);
    if (!noPotion) putDeckCardInHand(game, player, top.splice(top.findIndex(entry => entry.uid === uid), 1)[0]);
    player.deck.push(...top);
    log(game, noPotion ? "René finds no Potion." : `${player.name} puts a Potion into hand with René.`);
    delete game.depths;
    resumeAfterThaw(game, resume);
    return true;
  }
  if(searchUnit){const player=game.players[side];const entry=player.deck.splice(player.deck.findIndex(e=>e.uid===uid),1)[0];putDeckCardInHand(game,player,entry);log(game,player.name+" reveals and adds "+card(entry.id).name+" to hand with Elu.");player.deck=shuffled(player.deck,game.random);delete game.depths;resumeAfterThaw(game,resume);return true;}
  if(game.depths.stray){
    const p=game.players[side],top=p.deck.splice(0,count),entry=top.find(e=>e.uid===uid)
    putDeckCardInHand(game,p,entry);p.discard.push(...top.filter(e=>e!==entry));p.hp-=card(entry.id).cost
    delete game.depths;if(!checkWin(game))resumeAfterThaw(game,resume);return true
  }
  if (selected === undefined && count === 3) {
    game.depths.selected = uid;
    return true;
  }
  const player = game.players[side];
  const toHand = selected ?? uid;
  const revealed = player.deck.splice(0, count);
  putDeckCardInHand(game, player, revealed.find((entry) => entry.uid === toHand));
  const remaining = revealed.filter((entry) => entry.uid !== toHand);
  if (selected !== undefined) {
    player.deck.push(remaining.find((entry) => entry.uid === uid), remaining.find((entry) => entry.uid !== uid));
  } else {
    player.deck.push(...remaining);
  }
  log(game, `${name(game, side)} puts a card into hand with Sound the Depths.`);
  delete game.depths;
  resumeAfterThaw(game, resume);
  return true;
}

function startTurn(game, side) {
  game.active = side;
  game.turn++;
  const active=game.players[side]
  delete active.foundation;
  for(const u of allUnits(game)){
   if(u.revert===game.turn){const {id,hp,glitch,mock}=u.original;Object.assign(u,{id,hp,glitch,mock});delete u.original;delete u.revert}
   if(u.hidden===game.turn)delete u.hidden
  }
  for(const due of active.hides||[])if(due===game.turn&&active.board.length)
   ask(game,side,"Hide an ally?",[...active.board.map(u=>({id:String(u.uid),label:card(u.id).name})),{id:"skip",label:"Skip"}],{hide:true})
  active.hides=[]
  for(let i=0;i<Math.min(active.wildfire||0,active.loss||0);i++)
    ask(game,side,"Cleansing Wildfire · Recover 1 Mana Capacity for free?",[{id:"restore",label:"Recover 1 Capacity"},{id:"skip",label:"Skip"}],{wildfire:true})
  delete active.wildfire
  game.attacks = [];
  game.blocks = [];
  const thawLockEnded = game.absoluteZeroSources.delete(side) && game.absoluteZeroSources.size === 0;
  if (thawLockEnded) log(game, "Absolute Zero ends. Units can thaw again.");
  for (const [owner, { board }] of game.players.entries()) {
    for (const unit of board) {
      const wasFrozen = isFrozen(unit);
      if (unit.frozenUntil != null && game.turn >= unit.frozenUntil) delete unit.frozenUntil;
      if (thawLockEnded) delete unit.thawLocked;
      if (wasFrozen && !isFrozen(unit)) triggerOnThaw(game, owner, unit);
    }
  }
  const player = game.players[side];
  log(game, "Refresh Step");
  for (const unit of player.board) {
    unit.exhausted = false;
    unit.fresh = false;
  }
  log(game, "Draw Step");
  if (game.turn > 1) draw(game, side, 1);
  if (checkWin(game)) return;
  player.baseCapacity = Math.min(BASE_MANA_CAP, player.baseCapacity + 1);
  player.capacity = Math.min(MAX_MANA, Math.max(0,player.baseCapacity + player.manaBoosts + (player.taxBonus||0)-(player.loss||0)));
  player.mana = player.capacity;
  log(game, `Attunement Step: ${player.name} readies ${player.mana} mana (${player.baseCapacity} base + ${player.manaBoosts + (player.taxBonus||0)} bonus).`);
  resumeAfterThaw(game, "cycle31");
}

function mulligan(game, ids) {
  if (game.phase !== "mulligan") return false;
  const player = game.players[game.choosing];
  const selected = new Set(ids);
  if ([...selected].some((uid) => !player.hand.some((entry) => entry.uid === uid))) return false;
  const replacements = player.hand.filter((entry) => selected.has(entry.uid));
  player.hand = player.hand.filter((entry) => !selected.has(entry.uid));
  draw(game, game.choosing, replacements.length);
  player.deck.push(...replacements);
  log(game, `${player.name} ${replacements.length ? `replaces ${replacements.length} opening cards` : "keeps the opening hand"}.`);
  if (game.choosing === game.first) game.choosing = other(game.first);
  else startTurn(game, game.first);
  return true;
}

function manaBoostAmount(player) {
  if (player.boostBlocked || player.manaBoosts >= MAX_MANA_BOOSTS) return 0;
  return Math.min(MANA_BOOST, MAX_MANA - player.capacity);
}

function gainAffinity(game, side, element) {
  const { affinities } = game.players[side];
  if (game.players[side].broken?.[element] || !ELEMENTS.includes(element) || affinities.includes(element)) return false;
  affinities.push(element);
  game.elementAttunes = (game.elementAttunes || 0) + 1;
  game.battleEffects?.push({ kind: "attunement", side, element });
  log(game, `${name(game, side)} attunes ${element}.`);
  return true;
}

function beginDeployment(game) {
  const side = game.active;
  // Also expire the restriction when Attunement has no choices.
  delete game.players[side].boostBlocked;
  for (const unit of game.players[side].board) {
    const definition = card(unit.id);
    if (definition.auto) effect(game, side, definition.auto, unitKey(unit.uid), definition);
    for (const { id } of unit.items) {
      const attachment = card(id);
      const instruction = bearerAutoEffect(attachment, unit);
      if (instruction) effect(game, side, instruction, unitKey(unit.uid), attachment);
    }
  }
  const player=game.players[side]
  for(const u of [...player.board])if(u.upkeep<=game.turn){
    delete u.upkeep
    if(player.mana<4)sacrificeUnit(game,side,u)
    else ask(game,side,"Keep Goblin Demolitionist?",[{id:"pay",label:"Pay 4 Mana"},{id:"sac",label:"Sacrifice"}],{upkeep:u.uid})
  }
  game.lastClash = [];
  game.phase = "deploy";
}

function recoverCapacity(game, player, source = "") {
  if(player.capacity>=MAX_MANA)return
  game.manaRecoveries = (game.manaRecoveries || 0) + 1;
  player.recoveredCapacityCount=(player.recoveredCapacityCount||0)+1;
  player.loss--;
  player.capacity++;
  if (!player.boostBlocked) player.mana++;
  const result = player.boostBlocked ? "Mana Boost blocked, no mana added" : "+1 mana";
  log(game, `${player.name} recovers 1 Mana Capacity${source} (${result}). ${player.mana} mana ready.`);
}

function attune(game, choice) {
  if (game.phase !== "attune" || game.requests?.length) return false;
  const player = game.players[game.active];
  if (choice === "skip" && player.boostBlocked && player.loss && player.capacity<MAX_MANA) return false;
  if(player.broken?.[choice])return false
  if (choice === "recover" && player.loss && player.capacity<MAX_MANA) {
    recoverCapacity(game, player);
  }
  else if (choice === "mana") {
    const amount = manaBoostAmount(player);
    if (amount === 0) return false;
    player.manaBoosts++;
    game.battleEffects?.push({ kind: "attunement", side: game.active, amount, capacity: player.capacity + amount });
    player.capacity += amount;
    player.mana += amount;
    log(game, `${player.name} gains ${amount} mana and raises capacity to ${player.capacity}.`);
  } else if (!gainAffinity(game, game.active, choice) && (choice !== "skip" || missingAffinities(player).length>0)) {
    return false;
  }
  beginDeployment(game);
  return true;
}

export function elementCosts(player, definition) {
  const required = definition.requiredElements;
  return cardElements(definition).map(element => {
    const mandatory = required ? required.includes(element) : !!definition.requiresAttunement;
    const broken = !!player?.broken?.[element];
    const active = !!player?.affinities.includes(element) && !broken;
    return {element, mandatory, active, broken,
      locked: !!player && mandatory && !active,
      extra: !!player && !mandatory && !active};
  });
}
const surcharge = (player, definition) => elementCosts(player, definition).filter(e => e.extra).length;
const manaCost = (player, definition) => Math.max(0,definition.cost +
  surcharge(player, definition) -
  (player.deploymentDiscount&&definition.type==="Unit"?1:0));
const wardWhenBlocking = (unit) => unit.ward + (card(unit.id).blockWard ?? 0);
const eligibleAttackers = (game) => game.players[game.active].board.filter((unit) =>
  !unit.hidden&&!stopped(unit)&&!unit.exhausted && canFight(unit) && !card(unit.id).cannotAttack && (!unit.fresh || card(unit.id).rush));
const eligibleBlockers = (game) => game.players[other(game.active)].board.filter((unit) => !unit.hidden&&unit.id!=="vending"&&(!stopped(unit)||unit.id==="sentinel")&&!unit.exhausted && canFight(unit) && (!unit.cannotBlock||unit.mock));
const canBlockAttacker = (blocker, attacker) => (attacker.time!=="Haste"||blocker.time==="Haste"||card(blocker.id)?.persistent||!!blocker.persistentThisTurn)&&(blocker.time!=="Slow"||attacker.time==="Slow")&&(!card(attacker.id).aerial || blocker.mock || !!(card(blocker.id).aerial || card(blocker.id).antiAir || blocker.items?.some(i=>i.id==="air-taser")));
const blockableAttackers = (game) => game.players[game.active].board
  .filter((unit) => game.attacks.includes(unit.uid) && !unit.unblockable);

function findUnit(game, uid) {
  for (const [side, player] of game.players.entries()) {
    const unit = player.board.find((entry) => entry.uid === uid);
    if (unit) return { side, unit };
  }
  return null;
}

const DRAW_CARD = "draw-card";
const HEAL_WORKSHOP = "heal-workshop";
const SKIP_RETURN = "skip-return";

function effectForTarget(game, side, instruction, key) {
  if (instruction?.kind === "damage" && instruction.blindBonus && key[0] === "u") {
    const unit = findUnit(game, Number(key.slice(1)))?.unit;
    if (unit?.blinded) return { ...instruction, amount: instruction.amount + instruction.blindBonus };
  }
  if (instruction?.kind === "damage" && instruction.bonus && key[0] === "u") {
    const unit = findUnit(game, Number(key.slice(1)))?.unit;
    if (unit && card(unit.id).element === instruction.bonus.element) {
      return { ...instruction, amount: instruction.amount + instruction.bonus.amount };
    }
  }
  if (instruction?.kind !== "windBlade") return instruction;
  const allied = game.players[side].board.some((unit) => unitKey(unit.uid) === key);
  return { ...instruction, kind: allied ? "attach" : "damage" };
}

// Preview a pending direct hit without consuming Ward, Barrier or the caster’s mana.
// Costs have already been paid. Fireball can change if its caster counters.
export function incomingDamage(game, side, move = game.window?.queue.at(-1)) {
  if (!move || move.canceled || move.side === side) return null;
  const source = card(move.entry.id);
  const target = move.target === workshopKey(side) ? game.players[side]
    : game.players[side].board.find(unit => unitKey(unit.uid) === move.target);
  if (!target || (source.type !== "Tactic" && !source.interrupt)) return null;
  const effect = effectForTarget(game, move.side, cardEffect(source, move.mode), move.target);
  let amount;
  if (effect?.kind === "fireball") amount = fireballDamage(resolutionMana(game, move.side));
  else if (effect?.kind === "damage") amount = effect.amount;
  else if (effect?.kind === "starlightJavelin" && !card(target.id)?.aerial) amount = 4;
  else if (effect?.kind === "shatter" && !isShatterable(target)) amount = effect.amount;
  else return null;
  const copy = { ...target, facilitiesUsed: [...(target.facilitiesUsed ?? [])] };
  const resolvedSource = source.id==="starlight-javelin" ? {...source,unpreventable:controlsStar(game,move.side)} : source;
  const damage = applyCardDamage(copy, amount, resolvedSource);
  return { source: source.name, target: target.uid === undefined ? "Workshop" : card(target.id).name,
    amount, damage, unpreventable: !!resolvedSource.unpreventable, hp: target.hp, lethal: copy.hp <= 0, move };
}

function targetLabel(game, key, effect) {
  if(key.startsWith("x"))return key.slice(1).split("/").map(n=>targetLabel(game,"u"+n,{target:"anyUnit"})).join(" → ");if(key.startsWith("z"))return "Break "+key.slice(1);if (key === RANDOM_ENEMY_UNIT) return "Remove a random rival Unit";
  if (key === DRAW_CARD) return "Draw a card";
  if (key === HEAL_WORKSHOP) return "Heal your Workshop by 1 HP";
  if(key==="self")return "Fenna herself"
  if(key==="decline")return "Skip Haste"
  if (key === SKIP_RETURN) return effect?.target==="optionalBlindedEnemy"?"Skip Stasis":"Skip return";
  const uid = Number(key.slice(1));
  switch (key[0]) {
    case "u": {
      const found = findUnit(game, uid);
      if (!found) return "Missing Unit";
      const owner = ["any", "anyUnit", "exhaustedUnitOrDraw", "optionalUnit", "unitOrEnemyWorkshop", "windUnit"].includes(effect?.target)
        ? `${name(game, found.side)} · ` : "";
      if (effect?.target === "exhaustedUnitOrDraw") {
        return `Freeze ${card(found.unit.id).name} · ${owner}${power(found.unit, game)}/${found.unit.hp}`;
      }
      const label = `${owner}${card(found.unit.id).name} · ${power(found.unit, game)}/${found.unit.hp}`;
      if(effect?.kind==="starlightJavelin"&&card(found.unit.id).aerial)return label+" · Delete";
      return effect?.kind === "shatter" ? `${label} · ${isShatterable(found.unit) ? "Delete" : "Deal 1 damage"}` : label;
    }
    case "p": return effect?.target === "player" && effect.kind==="drawForPlayer" ? `${name(game, uid)} · Draw ${effect.amount} cards` :
      `${name(game, uid)} · ${Math.max(0, game.players[uid].hp)} HP`;
    case "a": return `Attune ${key.slice(1)}`;
    case "d": {
      const entry = game.players.flatMap((player) => player.discard).find((item) => item.uid === uid);
      return entry ? (effect?.kind === "velmiraSupport" ? "Return " : "") + card(entry.id).name : "Missing discard";
    }
    case "i": {
      const pending = game.window?.queue.find((item) => item.entry.uid === uid);
      return pending ? `Cancel ${card(pending.entry.id).name}` : "Missing pending card";
    }
    default: return "";
  }
}

const sacrificeTargets = (game, side) => game.players[side].board
  .filter((unit) => unit.hp > 0 && !isShatterable(unit)).map((unit) => unitKey(unit.uid));

const canTarget = u => !card(u?.id)?.untargetable;
function targets(game, side, effect) {
  if (effect?.kind === "sacrifice") return sacrificeTargets(game, side);
  return targetChoices(game,side,effect).filter(key =>
    !/^u[0-9]+$/.test(key) || canTarget(findUnit(game,+key.slice(1))?.unit));
}
function targetChoices(game, side, effect) {
  const ally = game.players[side].board.map((unit) => unitKey(unit.uid));
  const foe = game.players[other(side)].board.map((unit) => unitKey(unit.uid));
  const visible=allUnits(game).filter(u=>!u.hidden||ownerOf(game,u)===side),free=visible.filter(u=>canTarget(u)&&!locked(u)),keys=xs=>xs.map(u=>unitKey(u.uid))
  switch (effect?.target) {
    case "attackingUnit":return ["pre-block","clash"].includes(game.window?.lane)?keys(combatLanes(game).map(l=>l.attacker)):[]
    case "optionalAlly":return [...ally,"decline"]
    case "lightningAlly":return [...keys(game.players[side].board.filter(x=>card(x.id).element==="Lightning")),"self"]
    case "fast":return keys(visible.filter(x=>x.time==="Haste"))
    case "allyStopped":return keys(game.players[side].board.filter(x=>stopped(x)&&!locked(x)))
    case "allyStasisCost":return keys(game.players[side].board.filter(x=>!stopped(x)&&!locked(x)&&x.hp>0))
    case "radiantStasisEnemy":return keys(game.players[other(side)].board.filter(x=>!x.hidden&&(x.blinded?!locked(x):statusCanAffect("blind",x))))
    case "optionalBlindedEnemy":return [...keys(game.players[other(side)].board.filter(x=>x.blinded&&!x.hidden&&!locked(x))),SKIP_RETURN]
    case "empty":return visible.length?[]:[""]
    case "capacity":return [1-side,side].filter(i=>{
      const {capacity,affinities}=game.players[i]
      if(capacity<=0)return false
      if(effect.kind==="loss" && effect.vortex && side===i && capacity<2)return false
      if(effect.kind==="sands")return !affinities.includes("Dark")
      if(effect.kind==="cryo")return affinities.some(e=>["Light","Water","Ice","Earth"].includes(e))
      return true
    }).map(workshopKey)
    case "break":return game.players[1-side].affinities.map(e=>"z"+e)
    case "time":case "optionalTime":return [...keys(free.filter(u=>u.time)),...(effect.target==="optionalTime"?[SKIP_RETURN]:[])]
    case "stopped":return keys(free.filter(stopped))
    case "slowed":case "optionalEnemy":{
     const a=keys(visible.filter(u=>ownerOf(game,u)!==side&&(effect.target!=="slowed"||u.time==="Slow")))
     return a.length?a:[""]
    }
    case "transfer":case "exchange":return [...free.filter(a=>a.time).flatMap(a=>free.filter(b=>a!==b).map(b=>"x"+a.uid+"/"+b.uid)),...(effect.target==="transfer"?[SKIP_RETURN]:[])]
    case "targetedPlay": {
      const choices = (game.window?.queue ?? []).filter(move => {
        const c = card(move.entry.id);
        return !move.canceled && (c.interrupt || c.type==="Tactic" || c.type==="Item")
          && (/^(?:u[0-9]+|p[01]|x[0-9]+\/[0-9]+)$/.test(move.target) || move.returns?.length);
      }).map(move => "i"+move.entry.uid);
      return choices.length ? choices : [""];
    }
    case "mist":return (game.window?.queue||[]).filter(m=>m.side!==side&&!m.canceled&&(card(m.entry.id).type==="Tactic"||card(m.entry.id).interrupt)&&[...ally,workshopKey(side)].includes(m.target)).map(m=>"i"+m.entry.uid)
    case "player": return [workshopKey(side), workshopKey(other(side))];
    case "ally": return [...ally, workshopKey(side)];
    case "enemy": return [...foe, workshopKey(other(side))];
    case "any": return [...foe, workshopKey(other(side)), ...ally, workshopKey(side)];
    case "anyUnit": return [...foe, ...ally];
    case "windUnit": return [...game.players[other(side)].board, ...game.players[side].board]
      .filter((unit) => card(unit.id).element === "Wind").map((unit) => unitKey(unit.uid));
    case "optionalUnit": return [...foe, ...ally, SKIP_RETURN];
    case "enemyWorkshop": return [workshopKey(other(side))];
    case "unitOrEnemyWorkshop": return [...foe, workshopKey(other(side)), ...ally];
    case "allyUnit": return ally;
    case "allyElementUnit": return game.players[side].board
      .filter((unit) => card(unit.id).element === effect.element).map((unit) => unitKey(unit.uid));
    case "enemyUnit": return foe;
    case "missingAffinity": {
      if (effect.kind === "protectWorkshop" && !controlsShiori(game, side)) return [""];
      const missing = missingAffinities(game.players[side]);
      return missing.length ? missing.map((element) => `a${element}`) : [""];
    }
    case "exhaustedUnitOrDraw": return [DRAW_CARD, ...game.players.flatMap((player) =>
      player.board.filter((unit) => unit.exhausted).map((unit) => unitKey(unit.uid)))];
    case "radiantResponse": return game.phase === "interrupt" ? foe : [];
    case "enemyCombatUnit": return combatLanes(game).flatMap(({ attacker, blocker }) => {
      const target = game.active === side ? blocker : attacker;
      return target ? [unitKey(target.uid)] : [];
    });
    case "velmiraSupport": return [...game.players[side].discard.filter((entry) => card(entry.id).type === "Unit").map((entry) => `d${entry.uid}`), DRAW_CARD, HEAL_WORKSHOP];
    case "discardUnit": return game.players[side].discard
      .filter((entry) => card(entry.id).type === "Unit").map((entry) => `d${entry.uid}`);
    case "cancelOrRemove": {
      const pending = (game.window?.queue ?? [])
        .filter((item) => {
          const pendingCard = card(item.entry.id);
          return item.side !== side && !item.canceled && (pendingCard.type === "Tactic" || pendingCard.interrupt);
        }).map((item) => `i${item.entry.uid}`);
      return foe.length ? [...pending, RANDOM_ENEMY_UNIT] : pending;
    }
    default: return [""];
  }
}

const cardEffect = (definition, mode) => definition.modes
  ? (mode == null ? definition.modes[0] : definition.modes.find(({ id }) => id === mode))?.effect
  : definition.effect ?? definition.enter;

function cardTargets(game, side, definition, mode) {
  const player = game.players[side];
  if(definition.id==="vanguard-barrier-elf" && player.windTurn!==game.turn)return []
  if(mode==="windRestore" && !player.loss)return []
  if(definition.id==="weasel"&&!player.discard.length)return []
  if(mode==="wakeDoll"&&player.mana<5)return []
  if(!mode&&definition.modes)return [...new Set(definition.modes.flatMap(m=>cardTargets(game,side,definition,m.id)))]
  if (definition.requiresDefeat && game.lastDefeatTurn !== game.turn) return [];
  if (elementCosts(player, definition).some(e => e.locked)) return [];
  if (definition.type === "Unit" && definition.id!=="cyclone-roc" && player.board.length >= FIELD_LIMIT) return [];
  return targets(game, side, definition.id==="collapsing-vortex" && !game.window?.queue.some(m=>m.entry.id===definition.id && m.side===side) ? {...definition.effect,vortex:true}:cardEffect(definition, mode)).filter(key =>
    key[0] !== "u" || (!game.players[1-side].board.some(u=>u.hidden&&unitKey(u.uid)===key))&&!immuneTo(findUnit(game, Number(key.slice(1)))?.unit, definition));
}

function deployDeleteChoices(player, cardIds) {
  const groups = cardIds.map((id) => ({
    id,
    choices: ["discard", "hand"].flatMap((zone) => player[zone]
      .filter((entry) => entry.id === id).map(({ uid }) => ({ uid, zone }))),
  }));
  return groups.every(({ choices }) => choices.length) ? groups : undefined;
}

export const deployableCards = player => [...(player.faceDown ?? []), ...player.hand];

function playable(game, side = actor(game)) {
  if (game.requests?.some(r=>r.guild||r.earth||r.detachFrom!=null||r.noelle||r.wind) || side === null || side !== actor(game) || (!isDeploymentPhase(game.phase) && game.phase !== "interrupt")) return [];
  const player = game.players[side];
  if (game.window?.used[side]) return [];
  return deployableCards(player).flatMap((entry) => {
    const definition = card(entry.id);
    if(entry.id==="last-stand" && player.hp>5) return [];
    if(entry.id==="eye-of-the-tempest" && game.window?.lane!=="clash") return [];
    if(entry.id==="whiteout" && !["pre-block","clash"].includes(game.window?.lane)) return [];
    if(definition.breakCost && (!player.capacity || player.foundation) || entry.id==="pressure-release" && !player.loss)return []
    if (game.phase === "interrupt" && !definition.interrupt) return [];
    // Only Barrier opens this final response. Normal counters may follow.
    if (game.window?.lane === "after-damage" && !game.window.queue.length && entry.id !== "radiant-barrier") return [];
    const free = player.faceDown?.includes(entry);
    const cost = free ? 0 : manaCost(player, definition);
    const deleteCosts = !free && definition.deployDelete && isDeploymentPhase(game.phase)
      ? deployDeleteChoices(player, definition.deployDelete) : undefined;
    if (cost > player.mana && !deleteCosts) return [];
    const choices = cardTargets(game, side, definition);
    if (!definition.deploySacrifice) {
      if (!choices.length) return [];
      const option = { entry, definition, cost, targets: choices };
      if (definition.modes) {
        option.modes = definition.modes.map((mode) => ({ ...mode, targets: cardTargets(game, side, definition, mode.id) }));
      }
      if (deleteCosts) option.deleteCosts = deleteCosts;
      if (definition.effect?.kind === "shatterstorm" && controlsRiki(game, side)) {
        option.returnTargets = targets(game, side, { target: "anyUnit" });
      }
      return [option];
    }
    const eligible = sacrificeTargets(game, side);
    const sacrifices = eligible.length >= definition.deploySacrifice.count ? eligible : [];
    if (!choices.length && !sacrifices.length) return [];
    return [{ entry, definition, cost, targets: [""], sacrifices, canDeployNormally: choices.length > 0 }];
  });
}

function recyclable(game, side = game.active) {
  if (game.requests?.some(r=>r.guild||r.noelle||r.wind) || !isDeploymentPhase(game.phase) || side !== game.active) return [];
  const { hand, mana } = game.players[side];
  return hand.filter(({ id }) => {
    const cost = card(id).recycleCost;
    return cost !== undefined && cost <= mana;
  });
}

function recycle(game, uid) {
  const side = game.active;
  const entry = recyclable(game, side).find((item) => item.uid === uid);
  if (!entry) return false;
  const player = game.players[side];
  const definition = card(entry.id);
  spendMana(player,definition.recycleCost);
  player.hand = player.hand.filter((item) => item.uid !== uid);
  player.discard.push(entry);
  log(game, `${player.name} recycles ${definition.name}.`);
  draw(game, side, 1);
  if (checkWin(game) || !definition.onRecycle) return true;
  effect(game, side, definition.onRecycle, "", definition);
  checkWin(game);
  return true;
}

function summon(game, side, entry, target,mode) {
  const player = game.players[side];
  if (player.board.length >= FIELD_LIMIT) return;
  const definition = card(entry.id);
  const unit = { ...entry, hp: definition.hp, items: [], boost: 0, ward: 0, fresh: true, exhausted: false };
  if(definition.id==="guardian-of-the-last-gate") unit.mock=true;
  if(definition.fleeting)unit.fleeting=true;
  player.board.push(unit);
  battleEffect(game, unit, definition, "Deployed", "deploy");
  if (game.absoluteZeroSources.size && statusCanAffect("freeze", unit)) {
    unit.thawLocked = true;
    log(game, `${definition.name} enters Frozen under Absolute Zero.`);
    battleEffect(game, unit, card("absolute-zero"), "Enters Frozen");
  }
  syncSiren(game)
  const enter=cardEffect(definition,mode)
  if (enter) {
    // Capture the occupied slot before On Deploy can change HP or remove a target.
    // This synchronous replay cue never hands priority to another player.
    // Summoned tokens such as Foxfire have no selected target, but still land before firing.
    game.onBattleStep?.("Deployed", {side, entry, target: target ?? "", mode,
      targetName: target ? targetLabel(game, target, enter) : ""});
    const origin = unitKey(unit.uid);
    if(!timeEffect(game,side,enter.kind,target||origin,definition,unit))effect(game, side, enter, target || origin, { ...definition, deployOrigin: origin });
  }
}

function cleanDefeated(game, afterRemoval) {
  const fallen = [];
  for (const [side, player] of game.players.entries()) {
    const defeated = player.board.filter((entry) => entry.hp <= 0);
    player.board = player.board.filter((entry) => entry.hp > 0);
    if (defeated.length) game.lastDefeatTurn = game.turn;
    for (const unit of defeated) {
      const definition = card(unit.id);
      if (!definition.token) game.players[unit.originalSide??side].discard.push(bare(unit));
      discardAttachments(game, side, unit);
      fallen.push({ unit, definition, side });
      log(game, `${definition.name} is defeated.`);
      battleEffect(game, unit, null, "Defeated", "leave");
    }
  }
  afterRemoval?.();
  for (const { unit, definition, side } of fallen) {
    if (definition.fallen === "returnSelfToHand") {
      const owner = game.players[side];
      recover(owner, unit.uid);
      if (owner.hand.some(entry => entry.uid === unit.uid))
        log(game, `${definition.name} returns to ${owner.name}’s hand.`);
    }
    if(unit.id==="stone-quarry-golem"&&!unit.sacrificed){
      const heads=game.random()<0.5
      log(game,"Stone Quarry Golem · "+(heads?"Heads — 2 damage to all Units":"Tails"))
      if(heads){
        for(const x of allUnits(game))hitWithCard(game,x,2,definition)
        cleanDefeated(game)
      }
    }
    if (definition.fallen === "draw") draw(game, side, 1);
    if (definition.fallen === "shade") summon(game, side, { id: "shade", uid: ++game.seq });
    if (definition.fallen?.kind === "randomEnemyDamage") {
      randomDamage(game, [game.players[other(side)]], definition.fallen.amount, definition);
      cleanDefeated(game);
    }
  }
  let triggered = false;
  for (const { unit, side } of fallen) {
    if (triggerUnitLeave(game, side, unit)) triggered = true;
  }
  if (triggered) cleanDefeated(game);
}

function recover(player, uid) {
  const index = player.discard.findIndex((entry) => entry.uid === uid);
  if (index >= 0) player.hand.push(...player.discard.splice(index, 1));
}

function discardAttachments(game, side, unit) {
  for (const { id, uid, owner = side } of unit.items) {
    game.players[owner].discard.push({ id, uid });
  }
}

function triggerUnitLeave(game, side, unit) {
  const player = game.players[side];
  const unitDefinition = card(unit.id);
  let triggered = false;
  if (unitDefinition.onLeave?.kind === "returnSelfToDeck") {
    // Elu’s explicit On Leave overrides her usual destination, including Delete under the current global On Leave rule.
    for (const zone of ["hand", "discard", "deck"]) player[zone] = player[zone].filter((entry) => entry.uid !== unit.uid);
    player.deck = shuffled([...player.deck, bare(unit)], game.random);
    log(game, `${unitDefinition.name} returns to ${player.name}’s deck; the deck is shuffled.`);
  }
  if (unitDefinition.onLeave?.kind === "randomEnemyDamage") {
    randomDamage(game, [game.players[other(side)]], unitDefinition.onLeave.amount, unitDefinition);
    triggered = true;
  }
  for (const item of unit.items) {
    const definition = card(item.id);
    const amount = definition.onBearerLeaveDamage;
    if (!amount) continue;
    triggered = true;
    log(game, `${definition.name} triggers as ${unitDefinition.name} leaves, dealing ${amount} damage to each Unit and the Workshop of ${player.name}.`, "impact");
    for (const ally of player.board) hitWithCard(game, ally, amount, definition);
    hitWithCard(game, player, amount, definition);
  }
  return triggered;
}

function moveUnitsOffField(game, moves, source) {
  for (const { side, unit, destination, label } of moves) {
    const player = game.players[side];
    battleEffect(game, unit, source, label, "leave");
    player.board = player.board.filter((entry) => entry.uid !== unit.uid);
    if(label==="Deleted"&&unit.id==="apotheosis"&&!unit.blank)restore(game,player,unit);else if (!card(unit.id).token) {const owner=game.players[unit.originalSide??side]; (destination===player.hand?owner.hand:destination===player.discard?owner.discard:destination)?.push(bare(unit));}
    discardAttachments(game, side, unit);
  }
  for (const { side, unit } of moves) triggerUnitLeave(game, side, unit);
}

function randomDamage(game, workshops, amount, source, excludedUnit) {
  const candidates = workshops.flatMap((workshop) => [
    ...workshop.board.filter((unit) => unit.hp > 0 && unit !== excludedUnit), workshop,
  ]);
  const target = candidates[Math.floor(game.random() * candidates.length)];
  const damage = hitWithCard(game, target, amount, source);
  const targetName = target.uid === undefined ? target.name : card(target.id).name;
  log(game, `${source.name} deals ${damage} damage to ${targetName}.`, "impact");
}

// Guild effects use the regular decision queue. No priority passes between choices.
function guildAsk(g,side,title,choices,guild) {
  ask(g,side,title,choices,{guild});
}
function guildCleanse(g,s,u,source) {
  for (const field of removableStatuses(u)) {
    delete u[field];
    if (field==="frozenUntil") triggerOnThaw(g,s,u);
  }
  if (["Stasis","Slow"].includes(u.time)) setTime(u);
  u.cannotBlock=false;
  battleEffect(g,u,source,"Cleansed","cleanse");
}
function manuscript(g,s,count) {
  const p=g.players[s];
  if (!count || !p.deck.length) {
    p.deck=shuffled(p.deck,g.random);
    return;
  }
  guildAsk(g,s,"Forbidden Manuscript · Choose a card ("+count+" left)",
    p.deck.map(e=>({id:String(e.uid),label:card(e.id).name})),{kind:"search",count});
}
function recruitment(g,s) {
  const p=g.players[s], shown=p.deck.slice(0,5), choices=[];
  log(g,"Emergency Recruitment reveals "+shown.map(e=>card(e.id).name).join(", ")+".");
  for (const e of shown) {
    const d=card(e.id);
    if (d.type!=="Unit" || d.cost>3 || d.deploySacrifice || (d.breakCost && (!p.capacity || p.foundation))) continue;
    for (const mode of d.modes ?? [{}]) {
      if (mode.id==="wakeDoll") continue;
      for (const target of cardTargets(g,s,d,mode.id)) {
        choices.push({id:String(choices.length),uid:e.uid,mode:mode.id,target,
          label:[d.name,mode.label,target && targetLabel(g,target,cardEffect(d,mode.id))].filter(Boolean).join(" · ")});
      }
    }
  }
  choices.push({id:"skip",label:"Shuffle without deploying"});
  guildAsk(g,s,"Emergency Recruitment · Deploy for free",choices,{kind:"recruit"});
}
function equalPassage(g,s,kept=[]) {
  for (const side of [s,1-s]) {
    const board=g.players[side].board;
    if (!board.length || board.some(u=>kept.includes(u.uid))) continue;
    if (board.length===1) { kept.push(board[0].uid); continue; }
    guildAsk(g,side,"Equal Passage · Choose a Unit to keep",
      board.map(u=>({id:String(u.uid),label:targetLabel(g,unitKey(u.uid),{})})),{kind:"keep",s,kept});
    return;
  }
  for (const u of allUnits(g)) if (!kept.includes(u.uid) && !immuneTo(u,card("equal-passage"))) u.hp=0;
}
function chainHit(g,s,u,n) {
  const source=card("chain-overload");
  hitWithCard(g,u,n,source);
  if (u.hp>0) return;
  cleanDefeated(g);
  const keys=n===3 ? cardTargets(g,s,source) : [workshopKey(1-s),workshopKey(s)];
  if (keys.length) guildAsk(g,s,"Chain Overload · Deal "+(n-1)+" damage",
    keys.map(id=>({id,label:targetLabel(g,id,{target:"anyUnit"})})),{kind:"chain",n:n-1});
}
function guildDecision(g,r,id) {
  const s=r.side,p=g.players[s],choice=r.choices.find(c=>c.id===id),data=r.guild;
  switch(data.kind) {
    case "search":
      putDeckCardInHand(g,p,p.deck.splice(p.deck.findIndex(e=>e.uid===+id),1)[0]);
      manuscript(g,s,data.count-1);
      break;
    case "recruit": {
      const entry=id==="skip" ? null : p.deck.splice(p.deck.findIndex(e=>e.uid===choice.uid),1)[0];
      p.deck=shuffled(p.deck,g.random);
      if (entry) {
        const d=card(entry.id);
        log(g,p.name+" deploys "+d.name+" for free.");
        if (d.element==="Wind") p.windTurn=g.turn;
        if (d.breakCost) timeEffect(g,s,"loss",workshopKey(s),d);
        if (entry.id==="cyclone-roc") effect(g,s,{kind:"bounce",target:"allyUnit"},choice.target,d);
        triggerFragile(g,choice.target,d,s);
        summon(g,s,entry,choice.target,choice.mode);
      }
      break;
    }
    case "keep": equalPassage(g,data.s,[...data.kept,+id]); break;
    case "chain":
      if (data.n===2) {
        if (!triggerFragile(g,id,card("chain-overload"),s)) chainHit(g,s,findUnit(g,+id.slice(1)).unit,2);
      }
      else hitWithCard(g,g.players[+id.slice(1)],1,card("chain-overload"));
      break;
  }
  cleanDefeated(g);
  if (!checkWin(g) && !g.requests.some(pausesResolution) && g.window?.earthPaused) {
    delete g.window.earthPaused;
    closeWindow(g);
  }
  return true;
}

function effect(game, side, instruction, key = "", source, returns = []) {
  const player = game.players[side];
  const enemy = game.players[other(side)];
  const id = Number(key.slice(1));
  const found = key[0] === "u" ? findUnit(game, id) : null;
  const unit = found?.unit;
  if (immuneTo(unit, source)) return;
  const subject = key[0] === "p" ? game.players[id] : unit;
  const { kind, amount } = instruction;
  switch (kind) {
    case "assess": {
      const pending = key.startsWith("i") && game.window?.queue.find(m => m.entry.uid === id);
      if (pending) {
        pending.canceled = true;
        log(game, card(pending.entry.id).name+" is canceled.", "counter");
      }
      if (game.phase==="post-deploy" || game.window?.resumePhase==="post-deploy") draw(game,side,1);
      break;
    }
    case "recruit": recruitment(game,side); break;
    case "authority":
      guildCleanse(game,side,unit,source);
      unit.boost++;
      reinforce(unit,1);
      syncSiren(game);
      draw(game,side,1);
      break;
    case "foundation":
    case "guildRecover":
      for(let i=0;i<2 && player.loss;i++) windRecover(game,player,source);
      if (kind==="foundation") player.foundation=true;
      break;
    case "lastStand":
      player.protectedThroughTurn=Math.max(player.protectedThroughTurn??0,game.turn);
      break;
    case "scorch":
      for(const u of allUnits(game)) if(!immuneTo(u,source)) hitWithCard(game,u,3,source);
      for(const p of game.players) hitWithCard(game,p,2,source);
      break;
    case "overwhelm":
      unit.boost+=2;
      if(power(unit,game)>=6) unit.boost+=2;
      unit.pierceThisTurn=true;
      break;
    case "reversal":
      moveUnitsOffField(game,game.players.flatMap((p,s)=>p.board.filter(u=>!immuneTo(u,source))
        .map(unit=>({side:s,unit,destination:p.hand,label:"Returned to hand"}))),source);
      draw(game,side,1);
      draw(game,1-side,1);
      break;
    case "tomorrow":
      setTime(unit,"Stasis",throughNext(game,unit));
      draw(game,side,1);
      break;
    case "whiteout":
      for(const {attacker} of combatLanes(game)) if(!immuneTo(attacker,source)) applyFreeze(game,side,attacker,source);
      player.boostBlocked=true;
      break;
    case "shatteringPoint":
      for(const u of enemy.board) if(!immuneTo(u,source)) {
        if(isFrozen(u)) u.hp=0;
        else hitWithCard(game,u,2,source);
      }
      break;
    case "chainOverload": chainHit(game,side,unit,3); break;
    case "momentum":
      delete unit.blinded;
      delete unit.stunnedUntil;
      unit.momentum=true;
      break;
    case "tempestEye":
      game.blocks=[];
      for(const {attacker} of combatLanes(game)) if(!immuneTo(attacker,source)) attacker.boost--;
      break;
    case "favorable":
      setTime(unit,"Haste",game.turn);
      unit.pierceThisTurn=true;
      if(unit.fleeting) draw(game,side,1);
      break;
    case "divine": subject.divine=true; break;
    case "radiantRestore":
      for(const u of player.board) if(!immuneTo(u,source)) {
        guildCleanse(game,side,u,source);
        restoreHP(u,2,maxHp(u));
      }
      syncSiren(game);
      restoreHP(player,3,player.maxHP??START_HP);
      break;
    case "equalPassage": equalPassage(game,side); break;
    case "bargain":
      hitWithCard(game,player,3,source);
      draw(game,side,3);
      break;
    case "miracle": restoreHP(player,Math.max(0,10-player.hp),player.maxHP??START_HP); break;
    case "manuscript": manuscript(game,side,2); break;
    case "finalCommission":
      for(const u of player.board) {
        u.boost+=2;
        setTime(u,"Haste",game.turn);
        u.pierceThisTurn=true;
      }
      break;
    case "decree": {
      const defeated=enemy.board.filter(u=>u.hp<=3);
      for(const u of defeated) u.hp=0;
      cleanDefeated(game);
      draw(game,side,Math.min(3,defeated.length));
      break;
    }
    case "usableMana":
      gainUsableMana(game, side, amount, source);
      break;
    case "damage":
      if (subject) hitWithCard(game, subject, amount, source);
      if (instruction.draw) draw(game, side, instruction.draw);
      break;
    case "execute": {
      if (!unit) break;
      const label = executeOutcome(game, side, unit);
      if (label === "Defeated") {
        unit.hp = 0;
      } else {
        log(game, `${source.name}: ${card(unit.id).name} is ${label.toLowerCase()}.`, "impact");
        const destination = label === "Removed" ? game.players[found.side].discard : undefined;
        moveUnitsOffField(game, [{ ...found, destination, label }], source);
      }
      cleanDefeated(game);
      draw(game, side, 1);
      break;
    }
    case "shatter":
      if (!unit) break;
      if (isShatterable(unit)) {
        log(game, `${source.name} deletes ${card(unit.id).name}.`, "impact");
        moveUnitsOffField(game, [{ side: found.side, unit, label: "Deleted" }], source);
      } else {
        hitWithCard(game, unit, amount, source);
      }
      draw(game, side, 1);
      break;
    case "shatterstorm": {
      if (returns.length) {
        // The return choices are locked in before responses. A Unit may have left in the meantime.
        const moves = returns.flatMap((key) => {
          const found = findUnit(game, Number(key.slice(1)));
          return found ? [{
            ...found,
            destination: game.players[found.side].hand,
            label: card(found.unit.id).token ? "Token vanished" : "Returned to hand",
          }] : [];
        });
        if (moves.length) {
          log(game, `+Riki returns ${moves.map(({ unit }) => card(unit.id).name).join(", ")} before Shatterstorm hits.`);
          moveUnitsOffField(game, moves, source);
          cleanDefeated(game);
        }
      }

      const deleted = [];
      for (const [side, owner] of game.players.entries()) {
        for (const unit of owner.board) {
          if (isShatterable(unit)) deleted.push({ side, unit, label: "Deleted" });
          else hitWithCard(game, unit, amount, source);
        }
      }
      if (deleted.length) {
        log(game, `${source.name} deletes ${deleted.map(({ unit }) => card(unit.id).name).join(", ")}.`, "impact");
      }
      cleanDefeated(game, () => moveUnitsOffField(game, deleted, source));
      draw(game, side, 1);
      break;
    }
    case "fireball": {
      // Snapshot control after interrupts, before a self-targeted hit can defeat Aelune.
      const witch = player.board.some(unit => unit.hp > 0 && card(unit.id).characterId === "aelune");
      hitWithCard(game, subject, fireballDamage(player.mana),
        witch ? { ...source, aeluneCutIn: true } : source);
      spendMana(player, player.mana);
      break;
    }
    case "randomOtherDamage":
      randomDamage(game, game.players, amount, source, unit);
      break;
    case "findPotion": {
      const count = Math.min(amount, player.deck.length);
      if (count) {
        game.depths = { side, count, findPotion: true, resume: game.phase };
        game.phase = "sound-depths";
      }
      break;
    }
    case "randomEnemyDamage": {
      const bonus = instruction.discardedItemBonus && player.discard.some(entry => card(entry.id).type === "Item")
        ? instruction.discardedItemBonus : 0;
      randomDamage(game, [enemy], amount + bonus, source);
      break;
    }
    case "heal":
    case "healWorkshop": {
      const recipient = kind === "healWorkshop" ? player : subject;
      if (!recipient) break;
      const previous = recipient.hp;
      const { criticalWard } = instruction;
      if (criticalWard && previous <= criticalWard.maxHp) grantWard(game, recipient, criticalWard.amount, source);
      restoreHP(recipient, amount, kind === "heal" && unit ? maxHp(unit) : (recipient.maxHP??START_HP));
      battleEffect(game, recipient, source, recipient.hp > previous ? `+${recipient.hp - previous} HP` : "Already at full HP");
      if (instruction.recoverLatest) effect(game, side, { ...instruction.recoverLatest, kind: "recoverLatest" }, "", source);
      if (instruction.afterHeal) effect(game, side, instruction.afterHeal, key, source);
      if (instruction.cleanse && unit) cleanseStatus(game, found.side, unit, source);
      break;
    }
    case "velmiraSupport": {
      if (key === DRAW_CARD) { draw(game, side, 1); }
      else if (key === HEAL_WORKSHOP) {
        const previous = player.hp;
        restoreHP(player, 1, player.maxHP ?? START_HP);
        battleEffect(game, player, source, player.hp > previous ? "+1 HP" : "Already at full HP");
      } else if (key[0] === "d") {
        const entry = player.discard.find((candidate) => candidate.uid === id && card(candidate.id).type === "Unit");
        if (entry) { recover(player, id); log(game, `${player.name} returns ${card(entry.id).name} from discard to hand.`); }
      }
      break;
    }
    case "searchUnit": {
      if(player.deck.some(entry=>card(entry.id).type==="Unit")){game.depths={side,searchUnit:true,resume:game.phase};game.phase="sound-depths";}
      else{player.deck=shuffled(player.deck,game.random);log(game,player.name+" finds no Unit with Elu and shuffles the deck.");}
      break;
    }
    case "soundDepths": {
      const count = Math.min(amount, player.deck.length);
      if (count) game.depths = { side, count };
      break;
    }
    case "gambit": {
      const placed = player.deck.splice(0, amount);
      (player.faceDown ??= []).push(...placed);
      log(game, game.players[side].name + " sets " + placed.length + " cards face down until turn end.");
      draw(game, side, amount);
      break;
    }
    case "drawForPlayer": {
      const count = Math.min(amount, game.players[id].deck.length);
      game.battleEffects?.push({ kind: "tidalDraw", recipient: id, count, missed: amount - count });
      log(game, name(game, id) + " draws " + amount + " cards with " + source.name + ".");
      draw(game, id, amount);
      break;
    }
    case "randomDiscard": {
      if (!enemy.hand.length) break;
      const index = Math.floor(game.random() * enemy.hand.length);
      const [discarded] = enemy.hand.splice(index, 1);
      enemy.discard.push(discarded);
      const label = `Dropped ${card(discarded.id).name}`;
      log(game, `${source.name} · On Hit Workshop · ${enemy.name} drops ${card(discarded.id).name} at random.`);
      battleEffect(game, enemy, source, label);
      break;
    }
    case "draw": draw(game, side, amount); break;
    case "attune":
      if (key[0] === "a") gainAffinity(game, side, key.slice(1));
      if (instruction.draw) draw(game, side, instruction.draw);
      break;
    case "freezeExhaustedOrDraw":
      if (unit?.exhausted) {
        applyFreeze(game, side, unit, source);
      } else {
        draw(game, side, 1);
      }
      break;
    case "protectWorkshop": {
      player.ward += amount;
      if (missingAffinities(player).length === 0) {
        const throughTurn = game.turn + (game.active === side ? 1 : 2);
        player.protectedThroughTurn = throughTurn;
        log(game, `${player.name} is protected from damage through turn ${throughTurn}.`);
      }
      if (key[0] === "a" && controlsShiori(game, side)) gainAffinity(game, side, key.slice(1));
      battleEffect(game, player, source, `+${amount} Ward`);
      break;
    }
    case "windWall":
      for (const ally of player.board) grantWard(game, ally, amount, source);
      break;
    case "galeVolley":
      for (const defender of enemy.board) hitWithCard(game, defender, amount, source);
      break;
    case "ward":
    case "selfWard": {
      const recipient = kind === "ward" ? subject : unit;
      if (!recipient) break;
      grantWard(game, recipient, amount, source);
      if (instruction.removeAttachment && unit?.items.length) {
        // The rival chooses the first option. Prefer removing a restraint over losing equipment.
        const choices = [{id:"keep", label:"Keep all attachments"}];
        for (const item of unit.items) {
          const def = card(item.id);
          const option = {id:String(item.uid), label:`Remove ${def.name} #${item.uid}`};
          if (def.preventsCombat || def.continuousTime === "Stasis") choices.unshift(option);
          else choices.push(option);
        }
        ask(game, side, `Remove a card attached to ${card(unit.id).name}?`, choices, {detachFrom:unit.uid});
      }
      break;
    }
    case "radiantBarrier": {
      if (!unit) break;
      applyStatus(game, "blind", unit, found.side, source);
      const pair = game.blocks.find(({ attack }) => attack === unit.uid);
      const blocker = pair && findUnit(game, pair.block);
      if (blocker?.side === side) grantWard(game, blocker.unit, amount, source);
      break;
    }
    case "quickstrike":
      if (unit) {
        unit.quickstrikeThisTurn = true;
        battleEffect(game, unit, source, "Quickstrike");
        log(game, `${card(unit.id).name} gains Quickstrike until end of turn.`);
      }
      break;
    case "exhaust":
    case "mandatoryBreak": {
      if (!unit) break;
      if (unit.exhausted) {
        if (kind === "exhaust") break;
        applyStatus(game, "sleep", unit, found.side, source);
      } else if (!restless(unit)) {
        unit.exhausted = true;
        log(game, `${card(unit.id).name} is Exhausted.`);
        battleEffect(game, unit, source, "Exhausted");
      } else {
        log(game, `${card(unit.id).name} resists Exhaustion through Restless.`);
      }
      if (instruction.draw) draw(game, side, 1);
      break;
    }
    case "blindAll":
      for (const target of enemy.board) {
        if (statusImmune(target) || statusCanAffect("blind", target)) applyStatus(game, "blind", target, other(side), source);
      }
      break;
    case "confuse":
    case "stun":
    case "petrify":
    case "soak":
    case "sleep":
    case "burn":
    case "blind":
      applyStatus(game, kind, unit, found?.side, source);
      break;
    case "freeze":
      if (unit) applyFreeze(game, side, unit, source);
      break;
    case "absoluteZero":
      game.absoluteZeroSources.add(side);
      for (const { board } of game.players) {
        for (const target of board) {
          if (!statusCanAffect("freeze", target)) {
            ribbonPrevention(game, target, "freeze");
            continue;
          }
          clearOverriddenStatuses(target);
          target.thawLocked = true;
          battleEffect(game, target, source, "Frozen · Thaw locked");
        }
      }
      log(game, `${source.name} freezes all susceptible Units and locks thawing until ${player.name}’s next turn.`);
      break;
    case "boostAll":
      if (!player.board.length) battleEffect(game, player, source, "No Units", "status", undefined,
        { style: "rally", side, empty: true });
      for (const ally of player.board) {
        ally.boost += amount;
        battleEffect(game, ally, source, `+${amount} ATK`, "status", undefined, { style: "rally", side });
      }
      break;
    case "boost":
      if (unit && (instruction.maxDeckSize === undefined || player.deck.length <= instruction.maxDeckSize)) {
        unit.boost += amount;
        battleEffect(game, unit, source, `+${amount} ATK`);
      }
      break;
    case "unblockable": {
      if (!unit) break;
      unit.unblockable = true;
      battleEffect(game, unit, source, "Unblockable this turn");
      const block = game.blocks.find((pair) => pair.attack === unit.uid);
      if (block) {
        game.blocks = game.blocks.filter((pair) => pair !== block);
        const blocker = findUnit(game, block.block)?.unit;
        if (blocker) battleEffect(game, blocker, source, "Block canceled");
        log(game, `${source.name} cancels the block on ${card(unit.id).name}.`);
      }
      break;
    }
    case "tokens":
      for (let i = 0; i < amount; i++) summon(game, side, { id: instruction.token ?? "clay", uid: ++game.seq });
      break;
    case "icicleDisaster": {
      const freeze = controlsEdelweiss(game, side);
      let frozen = 0;
      for (const defender of enemy.board) {
        hitWithCard(game, defender, amount, source);
        if (freeze && defender.hp > 0 && applyFreeze(game, side, defender, source)) frozen++;
      }
      if (frozen) log(game, `${source.name} freezes ${frozen} surviving ${frozen === 1 ? "Unit" : "Units"}.`, "impact");
      break;
    }
    case "fireWall":
      for (const defender of enemy.board) {
        hitWithCard(game, defender, amount, source);
        defender.cannotBlock = true;
        if (defender.hp > 0) battleEffect(game, defender, source, "Can’t block");
      }
      break;
    case "sacrifice":
      if (unit) {
        battleEffect(game, unit, source, "Sacrificed", "leave");
        unit.hp = 0;
        cleanDefeated(game);
        draw(game, side, amount);
      }
      break;
    case "recover": recover(player, id); break;
    case "recoverLatest": {
      const { cardType, element, interruptOnly } = instruction;
      const prior = player.discard.slice().reverse().find(({ id }) => {
        const definition = card(id);
        return definition.type === cardType
          && (!element || definition.element === element)
          && (!interruptOnly || definition.interrupt);
      });
      if (prior) {
        recover(player, prior.uid);
        log(game, `${player.name} returns ${card(prior.id).name} from discard to hand.`);
      }
      break;
    }
    case "bounce": {
      if (!unit) break;
      const owner = game.players[found.side];
      const definition = card(unit.id);
      const label = definition.token ? "Token vanished" : "Returned to hand";
      log(game, definition.token ? `${definition.name} vanishes.` : `${definition.name} returns to ${owner.name}’s hand.`);
      moveUnitsOffField(game, [{ side: found.side, unit, destination: owner.hand, label }], source);
      if (found.side !== side && instruction.drawOnEnemy) {
        if (player.deck.length) log(game, `${player.name} draws a card from ${source.name}.`);
        draw(game, side, instruction.drawOnEnemy);
      }
      break;
    }
    case "returnAllUnits": {
      const moves = game.players.flatMap((owner, side) => owner.board.map((unit) => ({
        side, unit, destination: owner.hand, label: card(unit.id).token ? "Token vanished" : "Returned to hand",
      })));
      log(game, `${source.name} clears both fields.`);
      moveUnitsOffField(game, moves, source);
      break;
    }
    case "cancelOrRemove": {
      if (key === RANDOM_ENEMY_UNIT) {
        const removed = enemy.board[Math.floor(game.random() * enemy.board.length)];
        if (removed) {
          log(game, `${card(removed.id).name} is removed.`);
          moveUnitsOffField(game, [{ side: other(side), unit: removed, destination: enemy.discard, label: "Removed" }], source);
        }
      } else {
        const pending = game.window?.queue.find((item) => item.entry.uid === id);
        if (pending) {
          pending.canceled = true;
          log(game, `${card(pending.entry.id).name} is canceled.`, "counter");
        }
      }
      break;
    }
  }
  cleanDefeated(game);
}

function openWindow(game, lane, lead = null) {
  // A response window pauses the current Deployment's Usable Mana.
  const deploymentMana = lead ? game.players[lead.side].usableMana ?? 0 : 0;
  game.players.forEach(clearUsableMana);
  game.window = {
    deploymentMana,
    lane,
    actor: lead ? other(lead.side) : lane === "clash" ? game.active : other(game.active),
    used: [false, false],
    initialPass: false,
    queue: lead ? [lead] : [],
    resumePhase: lead ? game.phase : null,
  };
  game.phase = "interrupt";
  log(game, `${interruptTitle(game.window)} window opens.`);
}

function resolveCard(game, side, entry, definition, target, returns = [], mode) {
  if (definition.type === "Unit") {
    summon(game, side, entry, target,mode);
    return;
  }
  const instruction = effectForTarget(game, side, cardEffect(definition, mode), target);
  if (instruction.kind === "attach") {
    const bearer = findUnit(game, Number(target.slice(1))).unit;
    bearer.items.push({ ...entry, owner: side });
    syncAttachments(bearer);
    if (definition.statusImmune) {
      battleEffect(game, bearer, definition, "New statuses blocked");
    }
    const hpBonus=attachmentHpBonus(bearer,definition);
    if (hpBonus) bearer.hp = definition.healOnAttach ? maxHp(bearer) : bearer.hp + hpBonus;
    battleEffect(game, bearer, definition, definition.type === "Tactic" ? "Enchant attached" : "Item attached");
  } else {
    if(instruction.kind==="bind"){
      const u=findUnit(game,+target.slice(1))?.unit
      if(u){u.items.push({...entry,owner:side});syncAttachments(u);checkOvercharge(game);return}
    }
    if(!definition.deleteAfter) game.players[side].discard.push(entry);
    else log(game,definition.name+" is Deleted after resolution.");
    if(!timeEffect(game,side,instruction.kind,target,definition))effect(game, side, instruction, target, definition, returns);
  }
}

// Reuse the existing Earth choice pause so earlier queued effects wait for the decision.
const pausesResolution = request => request.guild || request.earth || request.detachFrom != null;
function closeWindow(game) {
  const window = game.window;
  for (const move of [...window.queue].reverse()) {
    if (window.resumePhase && move === window.queue[0]) {
      game.players.forEach(clearUsableMana);
      window.resolvingLead = true;
      const player = game.players[move.side];
      player.usableMana = window.deploymentMana ?? 0;
      player.mana += player.usableMana;
    }
    const definition = card(move.entry.id);
    const independentHeal = cardEffect(definition, move.mode)?.independentHeal;
    // The Brush's affinity choice is conditional. Losing Shiori leaves its Ward intact.
    if (!move.canceled && (definition.effect?.kind === "protectWorkshop" ||
        (definition.effect?.kind==="borrowedSalvation"&&move.stasisPaid) ||
        cardTargets(game, move.side, definition, move.mode).includes(move.target))) {
      log(game, `${definition.name} resolves.`);
      resolveCard(game, move.side, move.entry, definition, move.target, move.returns, move.mode);
      game.onBattleStep?.("Resolved", move);
    } else {
      game.players[move.side].discard.push(move.entry);
      const fieldFull = definition.type === "Unit" && game.players[move.side].board.length >= FIELD_LIMIT;
      game.onBattleStep?.(move.canceled ? "Canceled" : fieldFull ? "Field full" : "Target lost", move);
      if (!move.canceled) {
        log(game, fieldFull ? `${definition.name} has no space to deploy.` : `${definition.name} loses its target.`);
      }
    }
    if(game.requests?.some(pausesResolution)){
      window.queue.splice(window.queue.indexOf(move))
      window.earthPaused=true
      return
    }
    // Only cancellation stops a separately resolving Workshop heal.
    if (!move.canceled && independentHeal) {
      effect(game, move.side, { kind: "healWorkshop", amount: independentHeal }, "", definition);
      log(game, `${definition.name} resolves its Workshop heal.`);
    }
  }
  if (!window.resumePhase) game.players.forEach(clearUsableMana);
  game.window = null;
  if (checkWin(game)) return;
  const next = window.resumePhase ?? AFTER_INTERRUPT[window.lane];
  if (game.depths) {
    game.depths.resume = next;
    game.phase = "sound-depths";
    return;
  }
  resumeAfterThaw(game, next);
}

function play(game, uid, target = "", sacrifices = [], returns = [], deletions = [], mode) {
  const side = actor(game);
  const option = playable(game, side).find(({ entry }) => entry.uid === uid);
  if (!option) return false;
  const selectedMode = option.modes?.find(({ id }) => id === (mode ?? option.modes[0].id));
  if ((mode != null || option.modes) && !selectedMode) return false;
  if (!(selectedMode?.targets ?? option.targets).includes(target)) return false;
  const player = game.players[side];
  const { entry, definition, cost } = option;
  const opensResponse = !definition.unanswerable && (definition.interrupt || definition.type === "Tactic" || definition.type === "Item");
  if (!Array.isArray(sacrifices) || !Array.isArray(returns) || !Array.isArray(deletions)) return false;
  if (new Set(returns).size !== returns.length || !returns.every((key) => option.returnTargets?.includes(key))) return false;
  const paysWithCards = deletions.length > 0;
  if (paysWithCards) {
    if (!option.deleteCosts || deletions.length !== option.deleteCosts.length ||
        !option.deleteCosts.every(({ choices }) => choices.some(({ uid }) => deletions.includes(uid)))) return false;
  } else if (cost > player.mana) return false;
  const paysSacrifice = sacrifices.length > 0;
  if (paysSacrifice) {
    if (!option.sacrifices || game.phase === "interrupt" || sacrifices.length !== definition.deploySacrifice.count ||
        new Set(sacrifices).size !== sacrifices.length || !sacrifices.every((key) => option.sacrifices.includes(key))) return false;
  } else if (option.canDeployNormally === false) return false;
  const targetEffect = cardEffect(definition, selectedMode?.id);
  const targetName = targetLabel(game, target, targetEffect);
  const targetSeparator = targetEffect?.kind === "cancelOrRemove" || definition.enter?.target ? " · " : " on ";
  const targetText = `${selectedMode ? ` · ${selectedMode.label}` : ""}${targetName ? `${targetSeparator}${targetName}` : ""}`;
  const move = { side, entry, target, targetName, canceled: false, returns: [...returns],
    mode: selectedMode?.id, modeLabel: selectedMode?.label };
  if (opensResponse) {
    const targetId = Number(target.slice(1));
    const recipient = target[0] === "u" ? findUnit(game, targetId)?.unit
      : target[0] === "p" ? game.players[targetId] : null;
    battleEffect(game, recipient, definition, "Targeted", "targeted");
  }
  if (paysWithCards) {
    player.discard = player.discard.filter((item) => !deletions.includes(item.uid));
    for (const id of deletions) deleteFromHand(game, side, id);
    log(game, `${player.name} Deletes ${option.deleteCosts.map(({ id }) => card(id).name).join(" and ")} to deploy ${definition.name} without paying its original cost.`);
  } else if (player.faceDown?.includes(entry)) {
    player.faceDown.splice(player.faceDown.indexOf(entry), 1);
    log(game, player.name + " reveals " + definition.name + " from Fortune’s Gambit for 0 Mana.");
  } else {
    const undiscounted=definition.cost+surcharge(player,definition);
    const paidMana = mode==="wakeDoll"?5:cost;
    spendMana(player,paidMana);
    log(game, player.name + " pays " + paidMana + " mana for " + definition.name + " (" + player.mana + " remaining).");
    if(player.deploymentDiscount&&definition.type==="Unit"&&undiscounted>0)player.deploymentDiscount=false;
  }
  player.hand = player.hand.filter((item) => item.uid !== uid);
  if(definition.element==="Wind")player.windTurn=game.turn
  if(definition.breakCost) timeEffect(game,side,"loss",workshopKey(side),definition)
  if(entry.id==="pressure-release")windRecover(game,player,definition)
  if(entry.id==="cyclone-roc")effect(game,side,{kind:"bounce",target:"allyUnit"},target,definition)
  if(definition.id==="borrowed-salvation"){
    const paid=findUnit(game,Number(target.slice(1)))?.unit;
    setTime(paid,"Stasis",game.turn+1);
    move.stasisPaid=true;
    log(game,card(paid.id).name+" gains Stasis through the next End Step as Borrowed Salvation’s deployment cost.");
    battleEffect(game,paid,definition,"Stasis · Deployment cost");
    syncSiren(game);
  }
  for (const key of [target, ...returns]) triggerFragile(game, key, definition, side);
  if (game.phase === "interrupt" && targetEffect?.kind === "usableMana") {
    resolveCard(game, side, entry, definition, target);
    game.onBattleStep?.("Resolved", move);
  } else if (game.phase === "interrupt") {
    game.window.used[side] = true;
    game.window.queue.push(move);
    game.onBattleStep?.("Interrupt queued", move);
    log(game, `${player.name} queues ${definition.name}${targetText}.`, "interrupt");
    if (definition.unanswerable || game.window.used.every(Boolean)) closeWindow(game);
    else game.window.actor = other(side);
  } else {
    log(game, `${player.name} deploys ${definition.name}${targetText}.`,
      definition.type === "Unit" ? "unit" : "tactic");
    if (opensResponse) {
      openWindow(game, "tactic-response", move);
      game.onBattleStep?.(`${definition.type} pending`, move);
    } else {
      if (paysSacrifice) {
        for (const unit of player.board) {
          if (!sacrifices.includes(unitKey(unit.uid))) continue;
          log(game, `${player.name} sacrifices ${card(unit.id).name}.`);
          battleEffect(game, unit, definition, "Sacrificed", "leave");
          unit.sacrificed=true;unit.hp = 0;
        }
        // Reserve the Golem’s field slot before defeat triggers can summon tokens.
        cleanDefeated(game, () => summon(game, side, entry));
        draw(game, side, definition.deploySacrifice.draw);
        log(game, `${definition.name} grants ${definition.deploySacrifice.draw} cards for the sacrifice.`);
      } else {
        resolveCard(game, side, entry, definition, target,returns,selectedMode?.id);
      }
      if (!checkWin(game) && game.thaws.length) resumeAfterThaw(game, game.phase);
    }
  }
  return true;
}

function lockDeployment(game) {
  if (game.requests?.length || !isDeploymentPhase(game.phase)) return false;
  syncSiren(game);if(game.phase==="deploy")finishGlitch(game,0);else openWindow(game,"post-deployment");
  return true;
}

// Only Clash transfers priority on an opening pass.
export function passClosesWindow(window) {
  return window.queue.length > 0 || window.initialPass || window.lane !== "clash";
}

// Earlier builds could save an empty window after priority had already passed.
export function resumePassedInterrupt(game) {
  const window = game.window;
  if (game.phase === "interrupt" && window.initialPass && !window.queue.length && window.lane !== "clash") {
    closeWindow(game);
  }
}

function passInterrupt(game, reason = "") {
  if (game.window?.earthPaused || game.phase !== "interrupt") return false;
  const window = game.window;
  log(game, `${name(game, window.actor)} passes the Interrupt${reason ? ` · ${reason}` : ""}.`);
  if (passClosesWindow(window)) {
    closeWindow(game);
  } else {
    window.initialPass = true;
    window.actor = other(window.actor);
  }
  return true;
}

function passEmptyInterrupts(game) {
  syncSiren(game);while (!game.requests?.length&&game.phase === "interrupt" && !playable(game).length && !manaActions(game).length && !abilities(game).length) {
    passInterrupt(game, "No legal Interrupt");
  }
}

const burnDamage = { name: "Burn", element: "Fire" };

// The engine rolls once. A replay receives that same face and outcome, even
// when the Unit leaves the field later in this step. Turn five is automatic.
function statusCheck(game, unit, status, action, turn) {
  const minimum = action !== "recover" ? 4 : turn < 5 ? 7 - turn : null;
  const roll = minimum === null ? null : Math.floor(game.random() * 6) + 1;
  const success = roll === null || roll >= minimum;
  const label = status === "Sleep" ? (success ? "Woke up" : "Still asleep")
    : status === "Burn" ? (success ? "Burn ended" : "Still burning")
    : (action === "attack" ? "Attack" : "Block") + (success ? " succeeds" : " fails");
  const unitName = card(unit.id).name;
  const check = turn ? `${status} turn ${turn}` : `${status} · ${action}`;
  const result = roll === null ? "Automatic" : `Rolled ${roll} · Needed ${minimum}+`;
  log(game, `${unitName} · ${check} · ${result} · ${label}.`);
  game.battleEffects?.push({
    kind: roll === null ? "recovery" : "roll", target: unitKey(unit.uid), name: unitName,
    owner: name(game, findUnit(game, unit.uid).side), status, action, turn, minimum, roll, success, label,
  });
  return success;
}

function recoverStatus(game, unit, field, label) {
  if (statusCheck(game, unit, label, "recover", ++unit[field])) delete unit[field];
}

function reclaimPair(game,p) {
  if(p.discard.length<2 || p.discard.length%2) return;
  const take=()=>p.discard.splice(Math.floor(game.random()*p.discard.length),1)[0];
  const removed=take();
  if(removed.id==="apotheosis") restore(game,p,removed);
  else log(game,p.name+"’s Reclamation Mill Deletes "+card(removed.id).name+".");
  const returned=take();
  p.deck=shuffled([...p.deck,bare(returned)],game.random);
  log(game,"Reclamation Mill shuffles "+card(returned.id).name+" into "+p.name+"’s deck.");
}

function endTurn(game) {
  finishRoot(game)
  log(game, "End Step");
  for(const [side,p] of game.players.entries()){
    for(const unit of [...p.board])if(unit.fleeting && p.board.includes(unit)){
      moveUnitsOffField(game,[{side,unit,destination:p.hand,label:"Fleeting"}],card(unit.id))
      log(game,card(unit.id).name+" returns to hand (Fleeting).")
    }
  }
  for (const owner of game.players) {
    if (!owner.faceDown?.length) continue;
    log(game, "Fortune’s Gambit removes " + owner.faceDown.length + (owner.faceDown.length === 1 ? " face-down card." : " face-down cards."));
    owner.faceDown = [];
  }
  const activePlayer=game.players[game.active];activePlayer.mana=Math.max(0,activePlayer.mana-(activePlayer.temporaryMana||0));activePlayer.temporaryMana=0;
  for (const unit of game.players[game.active].board) {
    if (unit.burnTurns != null) {
      const damage = hitWithCard(game, unit, 1, burnDamage);
      log(game, `${card(unit.id).name} takes ${damage} Burn damage.`, "impact");
      if (unit.hp > 0) recoverStatus(game, unit, "burnTurns", "Burn");
    }
    if (unit.sleepTurns != null) recoverStatus(game, unit, "sleepTurns", "Sleep");
  }
  cleanDefeated(game);
  if (checkWin(game)) return;
  for (const [side, player] of game.players.entries()) {
    delete player.convert
    for(const [e,expiry] of Object.entries(player.broken||{}))if(expiry<=game.turn){if(!player.affinities.includes(e))player.affinities.push(e);delete player.broken[e]}
    for(const u of player.board){
     if(u.until!=null&&u.until<=game.turn)setTime(u)
     if(u.overload===game.turn){
      delete u.overload
      setTime(u,"Stasis",throughNext(game,u))
     }
     if(u.tempEarth){delete u.tempEarth;u.hp=Math.min(u.hp,maxHp(u))}
     if(u.penalty){u.hp+=u.penalty;delete u.penalty}
     delete u.persistentThisTurn;delete u.prevent;delete u.convert;delete u.restless
    }
    player.ward = 0;
    delete player.divine;
    if (player.protectedThroughTurn === game.turn) delete player.protectedThroughTurn;
    for (const unit of player.board) {
      if (card(unit.id).regenerate && unit.hp < maxHp(unit)) {
        unit.hp = maxHp(unit);
        log(game, `${card(unit.id).name} regenerates to ${unit.hp} HP.`);
      }
      unit.ward = 0;
      unit.boost = 0;
      delete unit.momentum;
      delete unit.pierceThisTurn;
      if (unit.confusedUntil != null && game.turn >= unit.confusedUntil) delete unit.confusedUntil;
      if (unit.stunnedUntil != null && game.turn >= unit.stunnedUntil) delete unit.stunnedUntil;
      if (!boundWet(unit)&&unit.soaked && unit.foughtThisTurn && --unit.soaked === 0) delete unit.soaked;
      delete unit.foughtThisTurn;
      delete unit.quickstrikeThisTurn;
      delete unit.blinded;
      unit.cannotBlock = false;
      unit.unblockable = false;
    }
  }
  if (facilityReady(activePlayer,"reclamation")) reclaimPair(game,activePlayer);
  if (facilityReady(activePlayer, "marionette") && !activePlayer.board.length) {
    log(game, `${activePlayer.name}’s Marionette Workshop deploys Marionette Prototype.`, "deploy");
    summon(game, game.active, {id: "marionette-prototype", uid: ++game.seq});
  }
  checkOvercharge(game)
  if(!checkWin(game))startTurn(game, other(game.active));
}

function beginPostAttackDeployment(game) {
  finishRoot(game)
  game.attacks = [];
  game.blocks = [];
  game.phase = "post-deploy";
  log(game, "Post-Attack Deployment begins.");
}

function lockAttacks(game, ids) {
  if (game.phase !== "attack") return false;
  const legal = eligibleAttackers(game);
  if (new Set(ids).size !== ids.length || ids.some((id) => !legal.some((unit) => unit.uid === id))) return false;
  if (!ids.length) {
    log(game, `${name(game, game.active)} skips the attack.`);
    openWindow(game,"post-deployment");
  } else {
    game.attacks = [...ids];
  recordCue(game, "Declare");
    log(game, "Attack order · " + ids.map((id,i) => {
      const u = legal.find(unit => unit.uid === id);
      return (i+1) + ". " + card(u.id).name + " (" + power(u,game) + "/" + u.hp + ")";
    }).join(", "));
    for (const unit of legal) {
      if (ids.includes(unit.uid) && !restless(unit)) unit.exhausted = true;
    }
    log(game, `${name(game, game.active)} declares ${ids.length} attacker${ids.length === 1 ? "" : "s"}.`, "attack");
    openWindow(game, "pre-block");
  }
  return true;
}

function beginBlocking(game) {
  // Resolve the whole queue and any On Thaw choices before checking which
  // declared attackers remain. Attacking already exhausted most of them.
  const declaredCount = game.attacks.length;
  game.attacks = combatLanes(game).map(({ attacker }) => attacker.uid);
  if (game.attacks.length < declaredCount) recordCue(game, "Stopped");
  if (!game.attacks.length) {
    log(game, "No attackers remain to block.");
    beginPostAttackDeployment(game);
    return;
  }
  game.phase = "block";
}

function lockBlocks(game, blocks) {
  if (game.phase !== "block") return false;
  const eligible = eligibleBlockers(game);
  const attackers = blockableAttackers(game);
  if (new Set(blocks.map(({ attack }) => attack)).size !== blocks.length ||
      blocks.some(({block}) => {
        const u=eligible.find(x=>x.uid===block);
        const limit=u?.id==="guardian-of-the-last-gate" && !u.blank && game.players[1-game.active].hp<=5 ? 2 : 1;
        return blocks.filter(b=>b.block===block).length>limit;
      }) ||
      blocks.some((pair) => !attackers.some((unit) => unit.uid === pair.attack) ||
        !eligible.some((unit) => unit.uid === pair.block && canBlockAttacker(unit, attackers.find((a) => a.uid === pair.attack))))) return false;
  blocks=[...blocks]
  for(const u of eligible.filter(x=>x.mock&&!blocks.some(b=>b.block===x.uid))){
    const a=attackers.find(a=>canBlockAttacker(u,a)&&!blocks.some(b=>b.attack===a.uid))
    if(a)blocks.push({attack:a.uid,block:u.uid})
  }
  game.blocks = blocks.map((pair) => ({ ...pair }));
  if (blocks.length) recordCue(game, "Guard");
  log(game, `${name(game, other(game.active))} assigns ${blocks.length} blocker${blocks.length === 1 ? "" : "s"}.`,
    blocks.length ? "block" : undefined);
  for (const { block, attack } of game.blocks) {
    const blocker = eligible.find(({ uid }) => uid === block);
    log(game, card(blocker.id).name + " blocks " + card(attackers.find(a => a.uid === attack).id).name + ".");
    const definition = card(blocker.id);
    if(blocker.id==="sentinel")setTime(blocker,"Stasis",game.turn);if (definition.blockWard) grantWard(game, blocker, definition.blockWard, definition);
    blocker.boost+=blockAttackBonus(blocker);
    if (definition.blockBlind) {
      const target = findUnit(game, attack);
      if (target) applyStatus(game, "blind", target.unit, target.side, definition);
    }
  }
  openWindow(game, "clash");
  return true;
}

function combatLanes(game, blocks = game.blocks) {
  return game.attacks.flatMap((id, index) => {
    const attacker = findUnit(game, id)?.unit;
    if (!attacker || stopped(attacker)|| !canFight(attacker)) return [];
    const pair = attacker.unblockable ? null : blocks.find(({ attack }) => attack === id);
    const blocker = pair ? findUnit(game, pair.block)?.unit : null;
    return [{ number: index + 1, attacker, blocker: blocker && !blocker.exhausted && canFight(blocker) && (!stopped(blocker)||blocker.id==="sentinel") && (!blocker.cannotBlock||blocker.mock) ? blocker : null }];
  });
}

export const hasQuickstrike = unit => Boolean(unit.quickstrikeThisTurn || card(unit.id).quickstrike ||
  unit.items?.some(item => card(item.id)?.grantsQuickstrike));
export const equippedPierce = unit => Boolean(unit.items?.some(item => card(item.id)?.grantsPierce));
const speed = unit => Number(hasQuickstrike(unit)) - Number(unit.time === "Slow");

function combatPreview(game, blocks = game.blocks) {
  const defender = game.players[other(game.active)];
  let workshopWard = defender.ward;
  let divine = defender.divine;
  let emergency=facilityReady(defender,"barrier");
  return combatLanes(game, blocks).map((lane) => {
    const { attacker, blocker } = lane;
    const strike = game.phase === "block" && blocker && card(blocker.id).blockBlind && statusCanAffect("blind", attacker)
      ? 0 : power(attacker, game);
    const ward = blocker && game.phase === "block" ? wardWhenBlocking(blocker) : blocker?.ward ?? workshopWard;
    const intercepted = !blocker && divine && strike>0 && defender.protectedThroughTurn==null;
    if (intercepted) divine=false;
    const recipient=blocker ?? (defender.divine ? {...defender,divine:false} : defender);
    let damageToDefender = intercepted || (!blocker && defender.protectedThroughTurn != null)
      ? 0 : damageAfterWard(damageBeforeWard(recipient, strike, card(attacker.id), true), ward);
    let damageToAttacker = blocker
      ? damageAfterWard(damageBeforeWard(attacker, power(blocker, game)+(game.phase==="block"&&!blocker.blinded?blockAttackBonus(blocker):0), card(blocker.id), {counter:true}), attacker.ward) : 0;
    if (blocker && speed(attacker)!==speed(blocker)) {
      if (speed(attacker)>speed(blocker) && damageToDefender >= blocker.hp) damageToAttacker = 0;
      if (speed(blocker)>speed(attacker) && damageToAttacker >= attacker.hp) damageToDefender = 0;
    }
    if(!intercepted&&!blocker&&defender.protectedThroughTurn==null){workshopWard=Math.max(0,workshopWard-(strike-damageToDefender));if(emergency&&damageToDefender>0){emergency=false;damageToDefender=Math.max(0,damageToDefender-2);}}
    return { ...lane, damageToDefender, damageToAttacker };
  });
}

function sacrificeUnit(g,side,unit){
 moveUnitsOffField(g,[{side,unit,label:"Sacrificed",destination:g.players[side].discard}],card(unit.id))
}
function checkOvercharge(g){
 for(const [s,p] of g.players.entries()){
  for(const u of p.board){
   if(stopped(u)&&!u.wasStopped){
    for(const x of p.board)if(x!==u&&x.id==="overcharger"&&x.charged!==g.turn&&x.hp>0){
     x.charged=g.turn
     hitWithCard(g,g.players[1-s],1,card(x.id))
    }
   }
   u.wasStopped=stopped(u)
  }
 }
}
function lightningHit(g,dealer,target){
 const side=ownerOf(g,dealer), owner=1-side
 const stun=source=>applyStatus(g,"stun",target,owner,source)
 if(dealer.id==="fenna"){
  stun(card(dealer.id))
  setTime(dealer,"Stasis",g.turn+Number(side===g.active))
 }
 if(dealer.id==="paralysis-eel"){
  setTime(target,"Stasis",throughNext(g,target))
  if(target.soaked)hitWithCard(g,target,1,card(dealer.id))
 }
 for(const item of dealer.items){
  if(item.id==="air-taser")stun(card(item.id))
  if(item.id==="hand-taser"){
   const heads=g.random()<0.5
   log(g,"Hand Taser · "+(heads?"Heads — Stun":"Tails — Stasis"))
   if(heads)stun(card(item.id))
   else setTime(target,"Stasis",g.turn+1+Number(side!==g.active))
  }
 }
 checkOvercharge(g)
}
function combat(game) {
  const side = game.active;
  const enemy = game.players[other(side)];
  const hits = [];
  // Resolve status checks once per attack or block, after the clash Interrupt window.
  const attemptsCombat = (unit, action) => {
    if (!unit || !canFight(unit) || (action === "block" && ((unit.cannotBlock&&!unit.mock) || unit.exhausted))) return false;
    if (unit.stunnedUntil != null) {
      delete unit.stunnedUntil;
      log(game, `${card(unit.id).name} loses its ${action} to Stunned.`);
      return false;
    }
    return unit.confusedUntil == null || statusCheck(game, unit, "Confuse", action);
  };
  const declaredCount = game.attacks.length;
  game.attacks = game.attacks.filter((id) => attemptsCombat(findUnit(game, id)?.unit, "attack"));
  if (game.attacks.length < declaredCount) recordCue(game, "Stopped");
  game.blocks = game.blocks.filter(({ attack, block }) => game.attacks.includes(attack) &&
    attemptsCombat(findUnit(game, block)?.unit, "block"));
  game.lastClash = combatPreview(game);
  for (const { number, attacker, blocker } of game.lastClash) {
    attacker.foughtThisTurn = true;
    if (blocker) blocker.foughtThisTurn = true;
    if (!blocker && game.blocks.some(({ attack }) => attack === attacker.uid)) {
      log(game, `Lane ${number} opens.`);
    }
    hits.push({
      dealer: attacker, early: Boolean(blocker && speed(attacker)>speed(blocker)),
      target: blocker ?? enemy, amount: power(attacker, game), source: card(attacker.id),
      strike: { origin: unitKey(attacker.uid), lane: number, blocked: Boolean(blocker), counter: false },
    });
    if (blocker) {
      hits.push({
        dealer: blocker, early: speed(blocker)>speed(attacker),
        target: attacker, amount: power(blocker, game), source: card(blocker.id),
        strike: { origin: unitKey(blocker.uid), lane: number, blocked: false, counter: true },
      });
    }
  }
  const onHitEffects = [];
  // Keep the locked lanes for Workshop triggers. Only early casualties lose their strike.
  const earlyCasualties = new Set();
  hits.sort((a, b) => Number(b.early) - Number(a.early));
  for (const { dealer, early, target, amount, source, strike } of hits) {
    if (!early && earlyCasualties.has(dealer)) continue;
    const before=target.hp
    const damage = hitWithCard(game, target, amount, source, strike);
    if((source.pierce || dealer.pierceThisTurn || infiltrating(game,dealer) || equippedPierce(dealer)) && !strike.counter&&target!==enemy&&before>0&&target.hp<=0&&damage>before)
      hitWithCard(game,enemy,damage-before,source,strike)
    if(damage>0&&target!==enemy)lightningHit(game,dealer,target)
    if (early && target.hp <= 0) earlyCasualties.add(target);
    if(damage>0){
      if(dealer.id==="sprinter")setTime(dealer,"Stasis")
      if(target!==enemy&&dealer.id==="jelly")setTime(target,"Slow")
      if(target!==enemy&&dealer.id==="frostclock")setTime(target,"Stasis",throughNext(game,target))
    }
    if (strike.counter) continue;
    const hitWorkshop = target === enemy;
    log(game, hitWorkshop
      ? `${source.name} strikes ${enemy.name} for ${damage}.`
      : `${source.name} clashes with ${card(target.id).name}.`, "impact");
    const targetType = hitWorkshop ? "Workshop" : "Unit";
    if(damage>0 && hitWorkshop && dealer.id==="vela" && !dealer.blank)velaChoice(game,side,true)
    const trigger = source.onHit;
    if (damage > 0 && trigger && (!trigger.against || trigger.against === targetType) &&
        (!trigger.requiresOtherBlock || game.lastClash.some(({ number, blocker }) => number !== strike.lane && blocker))) {
      onHitEffects.push({ trigger, source });
    }
  }
  cleanDefeated(game);
  for(const player of game.players)for(const unit of [...player.board])
    if(unit.id==="spark-hopper"&&unit.foughtThisTurn)sacrificeUnit(game,ownerOf(game,unit),unit)
  for(const {attacker,blocker} of game.lastClash){
    if(blocker?.id==="mizuki"&&blocker.hp>0&&attacker.hp>0&&allUnits(game).includes(blocker)&&allUnits(game).includes(attacker))
      setTime(attacker,"Stasis",throughNext(game,attacker))
  }
  finishRoot(game)
  for (const { trigger, source } of onHitEffects) effect(game, side, trigger, "", source);
  if (checkWin(game)) return;
  // Select Noelle’s retaliation only after all combat damage and defeat effects.
  for(const {blocker} of game.lastClash){
    if(blocker?.id!=="noelle-sanctis"||blocker.hp<=0||!allUnits(game).includes(blocker))continue;
    const defender=other(side),source=card(blocker.id);
    const choices=game.players[side].board.filter(u=>canTarget(u)&&u.hp>0&&!u.hidden&&!immuneTo(u,source))
      .sort((a,b)=>(Number(b.hp+b.ward<=1)-Number(a.hp+a.ward<=1))||power(b,game)-power(a,game))
      .map(u=>({id:String(u.uid),label:targetLabel(game,unitKey(u.uid),{target:"enemyUnit"})}));
    if(choices.length)ask(game,defender,"Noelle Sanctis · Deal 1 damage to a rival Unit",choices,{noelle:true});
  }
  if(game.requests?.some(r=>r.guild||r.noelle||r.wind)){game.phase="post-deploy";return}
  resumeAfterThaw(game, "after-damage");
}


export { canBlockAttacker, rollArtwork, FACILITIES, configCost, normalizeConfig, facilityReady, facilityOptions, useFacility, BASE_MANA_CAP, cardElements, unitKey, workshopKey, RANDOM_ENEMY_UNIT, maxHp, fireballDamage, missingAffinities, power, bearerAutoEffect, isBound, executeOutcome, isFrozen, isShatterable, controlsEdelweiss, isDeploymentPhase, INTERRUPT_TITLES, hasCollectibleCards, deckCounts, validDeck, randomDuelDeck, newGame, actor, statusCanAffect, damageBeforeWard, thawTargets, resolveThaw, depthChoices, chooseDepthCard, mulligan, manaBoostAmount, attune, manaCost, wardWhenBlocking, eligibleAttackers, eligibleBlockers, blockableAttackers, effectForTarget, targetLabel, cardEffect, playable, recyclable, recycle, play, lockDeployment, passInterrupt, passEmptyInterrupts, lockAttacks, lockBlocks, combatLanes, combatPreview };

// Alpha 1. Expiry is an absolute turn index. Duration survives exchange.
const allUnits=g=>g.players.flatMap(p=>p.board)
const ownerOf=(g,u)=>g.players.findIndex(p=>p.board.includes(u))
const throughNext=(g,u)=>g.turn+(ownerOf(g,u)===g.active?2:1)
const boundWet=u=>u.items?.some(i=>i.id==="tidal-bind")
const continuous=u=>u?.items?.findLast(i=>card(i.id)?.continuousTime)
const locked=u=>!!continuous(u)
export function syncAttachments(u){
 const item=continuous(u)
 if(item){
  u.continuousTime=card(item.id).continuousTime
  u.time=u.continuousTime
  delete u.until
  if(u.time==="Haste")u.fresh=false
 }else if(u.continuousTime){
  delete u.time
  delete u.continuousTime
 }
 if(boundWet(u)){
  if(!u.boundWet)u.originalSoak=u.soaked
  u.boundWet=true
  u.soaked=Math.max(1,u.soaked||0)
 }else if(u.boundWet){
  u.soaked=u.originalSoak
  delete u.boundWet
  delete u.originalSoak
 }
}
const stopped=u=>u?.time==="Stasis"
const restless=u=>u.restless||u.mock||card(u.id).restless
function setTime(u,time,until){
 if(!u||locked(u))return
 if(stopped(u)&&time!=="Stasis"&&u.id==="bear")u.restless=true
 if(time==="Haste")u.fresh=false
 u.time=time;u.until=until;delete u.sirenSlow
}
function syncSiren(g){
 const units=allUnits(g),active=units.some(u=>u.id==="siren")
 for(const u of units){
  syncAttachments(u)
  if(locked(u))continue
  if(active&&u.soaked){
   if(!u.inCurrent&&u.time!=="Slow"){setTime(u,"Slow");u.sirenSlow=true}
   u.inCurrent=true
  }else{if(u.sirenSlow)setTime(u);delete u.inCurrent}
 }
 checkOvercharge(g)
}
function restore(g,p,e){
 p.deck=shuffled([...p.deck,bare(e)],g.random)
 g.backup=(g.backup||0)+1
 log(g,"APOTHEOSIS ENGINE · ACCESS DENIED · Backup restored to Deck.")
}
function ask(g,side,title,choices,data={}){
 ;(g.requests??=[]).push({side,title,choices,...data})
}
export function abilities(g){
 const out=[],side=actor(g),p=g.players[side]
 const interrupt=g.phase==="interrupt"
 if(!p||(!isDeploymentPhase(g.phase)&&!interrupt)||g.requests?.length)return out
 for(const u of p.board){
  const add=(k,cost,t,label)=>{if(p.mana>=cost)out.push({id:[u.uid,k,t.uid].join("/"),cost,u,t,k,label:card(u.id).name+" · "+label+" ("+cost+")"})}
  if(u.id==="gloamroot-pathfinder" && !u.blank && !stopped(u) && u.usedTime!==g.turn && p.loss>0){
   for(const ally of p.board)if(canTarget(ally)&&ally.exhausted)add("windReady",0,ally,"Recover 1 Capacity · Ready "+card(ally.id).name+" #"+ally.uid)
  }
  if(!u.fresh&&!u.exhausted&&!stopped(u)&&canFight(u)){
   if(u.id==="capacitor")add("mana",0,u,"Gain 1 Usable Mana")
   if(u.id==="goblin-shaman"||u.id==="rosewood-berserker"){
    for(const key of targets(g,side,{target:"any"})){
     const t=key[0]==="p"?g.players[+key[1]]:findUnit(g,+key.slice(1))?.unit
     if(!t||t.hidden&&!p.board.includes(t)||immuneTo(t,card(u.id)))continue
     out.push({id:u.uid+"/shaman/"+key,u,t,k:"shaman",cost:0,label:card(u.id).name+" · "+targetLabel(g,key,{target:"any"})})
    }
   }
  }
  if(interrupt)continue
  if(stopped(u)){
   if(u.id==="fenna"&&u.usedTime!==g.turn)add("recharge",2,u,"Remove Stasis and gain Haste")
   if(["sprinter","prank"].includes(u.id))add("wake",u.id==="prank"?3:1,u,"Remove Stasis")
   continue
  }
  if(u.usedTime===g.turn)continue
  for(const t of allUnits(g)){
   if(!canTarget(t)||locked(t)||t.hidden&&!p.board.includes(t))continue
   const label=targetLabel(g,unitKey(t.uid),{target:"anyUnit"})
   if(u.id==="ylva"){
    if(stopped(t)&&p.board.includes(t))add("release",1,t,"Release & draw · "+label)
    if(isFrozen(t)&&!stopped(t))add("halt",1,t,"Stasis · "+label)
   }
   if(u.id==="shizuku"&&t.soaked&&["Slow","Haste"].includes(t.time))add("reverse",1,t,"Reverse · "+label)
  }
 }
 return out.filter(a=>["mana","shaman","windReady"].includes(a.k)||!locked(a.t))
}
export function decide(g,id){
 const r=g.requests?.[0]
 if(!r){
  const a=abilities(g).find(a=>a.id===id)
  if(!a)return false
  const {u,t,k,cost}=a
  const side=actor(g)
  spendMana(g.players[side],cost);u.usedTime=g.turn
  if(k==="windReady"){
   windRecover(g,g.players[side],card(u.id))
   if(!triggerFragile(g,unitKey(t.uid),card(u.id),side))t.exhausted=false
   return true
  }
  if(k==="mana"||k==="shaman"){
   u.exhausted=true
   if(k==="mana"){
    gainUsableMana(g,side,1,card(u.id))
    setTime(u,"Stasis",g.turn+Number(side===g.active))
   }else{
    if(!t.id||!triggerFragile(g,unitKey(t.uid),card(u.id),side))hitWithCard(g,t,u.id==="rosewood-berserker"?3:1,card(u.id))
    if(u.id==="goblin-shaman")hitWithCard(g,g.players[side],1,card(u.id))
   }
   syncSiren(g);cleanDefeated(g);checkWin(g)
   return true
  }
  if(k==="recharge"){setTime(u,"Haste",g.turn);checkOvercharge(g);return true}
  if(!triggerFragile(g,unitKey(t.uid),card(u.id),g.active)){
   if(k==="halt")setTime(t,"Stasis",throughNext(g,t))
   else if(k==="reverse")setTime(t,t.time==="Haste"?"Slow":"Haste",t.until)
   else{setTime(t);if(k==="release")draw(g,g.active,1)}
  }
  return true
 }
 if(!r.choices.some(c=>c.id===id))return false
 g.requests.shift()
 if(r.cycleOrder||r.cycleUid!=null){
   const choice=r.choices.find(c=>c.id===id)
   if(choice.cancelUid!=null)return resolveCycle(g,choice.cancelUid,"no")
   return r.cycleOrder?resolveCycle(g,Number(id)):resolveCycle(g,r.cycleUid,id)
 }
 if(r.guild) return guildDecision(g,r,id);
 const p=g.players[r.side],u=findUnit(g,+id)?.unit
 if(r.detachFrom != null){
  const bearer=findUnit(g,r.detachFrom)?.unit
  const index=bearer?.items.findIndex(item=>String(item.uid)===id) ?? -1
  if(index>=0){
   const [item]=bearer.items.splice(index,1)
   g.players[item.owner ?? r.side].discard.push(bare(item))
   bearer.hp=Math.min(bearer.hp,maxHp(bearer))
   log(g,`Gart’s Defense Potion removes ${card(item.id).name} from ${card(bearer.id).name}.`)
   battleEffect(g,bearer,card("defense-potion"),"Attachment removed")
   if(bearer.hp<=0)cleanDefeated(g)
  }
  resumeChoice(g)
  return true
 }
 if(r.wind){
  if(r.wind==="warrior"){
   const warrior=findUnit(g,r.uid)?.unit
   if(id==="recover" && warrior && windRecover(g,p,card(warrior.id)) && g.manaRecoveries>=5){
    warrior.boost+=3
    warrior.fleeting=true
    setTime(warrior,"Haste",g.turn)
    battleEffect(g,warrior,card(warrior.id),"+3 ATK · Haste · Fleeting")
   }
  }else{
   const [op,i,element]=id.split("/")
   const t=g.players[i]
   if(op==="loss")timeEffect(g,r.side,"loss",workshopKey(+i),card("vela"))
   else{
    t.affinities=t.affinities.filter(e=>e!==element)
    g.glassBreaks=(g.glassBreaks||0)+1
    log(g,"Vela removes "+element+" Attunement from "+t.name+".")
    battleEffect(g,t,card("vela"),"−"+element)
   }
   if(r.combat&&!checkWin(g)&&!g.requests.length)resumeAfterThaw(g,"after-damage")
  }
  return true
 }
 if(r.earth){resolveEarthChoice(g,r,id,r.earth.uid?findUnit(g,r.earth.uid)?.unit:u);return true}
 if(r.noelle){
  const source=card("noelle-sanctis")
  if(u&&ownerOf(g,u)!==r.side&&!u.hidden&&!immuneTo(u,source)&&!triggerFragile(g,unitKey(u.uid),source,r.side))hitWithCard(g,u,1,source)
  cleanDefeated(g)
  if(!checkWin(g)&&!g.requests.some(x=>x.noelle))resumeAfterThaw(g,"after-damage")
  return true
 }
 if(r.salvage){
  const index=p.discard.findIndex(e=>String(e.uid)===id)
  if(index>=0)p.hand.push(...p.discard.splice(index,1))
 }else if(r.upkeep){
  const unit=p.board.find(x=>x.uid===r.upkeep)
  if(unit){
   if(id==="pay"&&p.mana>=4)spendMana(p,4)
   else sacrificeUnit(g,r.side,unit)
  }
 }else if(r.wildfire){
  if(id==="restore"&&p.loss>0){
   recoverCapacity(g, p, " from Cleansing Wildfire")
   if (g.phase === "attune" && !g.requests.length && !p.loss &&
       !missingAffinities(p).length && !manaBoostAmount(p)) beginDeployment(g)
  }
 }else if(r.doll){
  if(id==="pay")spendMana(p,2)
  else hitWithCard(g,p,2,card("prank"))
 }else if(r.hide&&u)u.hidden=g.turn+2
 else if(r.drop){
  const q=g.players[r.from],idx=q.hand.findIndex(e=>e.uid===+id)
  if(idx>=0)q.discard.push(q.hand.splice(idx,1)[0])
 }
 cleanDefeated(g);checkWin(g)
 if(r.resumeGlitch!=null&&!g.requests.length&&g.phase!=="over")finishGlitch(g,r.resumeGlitch)
 return true
}
function pickDrop(g,from,chooser){
 const hand=g.players[from].hand
 if(hand.length)ask(g,chooser,"Choose a card to Drop",hand.map(e=>({id:String(e.uid),label:card(e.id).name})),{drop:true,from})
}
// Earth decisions use serializable IDs so replay and online play resolve identically.
function earthChoice(g,s,title,choices,earth){
 ask(g,s,title,choices,{earth})
}
const hasMizuki=p=>p.board.some(x=>x.id==="mizuki")
function reinforce(u,n){
 u.tempEarth=(u.tempEarth||0)+n
 u.hp+=n
}
function finishRoot(g){
 for(const x of allUnits(g))if(x.rootUntil!=null){
  setTime(x,"Stasis",x.rootUntil)
  delete x.rootUntil
 }
}
function earthSelect(g,s,k,ids=[]){
 const ally=k==="wedge", pulse=k==="stonePulse", source=card(ally?"bastion-wedge":pulse?"stone-pulse":"citadel-circuit")
 const rival=g.players[1-s], mine=g.players[s]
 const options=(ally?mine:rival).board.filter(x=>canTarget(x)&&!ids.includes(x.uid)&&(ally||!x.hidden)&&!immuneTo(x,source)&&(!pulse||x.exhausted))
 const choices=options.map(x=>({id:String(x.uid),label:targetLabel(g,unitKey(x.uid),{target:"anyUnit"})+" #"+x.uid}))
 if(pulse){
  const hand=rival.hand.map(e=>card(e.id))
  if(!hand.some(d=>cardElements(d).includes("Earth")))choices.length=0
  earthChoice(g,s,"Stone Pulse · Rival Hand — "+(hand.map(d=>d.name).join(", ")||"Empty"),[...choices.map(c=>({...c,label:"Stasis · "+c.label})),{id:"done",label:"Draw only"}],{k})
  return
 }
 if(choices.length&&ids.length<(ally?2:3)){
  earthChoice(g,s,source.name+" · Choose "+(ally?"ally":"rival")+" ("+ids.length+" selected)",[...choices,{id:"done",label:"Finish selection"}],{k,ids})
  return
 }
 finishEarth(g,s,k,ids)
}
function finishEarth(g,s,k,ids){
 const mine=g.players[s], rival=g.players[1-s]
 if(k==="wedge"){
  for(const x of mine.board)if(ids.includes(x.uid))reinforce(x,2)
  const a=g.active===s?[]:combatLanes(g).map(l=>l.attacker)
  if(a.length){const x=a[Math.floor(g.random()*a.length)];setTime(x,"Stasis",throughNext(g,x))}
  return
 }
 const choices=allUnits(g).filter(x=>ids.includes(x.uid)&&statusCanAffect("petrify",x)).map(x=>({id:String(x.uid),label:"Petrify · "+card(x.id).name+" #"+x.uid}))
 if(hasMizuki(mine)&&choices.length){
  earthChoice(g,s,"+Mizuki · Replace one Stasis?",[...choices,{id:"done",label:"Keep Stasis"}],{k:"replace",ids,source:k})
 }else restrain(g,ids,null,k)
}
function restrain(g,ids,id,k){
 for(const x of allUnits(g))if(ids.includes(x.uid)){
  if(x.uid===id)applyStatus(g,"petrify",x,ownerOf(g,x),card(k==="circuit"?"citadel-circuit":"faultline-turn"))
  else setTime(x,"Stasis",throughNext(g,x))
 }
}
function resolveEarthChoice(g,r,id,u){
 const {k,ids,source}=r.earth,s=r.side
 if(k==="replace")restrain(g,ids,+id,source)
 else if(k==="passage"){
  if(id==="stone")delete u.petrified
  else setTime(u)
  finishPassage(g,s,u)
 }else{
  if(u)triggerFragile(g,unitKey(u.uid),card(k==="wedge"?"bastion-wedge":k==="circuit"?"citadel-circuit":"stone-pulse"),s)
  if(k==="stonePulse"){
   if(u&&u.hp>0)setTime(u,"Stasis",g.turn)
   draw(g,s,1)
  }else if(id==="done")finishEarth(g,s,k,ids)
  else earthSelect(g,s,k,[...ids,+id])
 }
 resumeChoice(g)
}
function resumeChoice(g){
 syncSiren(g)
 if(!checkWin(g)&&!g.requests.some(pausesResolution)&&g.window?.earthPaused){
  delete g.window.earthPaused
  closeWindow(g)
 }
}
function finishPassage(g,s,u){
 draw(g,s,1)
 if(hasMizuki(g.players[s])){u.exhausted=false;u.prevent=true}
}

function windRecover(g,p,source){
 if(!p.loss||p.capacity>=MAX_MANA)return false
 p.recoveredCapacityCount=(p.recoveredCapacityCount||0)+1
 p.loss--
 p.capacity++
 g.manaRecoveries=(g.manaRecoveries||0)+1
 log(g,p.name+" recovers 1 Mana Capacity from "+source.name+".")
 battleEffect(g,p,source,"+1 Capacity")
 return true
}
function velaChoice(g,side,combat=false){
 const choices=[]
 for(const i of [1-side,side]){
  const p=g.players[i]
  if(p.capacity>0)choices.push({id:"loss/"+i,label:p.name+" · Break 1 Capacity"})
  for(const e of p.affinities)choices.push({id:"remove/"+i+"/"+e,label:p.name+" · Remove "+e+" Attunement"})
 }
 if(choices.length)ask(g,side,"Vela · Choose a Workshop and effect",choices,{wind:"vela",combat})
}
function timeEffect(g,s,k,key,source,origin){
 const p=g.players[s],q=g.players[1-s],n=+key.slice(1),u=key.startsWith("u")?findUnit(g,n)?.unit:null
 const t=key.startsWith("p")?g.players[n]:u, units=allUnits(g)
 const self=origin,turn=g.turn
 const slow=x=>setTime(x,"Slow",turn)
 switch(k){
 case "rocCost":break
 case "windDraw":draw(g,s,2);break
 case "windRestore":windRecover(g,p,source);break
 case "sabotage":velaChoice(g,s);break
 case "structure":
  if(t?.loss>0)hitWithCard(g,t,3,source)
  else if(t?.capacity>0)return timeEffect(g,s,"loss",key,source)
  break
 case "windWarrior":
  if(p.loss>0)ask(g,s,"Warrior Barrier Elf · Recover 1 Capacity? ("+(g.manaRecoveries||0)+" shared)",[{id:"recover",label:"Recover 1 Capacity"},{id:"skip",label:"Skip"}],{wind:"warrior",uid:self.uid})
  break
 case "starlightJavelin":
  if(u&&card(u.id).aerial){
   log(g,source.name+" Deletes "+card(u.id).name+".");moveUnitsOffField(g,[{side:ownerOf(g,u),unit:u,label:"Deleted"}],source)
  }else if(t)hitWithCard(g,t,4,{...source,unpreventable:controlsStar(g,s)})
  break
 case "borrowedSalvation":effect(g,s,{kind:"healWorkshop",amount:4},"",source);break
 case "radiantHeal":
  if(u&&!stopped(u)&&!locked(u)){setTime(u,"Stasis",turn+1);battleEffect(g,u,source,"Stasis");effect(g,s,{kind:"healWorkshop",amount:2},"",source)}
  break
 case "radiantBlind":
  if(u?.blinded&&!locked(u)){setTime(u,"Stasis",turn+1);battleEffect(g,u,source,"Stasis")}
  else if(u)applyStatus(g,"blind",u,ownerOf(g,u),source)
  break
 case "lightbearer":if(u?.blinded&&!locked(u)){setTime(u,"Stasis",turn+1);battleEffect(g,u,source,"Stasis")}break
 case "earthPause":setTime(u,"Stasis",turn);break
 case "earthWard":u.persistentThisTurn=true;grantWard(g,u,2,source);break
 case "earthClay":summon(g,s,{id:"clay",uid:++g.seq});break
 case "rootGuard":
  reinforce(u,3)
  u.rootUntil=turn+(s===g.active?1:0)
  break
 case "circuit":case "wedge":case "stonePulse":earthSelect(g,s,k);break
 case "passage":
  if(u.petrified&&stopped(u)&&!locked(u)){
   earthChoice(g,s,"Safe Passage · Remove one",[{id:"stone",label:"Petrify"},{id:"time",label:"Stasis"}],{k,uid:n})
  }else{
   if(u.petrified)delete u.petrified
   else if(stopped(u))setTime(u)
   finishPassage(g,s,u)
  }
  break
 case "faultline":
  g.attacks=g.attacks.filter(x=>x!==n)
  g.blocks=g.blocks.filter(b=>b.attack!==n)
  finishEarth(g,s,k,[n])
  break
 case "alone":break
 case "haste":setTime(key==="self"?self:u,"Haste",turn);break
 case "hopper":setTime(self,"Haste",turn);break
 case "charge":setTime(self,"Haste",turn);self.overload=turn;break
 case "overdrive":
  if(p.board.some(x=>x.id==="fenna"))for(const x of q.board)hitWithCard(g,x,1,source)
  for(const x of p.board){setTime(x,"Haste",turn);if(x.time==="Haste")x.overload=turn}
  break
 case "restart":if(u&&stopped(u)&&!locked(u)){setTime(u);u.boost++}break
 case "haltFast":if(u?.time==="Haste")setTime(u,"Stasis",turn);break
 case "shortCircuit":if(u){
  const fast=u.time==="Haste"
  setTime(u,"Stasis",turn)
  if(fast)hitWithCard(g,u,2,source)
 }break
 case "stormBolt":if(t){
  const stunned=t.stunnedUntil!=null
  hitWithCard(g,t,1+units.filter(x=>card(x.id).element==="Lightning").length,source)
  if(u&&u.hp>0){
   applyStatus(g,"stun",u,ownerOf(g,u),source)
   if(stunned)setTime(u,"Stasis",turn+1)
  }
 }break
 case "brew":if(t)hitWithCard(g,t,1,source);break
 case "slow":slow(u);break
 case "lastingSlow":setTime(u,"Slow");break
 case "gale":if(p.affinities.includes("Wind"))setTime(self,"Haste",turn);break
 case "penguin":if(p.affinities.includes("Ice")&&units.some(isFrozen))setTime(self,"Haste",turn);break
 case "sprinter":setTime(self,"Haste");break
 case "swamp":self.exhausted=true;setTime(self,"Slow");break
 case "trade":if(u){u.boost+=2;u.hp--;u.penalty=(u.penalty||0)+1}break
 case "tempestPierce":
  if(u){
   u.boost+=1
   u.pierceThisTurn=true
   battleEffect(g,u,source,"+1 ATK · Pierce")
  }
  break
 case "plus2":if(u)u.boost+=2;break
 case "noBlock":if(u&&!u.mock)u.cannotBlock=true;break
 case "dropChoice":pickDrop(g,n,n);break
 case "stray":if(p.deck.length){g.depths={side:s,count:Math.min(3,p.deck.length),stray:true,resume:g.phase};g.phase="sound-depths"}break
 case "salvage":
  if(p.discard.length)ask(g,s,"Salvage Racoon · Return a card from your Discard to your hand?",
    [...p.discard.map(e=>({id:String(e.uid),label:card(e.id).name})),{id:"skip",label:"Skip"}],{salvage:true})
  break
 case "weasel":{
  if(!p.discard.length)break
  const e=p.discard.splice(Math.floor(g.random()*p.discard.length),1)[0]
  p.hand.push(e)
  if(card(e.id).type==="Unit"){self.hp=0;p.discard.push(p.hand.pop())}
  break
 }
 case "machine":
  if(u&&!u.original){
   u.original={...u};delete u.original.original
   Object.assign(u,{id:"vending",hp:3,boost:0,glitch:false,mock:false,revert:turn+2})
  }
  ;(p.hides??=[]).push(turn+2);break
 case "sleepDoll":case "wakeDoll":
  if(k==="wakeDoll")self.mock=true
  else setTime(self,"Stasis")
  if(q.mana>=2)ask(g,1-s,"Prevent Marionette’s 2 damage to "+targetLabel(g,key)+"?",[{id:"pay",label:"Pay 2 Mana"},{id:"pass",label:"Allow damage"}],{doll:true})
  else hitWithCard(g,q,2,source)
  break
 case "glitch":self.glitch=true;break
 case "clear":case "clearStasis":setTime(u);break
 case "still":setTime(u,"Stasis");break
 case "transfer":case "exchange":{
  if(!key.startsWith("x"))break
  const [a,b]=key.slice(1).split("/").map(x=>findUnit(g,+x)?.unit)
  if(a&&b&&!locked(a)&&!locked(b)){
   const {time,until}=a
   if(k==="transfer")setTime(a);else setTime(a,b.time,b.until)
   setTime(b,time,until)
  }break
 }
 case "aqua":if(u){
  const wet=u.soaked;hitWithCard(g,u,1,source)
  if(u.hp>0){applyStatus(g,"soak",u,ownerOf(g,u),source);if(wet)slow(u)}
 }break
 case "ripple":for(const x of q.board){hitWithCard(g,x,1,source);if(x.hp>0&&x.soaked)slow(x)}break
 case "mist":case "mistDraw":{
  const m=g.window.queue.find(m=>m.entry.uid===n)
  if(m){m.canceled=true;if(k==="mistDraw")draw(g,s,1)}break
 }
 case "bind":if(u){u.items.push({id:"tidal-bind",uid:++g.seq,owner:s});syncAttachments(u)}break
 case "shield":if(t)t.convert=true;break
 case "surveyor":if(p.affinities.includes("Ice"))gainUsableMana(g,s,1,source);break
 case "maiden":case "frigid":case "ylva":
  if(u)setTime(u,k==="ylva"||(k==="maiden"?u.time==="Slow":p.capacity>q.capacity)?"Stasis":"Slow",throughNext(g,u));break
 case "bear":setTime(self,"Stasis",turn+1);break
 case "preserve":case "suspend":if(u){setTime(u,"Stasis",turn);if(k==="preserve")grantWard(g,u,3,source);else u.prevent=true}break
 case "winter":{
  const count=q.board.filter(stopped).length
  for(const x of q.board)if(!stopped(x)||x.until!=null&&x.until<turn+1)setTime(x,"Stasis",turn+1)
  if(p.board.some(x=>x.id==="ylva")&&count)draw(g,s,Math.min(3,count))
  break
 }
 case "demolition":self.upkeep=turn+2; // fall through to shared Capacity Break
 case "loss":case "sands":case "cryo":case "wildfire":case "karst":{
  if(!(t?.capacity>0))break
  if(t.foundation){log(g,"Reinforced Foundation prevents the Mana Capacity break.");break}
  t.loss=(t.loss||0)+1
  t.capacity--
  g.glassBreaks=(g.glassBreaks||0)+1
  t.mana=Math.min(t.mana,t.capacity+(t.usableMana||0)+(t.temporaryMana||0))
  log(g,source.name+" breaks 1 Mana Capacity of "+t.name+".")
  battleEffect(g,t,source,"−1 Capacity")
  if(k==="cryo"||k==="wildfire"||k==="demolition"){
   for(const workshop of g.players)workshop.boostBlocked=true
   log(g,"Neither Workshop can Mana Boost during its next Attunement Step.")
  }
  if(k==="cryo")hitWithCard(g,t,3,source)
  if(k==="sands"&&t.affinities.length)hitWithCard(g,t,2,source)
  if(k==="karst"&&t.affinities.includes("Ice"))effect(g,s,{kind:"heal",amount:1},key,source)
  if(k==="wildfire"){t.wildfire=(t.wildfire||0)+1;draw(g,s,1)}
  break
 }
 case "breakElement":{
  const element=key.slice(1)
  if(!q.affinities.includes(element))break
  q.affinities=q.affinities.filter(x=>x!==element)
  ;(q.broken??={})[element]=turn+1
  g.glassBreaks=(g.glassBreaks||0)+1
  log(g,source.name+" breaks "+q.name+"'s "+element+" Attunement.")
  break
 }
 default:return false
 }
 syncSiren(g);cleanDefeated(g);checkWin(g);return true
}

export function glitchOdds(g){
 const total=f=>g.players.map(f).reduce((a,b)=>a+b)
 const inputs=[(g.turn-1)/10,1-total(p=>p.deck.length)/g.initialDecks,total(p=>p.hand.length)/10,allUnits(g).length/(2*FIELD_LIMIT),1-total(p=>p.hp)/total(p=>p.maxHP)]
 const score=inputs.reduce((v,x)=>v+(Number.isFinite(x)?Math.min(1,Math.max(0,x)):0),0)/5
 return [45-10*score,30-5*score,20+10*score,5+5*score]
}
function finishGlitch(g,start){
 const s=g.active,p=g.players[s],pick=a=>a[Math.floor(g.random()*a.length)]
 for(const u of [...p.board].filter(u=>u.glitch&&u.uid>start).sort((a,b)=>a.uid-b.uid)){
  if(!p.board.includes(u))continue
  const tiers=[[],[],[],[]],add=(i,label,result,fn)=>tiers[i].push({label,result,fn})
  const remove=(q,hand)=>{
   if(hand){
    const e=q.hand.splice(Math.floor(g.random()*q.hand.length),1)[0]
    if(e.id==="apotheosis")restore(g,q,e)
   }else moveUnitsOffField(g,[{side:g.players.indexOf(q),unit:pick(q.board),label:"Deleted"}],card("apotheosis"))
  }
  add(0,"SYSTEM OVERCLOCK",`All Units gain +1 ATK.`,()=>allUnits(g).forEach(x=>x.boost++))
  add(2,"SAFE MODE",`Apotheosis resets to base 1/1 and loses Glitchy and its backup.`,()=>{u.hp=1;u.boost=0;u.blank=true;u.glitch=false})
  g.players.forEach((q,i)=>{
   const who=q.name, rival=g.players[1-i].name
   if(q.deck.length)add(0,"DATA REPLICATION",`${who} draws 1 card.`,()=>draw(g,i,1))
   if(q.hand.length){
    add(0,"MEMORY SCAN",`${who} reveals their hand. See the battle log.`,()=>log(g,q.name+" reveals "+q.hand.map(e=>card(e.id).name).join(", ")))
    add(1,"CACHE PURGE",`${who} chooses 1 card from their hand to Drop.`,()=>pickDrop(g,i,i))
    add(1,"MEMORY LEAK",`${who} drops 1 card at random.`,()=>q.discard.push(q.hand.splice(Math.floor(g.random()*q.hand.length),1)[0]))
    add(2,"UNAUTHORIZED ACCESS",`${rival} chooses 1 card for ${who} to Drop.`,()=>pickDrop(g,i,1-i))
    add(3,"FILE CORRUPTED",`Delete 1 random card from ${who}’s hand.`,()=>remove(q,true))
   }
   if(q.discard.length){
    add(0,"DISK RECOVERY",`${who} moves the top card of their Discard to the bottom of their Deck.`,()=>q.deck.push(q.discard.pop()))
    add(1,"BACKUP RESTORED",`${who} returns the top card of their Discard to hand.`,()=>q.hand.push(q.discard.pop()))
    const e=q.discard.find(e=>card(e.id).type==="Unit"&&!card(e.id).enter&&!card(e.id).modes)
    if(e&&q.board.length<FIELD_LIMIT)add(2,"PROCESS RESTORED",`${who} returns ${card(e.id).name} from Discard to the field.`,()=>summon(g,i,q.discard.splice(q.discard.indexOf(e),1)[0]))
   }
   if(q.board.length)add(3,"PROCESS TERMINATED",`Delete 1 random Unit from ${who}’s field.`,()=>remove(q,false))
  })
  for(const key of ["hand","board"])if(g.players.every(q=>q[key].length))add(3,"CRITICAL SYSTEM FAILURE",key==="hand"?"Delete 1 random card from each player’s hand.":"Delete 1 random Unit from each player’s field.",()=>g.players.forEach(q=>remove(q,key==="hand")))
  const roll=g.random()*100,weights=glitchOdds(g)
  let tier=0,sum=weights[0]
  while(tier<3&&roll>=sum)sum+=weights[++tier]
  while(!tiers[tier].length)tier--
  const task=pick(tiers[tier]),diag=["Decks","Hands","Units","Life"].map((k,i)=>k+" "+g.players.reduce((a,b)=>a+[b.deck.length,b.hand.length,b.board.length,b.hp][i],0)).join(" · ")
  const seq=(g.diagnostics?.seq||0)+1
  const text="Turn "+g.turn+" · "+diag+"\nRoll "+roll.toFixed(2)+" · "+task.label
  const event={seq,text,label:task.label,result:task.result,tier,uid:u.uid}
  // Preserve consecutive rolls for a single render, including room snapshots.
  const events=g.diagnostics?.turn===g.turn ? g.diagnostics.events.slice(-11) : []
  g.diagnostics={seq,text,turn:g.turn,events:[...events,event]}
  log(g,text+"\n"+task.result)
  task.fn()
  if(checkWin(g))return
  if(g.requests?.length){g.requests[0].resumeGlitch=u.uid;return}
 }
 openWindow(g,"deployment")
}

// Snapshot sources only. Conditions and targets are evaluated on resolution.
function openCycle(g){
 const p=g.players[g.active]
 g.phase="attune"
 g.cycleQueue=[...p.board.filter(u=>!u.hidden&&!u.blank&&!stopped(u)&&card(u.id).cycle31),
   ...p.discard.filter(u=>u.id==="hellfire-courier")].map(({uid,id})=>({uid,id}))
 resolveCycle(g)
}
function resolveCycle(g,uid,answer){
 const s=g.active,p=g.players[s],q=g.players[1-s],queue=g.cycleQueue
 const option=(id,label,artId)=>({id:String(id),label,artId})
 const cancel=x=>({...option("cancel:"+x.uid,"Cancel "+card(x.id).name),cancelUid:x.uid})
 const optional=x=>["tax-collector","hellfire-courier","abyssal-songstress","thunderstruck-duelist"].includes(x.id)
 if(uid==null){
   for(let j=queue.length-1;j>=0;j--){
     const x=queue[j]
     if(!p.board.some(t=>t.uid===x.uid)&&!(x.id==="hellfire-courier"&&p.discard.some(t=>t.uid===x.uid)))queue.splice(j,1)
   }
   if(!queue.length){
     delete g.cycleQueue
     const skip=g.skipRegular
     delete g.skipRegular
     resumeAfterThaw(g,skip||!(p.loss&&p.capacity<MAX_MANA||missingAffinities(p).length||manaBoostAmount(p))?"start-deployment":"attune")
     return true
   }
   if(queue.length>1){
     const choices=queue.flatMap(x=>{
       const next=option(x.uid,"Resolve next · "+card(x.id).name,x.id)
       return optional(x)?[next,cancel(x)]:[next]
     })
     ask(g,s,"Attunement · Order of resolution",choices,{cycleOrder:true})
     return true
   }
   uid=queue[0].uid
 }
 const i=queue.findIndex(x=>x.uid===uid)
 if(i<0)return false
 const d=card(queue[i].id),u=p.board.find(x=>x.uid===uid),di=p.discard.findIndex(x=>x.uid===uid)
 const prompt=choices=>{
   if(optional(queue[i]))choices.push(cancel(queue[i]))
   ask(g,s,d.name,choices,{cycleUid:uid,cycleCard:d.id})
   return true
 }
 const note=t=>log(g,d.name+" · "+t)
 if(answer==null)note("Resolving")
 if(answer==="no")note("Declined")
 else if(u||d.id==="hellfire-courier"&&di>=0)switch(d.id){
 case "tax-collector":
   if(p.capacity>=q.capacity){note("No Capacity deficit");break}
   if(!answer)return prompt(Array.from({length:Math.min(3,MAX_MANA-p.capacity)},(_,i)=>option(i+1,"+"+(i+1)+" Mana Capacity")))
   p.taxBonus=(p.taxBonus||0)+Number(answer)
   p.capacity+=Number(answer);p.mana+=Number(answer);g.skipRegular=true
   note("+"+answer+" Capacity and Mana. Skip regular Attunement.")
   break
 case "gale-piercer":
   if(p.capacity<2||p.foundation){sacrificeUnit(g,s,u);note("Sacrificed");break}
   for(let n=0;n<2;n++)timeEffect(g,s,"loss",workshopKey(s),d,u)
   break
 case "inkspire-reaper":
   draw(g,s,1);p.hp--;note("Drew 1 and took 1 unpreventable Workshop damage")
   break
 case "turncoat-sentinel":
   if(q.hp>p.hp&&q.board.length<FIELD_LIMIT){
     u.originalSide??=s
     p.board.splice(p.board.indexOf(u),1);q.board.push(u)
     note(q.name+" gains control")
   }else note("Control unchanged")
   break
 case "hellfire-courier":
   if(p.mana<5){note("Insufficient Mana");break}
   if(!answer)return prompt([option("pay","Pay 5 Mana to return to hand")])
   spendMana(p,5)
   if(u)moveUnitsOffField(g,[{side:s,unit:u,label:"Returned",destination:p.hand}],d)
   else p.hand.push(p.discard.splice(di,1)[0])
   note("Paid 5 Mana to return to hand")
   break
 default:{
   const ice=d.element==="Ice",water=d.element==="Water"
   if(ice&&q.thawTurn===g.turn){
     for(const t of q.board.filter(t=>t.thawTurn===g.turn))hitWithCard(g,t,2,d)
     note("Dealt 2 damage to each Thawed rival Unit");break
   }
   if(d.element==="Lightning"&&(u.exhausted||!canFight(u)||u.stunnedUntil!=null))break
   const valid=(water?p:q).board.filter(t=>!t.hidden&&canTarget(t)&&!immuneTo(t,d)&&
     (!water||t!==u&&!card(t.id).token)&&(!ice||statusCanAffect("freeze",t)))
   if(!valid.length){note("No eligible Unit");break}
   if(!answer)return prompt(valid.map(t=>option(t.uid,(water?"Return ":ice?"Freeze ":"Exhaust to hit ")+card(t.id).name+" #"+t.uid,t.id)))
   const t=valid.find(x=>x.uid===Number(answer))
   if(!t)break
   note(card(t.id).name+" #"+t.uid)
   if(d.element==="Lightning")u.exhausted=true
   if(triggerFragile(g,unitKey(t.uid),d,s))break
   if(water){
     moveUnitsOffField(g,[{side:s,unit:t,label:"Returned",destination:g.players[t.originalSide??s].hand}],d)
     draw(g,s,1)
   }else if(ice)applyFreeze(g,s,t,d)
   else hitWithCard(g,t,t.stunnedUntil!=null?2:1,d)
 }
 }
 queue.splice(i,1)
 cleanDefeated(g)
 syncSiren(g)
 if(checkWin(g))return true
 return resolveCycle(g)
}
