import { card, cards, copyLimit, CARD_TYPES, DECK_SIZE, ELEMENTLESS, ELEMENTS, MANA_BOOST, MAX_COPIES, MAX_MANA, MAX_MANA_BOOSTS, presets } from "./cards.mjs?v=luna-slime";
import {
  fireballDamage, isFrozen, actor, attune, combatPreview, deckCounts, eligibleAttackers, eligibleBlockers, hasCollectibleCards, INTERRUPT_TITLES,
  lockAttacks, lockBlocks, lockDeployment,
  manaBoostAmount, manaCost, mulligan, newGame, passEmptyInterrupts, passInterrupt, play, playable, power, targetLabel, thawTargets, resolveThaw, unitKey, validDeck,
  workshopKey,
} from "./game.mjs?v=luna-slime";
import { rivalStep } from "./rival.mjs?v=luna-slime";
import { cardCatalog, catalogEntry, catalogNumber } from "./card-catalog.mjs?v=luna-slime";
import { mechanics } from "./glossary.mjs?v=luna-slime";
import { playSound, setSoundEnabled, soundEnabled, unlockSound } from "./sound.mjs";

const app = document.querySelector("#app");
const rules = document.querySelector("#rules");
const glossary = document.querySelector("#glossary");
const glossaryQuery = document.querySelector("#glossary-query");
const glossaryStatus = document.querySelector("#glossary-status");
const glossaryList = document.querySelector("#glossary-list");
const cardDetails = document.querySelector("#card-details");
const cardDetailsTitle = document.querySelector("#card-details-title");
const cardDetailsContent = document.querySelector("#card-details-content");
const soundButton = document.querySelector('[data-action="sound"]');
const saveKey = "metarikor-decks-v2";
const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const elementClass = (element) => element.toLowerCase();
const other = (side) => 1 - side;
const options = { yours: "rush", rival: "control", mode: "solo", first: "0", seconds: "0" };
const emptyInput = () => ({ card: null, target: null, sacrifices: [], mulligan: [], attackers: [], blocks: [], lane: null });

function readDecks() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((deck) => typeof deck?.id === "string" && typeof deck.name === "string" && Array.isArray(deck.cards))
      .map((deck) => ({ ...deck, cards: deck.cards.filter((id) => id !== "riona-brawler") }))
      .filter((deck) => hasCollectibleCards(deck.cards));
  } catch {
    return [];
  }
}

let custom = readDecks();
let draft = { id: null, name: "Workshop brew", cards: [], source: "rush", query: "", element: "", type: "", interruptOnly: false };
let notice = "";
let view = "duel";
const gallery = { layout: "grid", query: "", element: "" };
const catalogDate = new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
let game;
let mode = "solo";
let input = emptyInput();
let cover = null;
let lastViewer = 0;
let deadline = null;
let aiTimer;
let seconds = 0;

const decks = () => [...presets, ...custom];
const getDeck = (id) => decks().find((deck) => deck.id === id);
const isHuman = () => game && actor(game) !== null && (mode === "local" || actor(game) === 0);
const viewer = () => mode === "solo" ? 0 : actor(game) ?? lastViewer;
const names = () => game.players.map((player) => player.name);
const phaseTitle = {
  mulligan: "Opening hand", attune: "Attune", deploy: "Deployment",
  attack: "Declare attacks", block: "Assign blocks", "post-deploy": "Post-Attack Deployment",
  thaw: "On Thaw", over: "Duel result",
};

function button(action, label, { value, disabled = false, primary = false, pressed, key, accessible } = {}) {
  return `<button type="button" data-action="${action}" ${value === undefined ? "" : `data-value="${escape(value)}"`}
    ${key ? `data-key="${escape(key)}"` : ""} ${primary ? 'class="primary"' : ""} ${disabled ? "disabled" : ""}
    ${accessible ? `aria-label="${escape(accessible)}"` : ""}
    ${pressed === undefined ? "" : `aria-pressed="${pressed}"`}>${label}</button>`;
}

function option(value, label, selected) {
  return `<option value="${escape(value)}" ${value === selected ? "selected" : ""}>${escape(label)}</option>`;
}

function deckOptions(selected, lists = decks()) {
  return lists.map((deck) => option(deck.id, validDeck(deck.cards) ? deck.name : `${deck.name} · needs edits`, selected)).join("");
}

const cardElements = [...ELEMENTS, ELEMENTLESS];
const elementIcons = {
  Fire: "🔥", Water: "💧", Earth: "🪨", Wind: "🍃",
  Ice: "❄", Lightning: "⚡", Light: "☀", Dark: "☾",
};

function mark(element, { iconOnly = false } = {}) {
  const name = escape(element);
  const icon = elementIcons[element] ?? "◇";
  return iconOnly
    ? `<span class="mark mark-icon-only ${elementClass(element)}"><span class="element-icon" role="img" aria-label="${name}" title="${name}">${icon}</span></span>`
    : `<span class="mark ${elementClass(element)}"><span class="element-icon" aria-hidden="true">${icon}</span><span>${name}</span></span>`;
}

function detailsButton(definition) {
  return `<button type="button" class="card-info-button" data-action="card-details"
    data-value="${escape(definition.id)}" aria-label="Details for ${escape(definition.name)}"><span class="info-icon" aria-hidden="true">ⓘ</span> <span class="info-label">Details</span></button>`;
}

function fieldAbilityList(definition) {
  return [
    definition.rush && ["rush", "Rush", "➟"],
    definition.enter && ["deploy", "On Deploy", "↓"],
    definition.regenerate && ["deploy", "Regenerate", "✚"],
    definition.onHit && ["hit", "On Hit", "◎"],
    definition.onThaw && ["deploy", "On Thaw", "❄"],
    definition.fallen && ["defeated", "When Defeated", "☠"],
    definition.interrupt && ["interrupt", "Interrupt", "↯"],
  ].filter(Boolean);
}

function fieldAbilityIcons(definition, showLabels = false) {
  return fieldAbilityList(definition).map(([kind, label, symbol]) => {
    const icon = `<span class="field-ability field-ability-${kind}" role="img" aria-label="${label}" title="${label}">${symbol}</span>`;
    return showLabels ? `<span class="field-legend-item">${icon}<span>${label}</span></span>` : icon;
  }).join("");
}

function cardArt(definition) {
  if (definition.art) {
    return `<span class="card-art" aria-hidden="true" style="--art-scale: ${definition.artScale ?? 1}">
      <img src="${escape(definition.art)}" alt="" draggable="false"></span>`;
  }
  const index = ELEMENTS.indexOf(definition.element);
  const column = (index % 4) * (100 / 3);
  const row = index < 4 ? 0 : 100;
  const sheet = definition.type === "Unit" ? "unit" : definition.interrupt ? "interrupt" : "tactic";
  return `<span class="card-art ${sheet}-art" aria-hidden="true"
    style="--art-x: ${column}%; --art-y: ${row}%"></span>`;
}

const typeLabel = (definition) => `${definition.unique ? "Unique " : ""}${definition.interrupt ? "Interrupt " : ""}${definition.type}`;

const ruleKeywordClass = {
  rush: "keyword-rush",
  "on deploy": "keyword-deploy",
  regenerate: "keyword-deploy",
  "+edelweiss": "keyword-hit",
  "+shiori": "keyword-hit",
  "on hit": "keyword-hit",
  "on leave": "keyword-hit",
  "on thaw": "keyword-hit",
  "on hit workshop": "keyword-hit",
};
const formatCardRule = (rule) => rule.split("\n").map((effect) => {
  const text = escape(effect).replace(/\+(?:Edelweiss|Shiori)|\b(Rush|Regenerate|On deploy|On leave|On thaw|On hit(?: Workshop)?)\b/gi,
    (keyword) => `<strong class="${ruleKeywordClass[keyword.toLowerCase()]}">${keyword}</strong>`);
  return `<span class="rule-effect">${text}</span>`;
}).join(" ");

function cardExplanation(definition) {
  const notes = [];
  if (definition.token) {
    notes.push("This Unit is created by an effect and disappears when it leaves the field.");
  } else if (definition.type === "Unit") {
    notes.push("A Unit stays on your field. Its ATK is combat damage and its HP is how much damage it can take.");
  } else if (definition.type === "Tactic") {
    notes.push("Play this Tactic during either Deployment phase. Your opponent can respond before it resolves.");
  } else if (definition.effect?.kind === "attach") {
    notes.push("Choose an allied Unit for this Item. Its bonus lasts while it is attached, and the Item goes to discard when that Unit leaves the field.");
  } else {
    notes.push("This Item applies its effect, then goes to discard.");
  }
  if (definition.interrupt) {
    notes.push("You may also use this card in an Interrupt window by paying its mana cost and choosing a legal target.");
  }
  if (definition.effect?.kind === "protectWorkshop") {
    notes.push("The Brush checks your affinities before +Shiori. Full protection covers the rest of the current turn through your rival’s next turn, even if you play it during their turn.");
  } else if (definition.deploySacrifice) {
    notes.push("Pay the usual mana cost. You can also select two allied Units on the field to sacrifice and draw two cards. Frozen Units cannot be sacrificed.");
  } else if (definition.enter?.kind === "attune") {
    notes.push("Choose an affinity you haven’t attuned yet. This is in addition to your turn’s Attune choice and doesn’t spend a Mana Boost.");
    if (definition.enter.draw) notes.push("Draw the card even if you already have all eight affinities.");
    if (definition.allAffinitySlimeAttack) notes.push("The bonus applies to all your Slimes as soon as you have all eight affinities, including ones you deploy later. It lasts while Shiori is on the field.");
  } else if (definition.onThaw) {
    notes.push("Number Five thaws when its Freeze expires or when any Fire card would damage it. Choose an enemy Unit when prompted. If the enemy field is empty, draw a card immediately.");
  } else if (definition.effect?.kind === "icicleDisaster") {
    notes.push("The damage always applies. If you control a Unit named Edelweiss when this Tactic resolves, the surviving enemy Units become Frozen until your next turn.");
  } else if (definition.enter?.kind === "removeExhaustedOrDraw") {
    notes.push("Choose an Exhausted Unit on either side to Remove, or choose to draw. If no Unit is Exhausted, draw a card.");
  } else if (definition.enter?.kind === "ward" && definition.enter.target === "any") {
    notes.push("Choose a Unit already on either field or either Workshop. It gains Ward when the Slime deploys. During Clash Interrupt, this can protect a Unit already assigned to combat or a Workshop facing an unblocked attack.");
  } else if (definition.enter?.kind === "randomEnemyDamage") {
    notes.push("Each enemy Unit and the enemy Workshop is a possible random target. If the enemy field is empty, the Workshop is hit.");
  } else if (definition.effect?.kind === "cancelOrRemove") {
    notes.push("Choose either to cancel a pending enemy card or to Remove a random enemy Unit. Random selection happens when this card resolves.");
  } else if (definition.effect?.target === "enemyCombatUnit") {
    notes.push("The enemy target must currently be attacking or blocking. A defeated blocker leaves its lane open.");
  } else if (definition.preventsCombat) {
    notes.push("Choose a Unit on either side. It can’t attack or block while Gravity Bind is attached. When the Unit leaves the field, Gravity Bind goes to its owner’s discard.");
  } else if (definition.onBearerLeaveDamage) {
    notes.push("Choose any Unit on either side. Its side takes the On Leave damage if it is defeated, sacrificed, Removed, or returned to hand. Ward can absorb this damage.");
  } else if (definition.effect?.target === "any") {
    notes.push("Choose any Unit or either Workshop, including your own.");
  } else if (definition.effect?.kind === "recover") {
    notes.push("Choose a Unit in your discard pile and put it back into your hand.");
  } else if (definition.onHit?.against === "Workshop") {
    notes.push("This effect triggers when this Unit deals at least 1 attack damage to the opposing Workshop after Ward.");
  }
  return notes;
}

function relatedMechanics(definition) {
  const text = `${definition.rule} ${typeLabel(definition)} ${definition.subtype ?? ""}`;
  const terms = [
    ["Rush", /\brush\b/i], ["Regenerate", /\bregenerate\b/i], ["On Deploy", /\bon deploy\b/i],
    ["On Hit Workshop", /\bon hit workshop\b/i], ["On Leave", /\bon leave\b/i], ["On Thaw", /\bon thaw\b/i], ["Enchant", /\benchant\b/i], ["When Defeated", /\bwhen defeated\b/i],
    ["Ward", /\bward\b/i], ["Exhausted", /\bexhausted\b/i],
    ["Attune", /\battune\b/i],
    ["Remove", /\bremove\b/i], ["Cancel", /\bcancel\b/i],
    ["Stun", /\bstun\b/i], ["Frozen", /\b(?:freeze|frozen)\b/i], ["Unique", /\bunique\b/i], ["Sacrifice", /\bsacrifice\b/i],
    ["Return to Hand", /return an enemy unit to its owner/i],
    ["Fatigue", /\bdraw\b/i],
  ];
  return terms.filter(([, pattern]) => pattern.test(text))
    .map(([term]) => mechanics.find(([name]) => name === term)).filter(Boolean);
}

function showCardDetails(id) {
  const definition = card(id);
  if (!definition) return;
  cardDetailsTitle.textContent = definition.name;
  const terms = relatedMechanics(definition);
  const entry = catalogEntry(id);
  cardDetailsContent.innerHTML = `<div class="details-layout">
    <div class="details-portrait ${elementClass(definition.element)}">${cardArt(definition)}</div>
    <div class="details-body">
      <div class="details-meta">${mark(definition.element, { iconOnly: true })}${definition.token ? "" : `<span>${definition.cost} mana</span>`}
        ${entry ? `<span class="catalog-number">#${catalogNumber(entry.number)}</span>` : ""}
        <span>${escape(typeLabel(definition))}${definition.subtype ? ` · ${escape(definition.subtype)}` : ""}${definition.token && definition.subtype !== "Token" ? " · Token" : ""}</span>
        ${definition.type === "Unit" ? `<span>${definition.attack} ATK / ${definition.hp} HP</span>` : ""}</div>
      <h3>Card effect</h3>
      <p class="details-rule">${definition.rule ? formatCardRule(definition.rule) : "This Unit has no additional effect."}</p>
      ${definition.flavor ? `<p><em>“${escape(definition.flavor)}”</em></p>` : ""}
      <h3>How to use it</h3>
      ${cardExplanation(definition).map((note) => `<p>${escape(note)}</p>`).join("")}
      ${!definition.token ? '<p class="details-cost">' + (definition.element === ELEMENTLESS ? "Elementless cards always use their printed mana cost." : "Attune this element to pay the printed mana cost. Without that affinity, the card costs 1 extra mana.") + "</p>" : ""}
      ${definition.type === "Unit" && fieldAbilityList(definition).length
        ? `<h3>Field icons</h3><div class="field-legend">${fieldAbilityIcons(definition, true)}</div>` : ""}
    </div></div>
    ${terms.length ? `<section class="details-terms"><h3>Related rules</h3><dl>${terms.map(([term, meaning]) =>
      `<div><dt>${escape(term)}</dt><dd>${escape(meaning)}</dd></div>`).join("")}</dl></section>` : ""}`;
  cardDetails.showModal();
}

function cardFace(definition, price = definition.cost) {
  return `<span class="card-top">${price === null ? "" : `<span class="gem" aria-label="${price} mana">${price}</span>`}${mark(definition.element, { iconOnly: true })}</span>
    ${cardArt(definition)}
    <strong class="card-name">${escape(definition.name)}</strong>
    <span class="card-type">${typeLabel(definition)}${definition.subtype ? ` · ${definition.subtype}` : ""}</span>
    ${definition.rule ? `<span class="card-rule">${formatCardRule(definition.rule)}</span>` : ""}
    ${definition.type === "Unit" ? `<span class="base-stats"><b>${definition.attack}</b> ATK <b>${definition.hp}</b> HP</span>` : ""}`;
}

function galleryEntries() {
  const query = gallery.query.trim().toLowerCase().replace(/^#/, "");
  return cardCatalog.filter(({ definition, number }) =>
    (!gallery.element || definition.element === gallery.element) &&
    (!query || definition.name.toLowerCase().includes(query) ||
      catalogNumber(number) === query || String(number) === query ||
      `${typeLabel(definition)} ${definition.subtype ?? ""} ${definition.token ? "Token" : ""}`.toLowerCase().includes(query)));
}

function galleryCards(entries) {
  if (!entries.length) return '<p class="muted gallery-empty">No matching cards.</p>';
  const grid = gallery.layout === "grid";
  return `<ul class="card-gallery-results ${grid ? "catalog" : "card-gallery-list"}">${entries.map(({ definition, number, date }) => {
    const numberTag = `<span class="catalog-number">#${catalogNumber(number)}</span>`;
    const created = `<time datetime="${date}">${catalogDate.format(new Date(date))}</time>`;
    const name = escape(definition.name);
    const description = `${typeLabel(definition)}${definition.subtype ? ` · ${definition.subtype}` : ""}`;
    const label = `${numberTag} ${definition.token ? '<small class="gallery-token">Token</small>' : ""}`;
    return `<li><button type="button" class="${grid ? "catalog-card gallery-card" : "gallery-row"}" data-action="card-details"
      data-value="${escape(definition.id)}" aria-label="Details for ${name}, card ${catalogNumber(number)}">
      ${grid ? `<span class="gallery-card-caption">${label}</span>${cardFace(definition, definition.token ? null : definition.cost)}${created}`
        : `${numberTag}<span class="gallery-list-label"><strong>${name}</strong>
        <small>${mark(definition.element, { iconOnly: true })} ${escape(description)} · ${definition.token ? "Token" : `${definition.cost} mana`}</small></span>${created}`}
    </button></li>`;
  }).join("")}</ul>`;
}

function renderGalleryResults() {
  const entries = galleryEntries();
  app.querySelector("#gallery-results").innerHTML = galleryCards(entries);
  app.querySelector("#gallery-count").textContent = `${entries.length} of ${cardCatalog.length} cards`;
}

function galleryView() {
  return `<section class="panel" aria-labelledby="gallery-title">
    <header class="section-head gallery-heading">
      <h2 id="gallery-title">Card Gallery</h2>
      <div class="action-row" role="group" aria-label="Gallery layout">
        ${button("gallery-layout", "Grid", { value: "grid", pressed: gallery.layout === "grid", key: "gallery-grid" })}
        ${button("gallery-layout", "List", { value: "list", pressed: gallery.layout === "list", key: "gallery-list" })}
      </div>
    </header>
    <div class="filters gallery-filters">
      <label>Search cards<input type="search" id="gallery-search" value="${escape(gallery.query)}"
        placeholder="Name, number, or type" autocomplete="off" aria-controls="gallery-results"></label>
      <label>Affinity<select id="gallery-affinity" aria-controls="gallery-results">
        ${option("", "All affinities", gallery.element)}${cardElements.map((element) => option(element, element, gallery.element)).join("")}
      </select></label>
    </div>
    <p id="gallery-count" class="muted" role="status"></p>
    <div id="gallery-results"></div>
  </section>`;
}

function overview(ids) {
  const definitions = ids.map(card);
  const byElement = cardElements.map((element) => [element, definitions.filter((entry) => entry.element === element).length]);
  const byType = CARD_TYPES.map((type) => [type, definitions.filter((entry) => entry.type === type).length]);
  const interrupts = definitions.filter((entry) => entry.interrupt).length;
  const counts = Array.from({ length: 6 }, (_, index) =>
    definitions.filter((entry) => Math.min(entry.cost, 5) === index).length);
  return { byElement, byType, counts, interrupts };
}

function deckInfo(deck) {
  if (!deck) return "";
  const stats = overview(deck.cards);
  return `<div class="deck-info"><p><strong>${escape(deck.role ?? "Custom deck")}</strong> · ${deck.cards.length} cards</p>
    <div class="marks">${stats.byElement.filter(([, count]) => count > 0).map(([element]) => mark(element)).join("")}</div>
    ${deck.plan ? `<p class="muted">${escape(deck.plan)}</p>` : ""}</div>`;
}

function setup() {
  const lists = decks().filter((deck) => validDeck(deck.cards));
  const needsEdits = custom.some((deck) => !validDeck(deck.cards));
  return `<section class="setup panel">
    <header class="section-head"><div><p class="eyebrow">Metarikor deck duel</p><h2>Set up a match</h2></div>
      ${button("view", "Build a deck", { value: "builder" })}</header>
    <div class="setup-grid">
      <section><label for="yours">${options.mode === "local" ? "Workshop A deck" : "Your deck"}</label>
        <select id="yours" data-setting="yours">${deckOptions(options.yours, lists)}</select>${deckInfo(getDeck(options.yours))}</section>
      <section><label for="rival">${options.mode === "local" ? "Workshop B deck" : "Rival deck"}</label>
        <select id="rival" data-setting="rival">${deckOptions(options.rival, lists)}</select>${deckInfo(getDeck(options.rival))}</section>
    </div>
    ${needsEdits ? '<p class="deck-warning">Some saved decks need edits before a duel. Open Deck Lab to repair them.</p>' : ""}
    <div class="setup-options">
      <label>Mode<select data-setting="mode">${option("solo", "Solo vs rival", options.mode)}${option("local", "Pass and play", options.mode)}</select></label>
      <label>First turn<select data-setting="first">${option("0", options.mode === "solo" ? "You" : "Workshop A", options.first)}${option("1", options.mode === "solo" ? "Rival" : "Workshop B", options.first)}${option("random", "Random", options.first)}</select></label>
      <label>Decision clock<select data-setting="seconds">${option("0", "Untimed", options.seconds)}${option("20", "20 seconds", options.seconds)}${option("40", "40 seconds", options.seconds)}</select></label>
    </div>
    <div class="action-row">${button("start", "Start duel", { primary: true })}</div>
  </section>`;
}

function collection() {
  const query = draft.query.trim().toLowerCase();
  const counts = deckCounts(draft.cards);
  const filtered = cards.filter((definition) =>
    (!draft.element || definition.element === draft.element) &&
    (!draft.type || definition.type === draft.type) &&
    (!draft.interruptOnly || definition.interrupt) &&
    (!query || `${definition.name} ${typeLabel(definition)} ${definition.subtype ?? ""} ${definition.rule}`
      .replaceAll("\n", " ").toLowerCase().includes(query)));
  if (!filtered.length) return '<p class="muted">No cards match these filters.</p>';
  return filtered.map((definition) => {
    const count = counts.get(definition.id) ?? 0;
    const limit = copyLimit(definition.id);
    const atLimit = count >= limit;
    const deckFull = draft.cards.length >= DECK_SIZE;
    return `<article class="catalog-card ${elementClass(definition.element)}">
      ${cardFace(definition)}
      <div class="catalog-actions">
        ${detailsButton(definition)}
        ${button("add", `${atLimit ? "At limit" : deckFull ? "Deck full" : "+ Add"} <small>${count}/${limit}</small>`,
          { value: definition.id, key: `add-${definition.id}`, accessible: `Add ${definition.name}`, disabled: atLimit || deckFull })}
      </div>
    </article>`;
  }).join("");
}

function deckLab() {
  const stats = overview(draft.cards);
  const counts = deckCounts(draft.cards);
  const sorted = [...counts].sort(([a], [b]) => card(a).cost - card(b).cost || card(a).name.localeCompare(card(b).name));
  const ready = validDeck(draft.cards) && draft.name.trim().length > 0;
  const overLimit = sorted.some(([id, count]) => count > copyLimit(id));
  const excess = draft.cards.length - DECK_SIZE;
  return `<div class="lab">
    <nav class="lab-shortcuts" aria-label="Deck Lab shortcuts">
      <a href="#builder-deck">Deck list</a><a href="#card-collection">Collection</a>
    </nav>
    <section class="panel builder-deck" id="builder-deck">
      <header class="section-head"><h2>Deck Lab</h2><strong>${draft.cards.length} / ${DECK_SIZE} cards</strong></header>
      <label>Load a list<select id="template">
        ${option("", "Start with an empty list", draft.source)}${deckOptions(draft.source)}
      </select></label>
      <div class="action-row">${button("load", "Load list")}</div>
      <label>Deck name<input id="deck-name" maxlength="44" value="${escape(draft.name)}" autocomplete="off"></label>
      <p class="muted">Exactly ${DECK_SIZE} cards. Up to ${MAX_COPIES} copies of each card, or one for Unique cards. Mix any affinities.</p>
      ${excess > 0 ? `<p class="deck-warning">Remove ${excess} ${excess === 1 ? "card" : "cards"} to reach ${DECK_SIZE}.</p>` : ""}
      ${overLimit ? `<p class="deck-warning">Reduce each highlighted card to its copy limit to save and play.</p>` : ""}
      <div class="type-totals">${stats.byType.map(([type, count]) => `<span>${count} ${type}${count === 1 ? "" : "s"}</span>`).join("")}
        <span>${stats.interrupts} with Interrupt</span></div>
      <div class="marks">${stats.byElement.filter(([, count]) => count).map(([element, count]) =>
        `<span class="element-count">${mark(element)} <b>${count}</b></span>`).join("")}</div>
      <div class="curve" aria-label="Printed mana curve">
        ${stats.counts.map((count, index) => `<div><b>${count}</b><span style="--bar:${Math.round(100 * count / Math.max(...stats.counts, 1))}%"></span><small>${index === 5 ? "5+" : index} mana</small></div>`).join("")}
      </div>
      <div class="deck-list">${sorted.length ? sorted.map(([id, count]) => `<div class="deck-row${count > copyLimit(id) ? " over-limit" : ""}">
        ${mark(card(id).element, { iconOnly: true })} <button type="button" class="deck-card-name" data-action="card-details" data-value="${escape(id)}"
          aria-label="Details for ${escape(card(id).name)}">${escape(card(id).name)}</button><b>×${count}</b>
        ${button("remove", "−", { value: id, key: `remove-${id}`, accessible: `Remove ${card(id).name}` })}
      </div>`).join("") : '<p class="muted">Add cards from the collection.</p>'}</div>
      <div class="action-row">
        ${button("save", "Save deck", { disabled: !ready })}
        ${button("use", "Use in next duel", { disabled: !ready, primary: true })}
      </div>
      <p class="notice" role="status">${escape(notice)}</p>
    </section>
    <section class="panel collection" id="card-collection">
      <header class="section-head"><h2>Collection</h2><span class="muted">${cards.length} cards</span></header>
      <div class="filters">
        <input id="search" type="search" aria-label="Search cards" placeholder="Search cards" value="${escape(draft.query)}">
        <select id="element-filter" aria-label="Filter by affinity">${option("", "All affinities", draft.element)}
          ${cardElements.map((element) => option(element, element, draft.element)).join("")}</select>
        <select id="type-filter" aria-label="Filter by card type">${option("", "All types", draft.type)}
          ${CARD_TYPES.map((type) => option(type, type, draft.type)).join("")}</select>
        <label class="interrupt-filter"><input id="interrupt-filter" type="checkbox" ${draft.interruptOnly ? "checked" : ""}> Interrupt only</label>
      </div>
      <div class="catalog" id="catalog">${collection()}</div>
    </section>
  </div>`;
}

function saveDeck() {
  if (!validDeck(draft.cards) || !draft.name.trim()) return null;
  const id = draft.id ?? `deck-${Date.now()}-${custom.length}`;
  const saved = { id, name: draft.name.trim(), cards: [...draft.cards] };
  custom = [...custom.filter((deck) => deck.id !== id), saved];
  draft.id = id;
  draft.source = id;
  try {
    localStorage.setItem(saveKey, JSON.stringify(custom));
    notice = `Saved ${saved.name}.`;
  } catch {
    notice = `${saved.name} is available for this session.`;
  }
  return id;
}

function loadDraft(source) {
  const deck = getDeck(source);
  draft = {
    ...draft, id: custom.some((item) => item.id === source) ? source : null,
    source, name: deck ? `${deck.name}${presets.includes(deck) ? " copy" : ""}` : "Workshop brew",
    cards: deck ? [...deck.cards] : [],
  };
  notice = "";
}

function nameOf(side) {
  return game.players[side].name;
}

function heading() {
  if (game.phase === "interrupt") {
    return INTERRUPT_TITLES[game.window.lane];
  }
  return phaseTitle[game.phase];
}

function boardTargetAttrs(key) {
  return `type="button" data-action="target" data-value="${key}" data-key="target-${key}" aria-pressed="${input.target === key || input.sacrifices.includes(key)}"`;
}

function workshop(side, boardTargets) {
  const player = game.players[side];
  const key = workshopKey(side);
  const canTarget = boardTargets.has(key);
  return `<header class="workshop ${side === game.active && game.turn ? "turn-player" : ""}${canTarget ? " can-target" : ""}">
    <div class="workshop-title"><h3>${escape(player.name)}</h3><small>${escape(getDeck(side === 0 ? options.yours : options.rival)?.name ?? "Deck")}</small></div>
    <div class="metrics"><span><b>${Math.max(0, player.hp)}</b> HP</span><span class="mana"><b>${player.mana}/${player.capacity}</b> mana</span>
      <span>${player.hand.length} hand</span><span>${player.deck.length} deck</span><span>${player.discard.length} discard</span>
      ${player.ward ? `<span>${player.ward} ward</span>` : ""}
      ${player.protectedThroughTurn != null ? `<span>Damage prevented through turn ${player.protectedThroughTurn}</span>` : ""}</div>
    <div class="marks">${player.affinities.map(mark).join("")}</div>
    ${canTarget ? `<button class="workshop-target board-target" ${boardTargetAttrs(key)}
      aria-label="Target ${escape(targetLabel(game, key))}"></button>` : ""}
  </header>`;
}

function laneIndicator(lane, blocking, liveCombat) {
  const label = blocking ? `Blocking ${card(lane.attacker.id).name}` :
    lane.blocker ? `Blocked by ${card(lane.blocker.id).name}` : "Open";
  const compactLabel = blocking ? "Blocking" : lane.blocker ? "Blocked" : "Open";
  const damage = lane.blocker && !blocking ? lane.damageToAttacker : lane.damageToDefender;
  const hpLoss = damage ? `−${damage} HP` : "0 dmg";
  const compactDamage = lane.blocker ? hpLoss : `→${damage}`;
  const tense = liveCombat ? "takes" : "took";
  const outcome = `${lane.blocker ? "" : "Workshop "}${tense} ${damage} damage`;
  const summary = `Lane ${lane.number} · ${label} · ${outcome}`;
  return `<span class="combat-link ${lane.blocker ? "paired" : "open"}" title="${escape(summary)}">
    <span class="combat-link-full">
      <b>Lane ${lane.number}</b><span>${escape(label)}</span><span>${outcome}</span>
    </span>
    <span class="combat-link-compact" aria-hidden="true">L${lane.number} <span class="combat-role">${compactLabel}</span> <b>${compactDamage}</b></span>
  </span>`;
}

function battlefield(side, lanes, boardTargets, { liveCombat, opposing = false }) {
  const player = game.players[side];
  const actorSide = actor(game);
  const attackable = game.phase === "attack" && isHuman() && side === actorSide ? eligibleAttackers(game) : [];
  const blockers = game.phase === "block" && isHuman() ? eligibleBlockers(game) : [];
  const blockable = input.lane !== null && side === actorSide ? blockers : [];
  const body = player.board.map((unit, index) => {
    const definition = card(unit.id);
    const key = unitKey(unit.uid);
    const canTarget = boardTargets.has(key);
    const lane = lanes.find(({ attacker, blocker }) => attacker === unit || blocker === unit);
    const attacking = liveCombat && lane?.attacker === unit || input.attackers.includes(unit.uid);
    const blocking = lane?.blocker === unit;
    const selectedLane = lane?.attacker.uid === input.lane;
    const action = blockers.length && lane?.attacker === unit ? "lane" :
      blockable.includes(unit) ? "block-unit" : attackable.includes(unit) ? "attack-unit" : null;
    const pressed = action === "lane" ? selectedLane :
      action === "block-unit" ? blocking && selectedLane : attacking;
    const statuses = [
      attacking && !lane ? "Attacking" : "",
      isFrozen(unit) ? "Frozen" : unit.stunned ? "Stunned" : unit.cannotBlock ? "Can’t block" : unit.exhausted && !attacking ? "Exhausted" : unit.fresh && !definition.rush ? "New" : "",
      unit.ward ? `Ward ${unit.ward}` : "",
      definition.allAffinitySlimeAttack ? `${player.affinities.length}/${ELEMENTS.length} affinities` : "",
    ].filter(Boolean);
    const tag = canTarget || action ? "button" : "article";
    const attachments = unit.items.map(({ id }) => {
      const attached = card(id);
      const bonus = attached.preventsCombat ? "Can’t attack or block" : attached.hpBonus ? `+${attached.hpBonus} HP · On Leave` : `+${attached.effect.amount} ATK`;
      return `<small>${escape(attached.name)} · ${bonus}</small>`;
    }).join(" ");
    const attack = power(unit, game);
    const targetName = `${definition.name}, ${attack} ATK, ${unit.hp} HP${isFrozen(unit) ? ", Frozen" : ""}, ${player.name}, slot ${index + 1}`;
    const controls = canTarget ? `${boardTargetAttrs(key)} aria-label="Target ${escape(targetName)}"` :
      action ? `type="button" data-action="${action}" data-value="${unit.uid}" data-key="unit-${unit.uid}" aria-pressed="${pressed}"` : "";
    return `<div class="field-entry">
      <${tag} class="field-card ${elementClass(definition.element)}${unit.exhausted && !attacking ? " is-exhausted" : ""}${canTarget ? " board-target" : ""}" ${controls}>
        <span class="field-artwork">
          ${cardArt(definition)}
          <span class="field-badges">${mark(definition.element, { iconOnly: true })}${fieldAbilityIcons(definition)}</span>
        </span>
        <span class="field-name" title="${escape(definition.name)}">${escape(definition.name)}</span>
        ${attachments ? `<span class="field-items">${attachments}</span>` : ""}
        ${lane || statuses.length ? `<span class="field-status">
          ${lane ? laneIndicator(lane, blocking, liveCombat) : ""}
          ${statuses.length ? `<small>${statuses.join(" · ")}</small>` : ""}
        </span>` : ""}
        <span class="field-stats">
          <span><b>${attack}</b> <span>ATK</span></span>
          <span><b>${unit.hp}</b> <span>HP</span></span>
        </span>
      </${tag}>
      ${detailsButton(definition)}
    </div>`;
  }).join("");
  return `<section class="battle-side"${opposing ? ' id="battlefields"' : ""}>${workshop(side, boardTargets)}<div class="battlefield">${body || '<p class="muted">Field empty</p>'}</div></section>`;
}

function hand(side, choices, chosen) {
  const player = game.players[side];
  const selectable = isHuman();
  return `<section class="player-hand" id="your-hand" aria-label="${mode === "solo" ? "Your hand" : escape(player.name) + " hand"}">
    ${chosen ? playPanel(chosen) : ""}
    <header class="section-head"><h3>${mode === "solo" ? "Your hand" : escape(player.name) + " hand"}</h3><small class="muted">${player.hand.length} cards</small></header>
    <div class="hand-scroll">${player.hand.length ? player.hand.map((entry) => {
      const definition = card(entry.id);
      const active = selectable && (game.phase === "mulligan" || choices.some((item) => item.entry.uid === entry.uid));
      const chosen = game.phase === "mulligan" ? input.mulligan.includes(entry.uid) : input.card === entry.uid;
      const price = game.phase === "mulligan" ? definition.cost : manaCost(player, definition);
      return `<div class="hand-entry"><button type="button" class="hand-card ${elementClass(definition.element)}"
        data-action="choose-card" data-value="${entry.uid}" data-key="card-${entry.uid}"
        aria-pressed="${chosen}" ${active ? "" : "disabled"}>${cardFace(definition, price)}</button>${detailsButton(definition)}</div>`;
    }).join("") : '<p class="muted">Hand empty</p>'}</div>
  </section>`;
}

function selectedPlay(choices = playable(game)) {
  return choices.find((item) => item.entry.uid === input.card);
}

const isBoardTarget = (key) => /^[up]\d+$/.test(key);

function playPanel(chosen, boardTargeting = false) {
  const { definition, cost, targets } = chosen;
  const sacrificeCount = definition.deploySacrifice?.count ?? 0;
  const selectedSacrifices = input.sacrifices.length;
  const canConfirm = selectedSacrifices ? selectedSacrifices === sacrificeCount
    : chosen.canDeployNormally !== false && targets.includes(input.target);
  const targetEffect = definition.effect ?? definition.enter;
  const otherTargets = targets.length > 1 ? targets.filter((key) => key && !isBoardTarget(key)) : [];
  const discardChoice = targetEffect?.target === "discardUnit";
  const affinityChoice = targetEffect?.target === "missingAffinity";
  const selection = input.target ? targetLabel(game, input.target, targetEffect) : "";
  const choosingPrompt = affinityChoice ? "Choose a missing affinity." : "Choose an effect.";
  const targetPrompt = selection || (boardTargeting ? "Tap a highlighted target." :
    otherTargets.length && !discardChoice ? choosingPrompt : "");
  const fireball = targetEffect?.kind === "fireball";
  const sacrificePrompt = chosen.sacrifices?.length
    ? `Select ${sacrificeCount} allied Units to sacrifice and draw ${definition.deploySacrifice.draw} cards (${selectedSacrifices}/${sacrificeCount}).`
    : "";
  const prompt = sacrificeCount ? sacrificePrompt
    : fireball ? `${fireballDamage(game.players[actor(game)].mana - cost)} damage · ${targetPrompt}` : targetPrompt;
  const interrupt = game.phase === "interrupt";
  const caption = selectedSacrifices || chosen.canDeployNormally === false ? "Sacrifice & deploy"
    : interrupt ? (boardTargeting ? "Queue" : "Queue Interrupt") : `Deploy ${definition.type}`;
  return `<section class="selected-card${boardTargeting ? " target-bar" : ""}" aria-label="${interrupt ? "Queue" : "Deploy"} ${escape(definition.name)}">
    <div class="cast-caption"${boardTargeting ? ' tabindex="-1"' : ""}>
      <p class="cast-name"><strong>${escape(definition.name)}</strong><small>${fireball ? "All mana" : `${cost} mana`}</small></p>
      ${prompt ? `<p class="target-prompt" role="status" title="${escape(prompt)}">${escape(prompt)}</p>` : ""}
    </div>
    <div class="cast-actions">
      ${button("cast", caption, { accessible: `${caption} · ${definition.name}`,
        primary: true, disabled: !canConfirm, key: "cast",
      })}
      ${button("cancel-play", "Cancel", { accessible: "Cancel card selection" })}
      ${boardTargeting ? decisionClock() : ""}
    </div>
    ${otherTargets.length ? (discardChoice
      ? `<select id="discard-target" data-key="discard-target" aria-label="Choose a Unit from your discard">
        <option value="" disabled ${input.target === null ? "selected" : ""}>Choose from discard</option>
        ${otherTargets.map((key) => option(key, targetLabel(game, key, targetEffect), input.target)).join("")}
      </select>`
      : `<div class="cast-choices" aria-label="${affinityChoice ? "Missing affinities" : "Other choices"}">${otherTargets.map((key) =>
        button("target", escape(targetLabel(game, key, targetEffect)), { value: key, pressed: input.target === key, key: `target-${key}` })).join("")}</div>`) : ""}
  </section>`;
}

function decisionClock() {
  return isHuman() && seconds && deadline !== null ? '<span id="clock" class="clock"></span>' : "";
}

function blockPanel(lanes) {
  const lane = lanes.find(({ attacker }) => attacker.uid === input.lane);
  let prompt = "Tap an attacker, then a blocker.";
  if (!eligibleBlockers(game).length) prompt = "No ready Units to block.";
  else if (lane?.blocker) prompt = `Lane ${lane.number} · Tap the blocker again to clear.`;
  else if (lane) prompt = `Lane ${lane.number} · Tap a ready Unit.`;
  const count = input.blocks.length;
  const label = count ? `Lock ${count} block${count === 1 ? "" : "s"}` : "Take the attacks";
  return `<section class="selected-card target-bar block-bar" aria-labelledby="phase-title">
    <div>
      <h2 id="phase-title" tabindex="-1">Assign blocks</h2>
      <p class="target-prompt" role="status">${escape(prompt)}</p>
    </div>
    <div class="cast-actions">${button("blocks", label, { primary: true })}${decisionClock()}</div>
  </section>`;
}

function actionPanel(chosen, boardTargeting) {
  if (game.phase === "over") {
    const result = game.winner === null ? "Draw" : game.winner === 0 && mode === "solo" ? "You win" : `${nameOf(game.winner)} wins`;
    return `<section class="phase-panel"><h2 id="phase-title" tabindex="-1">${escape(result)}</h2>
      ${button("restart", "Set up another duel", { primary: true })}</section>`;
  }
  const driver = actor(game);
  const title = heading();
  const count = (value, singular, plural) => `${value} ${value === 1 ? singular : plural}`;
  const pending = game.window?.queue[0];
  let copy;
  let extra = "";
  let primary = "";
  switch (game.phase) {
    case "thaw":
      copy = `${card(game.thaws[0].id).name} thawed. Tap an enemy Unit to Freeze it and draw a card.`;
      break;
    case "mulligan":
      copy = "Select any cards to replace, or keep the five you drew.";
      primary = button("mulligan", input.mulligan.length ? `Replace ${count(input.mulligan.length, "card", "cards")}` : "Keep hand", { primary: true });
      break;
    case "attune": {
      const player = game.players[driver];
      const boost = manaBoostAmount(player);
      const remaining = MAX_MANA_BOOSTS - player.manaBoosts;
      const allAttuned = player.affinities.length === ELEMENTS.length;
      copy = allAttuned
        ? "All affinities are attuned. Raise your mana capacity or continue to Deployment."
        : "Attune an affinity to save 1 mana on its cards, or raise your mana capacity and gain that mana now.";
      const status = boost ? `${remaining} of ${MAX_MANA_BOOSTS} boosts left. Cap ${MAX_MANA} mana.`
        : remaining ? `Your mana capacity is at ${MAX_MANA}.` : `All ${MAX_MANA_BOOSTS} mana boosts used.`;
      extra = `<div class="targets">${ELEMENTS.map((element) => button("attune", mark(element), {
        value: element, disabled: player.affinities.includes(element), key: `attune-${element}`,
      })).join("")}</div>
      <div class="targets mana-choice">
        ${button("attune", `+${boost || MANA_BOOST} Mana`, { value: "mana", disabled: !boost })}
        ${allAttuned ? button("attune", "Continue to Deployment", { value: "skip" }) : ""}
        <small class="muted">${status}</small>
      </div>`;
      break;
    }
    case "deploy":
    case "post-deploy": {
      const afterAttack = game.phase === "post-deploy";
      copy = afterAttack
        ? "Play cards or save mana for the final Interrupt window."
        : "Play cards from your hand.";
      primary = button("deploy", afterAttack ? "Lock post-attack deployment" : "Lock deployment",
        { primary: !chosen });
      break;
    }
    case "attack":
      copy = "Select ready Units to attack. Attacking leaves them exhausted until your next turn.";
      primary = button("attacks", input.attackers.length ? `Lock ${count(input.attackers.length, "attack", "attacks")}` : "Skip attack", { primary: true });
      break;
    case "interrupt": {
      const leadAction = game.window.lane === "tactic-response" ? "played" : "queued";
      copy = pending ? "Respond with an Interrupt or pass." : "Play an Interrupt or pass.";
      extra = pending ? `<p class="pending"><strong>${escape(nameOf(pending.side))} ${leadAction} ${escape(card(pending.entry.id).name)}</strong>
        ${pending.targetName ? `<span>→ ${escape(pending.targetName)}</span>` : ""}</p>` : "";
      primary = button("pass", "Pass", { primary: !chosen });
      break;
    }
  }
  return `<section class="phase-panel ${game.phase === "interrupt" ? "reaction" : ""}">
    <div class="section-head"><div><p class="eyebrow">Turn ${Math.max(1, game.turn)} · ${escape(nameOf(driver))}</p><h2 id="phase-title" tabindex="-1">${title}</h2></div>
      ${boardTargeting ? "" : decisionClock()}</div>
    ${isHuman() ? `<p class="muted">${escape(copy)}</p>${extra}<div class="action-row">${primary}</div>`
      : `<p class="muted">${escape(nameOf(driver))} is choosing.</p>${pending ? `<p class="pending">${escape(card(pending.entry.id).name)} is pending.</p>` : ""}`}
  </section>`;
}

function matchView() {
  if (cover !== null) {
    return `<section class="panel handoff"><h2 id="phase-title" tabindex="-1">Pass to ${escape(nameOf(cover))}</h2>
      <p class="muted">${heading()}</p>${button("ready", "Ready", { primary: true })}</section>`;
  }
  const side = viewer();
  const choices = isHuman() ? playable(game, side) : [];
  const chosen = selectedPlay(choices);
  const choosingThaw = game.phase === "thaw" && isHuman();
  const boardTargets = new Set(choosingThaw ? thawTargets(game)
    : chosen?.sacrifices ?? chosen?.targets.filter(isBoardTarget));
  const boardTargeting = boardTargets.size > 0;
  const assigning = game.phase === "block";
  const humanBlocking = assigning && isHuman();
  const liveCombat = assigning || game.window?.lane === "clash" || game.thawResume === "combat";
  const lanes = liveCombat ? combatPreview(game, assigning ? input.blocks : game.blocks) : game.lastClash;
  const shortcuts = `<nav class="duel-shortcuts" aria-label="Duel shortcuts">
    <a class="battlefield-shortcut" href="#battlefields">Field</a><a href="#phase-title">Current phase</a><a href="#your-hand">Hand</a><a href="#match-log">Match log</a>
  </nav>`;
  return `<div class="duel-layout">
    ${humanBlocking ? blockPanel(lanes) : choosingThaw ? actionPanel(null, false) : boardTargeting ? playPanel(chosen, true) : shortcuts}
    <div class="duel-board">
      ${battlefield(other(side), lanes, boardTargets, { liveCombat, opposing: true })}
      ${humanBlocking || choosingThaw ? "" : actionPanel(chosen, boardTargeting)}
      ${battlefield(side, lanes, boardTargets, { liveCombat })}
      ${hand(side, choices, boardTargeting ? null : chosen)}
    </div>
    <aside class="panel match-log" id="match-log">
      <header class="section-head"><h3>Match log</h3>${button("restart", "New match")}</header>
      <ol>${game.log.slice(0, 22).map(({ turn, text }) => `<li><span>${turn || "–"}</span> ${escape(text)}</li>`).join("")}</ol>
    </aside>
  </div>`;
}

function render({ focus = false, resetHand = false } = {}) {
  const key = document.activeElement?.dataset.key;
  const priorScroll = resetHand ? 0 : (app.querySelector(".hand-scroll")?.scrollLeft ?? 0);
  const fieldScroll = resetHand ? [] : Array.from(app.querySelectorAll(".battlefield"), (field) => field.scrollLeft);
  for (const tab of document.querySelectorAll('nav [data-action="view"]')) tab.setAttribute("aria-pressed", String(tab.dataset.value === view));
  app.innerHTML = view === "gallery" ? galleryView() : view === "builder" ? deckLab() : game ? matchView() : setup();
  if (view === "gallery") renderGalleryResults();
  const rail = app.querySelector(".hand-scroll");
  if (rail) rail.scrollLeft = priorScroll;
  app.querySelectorAll(".battlefield").forEach((field, index) => { field.scrollLeft = fieldScroll[index] ?? 0; });
  if (focus) {
    const duel = app.querySelector(".duel-layout");
    const blocking = Boolean(duel?.querySelector(".block-bar"));
    const compactDuel = duel && matchMedia("(max-width: 35rem) and (orientation: portrait)").matches;
    if (blocking) duel.scrollIntoView({ block: "start" });
    app.querySelector("#phase-title")?.focus({ preventScroll: Boolean(compactDuel || blocking) });
  }
  else if (key) {
    [...app.querySelectorAll("[data-key]")].find((item) => item.dataset.key === key)?.focus({ preventScroll: true });
  }
  paintClock();
}

function armClock() {
  deadline = view === "duel" && seconds > 0 && isHuman() && cover === null ? Date.now() + seconds * 1000 : null;
}

function scheduleRival() {
  clearTimeout(aiTimer);
  if (view !== "duel" || !game || mode !== "solo" || actor(game) !== 1) return;
  aiTimer = setTimeout(() => advance(() => rivalStep(game)), 230);
}

function advance(change) {
  const before = actor(game);
  const previousPhase = game.phase;
  const previousLog = game.log[0];
  if (!change()) return;
  passEmptyInterrupts(game);
  for (const event of game.log) {
    if (event === previousLog) break;
    if (!event.sound) continue;
    const cue = event.sound === "result" && mode === "solo" && game.winner !== null
      ? game.winner === 0 ? "victory" : "defeat"
      : event.sound;
    playSound(cue);
    break;
  }
  const after = actor(game);
  lastViewer = after ?? lastViewer;
  input = emptyInput();
  cover = mode === "local" && after !== null && after !== before ? after : null;
  armClock();
  render({ focus: previousPhase !== game.phase || before !== after, resetHand: before !== after });
  scheduleRival();
}

function start() {
  const yours = getDeck(options.yours);
  const theirs = getDeck(options.rival);
  if (!validDeck(yours?.cards) || !validDeck(theirs?.cards)) return;
  unlockSound();
  mode = options.mode;
  seconds = Number(options.seconds);
  cover = null;
  input = emptyInput();
  const first = options.first === "random" ? Number(Math.random() >= 0.5) : Number(options.first);
  game = newGame([yours.cards, theirs.cards], {
    first, names: mode === "solo" ? ["Your Workshop", "Rival Workshop"] : ["Workshop A", "Workshop B"],
  });
  lastViewer = actor(game);
  if (mode === "local") cover = lastViewer;
  armClock();
  render({ focus: true });
  scheduleRival();
}

function restartSetup() {
  game = null;
  cover = null;
  deadline = null;
  clearTimeout(aiTimer);
  render();
}

function cancelPlay() {
  const cardId = input.card;
  input.card = null;
  input.target = null;
  input.sacrifices = [];
  render();
  app.querySelector(`[data-key="card-${cardId}"]`)?.focus();
}

function choosePlayTarget(key) {
  const chosen = selectedPlay();
  if (chosen?.sacrifices?.includes(key)) {
    if (!input.sacrifices.includes(key) && input.sacrifices.length >= chosen.definition.deploySacrifice.count) return;
    input.sacrifices = toggle(input.sacrifices, key);
  } else {
    if (!chosen?.targets.includes(key)) return;
    input.target = key;
  }
  render();
}

function toggle(list, uid) {
  return list.includes(uid) ? list.filter((id) => id !== uid) : [...list, uid];
}

function setBlock(uid) {
  const attack = input.lane;
  if (game.phase !== "block" || !game.attacks.includes(attack) ||
      !eligibleBlockers(game).some((unit) => unit.uid === uid)) return;
  const current = input.blocks.find((pair) => pair.attack === attack);
  input.blocks = input.blocks.filter((pair) => pair.attack !== attack && pair.block !== uid);
  if (current?.block !== uid) {
    input.blocks.push({ attack, block: uid });
  }
}

function expireDecision() {
  if (!game || !isHuman() || cover !== null) return;
  switch (game.phase) {
    case "mulligan": advance(() => mulligan(game, input.mulligan)); break;
    case "attune": advance(() => attune(game, ELEMENTS.find((element) => !game.players[game.active].affinities.includes(element)) ?? "skip")); break;
    case "deploy":
    case "post-deploy": advance(() => lockDeployment(game)); break;
    case "attack": advance(() => lockAttacks(game, input.attackers)); break;
    case "block": advance(() => lockBlocks(game, input.blocks)); break;
    case "interrupt": advance(() => passInterrupt(game)); break;
    case "thaw": advance(() => resolveThaw(game, thawTargets(game)[0])); break;
  }
}

function paintClock() {
  if (deadline === null) return;
  const remaining = Math.ceil((deadline - Date.now()) / 1000);
  if (remaining <= 0) {
    deadline = null;
    expireDecision();
    return;
  }
  const el = document.querySelector("#clock");
  if (el && el.textContent !== `${remaining}s`) {
    el.textContent = `${remaining}s`;
    el.setAttribute("aria-label", `${remaining} seconds left`);
  }
}

function renderGlossary() {
  const words = glossaryQuery.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = mechanics.filter(([term, definition]) => {
    const text = `${term} ${definition}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  glossaryList.innerHTML = matches.map(([term, definition]) =>
    `<div class="glossary-entry"><dt>${escape(term)}</dt><dd>${escape(definition)}</dd></div>`).join("");
  glossaryList.hidden = matches.length === 0;
  glossaryStatus.textContent = matches.length
    ? `${matches.length} ${matches.length === 1 ? "term" : "terms"}`
    : "No matching terms.";
  glossaryList.scrollTop = 0;
}

glossaryQuery.addEventListener("input", renderGlossary);

function updateSoundButton() {
  soundButton.textContent = soundEnabled() ? "Sound on" : "Sound off";
  soundButton.setAttribute("aria-pressed", String(soundEnabled()));
}

updateSoundButton();

document.addEventListener("click", (event) => {
  const target = event.target.closest("button[data-action]");
  if (!target || target.disabled) return;
  const { action, value } = target.dataset;
  const uid = Number(value);
  switch (action) {
    case "card-details": showCardDetails(value); return;
    case "rules": rules.showModal(); return;
    case "glossary": renderGlossary(); glossary.showModal(); return;
    case "sound":
      setSoundEnabled(!soundEnabled());
      updateSoundButton();
      return;
    case "view":
      view = value; armClock(); scheduleRival(); render(); return;
    case "gallery-layout": gallery.layout = value; render(); return;
    case "load": loadDraft(document.querySelector("#template").value); render(); return;
    case "add":
      if (draft.cards.length >= DECK_SIZE || !hasCollectibleCards([value]) ||
          (deckCounts(draft.cards).get(value) ?? 0) >= copyLimit(value)) return;
      draft.cards.push(value);
      notice = "";
      render();
      return;
    case "remove": {
      const index = draft.cards.indexOf(value);
      if (index >= 0) draft.cards.splice(index, 1);
      notice = ""; render(); return;
    }
    case "save": saveDeck(); render(); return;
    case "use": {
      const id = saveDeck();
      if (id) { options.yours = id; view = "duel"; restartSetup(); }
      return;
    }
    case "start": start(); return;
    case "restart": restartSetup(); return;
    case "ready": cover = null; armClock(); render({ focus: true }); return;
  }
  if (!isHuman() || cover !== null) return;
  if (deadline !== null && Date.now() >= deadline) {
    expireDecision();
    return;
  }
  switch (action) {
    case "choose-card": {
      if (game.phase === "mulligan") input.mulligan = toggle(input.mulligan, uid);
      else {
        if (input.card === uid) {
          cancelPlay();
          break;
        }
        const option = playable(game).find(({ entry }) => entry.uid === uid);
        if (!option) return;
        const [onlyTarget] = option.targets;
        input.card = uid;
        input.sacrifices = [];
        input.target = option.targets.length === 1 && !isBoardTarget(onlyTarget) ? onlyTarget : null;
      }
      render();
      const targetPrompt = app.querySelector(".target-bar .cast-caption");
      if (targetPrompt) {
        app.querySelector(".duel-layout").scrollIntoView({ block: "start" });
        targetPrompt.focus({ preventScroll: true });
      } else {
        app.querySelector(".player-hand .selected-card")?.scrollIntoView({ block: "nearest" });
      }
      break;
    }
    case "target":
      if (game.phase === "thaw") advance(() => resolveThaw(game, value));
      else choosePlayTarget(value);
      break;
    case "cancel-play": cancelPlay(); break;
    case "cast": advance(() => play(game, input.card, input.target, input.sacrifices)); break;
    case "mulligan": advance(() => mulligan(game, input.mulligan)); break;
    case "attune": advance(() => attune(game, value)); break;
    case "deploy": advance(() => lockDeployment(game)); break;
    case "pass": advance(() => passInterrupt(game)); break;
    case "attack-unit": input.attackers = toggle(input.attackers, uid); render(); break;
    case "attacks": advance(() => lockAttacks(game, input.attackers)); break;
    case "lane":
      if (game.phase === "block" && game.attacks.includes(uid)) {
        input.lane = uid;
        render();
      }
      break;
    case "block-unit": setBlock(uid); render(); break;
    case "blocks": advance(() => lockBlocks(game, input.blocks)); break;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || view !== "duel" || input.card === null ||
      !isHuman() || cover !== null || document.querySelector("dialog[open]")) return;
  event.preventDefault();
  cancelPlay();
});

app.addEventListener("input", (event) => {
  const { id, value } = event.target;
  if (id === "gallery-search") {
    gallery.query = value;
    renderGalleryResults();
  } else if (id === "search") {
    draft.query = value;
    document.querySelector("#catalog").innerHTML = collection();
  } else if (id === "deck-name") {
    draft.name = value;
    for (const button of app.querySelectorAll('[data-action="save"], [data-action="use"]')) {
      button.disabled = !validDeck(draft.cards) || !draft.name.trim();
    }
  }
});

app.addEventListener("change", (event) => {
  const { id, value, dataset } = event.target;
  if (id === "gallery-affinity") {
    gallery.element = value;
    renderGalleryResults();
  } else if (id === "discard-target") {
    if (isHuman() && cover === null) choosePlayTarget(value);
  } else if (dataset.setting) {
    options[dataset.setting] = value;
    render();
  } else if (id === "element-filter" || id === "type-filter") {
    draft[id === "element-filter" ? "element" : "type"] = value;
    document.querySelector("#catalog").innerHTML = collection();
  } else if (id === "interrupt-filter") {
    draft.interruptOnly = event.target.checked;
    document.querySelector("#catalog").innerHTML = collection();
  } else if (id === "template") {
    draft.source = value;
  }
});

render();
setInterval(paintClock, 160);
