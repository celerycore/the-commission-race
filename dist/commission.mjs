import { card, FIELD_LIMIT, presets } from "./cards.mjs?v=1.2.0";
import { configCost, newGame, normalizeConfig, validCommissionDeck } from "./game.mjs?v=1.2.0";

export const PICK_LIMIT = 5;
export const FINAL = 5;
export const SAVE_KEY = "cr-grand-commission-v1";
export const starter = id => presets.find(deck => deck.id === id);

// Each opposing school brings two extra cards. Its first picks also tell the
// Commissioner which cards complement one another if the player passes it up.
export const schools = {
  "barrier-elves": { art: "archer-barrier-elf", extras: ["brass-sentinel", "bottled-starlight"],
    picks: ["radiant-barrier-elf", "photonic-lance"], facility: "barrier" },
  "all-element": { art: "shiori-pictomancer", extras: ["prism-slime", "open-contract"],
    picks: ["shiori-pictomancer", "codex-slime"], facility: "research" },
  "aelune-strategems": { art: "aelune", extras: ["open-contract", "clockwork-swift"],
    picks: ["aelune", "fire-wall"], facility: "mana" },
  rush: { art: "duelist", extras: ["clockwork-swift", "guild-pennant"],
    picks: ["flanking-courier", "slipstream"], facility: "deploy" },
  riona: { art: "riona", extras: ["guild-pennant", "clockwork-swift"],
    picks: ["riona", "lightning-punch"], facility: "mana" },
  control: { art: "edelweiss", extras: ["brass-sentinel", "open-contract"],
    picks: ["edelweiss", "icicle"], facility: "repair" },
  reclaim: { art: "evelyne", extras: ["prism-slime", "brass-sentinel"],
    picks: ["revenant", "evelyne"], facility: "medical" },
  toolbox: { art: "astra-slime", extras: ["prism-slime", "bottled-starlight"],
    picks: ["backwash", "arc"], facility: "observe" },
  gart: { art: "gart", extras: ["bottled-starlight", "guild-pennant"],
    picks: ["gart", "defense-potion"], facility: "barrier" },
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

export function starterOffers(random = Math.random) {
  return shuffle(Object.keys(schools), random).slice(0, 3);
}

export function beginRun(id, random = Math.random) {
  const deck = starter(id).cards;
  return {
    starter: id, route: shuffle(Object.keys(schools).filter(key => key !== id), random),
    goals: shuffle(Object.keys(goals), random),
    deck: [...deck], rival: [...deck], history: [], config: normalizeConfig(), phase: "route",
  };
}

export const round = run => run.history.length + 1;
export const budget = run => Math.min(4, run.history.length * 2);
export const routes = run => round(run) === FINAL ? ["final"] :
  run.route.slice(run.history.length * 2, run.history.length * 2 + 2);
export const opponentName = id => id === "final" ? "Rival Commissioner" : starter(id).name;
export const opponentDeck = (run, id) => id === "final" ? run.rival : [...starter(id).cards, ...schools[id].extras];

export function opponentConfig(run, id) {
  if (!budget(run)) return normalizeConfig();
  const facility = id === "final" ? "research" : schools[id].facility;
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
  for (const pick of [...choices.picks, ...choices.extras, ...starter(id).cards]) {
    if (!gained.includes(pick) && validCommissionDeck([...run.rival, ...gained, pick])) gained.push(pick);
    if (gained.length === 3) break;
  }
  return gained;
}

export function faceOpponent(run, id, random = Math.random) {
  if (run.phase !== "route" || !routes(run).includes(id)) return false;
  run.opponent = id;
  run.duel = newGame([run.deck, opponentDeck(run, id)], {
    commission: true, random, first: 0,
    names: ["Your Workshop", opponentName(id)],
    configurations: [run.config, opponentConfig(run, id)],
  });
  run.phase = "duel";
  return true;
}

export function finishDuel(run) {
  if (run.phase !== "duel" || run.duel.phase !== "over") return false;
  const duel = run.duel;
  const { winner } = duel;
  if (![0, 1, null].includes(winner)) return false;
  delete run.duel;
  if (winner === null) {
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

// The source of the reward is always the original encounter list, independent
// of hand, board, tokens, discard, Delete, or remaining draw pile.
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
  if (run.phase !== "reward" || !Array.isArray(edits?.added) || !Array.isArray(edits.removed) ||
      edits.added.length > PICK_LIMIT || edits.removed.length > run.deck.length ||
      !subtract(opponentDeck(run, run.opponent), edits.added)) return null;
  const kept = subtract(run.deck, edits.removed);
  if (!kept) return null;
  const next = [...kept, ...edits.added];
  return validCommissionDeck(next) ? next : null;
}

export function editReward(run, action, id) {
  if (run.phase !== "reward") return false;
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
  if (!editedDeck(run, next)) return false;
  run.edits = next;
  return true;
}

export function commitReward(run) {
  const next = editedDeck(run);
  if (!next) return false;
  const passed = routes(run).find(id => id !== run.opponent);
  const gains = passed ? rivalPicks(run, passed) : [];
  run.rival.push(...gains);
  run.history.push({ id: run.opponent, passed, gains, honor: run.honor, ...run.edits });
  delete run.honor;
  run.deck = next;
  delete run.edits;
  delete run.opponent;
  run.phase = run.history.length === FINAL ? "won" : "route";
  return true;
}

export function serializeRun(run) {
  return JSON.stringify(run, (_, value) => value instanceof Set ? [...value] : value);
}

export function restoreRun(json) {
  try {
    const run = JSON.parse(json);
    if (!run || !starter(run.starter) || !Array.isArray(run.route) ||
        run.route.length !== 8 || new Set([run.starter, ...run.route]).size !== 9 ||
        !run.route.every(id => Object.hasOwn(schools, id)) ||
        !validCommissionDeck(run.deck) || !validCommissionDeck(run.rival) ||
        !Array.isArray(run.history) || run.history.length > FINAL ||
        !["route", "duel", "reward", "won", "lost"].includes(run.phase) ||
        (run.history.length === FINAL) !== (run.phase === "won")) return null;
    if (!run.goals) run.goals = Object.keys(goals);
    if (!Array.isArray(run.goals) || run.goals.length !== FINAL ||
        !run.goals.every(id => Object.hasOwn(goals, id)) ||
        !run.history.every((entry, i) =>
          (i === FINAL - 1 ? entry.id === "final" : run.route.slice(i*2, i*2+2).includes(entry.id)) &&
          Array.isArray(entry.added) && entry.added.length <= PICK_LIMIT && entry.added.every(id => card(id)) &&
          Array.isArray(entry.removed) && entry.removed.every(id => card(id)))) return null;
    run.config = normalizeConfig(run.config);
    if (configCost(run.config) > budget(run)) return null;
    if (["duel", "reward", "lost"].includes(run.phase) && !routes(run).includes(run.opponent)) return null;
    if (run.phase === "reward" && !editedDeck(run)) return null;
    if (run.phase === "duel") {
      const duel = run.duel;
      if (!Number.isInteger(duel.turn) || !Array.isArray(duel.players) || duel.players.length !== 2 ||
          !duel.players.every(p => Number.isInteger(p.hp) &&
            [p.board, p.deck, p.hand, p.discard].every(zone => zone.every(entry => card(entry.id))))) return null;
      duel.players[0].name = "Your Workshop";
      duel.players[1].name = opponentName(run.opponent);
      duel.absoluteZeroSources = new Set(duel.absoluteZeroSources);
      duel.random = Math.random;
    }
    return run;
  } catch {
    return null;
  }
}
