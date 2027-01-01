import {perform} from './stage.mjs'
import {lessons} from './lessons.mjs?v=lesson4c'
let last,guide
export function coach(app,match,g,input,human,chosen,ready,canAttack,spoken){
 const table=app.querySelector('.sunset')
 if(!match||!table){last=null;return}
 const n=match.n,who=lessons[n-1][1],p=g.players[0],phase=g.phase
 const normal=table.querySelector('.phase-label p')?.textContent
 function line(){
 if(phase==='over'){
  if(match.final)return 'The duel is over. Tap Epilogue to finish the story.'
  if(g.winner===null)return 'A draw! Tap Continue to try again.'
  if(g.winner!==0)return 'Let’s try another round. Tap Continue.'
  if(n===7)return 'You beat me! Tap Talk to Gart. I have a question.'
  return ['','Your Guard landed 3 damage. No blocker! Tap Continue.','Paid in full. Tap Continue.','Shield still standing. Tap Continue.','A very small fire. Tap Continue.','You saw the opening. Tap Continue.','Not a drop spilled! Tap Continue to face Gart.'][n]
 }
 if(n===7&&!g.requests?.length&&!chosen){
  if(!human)return ['Where did I put that card?','Miko, you’re standing in my light.','Hang on. I had a perfectly good plan a moment ago.'][g.turn%3]
  if(phase==='mulligan')return 'Your call, Kōbōchō. Tap Ask Gart if you need a hand.'
  if(phase==='attune')return 'I promised Miko I wouldn’t peek at your hand.'
  if(phase==='deploy')return g.turn===1?'Look for Play on cards you can use now.':'What have you got up your sleeve?'
  if(phase==='attack')return canAttack?'I’m quite attached to that Workshop, you know.':'A quiet turn? I’ll take it.'
  if(phase==='block')return 'Here they come. I hope you kept a defender.'
  if(phase==='post-deploy')return 'Anything else before I take my turn?'
  return normal
 }
 if(!human&&n===1){
  if(g.active===0)return 'Nobody in the way! Watch our Guard hit for 3.'
  if(phase==='attune')return 'My turn! Watch my Mana go from 1 to 2.'
  if(phase==='deploy')return 'Mana Boost! I’m at 2. I’ll deploy nothing.'
  return 'No Units, no attack. Your turn next!'
 }
 if(!human&&n===3)return g.active===1?'Another Raider. Keep that fresh Shield close.':'We hit back. Watch their hearts.'
 if(!human)return g.active===1?'Watch your rival. Save Mana for an Interrupt.':'Give them a moment to respond.'
 if(g.requests?.length)return normal||'Resolve the card’s effect first.'
 if(chosen){
 if(!ready&&chosen.entry.id==='fireball'&&n===4)return 'Target my Workshop. Your two remaining Mana add two damage.'
 if(!ready&&chosen.entry.id==='stasis'&&n===5)return 'Target me, the attacking Glacial Blade.'
 return ready?(phase==='interrupt'?'Queue Interrupt to respond.':'Ready? Tap Deploy to play the card.'):normal
 }
 switch(phase){
 case 'mulligan':return 'I’d keep a cheap Unit. Tap cards to replace, or tap Keep Hand.'
 case 'attune':
 if(n===2&&g.turn===1)return 'Tap Mana Boost. That gives you two for the Practice Raider.'
 if(n===4&&g.turn===1)return 'Tap Fire to add Fire Attunement.'
 if(p.loss)return 'Recover restores one lost capacity and uses this Attunement.'
 return 'Attune an Element for your hand or take an available Mana Boost.'
 case 'deploy':
 if(g.turn===1&&n===1&&p.hand.length)return 'Select Workshop Guard in your hand. It costs two Mana.'
 if(n===2&&g.turn===1&&p.hand.length)return p.mana>=2?'Select Practice Raider and deploy it.':'Short on Mana? End Deploy and try on your next turn.'
 if(n===4&&g.turn===1&&p.hand.length)return p.affinities.includes('Fire')?'Select Fireball. Aim through the window.':'Attune Fire on your next turn to unlock Fireball.'
 if(n<=5)return 'End Deploy to move toward combat.'
 return 'Deploy a card. I’d save some Mana in case I try something.'
 case 'attack':return input.attackers.length?'Tap Attack to confirm your attackers.':!canAttack?'Skip Attack. Your new Units need time to ready.':n===1?'Select your Guard. It’s ready to attack now.':'Select a ready Unit to attack the rival Workshop.'
 case 'block':return input.blocksConfirmed?'Lock Combat when your blocks are set.':input.blocks.length?'Confirm your blockers.':n===3?(input.lane?'Tap Practice Shield to block.':'Tap the attacking Raider, then Practice Shield.'):normal
 case 'interrupt':
 if(n===5&&g.turn===1&&g.window.lane==='pre-block'&&p.hand.some(x=>x.id==='stasis')&&!g.window.used[0])return 'Now. Select Frostbound Stasis before blocks.'
 return n<=5?'Pass priority to let the next effect or combat step resolve.':normal
 case 'post-deploy':return 'Use any remaining Mana or tap End Turn.'
 default:return normal
 }
 }
 const text=spoken||line()||'Follow the highlighted battlefield prompt.'
 const key=who+text
 if(key!==last||!guide.querySelector('strong').textContent.startsWith(who)){
 guide=document.createElement('aside');guide.className='coach'
 guide.innerHTML='<div></div><section><strong></strong><span></span></section>'
 guide.querySelector('strong').textContent=who+'  ·  '+lessons[n-1][0]
 guide.querySelector('span').textContent=text
 last=key
 app.append(guide);perform(guide.firstChild,who,text)
 }else {
  guide.querySelector("strong").textContent=who+" · "+lessons[n-1][0]
  guide.querySelector("span").textContent=text
  guide.querySelector("section").scrollTop=0
  app.append(guide)
 }
}
