function effectStyle(effect) {
  if (effect.kind === "targeted") return "targeted";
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
    let frame = frames.at(-1);
    const statusWithHit = effect.kind === "status" && frame?.style === "hit" && frame.targets.has(effect.target);
    if (!frame || frame.source !== source || (frame.style !== style && !statusWithHit)) {
      frame = { style, source, targets: new Map() };
      frames.push(frame);
    }
    addResult(frame, effect);
  }
  return frames;
}

function summarize(frame) {
  const results = [...frame.targets.values()];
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
  marker.append(shapes, badge);
  if (result.leaves) {
    host.style.setProperty("--effect-duration", `${duration}ms`);
    host.classList.add("effect-leaving");
  }
  host.append(marker);
  return marker;
}

export async function playBattleEffects(arena, effects, announcement) {
  const frames = effectFrames(effects);
  const budget = Math.max(340, Math.floor(2600 / frames.length));
  const banner = arena.querySelector(".arena-message");
  const summary = frames.map(summarize).join(". ");
  const readable = frames.flatMap((frame) => [...frame.targets.values()].map((result) =>
    `${frame.source} on ${result.name}: ${result.labels.join(", ")}.`));
  announcement.textContent = readable.join(" ");

  for (const frame of frames) {
    const duration = Math.min(budget, frame.style === "targeted" ? 550 : 1050);
    const message = summarize(frame);
    banner.textContent = message;
    banner.title = message;
    const markers = [];
    for (const [key, result] of frame.targets) {
      const host = arena.querySelector(`[data-battle-target="${key}"]`);
      if (host) markers.push(showMarker(host, frame, result, duration));
    }
    await new Promise((resolve) => setTimeout(resolve, duration));
    for (const marker of markers) marker.remove();
  }
  return summary;
}
