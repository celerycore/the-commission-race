import { playSound } from "./sound.mjs?v=1.2.1";

function effectStyle(effect) {
  if (effect.kind === "targeted" || effect.kind === "deploy") return effect.kind;
  if (effect.kind === "clash") return "clash";
  if (effect.kind === "status" && effect.label.endsWith(" Ward")) return "ward";
  if (effect.kind === "hit" && ["arc", "lightning-punch", "static"].includes(effect.cardId)) return "lightning";
  if (effect.cardId === "fireball") return "fireball";
  if (effect.cardId === "icicle") return "icicle";
  return effect.kind === "hit" || effect.kind === "leave" ? "hit" : "status";
}

function addResult(frame, effect) {
  const previous = frame.targets.get(effect.target);
  if (previous) {
    if (effect.kind === "leave" && previous.leaves) return;
    previous.labels.push(effect.label);
    previous.leaves = previous.leaves || effect.kind === "leave";
  } else {
    frame.targets.set(effect.target, {
      name: effect.name, labels: [effect.label], leaves: effect.kind === "leave",
      source: effect.source, strike: effect.strike,
    });
  }
}

function effectFrames(effects) {
  const resolved = new Map();
  for (const effect of effects) {
    if (!effect.cardId || effect.kind === "targeted") continue;
    if (!resolved.has(effect.cardId)) resolved.set(effect.cardId, new Set());
    resolved.get(effect.cardId).add(effect.target);
  }

  const frames = [];
  for (const effect of effects) {
    if (effect.kind === "targeted" && resolved.get(effect.cardId)?.has(effect.target)) continue;
    if (effect.kind === "leave" && !effect.source) {
      const cause = frames.slice().reverse().find((frame) => frame.style !== "targeted" && frame.targets.has(effect.target));
      if (cause) {
        addResult(cause, effect);
        continue;
      }
    }
    const style = effectStyle(effect);
    const source = style === "clash" ? "Clash" : effect.source ?? "Battlefield";
    const lane = effect.strike?.lane;
    let frame = frames[frames.length - 1];
    const statusWithHit = effect.kind === "status" && frame?.style === "hit" && frame.targets.has(effect.target);
    if (!frame || frame.source !== source || frame.lane !== lane || (frame.style !== style && !statusWithHit)) {
      frame = { style, source, lane, targets: new Map() };
      frames.push(frame);
    }
    addResult(frame, effect);
  }
  return frames;
}

function summarize(frame) {
  const results = [...frame.targets.values()];
  const attack = results.find(({ strike }) => strike && !strike.counter);
  if (attack) {
    const blocked = attack.strike.blocked ? " · Blocked" : "";
    return `Lane ${frame.lane} · ${attack.source} → ${attack.name}${blocked} · ${attack.labels.join(" · ")}`;
  }
  if (results.length === 1) {
    const [result] = results;
    return `${frame.source} → ${result.name}: ${result.labels.join(" · ")}`;
  }
  const departures = results.filter((result) => result.leaves).length;
  return `${frame.source} → ${results.length} targets${departures ? ` · ${departures} left the field` : ""}`;
}

function showMarker(host, frame, result, duration) {
  const marker = document.createElement("span");
  marker.className = `battle-effect effect-${frame.style}`;
  marker.setAttribute("aria-hidden", "true");
  marker.style.setProperty("--effect-duration", `${duration}ms`);

  const shapes = document.createElement("span");
  shapes.className = "battle-effect-shapes";
  if (frame.style === "icicle") {
    for (let shard = 0; shard < 3; shard++) shapes.append(document.createElement("i"));
  }
  const badge = document.createElement("span");
  badge.className = "battle-effect-label";
  badge.textContent = result.labels.join(" · ");
  if (result.strike?.counter) marker.classList.add("effect-counter-hit");
  if (result.strike?.blocked) {
    marker.classList.add("effect-blocked-hit");
    const shield = document.createElement("span");
    shield.className = "battle-block-shield";
    shapes.append(shield);
    badge.textContent = `Blocked · ${badge.textContent}`;
  }
  marker.append(shapes, badge);
  if (result.leaves) {
    host.style.setProperty("--effect-duration", `${duration}ms`);
    host.classList.add("effect-leaving");
  }
  host.append(marker);
  return marker;
}

function showStrike(arena, from, to, strike, duration) {
  const bounds = arena.getBoundingClientRect();
  const origin = from.getBoundingClientRect();
  const target = to.getBoundingClientRect();
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  const dx = target.left + target.width / 2 - x;
  const dy = target.top + target.height / 2 - y;
  const path = document.createElement("span");
  path.className = `battle-strike${strike.counter ? " battle-counterstrike" : ""}`;
  path.setAttribute("aria-hidden", "true");
  path.style.left = `${x - bounds.left - arena.clientLeft}px`;
  path.style.top = `${y - bounds.top - arena.clientTop}px`;
  path.style.width = `${Math.hypot(dx, dy)}px`;
  path.style.setProperty("--strike-angle", `${Math.atan2(dy, dx)}rad`);
  path.style.setProperty("--effect-duration", `${duration}ms`);
  arena.append(path);
  return path;
}

async function playBattleEffects(arena, effects, announcement, action = "") {
  const frames = effectFrames(effects);
  const budget = Math.max(340, Math.floor(2600 / frames.length));
  const banner = arena.querySelector(".arena-message");
  const summary = frames.length ? summarize(frames[frames.length - 1]) : action;
  const readable = frames.flatMap((frame) => [...frame.targets.values()].map((result) => result.strike
    ? `Lane ${frame.lane}: ${result.source} ${result.strike.counter ? "strikes back at" : "attacks"} ${result.name}. ${result.strike.blocked ? "Blocked. " : ""}${result.labels.join(", ")}.`
    : `${frame.source} on ${result.name}: ${result.labels.join(", ")}.`));
  announcement.textContent = [action, ...readable].filter(Boolean).join(". ");
  if (!frames.length && action) {
    banner.textContent = action;
    banner.title = action;
    await new Promise((resolve) => setTimeout(resolve, 850));
  }

  for (const frame of frames) {
    const duration = frame.style === "clash"
      ? Math.max(700, Math.min(budget, 1050))
      : Math.min(budget, frame.style === "targeted" ? 550 : 1050);
    const message = frame.style === "targeted" && action ? action : summarize(frame);
    banner.textContent = message;
    banner.title = message;
    if (["lightning", "fireball", "ward"].includes(frame.style)) playSound(frame.style);
    const markers = [];
    for (const [key, result] of frame.targets) {
      const host = arena.querySelector(`[data-battle-target="${key}"]`);
      if (!host) continue;
      if (result.strike) {
        const origin = arena.querySelector(`[data-battle-target="${result.strike.origin}"]`);
        if (origin) markers.push(showStrike(arena, origin, host, result.strike, duration));
      }
      if (result.strike || frame.style === "targeted") seal(arena,host);
      if (!reduceMotion() && ["lightning", "fireball"].includes(frame.style)) {
        const source = arena.querySelector(".arena-message");
        const beam = showStrike(arena, source, host, {}, duration);
        beam.classList.add("cast-" + frame.style);
        markers.push(beam);
      }
      markers.push(showMarker(host, frame, result, duration));
    }
    await new Promise((resolve) => setTimeout(resolve, duration));
    for (const marker of markers) marker.remove();
  }
  return summary;
}


const reduceMotion = () => typeof Element.prototype.animate !== "function" ||
  (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
function transient(parent, className, frames, duration) {
  const node = document.createElement("div");
  node.className = className;
  node.setAttribute("aria-hidden","true");
  parent.append(node);
  const motion = node.animate(frames,{duration,easing:"ease-out"});
  motion.onfinish = motion.oncancel = () => node.remove();
  return node;
}

function seal(arena, target) {
  if (reduceMotion()) return;
  const box = target.getBoundingClientRect(), rect = arena.getBoundingClientRect();
  const halo = transient(arena,"impact-seal",[
    {scale:.15,opacity:0,rotate:"-50deg"},
    {scale:.66,opacity:1,offset:.32},
    {scale:1.16,opacity:0,rotate:"25deg"}
  ],490);
  halo.style.left = box.left + box.width/2 - rect.left - arena.clientLeft + "px";
  halo.style.top = box.top + box.height/2 - rect.top - arena.clientTop + "px";
}

function announceTurn(arena, turn, name, local) {
  if (reduceMotion()) return;
  const cue = transient(arena,"duel-cue",[{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.7},{opacity:0}],900);
  const title = document.createElement("strong"), owner = document.createElement("small");
  title.textContent = "TURN " + String(turn).padStart(2,"0");
  owner.textContent = name;
  cue.style.setProperty("--accent",local ? "#76ede1" : "#ff9c86");
  title.append(owner);
  cue.append(title);
  title.animate([{translate:local?"-12%":"12%",opacity:0},{translate:"0%",opacity:1}],{duration:260,easing:"ease-out"});
}

function arrivals(arena, previous) {
  if (reduceMotion()) return;
  for (const entry of arena.querySelectorAll(".field-entry")) {
    if (previous.has(entry.dataset.battleTarget)) continue;
    entry.animate([
      {translate:entry.closest(".viewer-side")?"-25% 15%":"25% 15%",scale:.64,opacity:0},
      {scale:1.07,opacity:1,filter:"brightness(1.65)",offset:.62},
      {translate:"0% 0%",scale:1,filter:"brightness(1)"}
    ],{duration:420,easing:"ease-out"});
    seal(arena,entry);
  }
}

export { playBattleEffects, announceTurn, arrivals };
