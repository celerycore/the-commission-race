// Read the actual duel UI. Blue frames identify context, gold frames identify actions.
const own='.viewer-side .workshop', rival='.rival-side .workshop'
const rows='.viewer-side .battlefield, .rival-side .battlefield'
const guard='.viewer-side .field-entry', hand='.hand-card', mana='.mana-panel strong', turn='.turn-progress'
const pages=[
 ['Table', 'Our Workshop is on the left. Our rival runs the one on the right.',own+', '+rival],
 ['Table', 'Green spaces hold our Units. Red spaces belong to our rival.',rows],
 ['Table', 'These are your cards. Draw from the Deck on the left into your hand.',hand+', [data-pile="deck"]'],
 ['Table', 'Read this strip to see whose turn it is and which step comes next.',turn],
 ['Rules', 'Hearts are Workshop HP. Protect our 20. Bring theirs to zero to win.', '.workshop-hp'],
 ['Rules', 'I gave them just 3 HP for practice. An unblocked Unit hits their Workshop.',rival],
 ['Rules', 'Mana pays for cards. 2/2 means two available out of two capacity.',mana],
 ['Controls', 'Top left is the cost. Tap to select a card. Deploy pays for it.',hand+' .jewel-cost, '+hand+', '+mana]
]
export function firstDay(match,g,s){
 if(match.n!==1||g.phase==='over')return
 const index=match.page??0
 if(index<pages.length)return pages[index]
 if(g.active===1&&!match.watched)return ['Rival turn','Skip Attack ended your turn. Watch the rival build Mana and pass.',turn+', '+rival]
 if(g.active===0&&g.turn>1&&g.phase==='attune'&&!match.refill)
   return ['Your turn','Mana grew to 3 and refilled. You drew a card. The Guard is ready!',mana+', '+hand+', '+guard]
 if(!s)return
 const first=g.turn===1
 const lines={
  'choose-card':['Gold means tap. Select Workshop Guard at the bottom for free.',mana],
  cast:['Tap Deploy to spend 2 Mana and put the Guard on our field.',hand+', '+mana],
  deploy:first?['There’s our Guard! Both Mana spent. Tap End Deploy to enter combat.',guard+', '+mana]:
   ['Save the new card. Tap End Deploy to attack with your Guard.',guard],
  attune:['Start with Attunement. Tap +1 Mana to raise your capacity by one.',mana],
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
  label.textContent='Gart · '+page[0]+(index<pages.length?' '+(index+1)+'/8':'')
  line.textContent=page[1]
  const next=document.createElement('button')
  next.className='tour-next'
  next.textContent='Next'
  next.onclick=()=>{
   if(index<pages.length)match.page=index+1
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
  svg.innerHTML='<defs><mask id="lesson-holes" maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white"/>'+holes+group('.coach,.tutorial-skip','black').replaceAll('fill="none"','fill="black"')+'</mask></defs><rect width="100%" height="100%" fill="#020614" opacity="'+(page?'.72':'.44')+'" mask="url(#lesson-holes)"/>'+rings
 }
 const refresh=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}
 observer=new ResizeObserver(refresh)
 observer.observe(app)
 app.querySelector('.hand-scroll')?.addEventListener('scroll',refresh)
 app.querySelector('.sunset').addEventListener('transitionend',refresh)
 app.querySelector('.sunset').addEventListener('animationend',refresh)
 refresh()
}
