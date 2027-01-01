import { playSound, playSampleEvents } from "./sound.mjs?v=time1";

// All cues live inside the arena. The decision clock stays paused until
// advance() has finished this replay, including when motion is reduced.
export async function showFieldCue(arena, panel, duration) {
  const layer = document.createElement("div");
  layer.className = "field-cue";
  layer.setAttribute("aria-hidden", "true");
  layer.style.setProperty("--cue-time", duration + "ms");
  layer.append(panel);
  arena.append(layer);
  try {
    await new Promise(resolve => setTimeout(resolve, duration));
  } finally {
    layer.remove();
  }
}

// Each face has a fixed position. Rotate the engine's result to the front
// without sampling the duel's random generator again.
const faces = [
  [0, 0, "5"], [90, 0, "19"], [0, 90, "159"],
  [0, -90, "1379"], [-90, 0, "13579"], [0, 180, "134679"],
];

function makeDie(roll) {
  const die = document.createElement("div");
  die.className = "status-die";
  die.dataset.roll = roll;
  const [x, y] = faces[roll - 1];
  die.style.setProperty("--land-x", -x + "deg");
  die.style.setProperty("--land-y", -y + "deg");
  faces.forEach(([ax, ay, pips], i) => {
    const face = document.createElement("span");
    face.className = "die-face";
    face.dataset.face = i + 1;
    face.style.transform = `rotateX(${ax}deg) rotateY(${ay}deg) translateZ(calc(var(--edge-size) / 2))`;
    for (const position of pips) {
      const pip = document.createElement("i");
      pip.style.gridArea = `${Math.ceil(position / 3)} / ${(position - 1) % 3 + 1}`;
      face.append(pip);
    }
    die.append(face);
  });
  return die;
}

function rollTitle(check) {
  return check.action === "recover" ? `${check.status} · Turn ${check.turn}` : `Confuse · ${check.action}`;
}

function rollNumbers(check) {
  return check.roll === null ? "Automatic recovery" : `Rolled ${check.roll} · Needed ${check.minimum}+`;
}

async function showCheck(arena, check, multiple) {
  const panel = document.createElement("div");
  panel.className = "status-check";
  panel.dataset.status = check.status;
  panel.dataset.outcome = check.success ? "success" : "failure";
  const line = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    panel.append(node);
  };
  line("small", rollTitle(check));
  line("strong", check.name);
  line("span", check.owner);
  if (check.roll !== null) {
    const stage = document.createElement("div");
    stage.className = "die-stage";
    stage.append(makeDie(check.roll));
    panel.append(stage);
    playSound("dice");
  }
  line("b", check.label);
  line("span", rollNumbers(check));
  const host = arena.querySelector(`[data-battle-target="${check.target}"]`);
  host?.classList.add("checking-status");
  try {
    const tumble = check.roll === null || reduceMotion() ? 0 : 570;
    await showFieldCue(arena, panel, tumble + (multiple ? 1060 : 1450));
  } finally {
    host?.classList.remove("checking-status");
  }
}

const statusCues = ["cleanse", "ribbon", "thaw", "on-thaw", "fragile", "rally"];
function effectStyle(effect) {
  if (["targeted", "deploy", ...statusCues].includes(effect.kind)) return effect.kind;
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
    if (effect.kind === "roll" || effect.kind === "recovery") {
      frames.push({ style: "check", check: effect, targets: new Map() });
      continue;
    }
    if (effect.kind === "targeted" && resolved.get(effect.cardId)?.has(effect.target)) continue;
    if (effect.kind === "leave" && !effect.source) {
      const cause = frames.slice().reverse().find((frame) => frame.style !== "targeted" && frame.targets.has(effect.target));
      if (cause) {
        addResult(cause, effect);
        continue;
      }
    }
    const style = effect.cue?.style ?? effectStyle(effect);
    const deployOrigin = effect.deployOrigin;
    const source = deployOrigin ? `On Deploy · ${effect.source}`
      : style === "clash" ? "Clash" : effect.source ?? "Battlefield";
    const lane = effect.strike?.lane;
    let frame = frames[frames.length - 1];
    const statusWithHit = effect.kind === "status" && frame?.style === "hit" && frame.targets.has(effect.target);
    if (!frame || frame.deployOrigin !== deployOrigin || frame.source !== source || frame.lane !== lane || (frame.style !== style && !statusWithHit)) {
      frame = { style, source, deployOrigin, lane, cue: effect.cue, targets: new Map() };
      frames.push(frame);
    }
    addResult(frame, effect);
  }
  return frames;
}

function summarize(frame) {
  if (frame.check) {
    const c = frame.check;
    return [c.name, rollTitle(c), rollNumbers(c), c.label].join(" · ");
  }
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
  if (frame.style === "ribbon") return `Ribbon · ${results[0].labels[0]} on ${results.length} Units`;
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
  if (["thaw", "fragile"].includes(frame.style) && !reduceMotion()) {
    for (let i = 0; i < 10; i++) {
      const shard = document.createElement("i");
      shard.style.setProperty("--angle", i * 36 + "deg");
      shapes.append(shard);
    }
  }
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

// Strike geometry is sampled before either Unit moves. Simultaneous counters
// share one contact point, then both cards return to their own slots.
async function combatContact(arena, frame, markers, duration, returns) {
  const hits = [];
  for (const [key, result] of frame.targets) {
    if (!result.strike) continue;
    const host = arena.querySelector(`[data-battle-target="${key}"]`);
    if (!host) continue;
    const origin = arena.querySelector(`[data-battle-target="${result.strike.origin}"]`);
    const hp = host.querySelector(".workshop-hp");
    hits.push({host, origin, hp, aim:hp || host, result, damage:result.labels.some(label => /^−[1-9]\d* HP/.test(label))});
  }
  if (!hits.length) return 0;
  const sprites = hits.some(h=>h.origin?.querySelector(".unit-sprite"));
  const moving = !reduceMotion() || (sprites && meleeMotion() && typeof Element.prototype.animate === "function");
  const windup = sprites ? Math.round(duration*.46) : Math.min(210, Math.round(duration * .28));
  const traveled = new Set();
  if (moving) {
    for (const {origin, aim, host, result} of hits) {
      if (!origin) continue;
      if (!reduceMotion()) markers.push(showStrike(arena, origin, aim, result.strike, duration));
      const a = origin.getBoundingClientRect(), b = aim.getBoundingClientRect();
      const dx = b.left+b.width/2-a.left-a.width/2, dy = b.top+b.height/2-a.top-a.height/2;
      const distance = Math.max(1, Math.hypot(dx,dy));
      const fraction = hits.some(h=>h.origin===host) ? .42 : Math.max(.3,1-a.width*.68/distance);
      const move = t => dx*t+"px "+dy*t+"px";
      if (traveled.has(origin)) continue;
      const motion = flySprite(origin,aim,hits.some(h=>h.origin===host),duration);
      if (motion) {
        returns.push(motion.finished.catch(()=>{}));
        traveled.add(origin);
        continue;
      }
      if (reduceMotion()) continue;
      origin.animate([
        {translate:"0px 0px",scale:1},
        {translate:move(-6/distance),scale:1.08,offset:.15,easing:"ease-in"},
        {translate:move(fraction),scale:1.03,offset:.5,easing:"ease-out"},
        {translate:"0px 0px",scale:1}
      ],{duration:windup*2});
      origin.animate([{zIndex:9},{zIndex:9}],windup*2);
    }
    playSampleEvents("Swing", 0, 1);
    await new Promise(resolve=>setTimeout(resolve,windup));
  }
  const cues = new Set(hits.map(h => h.result.strike.sound).filter(Boolean));
  if (hits.some(h => h.result.strike.blocked && !h.hp)) cues.add("Blocked");
  for (const cue of cues) playSampleEvents(cue, 0, 1);
  if (!moving) return 0;
  if (reduceMotion()) return windup;
  for (const {host,hp,aim,damage} of hits) {
    seal(arena,aim);
    if (!damage) continue;
    const box = aim.getBoundingClientRect(), field = arena.getBoundingClientRect();
    for (let i=0;i<12;i++) {
      const angle = i*Math.PI/6, reach = (hp?52:34)*(i%2?.65:1);
      const spark = transient(arena,"combat-spark",[
        {translate:"0px 0px",opacity:1},
        {translate:Math.cos(angle)*reach+"px "+Math.sin(angle)*reach+"px",opacity:0}
      ],320);
      spark.style.cssText = `position:absolute;pointer-events:none;z-index:15;left:${box.left+box.width/2-field.left}px;top:${box.top+box.height/2-field.top}px;width:3px;height:3px;background:#fffada;box-shadow:0 0 5px 2px #ffa128;rotate:45deg`;
    }
    const shake = [0,-1,.8,-.65,.45,-.25,0].map(n=>({translate:n*(hp?6:3)+"px "+Math.abs(n)*2+"px"}));
    if (hp) {
      const table = arena.closest(".sunset");
      if (table) {
        const r = table.getBoundingClientRect(), w = host.getBoundingClientRect();
        const panel = document.createElement("div");
        panel.className = "workshop-impact";
        panel.setAttribute("aria-hidden","true");
        panel.style.cssText = `position:absolute;inset:0;pointer-events:none;background-image:${getComputedStyle(table).backgroundImage};background-size:${r.width}px ${r.height}px;background-position:${r.left-w.left}px ${r.top-w.top}px`;
        host.prepend(panel);
        markers.push(panel);
        const motion = host.animate(shake,330);
        motion.onfinish = motion.oncancel = ()=>panel.remove();
      }
    } else {
      host.querySelector(".field-card")?.animate(shake,210);
      host.querySelector(".guard-sprite")?.animate([
        {backgroundPositionX:"71.428571%"},{backgroundPositionX:"71.428571%"}
      ],160);
    }
  }
  return windup;
}

import { flySprite, meleeMotion, reactToImpact } from "./unit-view.mjs?v=reactions1";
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

async function playBattleEffects(arena, effects, announcement, action = "", cinematic = false) {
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

  const multiple = frames.filter(frame => frame.check).length > 1;
  for (const frame of frames) {
    if (frame.check) {
      const c = frame.check;
      banner.textContent = banner.title = [rollTitle(c), c.name].join(" · ");
      announcement.textContent = c.owner + ". " + summarize(frame);
      await showCheck(arena, c, multiple);
      continue;
    }
    const statusCue = statusCues.includes(frame.style);
    const melee = frame.style === "clash" && meleeMotion() && [...frame.targets.values()].some(
      hit => hit.strike && arena.querySelector(`[data-battle-target="${hit.strike.origin}"] .unit-sprite`));
    const duration = melee ? 1320 : statusCue ? 1650 : frame.style === "clash"
      ? Math.max(700, Math.min(budget, 1050))
      : Math.min(budget, frame.style === "targeted" ? 550 : 1050);
    const message = frame.style === "targeted" && action ? action : summarize(frame);
    banner.textContent = banner.title = frame.deployOrigin ? frame.source : message;
    const customHit = cinematic && frame.style === "fireball";
    if (!customHit && ["lightning", "fireball", "ward"].includes(frame.style)) playSound(frame.style);
    const markers = [];
    if (frame.deployOrigin) {
      banner.classList.add("deploy-trigger");
      const origin = arena.querySelector(`[data-battle-target="${frame.deployOrigin}"]`);
      if (!reduceMotion()) {
        for (const key of frame.targets.keys()) {
          const host = arena.querySelector(`[data-battle-target="${key}"]`);
          if (!host || host === origin) continue;
          const aim = host.querySelector(".workshop-hp") || host;
          const beam = showStrike(arena, origin || banner, aim, {}, duration);
          beam.classList.add("deploy-bolt");
          markers.push(beam);
        }
        // The arrow travels for .31 of the duration after a .06 delay.
        await new Promise(resolve => setTimeout(resolve, duration * .37));
      }
      banner.textContent = banner.title = message;
    }
    if (statusCue) {
      playSound(frame.style);
      const result = frame.targets.values().next().value;
      const notice = document.createElement("div");
      notice.className = `status-notice status-${frame.style}`;
      const title = document.createElement("strong");
      title.textContent = frame.style === "on-thaw" ? "✦ On Thaw triggered" : result.labels[0];
      notice.setAttribute("role", "status");
      const who = document.createElement("span");
      who.textContent = frame.source + " · " + (frame.targets.size === 1 ? result.name : frame.targets.size + " Units");
      if (frame.style === "fragile") {
        title.textContent = "Fragile · Sacrificed";
        who.textContent = frame.cue.actor + " · " + frame.source + " → " +
          [...frame.targets.values()].map(target => target.name).join(", ");
      } else if (frame.style === "rally") {
        title.textContent = frame.cue.actor + " · Rally Horn";
        who.textContent = frame.cue.empty ? "No Units to boost" :
          result.labels[0] + " this turn · " + frame.targets.size + (frame.targets.size === 1 ? " Unit" : " Units");
      }
      notice.append(title, who);
      (arena.closest(".sunset") || arena).append(notice);
      markers.push(notice);
    }
    const returns = [];
    const elapsed = await combatContact(arena, frame, markers, duration, returns);
    for (const [key, result] of frame.targets) {
      const host = arena.querySelector(`[data-battle-target="${key}"]`);
      if (!host || frame.cue?.empty) continue;
      if (frame.style === "targeted") seal(arena,host);
      if (!customHit && !reduceMotion() && ["lightning", "fireball"].includes(frame.style)) {
        const source = arena.querySelector(".arena-message");
        const beam = showStrike(arena, source, host, {}, duration);
        beam.classList.add("cast-" + frame.style);
        markers.push(beam);
      }
      if (frame.deployOrigin) {
        seal(arena, host.querySelector(".workshop-hp") || host);
        if (frame.style === "hit") {
          playSound("impact");
          if (!reduceMotion()) host.querySelector(".field-card")?.animate([
            {translate:"0",filter:"brightness(1.9)"}, {translate:"-5px 2px"},
            {translate:"4px -1px"}, {translate:"-2px 0"}, {translate:"0",filter:"none"}
          ], {duration:270,easing:"ease-out"});
        }
      }
      reactToImpact(host, result.labels, {
        duration: Math.min(result.leaves ? 155 : 460, duration - elapsed)
      });
      const marker = showMarker(host, frame, result, duration);
      if (customHit) marker.querySelector(".battle-effect-shapes")?.remove();
      markers.push(marker);
    }
    await new Promise((resolve) => setTimeout(resolve, duration - elapsed));
    await Promise.all(returns);
    banner.classList.remove("deploy-trigger");
    for (const marker of markers) marker.remove();
  }
  return summary;
}


const reduceMotion = () => typeof Element.prototype.animate !== "function" ||
  globalThis.document?.documentElement?.classList?.contains("guild-low") ||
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

// A decorative copy travels to the actual slot. Never move the interactive card.
async function summonFlight(arena, entry, solo) {
  const target = entry.querySelector(".field-card");
  const art = target?.querySelector(".field-artwork > .card-art");
  if (!art) return;
  const board = arena.getBoundingClientRect(), box = target.getBoundingClientRect();
  if (!board.width || !box.height) return;
  const sign = entry.closest(".viewer-side") ? 1 : -1;
  const x = box.left + box.width / 2 - board.left - arena.clientLeft;
  const y = box.top + box.height / 2 - board.top - arena.clientTop;
  const w = solo ? Math.min(board.width * .35, board.height * .45) : box.width * 1.12;
  const h = w * 1.48;
  const dx = solo ? board.width * (.5 - sign * .12) - x : 0;
  const dy = solo ? board.height * .48 - y : 0;
  const duration = solo ? 820 : 520;
  const layer = document.createElement("div");
  layer.className = "summon-fx";
  layer.setAttribute("aria-hidden","true");
  layer.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  layer.style.setProperty("--aura",getComputedStyle(target).getPropertyValue("--color").trim() || "#ffdc90");
  layer.innerHTML = '<div class="summon-ring"></div><div class="summon-face"></div>';
  const face = layer.lastElementChild;
  face.append(art.cloneNode(true));
  if (solo) {
    const name = document.createElement("b");
    name.textContent = target.querySelector(".field-name")?.textContent.trim() || "";
    face.append(name);
  }
  arena.append(layer);
  const pose = (a,b,angle,scale) => `translate(${a}px,${b}px) perspective(640px) rotateY(${angle}deg) scale(${scale})`;
  const timing = {duration,fill:"both",easing:"linear"};
  let settle;
  try {
    settle = entry.animate([
      {opacity:0,scale:.88},{opacity:0,scale:.88,offset:.69},
      {opacity:1,scale:1.06,filter:"brightness(1.65)",offset:.82},
      {opacity:1,scale:1,filter:"brightness(1)"}
    ],timing);
    face.animate([
      {transform:pose(dx,dy+sign*h*.55,sign*78,.52),opacity:0,easing:"ease-out"},
      {transform:pose(dx,dy,0,1.05),opacity:1,offset:.27},
      {transform:pose(dx,dy,0,1),opacity:1,offset:.49,easing:"ease-in"},
      {transform:pose(0,0,0,box.width/w),opacity:1,offset:.71},
      {transform:pose(0,0,0,box.width/w),opacity:0,offset:.82},
      {opacity:0}
    ],timing);
    layer.firstElementChild.animate([
      {opacity:0,scale:.15,rotate:"-55deg"},
      {opacity:1,scale:.72,rotate:"0deg",offset:.67},
      {opacity:0,scale:1.28,rotate:"48deg"}
    ],timing);
    for (let i=0;i<12;i++) {
      const spark = document.createElement("i"), angle = i*Math.PI/6;
      const distance = box.width * (i%2 ? .72 : 1.15);
      layer.append(spark);
      spark.animate([{opacity:0},{opacity:1,offset:.16},
        {opacity:0,transform:`translate(${Math.cos(angle)*distance}px,${Math.sin(angle)*distance}px) scale(.2)`}],
        {delay:duration*.66,duration:duration*.34,fill:"both",easing:"ease-out"});
    }
    await settle.finished;
  } finally {
    settle?.cancel();
    layer.remove();
  }
}

const timeSymbols = {
  Haste: '<path d="M25 31 44 50 25 69 M51 31 70 50 51 69" fill="none" stroke="white" stroke-width="9"/>',
  Slow: '<path d="M31 26H69L58 45 51 50 58 55 69 74H31L42 55 49 50 42 45Z" fill="none" stroke="white" stroke-width="5"/><path fill="currentColor" d="M38 33H62L50 47ZM38 69H62L50 59Z"/>',
  Stasis: '<path fill="white" d="M32 29H45V71H32ZM55 29H68V71H55Z"/>'
};

async function signalTime(entries, announcement) {
  const sounds = new Set(), labels = [], overlays = [];
  for (const entry of entries) {
    if (!entry.isConnected) continue;
    const time = entry.dataset.time;
    const cue = document.createElement("span");
    cue.className = "time-pulse";
    cue.dataset.effect = time;
    cue.setAttribute("aria-hidden","true");
    cue.innerHTML = `<svg viewBox="0 0 100 100" focusable="false">
      <circle cx="50" cy="50" r="43" fill="#091326ed" stroke="currentColor" stroke-width="3"/>
      <circle class="time-dial" cx="50" cy="50" r="37" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="3 16.37"/>
      <g>${timeSymbols[time]}</g></svg>`;
    entry.append(cue);
    overlays.push(cue);
    sounds.add(time);
    labels.push(entry.querySelector(".field-name").textContent.trim() + " · " + time);
  }
  if (!overlays.length) return;
  try {
    if (announcement) announcement.textContent = labels.join(". ");
    for (const time of sounds) playSound("time" + time);
    await new Promise(resolve => setTimeout(resolve, reduceMotion() ? 480 : 760));
  } finally {
    overlays.forEach(cue => cue.remove());
  }
}

function transformPoof(entry) {
  const card = entry.querySelector(".field-card");
  if (!card?.animate) return;
  if (reduceMotion()) return card.animate([{filter:"brightness(1.4)"},{filter:"none"}],160).finished;
  const cloud = document.createElement("span");
  cloud.style.cssText = "position:absolute;inset:0;z-index:20;pointer-events:none";
  cloud.setAttribute("aria-hidden","true");
  entry.append(cloud);
  const motions = [card.animate([
    {opacity:0,scale:".65"}, {opacity:1,scale:"1.08",offset:.7}, {opacity:1,scale:"1"}
  ],380).finished];
  for(let i=0;i<10;i++){
    const angle = i * Math.PI / 5;
    const puff = document.createElement("i");
    puff.style.cssText = "position:absolute;left:19%;top:50%;width:62%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 38% 30%,white 22%,#eeeafa 62%,#b4a5cc 95%)";
    cloud.append(puff);
    const drift = i%2 ? 112 : 85;
    const x = Math.cos(angle)*drift, y = Math.sin(angle)*drift*1.35;
    motions.push(puff.animate([
      {transform:"translate(0,-50%) scale(.55)"},
      {transform:`translate(${x*.43}%,${y*.43-50}%) scale(1.35)`,opacity:1,offset:.28},
      {transform:`translate(${x}%,${y-85}%) scale(.65)`,opacity:0}
    ],{duration:490+i%3*42,easing:"ease-out",fill:"forwards"}).finished);
  }
  return Promise.allSettled(motions).finally(()=>cloud.remove());
}

async function arrivals(arena, previous, announcement) {
  const entries = [...arena.querySelectorAll(".field-entry")];
  const transformed = entries.filter(({dataset:d}) => {
    const old = previous.get?.(d.battleTarget)?.form;
    return old && old !== "vending" && d.form === "vending";
  });
  if (transformed.length) playSampleEvents("Poof",0,1);
  const poofs = transformed.map(transformPoof);
  const fresh = entries.filter(entry => !previous.has(entry.dataset.battleTarget));
  const changed = entries.filter(({dataset:d}) => {
    // Older callers supply the time signature directly, without a unit form.
    const prior = previous.get?.(d.battleTarget);
    const time = typeof prior === "string" ? prior : prior?.time;
    return Object.hasOwn(timeSymbols,d.time) && time !== d.time + ":" + d.until;
  });
  // Let the portrait land first, then signal the whole group with one sound per status.
  const flights = !reduceMotion() && fresh.length
    ? Promise.allSettled(fresh.map(entry => summonFlight(arena,entry,fresh.length===1))) : null;
  if (poofs.length) await Promise.allSettled(poofs);
  if (!changed.length) return flights;
  if (flights) await flights;
  await signalTime(changed, announcement);
  return flights;
}

export { playBattleEffects, announceTurn, arrivals };
