import {card,presets} from './cards.mjs?v=light-alpha3a'
import {newGame,mulligan,lockAttacks,normalizeConfig} from './game.mjs?v=matchlog1'
export const lessons=[
["You’re Hired!","Gart","Gart","You caught it! Excellent reflexes. You’re hired. I’m Gart Bernstein. Welcome to Falkirk Ruins Workshop. You can put the flask down now.","Miko","Master Gart, you were supposed to interview them. I’m Miko. During the Race, you’ll run our temporary Workshop. We call you Kōbōchō.","Gart","First order of business, Kōbōchō. Help me find my notes. Oh. You’re holding them upside down. Here, let’s start with this Guard."],
["Nothing Is Free","Miko","Miko","One Mana in the Workshop. Two on the Raider’s gem. Master Gart, how did you usually settle the difference?","Gart","Put it on my tab?","Miko","That tab has its own shelf. Choose Mana Boost, Kōbōchō. The Raider can deploy today and attack next turn."],
["Protect the Workshop!","Mizuki","Mizuki","Mizuki Harrow. Before you ask, yes, that’s a real Raider. One heart left. Where do you want my Shield?","Gart","Between that thing and my glassware, please.","Mizuki","Good. Let the attack come. Block with the Practice Shield. It hits for two and survives with one HP. Then we hit back."],
["A Little Firepower","Aelune","Aelune","Aelune, Guildmaster of the Capital Guild. Gart gave me permission to demonstrate a small fire.","Gart","I gave you directions to the courtyard.","Aelune","We’ll open a window. Here’s how Elemental Attunement works. Attune your Workshop to Fire, and Fire cards lose their extra Mana cost or unlock. Let’s try it."],
["Not So Fast!","Edelweiss","Edelweiss","You’ve been watching my sword, Kōbōchō. Watch my feet. Once I step forward, I’ve committed to the attack.","Gart","Edelweiss, could you do that again? I was writing down the bit about the feet.","Edelweiss","Once is enough. You have Ice and two Mana. Use Frostbound Stasis before blocks. Your Guard can finish this on your turn."],
["Totally Prepared","Shiori","Shiori","Shiori here. Hold this corner while I draw. Four Configuration Points and one Earth Core brush. What are we protecting?","Gart","The cupboard with the expensive ingredients. And the little jar behind it. That’s my lunch.","Shiori","I’ll draw a door this time. Fit Emergency Barrier and reinforce twice. Let the Raider through. We’ll see if my ink holds."],
["The Real Deal","Gart","Gart","Miko, bring out the twenty-heart Workshops. And my good deck. The one I put somewhere safe.","Miko","The bread bin, Master Gart. I’ve taken the crumbs out of the sleeves.","Gart","…Thank you. Kōbōchō, come sit across from me. I want to see what you do when I stop telling you what to do."]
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
