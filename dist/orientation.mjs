// Read the actual duel UI. Blue frames identify context, gold frames identify actions.
const own='.viewer-side .workshop', rival='.rival-side .workshop'
const rows='.viewer-side .battlefield, .rival-side .battlefield'
const guard='.viewer-side .field-entry', hand='.hand-card', mana='.mana-panel strong', turn='.turn-progress'
const pages=[
 ['Table', 'Our Workshop is on the left. Our rival runs the one on the right.',own+', '+rival],
 ['Table', 'Green spaces hold our Units. Red spaces belong to our rival.',rows],
 ['Table', 'These are your cards. Draw from the Deck on the left into your hand.',hand+', [data-pile="deck"]','[data-pile="deck"]'],
 ['Table', 'Your turn! Gold shows the current step. Attack is next.',turn],
 ['Rules', 'Hearts are Workshop HP. Protect our 20. Bring theirs to zero to win.', '.workshop-hp'],
 ['Rules', 'I gave them just 3 HP for practice. An unblocked Unit hits their Workshop.',rival,rival+' .workshop-hp'],
 ['Rules', 'Mana pays for cards. 2/2 means two available out of two capacity.',mana],
 ['Controls', 'The 2 on the Guard’s top-left gem is its Mana cost.',hand+' .jewel-cost, '+hand,hand+' .jewel-cost']
]
const brand='.hand-card[data-id="capital-guild-firebrand"]', ball='.hand-card[data-id="fireball"]'
const elements='.affinity-rail'
const firePages=[
 ['Attunement','At the start of a duel, neither Workshop is attuned to any element.',elements],
 ['Extra Cost','A gray icon with +1 means the card costs 1 extra Mana.',brand,brand+' .attune-state'],
 ['Locks','See a lock? Attune to that element. Extra Mana won’t help.',ball,ball+' .attune-state'],
 ['Firebrand','See the gray Fire icon? Firebrand costs 2 + 1 = 3 Mana.',brand,brand+' .attune-state'],
 ['Fireball','We have 5 Mana, but Fireball is locked until we attune to Fire.',ball+', '+mana,ball+' .attune-state'],
 ['Attuned','We’re attuned to Fire! Firebrand now costs just 2 Mana.',brand+', '+mana,brand+' .jewel-cost'],
 ['Unlocked','Fireball is unlocked! Pay 3 Mana to cast it.',ball,ball+' .attune-state']
]
const beforeFire = 5
export function firstDay(match,g,s){
 if(match.n===4 && g.phase!=='over'){
  const i=match.page??0
  if(g.phase==='attune' && i<beforeFire)return firePages[i]
  if(g.phase==='deploy' && i>=beforeFire && i<firePages.length)return firePages[i]
  if(s?.action==='attune')Object.assign(s,{text:'Select Fire to attune your Workshop. Watch the +1 and the lock disappear.',related:brand+', '+ball})
  if(s?.action==='target')s.text='Aim at the rival Workshop. Fireball spends your last 2 Mana for 3 damage.'
  return
 }
 if(match.n!==1||g.phase==='over')return
 const index=match.page??0
 if(index<pages.length)return pages[index]
 if(g.active===1&&!match.watched)return ['Rival turn','Skip Attack ended your turn. Watch the rival build Mana and pass.',turn+', '+rival,turn]
 if(g.active===0&&g.turn>1&&g.phase==='attune'&&!match.refill)
   return ['Your turn','Mana grew to 3 and refilled. You drew a card. The Guard is ready!',mana+', '+hand+', '+guard,guard]
 if(!s)return
 const first=g.turn===1
 const lines={
  'choose-card':['Tap Workshop Guard in your hand. Selecting it costs nothing.',mana],
  cast:['Tap Deploy to spend 2 Mana and put the Guard on our field.',hand+', '+mana],
  deploy:first?['There’s our Guard! Both Mana spent. Tap End Deploy to enter combat.',guard+', '+mana]:
   ['Save the new card. Tap End Deploy to attack with your Guard.',guard],
  attune:['Tap Mana Boost to gain 1 Mana and raise Capacity by 1.',mana],
  'attack-unit':['Tap the Guard on the green field. The sparkles are gone, so it can attack.',turn],
  attacks:s.ids?.length?['Tap Attack. The sword shows 3 damage. That’s all their HP!',guard+' .field-stats, '+guard+', '+rival]:
    ['✨ means new. Our Guard must wait. Tap Skip Attack to end this turn.',guard]
 }
 if(lines[s.action]){
  const [text,related]=lines[s.action]
  Object.assign(s,{text,related})
 }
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
let observer,frame
export function clearLight(){
 observer?.disconnect()
 cancelAnimationFrame(frame)
}
export function spotlight(app,match,g,s,page,resume){
 const bar=app.querySelector('.coach')
 if(!bar||g.phase==='over'||(!page&&!s))return
 const label=bar.querySelector('strong'),line=bar.querySelector('span')
 bar.setAttribute('aria-live','polite')
 if(page){
  const index=match.page??0
  label.textContent=match.n===4 ? `Aelune · ${page[0]} ${index+1}/${firePages.length}` : 'Gart · '+page[0]+(index<pages.length?' '+(index+1)+'/8':'')
  line.textContent=page[1]
  const next=document.createElement('button')
  next.className='tour-next'
  next.textContent='Next'
  next.onclick=()=>{
   if(match.n===4||index<pages.length)match.page=index+1
   else if(g.active===1)match.watched=true
   else match.refill=true
   resume()
  }
  app.append(next)
  for(const b of app.querySelectorAll('.sunset button:not(.tutorial-skip)'))b.disabled=true
 }else if(match.n===1)label.textContent='Gart · '+(g.turn===1&&g.phase==='deploy'?'Controls':'Mechanics')
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.classList.add('tour-light')
 svg.setAttribute('aria-hidden','true')
 app.append(svg)
 function paint(){
  if(!svg.isConnected)return
  const box=app.getBoundingClientRect()
  const rect=(el,color)=>{
   const r=el.getBoundingClientRect()
   if(!r.width||!r.height)return ''
   return '<rect x="'+(r.left-box.left-2)+'" y="'+(r.top-box.top-2)+'" width="'+(r.width+4)+'" height="'+(r.height+4)+'" rx="6" fill="none" stroke="'+color+'" stroke-width="2"/>'
  }
  const group=(q,c)=>q?[...app.querySelectorAll(q)].map(el=>rect(el,c)).join(''):''
  const rings=group(page?.[2]??s?.related??related[s?.action],'#8ceaff')+(page?'':group('.lesson-focus','#ffe578'))
  const holes=rings.replaceAll('fill="none"','fill="black"')
  const aim=page?(page[3]||page[2]):'.lesson-focus'
  const guideBox=bar.getBoundingClientRect()
  const arrows=[...app.querySelectorAll(aim)].map(el=>pointer(el,box,guideBox,!!page)).join('')
  svg.innerHTML='<defs><mask id="lesson-holes" maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white"/>'+holes+group('.coach,.tutorial-skip','black').replaceAll('fill="none"','fill="black"')+'</mask></defs><rect width="100%" height="100%" fill="#020614" opacity="'+(page?'.72':'.44')+'" mask="url(#lesson-holes)"/>'+rings+arrows
 }
 const refresh=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}
 observer=new ResizeObserver(refresh)
 observer.observe(app)
 app.querySelector('.hand-scroll')?.addEventListener('scroll',refresh)
 app.querySelector('.sunset').addEventListener('transitionend',refresh)
 app.querySelector('.sunset').addEventListener('animationend',refresh)
 refresh()
}
