// Local presentation only. Unit IDs survive online snapshots and changes of tile.
const rows = ["regular","alternate-1","alternate-2","alternate-3","alternate-4"];
export function visualArt(unit,chapter) {
  if (unit.id !== "wg") return unit.specialArt;
  if (chapter === 1) return "gate";
  if (chapter === 5) return "patrol";
  return unit.uid % 2 ? "gate" : "patrol";
}
export function spriteRow(unit,chapter) {
  if (unit?.id === "wg") return visualArt(unit,chapter) === "patrol" ? 1 : 0;
  return unit?.id === "runner" ? rows.indexOf(unit.specialArt || "regular") : -1;
}

export function unitViews() {
  const selected = new Set();
  const key = (seat,unit) => [seat,unit.uid,unit.id].join("/");
  const active = (seat,unit) => spriteRow(unit) >= 0 && selected.has(key(seat,unit));
  return {
    active,
    toggle(seat,unit) {
      if (spriteRow(unit) < 0) return false;
      const id = key(seat,unit);
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
      return selected.has(id);
    },
    reset() { selected.clear(); }
  };
}

export function spriteMarkup(unit,chapter) {
  const row = spriteRow(unit,chapter);
  if (unit.id === "wg") return '<span class="unit-sprite guard-sprite" aria-hidden="true" style="--sprite-y:' + row*100 + '%"></span>';
  return row < 0 ? "" : '<span class="unit-sprite" aria-hidden="true" style="--sprite-y:' + row*25 + '%"></span>';
}

// Use discrete atlas columns at anticipation, dash, contact and recovery.
export function strikePose(entry,duration) {
  const sprite = entry.querySelector(".unit-sprite");
  if (!sprite) return;
  const frame = (column,offset) => ({
    backgroundPositionX: column*100/7 + "%", offset, easing:"steps(1,end)"
  });
  sprite.animate([frame(sprite.classList?.contains("guard-sprite") ? 1 : 0,0),frame(2,.16),frame(3,.38),frame(2,.76),frame(sprite.classList?.contains("guard-sprite") ? 0 : 1,1)], duration);
}

// Measure each actor before combat. A tile can be clipped by its parent or
// replaced by a network snapshot, so only the artwork travels above the board.
export function travelPlan(from,to,paired,reach) {
  const dx = to.left + to.width/2 - from.left - from.width/2;
  const dy = to.top + to.height/2 - from.top - from.height/2;
  const distance = Math.max(1,Math.hypot(dx,dy));
  const f = Math.max(.28,(paired ? .5 : 1) - reach/distance);
  return {x:dx*f, y:dy*f};
}

const flights = new Map();
let motionOptIn = false;
export function enableMeleeMotion() { motionOptIn = true; }
export function meleeMotion() {
  return motionOptIn || !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
export function cancelStep(key) {
  const current = flights.get(key);
  if (current?.preview) current.cleanup();
}

export function stepForward(origin) {
  if (!origin || !meleeMotion()) return;
  flySprite(origin,origin,false,680,true);
}

export function flySprite(origin,aim,paired,duration,preview=false,stationary=false) {
  const sprite = origin?.querySelector(".unit-sprite");
  if (!sprite || !aim || typeof sprite.animate !== "function") return false;
  const id = origin.dataset.battleTarget;
  flights.get(id)?.cleanup();
  const box = sprite.getBoundingClientRect();
  if (!box.width || !box.height) return false;
  const target = aim.querySelector(".unit-sprite, .workshop-hp") || aim;
  const style = getComputedStyle(sprite);
  const rival = Boolean(origin.closest(".rival-side"));
  const guard = sprite.classList.contains("guard-sprite");
  const reach = box.width * (paired ? .10 : .16);
  const {x,y} = stationary ? {x:0,y:0} : preview
    ? {x:(rival ? -1 : 1)*box.width*.33,y:0}
    : travelPlan(box,target.getBoundingClientRect(),paired,reach);
  const layer = document.createElement("div");
  layer.className = "sprite-flight";
  layer.setAttribute("aria-hidden","true");
  layer.dataset.origin = origin.dataset.battleTarget;
  layer.style.cssText = `position:fixed;pointer-events:none;z-index:10000;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
  const actor = document.createElement("span");
  actor.className = guard ? "unit-sprite guard-sprite" : "unit-sprite";
  Object.assign(actor.style, {
    display:"block",visibility:"visible",opacity:"1",width:"100%",height:"100%",imageRendering:"pixelated",
    backgroundImage:style.backgroundImage,backgroundSize:style.backgroundSize,
    backgroundPositionX:stationary ? style.backgroundPositionX : "42.857143%",backgroundPositionY:style.backgroundPositionY,backgroundRepeat:"no-repeat",
    transform:rival?"scaleX(-1)":"none",filter:"drop-shadow(0 3px 2px #120a1c80)"
  });
  // Keep the home pose hidden even if the board redraws during the return.
  const mask = document.createElement("style");
  mask.textContent = '#battlefields [data-battle-target="'+CSS.escape(id)+'"] .unit-sprite{visibility:hidden!important}';
  layer.dataset.motion = preview ? "step" : "strike";
  layer.append(actor,mask);
  document.body.append(layer);
  const key = (f,offset,easing="linear") => ({
    transform:`translate3d(${x*f}px,${y*f}px,0)`,offset,easing
  });
  const move = layer.animate([key(0,0),key(-.04,.09,"ease-in-out"),key(1,.46),
    key(1,.72,"ease-in-out"),key(0,1)],duration);
  if (preview) actor.animate([
    {backgroundPositionX:"28.571429%",easing:"steps(1,end)"},
    {backgroundPositionX:guard?"14.285714%":"0%",offset:.7,easing:"steps(1,end)"}
  ],duration);
  else if (!stationary) strikePose(layer,duration);
  // Leave the actual target, its badges and its hit box in the field.
  sprite.style.visibility = "hidden";
  const cleanup = () => {
    if (flights.get(id)?.cleanup !== cleanup) return;
    flights.delete(id);
    layer.remove();
    sprite.style.removeProperty("visibility");
  };
  flights.set(id,{preview,cleanup,actor});
  move.onfinish = move.oncancel = cleanup;
  return move;
}

// Only actual damage and explicit prevention are impact cues. Gaining Ward,
// a missed attack and a zero-power strike are not protection events.
export function impactPose(labels) {
  if (labels.some(label => /^−[1-9]\d* HP/.test(label))) return "hit";
  if (labels.some(label => /^(Damage prevented|Ward absorbed [1-9]\d*)$/.test(label))) return "protected";
}

const reactions = new WeakMap();
export function reactToImpact(host,labels,{duration=460,delay=0,snapshot=false}={}) {
  const pose = impactPose(labels);
  if (!pose || duration <= 0 || !meleeMotion()) return;
  const home = host.querySelector(".unit-sprite:not(.guard-sprite)");
  if (!home || !home.animate) return;
  const id = host.dataset.battleTarget;
  // Network snapshots replace the board at once. Keep a stationary target
  // at its old tile when it has no counterattack flight of its own.
  if (snapshot && !flights.has(id)) flySprite(host,host,false,delay+duration,false,true);
  const sprite = flights.get(id)?.actor || home;
  const frame = (column,offset) => ({
    backgroundImage:'url("./art/flicker-reactions.webp")',
    backgroundSize:"600% 500%", backgroundPositionX:column*20+"%",
    offset, easing:"steps(1,end)"
  });
  const frames = pose === "hit"
    ? [frame(0,0),frame(1,.22),frame(2,.58),frame(2,1)]
    : [frame(3,0),frame(4,.14),frame(5,.73),frame(5,1)];
  reactions.get(sprite)?.cancel();
  const animation = sprite.animate(frames,{duration,delay});
  reactions.set(sprite,animation);
  return animation;
}

// Online moves redraw immediately. Use the old geometry, never pause priority
// or broadcast local view choices. Ignore duplicate snapshots of the same clash.
export function onlineSprites(arena,game,before,effects=game.battleEffects || []) {
  if (!arena || !game.lastClash?.length || before || !meleeMotion()) return;
  const find = key => arena.querySelector('[data-battle-target="'+key+'"]');
  const moving = [];
  for (const {attacker,blocker,damageToAttacker} of game.lastClash) {
    const a = find("u"+Number(attacker.uid));
    const b = blocker ? find("u"+Number(blocker.uid)) : find("p"+(1-game.active));
    if (!a || !b) continue;
    const counter = blocker && damageToAttacker>0 && b.querySelector(".unit-sprite");
    if (flySprite(a,b,Boolean(counter),1320)) moving.push(a.dataset.battleTarget);
    if (counter && flySprite(b,a,Boolean(a.querySelector(".unit-sprite")),1320)) moving.push(b.dataset.battleTarget);
  }
  for (const effect of effects) {
    if (!effect.strike) continue;
    const host = find(effect.target);
    if (host) reactToImpact(host,[effect.label],{delay:650,snapshot:true});
  }
  return moving;
}
