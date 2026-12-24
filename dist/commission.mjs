import {rewards} from "./guild-rewards.mjs";
import { cards, commissionCards, card, copyLimit, DECK_SIZE, FIELD_LIMIT, presets } from "./cards.mjs?v=wind3a";
import { COMMISSION_MAX, configCost, deckCounts, newGame, normalizeConfig, resumePassedInterrupt, validCommissionDeck } from "./game.mjs?v=wind3a";

export const PICK_LIMIT = 5;
export const FINAL = 5;
export const SEMIFINAL = "riki-edelweiss";
const STAMPEDE = "stormglass-stampede";
const FORK_SLOTS = 2 * (FINAL - 2);
export const SAVE_KEY = "cr-grand-commission-v1";
export const starter = id => presets.find(deck => deck.id === id);

// Fill the three opening slots after the required singles with a school's
// extras and first picks. Support cards join as the deck limit grows.
const TRIO = "alchemist-trio";
export const schools = {
  [TRIO]: { art: ["celia-ivory-vanguard", "rene-verdant-witch", "mira-golden-howitzer"],
    extras: [], support: ["golden-recovery-potion", "verdant-recovery-potion", "crimson-recovery-potion"],
    picks: ["celia-ivory-vanguard", "rene-verdant-witch", "mira-golden-howitzer"], facility: "research" },
  "barrier-elves": { art: "archer-barrier-elf", extras: ["brass-sentinel", "rosewood-elf"],
    support: ["ribbon", "clockwork-kestrel"],
    picks: ["radiant-barrier-elf", "photonic-lance"], facility: "barrier" },
  "all-element": { art: "shiori-pictomancer", extras: ["prism-slime", "rosewood-elf"],
    support: ["rally-horn"],
    picks: ["shiori-pictomancer", "codex-slime"], facility: "research" },
  "aelune-strategems": { art: "aelune", extras: ["open-contract", "elysra"],
    support: ["magic-missile", "capital-guild-firebrand", "brass-charger", "fortunes-gambit"],
    picks: ["aelune", "fire-wall"], facility: "mana" },
  rush: { art: "duelist", extras: ["clockwork-swift", "elysra"],
    support: ["capital-guild-firebrand", "falkirk-gale-dancer", "rally-horn", "brass-charger"],
    picks: ["flanking-courier", "slipstream"], facility: "deploy" },
  riona: { art: "riona", extras: ["guild-pennant", "elysra"],
    support: ["astraeum-spark-adept", "astraeum-stormcaller", "rally-horn", "clockwork-kestrel"],
    picks: ["riona", "lightning-punch"], facility: "mana" },
  control: { art: "edelweiss", extras: ["brass-sentinel", "garts-dank-ritual"],
    support: ["magic-missile", "clockwork-kestrel"],
    picks: ["edelweiss", "icicle"], facility: "repair" },
  reclaim: { art: "evelyne", extras: ["prism-slime", "garts-dank-ritual"],
    support: ["brass-charger"],
    picks: ["revenant", "evelyne"], facility: "medical" },
  toolbox: { art: "astra-slime", extras: ["magic-missile", "fortunes-gambit", "rosewood-elf"],
    support: ["ribbon"],
    picks: ["backwash", "arc"], facility: "observe" },
  gart: { art: "gart", extras: ["bottled-starlight", "garts-dank-ritual"],
    support: ["ribbon", "fortunes-gambit"],
    picks: ["gart", "defense-potion"], facility: "barrier" },
  [STAMPEDE]: {
    name: "Stormglass Stampede", role: "Fragile attackers", art: "astraeum-stormcaller",
    extras: [], picks: ["icicle-lancer", "rally-horn", "open-contract"], facility: "research",
    lineup: ["icicle-lancer", "rally-horn", "open-contract", "glacial-wolf", "crystal-sabertooth",
      "astraeum-stormcaller", "thunderclap-behemoth", "frozen-executioner", "permafrost-dragon",
      "glacier-colossus", "rally-horn", "open-contract"],
  },
  [SEMIFINAL]: { art: ["riki", "edelweiss"], extras: ["tidal-insight"],
    support: ["wind-blade", "mega-tornado", "shatterstorm", "shatter", "falkirk-gale-dancer"],
    picks: ["riki", "edelweiss", "elu-guild-assistant"], facility: "deploy" },
};

// Optional objectives are scored only after a win and never change the duel.
const goals = {
  swift: { name: "Swift Completion", text: "Win by the end of your sixth turn.",
    met: (_, duel) => duel.turn <= 12 },
  scholar: { name: "Elemental Scholar", text: "Win with at least five affinities attuned.",
    met: player => player.affinities.length >= 5 },
  full: { name: "Full House", text: "Win with all six Unit slots occupied.",
    met: player => player.board.length === FIELD_LIMIT },
  odds: { name: "Against the Odds", text: "Win with 5 Workshop HP or less.",
    met: player => player.hp <= 5 },
  pristine: { name: "Pristine Finish", text: "Win with your Workshop at full HP.",
    met: player => player.hp === player.maxHP },
};
export const objective = (run, index = run.history.length) => goals[run.goals[index]];

function shuffle(entries, random) {
  const result = entries.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const starterIds = Object.keys(schools).filter(id => id !== SEMIFINAL && id !== STAMPEDE);

const rotating = starterIds.filter(id => id !== TRIO);

export function starterOffers(random = Math.random) {
  return shuffle(rotating, random).slice(0, 3).concat(TRIO);
}

export function beginRun(id, random = Math.random) {
  if (!starterIds.includes(id)) return null;
  const deck = starter(id).cards;
  const run = {
    starter: id, route: shuffle(rotating.filter(key => key !== id), random).slice(0, FORK_SLOTS).concat(SEMIFINAL, STAMPEDE),
    goals: shuffle(Object.keys(goals), random),
    deck: [...deck], history: [], config: normalizeConfig(), phase: "route",
  };
  // Save one roll per fork before showing rival previews.
  run.assessors = [3,4].map(stage => random() < .50
    ? run.route[2*(stage-1)+Math.floor(random()*2)] : null);
  run.rival = opponentDeck(run, "final");
  return run;
}

export const round = run => run.history.length + 1;
// Victory opens the next duel’s allowance before the win enters history.
export const deckLimit = duel => Math.min(COMMISSION_MAX, DECK_SIZE + 3 * (duel - 1));
const STAGES = 10;
export const stages = run => run.randomizer ? STAGES : FINAL;
export const capacity = (run, stage = round(run)) => run.randomizer
  ? Math.min(COMMISSION_MAX, DECK_SIZE + stage - 1) : deckLimit(stage);
const singleton = deck => validCommissionDeck(deck) && new Set(deck).size === deck.length;

// Standalone estimates, independent of element, rarity, or other cards.
function power(c) {
  const effect = e => {
    if (!e) return 0;
    const value = {execute:6, absoluteZero:6, shatterstorm:6, returnAllUnits:5,
      blindAll:5, icicleDisaster:5, cancelOrRemove:5, bounce:4, freeze:4,
      petrify:4, stun:4, suspend:4, draw:4, fireball:4, damage:2,
      attach:2, heal:1, ward:1}[e.kind] ?? 3;
    return value + Math.min(4, Number(e.amount)||0)*.55;
  };
  const stats = c.type === "Unit"
    ? c.attack + .76*c.hp + .6*effect(c.enter) + .45*effect(c.onHit) +
      .35*effect(c.onLeave) + [c.rush,c.aerial,c.quickstrike,c.regenerate,c.restless].filter(Boolean).length*1.35
    : Math.max(effect(c.effect), ...(c.modes||[]).map(m=>effect(m.effect||m))) +
      (c.modes?.length>1 ? 1 : 0) + (c.hpBonus||0)*.6;
  return stats - .85*c.cost + (c.interrupt ? .85:0) + (c.recycleCost!=null ? .65:0)
    - (c.requiresAttunement ? .65:0) - (c.requiresDefeat?1:0) - (c.fragile?1:0) - (c.deploySacrifice?1:0);
}
const pool = [...cards,...commissionCards].filter(c=>!c.token && c.id!=="vending");
const strength = new Map(pool.map(c=>[c.id,power(c)]));
export const deckPower = deck => deck.reduce((n,id)=>n+strength.get(id),0)/deck.length;
strength.set("chihiro",power(card("chihiro")));
const rivals = Array.from({length:STAGES*3},(_,i)=>"draft-"+i);
const rivalName = id => "Rival " + (1+Math.floor(rivals.indexOf(id)/3)) + " · " + "ABC"[rivals.indexOf(id)%3];

export const hasBreak = deck => deck.some(id=>breakers.includes(id));
const breakers = pool.filter(c=>c.effect?.target==="capacity" || c.modes?.some(m=>m.effect?.target==="capacity")).map(c=>c.id);
const equalizer = "mana-equalizer";
// Each stage draws without replacement across all three rivals. Deal similar
// strength triples together, giving the strongest card to the weakest deck.
function draftStage(run,stage,random) {
  const size=capacity(run,stage), units=Math.round(size*.56);
  const guaranteed=shuffle(breakers,random).slice(0,3);
  const decks=guaranteed.map(id=>[id]);
  const score=deck=>deck.reduce((sum,id)=>sum+strength.get(id),0);
  for(const isUnit of [true,false]) {
    const n=3*(isUnit ? units : size-units-1);
    const ranked=shuffle(pool.filter(c=>(c.type==="Unit")===isUnit &&
      c.id!==equalizer && !guaranteed.includes(c.id)).map(c=>c.id),random)
      .sort((a,b)=>strength.get(a)-strength.get(b));
    const width=Math.max(n,Math.floor(ranked.length*.53));
    const start=Math.round((ranked.length-width)*(stage-1)/(STAGES-1));
    const picks=Array.from({length:n},(_,j)=>{
      const lo=Math.floor(j*width/n),hi=Math.floor((j+1)*width/n);
      return ranked[start+lo+Math.floor(random()*(hi-lo))];
    });
    if(isUnit && stage>=6) picks[0]=equalizer;
    if(isUnit && stage>=6 && stage<=9 && random()<.33) picks[1]="chihiro";
    picks.sort((a,b)=>strength.get(b)-strength.get(a));
    for(let j=0;j<n;j+=3) {
      decks.sort((a,b)=>score(a)-score(b));
      decks.forEach((deck,k)=>deck.push(picks[j+k]));
    }
  }
  shuffle(decks,random).forEach((deck,i)=>{
    run.decks[rivals[3*(stage-1)+i]]=deck.reverse();
  });
}

// Leave completed encounters and any active duel or reward untouched.
// Derive the replacement from the old offer so reloading cannot reroll it.
function upgradeRivalOffers(run) {
  if(!["route","duel","reward"].includes(run.phase)) return;
  const first=round(run)+(run.phase==="route"?0:1);
  for(let stage=first;stage<=STAGES;stage++){
    const cards=rivals.slice(3*stage-3,3*stage).flatMap(id=>run.decks[id]);
    if(new Set(cards).size===cards.length) continue;
    let seed=stage;
    for(const ch of cards.join("/")) seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
    draftStage(run,stage,()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
}

export function randomRun(random=Math.random) {
  const run = {randomizer:true, requireBreak:true, starter:"randomizer", phase:"route", history:[],
    config:normalizeConfig(), route:[...rivals], decks:{},
    goals:[...shuffle(Object.keys(goals),random),...shuffle(Object.keys(goals),random)]};
  // Sample across the entire pool for the player. For rivals move a
  // stratified window up the rankings, keeping a playable Unit share.
  const groups = [true,false].map(unit=>pool.filter(c=>c.id!==equalizer && (c.type==="Unit")===unit).map(c=>c.id));
  run.deck = groups.flatMap((ids,i)=>shuffle(ids,random).slice(0,i?9:12));
  const pickBreak=()=>breakers[Math.floor(random()*breakers.length)];
  if(!hasBreak(run.deck))run.deck[20]=pickBreak();
  for(let stage=1;stage<=STAGES;stage++) draftStage(run,stage,random);
  return run;
}

function validRandomRun(run) {
  if (run.starter!=="randomizer" || !singleton(run.deck) || !Array.isArray(run.history) ||
      run.history.length>STAGES || !["route","duel","reward","lost","won"].includes(run.phase) ||
      (run.phase==="won")!==(run.history.length===STAGES) || run.deck.length>capacity(run) ||
      !Array.isArray(run.goals) || run.goals.length!==STAGES || !run.goals.every(id=>Object.hasOwn(goals,id)) ||
      !rivals.every((id,i)=>singleton(run.decks[id]) && run.decks[id].length===capacity(run,1+Math.floor(i/3)))) return false;
  run.route=[...rivals];
  if (!run.history.every((h,i)=>rivals.slice(i*3,i*3+3).includes(h.id) &&
      [h.added,h.removed].every(list=>Array.isArray(list)&&list.every(id=>strength.has(id))) &&
      h.added.length<=PICK_LIMIT && h.added.every(id=>run.decks[h.id].includes(id)))) return false;
  if (["duel","reward","lost"].includes(run.phase)) {
    if (!routes(run).includes(run.opponent)) return false;
    run.encounter = run.decks[run.opponent];
  }
  return true;
}

export const editLimit = run => capacity(run,round(run) + (run.phase === "reward" ? 1 : 0));
export const budget = run => Math.min(4, run.history.length * 2);
export const routes = run => run.randomizer ? run.route.slice(run.history.length*3,run.history.length*3+3) : round(run) === FINAL ? ["final"] :
  run.route.slice(run.history.length * 2, run.history.length * 2 + 2);
export const opponentName = id => rivals.includes(id) ? rivalName(id) : id === "final" ? "Rival Commissioner" : schools[id].name ?? starter(id).name;
// All eight statuses, including cards that apply one via a mode, trigger or block.
// Cards which only benefit from, cure, or resist a status are not status sources.
export const rivalSingles = Object.freeze([
  "draw-bow", "luna-slime", "disorientation-powder", "incendiary-flask",
  "shock-capsule", "flash-bomb", "petrification", "sleep-evocation", "mandatory-break",
  "water-ball", "stasis", "absolute-zero", "number-five", "icicle", "flash",
  "radiant-barrier", "blinding-radiance", "radiant-barrier-elf",
]);

export const recruitLimit = id => rivalSingles.includes(id) ? 1 : copyLimit(id);

// The Commissioner keeps the recruits from all paths passed up. Fill the
// remaining slots with the school's signature cards and Units.
export function opponentDeck(run, id) {
  if (run.randomizer) return run.decks[id];
  if (run.opponent === id && run.encounter) return run.encounter;
  const final = id === "final";
  const base = final ? run.starter : id;
  const school = schools[base];
  const limit = capacity(run);
  const deck = [...rivalSingles];
  const stage = round(run);
  if (!final && stage >= 3 && stage <= 4 && run.assessors?.[stage-3] === id) deck.push("chihiro");
  const add = key => {
    if (deck.length < limit && deck.filter(c => c === key).length < recruitLimit(key)) deck.push(key);
  };
  if (school.lineup) {
    school.lineup.forEach(add);
    return deck;
  }
  const cards = starter(base).cards;
  const recruits = final ? run.history.flatMap(entry => entry.gains) : school.extras;
  recruits.forEach(add);
  // Even the smallest rival has room for both signature cards and a school Unit.
  const units = [...school.picks, ...cards].filter(key => card(key).type === "Unit" && !rivalSingles.includes(key));
  const core = [...new Set([units[0], ...school.picks, ...school.support, ...units, ...cards])];
  for (const key of core) if (!deck.includes(key)) add(key);
  for (const [key, n] of deckCounts(cards)) if (n === 2) add(key);
  return deck;
}

export function opponentConfig(run, id) {
  if (!budget(run)) return normalizeConfig();
  const facility = run.randomizer ? ["research","barrier","medical"][rivals.indexOf(id)%3] : id === "final" ? "research" : schools[id].facility;
  const cost = configCost({ modules: [facility], reinforce: 0 });
  if (cost > budget(run)) return { modules: [], reinforce: budget(run) };
  return { modules: [facility], reinforce: budget(run) - cost };
}

export function configure(run, config) {
  if (run.phase !== "route") return false;
  const next = normalizeConfig(config);
  if (configCost(next) > budget(run) || next.reinforce !== config.reinforce ||
      next.modules.length !== config.modules.length) return false;
  run.config = next;
  return true;
}

export function rivalPicks(run, id) {
  const choices = schools[id];
  const gained = [];
  const available = opponentDeck(run, id);
  const recruited = deckCounts(run.history.flatMap(entry => entry.gains));
  for (const pick of [...choices.picks, ...choices.extras, ...available]) {
    if (pick==="chihiro" || rivalSingles.includes(pick) || !available.includes(pick)) continue;
    if (!gained.includes(pick) && (recruited.get(pick) ?? 0) < recruitLimit(pick)) gained.push(pick);
    if (gained.length === 3) break;
  }
  return gained;
}

export function faceOpponent(run, id, random = Math.random) {
  if (run.phase !== "route" || !routes(run).includes(id) ||
      (run.randomizer ? (!singleton(run.deck) || (run.requireBreak && !hasBreak(run.deck))) : !validCommissionDeck(run.deck)) || run.deck.length > capacity(run)) return false;
  if (run.encounter?.length > capacity(run)) delete run.encounter;
  run.encounter = opponentDeck(run, id);
  run.opponent = id;
  run.duel = newGame([run.deck, run.encounter], {
    commission: true, random, first: 0,
    names: ["Your Workshop", opponentName(id)],
    configurations: [run.config, opponentConfig(run, id)],
  });
  run.phase = "duel";
  return true;
}

// Let the player choose cuts for a save made before progressive deck limits.
function trimSavedDeck(run) {
  run.phase = "trim";
  run.edits = { added: [], removed: [] };
}

export function finishDuel(run) {
  if (run.phase !== "duel" || run.duel.phase !== "over") return false;
  const duel = run.duel;
  const { winner } = duel;
  if (![0, 1, null].includes(winner)) return false;
  delete run.duel;
  if (winner === null) {
    if (run.deck.length > capacity(run)) {
      trimSavedDeck(run);
      return true;
    }
    run.phase = "route";
    return faceOpponent(run, run.opponent);
  }
  if (winner === 1) {
    run.phase = "lost";
    return true;
  }
  run.honor = objective(run).met(duel.players[0], duel);
  run.phase = "reward";
  run.edits = { added: [], removed: [] };
  return true;
}

// The route fixes the offer order across reloads and deck edits.
export function guildOffers(run) {
  if (run.randomizer || run.phase !== "reward") return [];
  let seed = 1;
  for (const ch of run.route.join("/")) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
  const regular = shuffle(rewards.filter(c=>!c.unique),random);
  const rare = shuffle(rewards.filter(c=>c.unique),random);
  const start = run.history.length * 5;
  const offer = regular.slice(start,start+5);
  if (round(run)>=3 || run.honor || run.history.some(h=>h.honor)) offer.push(rare[run.history.length]);
  return offer.filter(c=>c && !run.deck.includes(c.id)).map(c=>c.id);
}
export const rewardStock = run => [...guildOffers(run), ...opponentDeck(run,run.opponent)];

function subtract(source, ids) {
  const remaining = source.slice();
  for (const id of ids) {
    const index = remaining.indexOf(id);
    if (index < 0) return null;
    remaining.splice(index, 1);
  }
  return remaining;
}

export function editedDeck(run, edits = run.edits) {
  if (!["reward", "trim"].includes(run.phase) || !Array.isArray(edits?.added) || !Array.isArray(edits.removed) ||
      edits.added.length > PICK_LIMIT || edits.removed.length > run.deck.length) return null;
  if (run.phase === "trim" && edits.added.length) return null;
  if (run.phase === "reward" && !subtract(rewardStock(run), edits.added)) return null;
  const kept = subtract(run.deck, edits.removed);
  if (!kept) return null;
  const next = [...kept, ...edits.added];
  const counts = deckCounts(next);
  if (edits.added.some(id => counts.get(id) > recruitLimit(id))) return null;
  return (run.randomizer ? singleton(next) : validCommissionDeck(next)) ? next : null;
}

export function editReward(run, action, id) {
  if (!["reward", "trim"].includes(run.phase)) return false;
  const { added, removed } = run.edits;
  let next;
  switch (action) {
    case "take": next = { added: [...added, id], removed }; break;
    case "return": next = { added: subtract(added, [id]), removed }; break;
    case "cut": next = { added, removed: [...removed, id] }; break;
    case "restore": next = { added, removed: subtract(removed, [id]) }; break;
    case "reset": next = { added: [], removed: [] }; break;
    default: return false;
  }
  const draft = editedDeck(run, next);
  if (!draft) return false;
  // Older saves may start above the cap. Only reductions or reset are safe there.
  if (draft.length > editLimit(run) && !["cut", "return", "reset"].includes(action)) return false;
  run.edits = next;
  return true;
}

export function commitReward(run) {
  const next = editedDeck(run);
  if (!next || (run.requireBreak && !hasBreak(next)) || next.length > editLimit(run)) return false;
  // Group mandatory Break options together at the end of the roster.
  if(run.requireBreak) next.sort((a,b)=>Number(breakers.includes(a))-Number(breakers.includes(b)));
  if (run.phase === "trim") {
    run.deck = next;
    delete run.edits;
    run.phase = "route";
    return !run.opponent || faceOpponent(run, run.opponent);
  }
  const passed = !run.randomizer && routes(run).find(id => id !== run.opponent);
  const gains = passed ? rivalPicks(run, passed) : [];
  run.history.push({ id: run.opponent, passed, gains, honor: run.honor, ...run.edits });
  if (!run.randomizer && run.history.length < FINAL) run.rival = opponentDeck(run, "final");
  delete run.honor;
  run.deck = next;
  delete run.edits;
  delete run.encounter;
  delete run.opponent;
  run.phase = run.history.length === stages(run) ? "won" : "route";
  return true;
}

export function serializeRun(run) {
  return JSON.stringify(run, (_, value) => value instanceof Set ? [...value] : value);
}

export function restoreRun(json) {
  try {
    const run = JSON.parse(json);
    if (run?.randomizer) {
      if (!validRandomRun(run)) return null;
      upgradeRivalOffers(run);
    } else {
    if (!run || !starter(run.starter) || !Array.isArray(run.route) ||
        ![FORK_SLOTS + 1, FORK_SLOTS + 2].includes(run.route.length) ||
        new Set([run.starter, ...run.route]).size !== run.route.length + 1 ||
        (run.route.length === FORK_SLOTS + 1 && run.route.at(-1) !== SEMIFINAL) ||
        !run.route.every(id => Object.hasOwn(schools, id)) ||
        !validCommissionDeck(run.deck) || !validCommissionDeck(run.rival) ||
        !Array.isArray(run.history) || run.history.length > FINAL ||
        !["route", "trim", "duel", "reward", "won", "lost"].includes(run.phase) ||
        (run.history.length === FINAL) !== (run.phase === "won")) return null;
    if (!run.goals) run.goals = Object.keys(goals);
    if (!Array.isArray(run.goals) || run.goals.length !== FINAL ||
        !run.goals.every(id => Object.hasOwn(goals, id)) ||
        !run.history.every((entry, i) =>
          (i === FINAL - 1 ? entry.id === "final" : run.route.slice(i*2, i*2+2).includes(entry.id)) &&
          Array.isArray(entry.added) && entry.added.length <= PICK_LIMIT && entry.added.every(id => card(id)) &&
          Array.isArray(entry.removed) && entry.removed.every(id => card(id)))) return null;
    // Upgrade old forks without changing a completed encounter or replacing an active duel.
    if (run.route.includes(STAMPEDE) &&
        (run.route[FORK_SLOTS] !== SEMIFINAL || run.route[FORK_SLOTS + 1] !== STAMPEDE)) return null;
    if (!run.route.includes(STAMPEDE) && run.route.length === FORK_SLOTS + 2 && run.starter !== SEMIFINAL &&
        run.history.length < FINAL - 1 && !(round(run) === FINAL - 1 && run.opponent) &&
        run.opponent !== SEMIFINAL && !run.history.some(entry => entry.id === SEMIFINAL)) {
      const early = run.route.slice(0, FORK_SLOTS);
      const slot = early.indexOf(SEMIFINAL);
      if (slot !== -1) early[slot] = run.route[FORK_SLOTS];
      run.route = early.concat(SEMIFINAL);
    }
    // Keep the original rewards for players already fighting the old single semifinal.
    if (run.route.length === FORK_SLOTS + 1 &&
        (round(run) < FINAL - 1 || (round(run) === FINAL - 1 && !run.opponent))) {
      run.route.push(STAMPEDE);
    }
    }
    run.config = normalizeConfig(run.config);
    if (configCost(run.config) > budget(run)) return null;
    if (!run.randomizer && round(run) < FINAL) run.rival = opponentDeck(run, "final");
    if (run.phase === "route" && run.deck.length > capacity(run)) trimSavedDeck(run);
    const rematch = run.phase === "trim" && run.opponent;
    if ((rematch || ["duel", "reward", "lost"].includes(run.phase)) && !routes(run).includes(run.opponent)) return null;
    if (rematch || ["duel", "reward"].includes(run.phase)) {
      // Preserve the original pool of a duel saved before encounter snapshots.
      run.encounter ??= run.opponent === "final" ? run.rival : schools[run.opponent].lineup ? opponentDeck(run, run.opponent) :
        [...starter(run.opponent).cards, ...schools[run.opponent].extras];
      if (!validCommissionDeck(run.encounter)) return null;
    } else delete run.encounter;
    if (["reward", "trim"].includes(run.phase) && !editedDeck(run)) return null;
    if (run.phase === "duel") {
      const duel = run.duel;
      if (!Number.isInteger(duel.turn) || !Array.isArray(duel.players) || duel.players.length !== 2 ||
          !duel.players.every(p => Number.isInteger(p.hp) &&
            [p.board, p.deck, p.hand, p.faceDown ?? [], p.discard].every(zone => zone.every(entry => card(entry.id))))) return null;
      duel.commission = true;
      duel.players[0].name = "Your Workshop";
      duel.players[1].name = opponentName(run.opponent);
      duel.absoluteZeroSources = new Set(duel.absoluteZeroSources);
      duel.random = Math.random;
      resumePassedInterrupt(duel);
    }
    return run;
  } catch {
    return null;
  }
}
