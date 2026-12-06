import {
  brew,
  cardById,
  cards,
  deliveryOrder,
  fallbackFinish,
  fallbackPitch,
  markets,
  resolveDeliveries,
  rivalFinish,
  rivalPitch,
  scoreDay,
} from "./game.mjs";

const board = document.querySelector("#table");
const scoreboard = document.querySelector("#scoreboard");
const ledger = document.querySelector("#ledger");
const rulesDialog = document.querySelector("#rules");
const setupDialog = document.querySelector("#setup");
const form = document.querySelector("#match-settings");
let match;

function names() {
  return match.mode === "solo" ? ["You", "Rival"] : ["Workshop A", "Workshop B"];
}

function market() {
  return markets[match.day];
}

function clearChoice() {
  match.choice = { order: null, card: null, mode: "stay" };
}

function startClock() {
  match.deadline = match.seconds ? Date.now() + match.seconds * 1000 : null;
}

function handoff(player) {
  clearChoice();
  match.player = player;
  match.cover = player;
  match.deadline = null;
}

function startDay() {
  match.phase = "pitch";
  match.player = 0;
  match.pitches = [null, match.mode === "solo" ? rivalPitch(market()) : null];
  match.finishes = [null, null];
  clearChoice();
  if (match.mode === "local") {
    handoff(0);
  } else {
    match.cover = null;
    startClock();
  }
}

function newMatch(mode = "solo", seconds = 0) {
  match = {
    mode,
    seconds,
    day: 0,
    seals: [0, 0],
    history: [],
    cover: null,
    deadline: null,
  };
  startDay();
  render({ heading: Boolean(document.activeElement?.closest("button, dialog")) });
}

function advanceAfterPitch() {
  match.phase = "finish";
  clearChoice();
  if (match.mode === "solo") {
    match.finishes[1] = rivalFinish(market(), match.pitches, match.day, match.seals);
    startClock();
  } else {
    handoff(0);
  }
}

function revealDeliveries() {
  const deliveries = resolveDeliveries(market(), match.pitches, match.finishes);
  const result = scoreDay(match.day, match.seals, deliveries);
  match.history.push({ ...result, day: match.day, deliveries, sealsBefore: [...match.seals] });
  match.seals = result.nextSeals;
  match.phase = "result";
  match.deadline = null;
}

function canLock() {
  if (match.cover !== null || !match.choice.card) return false;
  if (match.phase === "pitch") return match.choice.order !== null;
  return match.phase === "finish" && match.choice.card !== match.pitches[match.player].card;
}

function lockChoice(timedOut = false) {
  if (match.cover !== null || match.phase === "result") return;
  const ready = canLock();
  if (!ready && !timedOut) return;
  match.deadline = null;
  const { card, mode, order } = match.choice;
  const { player } = match;
  const needsHandoff = match.mode === "local" && player === 0;
  if (match.phase === "pitch") {
    match.pitches[player] = ready ? { order, card } : fallbackPitch(market());
    if (needsHandoff) handoff(1);
    else advanceAfterPitch();
  } else {
    match.finishes[player] = ready ? { mode, card } : fallbackFinish(market(), match.pitches[player]);
    if (needsHandoff) handoff(1);
    else revealDeliveries();
  }
  render({ heading: true });
}

function renderScoreboard() {
  const last = match.history.at(-1);
  const final = match.phase === "result" && last.final;
  const numbers = final ? last.totals : match.seals;
  const labels = names();
  const scored = (index) => `
    <div class="score-side">
      <span class="seal" aria-hidden="true">${numbers[index]}</span>
      <div><strong>${labels[index]}</strong><small>${numbers[index]} ${final ? "pts" : numbers[index] === 1 ? "seal" : "seals"}</small></div>
    </div>`;
  const days = markets.map((_, index) => `
    <li class="${index === match.day ? "current" : index < match.day ? "past" : ""}"
      ${index === match.day ? 'aria-current="step"' : ""}>${index === 2 ? "Final" : `Day ${index + 1}`}</li>`).join("");
  scoreboard.innerHTML = `${scored(0)}<ol class="day-rail" aria-label="Match days">${days}</ol>${scored(1)}`;
}

function renderLedger() {
  const labels = names();
  const list = match.history.map((result) => {
    const outcome = result.winner === null
      ? "Draw"
      : result.final ? `${labels[result.winner]} ${result.winner === 0 && match.mode === "solo" ? "win" : "wins"}`
        : `${labels[result.winner]} · +1 seal`;
    return `<li class="log-item">
      <div class="log-heading"><strong>${result.final ? "Final" : `Day ${result.day + 1}`}</strong>
        <span class="log-score" aria-label="${labels[0]} ${result.totals[0]}, ${labels[1]} ${result.totals[1]}">${result.totals.join(" / ")}</span>
      </div><span class="log-result">${outcome}</span>
    </li>`;
  }).join("");
  ledger.innerHTML = `<h2>Match log</h2>${list ? `<ol>${list}</ol>` : '<p class="ledger-empty">Completed deliveries appear here.</p>'}`;
}

function renderHandoff() {
  return `
    <section class="handoff">
      <span class="handoff-symbol" aria-hidden="true">◇</span>
      <h2 id="phase-title" tabindex="-1">Pass to ${names()[match.cover]}</h2>
      <p>${match.phase === "pitch" ? "Ready to pitch your recipe?" : "Ready to choose your finish?"}</p>
      <button type="button" class="primary-button" data-action="ready">I’m ready</button>
    </section>`;
}

function selectedOrder() {
  if (match.phase === "pitch") return match.choice.order;
  const pitch = match.pitches[match.player];
  return deliveryOrder(pitch, match.choice);
}

function renderOrders() {
  const pitching = match.phase === "pitch";
  const target = selectedOrder();
  const labels = names();
  const items = market().map((order, index) => {
    const chosen = target === index;
    const pitches = pitching ? "" : match.pitches.map((pitch, player) => {
      if (pitch.order !== index) return "";
      return `<span class="pitch-tag ${player ? "rival" : ""}">${labels[player]} · ${cardById(pitch.card).name}</span>`;
    }).join("");
    const body = `
      <span class="sigil" aria-hidden="true"></span>
      <span class="order-copy">
        <strong>${order.title}</strong>
        <span class="order-preference">${order.element[0].toUpperCase() + order.element.slice(1)} preference</span>
        ${pitches ? `<span class="order-clone">${pitches}</span>` : ""}
        ${chosen && !pitching ? '<span class="selected-tag">Your target</span>' : ""}
      </span>`;
    const classes = `order ${order.element}${chosen ? " selected" : ""}`;
    return pitching
      ? `<button type="button" class="${classes}" data-action="order" data-value="${index}" data-key="order-${index}" aria-pressed="${chosen}">${body}</button>`
      : `<div class="${classes}">${body}</div>`;
  }).join("");
  return `<div class="orders" role="group" aria-label="Available orders">${items}</div>`;
}

function renderHand() {
  const committed = match.phase === "finish" ? match.pitches[match.player].card : null;
  return `<div class="hand" role="group" aria-label="Your cards">${cards.map((card) => {
    const used = card.id === committed;
    const chosen = card.id === match.choice.card;
    return `<button class="card ${card.element}" type="button" data-action="card" data-value="${card.id}"
      data-key="card-${card.id}" aria-pressed="${chosen}" ${used ? "disabled" : ""}>
      <span class="card-head">
        <span class="sigil" aria-hidden="true"></span>
        <span class="card-element">${card.element}</span>
      </span>
      <span class="card-name">${card.name}</span>
      <span class="card-rule">${used
        ? '<span class="card-status">Committed to your pitch</span>'
        : `<b>${card.technique}</b><span>${card.rule}</span>`}</span>
    </button>`;
  }).join("")}</div>`;
}

function renderHint() {
  if (!canLock()) {
    if (match.phase === "finish") return "Pick an unused card to finish your brew.";
    return match.choice.card ? "Choose an order." : match.choice.order === null ? "Choose an order and a card." : "Choose a card as your ingredient.";
  }
  if (match.phase === "pitch") {
    return cardById(match.choice.card).element === market()[match.choice.order].element
      ? "Preferred ingredient · <strong>+1 Quality</strong>"
      : "This ingredient fulfills the order and earns 0 match points.";
  }
  const order = selectedOrder();
  const pitch = match.pitches[match.player];
  const same = brew(market(), pitch, match.choice, order).quality;
  const separate = brew(market(), pitch, match.choice, 1 - order).quality;
  return same === separate
    ? `<strong>${same} Quality</strong> before the customer bonus`
    : `Same order <strong>${same} Quality</strong> · Different orders <strong>${separate} Quality</strong>`;
}

function renderDecision() {
  const pitching = match.phase === "pitch";
  const phase = pitching ? "Pitch a recipe" : "Finish your brew";
  const lead = match.mode === "local" ? `${names()[match.player]} · ` : "";
  return `
    <div class="phase-head">
      <div>
        <h2 id="phase-title" tabindex="-1">${lead}${phase}</h2>
        <p class="phase-note">${pitching
          ? "Commit an ingredient to one of the public orders."
          : "Keep your order and use a technique, or pivot with a new ingredient."}</p>
      </div>
      ${match.seconds ? '<span id="clock-display" class="clock"></span>' : ""}
    </div>
    ${renderOrders()}
    ${pitching ? "" : `
      <div class="finish-modes" role="group" aria-label="Finish mode">
        <button type="button" class="mode-button" data-action="mode" data-value="stay" data-key="mode-stay"
          aria-pressed="${match.choice.mode === "stay"}">Stay and use technique</button>
        <button type="button" class="mode-button" data-action="mode" data-value="pivot" data-key="mode-pivot"
          aria-pressed="${match.choice.mode === "pivot"}">Pivot for +2 Quality</button>
      </div>`}
    <div class="hand-title"><h3>Your kit</h3><small>${pitching ? "Pick an ingredient" : "Pick a finish card"}</small></div>
    ${renderHand()}
    <div class="actions">
      <p class="choice-note" aria-live="polite">${renderHint()}</p>
      <button type="button" class="primary-button" data-action="lock" data-key="lock" ${canLock() ? "" : "disabled"}>${pitching ? "Lock pitch" : "Lock finish"}</button>
    </div>`;
}

function renderDelivery(delivery, index, result) {
  const label = names()[index];
  const description = match.mode === "solo" && index === 0 ? "Your delivery" : `${label} delivery`;
  const rows = [
    ["Ingredient match", delivery.match],
    [delivery.technique ?? "Rush delivery", delivery.technique ? delivery.techniquePoints : delivery.rush],
    ["Customer bonus", delivery.customerBonus],
  ];
  if (result.final) rows.push(["Earlier seals", result.sealsBefore[index]]);
  return `<section class="delivery ${delivery.order.element}" aria-label="${description}">
    <div class="delivery-header"><span class="sigil" aria-hidden="true"></span><h3>${label}</h3></div>
    <div><p class="delivery-order">${delivery.order.title}</p>
      <p class="delivery-recipe">${delivery.ingredient.name} · ${delivery.rush ? "Pivoted" : "Stayed"}</p></div>
    <dl>
      ${rows.map(([title, points]) => `<div><dt>${title}</dt><dd>+${points}</dd></div>`).join("")}
      <div class="total-line"><dt>${result.final ? "Final total" : "Delivery score"}</dt><dd>${result.totals[index]}</dd></div>
    </dl>
  </section>`;
}

function renderResults() {
  const result = match.history.at(-1);
  const winner = result.winner === null ? "Draw" : result.winner === 0 && match.mode === "solo"
    ? "You win" : `${names()[result.winner]} wins`;
  const subtitle = result.final
    ? "The final totals include the seals from Days 1 and 2."
    : result.winner === null ? "Both deliveries scored the same. The day awards zero seals."
      : `${names()[result.winner]} ${result.winner === 0 && match.mode === "solo" ? "earn" : "earns"} one seal.`;
  return `<div class="phase-head"><div>
    <h2 id="phase-title" tabindex="-1">${result.final ? "Match result" : `Day ${result.day + 1}`} · ${winner}</h2>
    <p class="phase-note">${subtitle}</p>
  </div></div>
  <div class="delivery-grid">${result.deliveries.map((delivery, index) => renderDelivery(delivery, index, result)).join("")}</div>
  <div class="result-button"><button type="button" class="primary-button" data-action="${result.final ? "replay" : "next"}">
    ${result.final ? "Play again" : result.day === 1 ? "Go to final" : "Next day"}
  </button></div>`;
}

function updateClock() {
  if (match.deadline === null) return;
  const remaining = Math.ceil((match.deadline - Date.now()) / 1000);
  if (remaining <= 0) {
    lockChoice(true);
    return;
  }
  const clock = document.querySelector("#clock-display");
  if (clock && clock.textContent !== `${remaining}s`) {
    clock.textContent = `${remaining}s`;
    clock.setAttribute("aria-label", `${remaining} seconds left`);
    clock.classList.toggle("low", remaining <= 5);
  }
}

function render({ heading = false } = {}) {
  const key = document.activeElement?.dataset.key;
  renderScoreboard();
  renderLedger();
  if (match.cover !== null) board.innerHTML = renderHandoff();
  else if (match.phase === "result") board.innerHTML = renderResults();
  else board.innerHTML = renderDecision();
  if (heading) document.querySelector("#phase-title")?.focus({ preventScroll: true });
  else if (key) board.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  updateClock();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  const { action, value } = button.dataset;
  if (match.deadline !== null && Date.now() >= match.deadline && board.contains(button)) {
    lockChoice(true);
    return;
  }
  switch (action) {
    case "rules":
      rulesDialog.showModal();
      break;
    case "setup":
      form.elements.mode.value = match.mode;
      form.elements.clock.value = String(match.seconds);
      setupDialog.showModal();
      break;
    case "ready":
      match.cover = null;
      startClock();
      render({ heading: true });
      break;
    case "order":
      match.choice.order = Number(value);
      render();
      break;
    case "mode":
      match.choice.mode = value;
      render();
      break;
    case "card":
      match.choice.card = value;
      render();
      break;
    case "lock":
      lockChoice();
      break;
    case "next":
      match.day += 1;
      startDay();
      render({ heading: true });
      break;
    case "replay":
      newMatch(match.mode, match.seconds);
      break;
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const settings = new FormData(form);
  setupDialog.close();
  newMatch(settings.get("mode"), Number(settings.get("clock")));
});

newMatch();
window.setInterval(updateClock, 180);
