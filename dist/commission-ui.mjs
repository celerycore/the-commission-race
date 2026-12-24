import { card, copyLimit, DECK_SIZE } from "./cards.mjs?v=wind3a";
import { configCost, deckCounts, FACILITIES } from "./game.mjs?v=wind3a";
import { rewardStock, hasBreak, rivalSingles, budget, capacity, stages, editLimit, editedDeck, objective, opponentConfig, opponentDeck, opponentName, PICK_LIMIT,
  recruitLimit, rivalPicks, round, routes, schools, starter } from "./commission.mjs?v=wind3a";

const workshops = config => [`${20 + config.reinforce} HP`, ...config.modules.map(id => FACILITIES[id].name)].join(" · ");
const cardNames = ids => [...deckCounts(ids)].map(([id, n]) =>
  (n > 1 ? `${n}× ` : "") + card(id).name).join(" · ");
const count = (map, key) => map.get(key) ?? 0;

export function commissionScreens({ button, mark, cardArt }) {
  function action(name, text, value, opts = {}) {
    return button("gc-" + name, text, { value, key: `gc-${name}-${value}`, ...opts });
  }

  function cardLabel(id, list = "deck") {
    const c = card(id);
    const stats = c.type === "Unit" ? ` · ${c.attack}/${c.hp}` : "";
    return `<button type="button" class="gc-card" data-action="card-details" data-value="${id}"
      aria-label="Details for ${c.name}" data-key="gc-${list}-${id}">
      ${cardArt(c)}
      <span><strong>${c.guildReward ? "🏅 " : ""}${c.named ? "★ " : ""}${c.name}</strong>
      <small>${c.cost} mana · <span class="gc-element">${c.element} · </span>${c.interrupt ? "Interrupt " : ""}${c.type}${stats}${c.unique ? " · Unique" : list === "source" && rivalSingles.includes(id) ? " · Limit 1" : ""}</small></span>
      ${mark(c.element, { iconOnly: true })}</button>`;
  }

  function inspect(ids, title) {
    const dialog = document.querySelector("#gc-deck");
    dialog.querySelector("h2").textContent = `${title} · ${ids.length}`;
    dialog.querySelector("section").innerHTML = [...deckCounts(ids)].map(([id, n]) =>
      `<div class="gc-row">${cardLabel(id)}<b>×${n}</b></div>`).join("");
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function progress(run) {
    if (run.randomizer) return `<strong>Stage ${Math.min(round(run),stages(run))} / 10 · ${run.history.length} won</strong>`;
    return `<ol class="gc-track" aria-label="Run progress">${Array.from({ length: stages(run) }, (_, i) => {
      const done = run.history[i] || (run.phase === "reward" && round(run) === i + 1);
      const current = !done && i === run.history.length + (run.phase === "reward" ? 1 : 0);
      return `<li class="${done ? "done" : ""}" ${current ? 'aria-current="step"' : ""}>
        <b>${done ? "✓" : i === stages(run) - 1 ? "♛" : i + 1}</b>
        <span>${i === stages(run) - 1 ? "Final" : `Duel ${i + 1}`}</span>
        <small>${capacity(run,i + 1)} max</small></li>`;
    }).join("")}</ol>`;
  }

  function portrait(id, info, controls, extra = "") {
    const school = schools[id];
    const art = id === "final" ? "velmira-vaelthorne" : school.art;
    const images = [art].flat().map(key => `<img src="${card(key).art}" alt="">`).join("");
    const role = id === "final" ? "Final duel" : school.role ?? starter(id).role;
    return `<article class="gc-portrait gc-${id}">
      <div class="gc-art">${images}<span>${role}</span></div>
      <div class="gc-copy"><h3>${opponentName(id)}</h3>${info}${extra}
      <div class="gc-actions">${controls}</div></div></article>`;
  }

  function opening(offers) {
    return `<header class="gc-banner">
      <p class="eyebrow">Solo roguelike &nbsp; / &nbsp; Five duels</p>
      <h2>The Grand Commission</h2>
      <p>Choose a rival at each fork. In Duel 4, face Riki &amp; Edelweiss or Stormglass Stampede before the Commissioner.</p>
    </header>
    <div class="gc-heading"><h3>Choose your starting deck</h3><span>21 cards · One defeat ends your run</span></div>
    <div class="gc-actions">${action("build", "Build deck", "manual")}${action("random", "Random deck", "random")}</div>
    <div class="gc-actions">${action("randomizer","Randomizer Run · 10 stages · Singleton","", {primary:true})}</div>
    <div class="gc-choices gc-start">${offers.map(id =>
      portrait(id, `<p>${starter(id).plan.split(/(?<=\.) /).slice(0, 2).join(" ")}</p>`,
        action("inspect", "View deck", id) + action("choose", "Choose deck", id, { primary: true, accessible: "Choose " + starter(id).name }))).join("")}
    </div>
    <p class="gc-hint">After each win, take 0–5 cards from the defeated deck and cut cards of your own. You can stay at 21 cards. Both decks start at 21 and the limit rises by 3 each win, up to 33. Workshop HP resets each duel.</p>`;
  }

  function workshop(run) {
    const { config } = run;
    const points = budget(run);
    if (!points) return '<p class="gc-hint">Your Workshop starts at 20 HP. Win to unlock 2 CP, then 4 CP after your second win.</p>';
    const remaining = points - configCost(config);
    return `<details class="gc-workshop" ${remaining ? "open" : ""}>
      <summary>Workshop · ${workshops(config)} <span>${remaining} / ${points} CP free</span></summary>
      <div class="gc-actions">${action("hp", "− HP", -1, { disabled: !config.reinforce })}
      ${action("hp", "+ HP", 1, { disabled: !remaining })}${action("clear", "Reset")}
      <small>1 CP per HP · Up to two facilities · Change before each duel</small></div>
      <div class="gc-facilities">${Object.entries(FACILITIES).map(([id, facility]) => {
        const pressed = config.modules.includes(id);
        return action("facility", `${facility.name} · ${facility.cp} CP<small>${facility.text}</small>`, id,
          { pressed, disabled: !pressed && (config.modules.length === 2 || remaining < facility.cp) });
      }).join("")}</div></details>`;
  }

  function routeScreen(run) {
    const ids = routes(run);
    if (run.randomizer) return `<div class="gc-heading"><h2>Choose one of three rivals</h2>
      ${action("inspect",`Your deck · ${run.deck.length}/${capacity(run)}`, "mine")}</div>
      <p class="gc-hint">No card repeats across these three decks. Rivals grow stronger each stage. One loss ends the run. After each win, take up to five cards and gain one slot. Keep at least 21 cards.</p>
      <p class="gc-goal">✧ Optional honor · <b>${objective(run).name}</b> · ${objective(run).text}</p>
      ${workshop(run)}
      <div class="gc-choices">${ids.map(id=>{
        const deck=opponentDeck(run,id), name=opponentName(id);
        const units=deck.filter(key=>card(key).type==="Unit");
        const art=units.map(key=>card(key).art).filter(Boolean).at(-1);
        const cost=(deck.reduce((sum,key)=>sum+card(key).cost,0)/deck.length).toFixed(1);
        return `<article class="gc-portrait"><div class="gc-art">${art ? `<img src="${art}" alt="">` : ""}<span>${units.length} Units · ${cost} avg. Mana</span></div>
          <div class="gc-copy"><h3>${name}</h3><p>${workshops(opponentConfig(run,id))}</p>
          <p>${cardNames(units.slice(-2))}</p><div class="gc-actions">${action("inspect",`View ${deck.length} cards`,id)}
          ${action("fight","Fight",id,{primary:true,accessible:"Fight "+name})}</div></div></article>`;
      }).join("")}</div>`;
    const last = round(run) === stages(run);
    const single = ids.length === 1;
    return `<div class="gc-heading"><h2>${last ? "Face the Commissioner" : round(run) === 4 ? "Duel 4 · Choose your rival" : "Choose your commission"}</h2>
      <div class="gc-actions">${action("inspect", `Your deck · ${run.deck.length}/${capacity(run)}`, "mine")}
      ${action("inspect", `Commissioner · ${opponentDeck(run, "final").length}`, "rival")}</div></div>
      <p class="gc-goal">✧ Optional honor · <b>${objective(run).name}</b> · ${objective(run).text}</p>
      <p class="gc-hint">Each rival carries one Draw Bow, one Luna Slime and one of each status card. Win to recruit them.</p>
      ${workshop(run)}
      <div class="gc-choices ${single ? "gc-final" : ""}">${ids.map(id => {
        const passed = ids.find(key => id !== key);
        const info = `<p>${workshops(opponentConfig(run, id))}</p>`;
        const extras = last
          ? `<p>Your rival started with ${starter(run.starter).name} and recruited from the paths you passed up.</p>`
          : single ? `<p><b>Required duel</b>Win this duel to face the Commissioner.</p>
            <p><b>Signature cards</b> ${cardNames([...schools[id].picks, ...schools[id].extras])}</p>`
          : `${schools[id].lineup ? "<p>Open Contract draws two cards. Rally Horn boosts the whole field. Target Fragile Units to break up the attack.</p>" : ""}<p><b>Signature cards</b> ${cardNames(schools[id].extras.length ? schools[id].extras : schools[id].picks)}</p>
            <p class="gc-forecast"><b>If you fight here, the Commissioner gets</b>${cardNames(rivalPicks(run, passed))}</p>`;
        return portrait(id, info, action("inspect", `View ${opponentDeck(run, id).length} cards`, id) +
          action("fight", last ? "Start final" : "Start duel", id, { primary: true, accessible: "Fight " + opponentName(id) }), extras);
      }).join("")}</div>`;
  }

  function rewards(run) {
    const { added, removed } = run.edits;
    const next = editedDeck(run);
    const totals = deckCounts(next);
    const taken = deckCounts(added);
    const cuts = deckCounts(removed);
    const trimming = run.phase === "trim";
    const limit = editLimit(run);
    const max = next.length >= limit;
    const excess = next.length - limit;
    const min = next.length === DECK_SIZE;
    function step(name, id, disabled, list = "source") {
      const label = { take: "Take", return: "Return", cut: "Remove", restore: "Restore" }[name];
      return action(name, label, id, { disabled, key: `gc-${list}-${name}-${id}`, accessible: label + " " + card(id).name });
    }
    const stock = trimming ? [] : [...deckCounts(rewardStock(run))];
    stock.sort(([a], [b]) => Number(!!card(b).commissionOnly) - Number(!!card(a).commissionOnly));
    const loot = stock.map(([id, copies]) => {
      const n = count(taken, id);
      const capped = count(totals, id) >= (run.randomizer ? 1 : recruitLimit(id));
      return `<div class="gc-row ${n ? "gc-picked" : ""}">
        ${cardLabel(id, "source")}<b>${n}/${copies}</b><div class="gc-edit">
        ${step("take", id, n === copies || capped || max || added.length >= PICK_LIMIT)}
        ${n ? step("return", id, min) : capped ? "<small>Copy limit</small>" : ""}</div></div>`;
    }).join("");
    const mine = [...new Set([...run.deck, ...added])].map(id => {
      const n = count(cuts, id);
      const kept = count(totals, id) - count(taken, id);
      return `<div class="gc-row ${n ? "gc-cut" : taken.has(id) ? "gc-picked" : ""}">
        ${cardLabel(id, "player")}<b>×${count(totals, id)}</b><div class="gc-edit">
        ${kept ? step("cut", id, min) : ""}
        ${n ? step("restore", id, max || count(totals, id) >= (run.randomizer ? 1 : taken.has(id) ? recruitLimit(id) : copyLimit(id))) : ""}
        ${!kept && !n ? step("return", id, min, "player") : ""}</div></div>`;
    }).join("");
    const missingBreak = run.requireBreak && !hasBreak(next);
    let hint = `You can continue with ${DECK_SIZE}–${limit} cards.`;
    if (excess > 0) hint = `Remove ${excess} more ${excess === 1 ? "card" : "cards"} to continue.`;
    else if (trimming) hint = "Your deck is ready.";
    else if (added.length === PICK_LIMIT) hint = min
      ? "Restore a removed card before returning a pick." : "All five picks used. Return one to pick another.";
    else if (max) hint = "Deck full. Remove a card to make room.";
    else if (min) hint = "At minimum. Take a card before removing one.";
    if(missingBreak) hint="Keep at least one card that Breaks Mana Capacity.";
    const passed = !run.randomizer && !trimming && routes(run).find(id => run.opponent !== id);
    const title = trimming ? "Adjust your saved deck" : `Victory over ${opponentName(run.opponent)}`;
    const stage = Math.min(stages(run), round(run) + (trimming ? 0 : 1));
    return `<div class="gc-heading"><h2>${title}</h2><span>${run.randomizer && round(run)===stages(run) ? "Final deck" : stage === stages(run) ? "Final" : "Duel " + stage} · ${limit === DECK_SIZE ? limit : `${DECK_SIZE}–${limit}`} cards</span></div>
      ${run.honor ? `<p class="gc-goal">✦ Honor earned · ${objective(run).name}</p>` : ""}
      ${trimming ? "<p>The deck limits changed. Choose which cards to remove before your next duel.</p>" :
        run.randomizer ? "<p>Take up to five different cards. Remove cards to make room. Keep at least 21 and only one copy of each card.</p>" + (run.requireBreak?"<p>Keep a Mana Capacity Break card. From stage 6, one rival per stage carries Mana Equalizer.</p>":"") : `<p>Take up to five cards total from Guild rewards 🏅 and the defeated deck. Guild rewards are limited to one copy. Earn an Honor or win three duels to unlock Unique rewards. You can stay at 21 or remove cards to make room. You can take Draw Bow, Luna Slime, status cards and Unique cards only if you don’t already have them. Other cards have a two-copy limit.</p>`}
      ${passed ? `<p class="gc-gains"><b>Commissioner’s picks</b> · ${cardNames(rivalPicks(run, passed))}</p>` : ""}
      <div class="gc-tally"><div role="status"><strong>${trimming ? "" : `${added.length}/${PICK_LIMIT} taken · `}${next.length}/${limit} cards</strong>
        <small>${hint}</small></div><div class="gc-actions">
        ${action("reset", "Reset", "", { disabled: !added.length && !removed.length })}
        ${action("commit", round(run) === stages(run) ? "Finish run" : "Continue", "", { primary: true, disabled: excess > 0 || missingBreak })}</div>
        ${trimming ? "" : '<div class="gc-jumps"><a href="#gc-loot">Rewards</a><a href="#gc-mine">Your deck</a></div>'}</div>
      <div class="gc-choices gc-lists">
        ${trimming ? "" : `<section id="gc-loot"><h3>${run.randomizer ? "Defeated deck" : "Guild rewards & defeated deck"} <small>Picked / available</small></h3>${loot}</section>`}
        <section id="gc-mine"><h3>Your deck <small>${removed.length} removed</small></h3>${mine}</section></div>`;
  }

  function summary(run) {
    const won = run.phase === "won";
    const honors = run.history.filter(entry => entry.honor).length;
    return `<header class="gc-banner"><p class="eyebrow">${run.history.length} / ${stages(run)} victories · ${honors} ${honors === 1 ? "honor" : "honors"}</p>
      <h2>${won ? "Grand Commission won" : "Run ended"}</h2>
      <p>${won ? run.randomizer ? "You won all ten stages." : "You defeated the Rival Commissioner." : `${opponentName(run.opponent)} defeated your Workshop.`}
      You started with ${run.randomizer ? "Randomizer Run" : run.customStart ? "Custom deck" : starter(run.starter).name} and finished with ${run.deck.length} cards.</p>
      <div class="gc-actions">${action("inspect", "Final deck", "mine")}
      ${action("new", "New run", "", { primary: true })}</div></header>
      ${run.history.map((entry, i) => `<p class="gc-history"><b>${i+1} · ${opponentName(entry.id)}${entry.honor ? " · ✦ " + objective(run, i).name : ""}</b>
        ${entry.added.length ? cardNames(entry.added) : "No cards taken"}${entry.removed.length ? ` · Removed ${cardNames(entry.removed)}` : ""}</p>`).join("")}`;
  }

  function view(run, offers, unsaved) {
    let screen;
    if (!run) screen = opening(offers);
    else if (run.phase === "route") screen = routeScreen(run);
    else if (["reward", "trim"].includes(run.phase)) screen = rewards(run);
    else if (run.phase === "duel") screen = `<header class="gc-banner">
      <p class="eyebrow">Duel ${round(run)} / ${stages(run)} · ${run.deck.length}/${capacity(run)} cards</p>
      <h2>${opponentName(run.opponent)}</h2>
      <p>${run.duel.phase === "over" ? "Duel complete" : `Turn ${run.duel.turn} · ${run.duel.players[0].hp} Workshop HP`}</p>
      ${action("resume", run.duel.phase === "over" ? "View result" : "Resume duel", "", { primary: true })}</header>`;
    else screen = summary(run);
    const active = run && !["won","lost"].includes(run.phase);
    return `<section class="gc" aria-label="The Grand Commission">
      ${run ? `<header class="gc-top"><div><p class="eyebrow">The Grand Commission</p>
        <strong>${run.randomizer ? "Randomizer Run" : run.customStart ? "Custom deck" : starter(run.starter).name}</strong></div>${progress(run)}
        ${active ? action("abandon", "Abandon run") : ""}</header>` : ""}
      ${unsaved ? '<p role="alert">Local saving is unavailable. Keep this tab open to continue your run.</p>' : ""}
      ${screen}</section>`;
  }
  return { view, inspect };
}
