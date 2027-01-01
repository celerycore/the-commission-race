import {perform} from './stage.mjs'
import {card} from './cards.mjs?v=tempest3'
import {actor,eligibleAttackers,eligibleBlockers,blockableAttackers,canBlockAttacker,elementCosts,manaCost,playable} from './game.mjs?v=tempest3'

// Only point at the table. A demonstration never issues commands or changes input.
export function rehearsal(step,g){
 const focus='.lesson-focus'
 const tap=(selector,label)=>({selector,label})
 const defender='.viewer-side .field-card:not(.is-exhausted)'
 // Lock Combat replaces Confirm in this slot. The actual button is hidden until then.
 const slot='.phase-commands [data-action="confirm-blocks"]'
 const command='.phase-commands [data-action="deploy"],.phase-commands [data-action="pass"]'
 const name=g.phase==='interrupt'?'Queue Interrupt':step.demonstrate?'Deploy Guard':'Deploy'
 const play=tap(command,name)
 const next=tap('[data-action="attacks"]','Attack')
 const finish=[tap(slot,'Confirm'),tap(slot,'Lock Combat')]
 switch(step.action){
 case 'choose-card':{
  const id=g.players[0].hand.find(e=>e.uid===step.value)?.id
  const target=id==='fireball'?'.rival-side .workshop':id==='stasis'?'.rival-side [data-strike]':''
  return [tap(focus,'Select'),...(target?[tap(target,'Target')]:[]),play]
 }
 case 'lane':return [tap(focus,'Attacker'),tap(defender,'Blocker'),...finish]
 case 'block-unit':return [tap(focus,'Blocker'),...finish]
 case 'attack-unit':return [tap(focus,'Select'),next]
 case 'target':return [tap(focus,'Target'),tap('.phase-commands [data-action="cast"]',name)]
 default:return [tap(focus,'')]
 }
}

function helpButton(app,name){
 const button=document.createElement('button')
 button.type='button'
 button.className='story-help'
 button.textContent=name
 app.append(button)
 return button
}
export function assist(app,s,g,line,paint){
 const focus=app.querySelector('.lesson-focus')
 if(!focus)return
 const button=helpButton(app,s.guild?'Hint':'Show me')
 button.setAttribute('aria-label',s.guild?'Hint':'Show me how to do this')
 const hand=document.createElement('div')
 hand.className='story-hand'
 hand.setAttribute('aria-hidden','true')
 app.append(hand)
 const reduced=globalThis.document?.documentElement?.classList.contains('guild-low')||matchMedia('(prefers-reduced-motion: reduce)').matches
 const timers=[]
 const wait=(ms,fn)=>timers.push(setTimeout(fn,ms))
 let level=0,animation,misses=0
 const table=app.querySelector('.sunset')
 table.classList.add('story-active')
 table.classList.toggle('story-quiet',!!s.independent)
 function point({selector,label}){
  const el=app.querySelector(selector)
  if(!el)return
  const rect=el.getBoundingClientRect(),box=app.getBoundingClientRect()
  if(!rect.width||!rect.height)return
  const x=rect.left+rect.width/2-box.left
  const y=(s.guild&&el.matches('.hand-card')?rect.top:rect.top+rect.height/2)-box.top
  hand.style.left=x+'px'
  hand.style.top=y+'px'
  hand.style.setProperty('--caption-x',Math.max(66-x,Math.min(0,box.width-66-x))+'px')
  hand.classList.toggle('above',y>box.height-90||s.guild&&el.matches('.hand-card'))
  hand.textContent=label
  hand.dataset.caption=selector==='.lesson-focus'?label:'Then '+label
  hand.classList.toggle('preview',selector!=='.lesson-focus')
  hand.classList.toggle('future',el.closest('.phase-commands')!==null&&selector!=='.lesson-focus')
  hand.dataset.actionLabel=label
  if(!reduced){
   animation?.cancel()
   animation=hand.animate([{scale:1.2},{scale:.9},{scale:1}],{duration:500})
  }
 }
 function demonstrate(){
  const path=rehearsal(s,g)
  if(path.length<2)return
  const interval=['lane','block-unit'].includes(s.action)?2400:1150
  path.forEach((step,i)=>wait(i*interval,()=>point(step)))
  wait(path.length*interval,()=>{hand.textContent=''})
 }
 function explain(message){
  if(s.guild){
   const bar=line.closest('.coach')
   const label=bar.querySelector('strong')
   if(label.textContent!=='Miko'){
    label.textContent='Miko'
    const portrait=document.createElement('div')
    bar.firstChild.replaceWith(portrait)
    perform(portrait,'Miko',message)
   }
  }
  line.textContent=message
  line.parentElement.scrollTop=0
 }
 function show(stage){
  if(!focus.isConnected||stage<level||document.querySelector('dialog[open]'))return
  level=stage
  table.classList.remove('story-quiet','guild-watch')
  table.classList.add('story-pulse')
  paint(stage)
  if(stage>=3)explain(s.help||s.text)
  if(stage===4){
   timers.forEach(clearTimeout)
   demonstrate()
  }
 }
 button.onclick=()=>show(4)
 // A single tap explains the two Guards. Hold, double tap and the info
 // button still use the usual card inspection gestures.
 function explainGuard(button,message){
  if(!button)return
  button.disabled=false
  button.dataset.action='explain-guard'
  button.classList.remove('lesson-locked')
  button.onclick=()=>{
   timers.forEach(clearTimeout)
   hand.textContent=''
   show(1)
   explain(message)
   if(++misses>=2)demonstrate()
   else wait(5000,demonstrate)
  }
 }
 if(s.guild&&s.action==='attack-unit'){
  explainGuard(table.querySelector('.hand-card'),'That one’s still in your hand. The field Guard is ready.')
 }
 if(s.guild&&s.action==='attacks'&&!s.ids.length){
  explainGuard(table.querySelector('.field-card'),'Ready on your next turn. For now, tap Skip Attack.')
 }
 function missed(event){
  const el=event.target.closest('button,.empty-slot,.field-entry,.workshop')
  if(!el||el===focus||el.closest('.lesson-focus,.tutorial-skip,.card-info-button'))return
  if(!el.matches('.lesson-locked,.empty-slot,.field-entry,.workshop,[data-action=inspect-unit]'))return
  timers.forEach(clearTimeout)
  hand.textContent=""
  level=0
  if(++misses>=2)show(4)
  else {show(3);wait(5000,()=>show(4))}
  if(s.action==='lane'&&el.closest('.viewer-side'))line.textContent='Pick the Raider first. Then we can put a Shield in its way.'
  if(s.action==='choose-card'&&g.phase==='deploy'&&el.dataset.action==='choose-playable')line.textContent='Choose a card from your hand first. Then tap Deploy.'
  if(s.action==='block-unit'&&el.closest('.is-exhausted'))line.textContent='That Shield just attacked. Tap the fresh one instead.'
 }
 table.addEventListener('pointerdown',missed,true)
 // Let the full preview finish before idle hints can run.
 if(s.watch){
  // Observations never lock the controls. A tap or Hint ends the sequence.
  const beat=(i=0)=>{
   if(!focus.isConnected||level)return
   const cue=s.watch[i]
   table.classList.toggle('guild-watch',!!cue)
   line.textContent=cue?.[1]??s.text
   paint(0,cue?.[0])
   if(cue)wait(850,()=>beat(i+1))
  }
  beat()
 }else if(s.demonstrate&&!reduced)demonstrate()
 wait(3000,()=>show(1))
 wait(6000,()=>show(2))
 wait(10000,()=>show(3))
 if(s.watch||!s.demonstrate||reduced)wait(15000,()=>show(4))
 return ()=>{
  timers.forEach(clearTimeout)
  animation?.cancel()
  table.removeEventListener('pointerdown',missed,true)
  hand.remove()
  button.remove()
 }
}

export function explainTurn(g,input,chosen,ready,prompt){
 if(actor(g)!==0)return 'It’s their move. Wait for the table to offer you an action.'
 if(g.requests?.length)return g.requests[0].title+' • Tap Choose to see your options.'
 if(chosen){
  if(!ready)return prompt||'Pick a highlighted target first.'
  return g.phase==='interrupt'?'Queue Interrupt adds your response to the stack.':'Tap Deploy to pay the cost and play your card.'
 }
 switch(g.phase){
 case 'mulligan':return 'Tap any cards you want to replace. Keep Hand keeps all of them.'
 case 'attune':return 'An element removes its extra cost and opens matching locks. Mana Boost, when available, raises your limit instead.'
 case 'attack':return !eligibleAttackers(g).length?'No Unit can attack right now. Tap Skip Attack.':'Tap ready Units on your field, then Attack. Tap a selected Unit again to take it back.'
 case 'block':{
  if(input.blocksConfirmed)return 'Lock Combat resolves the fight. Edit Blockers lets you change your mind.'
  const attackers=blockableAttackers(g),units=eligibleBlockers(g)
  const can=u=>units.some(b=>canBlockAttacker(b,u))
  if(!attackers.some(can))return 'No ready Unit can block these attackers. Confirm, then Lock Combat.'
  const selected=attackers.find(u=>u.uid===input.lane)
  if(selected&&!can(selected))return 'No ready Unit can stop that one. Tap a different attacker.'
  if(input.blocks.length)return 'Check the lines. Pair any other attackers and blockers, then Confirm and Lock Combat.'
  return selected?'Tap a ready Unit on your side to block. Then Confirm and Lock Combat.':'Tap an attacking enemy first. Then tap one of your ready Units to block it.'
 }
 case 'interrupt':return 'Play an allowed response now or pass. Passing gives up this chance to respond.'
 case 'deploy':case 'post-deploy':return 'Tap a playable card in your hand, pick any required target, then Deploy. '+(g.phase==='deploy'?'End Deploy moves toward combat.':'End Turn hands play back.')
 default:return prompt||'Check the highlighted choices on the table.'
 }
}
export function cardHelp(g){
 const p=g.players[0],legal=playable(g,0)
 return p.hand.map(entry=>{
  const d=card(entry.id),seals=elementCosts(p,d)
  const locks=seals.filter(e=>e.locked).map(e=>e.element)
  const price=manaCost(p,d)
  const choice=legal.find(c=>c.entry.uid===entry.uid)
  let reason
  if(choice)reason=price>p.mana?'Alternate payment available.':'Playable now for '+choice.cost+' Mana.'
  else if(g.phase==='interrupt'&&!d.interrupt)reason='Cannot be played as an Interrupt.'
  else if(locks.length)reason='Requires '+locks.join(' and ')+' Attunement.'
  else if(price>p.mana)reason='Costs '+price+' Mana. You have '+p.mana+'.'
  else reason='Check timing, targets and card requirements.'
  if(seals.some(e=>e.extra))reason+=' Each gray +1 adds 1 to the cost.'
  return [d.name,reason]
 })
}
export function askGart(app,g,input,chosen,ready){
 const button=helpButton(app,'Ask Gart')
 button.onclick=()=>{
  const panel=document.createElement('dialog')
  panel.className='gart-help'
  panel.setAttribute('aria-label','Ask Gart')
  const add=(tag,text)=>{
   const node=document.createElement(tag)
   node.textContent=text
   panel.append(node)
   return node
  }
  add('strong','Gart · What can I do?')
  add('p',explainTurn(g,input,chosen,ready,app.querySelector('.phase-label p')?.textContent))
  if(actor(g)===0&&['deploy','post-deploy','interrupt'].includes(g.phase)&&!g.requests?.length){
   for(const [name,why] of cardHelp(g)){
    add('b',name)
    add('p',why)
   }
  }
  add('button','Back to the table').onclick=()=>panel.close()
  panel.onclose=()=>panel.remove()
  app.append(panel)
  panel.showModal()
  panel.scrollTop=0
 }
}
