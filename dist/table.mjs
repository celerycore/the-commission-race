// Artwork coordinates only. Unit limits, order, blocking and damage belong to the game.
const atlas = `
 spellblade-barrier-elf archer-barrier-elf radiant-barrier-elf elu-guild-assistant velmira-vaelthorne aelune
 duelist dungeon-survivor draw-bow sasha-navarro shiori-pictomancer riki
 adept edelweiss spark riona conductor celestine
 gart revenant evelyne celia-ivory-vanguard marble-golem number-five
 smith clockwork-kestrel brass-charger gloamroot-wardkeeper gloamroot-wind-scout artificer
 runner flanking-courier tidemote keeper courier sentry
 clayguard automaton windrunner glider strider last-light-courier
 familiar acolyte paladin informant foxfire-token will-o-wisp-token
 burning-shield clay earthen-rampart theocracy-initiate shade luna-slime
 sol-slime lookout terra-slime codex-slime astra-slime white-slime
 elysra black-slime prism-slime rosewood-elf brass-sentinel clockwork-swift
`.trim().split(/\s+/);

export function figure(id) {
  const i = atlas.indexOf(id);
  if (i < 0) return "";
  return `<span class="figurine" aria-hidden="true" style="background-position:${i%6*20}% ${Math.floor(i/6)*10}%"></span>`;
}

// Store preferences by duel and unit UID. There is no positional combat advantage.
const layouts = new WeakMap();
const order = [1,7,13,5,11,17,3,9,15,2,8,14,0,6,12,4,10,16];
function positions(game) {
  if (!layouts.has(game)) layouts.set(game,new Map());
  return layouts.get(game);
}

export function reserve(game, uid, tile) {
  if (tile != null) positions(game).set(uid,tile);
}

export function formation(game, board, count, opposing) {
  const seats = positions(game);
  const free = new Set(order);
  const cells = [];
  for (const {uid} of board) {
    const preferred = seats.get(uid);
    const square = free.has(preferred) ? preferred : free.values().next().value;
    seats.set(uid,square);
    free.delete(square);
    cells.push(square);
  }
  return cells.concat([...free]).slice(0,count).map(n => opposing ? n + 2 - 2*(n%3) : n);
}

export function atTile(n) {
  return `data-tile="${n}" style="--col:${n%3};--row:${Math.floor(n/3)}"`;
}

function landing(field, x, y) {
  const r = field.getBoundingClientRect();
  const used = new Set([...field.querySelectorAll('.field-entry')].map(el=>Number(el.dataset.tile)));
  const distance = n => Math.hypot(n%3 + .5 - 3*(x-r.left)/r.width,
    Math.floor(n/3) + .5 - 6*(y-r.top)/r.height);
  return order.filter(n=>!used.has(n)).sort((a,b)=>distance(a)-distance(b))[0];
}

// The finger stays on the destination. Keep the card toward the bottom so
// the player can see which tile or opposing Unit is being targeted.
export function dragPreview(drag, hit, event) {
  const {clientX:x,clientY:y} = event;
  const bounds = drag.table.getBoundingClientRect();
  const width = bounds.width, height = bounds.height;
  const gx = x-bounds.x, gy = y-bounds.y;
  const sy = height*.5 + gy*.215;
  // Anchor the lifted card over the center of the fan. Move it aside only
  // if the player aims at a tile immediately behind it.
  const near = Math.abs(gx - width*.5) < width*.22 && Math.abs(gy - sy) < height*.14;
  const sx = near ? width*(gx < width*.5 ? .76 : .24) : width*.5;
  const ghost = drag.ghost;
  const onBoard = gy < height*.66;
  ghost.style.left = bounds.x+(onBoard ? sx : gx)+'px';
  ghost.style.top = bounds.y+(onBoard ? sy : gy)+'px';
  drag.tile = null;
  if (hit?.matches('.battlefield') && drag.figure) {
    const tile = landing(hit,x,y);
    if (tile != null) {
      drag.tile = tile;
      if (!drag.landing) {
        drag.landing = document.createElement('div');
        drag.landing.className = 'landing';
        drag.landing.innerHTML = drag.figure;
        hit.append(drag.landing);
      }
      drag.landing.style.setProperty('--col',tile%3);
      drag.landing.style.setProperty('--row',Math.floor(tile/3));
    }
  }
  if (drag.landing && drag.tile == null) {
    drag.landing.remove();
    drag.landing = null;
  }
  if (!drag.line) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.classList.add('aim-line');
    svg.innerHTML = '<path class="trail"/><path class="tip" d="M0 0L-16 -7L-12 0L-16 7Z"/>';
    drag.table.append(svg);
    drag.line = svg;
  }
  drag.line.style.display = onBoard ? 'block' : 'none';
  const rect = (drag.landing || hit)?.getBoundingClientRect();
  const entryEdge = drag.landing ? Math.sign(sx-gx) * .42 : 0;
  const tx = rect ? rect.x + rect.width*(.5+entryEdge) - bounds.left : gx;
  const ty = rect ? rect.y + rect.height/2 - bounds.top : gy;
  const cy = Math.min(ty,sy)-width*.088;
  const cx = (tx+sx)*.5;
  const angle = Math.atan2(ty-cy,tx-cx)*180/Math.PI;
  drag.line.classList.toggle('locked',Boolean(hit));
  drag.line.firstChild.setAttribute('d',`M${sx} ${sy} Q${cx} ${cy} ${tx} ${ty}`);
  drag.line.lastChild.setAttribute('transform',`translate(${tx} ${ty}) rotate(${angle}) scale(${width/430})`);
}

const emblems = {
  flask: 'M9 2h6m-5 0v7L4 18q-1 4 3 4h10q4 0 3-4l-6-9V2M7 14h10',
  shield: 'M12 2L3 5Q2 17 12 22Q22 17 21 5ZM12 6v11M8 10h8',
  book: 'M12 7Q6 3 2 5v14q6-1 10 2q4-3 10-2V5Q18 3 12 7v14',
  spark: 'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z',
  blade: 'M4 20l5-5m-4-3 7 7m-4-5L18 3l4-1-1 5-10 10',
  bow: 'M3 3Q21 3 21 21L3 3M4 20L20 4m-6 0h6v6',
  gear: 'M9 2h6l1 3 4 1 2 5-3 2 1 4-4 4-4-2-4 2-4-4 1-4-3-2 2-5 4-1ZM16 12a4 4 0 1 0-8 0a4 4 0 1 0 8 0'
};

export function cardTrim(def,price,escape) {
  const role = def.subtype || '';
  const shape = def.id === 'gart' || role === 'Potion' ? 'flask' : def.interrupt ? 'spark'
    : def.type === 'Item' || /Artificer|Construct/.test(role) ? 'gear'
    : /Paladin|Guardian/.test(role) ? 'shield' : /Archer/.test(role) ? 'bow'
    : def.type === 'Tactic' || /Mage|Cleric|Pictomancer/.test(role) ? 'book' : 'blade';
  const name = def.named && def.type === 'Unit' ? def.characterName : def.name.split(',')[0];
  // Keep each line inside the exposed part of the parchment when cards overlap.
  const breaks = [...name.matchAll(/ /g)].map(m => m.index);
  const split = breaks.sort((a,b)=>Math.abs(a-name.length/2)-Math.abs(b-name.length/2))[0];
  const lines = name.length > 12 && split ? [name.slice(0,split),name.slice(split+1)] : [name];
  const longest = Math.max(...lines.map(line=>line.length));
  const size = name.length <= 8 ? 'short' : longest <= 10 ? 'medium' : longest <= 14 ? 'long' : 'extra';
  return `<span class="jewel-cost"><b>${price}</b></span>
    <span class="scroll-name ${size}"><span>${lines.map(line=>escape(line)).join('<br>')}</span></span>
    <svg class="seal" aria-hidden="true" viewBox="0 0 24 24"><path d="${emblems[shape]}"/></svg>`;
}
