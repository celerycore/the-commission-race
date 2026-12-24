// Physical order in art/unit-types.svg, independent of the race filter order.
const slots = ["Human","Elf","Demon","Slime","Beastkin","Undead","Homunculus","Construct","Bird"];
const symbols = {Elemental:"💠",Beast:"🐾",Spirit:"👻",Siren:"🐚",Goblin:"👺"};

export function identityBadges(definition, labels=false) {
  if (!definition.identities?.length) return "";
  const icons=definition.identities.map(name=>{
    const index=slots.indexOf(name);
    const style=index<0
      ? "background:#271f39;display:inline-grid;place-items:center;font-size:calc(var(--seal, 1.35rem) * .72);line-height:1"
      : "background-position:"+100*index/(slots.length-1)+"% 50%";
    return `<span class="identity" title="${name}"><span class="identity-icon" style="${style}" role="img" aria-label="${name}">${symbols[name]??""}</span>${labels ? name : ""}</span>`;
  });
  return `<span class="unit-identities">${icons.join("")}</span>`;
}
