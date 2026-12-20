import { cards, commissionCards, copyLimit, DECK_SIZE } from "./cards.mjs?v=light-alpha3a";
import { deckCounts, randomDuelDeck, validCommissionDeck } from "./game.mjs?v=light-alpha3a";

export const pool = [...cards, ...commissionCards].filter(c => !c.token)
  .sort((a,b) => a.name.localeCompare(b.name));
const ids = new Set(pool.map(c => c.id));
export const legalStart = deck => validCommissionDeck(deck) && deck.length === DECK_SIZE && deck.every(id => ids.has(id));
export const randomStart = (random = Math.random) => randomDuelDeck(random, pool);


export function buildCommission(randomize, saved, start, escape) {
  const key = randomize ? "gc-random-v1" : "gc-builder-v1";
  let deck = [];
  try {
    const last = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(last) && last.length <= DECK_SIZE && last.every(id => ids.has(id)) &&
        [...deckCounts(last)].every(([id,n]) => n <= copyLimit(id))) deck = last;
  } catch {}
  if (randomize) deck = randomStart();
  const dialog = document.createElement("dialog");
  dialog.id = "gc-builder";
  dialog.setAttribute("aria-label", "Grand Commission deck builder");
  dialog.innerHTML = `<style>
    #gc-builder{width:min(94vw,680px);max-width:96vw;max-height:94dvh;padding:14px;box-sizing:border-box;background:#191827;color:#fff2d5;border:1px solid #ab8650;border-radius:14px}
    #gc-builder::backdrop{background:#090817bc}
    #gc-builder .tools,#gc-builder article{display:flex;gap:6px;align-items:center;margin:4px 0}
    #gc-builder :is(input,select,button){min-width:0;padding:8px;font-size:14px;min-height:38px}
    #gc-builder :is(input,select){background:#29263b;color:inherit;border:1px solid #82705d;border-radius:6px;flex:1;width:0}
    #gc-builder strong,#gc-builder article div{flex:1;min-width:0}
    #gc-builder article{border-top:1px solid #ffffff28;padding:6px 0;font-size:14px}
    #gc-builder article button{width:38px;font-size:18px}
    #gc-builder small{display:block;color:#d7c9b1;line-height:1.4}
    #gc-builder section{height:clamp(110px,45dvh,520px);overflow:auto;overscroll-behavior:contain}
    #gc-builder img{width:44px;height:66px;object-fit:cover;border-radius:4px}
    #gc-builder button:disabled{opacity:.45}
  </style>
  <div class="tools"><strong>Grand Commission</strong><button id="exit">Close</button></div>
  <div class="tools"><button id="roll">Randomize</button><button id="clear">Clear</button>
    <select aria-label="Load saved deck"><option value="">Load deck…</option>${saved.map((d,i)=>`<option value="${i}">${escape(d.name)}</option>`).join("")}</select></div>
  <div class="tools"><input type="search" aria-label="Search cards" placeholder="Name, element, type or rule"><button id="mine">My deck</button></div>
  <small id="status" aria-live="polite"></small>
  <section></section>
  <div class="tools"><strong id="total"></strong><button class="primary" id="start">Start run</button></div>`;
  document.body.append(dialog);
  const el = selector => dialog.querySelector(selector);
  const list = el("section"), search = el("input");
  let mine = false;
  function render() {
    const counts = deckCounts(deck);
    const query = search.value.trim().toLowerCase();
    const visible = pool.filter(c => (!mine || counts.has(c.id)) &&
      [c.name,c.element,c.type,c.subtype,c.rule].join(" ").toLowerCase().includes(query));
    el("#total").textContent = deck.length + " / " + DECK_SIZE + " cards";
    el("#start").disabled = !legalStart(deck);
    el("#mine").textContent = mine ? "All cards" : "My deck";
    el("#status").textContent = visible.length + " shown · " + pool.length + " non-token cards";
    list.innerHTML = visible.map(c => {
      const n = counts.get(c.id) || 0;
      const stats = c.type === "Unit" ? " · " + c.attack + "/" + c.hp : "";
      return `<article>${c.art ? `<img loading="lazy" src="${escape(c.art)}" alt="">` : ""}
        <div><b>${escape(c.name)}</b><small>${c.cost} · ${escape(c.element)} · ${c.type}${stats}${c.unique?" · Unique":""}</small>
        <small>${escape(c.rule || "")}</small></div>
        <button data-cut="${c.id}" aria-label="Remove ${escape(c.name)}" ${!n?"disabled":""}>−</button>
        <span>${n}/${copyLimit(c.id)}</span>
        <button data-add="${c.id}" aria-label="Add ${escape(c.name)}" ${n>=copyLimit(c.id)||deck.length>=DECK_SIZE?"disabled":""}>+</button></article>`;
    }).join("") || (query ? "No matching cards." : "Choose All cards to add cards.");
  }
  function update(next, preview) {
    deck = next;
    if (preview !== undefined) {
      mine = preview;
      search.value = "";
      list.scrollTop = 0;
    }
    render();
    try { localStorage.setItem(key, JSON.stringify(deck)); } catch { el("#status").textContent += " · Save unavailable"; }
  }
  list.onclick = e => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.add) update([...deck,b.dataset.add]);
    else update(deck.filter((_,i) => i !== deck.indexOf(b.dataset.cut)));
    list.querySelector(b.dataset.add ? '[data-add="'+b.dataset.add+'"]' : '[data-cut="'+b.dataset.cut+'"]')?.focus({preventScroll:true});
  };
  search.oninput = () => { list.scrollTop = 0; render(); };
  el("#mine").onclick = () => update(deck,!mine);
  el("#clear").onclick = () => update([],false);
  el("#roll").onclick = () => update(randomStart(),true);
  el("select").onchange = e => {
    const d = saved[e.target.value];
    if (d && legalStart(d.cards)) update([...d.cards],true);
    e.target.value = "";
  };
  el("#exit").onclick = () => dialog.close();
  el("#start").onclick = () => {
    if (!legalStart(deck)) return;
    dialog.close();
    start([...deck]);
  };
  dialog.onclose = () => dialog.remove();
  update(deck,randomize);
  dialog.showModal();
}
