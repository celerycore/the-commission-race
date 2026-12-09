function effectStyle(effect) {
  if (effect.kind === "targeted" || effect.kind === "deploy") return effect.kind;
  if (effect.kind === "clash") return "clash";
  if (effect.cardId === "fireball") return "fireball";
  if (effect.cardId === "icicle") return "icicle";
  return effect.kind === "hit" || effect.kind === "leave" ? "hit" : "status";
}

function addResult(frame, effect) {
  const previous = frame.targets.get(effect.target);
  if (previous) {
    if (effect.kind === "leave" && previous.leaves) return;
    previous.labels.push(effect.label);
    previous.leaves ||= effect.kind === "leave";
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
      const cause = frames.findLast((frame) => frame.style !== "targeted" && frame.targets.has(effect.target));
      if (cause) {
        addResult(cause, effect);
        continue;
      }
    }
    const style = effectStyle(effect);
    const source = style === "clash" ? "Clash" : effect.source ?? "Battlefield";
    const lane = effect.strike?.lane;
    let frame = frames.at(-1);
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

export async function playBattleEffects(arena, effects, announcement, action = "") {
  const frames = effectFrames(effects);
  const budget = Math.max(340, Math.floor(2600 / frames.length));
  const banner = arena.querySelector(".arena-message");
  const summary = frames.length ? summarize(frames.at(-1)) : action;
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
    const markers = [];
    for (const [key, result] of frame.targets) {
      const host = arena.querySelector(`[data-battle-target="${key}"]`);
      if (!host) continue;
      if (result.strike) {
        const origin = arena.querySelector(`[data-battle-target="${result.strike.origin}"]`);
        if (origin) markers.push(showStrike(arena, origin, host, result.strike, duration));
      }
      markers.push(showMarker(host, frame, result, duration));
    }
    await new Promise((resolve) => setTimeout(resolve, duration));
    for (const marker of markers) marker.remove();
  }
  return summary;
}
