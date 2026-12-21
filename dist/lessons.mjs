import {card,presets} from './cards.mjs?v=light-alpha3a'
import {newGame,mulligan,lockAttacks,normalizeConfig} from './game.mjs?v=matchlog1'
export const lessons=[
['You’re Hired!','Gart','Gart','Welcome to Falkirk Ruins Workshop! You’re our new Workshop Assistant. I’m Gart, the alchemist. Mind that flask!','Miko','Master Gart, you forgot orientation again. Our Assistant will run the temporary Workshop during the Race. That makes you Kōbōchō.','Gart','Right! First, let’s find our way around the table. I’ve set up a short practice duel. I’ll wait for you at each step.'],
['Nothing Is Free','Miko','Miko','I keep Gart’s ingredients in order. Let’s do the same with your Mana. That Raider costs two. How much do you have?','Gart','One. Could we put the rest on my tab?','Miko','No. Choose +1 Mana Boost during Attunement, then deploy the Raider. It can attack on your next turn.'],
['Protect the Workshop!','Mizuki','Mizuki','Mizuki Harrow. I hold the line. Your Workshop has one heart left and that Raider hits for two. Where do you want the Shield?','Gart','Between that thing and my glassware, please.','Mizuki','Pass to blocking. Assign the Practice Shield. Two ATK defeats the Raider and three HP lets the Shield survive. Counterattack next turn.'],
['A Little Firepower','Aelune','Aelune','I’m Aelune, Guildmaster of the Capital Guild. Gart asked me to keep this Fire demonstration small.','Gart','I said outdoors.','Aelune','Two Fire cards, five Mana. One costs extra. The other won’t budge until we attune Fire. Can you tell which is which?'],
['Not So Fast!','Edelweiss','Edelweiss','Watch the blade. When I commit to an attack, you have a moment to respond.','Gart','Two Mana in reserve. Ice already attuned.','Edelweiss','Play Frostbound Stasis on me in the Pre-Block Interrupt. Then send your Guard to finish the duel.'],
['Totally Prepared','Shiori','Shiori','Let me draw the plan with my Earth Core brush. Four Configuration Points, Kōbōchō. What do you want to protect?','Gart','The cupboard with the expensive ingredients.','Shiori','Fit Emergency Barrier, then reinforce twice. Let my Raider hit your barrier and counterattack with your Guard.'],
['The Real Deal','Gart','Gart','Miko, get the twenty-heart Workshops! And my good deck. The one I hid so I wouldn’t lose it.','Miko','You mean the one I found in the bread bin?','Gart','…Yes. That one.']
]
export function practice(n,pairs,conf){
 const ids=pairs.concat('acolyte'),enemy=ids.slice()
 if(n===4)ids[0]='aelune'
 if(n===5)enemy[0]='edelweiss'
 const defending=n===3||n===5||n===6
 const g=newGame([ids,enemy],{first:defending?1:0,names:['Your Workshop',lessons[n-1][1]],configurations:[n===6?conf:normalizeConfig(),normalizeConfig()]})
 mulligan(g,[]);mulligan(g,[])
 const [a,b]=g.players
 function take(p,id){for(const zone of [p.deck,p.hand]){const i=zone.findIndex(e=>e.id===id);if(i>=0)return zone.splice(i,1)[0]}throw Error(id)}
 function field(p,id){const u={...take(p,id),hp:card(id).hp,items:[],boost:0,ward:0,fresh:false,exhausted:false};p.board.push(u);return u}
 for(const p of [a,b]){p.deck.push(...p.hand);p.hand=[]}
 const hands=[[],['wg'],['pr'],[],['capital-guild-firebrand','fireball'],['stasis'],[]]
 a.hand=hands[n].map(id=>take(a,id))
 b.hp=[0,2,2,2,3,3,3][n]
 if(n===1){b.hp=3;a.mana=a.capacity=a.baseCapacity=2;g.phase='deploy'}
 if(n===4){field(a,'aelune');a.mana=a.capacity=a.baseCapacity=5}
 if(defending){
 if(n!==6)a.hp=1;field(a,n===3?'ps':'wg')
 if(n===5){a.affinities=['Ice'];a.baseCapacity=a.mana=a.capacity=2}
 const attacker=field(b,n===5?'edelweiss':'pr')
 g.phase='attack';lockAttacks(g,[attacker.uid])
 }
 for(const p of [a,b])p.deck.sort((x,y)=>x.uid-y.uid)
 g.log=[{turn:g.turn,activeName:g.players[g.active].name,text:'Practice position · '+lessons[n-1][0]}]
 return g
}
