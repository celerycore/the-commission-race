export const ELEMENTS = ["Fire", "Water", "Earth", "Wind", "Ice", "Lightning", "Light", "Dark"];
export const MIN_DECK = 24;
export const MAX_COPIES = 3;
export const START_HP = 20;
export const MAX_MANA = 8;
export const FIELD_LIMIT = 6;

const unit = (id, name, element, cost, attack, hp, subtype, rule, traits = {}) =>
  ({ id, name, element, cost, attack, hp, subtype, rule, type: "Unit", ...traits });
const spell = (id, name, element, type, cost, rule, kind, amount, target = "none") =>
  ({ id, name, element, type, cost, rule, effect: { kind, amount, target } });

export const cards = [
  unit("runner", "Cinder Runner", "Fire", 1, 1, 1, "Scout", "Rush. Can attack this turn.", { rush: true }),
  unit("duelist", "Cinerosa Duelist", "Fire", 2, 2, 2, "Beastkin", "Rush. Can attack this turn.", { rush: true }),
  unit("aelune", "Aelune, Cinerosa Wielder", "Fire", 4, 3, 3, "Beastkin", "Rush. Can attack this turn.", { rush: true }),
  spell("volley", "Ember Volley", "Fire", "Tactic", 2, "Deal 2 to an enemy Unit or Workshop.", "damage", 2, "enemy"),
  spell("snap", "Cinder Snap", "Fire", "Interrupt", 1, "Deal 1 to an enemy Unit.", "damage", 1, "enemyUnit"),

  unit("tidemote", "Tidemote", "Water", 1, 1, 2, "Elemental", ""),
  unit("keeper", "Veylport Tidekeeper", "Water", 3, 2, 3, "Mage", "On deploy, heal your Workshop by 2.", { enter: { kind: "healWorkshop", amount: 2 } }),
  unit("courier", "Deepwater Courier", "Water", 4, 3, 3, "Scout", "On deploy, draw a card.", { enter: { kind: "draw", amount: 1 } }),
  spell("mend", "Tidal Mend", "Water", "Tactic", 2, "Heal an allied Unit or your Workshop by 3.", "heal", 3, "ally"),
  spell("backwash", "Backwash", "Water", "Interrupt", 2, "Return an enemy Unit to its owner's hand.", "bounce", 0, "enemyUnit"),

  unit("sentry", "Pictomancy Sentry", "Earth", 1, 0, 3, "Construct", ""),
  unit("clayguard", "Falkirk Clayguard", "Earth", 2, 2, 2, "Construct", ""),
  unit("automaton", "Florez Automaton", "Earth", 5, 4, 5, "Construct", ""),
  spell("blueprint", "Workshop Blueprint", "Earth", "Tactic", 3, "Deploy two 1/1 Clay Constructs, as space allows.", "tokens", 2),
  spell("brace", "Stone Brace", "Earth", "Interrupt", 1, "Give an allied Unit Ward 2 this turn.", "ward", 2, "allyUnit"),

  unit("windrunner", "Capital Windrunner", "Wind", 1, 2, 1, "Scout", ""),
  unit("glider", "Falkirk Glider", "Wind", 2, 1, 2, "Scout", "On deploy, draw a card.", { enter: { kind: "draw", amount: 1 } }),
  unit("strider", "Azure Forest Strider", "Wind", 3, 2, 3, "Scout", "Rush. Can attack this turn.", { rush: true }),
  spell("tailwind", "Tailwind", "Wind", "Tactic", 2, "Draw two cards.", "draw", 2),
  spell("slipstream", "Slipstream", "Wind", "Interrupt", 1, "Give an allied Unit +2 ATK this turn.", "boost", 2, "allyUnit"),

  unit("familiar", "Frostline Familiar", "Ice", 1, 1, 2, "Elemental", ""),
  unit("adept", "Glacial Blade Adept", "Ice", 3, 2, 4, "Swordswoman", ""),
  unit("edelweiss", "Edelweiss, Glacial Blade", "Ice", 5, 4, 4, "Assassin", "On deploy, gain Ward 2 this turn.", { enter: { kind: "selfWard", amount: 2 } }),
  spell("icicle", "Icicle Disaster", "Ice", "Tactic", 4, "Deal 2 to every enemy Unit.", "sweep", 2),
  spell("stasis", "Frostbound Stasis", "Ice", "Interrupt", 2, "Stun an enemy Unit this turn. It cannot attack or block.", "stun", 0, "enemyUnit"),

  unit("spark", "Spark Apprentice", "Lightning", 1, 1, 1, "Mage", "On deploy, draw a card.", { enter: { kind: "draw", amount: 1 } }),
  unit("riona", "Riona, Volthazar Bearer", "Lightning", 3, 3, 2, "Brawler", "Rush. Can attack this turn.", { rush: true }),
  unit("conductor", "Astraeum Conductor", "Lightning", 4, 4, 2, "Mage", ""),
  spell("arc", "Arc Discharge", "Lightning", "Tactic", 3, "Deal 3 to an enemy Unit.", "damage", 3, "enemyUnit"),
  spell("static", "Static Cut", "Lightning", "Interrupt", 2, "Deal 2 to an enemy Unit.", "damage", 2, "enemyUnit"),

  unit("acolyte", "Lantern Acolyte", "Light", 1, 1, 2, "Cleric", "On deploy, heal your Workshop by 1.", { enter: { kind: "healWorkshop", amount: 1 } }),
  unit("celestine", "Sister Celestine", "Light", 3, 2, 3, "Cleric", "On deploy, heal your Workshop by 3.", { enter: { kind: "healWorkshop", amount: 3 } }),
  unit("paladin", "Elarion Paladin", "Light", 4, 3, 4, "Paladin", "On deploy, gain Ward 1 this turn.", { enter: { kind: "selfWard", amount: 1 } }),
  spell("renewal", "Divine Renewal", "Light", "Tactic", 2, "Heal an allied Unit or your Workshop by 4.", "heal", 4, "ally"),
  spell("luminous", "Luminous Ward", "Light", "Interrupt", 2, "Give an allied Unit or your Workshop Ward 3 this turn.", "ward", 3, "ally"),

  unit("informant", "Inkspire Informant", "Dark", 1, 1, 1, "Assassin", "When defeated, draw a card.", { fallen: "draw" }),
  unit("revenant", "Bellgrave Revenant", "Dark", 2, 2, 1, "Undead", "When defeated, deploy a 1/1 Shade if there is space.", { fallen: "shade" }),
  unit("evelyne", "Evelyne Bellgrave", "Dark", 4, 3, 3, "Necromancer", "On deploy, return your most recently discarded Unit to hand.", { enter: { kind: "lastUnit" } }),
  spell("offering", "Obsidian Offering", "Dark", "Tactic", 2, "Sacrifice an allied Unit. Draw two cards.", "sacrifice", 2, "allyUnit"),
  spell("recall", "Grave Recall", "Dark", "Tactic", 1, "Return a Unit from your discard to your hand.", "recover", 0, "discardUnit"),
  spell("void", "Void Screen", "Dark", "Interrupt", 2, "Cancel the pending enemy Interrupt.", "cancel", 0, "pendingInterrupt"),
];

const tokens = [
  unit("clay", "Clay Construct", "Earth", 0, 1, 1, "Token", "", { token: true }),
  unit("shade", "Shade", "Dark", 0, 1, 1, "Token", "", { token: true }),
];
const registry = new Map([...cards, ...tokens].map((card) => [card.id, card]));
export const card = (id) => registry.get(id);
const expand = (counts) => counts.flatMap(([id, count]) => Array(count).fill(id));

export const presets = [
  {
    id: "rush", name: "Cinerosa Rush", role: "Aggro",
    plan: "Deploy cheap Rush Units and turn open lanes into damage. Save Slipstream for a decisive clash.",
    cards: expand([["runner",3],["duelist",3],["aelune",2],["volley",3],["snap",2],["windrunner",3],["glider",2],["strider",2],["tailwind",2],["slipstream",2]]),
  },
  {
    id: "workshop", name: "Falkirk Workshop", role: "Midrange",
    plan: "Build a durable Construct line, then use Lightning removal and Riona to win contested lanes.",
    cards: expand([["sentry",3],["clayguard",3],["automaton",2],["blueprint",3],["brace",3],["spark",2],["riona",2],["arc",2],["static",2],["paladin",2]]),
  },
  {
    id: "control", name: "Glacial Sanctuary", role: "Control",
    plan: "Hold mana for Stasis and Backwash. Stabilize with healing, then clear the field for Edelweiss.",
    cards: expand([["familiar",2],["adept",3],["edelweiss",2],["icicle",2],["stasis",3],["tidemote",2],["keeper",2],["backwash",2],["celestine",2],["renewal",2],["luminous",2]]),
  },
  {
    id: "reclaim", name: "Bellgrave Reclamation", role: "Sacrifice",
    plan: "Trade or sacrifice expendable Units, then turn their defeat effects and Grave Recall into another wave.",
    cards: expand([["informant",3],["revenant",3],["evelyne",2],["offering",2],["recall",3],["void",2],["sentry",2],["blueprint",2],["brace",2],["backwash",1],["keeper",2]]),
  },
  {
    id: "toolbox", name: "Outlander Toolbox", role: "Eight-affinity brew",
    plan: "Lead with Lightning, then access all eight affinities for answers such as Backwash, Stasis, and Void Screen.",
    cards: expand([["spark",3],["riona",3],["arc",2],["static",1],["runner",2],["duelist",2],["tidemote",1],["backwash",1],["sentry",1],["brace",1],["glider",2],["adept",1],["stasis",1],["celestine",1],["volley",1],["void",1]]),
  },
];
