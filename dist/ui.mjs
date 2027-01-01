import {playCue,fieldCues,timeAbility} from './highlights.mjs?v=day1'
import {askGart} from './help.mjs?v=lesson4c'
import {turnSteps,stripMarkup} from "./turn-strip.mjs?v=1";
import {firstDay,spotlight,clearLight} from "./orientation.mjs?v=lesson4c"
import {starterDeck,editStep} from "./starter.mjs"
import {progress} from "./story-progress.mjs"
import {showDialogue} from "./dialogue.mjs?v=coach1"
import {lessonStep,validMove,rivalLesson,hint} from "./script.mjs?v=lesson4c"
function guildDrill(){return chapterMatch?.duel===game && chapterMatch?.n===1}
function scripted(){return chapterMatch?.duel===game&&chapterMatch?.n>0&&chapterMatch.n<7}
import {guildMenu} from './guild.mjs?v=guild1'
import {entry} from "./story-progress.mjs"
import {confirmSkip} from "./skip.mjs?v=day1"
import {coach} from "./guide.mjs?v=lesson4c"
import * as chapterStory from "./graduation.mjs?v=lesson4c";
import { isMiraHit, miraCutIn, muteMira } from "./mira.mjs?v=3";
import {effectButton,interactiveRule,enableHelp} from "./effect-help.mjs?v=mana5";
import {openRoom,applyMove} from "./rooms.mjs?v=dawn1"
import {abilities,decide,hasQuickstrike,equippedPierce} from "./game.mjs?v=dawn1"
let room,seat=0
// Online snapshots skip combat animations. Coalesce simultaneous lane sounds.
function playCombatChanges(before = {}, after = {}, online) {
  const cues = ["Declare", "Guard", "Stopped"];
  if (online) cues.push("Blocked", "Shield", "Wound", "Breach");
  const changed = new Set();
  for (const cue of cues) {
    if ((after[cue] ?? 0) > (before[cue] ?? 0)) changed.add(cue === "Stopped" ? "Shield" : cue);
  }
  for (const cue of changed) playSampleEvents(cue, 0, 1);
}
import { createPlayer } from "./player.mjs?v=music5";
import { prepareFireball, fireballCutIn, muteFireball } from "./fireball.mjs?v=lesson4b";
import { buildCommission } from "./builder.mjs?v=wind3a";
import { formation, atTile, reserve, cardTrim, dragPreview } from "./table.mjs?v=1.4.1";
import { randomRun, stages, beginRun, commitReward, configure, editReward, faceOpponent, finishDuel, objective, opponentDeck,
  opponentName, restoreRun, round, SAVE_KEY, serializeRun, starter, starterOffers } from "./commission.mjs?v=wind3a";
import { commissionScreens } from "./commission-ui.mjs?v=capacity3";
import { identityBadges } from "./identity-icons.mjs";
import { card, cards, copyLimit, CARD_TYPES, DECK_SIZE, ELEMENTLESS, ELEMENTS, FIELD_LIMIT, MAX_COPIES, MAX_MANA_BOOSTS, presets } from "./cards.mjs?v=latest274";
import { elementCosts, passClosesWindow, deployableCards, manaActions, useManaAction, incomingDamage, canBlockAttacker, FACILITIES,configCost,normalizeConfig,facilityReady,facilityOptions,useFacility,fireballDamage, isFrozen, actor, attune, cardEffect, cardElements, bearerAutoEffect, blockableAttackers, combatLanes, combatPreview, deckCounts, effectForTarget, eligibleAttackers, eligibleBlockers, hasCollectibleCards, interruptTitle, lockAttacks, lockBlocks, lockDeployment, manaBoostAmount, manaCost, mulligan, newGame, passEmptyInterrupts, passInterrupt, play, playable, power, randomDuelDeck, recyclable, recycle, chooseDepthCard, depthChoices, targetLabel, thawTargets, resolveThaw, unitKey, validDeck, workshopKey } from "./game.mjs?v=dawn1";
import { rivalStep } from "./rival.mjs?v=dawn1";
import { cardCatalog, catalogEntry, catalogNumber } from "./card-catalog.mjs?v=latest274";
import { mechanics, relatedMechanics } from "./glossary.mjs?v=dawn1";
import { playSampleEvents, playSound, setSoundEnabled, soundEnabled, unlockSound } from "./sound.mjs?v=time1";
import { announceTurn, arrivals, playBattleEffects, showFieldCue } from "./battle-effects.mjs?v=reactions1";

const app = document.querySelector("#app");
const rules = document.querySelector("#rules");
const glossary = document.querySelector("#glossary");
const glossaryQuery = document.querySelector("#glossary-query");
const glossaryStatus = document.querySelector("#glossary-status");
const glossaryList = document.querySelector("#glossary-list");
const cardDetails = document.querySelector("#card-details");
const cardDetailsTitle = document.querySelector("#card-details-title");
const cardDetailsContent = document.querySelector("#card-details-content");
enableHelp(cardDetailsContent);
const fullCardArt = document.querySelector("#full-card-art");
const fullArtTitle = document.querySelector("#full-art-title");
const fullArtContent = document.querySelector("#full-art-content");
const battleLog = document.querySelector("#battle-log");
const duelMenu = document.querySelector("#duel-menu");
const battleAction = document.querySelector("#battle-action");
const battleActionTitle = document.querySelector("#battle-action-title");
const battleActionContent = document.querySelector("#battle-action-content");
const effectAnnouncement = document.querySelector("#battle-effect-announcement");
const soundButtons = document.querySelectorAll('[data-action="sound"]');
const saveKey = "metarikor-decks-v2";
const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const elementClass = (element) => element.toLowerCase();
const other = (side) => 1 - side;
const options = { yours: "aelune-strategems", rival: "control", mode: "solo", first: "random", seconds: "0", format:"casual" };
let configs=[normalizeConfig(),normalizeConfig()];
try{const raw=JSON.parse(localStorage.getItem("cr-workshop-config-v1")||"null");if(Array.isArray(raw)&&raw.length===2)configs=raw.map(normalizeConfig);}catch{}
function saveConfigs(){try{localStorage.setItem("cr-workshop-config-v1",JSON.stringify(configs));}catch{}}
function configValid(){return options.format!=="competitive"||configs.every(c=>configCost(c)===4);}
const emptyInput = () => ({
  card: null, cardMode: null, preview: null, target: null, sacrifices: [], returns: [], deletions: [], mulligan: [],
  attackers: [], blocks: [], lane: null, blocksConfirmed: false,
});

function readDecks() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((deck) => typeof deck?.id === "string" && typeof deck.name === "string" && Array.isArray(deck.cards))
      .filter((deck) => hasCollectibleCards(deck.cards));
  } catch {
    return [];
  }
}

let custom = readDecks();
let graduated=progress().done.includes(7),teaching=false
if(graduated)options.yours=starterDeck.id
function unlockStarter(){graduated=true;options.yours=starterDeck.id;render()}
function editStarter(name){
  loadDraft(starterDeck.id)
  draft.name=(name?.trim()||starterDeck.name)+" · Gart"
  draft.query="";draft.element="";draft.type="";draft.interruptOnly=false
  teaching=true;labPane="deck";view="builder";render()
}
function editTip(){
 const [action,value,line,label]=editStep(draft.cards)
 return '<div class="edit-tip"><span>'+line+'</span>'+button(action,label,{value,primary:true})+button("stop-lesson","Dismiss")+'</div>'
}
let draft = { id: null, name: "Workshop brew", cards: [], source: "rush", query: "", element: "", type: "", interruptOnly: false };
let notice = "";
let view = "duel";
const gallery = { type: "", sort: "number", order: "desc", layout: "grid", query: "", element: "", gcOnly: false, tokensOnly: false };
const catalogDate = new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
import { enableMeleeMotion, meleeMotion, stepForward, cancelStep, onlineSprites, visualArt, unitViews, spriteRow, spriteMarkup } from "./unit-view.mjs?v=reactions1";
const localViews = unitViews();
const artChapter = () => scripted() ? chapterMatch.n : 0;
const unitArt = unit => visualArt(unit,artChapter());
let game;
let mode = "solo";
let input = emptyInput();
let showingEffects = false;
let effectSummary = "";
let actionPopup = null;
let popupTrigger;
let cover = null;
let lastViewer = 0;
let deadline = null;
let aiTimer;
let seconds = 0;

const commission = commissionScreens({ button, mark, cardArt });
let run = null;
let offers;
let unsaved = false;
try {
  run = restoreRun(localStorage.getItem(SAVE_KEY));
} catch {
  unsaved = true;
}

let chapterMatch=null;
const inCommission = () => !!game && game === run?.duel;

function saveRun() {
  try {
    if (run) localStorage.setItem(SAVE_KEY, serializeRun(run));
    else localStorage.removeItem(SAVE_KEY);
    unsaved = false;
  } catch {
    unsaved = true;
  }
}

function commissionAction(action, value) {
  const previous = run?.phase;
  const workshopOpen = app.querySelector(".gc-workshop")?.open;
  if (action === "result") {
    if (!inCommission() || !finishDuel(run)) return;
    saveRun();
    if (run.phase === "duel") return activateDuel(run.duel, "solo", 0);
    view = "commission";
    restartSetup();
    window.scrollTo(0, 0);
    return;
  }
  if (view !== "commission") return;
  switch (action) {
    case "randomizer":
      if (run) return;
      run = randomRun();
      break;
    case "build": case "random":
      if (run) return;
      return buildCommission(action === "random", custom, deck => {
        // Keep an offered school as the final rival's base and route exclusion.
        run = beginRun(offers[Math.floor(Math.random() * offers.length)]);
        run.deck = deck;
        run.customStart = true;
        saveRun();
        render();
        window.scrollTo(0, 0);
      }, escape);
    case "choose":
      if (run || !offers.includes(value)) return;
      run = beginRun(value);
      break;
    case "inspect":
      if (value === "mine") return commission.inspect(run.deck, "Your deck");
      if (value === "rival") return commission.inspect(opponentDeck(run, "final"), "Rival Commissioner");
      if (!run) {
        const list = starter(value);
        commission.inspect(list.cards, list.name);
        document.querySelector("#gc-deck section").insertAdjacentHTML("afterbegin", deckInfo(list));
        return;
      }
      return commission.inspect(opponentDeck(run, value), opponentName(value));
    case "fight":
      if (!faceOpponent(run, value)) return;
      saveRun();
      return activateDuel(run.duel, "solo", 0);
    case "resume":
      if (run?.phase === "duel") activateDuel(run.duel, "solo", 0);
      return;
    case "abandon":
      document.querySelector("#gc-abandon").showModal();
      return;
    case "forfeit":
      document.querySelector("#gc-abandon").close();
      break;
    case "new":
      if (!["won", "lost"].includes(run.phase)) return;
      break;
    case "hp": case "facility": case "clear": {
      const config = action === "clear" ? normalizeConfig() : normalizeConfig(run.config);
      if (action === "hp") config.reinforce += Number(value);
      if (action === "facility") config.modules = toggle(config.modules, value);
      if (!configure(run, config)) return;
      break;
    }
    case "commit":
      if (!commitReward(run)) return;
      break;
    default:
      if (!editReward(run, action, value)) return;
  }
  if (action === "forfeit" || action === "new") {
    run = null;
    offers = starterOffers();
  }
  saveRun();
  render();
  if (run?.phase !== previous || action === "commit") window.scrollTo(0, 0);
  else if (workshopOpen) app.querySelector(".gc-workshop").open = true;
}

const decks = () => [...(graduated?[starterDeck]:[]), ...presets, ...custom];
const getDeck = (id) => decks().find((deck) => deck.id === id);
const isHuman = () => game && actor(game) !== null && (mode === "local" || actor(game) === (mode==="online"?seat:0));
const viewer = () => mode==="online"?seat: mode === "solo" ? 0 : actor(game) ?? lastViewer;
const names = () => game.players.map((player) => player.name);
const phaseTitle = {
  mulligan: "Opening", attune: "Attune", deploy: "Deploy",
  attack: "Attack", block: "Block", "post-deploy": "Post-Attack",
  "sound-depths": "Sound the Depths", thaw: "On Thaw", over: "Duel result",
};

function artworkAttribute(variant) {
  return typeof variant === "string" ? `data-special-art="${escape(variant)}"` : variant ? "data-special-art" : "";
}

function button(action, label, { value, disabled = false, primary = false, pressed, key, accessible, specialArt, soaked } = {}) {
  return `<button type="button" data-action="${action}" ${value === undefined ? "" : `data-value="${escape(value)}"`}
    ${artworkAttribute(specialArt)}
    ${soaked ? "data-soaked" : ""}
    ${key ? `data-key="${escape(key)}"` : ""} ${primary ? 'class="primary"' : ""} ${disabled ? "disabled" : ""}
    ${accessible ? `aria-label="${escape(accessible)}"` : ""}
    ${pressed === undefined ? "" : `aria-pressed="${pressed}"`}>${label}</button>`;
}

function option(value, label, selected) {
  return `<option value="${escape(value)}" ${value === selected ? "selected" : ""}>${escape(label)}</option>`;
}

const affinityOptions = [...ELEMENTS, ELEMENTLESS];
function mark(element, { iconOnly = false } = {}) {
  const name = escape(element);
  return iconOnly
    ? `<span class="mark mark-icon-only ${elementClass(element)}"><span class="element-icon" role="img" aria-label="${name}" title="${name}"></span></span>`
    : `<span class="mark ${elementClass(element)}"><span class="element-icon" aria-hidden="true"></span><span>${name}</span></span>`;
}

function detailsButton(definition, specialArt, soaked) {
  return `<button type="button" class="card-info-button" data-action="card-details"
    ${artworkAttribute(specialArt)}
    ${soaked ? "data-soaked" : ""}
    data-value="${escape(definition.id)}" aria-label="Details for ${escape(definition.name)}"><span class="info-icon" aria-hidden="true">ⓘ</span> <span class="info-label">Details</span></button>`;
}

function fieldAbilityList(definition) {
  return [
    definition.type === "Unit" && !definition.rush && ["fresh", "New", "✨"],
    definition.rush && ["rush", "Rush", "💨"],
    definition.antiAir && ["hit", "Anti-Air", "↑"],
    definition.pierce && ["hit", "Pierce", "➤"],
    definition.fragile && ["hit", "Fragile", "🍷"],
    definition.aerial && ["hit", "Aerial", "◇"],
    definition.persistent && ["hit","Persistent","⚓"],
    definition.restless && ["hit", "Restless", "∞"],
    definition.enter && ["deploy", "On Deploy", "↓"],
    definition.regenerate && ["deploy", "Regenerate", "✚"],
    definition.blockWard && ["deploy", "Ward when blocking", "◇"],
    definition.onHit && ["hit", "On Hit", "◎"],
    definition.onThaw && ["deploy", "On Thaw", "❄"],
    definition.onLeave && ["hit", "On Leave", "↑"],
    definition.fallen && ["defeated", "When Defeated", "☠"],
    definition.interrupt && ["interrupt", "Interrupt", "↯"],
  ].filter(Boolean);
}

function fieldAbilityIcons(definition, showLabels = false) {
  return fieldAbilityList(definition).filter(([kind]) => showLabels || kind !== "fresh").map(([kind, label, symbol]) => {
    const icon = `<span class="field-ability field-ability-${kind}" role="img" aria-label="${label}" title="${label}">${symbol}</span>`;
    return showLabels ? effectButton(label,label,symbol,escape) : icon;
  }).join("");
}

function artPath(definition, specialArt, soaked) {
  if (definition.id === "wg") return specialArt === "patrol" ? "./art/guard-patrol.webp" : "./art/guard-gate.webp";
  const weightedVariant = definition.artVariants?.find(variant => variant.id === specialArt);
  if (weightedVariant) return weightedVariant.path;
  const variant = (specialArt === "alternate-special" && definition.alternateSpecialArt)
    || (specialArt === "alternate" && definition.alternateArt)
    || (specialArt && definition.specialArt);
  if (variant) return (soaked && variant.soakedPath) || variant.path;
  return (!specialArt && soaked && definition.soakedArt) || definition.art;
}

function potionArtError(definition, otherwise) {
  return definition.fallbackArt ? `this.onerror=null;this.src='${escape(definition.fallbackArt)}'` : otherwise;
}

// Coordinates follow the original 2:3 illustration, including shallow card crops.
function residentArt(path) {
  return `<span class="card-art resident" aria-hidden="true">
    <svg viewBox="0 0 960 1440" preserveAspectRatio="xMidYMin slice" focusable="false">
      <g class="ap-float">
        <image href="${escape(path)}" width="960" height="1440"/>
        <g class="ap-head">
          <image href="${escape(path)}" width="960" height="1440" class="ap-cut"/>
          <g class="ap-blink" fill="#ebdcdf" stroke="#302a39" stroke-width="6">
            <path d="M447 344 Q466 314 490 349 L489 362 Q466 370 447 344" stroke="none"/>
            <path d="M448 345 Q469 366 489 351" fill="none"/>
            <path d="M518 312 Q534 282 572 299 L566 333 L528 337Z" stroke="none"/>
            <path d="M527 323 Q550 328 572 302" fill="none"/>
          </g>
          <circle cx="676" cy="189" r="9" fill="#a0ffff" class="ap-led"/>
        </g>
        <g fill="none" stroke="#90ffff" stroke-width="3">
          <circle class="ap-orbit" cx="511" cy="317" r="302" stroke-dasharray="18 72 4 37 90 158"/>
          <g class="ap-touch" transform-origin="188 351">
            <rect x="156" y="319" width="64" height="64"/>
            <path d="M108 351h40m80 0h40m-80-80v40m0 80v40"/>
          </g>
        </g>
        <image class="ap-tear" href="${escape(path)}" width="960" height="1440"/>
      </g>
    </svg></span>`;
}

// Stray's layers share the approved portrait's coordinate system at every crop.
function strayArt(path) {
  const src = escape(path) + "?v=crimson1";
  const arcana = [
    "657,355 742,319 787,447 709,481",
    "769,273 872,270 867,421 772,424",
    "892,335 997,367 937,530 837,498",
  ];
  return `<span class="card-art stray-art" aria-hidden="true">
    <svg viewBox="0 0 1024 1536" preserveAspectRatio="xMidYMin slice" focusable="false">
      <image href="${src}" width="1024" height="1536"/>
      <g class="stray-motion">
        ${arcana.map((points,i) => `<polygon points="${points}" fill="#494860" stroke="#494860" stroke-width="5"/>
          <g class="stray-float" style="animation-delay:-${i * 1.1}s">
            <image href="${src}" width="1024" height="1536" style="clip-path:polygon(${points.split(" ").map(pair => pair.split(",").map(n=>n+"px").join(" ")).join(",")})"/>
          </g>`).join("")}
        <g class="stray-lids" fill="#f8cdbb">
          <path d="M405 451Q461 429 498 442L495 473Q445 500 405 451M551 445Q567 401 596 397L586 438Q564 454 551 445"/>
          <path d="M412 453Q453 480 493 459M553 440Q577 440 592 411" fill="none" stroke="#421d29" stroke-width="6" stroke-linecap="round"/>
        </g>
        <g class="stray-spark" fill="#fff1ff">
          <path d="M112 177l5 23 19 5-19 4-5 22-4-22-18-4 18-5Z"/>
          <circle cx="787" cy="580" r="6"/><circle cx="873" cy="553" r="6"/>
        </g>
        <path class="stray-pulse" d="M790 617Q813 570 873 553Q905 545 905 515M790 617Q829 560 755 472M790 617Q856 521 825 421" fill="none" stroke="#ffbcb9" stroke-width="3" stroke-linecap="round" stroke-dasharray="8 214"/>
      </g>
    </svg></span>`;
}

function cardArt(definition, specialArt, soaked) {
  const path = artPath(definition, specialArt, soaked);
  if (path && definition.id === "stray") return strayArt(path);
  if (path && definition.id === "apotheosis") return residentArt(path);
  if (path) {
    const fallback = definition.soakedArt || ["velmira-vaelthorne", "petrification", "mandatory-break", "draw-bow"].includes(definition.id) ? `<span class="card-art ${definition.type === "Unit" ? "unit" : "tactic"}-art" style="--art-x: ${(ELEMENTS.indexOf(definition.element) % 4) * (100 / 3)}%; --art-y: ${ELEMENTS.indexOf(definition.element) < 4 ? 0 : 100}%"></span>` : "";
    return `<span class="card-art${definition.cycle31?" prism31":""}" aria-hidden="true" style="--art-scale: ${definition.artScale ?? 1}">
      ${fallback}<img src="${escape(path)}${definition.id === "draw-bow" ? "?v=portrait2" : ["astraeum-spark-adept", "astraeum-stormcaller"].includes(definition.id) ? "?v=1.5.12" : ""}" alt="" draggable="false" onerror="${potionArtError(definition, "this.remove()")}"></span>`;
  }
  const index = ELEMENTS.indexOf(definition.element);
  const column = (index % 4) * (100 / 3);
  const row = index < 4 ? 0 : 100;
  const sheet = definition.type === "Unit" ? "unit" : definition.interrupt ? "interrupt" : "tactic";
  return `<span class="card-art ${sheet}-art" aria-hidden="true"
    style="--art-x: ${column}%; --art-y: ${row}%"></span>`;
}

const typeLabel = (definition) =>
  `${definition.token ? "Token " : ""}${definition.unique ? "Unique " : ""}${definition.interrupt ? "Interrupt " : ""}${definition.type}`;
const typeLine = (definition) => `${typeLabel(definition)}${definition.subtype ? ` · ${definition.subtype}` : ""}`;
const accessibleCardName = (definition) => `${definition.name}${definition.named ? `, named ${definition.type}, ${definition.characterName} card` : ""}${definition.identities?.length ? ", " + definition.identities.join(", ") : ""}`;

function cardName(definition) {
  if (!definition.named) return escape(definition.name);
  const label = escape(`This is a ${definition.characterName} card.`);
  return `<span class="named-unit-star" role="img" tabindex="0" aria-label="${label}">★</span>${escape(definition.name)}`;
}

// Keep the hint outside clipped card labels and inside the active modal.
const starHint = document.createElement("div");
starHint.className = "character-hint";
starHint.setAttribute("role", "tooltip");
function showCharacter(star) {
  starHint.textContent = star.getAttribute("aria-label");
  (star.closest("dialog") || document.body).append(starHint);
  const box = star.getBoundingClientRect();
  const x = box.left + (box.width - starHint.offsetWidth) / 2;
  const y = box.top - starHint.offsetHeight - 6;
  starHint.style.left = Math.max(6, Math.min(x, innerWidth - starHint.offsetWidth - 6)) + "px";
  starHint.style.top = (y >= 6 ? y : box.bottom + 6) + "px";
}
const hideCharacter = () => starHint.remove();
document.addEventListener("close", hideCharacter, true);
document.addEventListener("focusout", hideCharacter);
document.addEventListener("pointerover", event => {
  if (event.pointerType === "mouse" && event.target.matches(".named-unit-star")) showCharacter(event.target);
});
document.addEventListener("pointerout", event => {
  if (event.pointerType === "mouse" && event.target.matches(".named-unit-star")) hideCharacter();
});
document.addEventListener("focusin", event => {
  if (event.target.matches(".named-unit-star")) showCharacter(event.target);
  else hideCharacter();
});
document.addEventListener("pointerdown", hideCharacter, true);
document.addEventListener("scroll", hideCharacter, true);
window.addEventListener("resize", hideCharacter);
document.addEventListener("keydown", event => {
  if (!event.target.matches(".named-unit-star")) return;
  if (event.key === "Escape" && starHint.isConnected) {
    event.preventDefault();
    event.stopImmediatePropagation();
    hideCharacter();
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    showCharacter(event.target);
  }
});
document.addEventListener("click", event => {
  if (!event.target.matches(".named-unit-star")) return;
  event.preventDefault();
  event.stopPropagation();
  showCharacter(event.target);
}, true);

const ruleKeywordClass = {
  "quickstrike": "keyword-hit", "pierce": "keyword-hit", "light immunity": "keyword-hit",
  rush: "keyword-rush",
  "anti-air": "keyword-hit",
  fragile: "keyword-hit",
  aerial: "keyword-hit",
  restless: "keyword-hit",
  "on deploy": "keyword-deploy",
  regenerate: "keyword-deploy",
  recycle: "keyword-deploy",
  drop: "keyword-deploy",
  drops: "keyword-deploy",
  auto: "keyword-deploy",
  "usable mana": "keyword-deploy",
  "on delete from hand": "keyword-hit",
  "+edelweiss": "keyword-hit",
  "+riki": "keyword-hit",
  "+shiori": "keyword-hit",
  "on hit": "keyword-hit",
  "on leave": "keyword-hit",
  "on thaw": "keyword-hit",
  "on hit workshop": "keyword-hit",
};
const formatCardRule = (definition, interactive = false) => definition.rule.split("\n").filter(line => interactive || !definition.requirements?.includes(line) || !line.endsWith("Attunement")).map((effect) => {
  if (definition.requirements?.includes(effect)) {
    const attune = effect.endsWith("Attunement");
    const hint = attune
      ? `You must be attuned to ${cardElements(definition).join(" and ")} to deploy this card. Paying extra mana cannot bypass this requirement.`
      : definition.id === "borrowed-salvation"
        ? "Choose an allied Unit that can enter Stasis. Stasis is paid before the response window and remains even if Borrowed Salvation is canceled."
        : "A Defeat on either field counts, including a token or Sacrifice. Remove, Delete and returning to hand do not count.";
    const label = `<span class="deploy-req" title="${escape(hint)}"><span aria-hidden="true">🔒</span>${attune ? mark(definition.element, { iconOnly: true }) : ""}<span>${escape(effect)}</span></span>`;
    return interactive ? `<details class="req-help"><summary>${label}</summary>${escape(hint)}</details>` : label;
  }
  if (interactive) return `<span class="rule-effect">${interactiveRule(effect,escape)}</span>`;
  const text = escape(effect).replace(/\+(?:Edelweiss|Riki|Shiori)|\b(Quickstrike|Pierce|Light Immunity|Anti-Air|Aerial|Fragile|Rush|Restless|Regenerate|Recycle|Drops?|Auto|Usable Mana|On Delete from hand|On deploy|On leave|On thaw|On hit(?: Workshop)?)\b/gi,
    (keyword) => `<strong class="${ruleKeywordClass[keyword.toLowerCase()]}">${keyword}</strong>`);
  return `<span class="rule-effect">${text}</span>`;
}).join(" ");

function cardExplanation(definition) {
  const notes = [];
  if (definition.guildReward) notes.push("🏅 Grand Commission reward only · One copy per deck." + (definition.unique ? " Unlock with an Honor or three victories." : ""));
  else if (definition.id==="chihiro") notes.push("Grand Commission only. One rival may carry her in stages 3–4 (50% per stage) or Randomizer stages 6–9 (33% per stage). Defeat that rival to recruit her.");
  else if (definition.commissionOnly) notes.push("Available only in The Grand Commission. Defeat a deck that carries this card to recruit it.");
  if (definition.exhaustMana || definition.deleteFromHand || definition.effect?.kind === "usableMana") {
    notes.push("Spend Usable Mana first. It expires at the end of this Deployment or Interrupt window. It never raises your Workshop capacity or uses your regular Interrupt.");
  }
  if (definition.exhaustMana) notes.push(`Use the mana panel to Exhaust ${definition.name} while it is ready and no longer New.`);
  if (definition.auto) notes.push("Auto Ward protects this Unit at the start of your first Deployment each turn.");
  if (definition.statusImmune) {
    notes.push("Ribbon prevents new statuses while attached. It does not cure existing statuses. It grants Ward 1 at the start of your first Deployment each turn. Exhaustion and attached effects still apply.");
  }
  if (definition.token) {
    notes.push("This Unit is created by an effect and disappears when it leaves the field.");
  } else if (definition.type === "Unit") {
    notes.push("A Unit stays on your field. Its ATK is combat damage and its HP is how much damage it can take.");
  } else if (definition.type === "Tactic") {
    notes.push("Deploy this Tactic during either Deployment phase. Your opponent can respond before it resolves.");
  } else if (definition.effect?.kind === "attach" && definition.effect.target==="anyUnit") {
    notes.push("Choose a Unit on either field. The attached Item goes to its owner’s discard when the Unit leaves.");
  } else if (definition.effect?.kind === "attach") {
    const bearer = definition.effect.target === "allyElementUnit" ? `${definition.effect.element} Unit` : "Unit";
    notes.push(`Choose an allied ${bearer} for this Item. Its bonus lasts while it is attached, and the Item goes to discard when that Unit leaves the field.`);
  } else {
    notes.push("This Item applies its effect, then goes to discard.");
  }
  if (definition.interrupt) {
    notes.push("You may also use this card in an Interrupt window by paying its mana cost and choosing a legal target.");
  }
  if (definition.effect?.token === "earthen-rampart") {
    notes.push("Cast Earth Wall during the Deployment or Pre-Block Interrupt to block with the Rampart this turn. By the Clash Interrupt, blocks are already locked.");
  }
  if (definition.blockWard) {
    notes.push("The Ward is granted as soon as you lock this Unit in as a blocker, before the Clash Interrupt.");
  }
  if (definition.hpBonus && !definition.healOnAttach) {
    notes.push(`The bearer’s current and maximum HP both increase by ${definition.hpBonus}. It keeps any damage it has already taken.`);
  }
  if (definition.requiresDefeat) {
    notes.push("A Defeat on either field counts, including a token or a Sacrificed Unit. Remove, Delete and returning a Unit to hand do not count.");
  }
  if (definition.requiresAttunement) {
    notes.push(`You must attune ${cardElements(definition).join(" and ")} before you can deploy this card.`);
  }
  if (definition.recycleCost !== undefined) {
    notes.push(`Use the Recycle button beneath the card art during either Deployment phase to Recycle it for ${definition.recycleCost} mana. Recycle works without attunement or a target and resolves immediately.`);
  }
  if (definition.onRecycle?.kind === "tokens") {
    const token = card(definition.onRecycle.token);
    notes.push(`After drawing, deploy ${token.name}, a ${token.attack}/${token.hp} ${token.element} Token Unit – ${token.subtype}. ${token.rule} If your field is full, you still discard and draw.`);
  }
  if (definition.effect?.kind === "protectWorkshop") {
    notes.push("The Brush checks your affinities before +Shiori. Full protection covers the rest of the current turn through your rival’s next turn, even if you deploy it during their turn.");
  } else if (definition.deploySacrifice) {
    notes.push("Pay the usual mana cost. You can also select two allied Units on the field to sacrifice and draw two cards. Frozen and Petrified Units cannot be sacrificed.");
  } else if (definition.enter?.kind === "attune") {
    notes.push("Choose an affinity you haven’t attuned yet. This is in addition to your turn’s Attune choice and doesn’t spend a Mana Boost.");
    if (definition.enter.draw) notes.push("Draw the card even if you already have all eight affinities.");
    if (definition.allAffinitySlimeAttack) notes.push("The bonus applies to all your Slimes as soon as you have all eight affinities, including ones you deploy later. It lasts while Shiori is on the field.");
  } else if (definition.onThaw) {
    notes.push("Number Five thaws when Freeze expires, Burn is applied, or Fire would damage it, unless an effect locks thawing. Choose a rival Unit when prompted. If the rival field is empty, draw a card immediately.");
  } else if (definition.effect?.kind === "icicleDisaster") {
    notes.push("The damage always applies. If you control a Unit named Edelweiss when this Tactic resolves, the surviving rival Units become Frozen through the end of your next turn.");
  } else if (definition.effect?.kind === "absoluteZero") {
    notes.push("This affects both fields, including Units and tokens that enter while the spell is active. Their normal On Deploy effects still resolve. Fire deals no damage to Frozen Units and cannot thaw them while Absolute Zero is active. The lock lifts at the start of your next turn.");
  } else if (definition.effect?.kind === "returnAllUnits") {
    notes.push("Both fields empty before On Leave effects resolve. Tokens vanish, and attached cards go to their owners’ discard piles.");
  } else if (definition.effect?.kind === "execute") {
    notes.push("Choose a Unit on either field. Execute checks for a Light Star Unit when it resolves. Defeating the target triggers When Defeated. Removing or Deleting it skips When Defeated, and all three outcomes trigger On Leave.");
  } else if (definition.effect?.kind === "shatter") {
    notes.push("Shatter checks the target when it resolves, after any response. Ward can absorb its damage, and a Frozen or Petrified Unit is Deleted even if it has Ward. You draw a card after either result. A Unit that is Deleted leaves play without being defeated.");
  } else if (definition.effect?.kind === "shatterstorm") {
    notes.push("Choose one Wind Blade and one Mega Tornado from your hand or discard. You can use one from each pile. Both cards leave the duel as soon as you deploy Shatterstorm, even if your rival cancels it.");
    notes.push("With Riki on your field, select any number of Units on either field before your rival can respond. On resolution, return the selected Units that are still present, then check which remaining Units are Frozen or Petrified. Ward can absorb the damage. Draw one card even if both fields are empty.");
  } else if (definition.enter?.kind === "freezeExhaustedOrDraw") {
    notes.push("Choose an Exhausted Unit on either side to Freeze, or choose to draw. If no Unit is Exhausted, draw a card.");
  } else if (definition.enter?.target === "optionalUnit") {
    notes.push("Choose a Unit already on either field, or choose Skip return. Returning an allied Unit gives you no card. A rival token vanishes when it leaves the field, and you still draw a card.");
  } else if (definition.enter?.kind === "ward" && definition.enter.target === "any") {
    notes.push("Choose a Unit already on either field or either Workshop. During Clash Interrupt, it gains Ward 1 when the Slime resolves, before combat damage. If an Interrupt answers the Slime, that answer resolves first and can remove the target before Ward is granted. Ward is consumed as it absorbs damage.");
  } else if (definition.enter?.kind === "ward" && definition.enter.target === "ally") {
    notes.push(`Choose an allied Unit already on the field or your Workshop. During Clash Interrupt, the target gains Ward ${definition.enter.amount} before combat damage. Ward is consumed as it absorbs damage.`);
  } else if (definition.enter?.kind === "randomOtherDamage") {
    notes.push("The target is chosen automatically from both Workshops and all other Units on either field. This Apprentice cannot hit itself.");
  } else if (definition.enter?.kind === "randomEnemyDamage" || definition.onLeave?.kind === "randomEnemyDamage") {
    notes.push("Each rival Unit and the rival Workshop is a possible random target. If the rival field is empty, the Workshop is hit.");
  } else if (definition.effect?.kind === "cancelOrRemove") {
    notes.push("Choose either to cancel a pending rival Tactic or Interrupt or to Remove a random rival Unit. Random selection happens when this card resolves.");
  } else if (definition.effect?.target === "enemyCombatUnit") {
    notes.push("The rival target must currently be attacking or blocking. A defeated blocker leaves its lane open.");
  } else if (definition.preventsCombat) {
    notes.push("Choose a Unit on either side. It can’t attack or block while Gravity Bind is attached. When the Unit leaves the field, Gravity Bind goes to its owner’s discard.");
  } else if (definition.onBearerLeaveDamage) {
    notes.push("Choose any Unit on either side. Its side takes the On Leave damage if it is defeated, sacrificed, Removed, or returned to hand. Ward can absorb this damage.");
  } else if (definition.effect?.kind === "windBlade") {
    notes.push("On an allied Unit, Wind Blade stays attached until that Unit leaves the field, then goes to your discard. On a rival Unit or the rival Workshop, it applies its damage and goes to your discard when it resolves.");
  } else if (definition.effect?.kind === "unblockable") {
    notes.push("Choose a Wind Unit on either field. During Clash Interrupt, Wind Walk cancels any block assigned to that Unit, so its attack hits the Workshop if it can still attack. The effect expires at the end of the current turn.");
  } else if (definition.unpreventable) {
    notes.push("Choose whether to draw, then choose any Unit or either Workshop, including your own. You can cancel the Tactic before it resolves. If the target leaves play or the Tactic is canceled, you skip the draw.");
    notes.push("The hit ignores Ward, Petrify, Emergency Barrier and Workshop protection. Those defenses stay available for later hits.");
  } else if (definition.effect?.kind === "boostAll") {
    notes.push("Only Units on your field when the Item resolves get the bonus. It stacks with other ATK bonuses.");
  } else if (definition.id === "mandatory-break") {
    notes.push("Choose whether to draw a card and select any Unit. Its Exhausted condition is checked when this Interrupt resolves. Restless prevents both Exhaustion and Sleep; the chosen draw still resolves when the target is legal.");
  } else if (definition.id === "midnight-elixir") {
    notes.push("Choose a mode and an allied or rival Unit without Dark Immunity. The first mode heals your Workshop even if damage is prevented, the target leaves play or gains Dark Immunity. Canceling the Item stops both effects.");
    notes.push("Quickstrike lasts through this turn and does not stack. Restless prevents Exhaustion. Exhausting an already Exhausted Unit does not put it to Sleep.");
  } else if (definition.id === "radiant-hourglass") {
    notes.push("Choose one Light Timepiece mode. The healing mode requires an allied Unit able to enter Stasis. The Blind mode applies Stasis instead if its rival target is already Blinded. Stasis from either mode lasts through the next End Step.");
  } else if (definition.id === "starlight-javelin") {
    notes.push("Target only a rival Unit or Workshop. Aerial Units are Deleted directly. If a Star Unit is on your field at resolution, the hit ignores damage prevention and Ward.");
  } else if (definition.id === "borrowed-salvation") {
    notes.push("Choose an eligible ally and pay Stasis before your opponent can respond. Stasis lasts through the next End Step. The healing resolves only if the Tactic resolves; Recycle can be used without an allied Unit.");
  } else if (definition.id === "theocracy-lightbearer") {
    notes.push("Choose a Blinded rival Unit or skip the effect. Stasis lasts through the next End Step.");
  } else if (definition.id === "sacred-hilt") {
    notes.push("The attached Unit gains the extra ATK when declared as a blocker. Noelle also gains one current and maximum HP while attached.");
  } else if (definition.id === "noelle-sanctis") {
    notes.push("After combat damage and defeat effects resolve, if Noelle actually blocked and survives, choose a rival Unit to deal 1 damage to.");
  } else if (definition.modes) {
    notes.push("Choose a mode before choosing a target. Damage can hit either Workshop or any Unit. Apply Soaked can only target a Unit.");
  } else if ((definition.effect ?? definition.enter)?.target === "any") {
    notes.push("Choose any Unit or either Workshop, including your own.");
  } else if (definition.enter?.kind === "velmiraSupport") {
    notes.push("Choose exactly one outcome on deployment: return one Unit from your discard, draw a card, or heal your Workshop by 1. Recovery is optional even if an eligible Unit exists.");
  } else if (definition.fallen === "returnSelfToHand") {
    notes.push("Return this card to your hand when it is Defeated by damage, a defeat effect or Sacrifice. You can deploy it again by paying its cost. Remove and Delete do not trigger this ability.");
  } else if (definition.onLeave?.kind === "returnSelfToDeck") {
    notes.push("Search your deck for any Unit on deployment. When Elu leaves the field, her own On Leave overrides the usual destination and shuffles her back into your deck.");
  } else if (definition.effect?.kind === "recover") {
    notes.push("Choose a Unit in your discard pile and put it back into your hand.");
  } else if (definition.onHit?.against === "Workshop") {
    notes.push("This effect triggers when this Unit deals at least 1 attack damage to the opposing Workshop after Ward.");
  }
  return notes;
}

function showCardDetails(id, specialArt, soaked, source) {
  const definition = card(id);
  if (!definition) return;
  cardDetailsTitle.innerHTML = cardName(definition);
  const terms = relatedMechanics(definition);
  const entry = catalogEntry(id);
  cardDetailsContent.innerHTML = `<div class="details-layout">
    <div class="details-portrait ${elementClass(definition.element)}">
      ${cardArt(definition, specialArt, soaked)}
      ${button("full-card-art", "View full card art", { value: id, specialArt, soaked })}
    </div>
    <div class="details-body">
      ${source ? liveStats(source,true) : ""}
      <div class="details-meta">${printedElements(definition)}${definition.token ? "" : `<span>${definition.cost} mana</span>`}
        ${entry ? `<span class="catalog-number">#${catalogNumber(entry.number)}</span>` : ""}
        <span>${escape(typeLine(definition))}</span>${identityBadges(definition, true)}
        ${definition.commissionOnly ? "<span>Grand Commission only</span>" : ""}
        ${definition.type === "Unit" ? `<span>${definition.attack} ATK / ${definition.hp} HP</span>` : ""}</div>
      ${recycleSources.has(id) ? `<p>Generated by recycling ${escape(recycleSources.get(id))}.</p>` : ""}
      ${definition.onRecycle?.kind === "tokens" ? button("card-details", "View " + card(definition.onRecycle.token).name, { value: definition.onRecycle.token }) : ""}
      <h3>Card effect</h3>
      <div class="details-rule">${definition.rule ? formatCardRule(definition, true) : "This Unit has no additional effect."}</div>
      ${definition.flavor ? `<p><em>“${escape(definition.flavor)}”</em></p>` : ""}
      <h3>How to use it</h3>
      ${cardExplanation(definition).map((note) => `<p>${escape(note)}</p>`).join("")}
      ${!definition.token && !definition.requiresAttunement ? '<p class="details-cost">' + (definition.element === ELEMENTLESS ? "Elementless cards always use their printed mana cost." : "The gem shows the printed cost. Each missing optional element increases this card’s Mana cost by 1.") + "</p>" : ""}
      ${definition.type === "Unit" && fieldAbilityList(definition).length
        ? `<h3>Field icons</h3><div class="field-legend">${fieldAbilityIcons(definition, true)}</div>` : ""}
    </div></div>
    ${terms.length ? `<section class="details-terms"><h3>Related rules</h3><dl>${terms.map(([term, meaning]) =>
      `<div><dt><details><summary>${escape(term)}</summary>${escape(meaning)}</details></dt></div>`).join("")}</dl></section>` : ""}`;
  if (source?.matches(".field-entry") && source.dataset.form === id) {
    const uid = Number(source.dataset.uid);
    const unit = game.players.flatMap(p => p.board).find(u => u.uid === uid);
    if (spriteRow(unit) >= 0) {
      const seat = viewer();
      const control = document.createElement("button");
      control.type = "button";
      control.className = "unit-view-control";
      control.textContent = localViews.active(seat,unit) ? "Show this unit as a card" : "Show this unit as a sprite";
      control.onclick = async () => {
        control.disabled = true;
        if (!localViews.active(seat,unit)) {
          const atlas = new Image();
          atlas.src = id === "wg" ? "./art/guard-field.webp" : "./art/flicker-field.webp";
          try { await atlas.decode(); }
          catch {
            control.textContent = "Sprite unavailable · Retry";
            control.disabled = false;
            return;
          }
        }
        if (!control.isConnected || !cardDetails.open) return;
        if (source.isConnected && seat === viewer() && !showingEffects) {
          const art = source.querySelector(".field-artwork");
          if (localViews.toggle(seat,unit)) {
            art.insertAdjacentHTML("beforeend",spriteMarkup(unit,artChapter()));
            art.querySelector(".unit-sprite").classList.add("switching-view");
          }
          else art.querySelector(".unit-sprite")?.remove();
        }
        cardDetails.close();
      };
      cardDetailsContent.querySelector(".details-body").prepend(control);
      if (!meleeMotion()) {
        const motion = document.createElement("button");
        motion.type = "button";
        motion.className = "unit-view-control";
        motion.textContent = "Enable melee movement for this session";
        motion.onclick = () => {
          enableMeleeMotion();
          motion.remove();
          if (localViews.active(seat,unit)) cardDetails.close();
          else control.click();
        };
        control.after(motion);
      }
    }
  }
  cardDetails.showModal();
  cardDetails.scrollTop = 0;
}

function showFullCardArt(id, specialArt, soaked) {
  const definition = card(id);
  if (!definition || !cardDetails.open || fullCardArt.open) return;
  fullArtTitle.textContent = definition.name;
  const weightedLabel = definition.artVariants?.find(variant => variant.id === specialArt)?.label;
  const label = `${soaked ? "Soaked " : ""}${weightedLabel ? weightedLabel + " artwork" : specialArt === "alternate-special" ? "Alternate Special artwork" : specialArt === "alternate" ? "Alternate artwork" : specialArt ? "Special artwork" : "Artwork"} for ${definition.name}`;
  const path = artPath(definition, specialArt, soaked);
  fullArtContent.innerHTML = ["apotheosis", "stray"].includes(definition.id) && path
    ? `<div role="img" aria-label="${escape(label)}">${definition.id === "stray" ? strayArt(path) : residentArt(path)}</div>` : path
    ? `<img src="${escape(path)}${definition.id === "draw-bow" ? "?v=portrait2" : ["astraeum-spark-adept", "astraeum-stormcaller"].includes(definition.id) ? "?v=1.5.12" : ""}" alt="${escape(label)}" onerror="${potionArtError(definition, "this.replaceWith(document.createTextNode('Artwork unavailable.'))")}">`
    : `<div role="img" aria-label="${escape(label)}" class="${elementClass(definition.element)}">${cardArt(definition)}</div>`;
  fullCardArt.showModal();
}

function printedElements(definition) {
  const list = elementCosts(null, definition);
  return list.length ? list.map(({element,mandatory}) =>
    '<span class="printed-element'+(mandatory?' required-element':'')+'" title="'+element+(mandatory?' required':'')+'">'+mark(element,{iconOnly:true})+'</span>').join("") : mark(ELEMENTLESS,{iconOnly:true});
}

function cardTop(definition) {
  const { cost, element, token } = definition;
  return `<span class="card-top">${token ? "" : `<span class="gem" aria-label="${cost} mana">${cost}</span>`}${printedElements(definition)}</span>`;
}

function cardText(definition) {
  return `<strong class="card-name">${cardName(definition)}</strong>
    <span class="card-type">${identityBadges(definition)}${escape(typeLine(definition))}</span>
    ${definition.rule ? `<span class="card-rule">${formatCardRule(definition)}</span>` : ""}
    ${definition.type === "Unit" ? `<span class="base-stats"><b>${definition.attack}</b> ATK <b>${definition.hp}</b> HP</span>` : ""}`;
}

// Include generated tokens when the player searches for their source card.
const recycleSources = new Map(cards.filter(c => c.onRecycle?.kind === "tokens")
  .map(c => [c.onRecycle.token, c.name]));

function galleryEntries() {
  const normalize = text => text.toLowerCase().replaceAll("’", "'").replace(/\s+/g, " ").trim();
  const query = normalize(gallery.query).replace(/^#/, "");
  // Start at a word boundary so Rush doesn't also match Brush.
  const matches = text => {
    const value = normalize(text);
    const start = value.indexOf(query);
    if (start < 0) return false;
    for (let i = start; i >= 0; i = value.indexOf(query, i + 1)) {
      if (!i || !/[\p{L}\p{N}]/u.test(value[i - 1])) return true;
    }
    return false;
  };
  const entries = cardCatalog.filter(({ definition, number }) => {
    if (gallery.tokensOnly && !definition.token) return false;
    if (gallery.gcOnly && !definition.commissionOnly) return false;
    if (gallery.type && definition.type !== gallery.type) return false;
    if (gallery.element && definition.element !== gallery.element) return false;
    if (!query) return true;
    if (/^\d+$/.test(query)) return catalogNumber(number) === query || String(number) === query;
    return [definition.name, recycleSources.get(definition.id), definition.rule,
      `${definition.commissionOnly ? "Grand Commission " : ""}${typeLabel(definition)} ${definition.subtype ?? ""} ${definition.identities?.join(" ") ?? ""}`
    ].some(text => text && matches(text));
  });
  const direction = gallery.order === "asc" ? 1 : -1;
  return entries.sort((a, b) => {
    if (gallery.sort === "number") return direction * (a.number - b.number);
    const left = a.definition[gallery.sort];
    const right = b.definition[gallery.sort];
    // Keep cards without the selected stat last in either direction.
    if (left == null || right == null) return Number(left == null) - Number(right == null);
    const comparison = gallery.sort === "type" ? left.localeCompare(right) : left - right;
    return direction * comparison || a.number - b.number;
  });
}

function galleryCards(entries) {
  if (!entries.length) return '<p class="muted gallery-empty">No matching cards.</p>';
  const grid = gallery.layout === "grid";
  return `<ul class="card-gallery-results ${grid ? "catalog" : "card-gallery-list"}">${entries.map(({ definition, number, date }) => {
    const numberTag = `<span class="catalog-number">#${catalogNumber(number)}${definition.guildReward ? " · GC 🏅" : definition.commissionOnly ? " · GC" : ""}</span>`;
    const created = `<time datetime="${date}">${catalogDate.format(new Date(date))}</time>`;
    return `<li><button type="button" class="${grid ? "catalog-card gallery-card" : "gallery-row"}" data-action="card-details"
      data-value="${escape(definition.id)}" aria-label="Details for ${escape(accessibleCardName(definition))}, card ${catalogNumber(number)}">
      ${grid ? `${cardArt(definition)}
        <span class="gallery-card-header">${numberTag}${cardTop(definition)}</span>
        <span class="gallery-card-copy">${cardText(definition)}${created}</span>`
        : `${numberTag}<span class="gallery-list-label"><strong>${cardName(definition)}</strong>
        <small>${identityBadges(definition)}${printedElements(definition)} ${escape(typeLine(definition))}${definition.token ? "" : ` · ${definition.cost} mana`}</small></span>${created}`}
    </button></li>`;
  }).join("")}</ul>`;
}

function renderGalleryResults() {
  const entries = galleryEntries();
  app.querySelector("#gallery-results").innerHTML = galleryCards(entries);
  app.querySelector("#gallery-count").textContent = `${entries.length} of ${cardCatalog.length} cards`;
}

function galleryView() {
  return `<section class="panel gallery-page" aria-labelledby="gallery-title">
    <header class="section-head gallery-heading">
      <h2 id="gallery-title">Card Gallery</h2>
      <div class="action-row" role="group" aria-label="Gallery layout">
        ${button("gallery-layout", "Grid", { value: "grid", pressed: gallery.layout === "grid", key: "gallery-grid" })}
        ${button("gallery-layout", "List", { value: "list", pressed: gallery.layout === "list", key: "gallery-list" })}
      </div>
    </header>
    <div class="filters gallery-filters">
      <label>Search cards<input type="search" id="gallery-search" value="${escape(gallery.query)}"
        placeholder="Name, #, type or effect" autocomplete="off" aria-controls="gallery-results"></label>
      <label>Affinity<select id="gallery-affinity" aria-controls="gallery-results">
        ${option("", "All affinities", gallery.element)}${affinityOptions.map((element) => option(element, element, gallery.element)).join("")}
      </select></label>
    </div>
    <div class="section-head">
      <label>Card Type<select id="gallery-type" aria-controls="gallery-results">
        ${option("", "All Types", gallery.type)}${CARD_TYPES.map(type => option(type, type + "s", gallery.type)).join("")}
      </select></label>
      <label>Sort by<select id="gallery-sort" aria-controls="gallery-results">
        ${option("number", "Card #", gallery.sort)}${option("type", "Type", gallery.sort)}
        ${option("attack", "ATK", gallery.sort)}${option("hp", "HP", gallery.sort)}${option("cost", "Cost", gallery.sort)}
      </select></label>
      <label>Order<select id="gallery-order" aria-controls="gallery-results">
        ${option("asc", "Ascending ↑", gallery.order)}${option("desc", "Descending ↓", gallery.order)}
      </select></label>
      <label class="interrupt-filter" title="Show only Grand Commission exclusives"><input id="gallery-gc" type="checkbox" aria-controls="gallery-results" ${gallery.gcOnly ? "checked" : ""}> GC only</label>
      <label class="interrupt-filter"><input id="gallery-tokens" type="checkbox" aria-controls="gallery-results" ${gallery.tokensOnly ? "checked" : ""}> Tokens only</label>
      <p id="gallery-count" class="muted" role="status"></p>
    </div>
    <div id="gallery-results"></div>
  </section>`;
}

function overview(ids) {
  const definitions = ids.map(card);
  const byElement = affinityOptions.map((element) => [element, definitions.filter((entry) => entry.element === element).length]);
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

function configurationPanel(side){
  const c=configs[side],used=configCost(c);
  return '<section class="config-card"><h3>'+ (side===0?(options.mode==="local"?"Workshop A":"Your Workshop"):(options.mode==="local"?"Workshop B":"Rival Workshop"))+'</h3><p><strong>'+ (20+c.reinforce)+' HP</strong> · '+used+'/4 CP used · '+c.modules.length+'/2 facilities</p><div class="config-controls">'+button("config-hp","− HP",{value:side+":-1",disabled:c.reinforce===0})+button("config-hp","+ HP",{value:side+":1",disabled:used===4})+button("config-reset","Reset",{value:side})+'</div><div class="config-modules">'+Object.entries(FACILITIES).map(([id,f])=>'<div class="config-module">'+button("config-toggle",(c.modules.includes(id)?"✓ ":"+ ")+f.name+" · "+f.cp+" CP",{value:side+":"+id,pressed:c.modules.includes(id),disabled:!c.modules.includes(id)&&(used+f.cp>4||c.modules.length===2)})+'<small>'+f.text+'</small></div>').join("")+'</div></section>';
}
function renderFacilityMenu(){
  const el=document.querySelector("#facility-menu");
  if(!game){el.innerHTML="";return;}
  const side=viewer(),p=game.players[side],allowed=isHuman()&&cover===null?facilityOptions(game,side):[];
  el.innerHTML='<h3>Workshop facilities</h3><p>Both configurations · '+game.players.map(x=>escape(x.name)+": "+x.maxHP+" HP · "+(x.config.modules.map(id=>FACILITIES[id].name).join(", ")||"No facilities")).join(" / ")+'</p>'+p.config.modules.map(id=>{
    const f=FACILITIES[id],choices=allowed.filter(o=>o.id===id);
    return '<div class="config-module"><strong>'+f.name+(id==="marionette"?" · Automatic":facilityReady(p,id)?" · Ready":" · Used")+'</strong><small>'+f.text+'</small>'+ (id==="observe"&&choices.length?'<p>Top: '+escape(card(p.deck[0].id).name)+' → '+escape(card(p.deck[1].id).name)+'</p>':"")+choices.map(o=>button("facility-use",id==="medical"?"Heal "+escape(card(p.board.find(u=>String(u.uid)===o.target).id).name):id==="observe"?(o.target==="swap"?"Reverse order":"Keep order"):"Activate",{value:id+":"+o.target})).join("")+'</div>';
  }).join("")+'<small>Active facilities can be used once per match during your own Deployment or Post-Attack Deployment. Emergency Barrier and Marionette Workshop trigger automatically.</small>';
}
const portraitSetup = matchMedia("(max-width: 760px) and (orientation: portrait)");
portraitSetup.addEventListener("change", () => {
  if (!app.querySelector(".battlefield-screen")) render();
});
let workshopSide = 0;
const deckLeads = {
  "barrier-elves":"elu-guild-assistant", "all-element":"astra-slime", "aelune-strategems":"aelune",
  rush:"aelune", riona:"riona", control:"edelweiss", reclaim:"evelyne", gart:"gart",
  "riki-edelweiss":"riki", "alchemist-trio":"celia-ivory-vanguard", "pure-dark":"evelyne",
  "ebb-flow":"shizuku", "eternal-winter":"ylva", "unmoving-hour":"mizuki","unbound-tempest":"vela","guiding-light":"noelle-sanctis",stormguard:"fenna",
  "scorched-earth":"mira-golden-howitzer", community:"apotheosis"
};
function deckFace(deck) {
  const id = deck.face || deckLeads[deck.id];
  if (deck.cards.includes(id)) return card(id);
  const list = deck.cards.map(card);
  return list.find(c=>c.named && c.art) ?? list.find(c=>c.type==="Unit" && c.art)
    ?? list.find(c=>c.art) ?? list[0];
}
function faceArt(c) {
  if (!c) return "";
  return c.art ? `<img alt="" src="${escape(c.art)}" draggable="false">` : cardArt(c);
}
function openShelf(trigger) {
  const slot = trigger.id;
  const faces = slot === "face";
  const lab = slot === "template";
  const current = faces ? draft.face || "" : lab ? draft.source : options[slot];
  const title = faces ? "Choose deck face" : lab ? "Load a list" : trigger.dataset.label;
  const dialog = document.createElement("dialog");
  dialog.className = "deck-shelf";
  dialog.setAttribute("aria-labelledby","shelf-title");
  const rows = faces ? [...new Set(draft.cards)].map(id=>({
    id, name:card(id).name, hero:card(id), meta:card(id).type, elements:[card(id).element]
  })) : decks().filter(d=>lab || validDeck(d.cards)).map(d=>({
    id:d.id, name:d.name, hero:deckFace(d), saved:custom.includes(d),
    meta:validDeck(d.cards) ? (custom.includes(d)?"Saved":"Starter")+" · "+d.cards.length+" cards" : "Needs edits",
    elements:overview(d.cards).byElement.filter(([,n])=>n).map(([e])=>e)
  }));
  if (faces || lab) rows.unshift({id:"",name:faces?"Automatic":"Empty deck",
    hero:faces?deckFace({...draft,face:null}):null,meta:faces?"Follow your deck list":"Start from scratch",elements:[]});
  dialog.innerHTML = `<header><h2 id="shelf-title">${escape(title)}</h2>
    <button type="button" aria-label="Close" data-close>×</button></header>
    <div class="shelf-tools"><input type="search" placeholder="${faces?"Search cards":"Search decks"}" aria-label="Search by name or element">
    ${!faces && custom.length ? '<button type="button" aria-pressed="false" data-saved>Saved</button>' : ""}</div>
    <div class="shelf-list"></div><p class="shelf-empty" hidden>No matches. Try another name or element.</p>`;
  const list=dialog.querySelector(".shelf-list"), search=dialog.querySelector("input");
  const saved=dialog.querySelector("[data-saved]");
  const filter=()=>{
    const query=search.value.trim().toLowerCase().replaceAll("’","'");
    const matches=rows.filter(r=>(saved?.ariaPressed!=="true" || r.saved) &&
      [r.name,faces ? "" : r.hero?.name,...r.elements].join(" ").toLowerCase().replaceAll("’","'").includes(query));
    dialog.querySelector(".shelf-empty").hidden=!!matches.length;
    list.innerHTML=matches.map(r=>`<button type="button" class="shelf-box" value="${escape(r.id)}" aria-pressed="${current===r.id}">
      <span class="shelf-art">${faceArt(r.hero)}</span>
      <span class="shelf-copy"><strong>${escape(r.name)}</strong><small>${r.meta}</small>
      <span class="shelf-elements">${r.elements.map(e=>mark(e,{iconOnly:true})).join("")}</span></span>
      <span aria-hidden="true" class="shelf-tick">${current===r.id?"✓":"›"}</span></button>`).join("");
    list.scrollTop=0;
  };
  search.oninput=filter;
  if(saved)saved.onclick=()=>{saved.ariaPressed=String(saved.ariaPressed!=="true");filter()};
  dialog.onclick=e=>{
    if(e.target.closest("[data-close]") || (e.target===dialog && !dialog.matches(":hover")))return dialog.close();
    const choice=e.target.closest(".shelf-box");
    if(!choice)return;
    if(faces)draft.face=choice.value;
    else if(lab)draft.source=choice.value;
    else options[slot]=choice.value;
    dialog.close();
    render();
    document.getElementById(slot)?.focus({preventScroll:true});
  };
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  filter();
  dialog.showModal();
  dialog.querySelector("[data-close]").focus({preventScroll:true});
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:"center"});
}

let previewFacility = "marionette";
function portraitWorkshop(side) {
  const config = configs[side];
  const free = 4 - configCost(config);
  const selected = FACILITIES[previewFacility];
  const installed = config.modules.includes(previewFacility);
  const full = config.modules.length >= 2;
  const blocked = !installed && (full || free < selected.cp);
  const action = installed ? "Remove facility" : full ? "Both slots full" :
    blocked ? "Need " + (selected.cp - free) + " more CP" : "Add facility · " + selected.cp + " CP";
  return `<section class="config-card">
    <div class="config-controls">
      <strong>♥ ${20 + config.reinforce} HP</strong>
      ${button("config-hp", "− HP", {value:side+":-1",disabled:!config.reinforce})}
      ${button("config-hp", "+ HP", {value:side+":1",disabled:!free})}
      ${button("config-reset", "Reset", {value:side})}
    </div>
    <h3>Facilities · ${config.modules.length}/2 <span>${free} CP left</span></h3>
    <div class="config-modules">${Object.entries(FACILITIES).map(([id,f]) => {
      const equipped = config.modules.includes(id);
      return button("preview-facility", `<span>${f.name}</span><b>${equipped ? "✓ " : ""}${f.cp} CP</b>`,
        {value:id,pressed:id===previewFacility,accessible:f.name+", "+f.cp+" CP"+(equipped?", equipped":"")});
    }).join("")}</div>
    <p class="facility-preview" aria-live="polite">${selected.text}</p>
    ${button("config-toggle",action,{primary:true,value:side+":"+previewFacility,disabled:blocked})}
  </section>`;
}

function workshopSheet() {
  const local = options.mode === "local";
  return `<dialog id="workshop-sheet" aria-labelledby="workshop-title">
    <header class="section-head"><h2 id="workshop-title">Workshop Configuration</h2>
      <form method="dialog"><button>Done</button></form></header>
    <label>Ruleset<select data-setting="format">${option("casual","Casual · any configuration",options.format)}${option("competitive","Competitive · spend all 4 CP",options.format)}</select></label>
    <div class="workshop-tabs">${configs.map((c,i) => button("workshop-tab",
      (local ? ["Workshop A","Workshop B"] : ["Yours","Rival"])[i]+" · "+configCost(c)+"/4 CP", {value:i,pressed:workshopSide===i})).join("")}</div>
    <div class="config-grid">${portraitWorkshop(workshopSide)}</div>
    ${configValid() ? "" : '<p class="deck-warning">Spend all 4 CP on each side to start.</p>'}
  </dialog>`;
}

function setupDeck(side, label, lists) {
  const deck = lists.find(d => d.id === options[side]) ?? lists[0];
  if (portraitSetup.matches) {
    const config = configs[side === "yours" ? 0 : 1];
    const elements = overview(deck.cards).byElement.filter(([,n]) => n);
    return `<section class="challenger ${side}">
      <label for="${side}">${label}</label>
      <label class="champion" for="${side}">${faceArt(deckFace(deck))}
        <strong><span>♥</span> ${20 + config.reinforce} HP</strong>
      </label>
      <button type="button" class="deck-picker" id="${side}" value="${escape(deck.id)}" data-action="shelf" data-label="${label}" aria-haspopup="dialog" aria-label="${label} · ${escape(deck.name)} · Change deck"><span>${escape(deck.name)}</span><b>Change deck ▾</b></button>
      <div class="affinities">${elements.map(([el]) => mark(el,{iconOnly:true})).join("")}</div>
      <small>${escape(deck.role ?? "Custom")} · ${deck.cards.length} cards</small>
      ${button("view-deck", "View Deck", {value:deck.id,accessible:`View Deck for ${label} · ${deck.name}`})}
    </section>`;
  }
  return `<section>
    <div class="section-head">
      <label for="${side}">${label}</label>
      ${button("view-deck", "View Deck", { value: deck.id, accessible: `View Deck for ${label} · ${deck.name}` })}
    </div>
    <button type="button" class="desk-deck" id="${side}" value="${escape(deck.id)}" data-action="shelf" data-label="${label}" aria-haspopup="dialog">
      <span class="shelf-art">${faceArt(deckFace(deck))}</span><span>${escape(deck.name)}</span><small>Change deck ▾</small></button>
    ${deckInfo(deck)}
  </section>`;
}

function setup() {
  const lists = decks().filter((deck) => validDeck(deck.cards));
  const needsEdits = custom.some((deck) => !validDeck(deck.cards));
  return `<section class="setup panel${portraitSetup.matches ? " duel-lobby" : ""}">
    <header class="section-head"><div><p class="eyebrow">Community Alpha 3.1 · Attunement Cycle</p><h2>Set up a match</h2></div>
      ${button("view", "Build a deck", { value: "builder" })}</header>
    <div class="setup-grid">
      ${setupDeck("yours", options.mode === "local" ? "Workshop A deck" : "Your deck", lists)}
      ${setupDeck("rival", options.mode === "local" ? "Workshop B deck" : "Rival deck", lists)}
    </div>
    ${needsEdits ? '<p class="deck-warning">Repair invalid decks in Deck Lab.</p>' : ""}
    ${portraitSetup.matches ? `
      <button class="open-workshops" type="button" data-action="workshops" aria-haspopup="dialog">
        <span>⚙ Workshops</span><small>${configValid() ? options.format === "competitive" ? "Competitive" : "Casual" : "Spend 4 CP per side"} ›</small>
      </button>${workshopSheet()}` : `<details class="workshop-config" open><summary><strong>Workshop Configuration</strong> · separate from your 21 cards</summary><label>Ruleset<select data-setting="format">${option("casual","Casual · any configuration",options.format)}${option("competitive","Competitive · spend all 4 CP",options.format)}</select></label><div class="config-grid">${configurationPanel(0)}${configurationPanel(1)}</div>${configValid()?"":'<p class="deck-warning">Both Workshops must allocate all 4 CP for competitive play.</p>'}</details>`}
    <div class="setup-options">
      <label>Mode<select data-setting="mode">${option("online","Private room · P2P",options.mode)}${option("solo", "Solo vs rival", options.mode)}${option("local", portraitSetup.matches ? "Pass & play" : "Pass and play", options.mode)}</select></label>
      <label>First turn<select data-setting="first">${option("0", options.mode === "solo" ? "You" : "Workshop A", options.first)}${option("1", options.mode === "solo" ? "Rival" : "Workshop B", options.first)}${option("random", "Random", options.first)}</select></label>
      <label>Decision clock<select data-setting="seconds">${option("0", "Untimed", options.seconds)}${option("20", portraitSetup.matches ? "20 sec" : "20 seconds", options.seconds)}${option("40", portraitSetup.matches ? "40 sec" : "40 seconds", options.seconds)}</select></label>
    </div>
    <div class="action-row">
      ${button("start-randomizer", "Randomizer Duel",{disabled:!configValid()})}
      ${button("start", options.mode==="online"?"Private room":"Start duel", { primary: true,disabled:!configValid() })}
    </div>
  </section>`;
}

function collection() {
  const query = draft.query.trim().toLowerCase();
  const counts = deckCounts(draft.cards);
  const filtered = cards.filter((definition) =>
    (!draft.element || definition.element === draft.element) &&
    (!draft.type || definition.type === draft.type) &&
    (!draft.interruptOnly || definition.interrupt) &&
    (!query || `${definition.name} ${typeLabel(definition)} ${definition.subtype ?? ""} ${definition.identities?.join(" ") ?? ""} ${definition.rule}`
      .replace(/\n/g, " ").toLowerCase().includes(query)));
  if (!filtered.length) return '<p class="muted">No cards match these filters.</p>';
  return filtered.map((definition) => {
    const count = counts.get(definition.id) ?? 0;
    const limit = copyLimit(definition.id);
    const atLimit = count >= limit;
    const deckFull = draft.cards.length >= DECK_SIZE;
    return `<article class="catalog-card ${elementClass(definition.element)}">
      ${cardTop(definition)}${cardArt(definition)}${cardText(definition)}
      <div class="catalog-actions">
        ${detailsButton(definition)}
        ${button("add", `${atLimit ? "At limit" : deckFull ? "Deck full" : "+ Add"} <small>${count}/${limit}</small>`,
          { value: definition.id, key: `add-${definition.id}`, accessible: `Add ${definition.name}`, disabled: atLimit || deckFull })}
      </div>
    </article>`;
  }).join("");
}

let labPane = "deck";
function deckLab() {
  const stats = overview(draft.cards);
  const counts = deckCounts(draft.cards);
  const sorted = [...counts].sort(([a], [b]) => card(a).cost - card(b).cost || card(a).name.localeCompare(card(b).name));
  const ready = validDeck(draft.cards) && draft.name.trim().length > 0;
  const overLimit = sorted.some(([id, count]) => count > copyLimit(id));
  const excess = draft.cards.length - DECK_SIZE;
  return `<div class="lab" data-pane="${labPane}">
    <nav class="lab-shortcuts" aria-label="Deck Lab shortcuts">
      <a href="#builder-deck">Deck list</a><a href="#card-collection">Collection</a>
      ${button("lab-pane", "Deck · "+draft.cards.length+"/"+DECK_SIZE, {value:"deck",pressed:labPane==="deck"})}
      ${button("lab-pane", "Collection", {value:"collection",pressed:labPane==="collection"})}
    </nav>
    <section class="panel builder-deck" id="builder-deck">
      <header class="section-head"><h2>Deck Lab</h2><strong>${draft.cards.length} / ${DECK_SIZE} cards</strong></header>
      <label for="template">Load a list<button type="button" id="template" data-action="shelf" aria-haspopup="dialog" value="${escape(draft.source)}">${escape(getDeck(draft.source)?.name ?? "Empty deck")} ▾</button></label>
      <div class="action-row">${button("load", "Load list")}</div>
      <div class="face-setting"><label>Deck name<input id="deck-name" maxlength="44" value="${escape(draft.name)}" autocomplete="off"></label>
      <button type="button" id="face" data-action="shelf" aria-haspopup="dialog" ${draft.cards.length?"":"disabled"} aria-label="Choose deck face · ${escape(deckFace(draft)?.name ?? 'Add a card first')}"><span class="shelf-art">${faceArt(deckFace(draft))}</span>Deck face</button></div>
      <p class="muted">Exactly ${DECK_SIZE} cards. Up to ${MAX_COPIES} copies of each card, or one for Unique cards. Mix any affinities.</p>
      ${excess > 0 ? `<p class="deck-warning">Remove ${excess} ${excess === 1 ? "card" : "cards"} to reach ${DECK_SIZE}.</p>` : ""}
      ${overLimit ? `<p class="deck-warning">Reduce each highlighted card to its copy limit to save and use the deck.</p>` : ""}
      <div class="type-totals">${stats.byType.map(([type, count]) => `<span>${count} ${type}${count === 1 ? "" : "s"}</span>`).join("")}
        <span>${stats.interrupts} with Interrupt</span></div>
      <div class="marks">${stats.byElement.filter(([, count]) => count).map(([element, count]) =>
        `<span class="element-count">${mark(element)} <b>${count}</b></span>`).join("")}</div>
      <div class="curve" aria-label="Printed mana curve">
        ${stats.counts.map((count, index) => `<div><b>${count}</b><span style="--bar:${Math.round(100 * count / Math.max(...stats.counts, 1))}%"></span><small>${index === 5 ? "5+" : index} mana</small></div>`).join("")}
      </div>
      <div class="deck-list">${teaching?editTip():""}${sorted.length ? sorted.map(([id, count]) => `<div class="deck-row${count > copyLimit(id) ? " over-limit" : ""}">
        ${mark(card(id).element, { iconOnly: true })} <button type="button" class="deck-card-name" data-action="card-details" data-value="${escape(id)}"
          aria-label="Details for ${escape(accessibleCardName(card(id)))}">${cardName(card(id))}</button><b>×${count}</b>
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
          ${affinityOptions.map((element) => option(element, element, draft.element)).join("")}</select>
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
  const saved = { id, face:draft.face || "", name: draft.name.trim(), cards: [...draft.cards] };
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
  teaching=false
  const deck = getDeck(source);
  draft = {
    ...draft, id: custom.some((item) => item.id === source) ? source : null,
    source, name: deck ? `${deck.name}${presets.includes(deck) ? " copy" : ""}` : "Workshop brew",
    face: deck ? (presets.includes(deck) ? deckFace(deck)?.id : deck.face) || "" : "",
    cards: deck ? [...deck.cards] : [],
  };
  notice = "";
}

function nameOf(side) {
  return game.players[side].name;
}

function heading() {
  if (game.phase === "interrupt") return interruptTitle(game.window);
  if(game.phase==="sound-depths"&&game.depths?.stray)return "Stray of the Abyss";if (game.phase === "sound-depths" && game.depths?.findPotion) return "René · Verdant Witch";
  if(game.phase==="sound-depths"&&game.depths?.searchUnit)return "Elu · Guild Registry";
  return phaseTitle[game.phase];
}

function turnProgress() {
  const own = game.active === viewer();
  const owner = mode === "local" ? (game.active ? "B · Turn" : "A · Turn")
    : own ? "Your turn" : "Rival turn";
  const label = game.turn ? `${owner} ${game.turn}` : "Setup";
  const remain = game.window?.lane !== "pre-block" || combatLanes(game).length > 0;
  const attacking = game.phase === "attack" &&
    (isHuman() ? input.attackers.length > 0 : eligibleAttackers(game).length > 0);
  return stripMarkup(label, own, escape(heading()), turnSteps(game, remain, attacking));
}

function boardTargetAttrs(key) {
  return `type="button" data-action="target" data-value="${key}" data-key="target-${key}" aria-pressed="${input.target === key || input.sourceUnit === key || (input.target?.startsWith("x") && input.target.endsWith("/"+key.slice(1))) || input.sacrifices.includes(key) || input.returns.includes(key)}"`;
}

function capacityBadge(player) {
  const n = player.loss || 0;
  const crystal = n
    ? '<path fill="#ff927e" d="M2 7 7 1h4L7 10l4-1-4 10zM14 2l5 6-9 12 5-14-4 1z"/>'
    : '<path fill="#74edcd" d="M2 7 7 1h7l5 6-9 13z"/><path fill="#ecfffb" d="M4 7 8 2h3L8 7z"/>';
  return `<span class="capacity-badge ${n?"fractured":"intact"}" role="img" aria-label="${n} broken Mana Capacity, ${n} Recovery Points">
    <svg viewBox="0 0 21 21" aria-hidden="true">${crystal}</svg>
    ${n?`<b>${n}</b> Broken`:"Intact"}
    <span class="recovery-stock"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.3" d="M4 9a6.5 6.5 0 1 1 1 5M1 5l3 5 5-3"/></svg><b>${n}</b> RP</span>
  </span>`;
}

function workshop(side, boardTargets, pendingTarget) {
  const player = game.players[side];
  const key = workshopKey(side);
  const health = Math.ceil(4 * player.hp / player.maxHP);
  const canTarget = boardTargets.has(key);
  return `<header data-health="${Math.max(0,health)}" style="--life:${Math.max(0,player.hp/player.maxHP*100)}%" class="workshop ${pendingTarget === key ? "interrupt-target" : ""} ${side === game.active && game.turn ? "turn-player" : ""}${canTarget ? " can-target" : ""}" data-battle-target="${key}">
    ${guildDrill() ? "" : capacityBadge(player)}
    <div class="workshop-title"><h3>${escape(player.name)}${guildDrill()&&side===1?` · ${player.mana} Mana`:""}</h3>
      <span class="workshop-hp" title="Maximum HP ${player.maxHP}; ${escape(player.config.modules.map(id=>FACILITIES[id].name+(facilityReady(player,id)?" (ready)":" (used)")).join(", ")||"No facilities")}" aria-label="${Math.max(0, player.hp)} of ${player.maxHP} HP">${Math.max(0, player.hp)}<small>/${player.maxHP}</small></span><i class="health-fill"></i></div>
    ${!canTarget ? `<button type="button" class="house-info" popovertarget="house-${side}" aria-label="Inspect ${escape(player.name)} · ${player.loss||0} broken Mana Capacity · ${player.loss||0} Recovery Points"></button>
    <div popover id="house-${side}" class="workshop-counts">
      <strong>${escape(player.name)} · Turn ${game.turn}</strong>
      <span>Hand ${player.hand.length} · Deck ${player.deck.length} · Face down ${player.faceDown?.length||0}</span>
      <span>Mana ${player.mana}/${player.capacity}${player.usableMana ? ' · '+player.usableMana+' temporary' : ''}</span>
      <span>Broken Mana Capacity <b>${player.loss||0}</b> · Recovery Points (RP) <b>${player.loss||0}</b></span>
      <span>Each broken Capacity gives 1 RP. Recovering it spends 1 RP.</span>
      <span>Recoveries this duel · This Workshop <b>${player.recoveredCapacityCount||0}</b> · Both Workshops <b>${game.manaRecoveries||0}</b></span>
      <span>${player.affinities.join(' · ') || 'No attuned elements'}</span>
      <span>${player.config.modules.map(id=>escape(FACILITIES[id].name)+(facilityReady(player,id)?" (ready)":" (used)")).join(", ")||"No facilities"}</span>
      <button type="button" data-browse="discard" data-side="${side}">Discard ${player.discard.length}</button>
      <button type="button" popovertarget="house-${side}" popovertargetaction="hide">Close</button>
    </div>` : ""}
    ${player.ward || player.protectedThroughTurn != null ? `<div class="workshop-protection">
      ${player.ward ? `<span>Ward ${player.ward}</span>` : ""}
      ${player.protectedThroughTurn != null ? `<span>Damage prevented through turn ${player.protectedThroughTurn}</span>` : ""}
    </div>` : ""}
    ${canTarget ? `<button class="workshop-target board-target" ${boardTargetAttrs(key)}
      aria-label="Target ${escape(targetLabel(game, key))}"></button>` : ""}
  </header>`;
}

function beforeBlocks() {
  return game.window?.lane === "pre-block" || game.thawResume === "block" || game.depths?.resume === "block";
}

function combatInProgress() {
  return beforeBlocks() || game.phase === "block" || game.window?.lane === "clash" || game.thawResume === "combat";
}

// Draw from the attacking slot to its assigned blocker or the defending HP bar.
function drawLanes(arena) {
  arena.querySelector(".lane-lines")?.remove();
  const attacks = [...arena.querySelectorAll("[data-strike]")];
  if (!attacks.length) return;
  const box = arena.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.classList.add("lane-lines");
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  const paths = [];
  for (const source of attacks) {
    const target = arena.querySelector(`[data-battle-target="${source.dataset.strike}"]`);
    if (!target) continue;
    const open = target.classList.contains("workshop");
    const from = source.getBoundingClientRect();
    const to = (open ? target.querySelector(".workshop-hp") : target).getBoundingClientRect();
    const dir = from.left < to.left ? 1 : -1;
    const x = from.left - box.left + from.width*(dir>0 ? .87 : .13);
    const y = from.top - box.top + from.height*.44;
    const endX = to.left - box.left + to.width*(open ? .5 : dir>0 ? .13 : .87);
    const endY = to.top - box.top + to.height*(open ? 1 : .43);
    const bend = Math.max(from.width*.16,Math.abs(endX-x)*.35);
    const d = `M${x} ${y} C${x+dir*bend} ${y}, ${open?endX:endX-dir*bend} ${open?endY+from.height*.35:endY}, ${endX} ${endY}`;
    paths.push(`<g class="${open?"direct":"guarded"}" data-lane="${source.dataset.lane}">
      <path d="${d}" class="lane-edge"/><path d="${d}" class="lane-ray"/>
      <circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>
      <path transform="translate(${endX} ${endY}) rotate(${open?-90:dir>0?0:180})" d="M1 0 -9 -5 -7 0 -9 5Z" fill="currentColor" stroke="#191223"/>
    </g>`);
  }
  svg.innerHTML=paths.join("");
  arena.append(svg);
}
const laneObserver = typeof ResizeObserver === "function" ? new ResizeObserver(entries => {
  for (const {target} of entries) if (target.isConnected) drawLanes(target);
}) : null;

function laneIndicator(lane, blocking, liveCombat) {
  if (beforeBlocks()) {
    return `<span class="combat-link attack-badge" title="Lane ${lane.number} · Attacking · Blocks pending">L${lane.number} ⚔️</span>`;
  }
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

function battlefield(side, lanes, boardTargets, { liveCombat, opposing = false, pendingTarget = game.window?.queue.slice(-1)[0]?.target }) {
  const player = game.players[side];
  const actorSide = actor(game);
  const attackable = game.phase === "attack" && isHuman() && side === actorSide ? eligibleAttackers(game) : [];
  const blockers = game.phase === "block" && isHuman() && !input.blocksConfirmed ? eligibleBlockers(game) : [];
  const selectedAttacker = blockableAttackers(game).find((unit) => unit.uid === input.lane);
  const blockable = selectedAttacker && side === actorSide ? blockers.filter((unit) => canBlockAttacker(unit, selectedAttacker)) : [];
  const effects = !opposing && !scripted() && isHuman() && cover===null && input.card===null
    ? fieldCues(game,side) : null;
  const tiles = formation(game, player.board, FIELD_LIMIT, opposing);
  const body = player.board.map((unit, index) => {
    const definition = card(unit.id);
    const key = unitKey(unit.uid);
    const canTarget = boardTargets.has(key);
    const lane = lanes.find(({ attacker, blocker }) => attacker === unit || blocker === unit);
    const attacking = (liveCombat && lane?.attacker === unit) || input.attackers.includes(unit.uid);
    const blocking = lane?.blocker === unit;
    const defending = liveCombat && blocking;
    const selectedLane = lane?.attacker.uid === input.lane;
    const action = blockers.length && lane?.attacker === unit && !unit.unblockable ? "lane" :
      blockable.includes(unit) ? "block-unit" : attackable.includes(unit) ? "attack-unit" : null;
    const pressed = action === "lane" ? selectedLane :
      action === "block-unit" ? blocking && selectedLane : attacking;
    const fresh = unit.fresh && !definition.rush && (!unit.exhausted || attacking);
    const badge = definition.rush ? ["💨", "Rush"] : fresh ? ["✨", "This is new"] : null;
    const statuses = [];
    const addStatus = (icon, label) => statuses.push({ icon, label });
    const timeIcon = { Slow: "🐌", Haste: "⏩", Stasis: "⏸️" }[unit.time];
    if (timeIcon) addStatus(timeIcon, unit.time);
    if (unit.mock) addStatus("🃏", "Mocking · Anti-Air · Restless");
    if (unit.original) addStatus("🪵", "Transformed");
    if (unit.hidden) addStatus("👻", "Hidden");
    if (unit.glitch) addStatus("👾", "Glitchy");
    if (unit.convert) addStatus("🫧", "Aqua Shield");
    if (hasQuickstrike(unit)) addStatus("⚡", "Quickstrike");
    if (unit.unblockable) addStatus("🏹", "Unblockable");
    if (unit.thawLocked || isFrozen(unit)) {
      addStatus("❄️", "Frozen");
      if (unit.thawLocked) addStatus("🔒", "Thaw locked");
    }
    if (unit.petrified) addStatus("🪨", "Petrified");
    if (unit.sleepTurns != null) addStatus("💤", "Sleeping");
    if (unit.burnTurns != null) addStatus("🔥", "Burning");
    if (unit.soaked) addStatus("💧", `Soaked ×${unit.soaked}`);
    if (unit.stunnedUntil != null) addStatus("💫", "Stunned");
    if (unit.confusedUntil != null) addStatus("🌀", "Confused");
    if (unit.blinded) addStatus("🙈", "Blinded");
    if (unit.cannotBlock && !unit.mock) addStatus("🚫", "Can’t block");
    if (unit.exhausted && !attacking) addStatus("⌛", "Exhausted");
    if (!definition.pierce && equippedPierce(unit)) addStatus("➤","Pierce while equipped");
    else if (unit.pierceThisTurn && !definition.pierce) addStatus("➤","Pierce until end of turn");
    if (unit.persistentThisTurn && !definition.persistent) addStatus("⚓","Persistent");
    if (unit.ward) addStatus("🛡️", `Ward ${unit.ward}`);
    if (definition.allAffinitySlimeAttack) addStatus("🌈", `${player.affinities.length}/${ELEMENTS.length} affinities`);
    const attachments = unit.items.map(({ id }) => {
      const attached = card(id);
      const bonus = id === "air-taser" ? "Anti-Air · Stun" :
        id === "hand-taser" ? (unit.time==="Haste"?"Haste":"Haste suppressed")+" · On Hit Unit" :
        id === "tidal-bind" ? (unit.time==="Stasis"?"Soaked and Stasis":"Soaked · Stasis suppressed") : attached.statusImmune ? "Status immune" : attached.preventsCombat ? "Can’t attack or block"
        : attached.hpBonus ? `+${attached.hpBonus} HP` : `+${attached.effect.amount} ATK`;
      const onLeave = attached.onBearerLeaveDamage ? " · On Leave" : "";
      const auto = bearerAutoEffect(attached, unit);
      const ward = auto?.kind === "selfWard" ? ` · Auto Ward ${auto.amount}` : "";
      const label = escape(`${attached.name} · ${bonus}${onLeave}${ward}`);
      return `<small title="${label}">${label}</small>`;
    }).join(" ");
    const attack = power(unit, game);
    const effectLabel=effects?.get(unit.uid);
    const targetName = `${accessibleCardName(definition)}, ${attack} ATK, ${unit.hp} HP${attacking ? ", Attacking" : defending ? ", Blocking" : ""}${statuses.length ? ", " + statuses.map(s => s.label).join(", ") : ""}, ${player.name}, slot ${index + 1}`;
    const controls = canTarget ? `${boardTargetAttrs(key)} aria-label="Target ${escape(targetName)}"` :
      action ? `type="button" data-action="${action}" data-value="${unit.uid}" data-key="unit-${unit.uid}" aria-pressed="${pressed}"` : `type="button" data-action="inspect-unit" data-value="${unit.uid}" data-key="unit-${unit.uid}"`;
    return `<div ${atTile(tiles[index])} data-uid="${unit.uid}" data-form="${unit.id}" ${liveCombat && lane && !blocking ? `data-strike="${lane.blocker ? unitKey(lane.blocker.uid) : workshopKey(other(side))}" data-lane="${lane.number}"` : game.phase === "attack" && attacking ? `data-strike="${workshopKey(other(side))}" data-lane="${input.attackers.indexOf(unit.uid)+1}"` : ""} data-time="${timeIcon ? unit.time : ""}" data-until="${unit.until ?? ""}" class="field-entry${unit.id==="apotheosis"?" glitch-frame":""}${pendingTarget === key ? " interrupt-target" : ""}${input.preview === unit.uid ? " is-inspected" : ""}" role="listitem" data-battle-target="${key}">
      <button ${effectLabel ? `aria-description="${effectLabel} available"` : ""} class="field-card ${elementClass(definition.element)}${attacking ? " is-attacking" : defending ? " is-blocking" : ""}${unit.exhausted && !attacking ? " is-exhausted" : ""}${canTarget ? " board-target" : ""}" ${controls} ${canTarget ? "" : `aria-label="${escape(targetName)}"`}>
        <span class="jewel-cost"><b>${definition.cost ?? 0}</b></span><span class="field-artwork">
          ${cardArt(definition, unitArt(unit), unit.soaked)}
          ${localViews.active(viewer(),unit) ? spriteMarkup(unit,artChapter()) : ""}
          <span class="field-badges">${printedElements(definition)}${identityBadges(definition)}${fieldAbilityIcons(definition)}</span>
        </span>
        <span class="field-name" title="${escape(accessibleCardName(definition))}">${cardName(definition)}</span>
        ${attachments ? `<span class="field-items">${attachments}</span>` : ""}
        ${effectLabel ? `<span class="field-ready" aria-hidden="true">${effectLabel}</span>` : ""}
        ${fresh ? '<span class="new-unit-glow" aria-hidden="true"></span>' : ""}
        <span class="field-stats">
          <i class="field-stack">
        ${attacking || lane ? `<span class="field-status">
          ${defending ? '<span class="block-badge" title="Blocking" aria-hidden="true">🛡️</span>' : ""}
          ${lane ? laneIndicator(lane, blocking, liveCombat) : attacking ? '<span class="attack-badge" title="Attacking" aria-hidden="true">⚔️</span>' : ""}
        </span>` : ""}
          ${statuses.length ? `<i class="unit-effects" aria-hidden="true">${statuses.map(({icon, label}) => `<span title="${escape(label)}">${icon}</span>`).join("")}</i>` : ""}
          </i>
          <span><b>${attack}</b> <span>ATK</span></span>
          <span><b>${unit.hp}</b> <span>HP</span></span>
        </span>
      </button>
      ${detailsButton(definition, unitArt(unit), unit.soaked)}
      ${badge ? `<button type="button" class="fresh-mark" aria-label="${badge[1]}" aria-describedby="fresh-${unit.uid}">${badge[0]}</button>
        <span class="fresh-tip" id="fresh-${unit.uid}" role="tooltip">${badge[1]}</span>` : ""}
    </div>`;
  }).join("");
  const emptySlots = tiles.slice(player.board.length).map(n =>
    `<div class="empty-slot" ${atTile(n)} role="listitem" aria-label="Empty slot"></div>`).join("");
  return `<section class="battle-side ${opposing ? "rival-side" : "viewer-side"}" aria-label="${escape(player.name)} battlefield">
    <div class="battlefield"><div class="slot-grid" role="list">${body}${emptySlots}</div></div>${workshop(side, boardTargets, pendingTarget)}
  </section>`;
}

function sealHint(s,free,opening) {
  if(opening) return s.element + (s.mandatory ? " required." : ".");
  const name=s.element+(s.broken?" (broken)":"");
  if(s.locked) return name+" required. Extra Mana cannot unlock this card.";
  if(s.extra) return name+(free?" missing. Free this turn.":" missing. Pay 1 extra Mana.");
  return name+(s.mandatory?" requirement met.":" active. No extra Mana.");
}

function handSeal(s,free,opening,price,locked) {
  const state=opening?"printed":s.locked?"blocked":s.active?"attuned":free?"waived":"extra";
  const hint=sealHint(s,free,opening)+(opening||locked?"":" Total: "+price+" Mana.");
  const tag=s.locked?"🔒":"";
  return '<span class="attune-state '+state+(s.mandatory?' required-element':'')+'" aria-hidden="true" title="'+escape(hint)+'">'+
    mark(s.element,{iconOnly:true})+(s.broken?'<i>🚫</i>':'')+(tag?'<b>'+tag+'</b>':'')+'</span>';
}

export function handSeals(seals,free,opening,price,locked) {
  if (!seals.length) return "";
  const extra = free || opening ? 0 : seals.filter(s=>s.extra).length;
  const icons = seals.map(s=>handSeal(s,free,opening,price,locked)).join("");
  const total = extra ? '<b class="extra-total" aria-hidden="true">+'+extra+'</b>' : "";
  return '<span class="element-seals">'+icons+total+'</span>';
}

let sealTimer;
function explainSeal(seal) {
  const panel=app.querySelector(".match-dialogue section");
  if(!panel) return;
  clearTimeout(sealTimer);
  document.querySelectorAll(".seal-tip").forEach(t=>t.remove());
  const tip=document.createElement("small");
  tip.className="seal-tip";
  tip.setAttribute("role","status");
  tip.textContent=seal.title;
  panel.append(tip);
  sealTimer=setTimeout(()=>tip.remove(),3200);
}

function hand(side, choices, step) {
  const player = game.players[side];
  const entries = deployableCards(player);
  const opening = game.phase === "mulligan";
  return `<section class="player-hand${entries.length > 6 ? " six-hand wide-hand" : entries.length === 6 ? " six-hand" : ""}" id="your-hand" aria-label="${escape(player.name)} hand">
    <header class="hand-label"><h3>Hand</h3><small>${player.hand.length}</small></header>
    <div class="hand-scroll" id="hand-cards" tabindex="0" aria-label="Face-down cards and hand">${entries.length ? entries.map((entry, index) => {
      const fan = Math.min(2, (index - (Math.min(entries.length,6)-1)/2) * (entries.length >= 6 ? .8 : 1));
      const free = player.faceDown?.includes(entry);
      const definition = card(entry.id);
      const choice = choices.find((item) => item.entry.uid === entry.uid);
      const active = isHuman() && (opening || Boolean(choice));
      const cue = active && !opening ? playCue(game,side,choice,step) : "";
      const picked = opening ? input.mulligan.includes(entry.uid) : input.card === entry.uid;
      const price = free ? 0 : opening ? definition.cost : manaCost(player, definition);
      const needsDefeat = definition.requiresDefeat && game.lastDefeatTurn !== game.turn;
      const seals = elementCosts(opening ? null : player, definition);
      const needsAttunement = seals.some(s => s.locked);
      const explanation = seals.map(s => sealHint(s,free,opening)).join(" ");
      const recycleLabel = choice?.canRecycle ? `Recycle for ${definition.recycleCost} mana` : "";
      const type = recycleLabel && !choice.targets.length ? recycleLabel
        : needsAttunement ? `Attune ${seals.filter(s=>s.locked).map(s=>s.element).join(" / ")} first` : needsDefeat ? "Needs a Defeat this turn" : typeLabel(definition);
      return `<div style="--tilt:${fan*4}deg;--lift:${fan*fan*.56}" data-uid="${entry.uid}" class="hand-entry${free ? " gambit-card" : ""}${input.preview === entry.uid ? " is-inspected" : ""}">
        <button type="button" data-id="${escape(entry.id)}" class="hand-card ${elementClass(definition.element)}${active ? "" : " inspect-only"}"
          ${cue ? `data-play-now="${cue}"` : ""} data-action="choose-card" data-value="${entry.uid}" data-key="card-${entry.uid}"
          ${cue ? `aria-description="${cue} now"` : ""} aria-label="${escape(accessibleCardName(definition))}, ${price} mana${explanation ? ", " + escape(explanation) : ""}${choice?.deleteCosts ? ", alternate cost available" : ""}${recycleLabel ? `, ${recycleLabel}` : needsAttunement || needsDefeat ? `, ${type}` : ""}" aria-pressed="${picked}">
          ${cardArt(definition, unitArt(entry))}
          ${cardTrim(definition,definition.cost,escape)}
          ${guildDrill()?`<span class="guild-stats">${definition.attack} / ${definition.hp}</span>`:""}
          ${cue ? `<span class="play-now" aria-hidden="true">${cue}</span>` : ""}
          ${handSeals(seals,free,opening,price,needsAttunement)}
          ${free ? '<span class="gambit-tag">Free this turn</span>' : ""}
        </button>${detailsButton(definition, unitArt(entry))}</div>`;
    }).join("") : '<p class="empty-hand">Your hand is empty.</p>'}</div>
    <button type="button" class="pile-button" data-pile="deck" data-browse="deck" data-side="${side}"><span>Deck <b>${player.deck.length}</b></span></button>
    <button type="button" class="pile-button" data-pile="discard" data-browse="discard" data-side="${side}"><span>Discard <b>${player.discard.length}</b></span></button>
    <div class="hand-paging">
      ${button("scroll-hand", "‹", { value: -1, accessible: "Scroll hand left" })}
      ${button("scroll-hand", "›", { value: 1, accessible: "Scroll hand right" })}
    </div>
  </section>`;
}

function recycleButton(chosen) {
  if (!chosen?.canRecycle) return "";
  const {entry,definition} = chosen;
  return button("recycle", `Recycle · ${definition.recycleCost} ◆`, {
    key: "preview-recycle-"+entry.uid, value: entry.uid,
    accessible: `Recycle ${definition.name} for ${definition.recycleCost} mana`
  }) + (fieldPlay(chosen) ? "" : button("cancel-play", "Cancel"));
}

function resources(side) {
  const player = game.players[side];
  const sources = isHuman() ? manaActions(game, side).filter(a => a.kind === "exhaust") : [];
  const facilities = isHuman() && cover === null ? facilityOptions(game, side) : [];
  const capacitor = facilities.some(f => f.id === "mana");
  const usable = player.usableMana ?? 0;
  const temporary = player.temporaryMana ?? 0;
  const attune = isHuman() && cover === null && game.phase === "attune";
  return `<section class="duel-resources" aria-label="${escape(player.name)} resources">
    <div class="mana-panel" title="${player.mana} available, including ${usable} Usable Mana and ${temporary} Capacitor mana">
      <strong>${player.mana}<small>/${player.capacity}</small></strong>
      ${usable || temporary ? `<span class="temporary">${[usable && "+" + usable + " temp", temporary && "+1 turn"].filter(Boolean).join(" · ")}</span>` : ""}
      <div class="mana-actions">
      ${sources.map(({uid, amount}) => {
        const source = card(player.board.find(unit => unit.uid === uid).id);
        return button("mana-action", `${source.name.split(" ").at(-1)} +${amount}`, {
          value: uid, key: `mana-${uid}`, accessible: `Exhaust ${source.name} for ${amount} Usable Mana`
        });
      }).join("")}
      ${capacitor ? button("facility-use", "Capacitor +1", {value:"mana:", accessible:"Activate Mana Capacitor +1 mana"})
        : facilities.length ? button("duel-menu", "Facilities") : ""}
      </div>
    </div>
    ${guildDrill()?`<div class="guild-mana">Mana<small>${MAX_MANA_BOOSTS-player.manaBoosts} boosts left</small></div>`:
    `<div class="affinity-rail" aria-label="Element attunement">${ELEMENTS.map(element=>{
      const ready = player.affinities.includes(element),broken=player.broken?.[element];
      const style = `affinity-state ${elementClass(element)}${ready ? " attuned" : ""}`;
      const icon = mark(element, { iconOnly: true }) + (broken ? '<span class="break-symbol" aria-hidden="true">🚫</span>' : ready ? '<span class="attuned-check">✓</span>' : "");
      if (attune) {
        const label = broken ? `${element} attunement broken` : ready ? `${element} already attuned` : `Attune ${element}`;
        return `<button type="button" class="${style}" data-action="attune" data-value="${element}"
          data-key="attune-${element}" aria-label="${label}" title="${label}" ${ready||broken ? "disabled" : ""}>${icon}</button>`;
      }
      return `<span class="${style}" title="${element}: ${broken ? "attunement broken" : ready ? "attuned" : "unattuned"}">${icon}</span>`;
    }).join("")}</div>
    ${attune ? "" : '<button class="affinity-info" type="button" popovertarget="house-'+side+'" aria-label="Show attunements"></button>'}`}
  </section>`;
}

function handActions(side = actor(game)) {
  if(game.requests?.length||mode==="online"&&side!==seat)return []
  const choices = playable(game, side);
  for (const action of manaActions(game, side)) {
    if (action.kind !== "delete") continue;
    const play = choices.find(option => option.entry.uid === action.uid);
    if (play) play.canDelete = true;
    else {
      const entry = game.players[side].hand.find(entry => entry.uid === action.uid);
      const definition = card(entry.id);
      choices.push({ entry, definition, cost: manaCost(game.players[side], definition), targets: [], canDelete: true });
    }
  }
  for (const entry of recyclable(game, side)) {
    const play = choices.find((option) => option.entry.uid === entry.uid);
    if (play) play.canRecycle = true;
    else {
      const definition = card(entry.id);
      choices.push({ entry, definition, cost: manaCost(game.players[side], definition), targets: [], canRecycle: true });
    }
  }
  return choices;
}

function selectedPlay(choices = handActions()) {
  const chosen = choices.find((item) => item.entry.uid === input.card);
  if (!chosen?.modes) return chosen;
  const selected = chosen.modes.find(({ id }) => id === input.cardMode);
  return { ...chosen, targets: selected?.targets ?? [], selectedMode: selected };
}

const isBoardTarget = (key) => /^[up]\d+$/.test(key);

function playReady(chosen) {
  return input.sacrifices.length
    ? input.sacrifices.length === chosen.definition.deploySacrifice?.count
    : chosen.canDeployNormally !== false && chosen.targets.includes(input.target);
}

function fieldPlay(chosen) {
  if(scripted()&&chosen)return true
  if (!chosen) return false;
  const keys = chosen.modes?.flatMap(m => m.targets) ?? chosen.targets;
  return keys.some(k => isBoardTarget(k) || k.startsWith("x")) ||
    Boolean(chosen.sacrifices?.length || chosen.returnTargets?.length);
}

function pairTargets(chosen) {
  const pairs = chosen?.targets.filter(k => k.startsWith("x")) ?? [];
  if (!pairs.length) return [];
  if (!input.sourceUnit) return pairs.map(k=>"u"+k.slice(1).split("/")[0]);
  return [input.sourceUnit, ...pairs.filter(k=>k.startsWith("x"+input.sourceUnit.slice(1)+"/"))
    .map(k=>"u"+k.split("/")[1])];
}

function fieldModes(chosen) {
  if (!fieldPlay(chosen)) return "";
  const modes = (chosen.modes ?? []).map(({id,label,targets}) =>
    button("card-mode", escape(label), {value:id,key:"card-mode-"+id,pressed:input.cardMode===id,disabled:!targets.length}));
  for (const key of chosen.targets.filter(k => k && !isBoardTarget(k) && !k.startsWith("x"))) {
    modes.push(button("target",escape(targetLabel(game,key,cardEffect(chosen.definition,chosen.selectedMode?.id))),
      {value:key,key:"target-"+key,pressed:input.target===key}));
  }
  return modes.length ? '<div class="field-modes" role="group" aria-label="Card mode">'+modes.join("")+'</div>' : "";
}

function availableElements(player) {
  return ELEMENTS.filter(e => !player.affinities.includes(e) && !player.broken?.[e]);
}

function playPopup(chosen) {
  const { definition, cost, targets, deleteCosts } = chosen;
  const { mana } = game.players[actor(game)];
  const canPayMana = mana >= cost;
  const ready = playReady(chosen);
  const deletesReady = deleteCosts?.every(({ choices }) => choices.some(({ uid }) => input.deletions.includes(uid)));
  const effect = cardEffect(definition, chosen.selectedMode?.id);
  const sacrificeCount = definition.deploySacrifice?.count ?? 0;
  const sacrificeTargets = chosen.sacrifices ?? [];
  const returnTargets = chosen.returnTargets ?? [];
  const boardTargets = [...targets.filter(isBoardTarget), ...sacrificeTargets, ...returnTargets];
  const requiresDiscard = effect?.target === "discardUnit";
  const oneClick = targets.length === 1 && targets[0] === "";
  const fireball = effect?.kind === "fireball";
  const caption = input.sacrifices.length || chosen.canDeployNormally === false ? "Sacrifice & Deploy"
    : deleteCosts ? `Pay ${cost} Mana & Deploy`
    : game.phase !== "interrupt" ? "Confirm Deploy"
    : effect?.kind === "usableMana" ? `Gain ${effect.amount} Usable Mana` : "Queue Interrupt";
  const targetButtons = targets.filter(Boolean).map((key) => {
    let label = targetLabel(game, key, effect);
    if (effect?.kind === "windBlade" || effect?.bonus) {
      const instruction = effectForTarget(game, actor(game), effect, key);
      label += instruction.kind === "attach" ? " · Attach +1 ATK" : ` · Deal ${instruction.amount} damage`;
    }
    return button("target", escape(label), { value: key, key: `target-${key}`, pressed: input.target === key });
  }).join("");
  return `<p class="popup-card"><strong>${escape(definition.name)}</strong>
      ${targets.length || chosen.modes ? `<span>${fireball ? `All mana · ${fireballDamage(mana - cost)} damage` : `${cost} mana`}</span>` : ""}</p>
    ${definition.rule ? `<p class="popup-rule">${formatCardRule(definition)}</p>` : ""}
    ${chosen.modes ? `<div class="popup-choices" role="group" aria-label="Card mode">${chosen.modes.map(({ id, label, targets }) =>
      button("card-mode", escape(label), { value: id, key: `card-mode-${id}`, pressed: input.cardMode === id, disabled: !targets.length })
    ).join("")}</div>` : ""}
    ${oneClick ? "" : requiresDiscard ? `<label>Choose a Unit from discard
      <select id="discard-target" data-key="discard-target">
        <option value="" disabled ${input.target === null ? "selected" : ""}>Choose a Unit</option>
        ${targets.map((key) => option(key, targetLabel(game, key, effect), input.target)).join("")}
      </select></label>` : targetButtons ? `<div class="popup-choices" role="group" aria-label="Targets and effects">${targetButtons}</div>` : ""}
    ${sacrificeTargets.length ? `<p>Select ${sacrificeCount} allies to sacrifice (${input.sacrifices.length}/${sacrificeCount}).</p>
      <div class="popup-choices" role="group" aria-label="Units to sacrifice">${sacrificeTargets.map((key) =>
        button("target", escape(targetLabel(game, key)), { value: key, key: `target-${key}`, pressed: input.sacrifices.includes(key),
          disabled: input.sacrifices.length >= sacrificeCount && !input.sacrifices.includes(key) })).join("")}</div>` : ""}
    ${deleteCosts ? `<p>Alternate cost · Choose one copy of each card to Delete.</p>
      ${deleteCosts.map(({ id, choices }) => `<div class="popup-choices" role="group" aria-label="${escape(card(id).name)} to Delete">${choices.map(({ uid, zone }) =>
        button("delete-cost", `${escape(card(id).name)} · ${zone === "hand" ? "Hand" : "Discard"}`, {
          value: uid, key: `delete-cost-${uid}`, pressed: input.deletions.includes(uid),
        })).join("")}</div>`).join("")}` : ""}
    ${returnTargets.length ? `<p>+Riki · Choose any Units to return (${input.returns.length} selected).</p>
      <div class="popup-choices" role="group" aria-label="Units to return">${returnTargets.map((key) =>
        button("target", escape(targetLabel(game, key, { target: "anyUnit" })), {
          value: key, key: `target-${key}`, pressed: input.returns.includes(key),
        })).join("")}</div>` : ""}
    <div class="popup-commands">
      ${chosen.canDelete ? button("mana-action", "Delete from hand · +1 mana", {
        value: chosen.entry.uid, key: "delete-mana", accessible: "Delete Elysra from hand for 1 Usable Mana"
      }) : ""}
      ${targets.length ? button("cast", caption, { primary: !deletesReady, disabled: !ready || !canPayMana, key: "confirm-cast" }) : ""}
      ${deleteCosts ? button("cast", "Delete Cards & Deploy (0 Mana)", {
        value: "delete", primary: Boolean(deletesReady), disabled: !ready || !deletesReady, key: "confirm-delete-cast",
      }) : ""}
      ${boardTargets.length ? button("target-on-board", "Choose on Battlefield", { key: "target-on-board" }) : ""}
      ${button("cancel-play", "Cancel Selection")}
    </div>`;
}

function openActionPopup(kind, trigger) {
  if (kind === "play" && fieldPlay(selectedPlay())) return;
  actionPopup = kind;
  popupTrigger = trigger;
  renderActionPopup();
}

function closeActionPopup() {
  actionPopup = null;
  if (battleAction.open) battleAction.close();
}

function renderActionPopup() {
  if (!actionPopup) return;
  const choices = game && isHuman() ? handActions() : [];
  if (cover !== null || !choices.length) {
    closeActionPopup();
    return;
  }
  const key = battleAction.open ? document.activeElement?.dataset.key : null;
  const chosen = selectedPlay(choices);
  if (fieldPlay(chosen)) {
    popupTrigger = null;
    closeActionPopup();
    return;
  }
  battleActionTitle.textContent = chosen?.canDelete ? (chosen.targets.length ? "Deploy or Delete" : "Delete from hand")
    : game.phase === "interrupt" ? (chosen?.definition.effect?.kind === "usableMana" ? "Mana action" : "Deploy Interrupt")
    : chosen?.canRecycle && chosen.targets.length === 0 ? "Recycle" : "Deploy";
  battleActionContent.innerHTML = chosen ? playPopup(chosen) : `<p>Tap or drag a card to deploy.</p>
    <div class="popup-choices">${choices.map(({ entry, definition, cost, deleteCosts, targets, canRecycle, canDelete }) => {
      let label = deleteCosts ? (cost <= game.players[actor(game)].mana ? `${cost} mana or Delete cards` : "0 mana · Delete cards") : `${cost} mana`;
      if (canDelete) label = targets.length ? `${label} or Delete for +1 mana` : "Delete for +1 mana";
      if (canRecycle) label = targets.length ? `${label} or Recycle` : `Recycle for ${definition.recycleCost} mana`;
      return button("choose-card", `${printedElements(definition)} ${escape(definition.name)} · ${label}`,
        { value: entry.uid, key: `popup-card-${entry.uid}` });
    }).join("")}</div>`;
  if (game.window && !game.window.earthPaused) {
    const notice = interruptNotice();
    const context = document.createElement("section");
    context.className = "interrupt-context" + (notice.hit ? " danger" : "");
    const queue = [...game.window.queue].reverse();
    context.innerHTML = notice.hit && queue.length === 1
      ? `<strong class="hit-summary">${escape(warningText(notice.hit))}</strong>`
      : `<strong>${escape(heading())} · ${escape(notice.priority)}</strong>
      ${notice.hit ? `<p class="hit-summary">${escape(warningText(notice.hit))} if you pass</p>` : ""}
      <p>${escape(notice.detail)}</p>
      ${queue.length ? `<p>Resolution order</p><ol aria-label="Pending cards in resolution order">${queue.map((move) =>
        `<li>${escape(pendingMessage(move))}</li>`).join("")}</ol>` : ""}`;
    battleActionContent.prepend(context);
  }
  battleAction.classList.toggle("interrupt-picker", game.phase === "interrupt");
  if (game.phase === "interrupt") positionInterruptPicker();
  if (!battleAction.open) battleAction.showModal();
  const keyed = key && [...battleActionContent.querySelectorAll("[data-key]")].find((control) => control.dataset.key === key && !control.disabled);
  (keyed || battleActionContent.querySelector("button:not(:disabled), select"))?.focus();
}

function positionInterruptPicker() {
  const arena = app.querySelector(".arena");
  if (!arena) return;
  const bounds = arena.getBoundingClientRect();
  const beside = bounds.left >= 240;
  battleAction.classList.toggle("beside-arena", beside);
  battleAction.style.setProperty("--picker-space", beside ? `${bounds.left}px` : `${bounds.bottom}px`);
}

window.addEventListener("resize", () => {
  if (battleAction.open && game?.phase === "interrupt") positionInterruptPicker();
});

function decisionClock() {
  return isHuman() && seconds && deadline !== null ? '<span id="clock" class="clock"></span>' : "";
}

const alertedMoves = new WeakSet();

function warningText(hit) {
  return `${hit.source} · ${hit.target} · ${damageText(hit)}`;
}

function damageText(hit) {
  return `${hit.damage} ${hit.unpreventable ? "unpreventable " : ""}damage${hit.lethal ? " · Lethal" : ""}`;
}

function queueText(queue) {
  return [...queue].reverse().map((move, index) =>
    `${index + 1}. ${card(move.entry.id).name}`).join("   /   ");
}

function interruptNotice() {
  const { actor: side, queue, lane } = game.window;
  const closes = passClosesWindow(game.window);
  const latest = queue[queue.length - 1];
  const canCounter = latest && (lane !== "tactic-response" || queue.length > 1);
  const priority = mode === "solo" && side === 0 ? "Your priority" : `${nameOf(side)} has priority`;
  const timing = lane === "clash" ? "Before combat damage"
    : lane === "after-damage" ? "After combat damage · Damage has resolved"
    : lane === "deployment" ? "Before attackers are declared"
    : lane === "pre-block" ? "Before blockers are declared"
    : lane === "post-deployment" ? "Before the turn ends"
    : `Before ${card(queue[0].entry.id).name} resolves`;
  const pass = latest ? "Pass & Resolve" : closes ? "Pass & Continue" : "Pass Priority";
  const next = latest ? "Passing resolves the newest card first."
    : closes ? "Passing closes this window."
    : `Passing gives ${nameOf(other(side))} a chance to Interrupt.`;
  return {
    priority, timing, pass, hit: isHuman() ? incomingDamage(game, side) : null,
    action: latest ? (canCounter ? "Counter with an Interrupt" : "Respond with an Interrupt") : "Lead with an Interrupt",
    detail: `${timing}. ${next}`,
  };
}


function arrangeDuelControls(root) {
  const table = root.querySelector(".sunset");
  if (!table) return;
  const dock = document.createElement("div");
  dock.className = "skill-dock";
  dock.setAttribute("role","group");
  dock.setAttribute("aria-label","Workshop skills");
  const icons = {"unit-ability":"✨","time-ability":"⏳","mana-action":"💧","facility-use":"🔋","duel-menu":"⚙️",recycle:"♻️",attune:"💎"};
  const skills = table.querySelectorAll(".action-buttons [data-action$='-ability'],.mana-actions button,[data-action=attune][data-value=recover],[data-action=recycle]");
  for (const item of skills) {
    const action = item.dataset.action;
    const label = action==="attune" ? "Recover +1 Mana Capacity" : item.getAttribute("aria-label") || item.textContent;
    item.title = label;
    item.setAttribute("aria-label",label);
    item.textContent = icons[action];
    dock.append(item);
  }
  if(dock.childElementCount) table.append(dock);
  const play = table.querySelector(".action-buttons");
  if (play) play.replaceWith(...play.children);
  const guide = root.querySelector(".coach:not(.match-dialogue) section");
  if (!guide) return;
  guide.querySelector("p[role=status]")?.remove();
  const instruction = table.querySelector(".phase-label p[role=status]");
  if (!instruction) return;
  if (instruction.textContent === guide.querySelector("span")?.textContent || scripted()) {
    instruction.remove();
  } else {
    guide.querySelector("strong").after(instruction);
  }
}

function actionButtons(play) {
  const options = abilities(game);
  const ability = button("unit-ability", "Ability", {disabled: !options.some(a => !timeAbility(a))});
  const time = button("time-ability", "Time", {disabled: !options.some(timeAbility), accessible: "Time Magic"});
  return `<div class="action-buttons">${ability}${play}${time}</div>`;
}

function actionPanel(chosen, boardTargets, lanes, choices) {
  const phase = game.phase;
  let title = phase === "over"
    ? game.winner === null ? "Draw" : game.winner === 0 && mode === "solo" ? "You win" : `${nameOf(game.winner)} wins`
    : heading();
  const notice = phase === "interrupt" && !game.window.earthPaused && cover === null ? interruptNotice() : null;
  const canChoose = isHuman() && cover === null;

  let prompt = "";
  let controls = "";
  if (phase === "over") {
    if (chapterMatch?.duel===game) {
      prompt="";
      controls=button("graduation-result",chapterMatch.n<7?"Continue":chapterMatch.final?"Epilogue":game.winner===0?"Talk to Gart":"Continue",{primary:true});
    } else if (inCommission()) {
      prompt = `Grand Commission · Duel ${round(run)} of ${stages(run)}`;
      controls = button("gc-result", game.winner === 0 ? "Claim cards" : game.winner === null ? "Rematch" : "Run summary", { primary: true });
    } else if(mode==="online"){
      prompt=game.votes?.[1-seat]?"Your rival wants a rematch.":""
      controls=button("rematch",game.votes?.[seat]?"Waiting…":"Rematch",{primary:true,disabled:!!game.votes?.[seat]})+button("restart","Leave")
    } else controls = button("restart", "New duel", { primary: true });
  } else if (cover !== null) {
    prompt = `Pass to ${nameOf(cover)}.`;
    controls = button("ready", "Ready", { primary: true }) + button("duel-menu", "Menu", { key: "open-duel-menu" });
  } else if (!canChoose) {
    prompt = notice ? `${notice.priority} · ${notice.timing}` : `${nameOf(actor(game))} is choosing.`;
  } else if(game.requests?.length){
    const request=game.requests[0]
    prompt=request.title;controls=button("resolve-choice","Choose",{primary:true})
  } else {
    switch (phase) {
      case "mulligan":
        prompt = input.mulligan.length ? `${input.mulligan.length} selected for replacement.` : "Select cards to replace, or keep your hand.";
        controls = button("mulligan", input.mulligan.length ? "Replace" : "Keep Hand", { primary: true });
        break;
      case "attune": {
        const player = game.players[actor(game)];
        const boost = manaBoostAmount(player);
        const allAttuned = !availableElements(player).length;
        prompt = allAttuned ? (boost ? "Choose Mana Boost or continue." : "Continue to Deployment.")
          : boost ? "Choose an available element or Mana Boost." : "Tap a gray element or use Auto.";
        if (player.boostBlocked) {
          const options = [player.loss && "recover capacity", !allAttuned && "attune an element"].filter(Boolean);
          prompt = "Mana Boost blocked. " + (options.length ? "Choose to " + options.join(" or ") + "." : "Continue to Deployment.");
        }
        controls = (player.loss&&player.capacity<12?button("attune","Recover +1",{value:"recover"}):"")+(boost ? button("attune", "Mana Boost", { value: "mana", accessible: `Mana Boost. Increase mana and capacity by 1. ${MAX_MANA_BOOSTS - player.manaBoosts} boosts left.` }) : "") +
          (allAttuned ? (player.boostBlocked && player.loss && player.capacity<12 ? "" : button("attune", "Continue to Deployment", { value: "skip", primary: true })) : !boost ? button("attune","Auto",{value:"auto",primary:true,accessible:"Auto · Attune a random available element"}) : "");
        break;
      }
      case "deploy":
      case "post-deploy":
        prompt = chosen?.returnTargets?.length ? `${input.returns.length} to return · Select Deploy to confirm.`
          : chosen && boardTargets.size && !playReady(chosen) ? "Choose a highlighted target."
          : chosen ? `${chosen.definition.name} selected.` : choices.length ? "Tap or drag a card to deploy." : manaActions(game).length ? "Use a mana action to gain Usable Mana." : "No cards can be deployed.";
        if (guildDrill()) {
          controls=button("deploy", game.turn===1 && game.players[0].hand.length ? "Select card" : "End Deploy", {primary:true})
          break
        }
        controls = actionButtons(button("choose-playable", "Deploy", { disabled: !choices.length, primary: Boolean(chosen), accessible: chosen ? "Deploy" : "Show playable cards", key: "choose-playable" })) +
          button("deploy", phase === "post-deploy" ? "End Turn" : "End Deploy", { primary: !chosen });
        break;
      case "interrupt":
        prompt = chosen && boardTargets.size && !playReady(chosen) ? "Choose a highlighted target."
          : `${notice.priority} · ${notice.timing}`;
        if (notice.hit) {
          const { damage, hp, amount, lethal } = notice.hit;
          title = `${lethal ? "Lethal hit" : "Incoming hit"} · ${hp} → ${Math.max(0, hp - damage)} HP`;
          if (!chosen) prompt = notice.hit.unpreventable ? "Cancel to stop the hit" :
            `${amount > damage ? (amount - damage) + " prevented · " : ""}Interrupt now or pass`;
        }
        controls = actionButtons(button("choose-playable", notice.action.startsWith("Counter") ? "Counter" : "Interrupt", {
          disabled: !choices.length, primary: true, accessible: notice.action, key: "choose-playable",
        })) + button("pass", notice.pass === "Pass Priority" ? "Pass" : notice.pass.replace("Continue","End"), { accessible: `${notice.pass}. ${notice.detail}` });
        break;
      case "attack":
        prompt = eligibleAttackers(game).length ? `Select ready Units · ${input.attackers.length} selected.` : "No ready Units can attack.";
        controls = button("attacks", input.attackers.length ? "Attack" : guildDrill() && eligibleAttackers(game).length ? "Select Unit" : "Skip Attack", { primary: true });
        break;
      case "block": {
        const lane = lanes.find(({ attacker }) => attacker.uid === input.lane);
        prompt = input.blocksConfirmed ? `${input.blocks.length} blockers confirmed.`
          : !blockableAttackers(game).length ? "The attackers can’t be blocked."
          : !eligibleBlockers(game).length ? "No ready Units to block."
          : lane?.blocker ? `Lane ${lane.number} · Tap the blocker again to clear.`
          : lane ? `Lane ${lane.number} · Tap a ready Unit.` : "Tap an attacker, then a blocker.";
        controls = input.blocksConfirmed
          ? button("confirm-blocks", "Edit Blockers", { value: "edit" }) + button("blocks", "Lock Combat", { primary: true })
          : button("confirm-blocks", "Confirm", { primary: true }) + button("blocks", "Lock Combat", { disabled: true });
        break;
      }
      case "sound-depths":
        if (game.depths.findPotion) {
          const choices = depthChoices(game);
          prompt = choices.length ? "Choose a Potion. The rest go to the bottom." : "No Potion found.";
          controls = game.players[actor(game)].deck.slice(0, game.depths.count).map(({ id, uid }) =>
            button("choose-depth-card", card(id).name, { value: uid, disabled: card(id).subtype !== "Potion" }) +
            button("card-details", "ⓘ", { value: id, accessible: `Details for ${card(id).name}` })
          ).join("");
          if (!choices.length) controls += button("choose-depth-card", "Put all on bottom", { value: "0" });
          break;
        }
        prompt = game.depths.searchUnit ? "Search your deck: choose a Unit to reveal and add to your hand." : game.depths.selected === undefined ? "Choose a card to put into your hand."
          : "Choose which card goes above the other on the bottom of your deck.";
        controls = depthChoices(game).map(({ id, uid }) =>
          button("choose-depth-card", accessibleCardName(card(id)), { value: uid, key: `depth-card-${uid}` }) +
          button("card-details", "ⓘ", { value: id, accessible: `Details for ${accessibleCardName(card(id))}` })
        ).join("");
        break;
      case "thaw":
        prompt = `${card(game.thaws[0].id).name} thawed. Tap a rival Unit to Freeze it and draw a card.`;
        break;
    }
  }
  if (canChoose && fieldPlay(chosen)) {
    const ready = playReady(chosen);
    const count = chosen.definition.deploySacrifice?.count;
    prompt = chosen.modes ? "" : pairTargets(chosen).length && !ready ? (input.sourceUnit ? "Tap the second Unit" : "Tap the first Unit") : chosen.returnTargets?.length ? `${input.returns.length} selected to return` :
      count ? `Sacrifice ${input.sacrifices.length}/${count} Units` :
      ready ? targetLabel(game,input.target,cardEffect(chosen.definition,chosen.selectedMode?.id)) : "Tap a highlighted target.";
    controls = (guildDrill() ? "" : button("cancel-play","Cancel")) + button("cast",
      phase==="interrupt" ? "Queue Interrupt" : input.sacrifices.length ? "Sacrifice" : scripted()&&chosen.entry.id==="wg" ? "Deploy Guard" : "Deploy",
      {key:"confirm-cast",primary:true,disabled:!ready || (!input.sacrifices.length && game.players[actor(game)].mana < chosen.cost)});
  }
  if(scripted()&&isHuman())prompt=""
  const hideTip = !chosen && phase === "deploy" && canChoose && choices.length;
  return `<section data-step="${phase}" class="battle-actions${notice ? " interrupt-notice" : ""}" aria-labelledby="phase-title">
    <div class="phase-strip">
      <div class="phase-label"><h2 class="${title.length>12?'extended':title.length>7?'compact':''}" id="phase-title" tabindex="-1">${escape(title)}</h2>
        ${prompt && !hideTip ? `<p role="status" title="${escape(prompt)}">${escape(prompt)}</p>` : ""}</div>
      ${fieldModes(chosen)}
      <div class="phase-commands"><div class="decision-controls${fieldPlay(chosen) ? " field-confirm" : ""}">${controls}</div>${decisionClock()}</div>
    </div>
  </section>`;
}

function pendingMessage(move) {
  return [card(move.entry.id).name, move.modeLabel, move.targetName].filter(Boolean).join(" · ");
}

function matchView(step) {
  if (cover !== null) {
    return `<div class="duel-layout battlefield-screen handoff-screen">
      ${actionPanel(null, new Set(), [], [])}
      <section class="handoff battlefield-frame"><h3>Pass to ${escape(nameOf(cover))}</h3><p>Choose Ready to reveal your hand.</p></section>
    </div>`;
  }
  const side = viewer();
  const choices = isHuman() ? handActions(side) : [];
  const chosen = selectedPlay(choices);
  const choosingThaw = game.phase === "thaw" && isHuman();
  const boardTargets = new Set(choosingThaw ? thawTargets(game)
    : [...(chosen?.sacrifices ?? []), ...(chosen?.returnTargets ?? []), ...pairTargets(chosen), ...(chosen?.targets.filter(isBoardTarget) ?? [])]);
  const assigning = game.phase === "block";
  const liveCombat = combatInProgress();
  const lanes = liveCombat ? combatPreview(game, assigning ? input.blocks : game.blocks) : game.lastClash;
  const pending = game.window?.queue.slice(-1)[0];
  const hit = isHuman() && pending && incomingDamage(game, side);
  const message = hit ? warningText(hit) : pending && game.window.queue.length > 1
    ? `Resolve · ${queueText(game.window.queue)}` : pending ? pendingMessage(pending) : effectSummary || game.log[0]?.text || "";

  return `<div class="duel-layout battlefield-screen sunset${guildDrill()?" guild-drill":""}${hit ? " incoming-hit" : ""}" data-phase="${game.phase}" data-turn="${game.turn}" data-priority="${isHuman()?"self":"rival"}" data-chosen="${Boolean(chosen)}" data-recycle="${Boolean(chosen?.canRecycle)}" data-targeting="${boardTargets.size>0}">
    ${guildDrill()?'<span class="guild-practice">Practice</span>':""}
    ${chapterMatch?.duel===game && game.phase!=="over" ? '<button type="button" class="tutorial-skip" data-action="restart" aria-label="Skip">Skip</button>' : ""}
    ${recycleButton(chosen)}
    <section class="arena battlefield-frame" id="battlefields" aria-label="Battlefield">
      ${turnProgress()}
      ${guildDrill() && step?.action==="attacks" && step.ids.length ? `<span class="guild-damage">${power(game.players[0].board[0],game)} damage</span>` : ""}
      <p class="arena-message" ${hit ? 'role="alert"' : ""} title="${escape(message)}">${escape(message)}</p>
      ${battlefield(side, lanes, boardTargets, { liveCombat })}
      ${battlefield(other(side), lanes, boardTargets, { liveCombat, opposing: true })}
    </section>
    ${actionPanel(chosen, boardTargets, lanes, choices)}
    ${hand(side, choices, step)}
    ${resources(side)}
    <section class="duel-tools battlefield-frame" aria-label="Duel controls">
      ${button("battle-log", "Log", { key: "open-battle-log", accessible: "Battle Log" })}
      ${button("duel-menu", "Menu", { key: "open-duel-menu" })}
    </section>
  </div>`;
}

import { mountLog } from "./report.mjs?v=matchlog1";
const updateBattleLog = mountLog(battleLog, () => game, () => mode, FACILITIES);

// Keep horizontal swipes native. Capture only after the pointer moves toward the board.
let handDrag;
let suppressDragClick = false;
function dragChoice(uid) {
  if(scripted())return null
  if (!game || view !== "duel" || !isHuman() || cover !== null || showingEffects ||
      (deadline !== null && Date.now() >= deadline) || document.querySelector("dialog[open]")) return;
  return playable(game).find(option => option.entry.uid === uid);
}

function dropZones(choice) {
  const zones = new Map();
  const keys = choice.modes ? choice.modes.flatMap(mode => mode.targets) : choice.targets;
  for (const zone of app.querySelectorAll(".arena [data-battle-target]")) {
    if (keys.includes(zone.dataset.battleTarget)) zones.set(zone, zone.dataset.battleTarget);
  }
  // A drop on our field starts the normal chooser for modes, costs and non-board targets.
  if (choice.definition.type === "Unit" || keys.some(key => !isBoardTarget(key)) ||
      choice.modes || choice.deleteCosts || choice.returnTargets) {
    zones.set(app.querySelector(".viewer-side .battlefield"), "");
  }
  return zones;
}

function zoneAt(event, zones) {
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  if (!hit) return;
  for (const zone of zones.keys()) if (zone.contains(hit)) return zone;
}

function clearDrag() {
  if (!handDrag) return;
  handDrag.line?.remove();
  handDrag.landing?.remove();
  const { source, ghost, zones, pointer } = handDrag;
  handDrag = null;
  ghost?.remove();
  source.classList.remove("drag-source");
  for (const zone of zones.keys()) zone.classList.remove("drop-zone", "drop-ready");
  if (source.hasPointerCapture(pointer)) source.releasePointerCapture(pointer);
}

document.addEventListener("pointerdown", event => {
  suppressDragClick = false;
  clearDrag();
  const source = event.target.closest(".hand-card");
  if (!source || event.target.closest(".attune-state,.named-unit-star") || !event.isPrimary || event.button !== 0) return;
  const uid = Number(source.dataset.value);
  const choice = dragChoice(uid);
  if (!choice) return;
  handDrag = { source, uid, pointer: event.pointerId, x: event.clientX, y: event.clientY,
    table: source.closest('.sunset'), portrait: choice.definition.type === "Unit" ? cardArt(choice.definition, unitArt(choice.entry)) : "",
    zones: dropZones(choice) };
});

document.addEventListener("pointermove", event => {
  const drag = handDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  if (!drag.source.isConnected || !event.buttons) return clearDrag();
  if (!drag.ghost) {
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 9) return;
    if (event.pointerType === "touch" && Math.abs(dx) > Math.abs(dy)) return clearDrag();
    drag.source.setPointerCapture(event.pointerId);
    suppressDragClick = true;
    const ghost = drag.source.cloneNode(true);
    ghost.inert = true;
    ghost.classList.add("drag-ghost");
    ghost.removeAttribute("data-action");
    ghost.style.width = Math.max(52, drag.source.offsetWidth) + "px";
    drag.ghost = ghost;
    drag.table.append(ghost);
    drag.source.classList.add("drag-source");
    for (const zone of drag.zones.keys()) zone.classList.add("drop-zone");
  }
  const hit = zoneAt(event, drag.zones);
  for (const zone of drag.zones.keys()) zone.classList.toggle("drop-ready", zone === hit);
  dragPreview(drag, hit, event);
});

document.addEventListener("pointerup", event => {
  const drag = handDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  clearDrag();
  if (!drag.ghost || !drag.source.isConnected) return;
  const choice = dragChoice(drag.uid);
  if (!choice) return;
  const zones = dropZones(choice);
  const zone = zoneAt(event, zones);
  if (!zone) return;
  const target = zones.get(zone);
  if (drag.portrait && !target) reserve(game, drag.uid, drag.tile);
  if (choice.modes || choice.sacrifices?.length || choice.returnTargets || choice.deleteCosts ||
      !choice.targets.includes(target) || (!target && choice.targets.length !== 1)) {
    selectHandCard(drag.uid);
    if (!battleAction.open && !fieldPlay(choice)) openActionPopup("play", "choose-playable");
    return;
  }
  advance(() => command("play", drag.uid, target));
});

document.addEventListener("click", event => {
  if (!suppressDragClick || !event.detail) return;
  suppressDragClick = false;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
document.addEventListener("dragstart", event => {
  if (event.target.closest(".hand-card")) event.preventDefault();
});
document.addEventListener("pointercancel", clearDrag);
document.addEventListener("lostpointercapture", event => {
  if (handDrag?.source === event.target) clearDrag();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && handDrag) {
    clearDrag();
    event.stopImmediatePropagation();
  }
});
window.addEventListener("blur", clearDrag);

function selectHandCard(uid) {
  if (!deployableCards(game.players[viewer()]).some((entry) => entry.uid === uid)) return;
  const choice = isHuman() ? handActions().find(({ entry }) => entry.uid === uid) : null;
  input.preview = uid;
  input.card = null;
  input.cardMode = null;
  input.sourceUnit = null;
  input.target = null;
  input.sacrifices = [];
  input.returns = [];
  input.deletions = [];
  if (isHuman() && game.phase === "mulligan") input.mulligan = toggle(input.mulligan, uid);
  else if (choice) {
    input.card = uid;
    const [onlyTarget] = choice.targets;
    input.target = choice.targets.length === 1 && !isBoardTarget(onlyTarget) && !onlyTarget.startsWith("x") ? onlyTarget : null;
  }
  render();
  if (choice?.canRecycle) {
    popupTrigger = null;
    closeActionPopup();
    app.querySelector(`[data-key="preview-recycle-${uid}"]`)?.focus({ preventScroll: true });
  } else if (choice && !fieldPlay(choice) && !battleAction.open) {
    openActionPopup("play", `card-${uid}`);
  }
}

let lastTurn = 0;
const fieldSnapshot = arena => new Map([...arena.querySelectorAll(".field-entry")].map(({dataset:d}) =>
  [d.battleTarget, {time: d.time + ":" + d.until, form: d.form}]));
function render({ focus = false, resetHand = false } = {}) {
  queueMicrotask(showCyclePopup)
  document.querySelector(".confirm-element[open]")?.close()
  clearLight()
  clearDrag();
  const step=scripted()?lessonStep(chapterMatch.n,game,input):null
  const page=scripted()?firstDay(chapterMatch,game,step):null
  const sheet = app.querySelector("#workshop-sheet[open]");
  const sheetScroll = sheet?.scrollTop;
  const scrollers = [...app.querySelectorAll("#catalog,.deck-list")].map(el => [el.id ? "#catalog" : "."+el.classList[0], el.scrollTop]);
  const oldUnits = app.querySelector(".arena .battle-side") ? fieldSnapshot(app) : null;
  const key = document.activeElement?.dataset.key;
  const oldHand = app.querySelector(".hand-scroll")?.childElementCount;
  const priorScroll = resetHand ? 0 : (app.querySelector(".hand-scroll")?.scrollLeft ?? 0);
  for (const tab of document.querySelectorAll('nav [data-action="view"]')) tab.setAttribute("aria-pressed", String(tab.dataset.value === view));
  const commissionTab = document.querySelector('.masthead [data-value="commission"]');
  commissionTab.disabled = !!game && !inCommission();
  commissionTab.title = commissionTab.disabled ? "Finish your current duel first" : "Solo roguelike";
  commissionTab.classList.toggle("has-run", !!run && !["lost","won"].includes(run.phase));
  if (view === "commission") {
    offers ??= starterOffers();
    app.innerHTML = commission.view(run, offers, unsaved);
    const opening = app.querySelector(".gc:has(.gc-start)");
    if (opening && portraitSetup.matches) {
      const help = document.createElement("details");
      help.className = "lobby-help";
      help.innerHTML = "<summary>How to play · Five duels</summary>";
      help.append(opening.querySelector(".gc-banner p:last-child"), opening.querySelector(".gc-hint"));
      opening.querySelector(".gc-banner").remove();
      opening.append(help);
    }
  } else app.innerHTML = view === "gallery" ? galleryView() : view === "builder" ? deckLab() : game ? matchView(scripted() ? (page ? null : step) : undefined) : setup();
  if (game && view === "duel" && cover === null && chapterMatch?.duel !== game) {
    showDialogue(app, game, viewer(), mode === "local");
  }
  if(chapterMatch?.duel===game && game){
    const human=isHuman(),pick=human?selectedPlay(handActions(viewer())):null
    coach(app,chapterMatch,game,input,human,pick,pick&&playReady(pick),game.phase==="attack"&&eligibleAttackers(game).length,page?.[1]??step?.text)
  }
  if (view === "duel" && game) arrangeDuelControls(app);
  if (view === "builder" && portraitSetup.matches) {
    const editor = app.querySelector(".builder-deck");
    const stats = document.createElement("details");
    stats.className = "lobby-help";
    stats.innerHTML = "<summary>Deck stats &amp; mana curve</summary>";
    stats.append(...editor.querySelectorAll(":scope > :is(.muted,.type-totals,.marks,.curve)"));
    editor.querySelector(".deck-list").before(stats);
  }
  if (sheet && app.querySelector("#workshop-sheet")) {
    const next = app.querySelector("#workshop-sheet");
    next.showModal();
    next.scrollTop = sheetScroll;
  }
  if (view === "gallery") renderGalleryResults();
  for (const [selector,top] of scrollers) {
    const region = app.querySelector(selector);
    if (region && top) region.scrollTop = top;
  }
  const rail = app.querySelector(".hand-scroll");
  if (rail) {
    rail.scrollLeft = priorScroll;
    if (oldHand !== rail.childElementCount) rail.classList.add("dealing");
  }
  if (rail?.closest(".wide-hand")) {
    const cards = [...rail.querySelectorAll(".hand-entry")];
    const curve = () => {
      const center = rail.scrollLeft + rail.clientWidth / 2;
      const offsets = cards.map(el => Math.max(-2, Math.min(2,
        (el.offsetLeft + el.offsetWidth / 2 - center) / (.15 * rail.clientWidth) * .8)));
      cards.forEach((el,i) => {
        el.style.setProperty("--tilt", offsets[i]*4+"deg");
        el.style.setProperty("--lift", offsets[i]**2*.56);
      });
    };
    rail.addEventListener("scroll",curve,{passive:true});
    curve();
  }
  if(teaching&&view==="builder"){const list=app.querySelector(".deck-list");if(list)list.scrollTop=0}
  laneObserver?.disconnect();
  const board = app.querySelector(".arena");
  if (!game || !game.turn) lastTurn = 0;
  if (board) {
    drawLanes(board);
    laneObserver?.observe(board);
    if (oldUnits) arrivals(board,oldUnits,effectAnnouncement);
    const move = game.window?.queue.at(-1);
    if (move && board.closest(".incoming-hit") && !alertedMoves.has(move)) {
      alertedMoves.add(move);
      playSound("danger");
      effectAnnouncement.textContent = board.querySelector(".arena-message").textContent + ". Interrupt now or pass.";
      const first = rail?.querySelector(".hand-card[data-play-now]");
      if (first) rail.scrollLeft += first.getBoundingClientRect().left - rail.getBoundingClientRect().left - 4;
    }
    if (game.turn > lastTurn) announceTurn(board,game.turn,nameOf(game.active),game.active === viewer());
    lastTurn = game.turn;
  }
  if (battleLog.open) updateBattleLog();
  renderActionPopup();
  if(scripted()){
    chapterMatch.paused=!!page
    if(!page)hint(app,step)
    spotlight(app,chapterMatch,game,step,page,()=>{render();scheduleRival()})
  }
  if(view==='duel'&&game&&mode==='solo'&&!scripted()&&game.phase!=='over'&&cover===null&&app.querySelector('.coach')){
    const pick=isHuman()?selectedPlay(handActions(viewer())):null
    askGart(app,game,input,pick,pick&&playReady(pick))
  }
  if (focus && !document.querySelector("dialog[open]")) {
    app.querySelector("#phase-title")?.focus({ preventScroll: true });
  }
  else if (key && !battleAction.open) {
    [...app.querySelectorAll("[data-key]")].find((item) => item.dataset.key === key)?.focus({ preventScroll: true });
  }
  paintClock();
}

function armClock() {
  deadline = seconds > 0 && isHuman() && cover === null ? Date.now() + seconds * 1000 : null;
}

function scheduleRival(delay = 230) {
  clearTimeout(aiTimer);
  if (view !== "duel" || !game || mode !== "solo" || actor(game) !== 1) return;
  if(chapterMatch?.paused)return
  aiTimer = setTimeout(() => advance(() => scripted()?rivalLesson(game):rivalStep(game)), chapterMatch?.n===1?1000:delay);
}

function recycleNotice(message) {
  const banner = app.querySelector(".arena-message");
  if (banner) banner.textContent = banner.title = message;
  effectAnnouncement.textContent = message;
}

async function moveRecycleCard(entry, origin, destination, pile, stage) {
  pile?.classList.add("recycle-pile-active");
  let flight;
  try {
    if (!origin || !destination || !Element.prototype.animate || typeof matchMedia !== "function" || (document.documentElement.classList.contains("guild-low") || matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      return;
    }
    const definition = card(entry.id);
    flight = document.createElement("div");
    flight.className = "recycle-flight";
    flight.dataset.stage = stage;
    flight.setAttribute("aria-hidden", "true");
    flight.innerHTML = `${cardArt(definition, unitArt(entry))}<strong>${escape(definition.name)}</strong>`;
    document.body.append(flight);
    const pose = (bounds, size, tilt) =>
      `translate(${bounds.x + bounds.width / 2}px, ${bounds.y + bounds.height / 2}px) translate(-50%, -50%) scale(${size}) rotate(${tilt}deg)`;
    await flight.animate([
      { transform: pose(origin, stage === "discard" ? 1 : .35, -7), opacity: .88 },
      { transform: pose(destination, stage === "discard" ? .3 : 1, stage === "discard" ? 10 : 0), opacity: 1 },
    ], { duration: stage === "discard" ? 280 : 320, easing: "cubic-bezier(.22,.7,.3,1)", fill: "both" }).finished;
  } finally {
    flight?.remove();
    pile?.classList.remove("recycle-pile-active");
  }
}

async function replayRecycle(side, discarded, drawn, fatigue) {
  const pile = (name) => app.querySelector(`[data-pile="${name}"][data-side="${side}"]`);
  const handCard = (entry) => app.querySelector(`[data-key="card-${entry.uid}"]`);
  const outgoing = handCard(discarded);
  const rail = outgoing?.closest(".hand-scroll")?.getBoundingClientRect();
  const handBounds = outgoing?.getBoundingClientRect();
  const visible = handBounds && rail && handBounds.right > rail.left && handBounds.left < rail.right;
  const origin = visible ? handBounds : rail;
  const discard = pile("discard");
  const discardMessage = `Dropped ${card(discarded.id).name}`;
  recycleNotice(`Recycling ${card(discarded.id).name}`);
  outgoing?.closest(".hand-entry")?.classList.add("recycle-in-transit");
  await moveRecycleCard(discarded, origin, discard?.getBoundingClientRect(), discard, "discard");

  if (!drawn) {
    const message = `${discardMessage} · Empty deck · Fatigue ${fatigue}`;
    recycleNotice(message);
    return message;
  }
  input = emptyInput();
  render();
  const incoming = handCard(drawn);
  const slot = incoming?.closest(".hand-entry");
  slot?.classList.add("recycle-in-transit");
  incoming?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  const deck = pile("deck");
  recycleNotice(`${discardMessage} · Drawing one card`);
  await moveRecycleCard(drawn, deck?.getBoundingClientRect(), incoming?.getBoundingClientRect(), deck, "draw");
  slot?.classList.remove("recycle-in-transit");
  const message = `${discardMessage} · Drew ${card(drawn.id).name}`;
  recycleNotice(message);
  return message;
}

// The rival has no visible hand rail. Give their draw public endpoints and
// render only card backs. The local player sees their actual draws in order.
async function showAttunement(arena, { side, element, amount, capacity }, viewerSide) {
  const rival = side !== viewerSide;
  const owner = mode === "local" ? nameOf(side) : rival ? "Rival" : "You";
  const action = element ? `${element} attuned` : `+${amount} Mana`;
  const detail = element ? "" : `Capacity now ${capacity}`;
  const layer = document.createElement("div");
  layer.className = "attune-cue";
  layer.dataset.owner = rival ? "rival" : "self";
  layer.innerHTML = `<div class="attune-banner">
    <div class="attune-orb affinity-state ${element ? elementClass(element) : "mana-rise"}">
      ${element ? mark(element, { iconOnly: true }) : "+" + amount}
    </div>
    <div><small>${escape(owner)}</small><strong>${action}</strong>${element ? "" : `<span>${detail}</span>`}</div>
  </div>`;
  arena.closest(".sunset").append(layer);
  try {
    effectAnnouncement.textContent = `${owner}. ${action}. ${detail}.`;
    if (rival) playSound("rivalChime");
    await new Promise(resolve => setTimeout(resolve, rival ? 1450 : 950));
  } finally {
    layer.remove();
  }
}

async function tidalDraw(arena, step, side) {
  const { recipient, count, missed } = step.tidal;
  const mine = recipient === side;
  const forced = mine && step.move.side !== side;
  const table = arena.closest(".sunset");
  const layer = document.createElement("div");
  layer.className = "tidal-draw";
  layer.dataset.recipient = mine ? "you" : "rival";
  layer.dataset.forced = String(forced);
  layer.setAttribute("aria-hidden", "true");
  const title = forced ? "Rival’s Tidal Insight" : "Tidal Insight";
  const result = (mine ? "You draw " : "Rival draws ") + count + (count === 1 ? " card" : " cards");
  const fatigue = missed ? ` · Fatigue ×${missed}` : "";
  layer.innerHTML = `<div class="tidal-banner"><small>${title}</small><strong>${result}${fatigue}</strong></div>
    ${mine ? "" : '<span class="tidal-deck">Rival deck</span><span class="tidal-hand">Rival hand</span>'}`;
  table.append(layer);
  try {
    effectAnnouncement.textContent = title + ". " + result + fatigue;
    playSound(forced || missed ? "danger" : "queue");
    const bounds = layer.getBoundingClientRect();
    const center = selector => {
      const rect = table.querySelector(selector).getBoundingClientRect();
      return [rect.left - bounds.left + rect.width / 2, rect.top - bounds.top + rect.height / 2];
    };
    const [x,y] = center(mine ? '[data-pile="deck"]' : ".tidal-deck");
    const [tx,ty] = center(mine ? ".hand-scroll" : ".tidal-hand");
    const reduced = (document.documentElement.classList.contains("guild-low") || matchMedia("(prefers-reduced-motion: reduce)").matches);
    for (let i = 0; i < count; i++) {
      const tile = document.createElement("div");
      tile.className = "tidal-card";
      const entry = step.tidal.faces?.[i];
      if (entry) {
        const def = card(entry.id);
        tile.innerHTML = `${cardArt(def, unitArt(entry))}<b>${escape(def.name)}</b>`;
      } else tile.textContent = "✦";
      const offset = i - (count - 1) / 2;
      const pose = (left, top, zoom, angle) =>
        `translate(${left}px,${top}px) translate(-50%,-50%) rotate(${angle}deg) scale(${zoom})`;
      const fan = pose(bounds.width * (.5 + offset * .255), bounds.height * .51, 1, offset * 7);
      tile.style.transform = fan;
      layer.append(tile);
      if (!reduced) tile.animate([
        { transform: pose(x,y,.35,-20), opacity: 0 },
        { transform: pose(x,y,.58,-12), opacity: 1, offset: .08, easing: "ease-out" },
        { transform: fan, opacity: 1, offset: .28 },
        { transform: fan, opacity: 1, offset: .76, easing: "ease-in" },
        { transform: pose(tx + offset * bounds.width * .09,ty,.45,offset * 8), opacity: 0 },
      ], { duration: 2120, delay: i * 145, easing: "linear", fill: "both" });
    }
    await new Promise(resolve => setTimeout(resolve, reduced || !count ? 1700 : 2500));
  } finally {
    layer.remove();
  }
}

// Only render a face on the owner's screen. A rival cue uses the public count alone.
async function gambitReveal(arena, owner, side) {
  const cards = game.players[owner].faceDown ?? [];
  const count = cards.length;
  if (!count) return;
  const mine = owner === side;
  const heading = mine ? "Your Fortune’s Gambit" : "Rival’s Fortune’s Gambit";
  const caption = count + (count === 1 ? " card" : " cards") + " face down";
  const panel = document.createElement("div");
  panel.className = "gambit-reveal";
  panel.dataset.source = mine ? "friendly" : "rival";
  panel.innerHTML = `<strong>${heading}</strong><div class="gambit-pair">${Array.from({length: count}, () =>
    '<div class="gambit-flip"><div class="gambit-back"><span>✦</span></div></div>').join("")}</div>
    <small>${caption} · Free this turn</small>`;
  effectAnnouncement.textContent = heading + ". " + caption + ". Free this turn.";
  playSound(mine ? "queue" : "danger");
  const done = showFieldCue(arena, panel, mine ? 2950 : 2050);
  if (mine) {
    await new Promise(resolve => setTimeout(resolve, 720));
    panel.querySelectorAll(".gambit-flip").forEach((slot, index) => {
      const entry = cards[index];
      const definition = card(entry.id);
      slot.insertAdjacentHTML("beforeend", `<div class="gambit-front">${cardArt(definition, unitArt(entry))}
        <b>${escape(definition.name)}</b></div>`);
    });
    panel.classList.add("revealed");
    panel.querySelector("small").textContent = "Only you can see these · Free this turn";
    effectAnnouncement.textContent = cards.map(entry => card(entry.id).name).join(". ") + ". Free this turn.";
    playSound("ward");
  }
  await done;
}

// Show a non-Unit once as it is committed. A later response or resolution
// uses the existing target effects, with a separate notice if it was stopped.
function cardReveal(arena, step, side) {
  const { move, stage, reveal, hitPreview } = step;
  if (!move) return;
  const definition = card(move.entry.id);
  const stopped = stage === "Canceled" || stage === "Target lost";
  if (stage !== "Deployed" && (definition.type === "Unit" || (!reveal && !stopped))) return;
  const panel = document.createElement("div");
  panel.className = "field-card-reveal " + elementClass(definition.element);
  panel.dataset.card = definition.id;
  panel.dataset.source = side === move.side ? "friendly" : "rival";
  const owner = nameOf(move.side);
  const art = cardArt(definition, unitArt(move.entry));
  if (stopped) {
    panel.classList.add("stopped");
    panel.innerHTML = `${art}<div><small>${escape(stage)}</small><strong>${escape(definition.name)}</strong></div>`;
    return showFieldCue(arena, panel, 1180);
  }
  const kind = cardEffect(definition, move.mode)?.kind;
  let detail = definition.rule.split("\n")[definition.requirements?.length ?? 0] ?? definition.name;
  if (kind === "drawForPlayer" && move.side !== side && move.target === workshopKey(side)) {
    detail = "Rival targets you · You draw 3 cards if this resolves.";
    panel.classList.add("tidal-warning");
    playSound("danger");
  } else if (definition.unpreventable) {
    detail = `${hitPreview ? damageText(hitPreview) : "1 unpreventable damage"} · ${move.modeLabel}`;
    panel.classList.add("damage");
  } else if (hitPreview) {
    detail = damageText(hitPreview);
    panel.classList.add("damage");
  } else if (kind === "cancelOrRemove") detail = "";
  else if (kind === "mandatoryBreak") detail = `Exhaust or apply Sleep · ${move.modeLabel}`;
  else if (move.modeLabel) detail = move.modeLabel;
  else if (kind === "usableMana") detail = `+${definition.effect.amount} Usable Mana`;
  else if (kind === "shatter") detail = "Delete a Frozen or Petrified Unit, otherwise deal 1 damage. Draw a card.";
  else if (kind === "shatterstorm") detail = "Delete Frozen and Petrified Units. Deal 1 to all others. Draw a card.";
  else if (kind === "windBlade") detail = "Attach to the allied Unit for +1 ATK.";
  else if (kind === "radiantBarrier") detail = "Blind a rival Unit. Its allied blocker, if any, gains Ward 1 this turn.";
  else if (kind === "soundDepths") detail = "Pick one of the top three cards. Put the rest on the bottom.";
  else if (definition.statusImmune) detail = "Auto Ward 1 · Blocks new statuses. Existing statuses remain.";
  else if (definition.effect?.cleanse) {
    const { amount, afterHeal } = definition.effect;
    const bonus = afterHeal.kind === "ward" ? "Ward 2" : afterHeal.kind === "draw" ? "Draw 1" : "+"+afterHeal.amount+" ATK";
    detail = `Heal ${amount} · ${bonus} · Remove 1 random unprotected status.`;
  }
  else if (kind === "tokens") {
    const token = card(definition.effect.token ?? "clay");
    detail = `Deploy ${definition.effect.amount} × ${token.name} (${token.attack}/${token.hp})`;
  } else if (detail.length > 95) detail = detail.split(". ")[0] + ".";
  const timing = stage === "Interrupt queued" ? "Interrupt" : stage === "Resolved" ? "Mana action" : "Deployment";
  const info = [definition.type, timing].join(" · ");
  panel.innerHTML = `<small class="reveal-owner">${escape(owner)}</small>
    <div class="reveal-art">${art}${mark(definition.element, {iconOnly:true})}</div>
    <div class="reveal-text"><small>${escape(info)}</small>
      <strong>${escape(definition.name)}</strong>
      ${detail ? `<span>${escape(detail)}</span>` : ""}
    </div>
    ${move.targetName ? `<b class="reveal-target">${escape(move.targetName)}</b>` : ""}`;
  effectAnnouncement.textContent = [owner, info, definition.name, detail, move.targetName].filter(Boolean).join(". ");
  return showFieldCue(arena, panel, stage === "Deployed" ? 950 : detail.length > 56 ? 2150 : 1680);
}

function command(op,...args){
  if(chapterMatch?.paused)return false
  if(scripted()&&!validMove(lessonStep(chapterMatch.n,game,input),op,args))return false
  if(mode==="online"&&seat){room.send(op,args);return false}
  return applyMove(game,op,args)
}
const engineQueue = [];
let engineTimer;
function resetEngine() {
  localViews.reset();
  clearTimeout(engineTimer);
  engineTimer = undefined;
  engineQueue.length = 0;
  document.querySelector(".ap-os")?.remove();
  systemNotice.seq = systemNotice.backup = undefined;
}
function showEngineEvent() {
  const event = engineQueue.shift();
  if (!event) return;
  const panel = document.createElement("section");
  panel.className = "ap-os";
  panel.dataset.tier = event.tier;
  panel.dataset.effect = event.tier === 3 ? "delete" :
    /RESTORED|RECOVERY|ACCESS DENIED/.test(event.label) ? "restore" : "scan";
  panel.setAttribute("role", "status");
  for (const [tag, value] of [["header","APOTHEOSIS ENGINE  //  GLITCHY"], ["b",event.label],
    ["strong",event.result], ["small",event.text.split(" · "+event.label)[0]]]) {
    const line = document.createElement(tag);
    line.textContent = value;
    panel.append(line);
  }
  document.body.append(panel);
  engineTimer = setTimeout(() => {
    panel.remove();
    engineTimer = undefined;
    showEngineEvent();
  }, Math.max(3200, event.result.length * 55));
}
function systemNotice() {
  const diag = game.diagnostics;
  for (const event of diag?.events || []) {
    if (event.seq > (systemNotice.seq || 0)) engineQueue.push(event);
  }
  systemNotice.seq = diag?.seq;
  if (game.backup && game.backup !== systemNotice.backup) {
    engineQueue.push({tier:2,label:"ACCESS DENIED",text:"ERROR 0x00000005 · SYSTEM RESTORED",
      result:"Backup restored. Apotheosis was shuffled into its owner’s Deck."});
  }
  systemNotice.backup = game.backup;
  if (!engineTimer) showEngineEvent();
}
function pick(title,choices,action){
 const dlg=document.createElement("dialog"),h=document.createElement("h3")
 dlg.className="room-dialog";h.textContent=title;dlg.append(h)
 const state=game
 for(const c of choices){
  const b=document.createElement("button");b.textContent=c.label
  b.onclick=()=>{dlg.close();if(state===game&&isHuman())action(c.id)}
  dlg.append(b)
 }
 dlg.onclose=()=>dlg.remove();document.body.append(dlg);dlg.showModal()
 return dlg
}
function confirmChoice(title,action){
 return pick(title,[{id:1,label:"Yes"},{id:0,label:"No"}],id=>{if(id)action();else render()})
}
function confirmElement(value){
 const turn=game.turn,side=actor(game)
 const auto=value==="auto"
 const dlg=confirmChoice(auto?"Add a random element?":"Confirm Attunement to "+value+"?",()=>{
  if(game.phase!=="attune"||turn!==game.turn||actor(game)!==side||game.requests?.length)return
  if(deadline!==null&&Date.now()>=deadline){expireDecision();return}
  const pool=availableElements(game.players[side])
  const element=auto?pool[Math.floor(Math.random()*pool.length)]:value
  if(pool.includes(element))advance(()=>command("attune",element))
 })
 dlg.classList.add("confirm-element")
 dlg.setAttribute("aria-label",dlg.querySelector("h3").textContent)
 const detail=document.createElement("p")
 const player=game.players[side]
 const addition=auto?"one random element":value
 detail.textContent="Add "+addition+" to your Workshop. This ends your Attunement step. "+
  (player.affinities.length?"Your other elements stay. ":"")+
  "Mana Capacity stays at "+player.capacity+"."
 dlg.querySelector("h3").after(detail)
 if(!auto)dlg.querySelector("h3").insertAdjacentHTML("afterbegin",mark(value,{iconOnly:true}))
}
function totalBoosts(state) {
  return state.players.reduce((sum, player) => sum + player.manaBoosts, 0);
}

const restoredTotals = state => state.players.map(p => p.workshopRestored ?? 0);

function showWorkshopHealing(before) {
  if (!before || document.hidden) return;
  const reduced = (document.documentElement.classList.contains("guild-low") || matchMedia("(prefers-reduced-motion: reduce)").matches);
  let audible = false;
  restoredTotals(game).forEach((total, side) => {
    const gain = total - before[side];
    if (!(gain > 0)) return;
    audible = true;
    const hp = app.querySelector(`.workshop[data-battle-target="${workshopKey(side)}"] .workshop-hp`);
    if (!hp) return;
    const box = hp.getBoundingClientRect();
    if (!box.width) return;
    const badge = document.createElement("strong");
    badge.className = "workshop-restored";
    badge.textContent = `+${gain} HP`;
    const x = Math.max(52, Math.min(innerWidth - 52, box.left + box.width / 2));
    const y = box.top < 70 ? box.bottom + 18 : box.top - 15;
    badge.style.cssText = `position:fixed;left:${x}px;top:${y}px;transform:translate(-50%,-50%);pointer-events:none;z-index:10000;background:#083c32;color:#d9ffdf;border:1px solid #91ffc4;border-radius:16px;box-shadow:0 0 14px #54ffaf88;padding:4px 10px;font:bold 15px system-ui;white-space:nowrap`;
    document.body.append(badge);
    if (hp.animate) {
      hp.animate([{filter:"drop-shadow(0 0 6px #64ffae) brightness(1.6)"},{filter:"none"}], 850);
      badge.animate([{opacity:1,offset:.65},{opacity:0,translate:reduced ? "none" : "0 -14px"}],1050);
    }
    setTimeout(() => badge.remove(), 1060);
  });
  if (audible) playSampleEvents("WorkshopHeal", 0, 1);
}

function advance(change, recycleUid) {
  if (showingEffects) return;
  const before = actor(game);
  const previousPhase = game.phase;
  const previousLog = game.log[0];
  const hadClash = game.lastClash?.length;
  const priorSounds = {...game.combatSounds};
  const priorBreaks = game.glassBreaks;
  const priorBoosts = totalBoosts(game);
  const priorAttunes = game.elementAttunes;
  const priorRecoveries = game.manaRecoveries;
  const priorHealing = restoredTotals(game);
  const previousHP = game.players.map(p => p.hp);
  const effects = [];
  const steps = [];
  const side = viewer();
  const player = game.players[side];
  const discarded = recycleUid === undefined ? null : player.hand.find(({ uid }) => uid === recycleUid);
  const drawn = discarded ? player.deck[0] : null;
  const arena = app.querySelector(".arena");
  const captureStep = (stage, move) => {
    if (!arena) return;
    const liveCombat = combatInProgress();
    const lanes = liveCombat ? combatPreview(game) : game.lastClash;
    const queued = stage === "Interrupt queued" || stage.endsWith(" pending");
    if (queued && move.entry.id === "fireball" && game.players[move.side].board.some(
      unit => card(unit.id).characterId === "aelune")) prepareFireball();
    const pendingTarget = queued ? move.target : "";
    const reveal = queued || (stage === "Resolved" && !game.window?.resolvingLead &&
      card(move.entry.id).effect?.kind === "usableMana");
    const hitPreview = pendingTarget && incomingDamage(game, other(move.side), move);
    const sides = [side, other(side)].map((owner) =>
      battlefield(owner, lanes, new Set(), { liveCombat, opposing: owner !== side, pendingTarget }));
    const hit = hitPreview && move.side !== side ? hitPreview : null;
    const queue = game.window?.queue;
    const order = queue?.length > 1 && pendingTarget ? queueText(queue) : "";
    for (const { cue } of effects) {
      if (cue) cue.actor = mode === "local" ? nameOf(cue.side) : cue.side === side ? "You" : "Rival";
    }
    const drawIndex = effects.findIndex(event => event.kind === "tidalDraw");
    const tidal = drawIndex < 0 ? null : effects.splice(drawIndex, 1)[0];
    if (tidal?.recipient === side && tidal.count) tidal.faces = player.hand.slice(-tidal.count);
    const attunements = effects.filter(event => event.kind === "attunement");
    for (const cue of attunements) effects.splice(effects.indexOf(cue), 1);
    steps.push({ stage, move, attunements, tidal, sides, hit, hitPreview, reveal, order, effects: effects.splice(0) });
  };
  game.battleEffects = effects;
  game.onBattleStep = captureStep;
  try {
    if (!change()) return;
    if(mode!=="online")passEmptyInterrupts(game);
    else if(!seat)room.broadcast(game)
    systemNotice()
  } finally {
    delete game.battleEffects;
    delete game.onBattleStep;
  }
  playCombatChanges(priorSounds, game.combatSounds, mode === "online");
  playSampleEvents("glass", priorBreaks, game.glassBreaks);
  playSampleEvents("Attune", priorAttunes, game.elementAttunes);
  playSampleEvents("ManaBoost", priorBoosts, totalBoosts(game));
  playSampleEvents("Heal", priorRecoveries, game.manaRecoveries);
  if(mode==="online"){
    onlineSprites(arena,game,hadClash,effects);
    input=emptyInput();closeActionPopup();render();showWorkshopHealing(priorHealing);return
  }
  if (inCommission()) saveRun();
  if (effects.length) captureStep("", null);
  popupTrigger = null;
  closeActionPopup();
  for (const event of game.log) {
    if (event === previousLog) break;
    if (!event.sound) continue;
    if (["attack", "block"].includes(event.sound)) break;
    if (event.sound === "interrupt" && steps.some(step => step.stage === "Interrupt queued")) break;
    const cue = event.sound === "result" && mode === "solo" && game.winner !== null
      ? game.winner === 0 ? "victory" : "defeat"
      : event.sound;
    if (cue !== "impact" || !steps.some(step => step.effects.some(e => e.aeluneCutIn || e.strike || (e.deployOrigin && e.kind === "hit")))) playSound(cue);
    break;
  }
  const after = actor(game);
  const finish = (summary = "") => {
    showingEffects = false;
    app.inert = false;
    effectSummary = summary;
    lastViewer = after ?? lastViewer;
    input = emptyInput();
    cover = mode === "local" && after !== null && after !== before ? after : null;
    armClock();
    render({ focus: steps.length > 0 || previousPhase !== game.phase || before !== after, resetHand: before !== after });
    showWorkshopHealing(priorHealing);
    for (const [i,p] of game.players.entries()) {
      if (p.hp < previousHP[i]) app.querySelector(`.workshop[data-battle-target="${workshopKey(i)}"]`)?.classList.add("struck");
    }
    if (drawn) app.querySelector(`[data-key="card-${drawn.uid}"]`)?.focus({ preventScroll: true });
    scheduleRival(steps.length ? 850 : 230);
  };
  if (!steps.length && !discarded) {
    finish();
    return;
  }
  showingEffects = true;
  app.inert = true;
  deadline = null;
  clearTimeout(aiTimer);
  if (discarded) {
    replayRecycle(side, discarded, drawn, player.fatigue).then(async (summary) => {
      const recycleEffects = steps.flatMap((step) => step.effects);
      if (!recycleEffects.length) return summary;
      if (!drawn) {
        input = emptyInput();
        render();
      }
      return playBattleEffects(app.querySelector(".arena"), recycleEffects, effectAnnouncement, summary);
    }).then(finish, () => finish());
    return;
  }
  const strip = app.querySelector(".phase-strip");
  app.querySelector(".incoming-hit")?.classList.remove("incoming-hit");
  async function replay() {
    let summary = "";
    for (const step of steps) {
      const { stage, move, hit } = step;
      for (const cue of step.attunements) await showAttunement(arena, cue, side);
      if (!move && !step.effects.length && !step.tidal && step.attunements.length) continue;
      if (stage === "Canceled") playSound("dispel");
      if (stage === "Interrupt queued") playSound("queue");
      const updateBoard = () => {
        const prior = fieldSnapshot(arena);
        // Compare stable unit IDs so movement between slots does not replay deployment.
        arena.querySelectorAll(".battle-side").forEach((field, i) => { field.outerHTML = step.sides[i]; });
        drawLanes(arena);
        return arrivals(arena, prior, effectAnnouncement);
      };
      // Keep the original Units and status badges in view until their checks and strikes finish.
      const showBefore = step.effects.some(({ kind, deployOrigin }) => deployOrigin || ["leave", "clash", "roll", "recovery"].includes(kind));

      const title = move ? card(move.entry.id).name : "Battlefield";
      const action = move ? `${stage} · ${nameOf(move.side)}` : "Action resolving";
      strip.innerHTML = `<div class="action-replay" data-stage="${stage}">${move ? cardArt(card(move.entry.id), unitArt(move.entry)) : ""}
        <div><small>${escape(action)}</small><strong>${escape(title)}</strong></div></div>`;
      const message = hit ? warningText(hit) : step.order ? "Resolve · " + step.order : move ? [stage, pendingMessage(move)].join(" · ") : "";
      if (stage === "Deployed") {
        // The summoning Tactic has already been revealed.
        if (!card(move.entry.id).token) await cardReveal(arena, step, side);
        await updateBoard();
        // The portrait flight already shows the deployment.
        const extras = step.effects.filter(event => event.kind !== "deploy");
        if (extras.length) summary = await playBattleEffects(arena, extras, effectAnnouncement);
        continue;
      }
      if (step.effects.some(isMiraHit)) await miraCutIn();
      const cast = step.effects.find(event => event.aeluneCutIn);
      const cinematic = cast ? await fireballCutIn(arena, cast.target) : false;
      if (!showBefore) await updateBoard();
      [summary] = await Promise.all([
        playBattleEffects(arena, step.effects, effectAnnouncement, message, cinematic),
        cardReveal(arena, step, side),
      ]);
      if (step.tidal) await tidalDraw(arena, step, side);
      if (stage === "Resolved" && move.entry.id === "fortunes-gambit") await gambitReveal(arena, move.side, side);
      if (showBefore) await updateBoard();
    }
    return summary;
  }
  replay().then(finish, () => finish());
}

function start(randomized = false) {
  if(options.mode==="online"){
    const cards=randomized?randomDuelDeck():getDeck(options.yours)?.cards
    if(!validDeck(cards))return
    room?.stop()
    room=openRoom({cards,config:configs[0]},{
      start(next,index){
        seat=index;closeActionPopup()
        if(!game||mode!=="online")activateDuel(next,"online",0)
        else {
          const priorHealing = next.roomRound === game.roomRound ? restoredTotals(game) : null;
          if(next.roomRound!==game.roomRound){resetEngine();view="duel"}
          else {
            playCombatChanges(game.combatSounds, next.combatSounds, true);
            playSampleEvents("glass", game.glassBreaks, next.glassBreaks)
            playSampleEvents("Attune", game.elementAttunes, next.elementAttunes)
            playSampleEvents("ManaBoost", totalBoosts(game), totalBoosts(next))
            playSampleEvents("Heal", game.manaRecoveries, next.manaRecoveries)
          }
          next.roomRound===game.roomRound && onlineSprites(app.querySelector(".arena"),next,game.lastClash?.length);
          game=next;input=emptyInput();render();systemNotice();showWorkshopHealing(priorHealing)
        }
      },
      exit:restartSetup,current:()=>game,
      move(op,args){
        if(!game||actor(game)!==1)return
        try{ advance(()=>applyMove(game,op,args)) }catch{room.broadcast(game)}
      }
    })
    return
  }
  const duelDecks = randomized
    ? [randomDuelDeck(), randomDuelDeck()]
    : [getDeck(options.yours)?.cards, getDeck(options.rival)?.cards];
  if (!duelDecks.every(validDeck)||!configValid()) return;
  const first = options.first === "random" ? Number(Math.random() >= 0.5) : Number(options.first);
  activateDuel(newGame(duelDecks, {
    first, configurations:configs.map(normalizeConfig), names: options.mode === "solo" ? ["Your Workshop", "Rival Workshop"] : ["Workshop A", "Workshop B"],
  }), options.mode, Number(options.seconds));
}

function activateDuel(next, playerMode, clock) {
  resetEngine()
  unlockSound();
  player.startDuelMusic();
  view = "duel";
  game = next;
  mode = playerMode;
  seconds = clock;
  cover = null;
  input = emptyInput();
  effectSummary = "";
  effectAnnouncement.textContent = "";
  window.scrollTo(0, 0);
  lastViewer = actor(game);
  if (mode === "local") cover = lastViewer;
  armClock();
  render({ focus: true });
  scheduleRival();
}

function restartSetup() {
  if(chapterMatch){chapterMatch.story.close();chapterMatch=null}
  room?.stop();room=null;seat=0;mode="solo"
  closeActionPopup();
  resetEngine();
  game = null;
  cover = null;
  deadline = null;
  effectSummary = "";
  effectAnnouncement.textContent = "";
  clearTimeout(aiTimer);
  render();
}

function cancelPlay() {
  const cardId = input.card;
  closeActionPopup();
  input.card = null;
  input.cardMode = null;
  input.sourceUnit = null;
  input.target = null;
  input.sacrifices = [];
  input.returns = [];
  input.deletions = [];
  render();
  app.querySelector(`[data-key="card-${cardId}"]`)?.focus();
}

function choosePlayTarget(key) {
  const chosen = selectedPlay();
  if (pairTargets(chosen).includes(key)) {
    if (!input.sourceUnit || input.sourceUnit === key) {
      input.sourceUnit = input.sourceUnit ? null : key;
      input.target = null;
    } else input.target = "x"+input.sourceUnit.slice(1)+"/"+key.slice(1);
  } else if (chosen?.returnTargets?.includes(key)) {
    input.returns = toggle(input.returns, key);
  } else if (chosen?.sacrifices?.includes(key)) {
    if (!input.sacrifices.includes(key) && input.sacrifices.length >= chosen.definition.deploySacrifice.count) return;
    input.sacrifices = toggle(input.sacrifices, key);
  } else {
    if (!chosen?.targets.includes(key)) return;
    input.sourceUnit = null;
    input.target = key;
  }
  render();
}

function toggle(list, uid) {
  return list.includes(uid) ? list.filter((id) => id !== uid) : [...list, uid];
}

function setBlock(uid) {
  const attack = input.lane;
  if (game.phase !== "block" || input.blocksConfirmed || !blockableAttackers(game).some((unit) => unit.uid === attack) ||
      !eligibleBlockers(game).some((unit) => unit.uid === uid && canBlockAttacker(unit, blockableAttackers(game).find((a) => a.uid === attack)))) return;
  const current = input.blocks.find((pair) => pair.attack === attack);
  const guard = game.players[1-game.active];
  const double = guard.hp <= 5 && guard.board.some(u=>u.uid===uid && u.id==="guardian-of-the-last-gate" && !u.blank);
  input.blocks = input.blocks.filter(pair => pair.attack !== attack);
  if (current?.block !== uid && input.blocks.filter(pair=>pair.block===uid).length >= (double ? 2 : 1))
    input.blocks.splice(input.blocks.findIndex(pair=>pair.block===uid),1);
  if (current?.block !== uid) {
    input.blocks.push({ attack, block: uid });
  }
}

function expireDecision() {
  if (!game || !isHuman() || cover !== null) return;
  const pending=game.requests?.[0];if(pending?.cycleOrder||pending?.cycleCard){advance(()=>command("decide",pending.choices.find(x=>x.cancelUid!=null&&x.cancelUid===pending.cycleUid)?.id??pending.choices[0].id));return}
  switch (game.phase) {
    case "mulligan": advance(() => command("mulligan", input.mulligan)); break;
    case "attune": {
      const player = game.players[game.active];
      const fallback = player.boostBlocked && player.loss ? "recover" : "skip";
      advance(() => command("attune", availableElements(player)[0] ?? fallback));
      break;
    }
    case "deploy":
    case "post-deploy": advance(() => command("lockDeployment")); break;
    case "attack": advance(() => command("lockAttacks", input.attackers)); break;
    case "block": advance(() => command("lockBlocks", input.blocks)); break;
    case "interrupt": advance(() => command("passInterrupt", "Time expired")); break;
    case "sound-depths": advance(() => command("chooseDepthCard", depthChoices(game)[0]?.uid ?? 0)); break;
    case "thaw": advance(() => command("resolveThaw", thawTargets(game)[0])); break;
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

for (const [dialog, key] of [[battleLog, "open-battle-log"], [duelMenu, "open-duel-menu"]]) {
  dialog.addEventListener("close", () => app.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true }));
}

// A modal makes every control outside it inert. Move the same note into the
// newest open dialog, including dynamically created windows and nested art.
const note = document.getElementById("sound-note");
const soundDock = document.createElement("div");
soundDock.className = "sound-dock";
soundDock.append(note);
document.body.append(soundDock);
let modalStack = [];
new MutationObserver(records => {
  for (const {type,target} of records) {
    if (type !== "attributes" || target.tagName !== "DIALOG") continue;
    modalStack = modalStack.filter(el => el !== target);
    if (target.open) modalStack.push(target);
  }
  modalStack = modalStack.filter(el => el.isConnected && el.open);
  const parent = modalStack.at(-1) ?? document.body;
  if (soundDock.parentElement !== parent) parent.append(soundDock);
}).observe(document.body,{subtree:true,childList:true,attributeFilter:["open"]});
function toggleAudio() {
  setSoundEnabled(!soundEnabled());
  if (!soundEnabled()) { muteFireball(); muteMira(); }
  updateSoundButton();
}
const player = createPlayer(toggleAudio);
note.setAttribute("aria-haspopup", "dialog");
note.setAttribute("aria-label", "Music player");
note.addEventListener("click", event => {
  event.stopPropagation();
  player.toggle();
});
function updateSoundButton() {
  note.setAttribute("aria-pressed", String(soundEnabled()));
  note.title = "Music player";
  player.sync();
  for (const control of soundButtons) {
    control.textContent = soundEnabled() ? "Sound on" : "Sound off";
    control.setAttribute("aria-pressed", String(soundEnabled()));
  }
}

updateSoundButton();

document.addEventListener("click", (event) => {
  if (showingEffects) return;
  const target = event.target.closest("button[data-action]");
  if (!target || target.disabled) return;
  const seal = event.target.closest(".attune-state");
  if(seal && !scripted() && game?.phase!=="mulligan" && app.querySelector(".match-dialogue")) return explainSeal(seal);
  const { action, value } = target.dataset;
  const uid = Number(value);
  if (action.startsWith("gc-")) return commissionAction(action.slice(3), value);
  switch (action) {
    case "card-details": showCardDetails(value, (target.dataset.specialArt || target.hasAttribute("data-special-art")), target.hasAttribute("data-soaked"), target.closest("[data-uid]")); return;
    case "full-card-art": showFullCardArt(value, (target.dataset.specialArt || target.hasAttribute("data-special-art")), target.hasAttribute("data-soaked")); return;
    case "rules": rules.showModal(); return;
    case "glossary": renderGlossary(); glossary.showModal(); return;
    case "sound":
      toggleAudio();
      return;
    case "view":
      if (duelMenu.open) duelMenu.close();
      if (inCommission() && value !== "duel") {
        view = value;
        restartSetup();
        return;
      }
      // Navigation keeps the current deadline, including while away from Duel.
      view = value; scheduleRival(); render(); return;
    case "lab-pane":
      labPane = value;
      app.querySelector(".lab").dataset.pane = value;
      app.querySelectorAll("[data-action=lab-pane]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.value === value)));
      return;
    case "gallery-layout": gallery.layout = value; render(); return;
    case "shelf": openShelf(target); return;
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
      if (!draft.cards.includes(draft.face)) draft.face = "";
      notice = ""; render(); return;
    }
    case "stop-lesson": teaching=false;render();return;
    case "save": teaching=false;saveDeck(); render(); return;
    case "use": {
      const id = saveDeck();
      if (id) {
        const returnToGuild=teaching
        teaching=false;options.yours = id; view = "duel"; restartSetup()
        if(returnToGuild)guildMenu(openGraduation)
      }
      return;
    }
    case "workshops": app.querySelector("#workshop-sheet").showModal(); return;
    case "preview-facility":
      if (Object.hasOwn(FACILITIES, value)) {
        previewFacility = value;
        render();
        app.querySelector('#workshop-sheet [data-action="preview-facility"][aria-pressed="true"]')?.focus({preventScroll:true});
      }
      return;
    case "workshop-tab": workshopSide = Number(value); render(); return;
    case "view-deck": {
      const deck = getDeck(value);
      if (deck) {
        commission.inspect(deck.cards, deck.name);
        if (portraitSetup.matches) document.querySelector("#gc-deck section").insertAdjacentHTML("afterbegin", deckInfo(deck));
      }
      return;
    }
    case "start": start(); return;
    case "start-randomizer": start(true); return;
    case "rematch": room?.control("rematch");return;
    case "surrender":
      duelMenu.close()
      if(mode==="online"&&game.phase!=="over"&&window.confirm("Surrender this duel?"))room.control("surrender")
      return
    case "graduation-result": {
      if(!game||game.phase!=="over"||chapterMatch?.duel!==game)return;
      const {story,duel,final}=chapterMatch;
      chapterMatch=null;
      restartSetup();
      story.finish(duel,final);
      return;
    }
    case "restart": {
      const exit=()=>{if(duelMenu.open)duelMenu.close();restartSetup()}
      if(chapterMatch)confirmSkip(exit);else exit()
      return
    }
    case "ready": cover = null; armClock(); render({ focus: true }); return;
    case "battle-log": updateBattleLog(); battleLog.showModal(); return;
    case "duel-menu":
      duelMenu.querySelector('[data-action="surrender"]').hidden=mode!=="online"||game.phase==="over"
      duelMenu.querySelector('[data-action="restart"]').textContent = chapterMatch ? "Skip to lobby" : inCommission() ? "Pause run & exit" : "New duel";
      document.querySelector("#duel-menu-title").textContent = inCommission() ? `Grand Commission · ${round(run)}/${stages(run)}` : "Duel menu";
      renderFacilityMenu();
      if (inCommission()) {
        const goal = objective(run);
        const hint = document.createElement("p");
        hint.className = "gc-goal";
        hint.textContent = `✧ Optional · ${goal.name} · ${goal.text}`;
        document.querySelector("#facility-menu").prepend(hint);
      }
      duelMenu.showModal();
      return;
    case "config-hp": case "config-reset": case "config-toggle": {
      if(game)return;
      const [raw,arg]=value.split(":"),side=Number(raw),c=configs[side];
      if(!c)return;
      if(action==="config-reset")configs[side]=normalizeConfig();
      else if(action==="config-hp"){const next=c.reinforce+Number(arg);if(next>=0&&configCost(c)+Number(arg)<=4)c.reinforce=next;}
      else if(c.modules.includes(arg))c.modules=c.modules.filter(id=>id!==arg);
      else if(Object.hasOwn(FACILITIES,arg)&&c.modules.length<2&&configCost(c)+FACILITIES[arg].cp<=4)c.modules.push(arg);
      saveConfigs();render();return;
    }
    case "facility-use": {
      if(!game||!isHuman()||cover!==null||deadline!==null&&Date.now()>=deadline)return;
      const [id,target]=value.split(":");
      if(duelMenu.open) duelMenu.close();
      advance(()=>command("useFacility",id,target));return;
    }
    case "scroll-hand": {
      const rail = app.querySelector(".hand-scroll");
      rail?.scrollBy({ left: uid * rail.clientWidth, behavior: "auto" });
      return;
    }
    case "inspect-unit":
      if (input.card !== null) return;
      target.closest(".field-entry").querySelector(".card-info-button").click();
      return;
  }
  if (!isHuman() || cover !== null) {
    if (action === "choose-card" && cover === null && game) selectHandCard(uid);
    return;
  }
  if (deadline !== null && Date.now() >= deadline) {
    expireDecision();
    return;
  }
  switch (action) {
    case "unit-ability":
    case "time-ability": {
      const time = action === "time-ability";
      const options = abilities(game).filter(a => timeAbility(a) === time);
      if (options.length) pick(time ? "Time Magic" : "Abilities", options, id => advance(() => command("decide", id)));
      break;
    }
    case "resolve-choice":{
      const req=game.requests?.[0]
      if(req?.cycleOrder||req?.cycleCard){showCyclePopup();break}
      pick(req?.title||"Abilities",req?.choices||abilities(game),id=>advance(()=>command("decide",id)))
      break
    }
    case "mana-action": advance(() => command("useManaAction", uid)); break;
    case "choose-card":
      if (target.classList.contains("inspect-only")) target.closest(".hand-entry").querySelector(".card-info-button").click();
      else selectHandCard(uid);
      break;
    case "choose-playable": {
      const chosen = selectedPlay();
      if (chosen?.canRecycle && !chosen.targets.length) {
        app.querySelector(`[data-key="preview-recycle-${chosen.entry.uid}"]`)?.focus({ preventScroll: true });
      } else openActionPopup("play", "choose-playable");
      break;
    }
    case "target-on-board":
      popupTrigger = null;
      closeActionPopup();
      app.querySelector(".arena button.board-target")?.focus({ preventScroll: true });
      break;
    case "confirm-blocks":
      if (game.phase === "block") {
        input.blocksConfirmed = value !== "edit";
        if (input.blocksConfirmed) input.lane = null;
        render();
        app.querySelector(input.blocksConfirmed ? '.phase-commands [data-action="blocks"]'
          : '.phase-commands [data-action="confirm-blocks"]')?.focus({ preventScroll: true });
      }
      break;
    case "card-mode": {
      if (!selectedPlay()?.modes?.some(({ id, targets }) => id === value && targets.length)) break;
      input.cardMode = value;
      input.sourceUnit = null;
      input.target = selectedPlay()?.targets.includes("")?"":null;
      render();
      break;
    }
    case "target":
      if (game.phase === "thaw") advance(() => command("resolveThaw", value));
      else {
        choosePlayTarget(value);
        const chosen = selectedPlay();
        if (chosen && !fieldPlay(chosen) && !battleAction.open && !chosen.returnTargets?.includes(value) && playReady(chosen)) {
          openActionPopup("play", "choose-playable");
        }
      }
      break;
    case "cancel-play": cancelPlay(); break;
    case "delete-cost": {
      const group = selectedPlay()?.deleteCosts?.find(({ choices }) => choices.some((choice) => choice.uid === uid));
      if (!group) break;
      input.deletions = input.deletions.includes(uid) ? input.deletions.filter((id) => id !== uid)
        : [...input.deletions.filter((id) => !group.choices.some((choice) => choice.uid === id)), uid];
      render();
      break;
    }
    case "cast": advance(() => command("play", input.card, input.target, input.sacrifices, input.returns,
      value === "delete" ? input.deletions : [], input.cardMode)); break;
    case "choose-depth-card": advance(() => command("chooseDepthCard", uid)); break;
    case "recycle": advance(() => command("recycle", uid), uid); break;
    case "mulligan": advance(() => command("mulligan", input.mulligan)); break;
    case "attune":{
      if(value==="auto"||ELEMENTS.includes(value)){
        confirmElement(value)
        break
      }
      const act=()=>advance(()=>command("attune",value))
      if (value === "mana" && !scripted()) confirmChoice("Do you want to advance your Mana capacity?", act)
      else if (value === "recover") confirmChoice(game.players[game.active].boostBlocked ? "Recover 1 Mana Capacity? Mana Boost is blocked, so this adds no mana now." : "Recover 1 Mana Capacity?", act)
      else act()
      break
    }
    case "deploy": advance(() => command("lockDeployment")); break;
    case "pass": advance(() => command("passInterrupt")); break;
    case "attack-unit":
      input.preview = uid;
      input.attackers = toggle(input.attackers, uid);
      cancelStep(unitKey(uid));
      render();
      if (input.attackers.includes(uid)) {
        stepForward(app.querySelector(`[data-battle-target="${unitKey(uid)}"]`));
      }
      break;
    case "attacks":{
    const act=()=>advance(()=>command("lockAttacks",input.attackers))
    if(!input.attackers.length&&eligibleAttackers(game).length)confirmChoice("Skip Attack with ready Units?",act)
    else act()
    break
    }
    case "lane":
      if (game.phase === "block" && !input.blocksConfirmed && blockableAttackers(game).some((unit) => unit.uid === uid)) {
        input.preview = uid;
        input.lane = uid;
        render();
      }
      break;
    case "block-unit":
      input.preview = uid;
      setBlock(uid);
      render();
      break;
    case "blocks": if (input.blocksConfirmed) advance(() => command("lockBlocks", input.blocks)); break;
  }
});

document.addEventListener("keydown", (event) => {
  if (scripted() || showingEffects || event.key !== "Escape" || view !== "duel" || input.card === null ||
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

battleAction.addEventListener("close", () => {
  if (battleAction.open) return;
  actionPopup = null;
  const trigger = popupTrigger;
  popupTrigger = null;
  if (trigger) app.querySelector(`[data-key="${trigger}"]`)?.focus({ preventScroll: true });
});

battleAction.addEventListener("change", (event) => {
  if (event.target.id === "discard-target" && isHuman() && cover === null) choosePlayTarget(event.target.value);
});

app.addEventListener("change", (event) => {
  const { id, value, dataset } = event.target;
  if (id === "gallery-gc" || id === "gallery-tokens") {
    gallery.gcOnly = id === "gallery-gc" && event.target.checked;
    gallery.tokensOnly = id === "gallery-tokens" && event.target.checked;
    app.querySelector("#gallery-gc").checked = gallery.gcOnly;
    app.querySelector("#gallery-tokens").checked = gallery.tokensOnly;
    renderGalleryResults();
  } else if (id === "gallery-type" || id === "gallery-sort" || id === "gallery-order") {
    gallery[id.slice("gallery-".length)] = value;
    renderGalleryResults();
  } else if (id === "gallery-affinity") {
    gallery.element = value;
    renderGalleryResults();
  } else if (dataset.setting) {
    options[dataset.setting] = value;
    render();
  } else if (id === "element-filter" || id === "type-filter") {
    draft[id === "element-filter" ? "element" : "type"] = value;
    document.querySelector("#catalog").innerHTML = collection();
  } else if (id === "interrupt-filter") {
    draft.interruptOnly = event.target.checked;
    document.querySelector("#catalog").innerHTML = collection();

  }
});

render();
function openGraduation(ch=0,resume=false){
  if(game || document.querySelector('dialog[open]'))return;
  const {graduation}=chapterStory;
  const story=graduation((duel,final,n=7)=>{
    chapterMatch={duel,final,story,n};
    if (n === 4) prepareFireball();
    activateDuel(duel,"solo",0);
  },ch,{resume,main:()=>guildMenu(openGraduation),unlock:unlockStarter,edit:editStarter,home:()=>{view="duel";render()}});
}
const chapterButton=document.getElementById("graduation");
if(chapterButton){
  chapterButton.onclick=()=>openGraduation();
  const ch=entry(location.search)
  const state=progress()
  if(!ch && (!state.returning || state.hasStory || new URLSearchParams(location.search).has("menu"))) guildMenu(openGraduation)
  if(ch){
    openGraduation(ch)
    const url=new URL(location.href)
    if(url.searchParams.has("chapter")){
      url.searchParams.delete("chapter")
      history.replaceState(history.state,"",url)
    }
  }
}
setInterval(paintClock, 160);


// Keep inspection separate from the selection and targeting state.
function liveStats(source, detailed = false) {
  if (!source.matches('.field-entry')) return '';
  const unit = game.players.flatMap(p => p.board).find(u => u.uid === Number(source.dataset.uid));
  if (!unit) return '';
  if (detailed) {
    const active = [...source.querySelectorAll(".unit-effects [title]")].map(node=>{
      const label = node.title;
      const term = label.replace(/ (?:×)?\d+$/, "");
      return effectButton(term,label,node.textContent,escape);
    });
    if (source.querySelector(".fresh-mark[aria-label='This is new']")) active.push(effectButton("New","New","✨",escape));
    const attached = unit.items.map(item=>{
      const d = card(item.id);
      return `<details class="attached-card"><summary>${escape(d.name)} · ${escape(typeLine(d))}</summary>
        <div class="details-rule">${formatCardRule(d,true)}</div></details>`;
    });
    return `<div class="live-stats">Now · ${power(unit,game)} ATK / ${unit.hp} HP</div>
      ${active.length ? '<div class="live-effects">'+active.join(" ")+'</div>' : ""}
      <h3>Attached cards (${attached.length})</h3>${attached.join("")}`;
  }
  const notes = [...source.querySelectorAll('.unit-effects [title],.field-items small')].map(n => escape(n.title || n.textContent));
  const badge = source.querySelector('.fresh-mark');
  if (badge) notes.push(escape(badge.textContent + ' ' + badge.getAttribute('aria-label')));
  return `<div class="live-stats">Now · ${power(unit, game)} ATK / ${unit.hp} HP${notes.length ? '<br>'+notes.join(' · ') : ''}</div>`;
}

function installInspector() {
  app.addEventListener('click', event => {
    event.target.closest('.fresh-mark')?.focus({preventScroll:true});
  });
  const peek = document.createElement('aside');
  peek.hidden = true;
  peek.id = 'quick-look';
  document.body.append(peek);
  const selector = '.hand-card,.field-card';
  let hold, pending, current;
  function preview(source) {
    if (!source || current === source || !source.isConnected) return;
    current = source;
    const info = source.querySelector('.card-info-button');
    const d = card(info.dataset.value);
    const variant = info.dataset.specialArt || info.hasAttribute('data-special-art');
    const location = source.closest('.viewer-side') ? 'right' : source.closest('.rival-side') ? 'left' : 'top';
    peek.className = location+' '+elementClass(d.element);
    const cost = source.querySelector('.jewel-cost b')?.textContent ?? d.cost;
    peek.innerHTML = `<div class="look-art">${cardArt(d,variant,info.hasAttribute('data-soaked'))}</div>
      <strong>${escape(d.name)}</strong>
      <div>${d.token ? 'Token' : cost+' mana'} · ${escape(cardElements(d).join(' / ') || ELEMENTLESS)} · ${escape(typeLine(d))}</div>
      ${liveStats(source) || (d.type === 'Unit' ? d.attack+' ATK / '+d.hp+' HP' : '')}
      <p>${d.rule ? formatCardRule(d) : 'No additional effect.'}</p><small>Double tap for details</small>`;
    peek.hidden = false;
    peek.scrollTop = 0;
    const art = peek.querySelector('.look-art');
    if (peek.scrollHeight > peek.clientHeight) art.style.height = Math.max(0,art.offsetHeight - peek.scrollHeight + peek.clientHeight - 3)+'px';
  }
  function reset() {
    clearTimeout(hold?.timer);
    hold = current = null;
    peek.hidden = true;
  }
  document.addEventListener('pointerdown', e => {
    reset();
    const source = e.target.closest(selector)?.closest('[data-uid]');
    if (!source || !e.isPrimary || e.button || e.target.closest('.named-unit-star')) return;
    hold = {id:e.pointerId, x:e.clientX, y:e.clientY, timer:setTimeout(() => {
      clearDrag();
      preview(source);
    },500)};
  });
  document.addEventListener('pointermove', e => {
    if (hold?.id !== e.pointerId) return;
    if (current) preview(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-uid]'));
    else if (Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>7) reset();
  });
  document.addEventListener('pointerup', e => {
    if (hold?.id !== e.pointerId) return;
    if (current) suppressDragClick = true;
    reset();
  },true);
  document.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  new MutationObserver(() => {
    if (current && !current.isConnected) reset();
  }).observe(app,{childList:true});
  document.addEventListener('contextmenu',e => {
    if (e.target.closest(selector)) e.preventDefault();
  });
  // Delay the first touch briefly so a double tap cannot cast or mark a mulligan.
  document.addEventListener('click',e => {
    let button = e.target.closest(selector);
    // A different action confirms the previous single tap immediately.
    if (e.detail && pending && pending.button !== button) {
      const first = pending;
      pending = null;
      clearTimeout(first.timer);
      if (first.button.isConnected) first.button.click();
      if (button && !button.isConnected) {
        const uid = button.closest('[data-uid]').dataset.uid;
        button = app.querySelector(`[data-uid="${uid}"]`)?.querySelector(selector);
      }
    }
    if (!button || !e.detail || e.target.closest('.named-unit-star')) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (pending?.button === button) {
      clearTimeout(pending.timer);
      pending = null;
      button.closest('[data-uid]').querySelector('.card-info-button').click();
      return;
    }
    const tap = {button};
    pending = tap;
    tap.timer = setTimeout(() => {
      if (pending === tap) pending = null;
      if (button.isConnected && !button.closest('[inert]') && !document.querySelector('dialog[open]')) button.click();
    },225);
  },true);
  const pile = document.createElement('dialog');
  pile.id = 'pile-view';
  pile.setAttribute('aria-labelledby','pile-title');
  document.body.append(pile);
  app.addEventListener('keydown', e => {
    if (e.target.matches('[data-browse]') && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      e.target.click();
    }
  });
  app.addEventListener('click', e => {
    const control = e.target.closest('[data-browse]');
    if (!control || showingEffects) return;
    const own = Number(control.dataset.side) === viewer();
    control.closest('[popover]')?.hidePopover();
    const deck = control.dataset.browse === 'deck';
    if (deck && !own) return;
    const player = game.players[own ? viewer() : other(viewer())];
    // Never expose draw order or the artwork roll of an undrawn card.
    const entries = deck ? player.deck.map(({id})=>({id})).sort((a,b)=>card(a.id).name.localeCompare(card(b.id).name))
      : [...player.discard].reverse();
    pile.innerHTML = `<header class="section-head"><h2 id="pile-title">${deck ? 'Deck · A–Z' : 'Discard'} (${entries.length})</h2>
      <form method="dialog"><button>Close</button></form></header>
      ${entries.map(entry => button('card-details',escape(card(entry.id).name),{value:entry.id,specialArt:unitArt(entry)})).join('') || '<p>Empty pile</p>'}`;
    pile.showModal();
  });
  new MutationObserver(() => {
    if (pile.open) pile.close();
  }).observe(app,{childList:true});
  for (const dialog of [cardDetails,fullCardArt,pile]) {
    dialog.addEventListener('click',e => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
    });
  }
}
installInspector();

function showCyclePopup(){
 const prior=document.querySelector("dialog.cycle31[open]")
 const req=game?.requests?.[0]
 if(prior&&prior.request===req&&prior.open&&view==="duel")return
 prior?.close()
 if(view!=="duel"||game?.phase==="over"||!(req?.cycleCard||req?.cycleOrder)||cover!==null||!isHuman()||showingEffects)return
 const dlg=pick(req.title,req.choices,id=>{
   if(game.requests?.[0]===req)advance(()=>command("decide",id))
 })
 dlg.request=req
 dlg.classList.add("cycle31")
 dlg.oncancel=e=>e.preventDefault()
 const info=document.createElement("p")
 info.textContent=game.players.map(p=>p.name+" · "+p.hp+" HP · "+p.capacity+" Capacity · "+p.mana+" Mana").join("\n")
 if(req.cycleOrder)info.textContent+="\nChoose which effect resolves next. Cancel skips only that card. Conditions are checked at resolution."
 else info.textContent+="\n"+card(req.cycleCard).rule
 dlg.querySelector("h3").after(info)
 dlg.querySelectorAll("button").forEach((b,i)=>{
   const {artId:id,cancelUid}=req.choices[i]
   if(cancelUid!=null){b.style.color="#ffcebf";b.style.marginBottom="16px";return}
   if(!id)return
   const d=card(id),img=new Image()
   img.src=d.art;img.alt="";b.prepend(img)
   if(req.cycleOrder){
     const text=document.createElement("small")
     text.textContent=d.rule
     if(id==="tax-collector"&&game.players[req.side].capacity>=game.players[1-req.side].capacity)text.textContent+="\nCurrently ineligible"
     b.append(text)
   }
 })
}
