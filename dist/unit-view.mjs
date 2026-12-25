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
  sprite.animate([frame(sprite.classList?.contains("guard-sprite") ? 1 : 0,0),frame(2,.16),frame(3,.42),frame(2,.68),frame(sprite.classList?.contains("guard-sprite") ? 0 : 1,1)], duration);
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

export function flySprite(origin,aim,paired,duration) {
  const sprite = origin?.querySelector(".unit-sprite");
  if (!sprite || !aim || typeof sprite.animate !== "function") return false;
  const box = sprite.getBoundingClientRect();
  if (!box.width || !box.height) return false;
  const target = aim.querySelector(".unit-sprite") || aim;
  const style = getComputedStyle(sprite);
  const rival = Boolean(origin.closest(".rival-side"));
  const guard = sprite.classList.contains("guard-sprite");
  const reach = box.width * (paired ? .13 : .23);
  const {x,y} = travelPlan(box,target.getBoundingClientRect(),paired,reach);
  const layer = document.createElement("div");
  layer.className = "sprite-flight";
  layer.setAttribute("aria-hidden","true");
  layer.dataset.origin = origin.dataset.battleTarget;
  layer.style.cssText = `position:fixed;pointer-events:none;z-index:10000;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
  const actor = sprite.cloneNode(false);
  actor.className = guard ? "unit-sprite guard-sprite" : "unit-sprite";
  Object.assign(actor.style, {
    display:"block",width:"100%",height:"100%",imageRendering:"pixelated",
    backgroundImage:style.backgroundImage,backgroundSize:style.backgroundSize,
    backgroundPositionY:style.backgroundPositionY,backgroundRepeat:"no-repeat",
    transform:rival?"scaleX(-1)":"none",filter:"drop-shadow(0 3px 2px #120a1c80)"
  });
  layer.append(actor);
  document.body.append(layer);
  const key = (f,offset,easing="linear") => ({
    transform:`translate3d(${x*f}px,${y*f}px,0)`,offset,easing
  });
  const move = layer.animate([key(0,0),key(-.035,.12,"ease-in"),key(1,.46),
    key(1,.60,"ease-in-out"),key(0,.95),key(0,1)],duration);
  strikePose(layer,duration);
  // Leave the actual target, its badges and its hit box in the field.
  sprite.style.visibility = "hidden";
  const cleanup = () => { layer.remove(); sprite.style.removeProperty("visibility"); };
  move.onfinish = move.oncancel = cleanup;
  return true;
}

// Online moves redraw immediately. Use the old geometry, never pause priority
// or broadcast local view choices. Ignore duplicate snapshots of the same clash.
export function onlineSprites(arena,game,before) {
  if (!arena || !game.lastClash?.length || before ||
      globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const find = key => arena.querySelector('[data-battle-target="'+key+'"]');
  const moving = [];
  for (const {attacker,blocker,damageToAttacker} of game.lastClash) {
    const a = find("u"+Number(attacker.uid));
    const b = blocker ? find("u"+Number(blocker.uid)) : find("p"+(1-game.active));
    if (!a || !b) continue;
    const counter = blocker && damageToAttacker>0 && b.querySelector(".unit-sprite");
    if (flySprite(a,b,Boolean(counter),900)) moving.push(a.dataset.battleTarget);
    if (counter && flySprite(b,a,Boolean(a.querySelector(".unit-sprite")),900)) moving.push(b.dataset.battleTarget);
  }
  return moving;
}
