import {assist} from './help.mjs?v=lesson4c'
// Read the actual duel UI. Blue frames identify context, gold frames identify actions.
const own='.viewer-side .workshop', rival='.rival-side .workshop'
const guard='.viewer-side .field-entry', hand='.hand-card', mana='.mana-panel strong', turn='.turn-progress'
const brand='.hand-card[data-id="capital-guild-firebrand"]', ball='.hand-card[data-id="fireball"]'
const elements='.affinity-rail'
const firePages=[
 ['Attunement','Tap the symbols. Choose once per turn. Add one element or use Mana Boost for +1 Mana Capacity.',elements],
 ['Extra Cost','Tap the gray +1. Firebrand costs 1 extra Mana without Fire.',brand,brand+' .attune-state'],
 ['Locks','Tap the lock. Fireball requires Fire Attunement.',ball,ball+' .attune-state'],
 ['Firebrand','Tap Firebrand. You can still play it for 2 + 1 = 3 Mana.',brand,brand+' .attune-state'],
 ['Fireball','Tap Fireball. Even 5 Mana can’t open that lock. Let’s add Fire.',ball+', '+mana,ball+' .attune-state'],
 ['Attuned','Tap Firebrand. With Fire, it costs 2 Mana instead of 3.',brand+', '+mana,brand+' .jewel-cost'],
 ['Unlocked','Tap Fireball. It’s unlocked! Casting it costs 3 Mana, leaving 2 for extra damage.',ball,ball+' .attune-state']
]
const beforeFire = 5
export function firstDay(match,g,s){
 if(match.n===4 && g.phase!=='over'){
  const i=match.page??0
  if(g.phase==='attune' && i<beforeFire)return firePages[i]
  if(g.phase==='deploy' && i>=beforeFire && i<firePages.length)return firePages[i]
  if(s?.action==='attune')Object.assign(s,{text:'Tap Fire, then Yes. Adding Fire removes the +1 and the lock.',related:brand+', '+ball})
  if(s?.action==='choose-card')s.text='Tap Fireball. Let’s put that open window to good use.'
  if(s?.action==='target')s.text='Tap my Workshop. Fireball spends the last 2 Mana to deal 3 damage in all.'
  return
 }
 if(!s||g.phase==='over')return
 const first=g.turn===1
 const target='.viewer-side .empty-slot[data-tile="0"]'
 const shield='.viewer-side .empty-slot[data-tile="2"]'
 const threat='.rival-side [data-strike]'
 const block='.viewer-side .field-card.is-blocking'
 const action=s.action
 // A repeat starts as a goal. The explicit instruction is still available on demand.
 function cue(text,related,help,goal){
  Object.assign(s,{text:goal||text,related,help:help||text,independent:!!goal})
 }
 if(match.n===1){
  switch(action){
   case 'choose-card':
    s.demonstrate=true
    s.watch=[
     [own+' h3, '+own+' .workshop-hp','Keep your Workshop standing.'],
     [rival+' h3, '+rival+' .workshop-hp','Get mine down to zero. Just 3 HP to go!'],
     ['.hand-scroll','Here’s your hand. One Guard for practice.']
    ]
    return cue('Tap Workshop Guard in your hand.',mana,'Tap Workshop Guard at the bottom.')
   case 'cast':return cue('2 Mana buys 3 attack and 1 HP. Tap Deploy Guard.',mana+', '+hand+', '+target,'Tap Deploy Guard. Any free space works.')
   case 'deploy':return first?
    cue('Both Mana spent. He’s New. Tap End Deploy.',guard+', '+mana,'End Deploy means we’re done playing cards for now.'):
    cue('Boost made it 4/4. Keep it! Tap End Deploy.',guard+', '+mana,'Our first Guard can deal 3. Tap End Deploy.')
   case 'attacks':return s.ids.length?
    cue('No blocker! Tap Attack to deal 3 damage.',rival+' .workshop-hp, '+guard+' .field-stats','An open path! Tap Attack to hit their Workshop.'):
    cue('New Units can block. Attack next turn. Tap Skip Attack.',guard,'Tap Skip Attack. He’ll be ready on our next turn.')
   case 'attune':
    s.watch=[
     [guard,'Your turn! Our Guard is ready.'],
     [hand,'You drew another Guard. He stays in hand.'],
     [mana,'Your turn refilled your Mana to 3/3.']
    ]
    return cue('Tap Mana Boost to raise 3/3 to 4/4.',mana,'Boost adds 1 Mana and 1 capacity.')
   case 'attack-unit':return cue('Tap our Guard on the left. His sword means 3 damage.',guard+', '+rival+' .workshop-hp','Tap the ready Guard on the left.','Which Guard can hit my Workshop?')
  }
 }
 if(match.n===2&&first){
  if(action==='attune')cue('Tap Mana Boost. We need 2 Mana for that Raider.',mana+', '+hand,'Mana Boost raises Mana Capacity from 1 to 2. Tap it.')
  if(action==='choose-card')cue(s.text,mana,s.text,'Two Mana in the till. Let’s hire that Raider.')
  if(action==='cast')cue(s.text,target+', '+mana,'Tap Deploy to pay 2 Mana and put the Raider in play.','He’s on the invoice. Can you get him onto the field?')
 }
 if(match.n===3){
  const again=g.turn===3
  if(action==='pass'&&g.window.lane==='pre-block')cue('The red line leads to us. Pass so we can block.',own+' .workshop-hp, '+threat)
  if(action==='lane'&&!again)s.demonstrate=true
  if(action==='lane')cue('Tap the attacking Raider on the right first.',own+' .workshop-hp, '+threat,'Follow the red line to the Raider. Tap it first.',again?'Here comes the other one. Keep it away from Gart.':null)
  if(action==='block-unit')cue('Now tap our Shield on the left to stop that Raider.',threat,'Tap the ready Shield on our side to block.',again?'Good. Who’s still on their feet?':null)
  if(action==='confirm-blocks')cue('The line ends at our Shield. Tap Confirm to keep it.',block+', '+threat,s.text,again?'Check where the attack will land. Happy with that?':null)
  if(action==='blocks')cue('Our Shield will take 2 damage. Tap Lock Combat.',block+', '+threat,'Tap Lock Combat to let the two Units fight.',again?'That’s the block set. Let them clash.':null)
  if(action==='attune')cue(g.turn===2?'You blocked it! Tap Mana Boost for another Shield.':'Both stopped. Tap Mana Boost. Let’s finish this.',guard+', '+mana)
  if(action==='choose-card')cue(s.text,mana,s.text,'Another Raider’s coming. Get a fresh Shield out.')
  if(action==='cast')cue(s.text,shield+', '+mana,'Tap Deploy to pay 3 Mana for the new Shield.','The fresh Shield can block as soon as it lands.')
  if(action==='deploy'&&g.phase==='post-deploy')cue('Tap End Turn. The fresh Shield can cover us.',guard)
  if(action==='attack-unit'&&g.turn===4)cue('Either Shield can finish this. Tap one to attack.',guard)
  if(action==='attack-unit'&&g.turn===2)cue('Tap the first Shield to strike back. It still has 1 HP.',guard)
 }
 if(match.n===2&&!first&&action==='attack-unit')cue(s.text,guard,s.text,'I’d like to see what we paid for. Send in the Raider.')
 if(match.n===2&&first&&action==='deploy')cue('Paid in full. Tap End Deploy to close the books.',guard+', '+mana)
 if(match.n===5&&action==='attune')cue('Nice timing. I can’t move. Tap Mana Boost.',mana)
 if(match.n===5&&action==='choose-card')cue('Quick. Tap Frostbound Stasis before I strike.',threat)
 if(match.n===6&&action==='blocks')cue('Tap Lock Combat. Watch the barrier catch the blow.',own+' .workshop-hp, '+threat)
 if(action==='pass'&&!s.help)cue('Pass to let the next move happen.',turn)
}
const related={attune:mana,cast:hand,'choose-card':mana,deploy:turn,attacks:'.viewer-side .field-entry',lane:'.viewer-side .field-entry','block-unit':'.rival-side .field-entry',pass:turn,blocks:turn,'confirm-blocks':turn,target:'.hand-card[aria-pressed=true]'}
// Anchor the tip outside the target. Keep the shaft off the dialogue and inside the table.
function pointer(el,box,bar,readOnly){
 const r=el.getBoundingClientRect()
 if(!r.width||!r.height)return ''
 const x=r.left+r.width/2, y=r.top+r.height/2
 const size=Math.min(1.35,Math.max(.95,box.width/350))
 const reach=64*size, half=23*size
 const candidates=[
  [r.left-5,y,0,-1,0],[r.right+5,y,180,1,0],
  [x,r.top-5,90,0,-1],[x,r.bottom+5,-90,0,1]
 ]
 const prefer=el.matches('.attune-state')?(x<box.left+box.width/2?0:1):el.matches('.workshop,.workshop-hp,.turn-progress')?3:
  el.matches('.jewel-cost,.hand-card,.field-card')?0:2
 const score=([a,b,angle,dx,dy],i)=>{
  const endX=a+dx*reach,endY=b+dy*reach
  const top=Math.min(b,endY)-Math.abs(dy?0:half)
  const bottom=Math.max(b,endY)+(dy?0:half)
  const overflow=Math.max(0,box.left+(dx?0:half)-endX,endX+(dx?0:half)-box.right,box.top-top,bottom-box.bottom)
  return overflow*10+(top<bar.bottom&&bottom>bar.top?80:0)+(i===prefer?0:10)
 }
 const [a,b,angle]=candidates.map((c,i)=>[score(c,i),c]).sort((a,b)=>a[0]-b[0])[0][1]
 const fill=readOnly?'#16dcff':'#ffcc14'
 return `<g class="tour-pointer" transform="translate(${a-box.left} ${b-box.top}) rotate(${angle}) scale(${size})">
  <g class="tour-nudge" stroke-linejoin="round">
   <path d="M0 0 -24 -17 -24 -7 -50 -7 -50 7 -24 7 -24 17Z" fill="${fill}" stroke="#180a23" stroke-width="8"/>
   <path d="M0 0 -24 -17 -24 -7 -50 -7 -50 7 -24 7 -24 17Z" fill="${fill}" stroke="white" stroke-width="3"/>
   <path d="M-40 -4 -34 0 -40 4 M-30 -4 -24 0 -30 4" fill="none" stroke="#30183c" stroke-width="3"/>
  </g></g>`
}
let observer,frame,stopAssistance
export function clearLight(){
 stopAssistance?.()
 stopAssistance=null
 observer?.disconnect()
 cancelAnimationFrame(frame)
}
export function spotlight(app,match,g,s,page,resume){
 if(match.n===1){
  const table=app.querySelector('.sunset')
  if(s)s.guild=true
  if(s?.action==='attune')table.classList.add('guild-refill')
  if(s?.action==='choose-card'&&!match.dealt){
   table?.classList.add('guild-deal')
   match.dealt=true
  }
  const unit=app.querySelector(guard)
  if(unit && g.phase!=='over' && !g.players[0].board[0]?.exhausted){
   const tag=document.createElement('span')
   tag.className='guild-state'
   tag.textContent=g.players[0].board[0]?.fresh?'New':'Ready'
   unit.append(tag)
  }
 }
 const bar=app.querySelector('.coach')
 if(!bar||g.phase==='over'||(!page&&!s))return
 const label=bar.querySelector('strong'),line=bar.querySelector('span')
 bar.setAttribute('aria-live','polite')
 if(page){
  const index=match.page??0
  label.textContent=`Aelune · ${page[0]} ${index+1}/${firePages.length}`
  line.textContent=page[1]
  const next=document.createElement('button')
  next.className='tour-next'
  next.textContent='Next'
  next.onclick=()=>{
   match.page=index+1
   resume()
  }
  app.append(next)
  // A tap on the real icon advances the conversation without playing a card.
  // Keep Next as a keyboard-accessible alternative.
  const inspect=document.createElement('button')
  inspect.type='button'
  inspect.className='story-inspect'
  inspect.setAttribute('aria-label','Inspect '+page[0])
  inspect.onclick=next.onclick
  app.append(inspect)
  for(const b of app.querySelectorAll('.sunset button:not(.tutorial-skip)'))b.disabled=true
 }else label.textContent=label.textContent.split('·')[0].trim()
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.classList.add('tour-light')
 svg.setAttribute('aria-hidden','true')
 app.append(svg)
 let level=0,watch
 function paint(){
  if(!svg.isConnected)return
  if(s?.independent&&!page&&level<1){svg.innerHTML='';return}
  const box=app.getBoundingClientRect()
  if(page){
   const button=app.querySelector('.story-inspect')
   const card=app.querySelector(page[2])
   if(button&&card){
    const r=card.getBoundingClientRect()
    Object.assign(button.style,{left:r.left-box.left+'px',top:r.top-box.top+'px',width:r.width+'px',height:r.height+'px'})
   }
  }
  const rect=(el,color)=>{
   const r=el.getBoundingClientRect()
   if(!r.width||!r.height)return ''
   return '<rect x="'+(r.left-box.left-2)+'" y="'+(r.top-box.top-2)+'" width="'+(r.width+4)+'" height="'+(r.height+4)+'" rx="6" fill="none" stroke="'+color+'" stroke-width="2"/>'
  }
  const group=(q,c)=>q?[...app.querySelectorAll(q)].map(el=>rect(el,c)).join(''):''
  const rings=group(watch??page?.[2]??s?.related??related[s?.action],'#8ceaff')+(page||watch?'':group('.lesson-focus','#ffe578'))
  const holes=rings.replaceAll('fill="none"','fill="black"')
  const aim=page?(page[3]||page[2]):'.lesson-focus'
  const guideBox=bar.getBoundingClientRect()
  const arrows=!page?'':[...app.querySelectorAll(aim)].map(el=>pointer(el,box,guideBox,!!page)).join('')
  svg.innerHTML='<defs><mask id="lesson-holes" maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white"/>'+holes+group('.coach,.tutorial-skip,.guild-practice,.guild-mana,.guild-state,.guild-damage','black').replaceAll('fill="none"','fill="black"')+'</mask></defs><rect width="100%" height="100%" fill="#020614" opacity="'+(page?'.72':'.44')+'" mask="url(#lesson-holes)"/>'+rings+arrows
 }
 const refresh=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}
 if(!page)stopAssistance=assist(app,s,g,line,(stage,context)=>{level=stage;watch=context;refresh()})
 observer=new ResizeObserver(refresh)
 observer.observe(app)
 app.querySelector('.hand-scroll')?.addEventListener('scroll',refresh)
 app.querySelector('.sunset').addEventListener('transitionend',refresh)
 app.querySelector('.sunset').addEventListener('animationend',refresh)
 refresh()
}
