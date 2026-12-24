import { mechanics } from "./glossary.mjs?v=mana5";

const meanings = new Map(mechanics);
const aliases = {
  "Stun":"Stunned", "New":"New Unit", "This is new":"New Unit", "Ward when blocking":"Ward",
  "When Defeated":"Defeat", "On Defeat":"Defeat", "Defeated":"Defeat",
  "Sleeping":"Sleep", "Burning":"Burn", "Blinded":"Blind", "Confused":"Confuse",
  "Petrified":"Petrify", "Freeze":"Frozen", "Exhaust":"Exhausted", "Drops":"Drop",
  "Cannot block":"Can’t block", "Mocking · Anti-Air · Restless":"Mocking"
};
for (const [alias,term] of Object.entries(aliases)) meanings.set(alias,meanings.get(term));
meanings.set("On Hit Unit","Triggers when this Unit deals at least 1 combat damage to another Unit after prevention, including while blocking. Workshop damage does not count.");
meanings.set("Haste","Removes New immediately, allowing attacks on the deployment turn. Only a Unit with Haste or Persistent can block this attacker. A block already declared stays in place.");
meanings.set("Hidden","Cannot attack or block. Rival effects cannot target it. Random and field-wide effects still apply.");
meanings.set("Hide", meanings.get("Hidden"));
meanings.set("Thaw locked","This Unit cannot thaw while the lock lasts.");
meanings.set("Aqua Shield","Damage to this target becomes healing for the same amount this turn, up to maximum HP.");
meanings.set("Time Magic Condition","Haste, Slow and Stasis replace one another. Only one applies at a time.");
const symbols = {Persistent:"⚓", Haste:"⏩", Slow:"🐌", Stasis:"⏸️", Mocking:"🃏", Transformed:"🪵", Glitchy:"👾", Fragile:"🍷", Soaked:"💧", Frozen:"❄️", "Can’t block":"🚫", "Cannot block":"🚫"};
const keywords = ("Untargetable|Unanswerable|Cancel|Pierce|Continuous|Stun|Time Magic Condition|On Delete from hand|On Hit Workshop|On Hit Unit|On Hit|On Deploy|On Leave|On Defeat|When Defeated|On Thaw|Persistent|Haste|Slow|Stasis|Mocking|Glitchy|Transformed|Hidden|Hide|Quickstrike|Anti-Air|Aerial|Light Immunity|Fragile|Rush|Restless|Regenerate|Recycle|Drop|Drops|Auto|Usable Mana|Ward|Soaked|Freeze|Frozen|Petrify|Petrified|Blind|Blinded|Confuse|Confused|Burn|Burning|Sleep|Sleeping|Stunned|Exhaust|Exhausted|Can’t block|Cannot block|Sacrifice|Delete|Enchant|Attach|Unpreventable damage|Defeated").split("|");
const byName = new Map(keywords.map(k=>[k.toLowerCase(),k]));
const pattern = new RegExp("("+[...new Set(Object.values(symbols))].join("|")+")?\\s*\\b("+keywords.join("|")+")\\b","giu");

export function effectButton(term,label,icon,escape) {
  if (!meanings.get(term)) return escape(label);
  return `<button type="button" class="effect-help" data-effect-help="${escape(term)}" aria-expanded="false">${icon ? '<span aria-hidden="true">'+escape(icon)+'</span> ' : ''}<strong>${escape(label)}</strong></button>`;
}

export function interactiveRule(text,escape) {
  let output = "", start = 0;
  for (const match of text.matchAll(pattern)) {
    const [,icon,label] = match;
    const term = byName.get(label.toLowerCase());
    const offset = icon ? match.index : match.index + match[0].length - label.length;
    output += escape(text.slice(start,offset)) + effectButton(term,label,icon || symbols[term],escape);
    start = match.index + match[0].length;
  }
  return output + escape(text.slice(start));
}

export function enableHelp(panel) {
  panel.addEventListener("click",event=>{
    const trigger = event.target.closest("[data-effect-help]");
    if (!trigger) return;
    event.stopPropagation();
    const previous = panel.querySelector('[data-effect-help][aria-expanded="true"]');
    panel.querySelector(".effect-definition")?.remove();
    previous?.setAttribute("aria-expanded","false");
    if (previous === trigger) return;
    const info = document.createElement("div");
    info.className = "effect-definition";
    info.setAttribute("role","status");
    const term = trigger.dataset.effectHelp;
    info.textContent = term + " — " + meanings.get(term);
    trigger.setAttribute("aria-expanded","true");
    trigger.closest(".rule-effect,.live-effects,.field-legend").after(info);
    info.scrollIntoView({block:"nearest"});
  });
}
