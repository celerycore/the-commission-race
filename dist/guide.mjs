import {perform} from './stage.mjs'
import {lessons} from './lessons.mjs?v=fire7'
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
  if(n===7)return 'You beat me! Tap Talk to Gart to join me at the table.'
  return ['','Your Guard landed the final hit. Tap Continue.','That extra Mana paid off. Tap Continue.','The Shield survived and struck back. Tap Continue.','Three damage, right on target! Tap Continue.','You stopped my strike in time. Tap Continue.','Your barrier held. Tap Continue to face Gart.'][n]
 }
 if(!human&&n===1){
  if(g.active===0)return 'No blocker in the way! Watch their Workshop lose its last 3 HP.'
  if(phase==='attune')return 'The rival gets to choose a boost now. Just watch.'
  if(phase==='deploy')return 'They took more Mana and chose to play no cards.'
  return 'No rival Units can attack. Your turn is next.'
 }
 if(!human)return g.active===1?'Watch the rival’s move. Save Mana for an Interrupt.':'Give them a moment to respond.'
 if(g.requests?.length)return normal||'Resolve the card’s effect first.'
 if(chosen){
 if(!ready&&chosen.entry.id==='fireball'&&n===4)return 'Target my Workshop. Your two remaining Mana add two damage.'
 if(!ready&&chosen.entry.id==='stasis'&&n===5)return 'Target me, the attacking Glacial Blade.'
 return ready?(phase==='interrupt'?'Queue Interrupt to respond.':'Tap Deploy to commit the card.'):normal
 }
 switch(phase){
 case 'mulligan':return 'Kōbōchō, keep an affordable Unit. Tap cards to replace or keep your hand.'
 case 'attune':
 if(n===2&&g.turn===1)return 'Tap Mana Boost. That gives you two for the Practice Raider.'
 if(n===4&&g.turn===1)return 'Tap the Fire symbol to attune. Save all five Mana.'
 if(p.loss)return 'Recover restores one lost capacity and uses this Attunement.'
 return 'Attune an Element for your hand or take an available Mana Boost.'
 case 'deploy':
 if(g.turn===1&&n===1&&p.hand.length)return 'Select Workshop Guard in your hand. It costs two Mana.'
 if(n===2&&g.turn===1&&p.hand.length)return p.mana>=2?'Select Practice Raider and deploy it.':'Short on Mana? End Deploy and try on your next turn.'
 if(n===4&&g.turn===1&&p.hand.length)return p.affinities.includes('Fire')?'Select Fireball. I’m on your field, ready to cast!':'Attune Fire on your next turn to unlock Fireball.'
 if(n<=5)return 'End Deploy to move toward combat.'
 return 'Deploy a Unit or Tactic. Keep Mana for a response if you need it.'
 case 'attack':return input.attackers.length?'Tap Attack to confirm your attackers.':!canAttack?'Skip Attack. Your new Units need time to ready.':n===1?'Select your Guard. It’s ready to attack now.':'Select a ready Unit to attack the rival Workshop.'
 case 'block':return input.blocksConfirmed?'Lock Combat when your blocks are set.':input.blocks.length?'Confirm your blockers.':n===3?(input.lane?'Tap Practice Shield to block.':'Tap the attacking Raider, then Practice Shield.'):normal
 case 'interrupt':
 if(n===5&&g.turn===1&&g.window.lane==='pre-block'&&p.hand.some(x=>x.id==='stasis')&&!g.window.used[0])return 'Select Frostbound Stasis now, before blocking.'
 return n<=5?'Pass priority to let the next effect or combat step resolve.':normal
 case 'post-deploy':return 'Use any remaining Mana or tap End Turn.'
 default:return normal
 }
 }
 const text=spoken||line()||'Follow the highlighted battlefield prompt.'
 const key=who+text
 if(key!==last){
 guide=document.createElement('aside');guide.className='coach'
 guide.innerHTML='<div></div><section><strong></strong><span></span></section>'
 guide.querySelector('strong').textContent=who+'  ·  '+lessons[n-1][0]
 guide.querySelector('span').textContent=text
 last=key
 app.append(guide);perform(guide.firstChild,who,text)
 }else {
  guide.querySelector("strong").textContent=who+" · "+lessons[n-1][0]
  guide.querySelector("span").textContent=text
  app.append(guide)
 }
}
