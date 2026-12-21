export const pairs='wg pr ps capital-guild-firebrand fireball stasis snap white-slime luminous defense-potion'.split(' ').flatMap(id=>[id,id])
export const starterDeck={id:'workshop-fundamentals',name:'Workshop Fundamentals',cards:[...pairs,'acolyte'],face:'capital-guild-firebrand',plan:'Practice the basics with the deck from your duel against Gart.'}
export function editStep(cards){
 if(cards.includes('acolyte'))return ['remove','acolyte','1 / 3 · Make room for Gart.','− Lantern Acolyte']
 if(!cards.includes('gart'))return ['add','gart','2 / 3 · Fill the open slot.','+ Gart Bernstein']
 return ['use',undefined,'3 / 3 · Save your 21-card copy.','Save & use deck']
}
