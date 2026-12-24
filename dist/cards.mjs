import {rewards} from "./guild-rewards.mjs";
import {install} from "./community.mjs?v=latest274";
// Variants share a character ID, never a catalog ID or copy limit.
const characterNames = Object.freeze({
  mizuki: "Mizuki", fenna: "Fenna", aelune: "Aelune", sasha: "Sasha", elu: "Elu", velmira: "Velmira",
  chihiro: "Chihiro", shiori: "Shiori", riki: "Riki", edelweiss: "Edelweiss", "number-five": "Number Five",
  vela: "Vela", celestine: "Sister Celestine", "noelle-sanctis": "Noelle Sanctis", riona: "Riona", gart: "Gart", evelyne: "Evelyne", elysra: "Elysra", celia: "Celia", rene: "René", mira: "Mira", chitose: "Chitose",
});

export function namedCharacter(characterId) {
  if (!Object.hasOwn(characterNames, characterId)) throw new Error("Unknown character " + characterId);
  return { named: true, characterId, characterName: characterNames[characterId] };
}

const ELEMENTS = ["Fire", "Water", "Earth", "Wind", "Ice", "Lightning", "Light", "Dark"];
const ELEMENTLESS = "Elementless";
const CARD_TYPES = ["Unit", "Tactic", "Item"];
const DECK_SIZE = 21;
const MAX_COPIES = 2;
const START_HP = 20;
const MAX_MANA = 12;
const MANA_BOOST = 1;
const MAX_MANA_BOOSTS = 4;
const FIELD_LIMIT = 6;

// Display metadata only. Never infer ancestry from a job, name or portrait.
export const unitTypes = ["Elemental", "Human", "Elf", "Demon", "Slime", "Beastkin", "Undead", "Homunculus", "Construct", "Bird", "Beast", "Spirit", "Siren", "Goblin"];
const unitIdentities = new Map([
  ["rosewood-elf", ["Elf"]],
  ["elysra", ["Human"]],
  ["gart", ["Human", "Homunculus"]],
  ["elu-guild-assistant", ["Elf", "Construct"]],
  ["velmira-vaelthorne", ["Demon"]],
  ["edelweiss", ["Human"]],
  ["riona", ["Human"]],
  ["paladin", ["Beastkin"]],
  ["celestine", ["Human"]],
  ["rene-verdant-witch", ["Human"]], ["mira-golden-howitzer", ["Beastkin"]],
  ["celia-ivory-vanguard", ["Human"]],
  ["theocracy-initiate", ["Human"]],
  ["evelyne", ["Human"]],
  ["shiori-pictomancer", ["Human"]],
  ["riki", ["Human"]],
  ["sasha-navarro", ["Human"]],
  ["spellblade-barrier-elf", ["Elf", "Construct"]],
  ["archer-barrier-elf", ["Elf", "Construct"]],
  ["radiant-barrier-elf", ["Elf", "Construct"]],
]);

const unit = (id, name, element, cost, attack, hp, subtype, rule, traits = {}) =>
  ({ id, name, element, cost, attack, hp, subtype, rule, type: "Unit",
    identities: unitIdentities.get(id) ?? (unitTypes.includes(subtype) ? [subtype] : []), ...traits });
const tactic = (id, name, element, cost, rule, kind, amount, target = "none") =>
  ({ id, name, element, type: "Tactic", cost, rule, effect: { kind, amount, target } });
const interruptTactic = (...args) => ({ ...tactic(...args), interrupt: true });
const item = (id, name, element, cost, attackBonus, traits = {}) => ({
  id, name, element, type: "Item", cost, ...traits,
  rule: `Attach to an allied Unit. It has +${attackBonus} ATK while this Item is attached.`,
  effect: { kind: "attach", amount: attackBonus, target: "allyUnit" },
});
const fireTactic = (id, name, cost, rule, kind, amount, target, subtype = "Evocation") =>
  ({ ...tactic(id, name, "Fire", cost, rule, kind, amount, target), subtype });
const withRecycle = (definition, recycleCost, extraRule = "") => ({
  ...definition, recycleCost,
  rule: `${definition.rule}\nRecycle (${recycleCost}), Drop this card to Draw a card.${extraRule ? ` ${extraRule}` : ""}`,
});
const rushRule = "Rush. Can attack this turn if deployed before combat.";
const restlessRule = "Restless. This Unit can’t become Exhausted or be affected by Sleep.";

const guildItem = (id, name, element, cost, kind, status, interrupt = false) => withRecycle({
  id, name, element, type: "Item", cost, interrupt,
  rule: `Apply ${status} to any Unit.`,
  art: `./art/${id}.webp`,
  flavor: "Capital Adventurers Guild",
  effect: { kind, amount: 0, target: "anyUnit" },
}, 1);

const exhaustManaRule = "During either Deployment or an Interrupt, you may Exhaust this Unit to gain 1 Usable Mana for that phase or step. You can’t use this ability while New.";

const cards = [
  withRecycle({
    ...item("ribbon", "Ribbon", ELEMENTLESS, 2, 0),
    unique: true, statusImmune: true, bearerAuto: { kind: "selfWard", amount: 1 },
    rule: "Attach to an allied Unit. It gains Auto Ward 1 and cannot gain new statuses. Existing statuses remain.",
    art: "./art/guild-gear.svg#ribbon",
  }, 2),
  { id: "rally-horn", name: "Rally Horn", element: ELEMENTLESS, cost: 2, type: "Item",
    rule: "All Units you control get +1 ATK until the end of the turn. Drop this Item.",
    effect: { kind: "boostAll", amount: 1, target: "none" }, art: "./art/guild-gear.svg#rally-horn" },
  unit("brass-charger", "Brass Charger", ELEMENTLESS, 6, 5, 4, "Construct", rushRule,
    { rush: true, art: "./art/guild-gear.svg#brass-charger" }),
  unit("clockwork-kestrel", "Clockwork Kestrel", ELEMENTLESS, 5, 4, 4, "Construct",
    "Aerial. " + restlessRule, { aerial: true, restless: true, art: "./art/guild-gear.svg#clockwork-kestrel" }),
  unit("draw-bow", "Draw Bow", ELEMENTLESS, 3, 1, 2, "Archer",
    "Anti-Air.\nOn Deploy, deal 1 damage to target Unit or Workshop, then draw a card.",
    { antiAir: true, enter: { kind: "damage", amount: 1, target: "any", draw: 1 },
      art: "./art/draw_bow_art_01.webp", alternateArt: { chance: 0.44, path: "./art/draw_bow_art_02.webp" },
      specialArt: { chance: 0.12, path: "./art/draw_bow_art_03.webp" } }),
  guildItem("disorientation-powder", "Disorientation Powder", "Wind", 2, "confuse", "Confuse", true),
  guildItem("incendiary-flask", "Incendiary Flask", "Fire", 2, "burn", "Burn"),
  guildItem("shock-capsule", "Shock Capsule", "Lightning", 2, "stun", "Stunned", true),
  guildItem("flash-bomb", "Flash Bomb", "Light", 1, "blind", "Blind", true),
  withRecycle({ ...tactic("petrification", "Petrification", "Earth", 4, "Petrify any Unit.", "petrify", 0, "anyUnit"), art: "./art/petrification-regular.webp", specialArt: { chance: 0.01, path: "./art/petrification-special.webp" }, flavor: "Please remain where you are until the cleanup personnel arrive." }, 1),
  withRecycle({ ...tactic("sleep-evocation", "Sleep Evocation", "Dark", 3, "Put any Unit to Sleep.", "sleep", 0, "anyUnit"),
    art: "./art/sleep-evocation.webp" }, 1),
  {
    id: "mandatory-break", name: "Mandatory Break", element: "Dark", type: "Tactic", cost: 4, interrupt: true,
    rule: "Exhaust target Unit. If that Unit is already Exhausted, apply Sleep to it instead. You may draw a card.",
    modes: [
      { id: "draw", label: "Draw a card", effect: { kind: "mandatoryBreak", target: "anyUnit", amount: 0, draw: true } },
      { id: "no-draw", label: "Do not draw", effect: { kind: "mandatoryBreak", target: "anyUnit", amount: 0, draw: false } },
    ],
    flavor: "Even the most dedicated Artificer requires scheduled maintenance. — Velmira Vaelthorne",
    art: "./art/mandatory-break-regular.webp",
    alternateArt: { chance: 0.01, path: "./art/mandatory-break-alternate.webp" },
    specialArt: { chance: 0.01, path: "./art/mandatory-break-special.webp" },
  },
  unit("luna-slime", "Luna Slime", ELEMENTLESS, 0, 0, 3, "Slime", "",
    { art: "./art/luna-slime.webp" }),
  unit("runner", "Flicker Blade", "Fire", 1, 1, 1, "Scout", rushRule,
    { rush: true, art: "./art/flicker-blade-regular.webp",
      flavor: "Different blades, different beginnings, but the same instinct to charge ahead.",
      artVariants: [
        { id: "regular", label: "Regular", path: "./art/flicker-blade-regular.webp", weight: 20 },
        { id: "alternate-1", label: "Alternate 1", path: "./art/flicker-blade-alternate-1.webp", weight: 20 },
        { id: "alternate-2", label: "Alternate 2", path: "./art/flicker-blade-alternate-2.webp", weight: 20 },
        { id: "alternate-3", label: "Alternate 3", path: "./art/flicker-blade-alternate-3.webp", weight: 20 },
        { id: "alternate-4", label: "Alternate 4", path: "./art/flicker-blade-alternate-4.webp", weight: 20 },
      ] }),
  unit("duelist", "Capital Guild Vanguard", "Fire", 2, 2, 1, "Warrior", rushRule,
    { rush: true, art: "./art/capital-guild-vanguard-armored.webp" }),
  unit("flanking-courier", "Flanking Courier", "Fire", 2, 2, 1, "Scout",
    `${rushRule}\nOn Hit Workshop, if another attacker is still blocked after Clash Interrupts and status checks, draw a card.`,
    { rush: true, onHit: { against: "Workshop", kind: "draw", amount: 1, requiresOtherBlock: true } }),
  unit("dungeon-survivor", "Dungeon Survivor", "Fire", 3, 3, 1, "Berserker",
    rushRule,
    { art: "./art/dungeon-survivor.webp", requiresAttunement: true, rush: true }),
  unit("aelune", "Aelune, Battle Witch", "Fire", 4, 3, 2, "Beastkin",
    `${rushRule}\nOn Deploy, return the most recent Tactic in your discard to your hand.`,
    { ...namedCharacter("aelune"), art: "./art/aelune-battle-witch.webp", rush: true, enter: { kind: "recoverLatest", cardType: "Tactic" } }),
  unit("sol-slime", "Sol Slime", "Fire", 4, 2, 3, "Slime",
    "On Deploy, deal 2 damage to a target rival Unit or Workshop.",
    { art: "./art/sol-slime.webp", enter: { kind: "damage", amount: 2, target: "enemy" } }),
  tactic("volley", "Ember Volley", "Fire", 2, "Deal 2 to a rival Unit or Workshop.", "damage", 2, "enemy"),
  interruptTactic("snap", "Cinder Snap", "Fire", 1, "Deal 1 to a rival Unit.", "damage", 1, "enemyUnit"),

  fireTactic("fire-wall", "Fire Wall", 3, "Deal 1 damage to all rival Units. Those Units can’t block this turn.", "fireWall", 1),
  withRecycle({
    id: "flame-javelin", name: "Flame Javelin", element: "Fire", type: "Tactic", subtype: "Conjuration Enchant", cost: 2,
    rule: "Attach to an allied Fire Unit. It has +2 ATK while this card is attached.",
    effect: { kind: "attach", amount: 2, target: "allyElementUnit", element: "Fire" },
  }, 1),
  {
    ...fireTactic("flame-shield", "Flame Shield", 4, "Deploy two 1/1 Fire Burning Shield tokens, as space allows.", "tokens", 2),
    effect: { kind: "tokens", amount: 2, token: "burning-shield" },
  },
  {
    ...fireTactic("foxfire", "Summon Foxfire", 3,
      "Deploy a 1/3 Fire Foxfire Elemental token with Regenerate and “On Deploy, deal 1 damage to a random rival Unit or the rival Workshop.”",
      "tokens", 1, "none", "Conjuration Summon"),
    effect: { kind: "tokens", amount: 1, token: "foxfire-token" },
  },
  {
    ...fireTactic("summon-will-o-wisp", "Summon Will o' Wisp", 2,
      "Deploy a 1/2 Fire Will o' Wisp token with Regenerate and “On Leave, deal 1 damage to a random rival Unit or the rival Workshop.”",
      "tokens", 1, "none", "Conjuration Summon"),
    effect: { kind: "tokens", amount: 1, token: "will-o-wisp-token" },
  },
  {
    ...fireTactic("immolation-circle", "Immolation Circle", 3,
      "Attach to any Unit. Heal all damage on it, then give it +2 HP.\nOn Leave, deal 2 damage to each Unit and the Workshop of the enchanted Unit’s owner.",
      "attach", 0, "anyUnit", "Evocation Enchant"),
    hpBonus: 2, healOnAttach: true, onBearerLeaveDamage: 2,
  },
  { ...fireTactic("fireball", "Fireball", 3, "Deal 1 damage plus your remaining mana to any Unit or Workshop. Set your mana to 0 as this resolves.", "fireball", 1, "any"), requiresAttunement: true },

  unit("tidemote", "Tidemote", "Water", 1, 1, 2, "Elemental", ""),
  unit("keeper", "Veylport Tidekeeper", "Water", 3, 2, 3, "Mage", "On Deploy, heal your Workshop by 2.", { enter: { kind: "healWorkshop", amount: 2 } }),
  unit("courier", "Deepwater Courier", "Water", 4, 3, 3, "Scout", "On Deploy, draw a card.", { enter: { kind: "draw", amount: 1 } }),
  unit("lookout", "Blue Alchemy Slime", "Water", 2, 1, 3, "Slime", "On Deploy, target Unit or Workshop gains Ward 1 this turn.",
    { art: "./art/blue-alchemy-slime.webp", interrupt: true, enter: { kind: "ward", amount: 1, target: "any" } }),
  unit("sasha-navarro", "Sasha Navarro", "Water", 5, 2, 5, "Outlander", restlessRule,
    { ...namedCharacter("sasha"), restless: true, art: "./art/sasha-navarro.webp" }),
  withRecycle({
    id: "breakwater", name: "Breakwater", element: "Water", type: "Item", cost: 3, unique: true,
    rule: "Attach to an allied Water Unit. It has +2 ATK while this Item is attached.\nIf the attached Unit is named Sasha, it gains Auto Ward 1.",
    effect: { kind: "attach", amount: 2, target: "allyElementUnit", element: "Water" },
    bearerAuto: { bearerId: "sasha", kind: "selfWard", amount: 1 },
    art: "./art/breakwater.webp",
  }, 2),
  {
    id: "water-ball", name: "Water Ball", element: "Water", type: "Tactic", subtype: "Evocation", cost: 1,
    rule: "Choose one. Deal 1 Water damage to any Unit or Workshop (2 to a Fire Unit), or apply Soaked to any Unit.",
    modes: [
      { id: "damage", label: "Deal damage", effect: { kind: "damage", amount: 1, target: "any", bonus: { element: "Fire", amount: 1 } } },
      { id: "soak", label: "Apply Soaked", effect: { kind: "soak", amount: 0, target: "anyUnit" } },
    ],
    art: "./art/water-ball.webp",
  },
  tactic("sound-the-depths", "Sound the Depths", "Water", 1,
    "Look at the top three cards of your deck, or as many as remain. Put one into your hand if able. Put the rest on the bottom in any order.",
    "soundDepths", 3),
  tactic("mend", "Tidal Mend", "Water", 2, "Heal an allied Unit or your Workshop by 3.", "heal", 3, "ally"),
  interruptTactic("backwash", "Backwash", "Water", 2, "Return a rival Unit to its owner's hand.", "bounce", 0, "enemyUnit"),

  unit("elu-guild-assistant", "Elu, Guild Assistant", ELEMENTLESS, 3, 1, 1, "Assistant", "On Deploy, search your deck for a Unit card, reveal it, and add it to your hand. Then shuffle your deck.\nOn Leave, put this card back into your deck, then shuffle your deck.", { ...namedCharacter("elu"), unique: true, enter: { kind: "searchUnit" }, onLeave: { kind: "returnSelfToDeck" }, flavor: "Your paperwork is complete, Kōbōchō. At least try not to lose it this time.", art: "./art/elu-guild-assistant-regular.webp", alternateArt: { chance: 0.50, path: "./art/elu-guild-assistant-alternate.webp" }, specialArt: { chance: 0.01, path: "./art/elu-guild-assistant-special.webp" } }),
  unit("velmira-vaelthorne", "Velmira Vaelthorne", "Earth", 3, 1, 4, "Artificer", "On Deploy, you may return a Unit card from your discard to your hand. If you do not, choose one: draw a card or heal your Workshop by 1.", { ...namedCharacter("velmira"), unique: true, enter: { kind: "velmiraSupport", target: "velmiraSupport" }, art: "./art/velmira-vaelthorne-regular.webp", specialArt: { chance: 0.01, path: "./art/velmira-vaelthorne-special.webp" }, flavor: "A damaged prosthesis is repairable. Neglecting its maintenance is inexcusable." }),
  unit("gloamroot-wardkeeper", "Gloamroot Wardkeeper", "Earth", 1, 0, 2, "Guardian", "When this Unit blocks, it gains Ward 1 this turn.", { blockWard: 1 }),
  unit("gloamroot-wind-scout", "Gloamroot Wind Scout", "Wind", 2, 1, 2, "Scout", "On Deploy, grant Ward 1 to target allied Unit or your Workshop.", { enter: { kind: "ward", amount: 1, target: "ally" } }),
  unit("sentry", "Pictomancy Sentry", "Earth", 1, 0, 3, "Construct", ""),
  unit("clayguard", "Falkirk Clayguard", "Earth", 2, 2, 2, "Construct", ""),
  unit("spellblade-barrier-elf", "Spellblade Barrier Elf", "Earth", 3, 2, 3, "Mage Warrior",
    "When this Unit blocks, it gains Ward 1 this turn.",
    { blockWard: 1, art: "./art/spellblade-barrier-elf-regular.webp",
      specialArt: { chance: 0.01, path: "./art/spellblade-barrier-elf-special.webp" } }),
  unit("archer-barrier-elf", "Archer Barrier Elf", "Wind", 3, 2, 2, "Archer",
    "On Deploy, deal 1 damage to a target rival Unit or Workshop.",
    { enter: { kind: "damage", amount: 1, target: "enemy" },
      art: "./art/archer-barrier-elf-regular.webp", soakedArt: "./art/archer-barrier-elf-regular-wet.webp",
      specialArt: { chance: 0.01, path: "./art/archer-barrier-elf-special.webp", soakedPath: "./art/archer-barrier-elf-special-wet.webp" } }),
  unit("terra-slime", "Terra Slime", "Earth", 4, 1, 4, "Slime",
    "Regenerate. Heal all damage at the end of each turn if this Unit is still on the field.",
    { art: "./art/terra-slime.webp", regenerate: true }),
  unit("shiori-pictomancer", "Shiori, Slime Pictomancer", "Earth", 4, 2, 3, "Outlander",
    "On Deploy, attune a missing affinity of your choice.\nWhile you have all eight affinities attuned, allied Slimes have +2 ATK.",
    { ...namedCharacter("shiori"), art: "./art/shiori-pictomancer.webp", enter: { kind: "attune", target: "missingAffinity" }, allAffinitySlimeAttack: 2 }),
  unit("automaton", "Florez Automaton", "Earth", 5, 4, 5, "Construct", ""),
  unit("marble-golem", "Falkirk Marble Golem", "Earth", 7, 6, 7, "Construct",
    "As you deploy this Unit, you may sacrifice two allied Units as an additional cost. If you do, draw two cards.",
    { art: "./art/falkirk-marble-golem.webp", deploySacrifice: { count: 2, draw: 2 } }),
  {
    id: "shiori-brush", name: "Shiori’s Calligraphy Brush", element: "Earth", type: "Item",
    art: "./art/shiori-calligraphy-brush.webp",
    cost: 3, unique: true, interrupt: true,
    rule: "Give your Workshop Ward 3 this turn. If you have all eight affinities attuned, also prevent all damage to your Workshop until the end of your rival’s next turn.\n+Shiori: If you control a Unit named Shiori, attune a missing affinity of your choice.\nThen drop this Item.",
    effect: { kind: "protectWorkshop", amount: 3, target: "missingAffinity" },
  },
  item("counterweight", "Falkirk Counterweight", "Earth", 1, 1),
  tactic("blueprint", "Workshop Blueprint", "Earth", 3, "Deploy two 1/1 Clay Constructs with Persistent, as space allows.", "tokens", 2),
  interruptTactic("brace", "Stone Brace", "Earth", 1, "Give an allied Unit Ward 2 this turn.", "ward", 2, "allyUnit"),
  {
    ...tactic("stone-bullet", "Stone Bullet", "Earth", 1, "Deal 2 damage to a rival Unit.", "damage", 2, "enemyUnit"),
    subtype: "Evocation", art: "./art/stone-bullet.webp",
  },
  {
    id: "earth-wall", name: "Earth Wall", element: "Earth", type: "Tactic", subtype: "Evocation", cost: 2, interrupt: true,
    rule: "Deploy a 0/4 Earthen Rampart token if there is space. It can block but can’t attack.",
    effect: { kind: "tokens", amount: 1, token: "earthen-rampart" },
    art: "./art/earth-wall.webp",
  },
  {
    ...tactic("stone-skin", "Stone Skin", "Earth", 2,
      "Attach to an allied Unit. It has +3 HP while Stone Skin is attached.", "attach", 0, "allyUnit"),
    subtype: "Evocation Enchant", hpBonus: 3, art: "./art/stone-skin.webp",
  },

  unit("windrunner", "Capital Windrunner", "Wind", 1, 2, 1, "Scout", ""),
  unit("glider", "Falkirk Glider", "Wind", 2, 1, 2, "Scout", "On Deploy, draw a card.", { enter: { kind: "draw", amount: 1 } }),
  unit("strider", "Azure Forest Strider", "Wind", 3, 2, 3, "Scout", rushRule, { rush: true }),
  unit("last-light-courier", "Last-Light Courier", "Wind", 3, 2, 2, "Scout",
    `${rushRule}\nOn Deploy, if your deck has five or fewer cards, this Unit gets +2 ATK this turn.`,
    { rush: true, enter: { kind: "boost", amount: 2, maxDeckSize: 5 } }),
  unit("codex-slime", "Codex Slime", "Wind", 5, 2, 3, "Slime",
    "On Deploy, attune a missing affinity of your choice, then draw a card.",
    { art: "./art/codex-slime.webp", enter: { kind: "attune", target: "missingAffinity", draw: 1 } }),
  unit("riki", "Riki, Vacuum Guillotine", "Wind", 5, 4, 4, "Assassin",
    "On Deploy, you may return target Unit to its owner’s hand. If it was a rival Unit, draw a card.",
    { ...namedCharacter("riki"), art: "./art/riki-vacuum-guillotine.webp", enter: { kind: "bounce", target: "optionalUnit", drawOnEnemy: 1 } }),
  {
    ...tactic("wind-blade", "Wind Blade", "Wind", 2,
      "Target an allied Unit, a rival Unit, or the rival Workshop. If you target an allied Unit, attach Wind Blade to it. It gains +1 ATK while attached. Otherwise, deal 1 damage to the target.",
      "windBlade", 1, "unitOrEnemyWorkshop"),
    subtype: "Conjuration Enchant",
  },
  {
    ...interruptTactic("wind-arrow", "Wind Arrow", "Wind", 1,
      "Deal 1 damage to a target rival Unit or Workshop.",
      "damage", 1, "enemy"),
    subtype: "Evocation", art: "./art/wind-arrow.webp", requiresAttunement: true,
  },
  {
    ...interruptTactic("wind-wall", "Wind Wall", "Wind", 2,
      "Give all allied Units Ward 1 this turn.", "windWall", 1),
    subtype: "Evocation", art: "./art/wind-wall.webp",
  },
  {
    ...tactic("gale-volley", "Gale Volley", "Wind", 2,
      "Deal 1 damage to all rival Units.", "galeVolley", 1),
    subtype: "Evocation", art: "./art/gale-volley.webp",
  },
  tactic("tailwind", "Tailwind", "Wind", 2, "Draw two cards.", "draw", 2),
  interruptTactic("slipstream", "Slipstream", "Wind", 1, "Give an allied Unit +2 ATK this turn.", "boost", 2, "allyUnit"),
  withRecycle({
    ...interruptTactic("wind-walk", "Wind Walk", "Wind", 3,
      "Target Wind Unit can’t be blocked until end of turn. Cancel any block currently assigned to that Unit.",
      "unblockable", 0, "windUnit"),
    subtype: "Technique", requiresAttunement: true,
  }, 2),
  {
    ...tactic("mega-tornado", "Mega Tornado", "Wind", 8,
      "Return all Units on both fields to their owners’ hands simultaneously.",
      "returnAllUnits", 0),
    subtype: "Evocation", unique: true,
  },
  {
    ...tactic("shatter", "Shatter", "Wind", 4,
      "Target a Unit. If it is Frozen or Petrified, Delete it. Otherwise, deal 1 damage to it. Draw a card.",
      "shatter", 1, "anyUnit"),
    subtype: "Evocation",
  },
  {
    ...tactic("shatterstorm", "Shatterstorm", "Wind", 9,
      "You may Delete a Wind Blade and a Mega Tornado from your hand and/or discard to deploy this card without paying its original cost.\n+Riki: If you control Riki when you deploy this card, choose any number of Units on either field. Return those Units to their owners’ hands first.\nDelete all remaining Frozen and Petrified Units. Deal 1 damage to all other remaining Units. Draw a card.",
      "shatterstorm", 1),
    subtype: "Evocation", unique: true, deployDelete: ["wind-blade", "mega-tornado"],
  },

  unit("familiar", "Frostline Familiar", "Ice", 1, 1, 2, "Elemental", ""),
  unit("adept", "Glacial Blade Adept", "Ice", 3, 2, 4, "Swordswoman", "", {
    art: "./art/glacial-blade-adept-regular.webp",
    alternateArt: { chance: 0.48, path: "./art/glacial-blade-adept-alternate.webp" },
    specialArt: {
      chance: 0.01,
      path: "./art/glacial-blade-adept-special.webp",
      soakedPath: "./art/glacial-blade-adept-special-soaked.webp",
    },
    alternateSpecialArt: {
      chance: 0.01,
      path: "./art/glacial-blade-adept-alternate-special.webp",
      soakedPath: "./art/glacial-blade-adept-alternate-special-soaked.webp",
    },
  }),
  unit("edelweiss", "Edelweiss, Glacial Blade", "Ice", 5, 4, 4, "Assassin",
    "On Deploy, you may Freeze one Exhausted Unit. If you don’t, draw a card.",
    { ...namedCharacter("edelweiss"), art: "./art/edelweiss-cobalt-regular.webp", specialArt: { chance: 0.01, path: "./art/edelweiss-cobalt-special.webp" }, enter: { kind: "freezeExhaustedOrDraw", target: "exhaustedUnitOrDraw" } }),
  withRecycle({
    id: "glacial-blade", name: "Glacial Blade", element: "Ice", type: "Tactic", subtype: "Conjuration Enchant", cost: 2,
    rule: "Attach to an allied Ice Unit. It has +2 ATK while this card is attached.",
    effect: { kind: "attach", amount: 2, target: "allyElementUnit", element: "Ice" },
    art: "./art/glacial-blade.webp",
  }, 2),
  {
    ...tactic("icicle", "Icicle Disaster", "Ice", 4,
      "Deal 2 damage to all rival Units.\n+Edelweiss: Freeze all rival Units.",
      "icicleDisaster", 2),
    unique: true, subtype: "Evocation Conjuration",
  },
  {
    ...tactic("absolute-zero", "Absolute Zero", "Ice", 8,
      "Freeze all Units until the start of your next turn, including Units that enter the field before then. Units can’t thaw while this effect lasts.",
      "absoluteZero", 0),
    subtype: "Evocation", unique: true,
  },
  unit("number-five", "Number Five, Slime-Sicle", "Ice", 3, 2, 5, "Slime",
    "On Deploy, Freeze this Unit.\nOn Thaw, Freeze one target rival Unit and draw a card.",
    { ...namedCharacter("number-five"), art: "./art/number-five-slime-sicle.webp",
      flavor: "All it wanted was a cuddle.", enter: { kind: "freeze" }, onThaw: true }),
  interruptTactic("stasis", "Frostbound Stasis", "Ice", 2, "Freeze any Unit.", "freeze", 0, "anyUnit"),

  unit("spark", "Astraeum Apprentice", "Lightning", 1, 2, 1, "Mage",
    "On Deploy, deal 1 damage to a random target among all other Units and both Workshops.",
    { art: "./art/astraeum-apprentice.webp", enter: { kind: "randomOtherDamage", amount: 1 } }),
  unit("riona", "Riona, Volthazar Bearer", "Lightning", 4, 3, 2, "Brawler",
    `${rushRule}\nOn Hit Workshop, return the most recent Lightning Interrupt Tactic in your discard to your hand.`,
    {
      ...namedCharacter("riona"), art: "./art/riona-volthazar-bearer.webp", rush: true,
      onHit: { against: "Workshop", kind: "recoverLatest", cardType: "Tactic", element: "Lightning", interruptOnly: true },
    }),
  unit("conductor", "Astraeum Conductor", "Lightning", 4, 4, 3, "Mage",
    "On Leave, deal 1 damage to a random rival Unit or the rival Workshop.",
    { art: "./art/astraeum-conductor.webp", onLeave: { kind: "randomEnemyDamage", amount: 1 } }),
  unit("astra-slime", "Astra Slime", "Lightning", 4, 2, 3, "Slime",
    `${rushRule}\nOn Hit Workshop, draw a card.`,
    { art: "./art/astra-slime.webp", rush: true, onHit: { against: "Workshop", kind: "draw", amount: 1 } }),
  { ...item("knuckle-dusters", "Chrome Knuckle Dusters", "Lightning", 1, 1, { grantsPierce: true }),
    rule: "Attach to an allied Unit. It has +1 ATK and Pierce while this Item is attached." },
  item("coil", "Reactive Coil", "Lightning", 2, 2, { interrupt: true }),
  {
    ...interruptTactic("lightning-punch", "Lightning Punch", "Lightning", 2,
      "Deal 4 damage to an attacking or blocking rival Unit.", "damage", 4, "enemyCombatUnit"),
    subtype: "Technique",
  },
  {
    ...interruptTactic("arc", "Lightning Bolt", "Lightning", 1,
      "Deal 3 damage to any Unit or Workshop.", "damage", 3, "any"),
    subtype: "Evocation", requiresAttunement: true, art: "./art/lightning-bolt.webp",
  },
  tactic("static", "Static Cut", "Lightning", 1, "Deal 2 to a rival Unit.", "damage", 2, "enemyUnit"),

  unit("radiant-barrier-elf", "Radiant Barrier Elf", "Light", 3, 1, 3, "Mage",
    "When this Unit blocks, apply Blind to the attacking Unit.",
    { blockBlind: true, art: "./art/radiant-barrier-elf.webp" }),
  { ...interruptTactic("flash", "Flash", "Light", 1, "Apply Blind to target rival Unit.", "blind", 0, "enemyUnit"), subtype: "Evocation" },
  { ...interruptTactic("radiant-barrier", "Radiant Barrier", "Light", 2,
    "Respond in any Interrupt window, including before blocks, at Clash, or just after combat damage. Blind target rival Unit. If an allied Unit is blocking it, that blocker gains Ward 1 this turn.", "radiantBarrier", 1, "radiantResponse"), subtype: "Evocation" },
  { ...interruptTactic("blinding-radiance", "Blinding Radiance", "Light", 4,
    "Apply Blind to all eligible rival Units.", "blindAll", 0), subtype: "Evocation" },
  { ...tactic("photonic-lance", "Photonic Lance", "Light", 2,
    "Deal 1 damage to target rival Unit. If that Unit is Blinded, deal 3 damage instead.", "damage", 1, "enemyUnit"),
    subtype: "Evocation", effect: { kind: "damage", amount: 1, target: "enemyUnit", blindBonus: 2 } },
  unit("acolyte", "Lantern Acolyte", "Light", 1, 1, 2, "Cleric", "On Deploy, heal your Workshop by 3.", { requiresAttunement: true, enter: { kind: "healWorkshop", amount: 3 } }),
  unit("white-slime", "White Alchemy Slime", "Light", 2, 1, 3, "Slime", "On Deploy, heal your Workshop by 2.",
    { art: "./art/white-alchemy-slime.webp", enter: { kind: "healWorkshop", amount: 2 } }),
  withRecycle(unit("celestine", "Sister Celestine", "Light", 7, 3, 5, "Cleric",
    "On Deploy, give your Workshop Ward 3 this turn if it has 8 HP or less, then heal it by 4.",
    {
      ...namedCharacter("celestine"), interrupt: true, art: "./art/sister-celestine.webp",
      enter: { kind: "healWorkshop", amount: 4, criticalWard: { amount: 3, maxHp: 8 } },
      onRecycle: { kind: "tokens", amount: 1, token: "theocracy-initiate" },
    }), 3, "Then deploy a Theocracy Initiate token if there is space."),
  // Artwork supplied by Deadchat Bear. The Theocracy welcomes Paladins of any race with Light affinity.
  unit("paladin", "Theocracy Paladin", "Light", 4, 3, 4, "Paladin",
    "On Deploy, give target allied Unit or your Workshop Ward 2 this turn.",
    { interrupt: true, enter: { kind: "ward", amount: 2, target: "ally" } }),
  unit("celia-ivory-vanguard", "Celia, Ivory Vanguard", "Light", 5, 2, 4, "Alchemist Paladin",
    "On Deploy, heal your Workshop by 2 and return the most recent Item in your discard to your hand.\nWhen this Unit blocks, it gains Ward 1 this turn.",
    { ...namedCharacter("celia"), art: "./art/celia-ivory-vanguard.webp", unique: true, enter: { kind: "healWorkshop", amount: 2, recoverLatest: { cardType: "Item" } }, blockWard: 1,
      flavor: "For Her Majesty, and for those who stand behind me." }),
  unit("rene-verdant-witch", "René, Verdant Witch", "Earth", 3, 1, 3, "Alchemist Mage",
    "On Deploy, look at the top 3 cards of your deck. Put 1 Potion from among them into your hand, if able. Put the rest on the bottom of your deck in their original order.",
    { ...namedCharacter("rene"), unique: true, art: "./art/rene-verdant-witch.webp", enter: { kind: "findPotion", amount: 3 },
      flavor: "Every stone remembers what lies beneath it." }),
  unit("mira-golden-howitzer", "Mira, Golden Howitzer", "Fire", 4, 3, 2, "Alchemist Gunner",
    "Anti-Air. On Deploy, deal 1 damage to a random rival Unit or the rival Workshop. Deal 2 instead if there is an Item in your discard pile.",
    { ...namedCharacter("mira"), unique: true, antiAir: true, art: "./art/mira-golden-howitzer.webp",
      enter: { kind: "randomEnemyDamage", amount: 1, discardedItemBonus: 1 },
      flavor: "Empty? There's still a spark in there!" }),
  unit("gart", "Gart Bernstein, Master Alchemist", "Dark", 4, 2, 4, "Alchemist",
    "On Deploy, return the most recent Item in your discard to your hand.",
    { ...namedCharacter("gart"), art: "./art/gart-regular.webp",
      specialArt: { chance: 0.01, path: "./art/gart-special.webp" },
      alternateSpecialArt: { chance: 0.01, path: "./art/gart-alternate-special.webp" },
      alternateArt: { chance: 0.23, path: "./art/gart-alternate.webp" },
      enter: { kind: "recoverLatest", cardType: "Item" } }),
  {
    id: "defense-potion", name: "Gart’s Defense Potion", element: "Light", type: "Item", subtype: "Potion", cost: 1, interrupt: true,
    rule: "Give an allied Unit or your Workshop Ward 3 this turn. If you target a Unit, you may remove one card attached to it. Then drop this Item.",
    effect: { kind: "ward", amount: 3, target: "ally", removeAttachment: true },
  },
  tactic("renewal", "Divine Renewal", "Light", 2, "Heal an allied Unit or your Workshop by 4.", "heal", 4, "ally"),
  {
    ...tactic("execute", "Execute", "Light", 5,
      "Defeat target Unit. If you control a Light Star Unit, Remove the target instead, or Delete it instead if it is Dark.\nDraw a card.",
      "execute", 0, "anyUnit"),
    art: "./art/execute.webp",
  },
  interruptTactic("luminous", "Luminous Ward", "Light", 2, "Give an allied Unit or your Workshop Ward 4 this turn.", "ward", 4, "ally"),

  unit("chitose-ishioka", "Chitose Ishioka, the Returned", "Dark", 2, 1, 1, "Outlander",
    "When defeated, return this Unit to your hand.",
    { ...namedCharacter("chitose"), unique: true, identities: ["Human"], fallen: "returnSelfToHand",
      art: "./art/chitose-regular.webp",
      artVariants: [
        { id: "regular", label: "Regular", path: "./art/chitose-regular.webp", weight: 99 },
        { id: "alternate", label: "Alternate", path: "./art/chitose-alternate.webp", weight: 99 },
        { id: "spectral", label: "Spectral Encounter", path: "./art/chitose-spectral.webp", weight: 99 },
        { id: "spectral-prayer", label: "Spectral Prayer", path: "./art/chitose-spectral-prayer.webp", weight: 99 },
        { id: "special", label: "Special", path: "./art/chitose-special.webp", weight: 1 },
        { id: "alternate-special", label: "Alternate Special", path: "./art/chitose-alternate-special.webp", weight: 1 },
        { id: "spectral-special", label: "Spectral Special", path: "./art/chitose-spectral-special.webp", weight: 1 },
        { id: "prayer-special", label: "Prayer Special", path: "./art/chitose-prayer-special.webp", weight: 1 },
      ],
      flavor: "I remember dying. So why am I still here?" }),
  unit("informant", "Inkspire Informant", "Dark", 1, 1, 1, "Assassin", "When defeated, draw a card.", { fallen: "draw" }),
  unit("black-slime", "Black Alchemy Slime", "Dark", 2, 1, 3, "Slime", "When defeated, draw a card.",
    { art: "./art/black-alchemy-slime.webp", fallen: "draw" }),
  unit("revenant", "Bellgrave Revenant", "Dark", 2, 2, 1, "Undead",
    `${restlessRule}\nWhen defeated, deploy a 1/1 Shade if there is space.`,
    { art: "./art/bellgrave-revenant.webp", restless: true, fallen: "shade" }),
  unit("evelyne", "Evelyne Bellgrave", "Dark", 4, 3, 3, "Necromancer", "On Deploy, return the most recent Unit in your discard to your hand.",
    { ...namedCharacter("evelyne"), art: "./art/evelyne-bellgrave.webp", enter: { kind: "recoverLatest", cardType: "Unit" } }),
  interruptTactic("offering", "Obsidian Offering", "Dark", 1, "Sacrifice an allied Unit. Draw two cards.", "sacrifice", 2, "allyUnit"),
  tactic("recall", "Grave Recall", "Dark", 1, "Return a Unit from your discard to your hand.", "recover", 0, "discardUnit"),
  {
    ...tactic("evocation-gravity", "Gravity Bind", "Dark", 2,
      "Attach to any Unit. The enchanted Unit can’t attack or block.", "attach", 0, "anyUnit"),
    subtype: "Evocation Enchant", preventsCombat: true,
  },
  interruptTactic("void", "Void Screen", "Dark", 2,
    "Choose one. Cancel a pending rival Tactic or Interrupt, or Remove a random rival Unit.", "cancelOrRemove", 0, "cancelOrRemove"),
  { id: "golden-recovery-potion", name: "Golden Recovery Potion", element: ELEMENTLESS, type: "Item", subtype: "Potion", cost: 3,
    rule: "Heal target allied Unit by 3 and give it Ward 2 this turn. Remove 1 random status from that Unit, excluding protected statuses. Then drop this Item.",
    effect: { kind: "heal", amount: 3, target: "allyUnit", cleanse: true, afterHeal: {"kind":"ward","amount":2} },
    art: "./art/golden-recovery-potion-regular.webp", fallbackArt: "./art/golden-recovery-potion-placeholder.svg",
    specialArt: { chance: 0.01, path: "./art/golden-recovery-potion-special.webp" }, flavor: "Recovery is only half the preparation. Surviving the next blow is the other half." },
  { id: "verdant-recovery-potion", name: "Verdant Recovery Potion", element: ELEMENTLESS, type: "Item", subtype: "Potion", cost: 3,
    rule: "Heal target allied Unit by 2. Draw a card. Remove 1 random status from that Unit, excluding protected statuses. Then drop this Item.",
    effect: { kind: "heal", amount: 2, target: "allyUnit", cleanse: true, afterHeal: {"kind":"draw","amount":1} },
    art: "./art/verdant-recovery-potion-regular.webp", fallbackArt: "./art/verdant-recovery-potion-placeholder.svg",
    specialArt: { chance: 0.01, path: "./art/verdant-recovery-potion-special.webp" }, flavor: "It restores your concentration. Unfortunately, it doesn't replace sleep." },
  { id: "crimson-recovery-potion", name: "Crimson Recovery Potion", element: ELEMENTLESS, type: "Item", subtype: "Potion", cost: 2,
    rule: "Heal target allied Unit by 2. That Unit gains +1 ATK until the end of this turn. Remove 1 random status from that Unit, excluding protected statuses. Then drop this Item.",
    effect: { kind: "heal", amount: 2, target: "allyUnit", cleanse: true, afterHeal: {"kind":"boost","amount":1} },
    art: "./art/crimson-recovery-potion-regular.webp", fallbackArt: "./art/crimson-recovery-potion-placeholder.svg",
    specialArt: { chance: 0.01, path: "./art/crimson-recovery-potion-special.webp" }, flavor: "See? I'm perfectly fine! Let's go another round!" },
  unit("falkirk-gale-dancer", "Falkirk Gale Dancer", "Wind", 2, 3, 1, "Scout", "",
    { identities: ["Human"], art: "./art/falkirk-gale-dancer.webp", flavor: "On the cliffs of Falkirk, the first dance lesson is how to fall up." }),
  unit("astraeum-spark-adept", "Astraeum Spark Adept", "Lightning", 2, 3, 1, "Mage", "",
    { identities: ["Human"], art: "./art/astraeum-spark-adept.webp", flavor: "Every apprentice remembers the first spark that jumped back." }),
  unit("capital-guild-firebrand", "Capital Guild Firebrand", "Fire", 2, 3, 1, "Brawler", "",
    { identities: ["Human"], art: "./art/capital-guild-firebrand.webp", flavor: "The Guild pays for her gloves. The smith insists on payment in advance." }),
  unit("astraeum-stormcaller", "Astraeum Stormcaller", "Lightning", 3, 4, 1, "Mage", "",
    { identities: ["Human"], art: "./art/astraeum-stormcaller.webp", flavor: "When the observatory bells ring on a cloudless day, the senior class is in session." }),
  unit("frostbitten-rabbit", "Frostbitten Rabbit", "Ice", 1, 3, 1, "Beast",
    "🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true }),
  unit("glacial-wolf", "Glacial Wolf", "Ice", 2, 4, 3, "Beast",
    "🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true }),
  unit("icicle-lancer", "Icicle Lancer", "Ice", 2, 5, 1, "Lancer",
    "Pierce. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { pierce: true, fragile: true }),
  unit("crystal-sabertooth", "Crystal Sabertooth", "Ice", 3, 5, 4, "Beast",
    "🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true }),
  unit("frozen-executioner", "Frozen Executioner", "Ice", 4, 6, 4, "Executioner",
    "On Deploy, Freeze target rival Unit. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, enter: { kind: "freeze", target: "enemyUnit" } }),
  unit("permafrost-dragon", "Permafrost Dragon", "Ice", 5, 7, 5, "Dragon",
    "Aerial. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, aerial: true }),
  unit("glacier-colossus", "Glacier Colossus", "Ice", 6, 9, 8, "Colossus",
    "🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true }),
  unit("breeze-sprite", "Breeze Sprite", "Wind", 1, 2, 1, "Sprite",
    "Aerial. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, aerial: true }),
  unit("phantom-falcon", "Phantom Falcon", "Wind", 2, 3, 2, "Bird",
    "Aerial. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, aerial: true }),
  unit("mirage-harpy", "Mirage Harpy", "Wind", 3, 4, 2, "Harpy",
    "Aerial. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, aerial: true }),
  unit("thunderclap-behemoth", "Thunderclap Behemoth", "Lightning", 5, 7, 4, "Beast",
    "Rush. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, rush: true }),
  unit("stormfront-wyvern", "Stormfront Wyvern", "Lightning", 7, 8, 5, "Wyvern",
    "Aerial. Rush. 🍷 Fragile. When this Unit becomes the target of a card or effect, sacrifice it.",
    { fragile: true, aerial: true, rush: true }),
  unit("rosewood-elf", "Rosewood Elf", "Earth", 1, 1, 1, "Druid",
    exhaustManaRule,
    { unique: true, exhaustMana: 1, art: "./art/rosewood-elf-regular.webp",
      specialArt: { chance: 0.01, path: "./art/rosewood-elf-special.webp" } }),
  {
    id: "midnight-elixir", name: "Midnight Elixir", element: "Dark", cost: 1,
    type: "Item", subtype: "Potion", interrupt: true, requiresAttunement: true,
    art: "./art/midnight-elixir.webp",
    rule: "Choose one.\n• Deal 1 damage to target Unit. Heal your Workshop by 1 HP.\n• Target Unit gains Quickstrike until end of turn.\n• Exhaust target Unit.\nThen Drop this Item.",
    modes: [
      { id: "drain", label: "1 damage + heal 1 HP", effect: { kind: "damage", amount: 1, target: "anyUnit", independentHeal: 1 } },
      { id: "quickstrike", label: "Grant Quickstrike", effect: { kind: "quickstrike", target: "anyUnit" } },
      { id: "exhaust", label: "Exhaust", effect: { kind: "exhaust", target: "anyUnit" } },
    ],
  },
  unit("eclipse-knight", "Eclipse Knight", "Dark", 2, 2, 2, "Knight",
    "Light Immunity. Quickstrike.\nCan’t be Blinded.",
    { identities: ["Human"], requiresAttunement: true, immuneElement: "Light", quickstrike: true,
      blindImmune: true, art: "./art/eclipse-knight-regular.webp",
      artVariants: [
        { id: "regular", label: "Regular", path: "./art/eclipse-knight-regular.webp", weight: 70 },
        { id: "alternate", label: "Alternate", path: "./art/eclipse-knight-alternate.webp", weight: 30 },
      ] }),
  unit("death-knight", "Death Knight", "Dark", 2, 5, 3, "Knight",
    "",
    { interrupt: true, identities: ["Undead"], requiresAttunement: true, requiresDefeat: true,
      art: "./art/death-knight.webp" }),
  unit("bellgrave-raven", "Bellgrave Raven", "Dark", 3, 2, 2, "Bird",
    "Aerial.\nOn Hit Workshop, your rival drops a card at random.",
    { requiresAttunement: true, aerial: true, art: "./art/bellgrave-raven.webp",
      onHit: { against: "Workshop", kind: "randomDiscard" } }),
  unit("sanctuary-fowl", "Sanctuary Fowl", "Wind", 1, 0, 1, "Bird",
    "Aerial. " + exhaustManaRule,
    { unique: true, aerial: true, exhaustMana: 1, art: "./art/sanctuary-fowl.webp" }),
];

// Registered for combat, inspection and the Gallery, outside the Duel / Deck Lab pool.
const commissionCards = [
  unit("clockwork-swift", "Clockwork Swift", ELEMENTLESS, 3, 2, 1, "Construct",
    "Aerial. " + rushRule, { aerial: true, rush: true }),
  unit("prism-slime", "Prism Slime", ELEMENTLESS, 3, 1, 3, "Slime",
    "On Deploy, attune a missing affinity of your choice.",
    { enter: { kind: "attune", target: "missingAffinity" } }),
  unit("brass-sentinel", "Brass Sentinel", ELEMENTLESS, 3, 1, 4, "Construct",
    "Anti-Air. When this Unit blocks, it gains Ward 1 this turn.",
    { antiAir: true, blockWard: 1 }),
  { id: "bottled-starlight", name: "Bottled Starlight", element: ELEMENTLESS,
    type: "Item", subtype: "Potion", cost: 2, interrupt: true,
    rule: "Give an allied Unit or your Workshop Ward 2 this turn, then drop this Item.",
    effect: { kind: "ward", amount: 2, target: "ally" } },
  tactic("open-contract", "Open Contract", ELEMENTLESS, 3, "Draw two cards.", "draw", 2),
  withRecycle({
    ...item("guild-pennant", "Guild Pennant", ELEMENTLESS, 2, 1), hpBonus: 1,
    rule: "Attach to an allied Unit. It has +1 ATK and +1 HP while this Item is attached.",
  }, 1),
  unit("elysra", "Elysra, Dungeon Guide", "Wind", 3, 2, 2, "Scout",
    "Anti-Air. Auto Ward 1. During either Deployment or an Interrupt, you may Delete this card from your hand. On Delete from hand, gain 1 Usable Mana for that phase or step.",
    { ...namedCharacter("elysra"), unique: true, interrupt: true, antiAir: true,
      auto: { kind: "selfWard", amount: 1 }, deleteFromHand: true, onDeleteHand: { kind: "usableMana", amount: 1 },
      art: "./art/elysra-dungeon-guide.webp" }),
  { ...interruptTactic("garts-dank-ritual", "Gart’s Dank Ritual", "Dark", 1,
      "Gain 3 Usable Mana for this phase or step. During an Interrupt, resolve immediately and keep your regular Interrupt.",
      "usableMana", 3), ...namedCharacter("gart"), unique: true },
  { ...interruptTactic("tidal-insight", "Tidal Insight", "Water", 1,
      "Choose yourself or your rival. The chosen player draws 3 cards.",
      "drawForPlayer", 3, "player"), unique: true, requiresAttunement: true, art: "./art/tidal-insight.webp" },
  { ...tactic("fortunes-gambit", "Fortune’s Gambit", ELEMENTLESS, 4,
      "Place the top 2 cards of your deck face down on your field, then draw 2 cards.\nYou may look at those cards at any time and deploy them without paying Mana this turn. They occupy no Unit slots and cannot be targeted or affected while face down.\nAt the end of this turn, Remove any that remain face down.",
      "gambit", 2), unique: true, art: "./art/fortunes-gambit.svg" },
  { id: "magic-missile", name: "Magic Missile", element: ELEMENTLESS, cost: 1, type: "Tactic",
    unique: true, unpreventable: true, art: "./art/guild-gear.svg#magic-missile",
    rule: "Deal 1 unpreventable damage to any Unit or either Workshop. You may draw a card.",
    modes: [
      { id: "draw", label: "Draw a card", effect: { kind: "damage", amount: 1, target: "any", draw: 1 } },
      { id: "no-draw", label: "Do not draw", effect: { kind: "damage", amount: 1, target: "any" } },
    ] },
].map(definition => ({
  ...definition, commissionOnly: true, art: definition.art ?? `./art/commission.svg?v=1.2.3#${definition.id}`,
}));

const tokens = [
  unit("marionette-prototype", "Marionette Prototype", ELEMENTLESS, 0, 1, 1, "Construct",
    "On Leave, Delete this Unit.", { token: true, art: "./art/marionette-prototype.webp" }),
  unit("foxfire-token", "Foxfire", "Fire", 0, 1, 3, "Elemental",
    "On Deploy, deal 1 damage to a random rival Unit or the rival Workshop.\nRegenerate. Heal all damage at the end of each turn if this Unit is still on the field.",
    { token: true, regenerate: true, enter: { kind: "randomEnemyDamage", amount: 1 } }),
  unit("will-o-wisp-token", "Will o' Wisp", "Fire", 0, 1, 2, "Elemental",
    "Regenerate. Heal all damage at the end of each turn if this Unit is still on the field.\nOn Leave, deal 1 damage to a random rival Unit or the rival Workshop.",
    { token: true, regenerate: true, onLeave: { kind: "randomEnemyDamage", amount: 1 } }),
  unit("burning-shield", "Burning Shield", "Fire", 0, 1, 1, "Elemental",
    "When defeated, deal 1 damage to a random rival Unit or Workshop.",
    { token: true, fallen: { kind: "randomEnemyDamage", amount: 1 } }),
  unit("clay", "Clay Construct", "Earth", 0, 1, 1, "Construct", "Persistent.", { token: true, persistent: true }),
  unit("earthen-rampart", "Earthen Rampart", "Earth", 0, 0, 4, "Construct",
    "This Unit can’t attack.", { token: true, cannotAttack: true }),
  unit("theocracy-initiate", "Theocracy Initiate", "Light", 0, 2, 1, "Cleric",
    "On Deploy: Heal 1 HP to your Workshop.",
    { token: true, enter: { kind: "healWorkshop", amount: 1 } }),
  unit("shade", "Shade", "Dark", 0, 1, 1, "Undead", restlessRule,
    { art: "./art/shade.webp", restless: true, token: true }),
];

const expand = (counts) => counts.flatMap(([id, count]) => Array(count).fill(id));
const presets = [
  {id:"barrier-elves",name:"Barrier Elf Delegation",role:"Earth / Wind / Light control",plan:"Open with Gloamroot Wardkeeper or Wind Scout; recruit a key Unit with Elu. Attune Earth, Wind and Light. Spellblade holds the line, Archer disrupts rival Units and Workshop, and Radiant Blinds attackers. Follow Blind with Photonic Lance; use Wind Walk to open a finishing lane.",cards:expand([["spellblade-barrier-elf",2],["archer-barrier-elf",2],["radiant-barrier-elf",2],["elu-guild-assistant",1],["gloamroot-wardkeeper",1],["gloamroot-wind-scout",2],["stone-bullet",1],["earth-wall",1],["stone-skin",1],["wind-arrow",1],["wind-wall",1],["gale-volley",1],["wind-walk",1],["flash",1],["radiant-barrier",1],["blinding-radiance",1],["photonic-lance",1]])},
  {
    id: "all-element", name: "All Element", role: "Eight-affinity Slimes",
    plan: "Hold the field with cheap Slimes and Number Five. Deploy Shiori and Codex Slime to speed up attunement, then attack with boosted Slimes once all eight affinities are attuned.",
    cards: expand([
      ["sol-slime", 1], ["astra-slime", 1], ["terra-slime", 1], ["codex-slime", 2],
      ["lookout", 1], ["white-slime", 2], ["black-slime", 2], ["number-five", 1],
      ["shiori-pictomancer", 2], ["windrunner", 1], ["spark", 1], ["sentry", 2],
      ["void", 1], ["stasis", 1], ["defense-potion", 1], ["shiori-brush", 1],
    ]),
  },
  {
    id: "aelune-strategems", name: "Aelune’s Strategems", role: "Fire tactics",
    plan: "Open with Rush Units and use Summon Foxfire to hold the field. Clear a lane with Fire Wall, then finish with Fireball.",
    cards: expand([
      ["aelune", 2], ["runner", 2], ["duelist", 2], ["snap", 1], ["foxfire", 2],
      ["dungeon-survivor", 1], ["summon-will-o-wisp", 1], ["flanking-courier", 2],
      ["fire-wall", 2], ["flame-javelin", 1], ["flame-shield", 2], ["fireball", 2], ["volley", 1],
    ]),
  },
  {
    id: "rush", name: "Emberwind Rush", role: "Aggro",
    plan: "Deploy cheap Rush Units and turn open lanes into damage. Use Aelune to recover a spent Tactic.",
    cards: expand([["runner",2],["duelist",2],["aelune",2],["volley",2],["snap",2],["windrunner",2],["flanking-courier",1],["dungeon-survivor",1],["last-light-courier",1],["glider",2],["strider",1],["tailwind",1],["slipstream",2]]),
  },
  {
    id: "riona", name: "Riona’s Volthazar", role: "Lightning tempo",
    plan: "Open with Astraeum Apprentice and the Capital Guild Vanguard. Hold Lightning Punch for a blocker so Riona can hit the Workshop and recover a Lightning Interrupt Tactic.",
    cards: expand([
      ["spark", 2], ["riona", 2], ["aelune", 2], ["duelist", 2],
      ["flanking-courier", 2], ["conductor", 1],
      ["knuckle-dusters", 2], ["lightning-punch", 2], ["arc", 2], ["static", 2], ["volley", 2],
    ]),
  },
  {
    id: "control", name: "Glacial Sanctuary", role: "Control",
    plan: "Stabilize with Blue Alchemy Slime and use Number Five’s On Thaw to freeze a threat. Deploy Edelweiss before Icicle Disaster to Freeze the rival field.",
    cards: expand([["familiar",2],["adept",2],["edelweiss",2],["icicle",1],["stasis",2],["number-five",1],["tidemote",2],["keeper",1],["lookout",2],["backwash",2],["celestine",2],["sound-the-depths",1],["luminous",1]]),
  },
  {
    id: "reclaim", name: "Bellgrave Reclamation", role: "Sacrifice",
    plan: "Hold lanes with Clayguards while the Revenants trade. Recover fallen Units with Evelyne and Grave Recall.",
    cards: expand([["informant",2],["revenant",2],["black-slime",2],["evelyne",2],["offering",2],["recall",2],["void",2],["sentry",2],["clayguard",2],["brace",1],["backwash",1],["keeper",1]]),
  },
  {
    id: "toolbox", name: "Outlander Toolbox", role: "Eight-affinity brew",
    plan: "Lead with Lightning, then access all eight affinities for answers such as Backwash, Stasis, and Void Screen.",
    cards: expand([["spark",2],["riona",2],["astra-slime",1],["arc",2],["static",1],["runner",2],["duelist",1],["lookout",1],["backwash",1],["clayguard",1],["lightning-punch",1],["glider",2],["adept",1],["stasis",1],["celestine",1],["void",1]]),
  },
  {
    id: "gart", name: "Gart’s Atelier", role: "Alchemy midrange",
    plan: "Open with an Informant or Acolyte, then add Clayguards and Slimes. Use Void Screen to clear a lane, then deploy the Marble Golem and trade spare Units for cards.",
    cards: expand([
      ["gart", 2], ["black-slime", 2], ["informant", 1], ["void", 2], ["evocation-gravity", 2],
      ["white-slime", 2], ["acolyte", 2], ["defense-potion", 2],
      ["sentry", 2], ["clayguard", 2], ["automaton", 1], ["marble-golem", 1],
    ]),
  },
  {
    id: "riki-edelweiss", name: "Riki & Edelweiss", role: "Wind / Ice Assassins",
    plan: "Attune Wind and Ice, then use Elu to find Riki or Edelweiss. With Edelweiss on the field, Icicle Disaster freezes survivors. Use Riki to return allies to safety before Shatterstorm deletes Frozen Units.",
    cards: expand([
      ["riki", 2], ["edelweiss", 2], ["elu-guild-assistant", 1],
      ["windrunner", 2], ["familiar", 2], ["glider", 2], ["adept", 2],
      ["wind-blade", 2], ["stasis", 2], ["icicle", 1], ["shatter", 1],
      ["mega-tornado", 1], ["shatterstorm", 1],
    ]),
  },
  {
    id: "alchemist-trio", name: "Alchemist Trio", role: "Potion Control",
    plan: "Use René to find a Recovery Potion and spend Items to power up Mira. Deploy Celia to recover the last Item you used while your status cards hold off attackers.",
    cards: [
      "celia-ivory-vanguard", "rene-verdant-witch", "mira-golden-howitzer",
      "golden-recovery-potion", "verdant-recovery-potion", "crimson-recovery-potion",
      "flash-bomb", "flash", "radiant-barrier", "blinding-radiance", "radiant-barrier-elf",
      "petrification", "clayguard", "spellblade-barrier-elf", "automaton", "marble-golem",
      "incendiary-flask", "runner", "duelist", "flanking-courier", "dungeon-survivor",
    ],
  },
];


install(cards,presets);
cards.push(
  unit("wg", "Workshop Guard", ELEMENTLESS, 2, 3, 1, "", "", {
    art: "./art/workshop-training.svg#wg", flavor: "I was hired to guard the workshop. Nobody mentioned the explosions." }),
  unit("pr", "Practice Raider", ELEMENTLESS, 2, 2, 2, "Construct", "", {
    art: "./art/workshop-training.svg#pr", flavor: "Its instructions are remarkably simple. Unfortunately, they do not include stopping." }),
  unit("ps", "Practice Shield", ELEMENTLESS, 3, 2, 3, "Construct", "", {
    art: "./art/workshop-training.svg#ps", flavor: "Miko insisted that the second prototype be capable of surviving the first." })
);
// Encounter-only cards stay outside starter, builder and unrestricted reward pools.
export const encounterCards = [
  unit("chihiro", "Chihiro Sakuraba, Damage Assessor", "Light", 4, 1, 3, "Assessor",
    "Untargetable. Unanswerable.\nOn Deploy, Cancel a pending Tactic, Item or Interrupt that targets a Unit or Workshop, if able.\nIf deployed during Post-Attack Deployment, draw a card.", {
      ...namedCharacter("chihiro"), identities: ["Human"], unique: true, interrupt: true,
      requiresAttunement: true, commissionOnly: true, untargetable: true, unanswerable: true,
      enter: {kind: "assess", target: "targetedPlay"},
      art: "./art/chihiro.webp", specialArt: {chance: 0.01, path: "./art/chihiro-special.webp"},
      flavor: "I was sent here to assess the damage. Please refrain from adding to it.",
    }),
];
const registry=new Map([...cards,...commissionCards,...encounterCards,...rewards,...tokens].map(c=>[c.id,c]));
registry.set("vending",{id:"vending",name:"Vending Machine",type:"Unit",subtype:"Construct",identities:["Construct"],element:ELEMENTLESS,cost:0,hp:3,attack:0,cannotAttack:true,rule:"🪵 Transformed. Cannot attack or block."})
// Pool illustrations are keyed by stable IDs. Keep explicit artwork and variants intact.
for (const definition of registry.values()) {
  definition.art ??= `./art/pool/${definition.id}.webp`;
}
// Keep searchable card text and every printed requirement in sync with deployment flags.
for (const definition of registry.values()) {
  if (!definition.requiresAttunement && !definition.requiresDefeat) continue;
  const elements = definition.elements ?? [definition.element];
  definition.requirements = [
    ...(definition.requiresAttunement ? [`Requires ${elements.join(" and ")} Attunement`] : []),
    ...(definition.requiresDefeat ? ["Requires a Unit to have been Defeated this turn."] : []),
  ];
  definition.rule = [...definition.requirements, definition.rule].filter(Boolean).join("\n");
}
const card = (id) => registry.get(id);
const copyLimit = (id) => (card(id)?.unique || card(id)?.guildReward) ? 1 : MAX_COPIES;
export { tokens, ELEMENTS, ELEMENTLESS, CARD_TYPES, DECK_SIZE, MAX_COPIES, START_HP, MAX_MANA, MANA_BOOST, MAX_MANA_BOOSTS, FIELD_LIMIT, cards, commissionCards, card, copyLimit, presets };
