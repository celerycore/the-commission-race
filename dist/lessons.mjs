import {card,presets} from './cards.mjs?v=light-alpha3a'
import {newGame,mulligan,lockAttacks,normalizeConfig} from './game.mjs?v=matchlog1'
export const lessons=[
["You’re Hired!","Gart","Gart","Quick, catch that flask! The blue one!","Miko","I’m Miko. Here, let me take that. Master Gart, weren’t you going to interview them first?","Gart","That was the interview. You’re our Workshop Assistant, Kōbōchō! Keep yours on the left standing. Get mine on the right down to zero hearts. I’ve left you just three."],
["Nothing Is Free","Miko","Miko","About your wages, Kōbōchō… First, let’s try paying for this Raider. It costs 2 Mana. We have 1. Suggestions, Master Gart?","Gart","Put it on my tab?","Miko","Your tab has its own shelf. Kōbōchō, can you find one more Mana? I’d like to see what we’re paying for."],
["Protect the Workshop!","Mizuki","Mizuki","Mizuki Harrow. I heard you got the Raiders walking. Did anyone show them how to stop? Gart, what’s rattling behind me?","Gart","It’s the good glassware. I’m trying to hold it very still.","Mizuki","Stay behind me. If that Raider gets through, we lose the Workshop. Let’s put a Shield in its way."],
["A Little Firepower","Aelune","Aelune","Good afternoon, Kōbōchō. I’m Aelune, Guildmaster of the Capital Guild. Shall we try a little Fire magic?","Gart","Just a moment. I only just put the glasses back.","Aelune","Then open the window, Gart. We’ll aim for my Workshop. Kōbōchō, see the +1 on Firebrand and the lock on Fireball?"],
["Not So Fast!","Edelweiss","Edelweiss","Edelweiss. You’ve stopped a Raider. Think you can stop me? Watch my front foot, Kōbōchō. When my heel lifts, I’m committed.","Gart","Could you lift it again? I was watching the sword.","Edelweiss","Too late, Gart. Kōbōchō, you have a moment before the blow lands. That’s your Interrupt. We’ve got Ice and 2 Mana. Freeze me."],
["Totally Prepared","Shiori","Shiori","I’m Shiori. Hold the paper flat, would you? I can paint a barrier to keep the next surprise out. Gart, what’s most precious to you?","Gart","The jar on the sill. It took me all morning to get the proportions right. …It’s soup.","Shiori","Then I’ll draw around the jar. Four points to spend, Kōbōchō. We’ll paint the barrier first. You can help me with the second coat."],
["The Real Deal","Gart","Gart","Miko, get the twenty-heart Workshops. And my good deck. The one I hid so I wouldn’t lose it.","Miko","Here you are, Master Gart. The bread can go back in the bread bin now.","Gart","…Thank you. Keep the chair, Kōbōchō. I’ll sit across from you. This time I’m playing to win."]
]
// Optional questions live beside the action. They never gate story progress.
export const questions=[
 null,
 ['What does Deploy mean?', 'Take a card from your hand and put it to work. Tap the Guard first. Deploy pays his 2 Mana and puts him on the field. I tried paying him in soup once.'],
 ['What’s Mana?', 'Our spending money for cards. The number in the corner is the price. Mana refills on your turn. Your wages, sadly, do not.'],
 ['How do I block?', 'Pick the threat first. Tap the attacking Raider, then our Shield. Confirm the pairing. Lock Combat makes them fight instead of letting the Raider hit us.'],
 ['Why can’t I just pay more?', 'For the gray +1, you can. A lock needs the matching element. Think of it as a very particular little door.'],
 ['What’s an Interrupt?', 'A moment when you can respond during a move. Tap Frostbound Stasis, tap me, then Queue Interrupt. I’ll keep my foot up. Briefly.'],
 ['Why let the Raider through?', 'This barrier catches the first 2 damage. If we block with a Unit, we won’t see the ink work. I tested it on my lunch before I risked Gart’s.'],
 ['What if I get stuck?', 'Tap Ask Gart under my portrait. I’ll explain the move and your cards. I draw the line at telling you how to beat me.']
]
export const catches=[
 ['Catch the flask','Good hands! You’re hired. I’m Gart Bernstein. I’m hiring for Falkirk Ruins Workshop!'],
 ['Catch both','Both? Oh, that’s where my tea went. You’re hired. I’m Gart Bernstein. I’m hiring for Falkirk Ruins Workshop!']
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
 if(n===3){
   // The first Shield attacks back, leaving the second one to defend.
   b.hp=4
   a.baseCapacity=a.capacity=a.mana=1
   field(b,'pr')
 }
 if(n===5){a.affinities=['Ice'];a.baseCapacity=a.mana=a.capacity=2}
 const attacker=field(b,n===5?'edelweiss':'pr')
 g.phase='attack';lockAttacks(g,[attacker.uid])
 }
 for(const p of [a,b])p.deck.sort((x,y)=>x.uid-y.uid)
 if(n===3)a.deck.unshift(take(a,'ps'))
 g.log=[{turn:g.turn,activeName:g.players[g.active].name,text:(n===1?'Capital Adventurers’ Guild · Practice · ':'Falkirk Ruins · ')+lessons[n-1][0]}]
 return g
}
