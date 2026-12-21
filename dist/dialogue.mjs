const cast={gart:'Gart',mizuki:'Mizuki',edelweiss:'Edelweiss',aelune:'Aelune','shiori-pictomancer':'Shiori'}
const lines={
 Gart:['I’ve got a mixture for this. Give it a little room.','Did anyone write down what went into that flask?','I’ll set the next batch aside for you.'],
 Aelune:['I’ll keep the flames clear of our Workshop.','Now that’s a spark I can work with!','The Guild will want to hear about this one.'],
 Shiori:['One more brushstroke and the ink will take shape.','Hold still. I want to catch that shape on paper.','I’ve still got ink left, Kōbōchō.'],
 Mizuki:['I’m taking the front line.','They’ll have to get through my shield.','I can hold this ground.'],
 Edelweiss:['I’ll wait for an opening.','A single step is all I need.','Watch the edge of the blade.']
}
export function dialogue(g,side,local=false){
 const us=g.players[side],them=g.players[1-side],own=g.active===side
 const say=text=>['Miko',text]
 if(g.phase==='over'){
  if(g.winner==null)return say('A draw! I’ll leave the table set for another round.')
  if(local)return say('That settles it. I’ll record the winning Workshop in the ledger.')
  return say(g.winner===side?'We did it, Kōbōchō! I’ll put this one in the ledger.':'I’ll gather the cards. We can try a different approach next time.')
 }
 if(g.phase==='mulligan')return say('The ledger’s open, Kōbōchō. Let’s see how this match unfolds.')
 const speaker=p=>p.board.map(u=>cast[u.id]).filter(Boolean)
 const allies=speaker(us)
 const attacker=g.players[g.active].board.find(u=>g.attacks?.includes(u.uid)&&cast[u.id])
 if(attacker&&['block','interrupt'].includes(g.phase)){
  const name=cast[attacker.id]
  return [name,lines[name][1]]
 }
 if(g.phase==='block'&&allies.includes('Mizuki'))return ['Mizuki','I’ll keep my shield between them and the Workshop.']
 if(g.phase==='interrupt')return say(g.window?.queue?.length?'Wait… there’s a response on the table.':'It’s gone quiet. Someone’s weighing their next move.')
 if(us.hp<=4)return say('I felt that all the way back in the storeroom!')
 if(them.hp<=4)return say('Their Workshop is barely holding together.')
 if(allies.length&&own){
  const name=allies.at(-1)
  return [name,lines[name][g.phase==='attack'?1:g.phase==='post-deploy'?2:0]]
 }
 if(!own)return say(['I wonder what they’re mixing over there.','Their side of the table is getting busy.','I’ll keep an eye on the other Workshop.'][g.turn%3])
 if(g.phase==='attack')return say('Everyone’s looking your way, Kōbōchō.')
 if(g.phase==='post-deploy')return say('I’ll check the supplies before the next turn.')
 if(g.phase==='attune')return say('The crystals are humming again.')
 return say(['I’ve cleared a spot on the workbench.','Gart left her notes in the strangest place again.','Fresh page, fresh plans.'][g.turn%3])
}
let last,bar
export function showDialogue(app,g,side,local){
 if(!app.querySelector('.sunset'))return
 const [who,text]=dialogue(g,side,local)
 if(last!==text||bar?.dataset.speaker!==who){
  last=text
  bar=document.createElement('aside')
  bar.className='coach match-dialogue'
  bar.dataset.speaker=who
  bar.setAttribute('aria-label','Character dialogue')
  bar.innerHTML='<div aria-hidden="true"></div><section><strong></strong><span></span></section>'
  bar.firstChild.style.backgroundImage='url(./speakers/'+who+'.webp)'
  bar.querySelector('strong').textContent=who
  bar.querySelector('span').textContent=text
 }
 const prompt=app.querySelector('.sunset .phase-label p[role="status"]')
 bar.querySelector('p[role="status"]')?.remove()
 if(prompt)bar.querySelector('strong').after(prompt)
 bar.querySelector('section').scrollTop=0
 app.append(bar)
}
