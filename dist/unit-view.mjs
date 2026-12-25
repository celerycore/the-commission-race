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

// The existing combat animation drives travel and contact. Only change poses here.
export function strikePose(entry,duration) {
  const sprite = entry.querySelector(".unit-sprite");
  if (!sprite) return;
  const frame = (column,offset) => ({
    backgroundPositionX: column*100/7 + "%", offset, easing:"steps(1,end)"
  });
  sprite.animate([frame(sprite.classList?.contains("guard-sprite") ? 1 : 0,0),frame(2,.16),frame(3,.42),frame(0,.72),frame(1,1)], duration);
}
