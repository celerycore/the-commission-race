import {actor,eligibleBlockers,eligibleAttackers,attune,lockDeployment,lockAttacks,lockBlocks,passInterrupt} from './game.mjs?v=matchlog1'
export function lessonStep(n,g,i){
 if(!n||n>6||!g||g.phase==='over'||actor(g)!==0)return null
 const [a,b]=g.players
 const step=(action,text,value)=>({action,text,value})
 const required=(id,target='')=>{
  const e=a.hand.find(x=>x.id===id)
  if(!e)return null
  const label={wg:'Workshop Guard',pr:'Practice Raider',ps:'Practice Shield',fireball:'Fireball',stasis:'Frostbound Stasis'}[id]
  if(i.card!==e.uid)return step('choose-card','Tap '+label+' in your hand.',e.uid)
  if(target&&i.target!==target)return step('target',n===4?'Aim Fireball at my Workshop.':'My heel’s up. Target me, the attacking Unit.',target)
  return {...step('cast',n===5?'Tap Queue Interrupt now to freeze me.':'Tap Deploy to play '+label+'.'),uid:e.uid,target}
 }
 switch(g.phase){
 case 'attune':return n===4?step('attune','Tap Fire to attune. Keep all five Mana.','Fire'):step('attune',n===2&&g.turn===1?'One Mana short. Tap Mana Boost to afford the Raider.':n===6?'The ink held! Your barrier stopped 2 damage. Tap Mana Boost.':'Tap Mana Boost before the counterattack.','mana')
 case 'deploy':
  if(n===3&&g.turn===2&&a.board.length===1)return required('ps')
  return (g.turn===1&&(n===1?required('wg'):n===2?required('pr'):n===4?required('fireball','p1'):null))||step('deploy','Tap End Deploy to move to combat.')
 case 'post-deploy':return step('deploy','Tap End Turn. Your Unit will ready next turn.')
 case 'interrupt':
  if(n===5&&g.turn===1&&g.window.lane==='pre-block'&&!g.window.used[0]&&a.hand.some(e=>e.id==='stasis'))return required('stasis','u'+b.board[0].uid)
  return step('pass',n===3&&g.window.lane==='pre-block'?'Pass to the blocking step.':n===6&&g.window.lane==='pre-block'?'Pass. Let’s test your Emergency Barrier.':'Pass priority to continue.')
 case 'attack':{
  const ready=eligibleAttackers(g)
  const u=ready.find(unit=>i.attackers.includes(unit.uid))||ready[0]
  if(n===3&&ready.length>1&&!i.attackers.length)return {...step('attack-unit','Tap either Shield to attack.',u.uid),anyReady:true}
  if(!u)return {...step('attacks','Tap Skip Attack. Your new Unit needs a turn.'),ids:[]}
  return i.attackers.includes(u.uid)?{...step('attacks','Tap Attack to confirm.'),ids:[u.uid]}:step('attack-unit','Tap the ready '+({wg:'Workshop Guard',ps:'Practice Shield',pr:'Practice Raider'}[u.id])+' to attack.',u.uid)
 }
 case 'block':{
  const attack=g.attacks[0],block=eligibleBlockers(g)[0]?.uid
  if(n===3&&!i.blocks.length)return i.lane===attack?step('block-unit','Now tap Practice Shield to block the Raider.',block):step('lane','Eyes up. Tap the attacking Practice Raider.',attack)
  if(!i.blocksConfirmed)return step('confirm-blocks',n===6?'Leave the Raider unblocked. Tap Confirm. Trust the ink.':'Hold that line. Tap Confirm to set your block.')
  return {...step('blocks','Tap Lock Combat to resolve the strike.'),blocks:n===3?[{attack,block}]:[]}
 }
 }
}
export function validMove(s,op,args){
 if(!s)return false
 const [v,t]=args
 switch(op){
 case 'play':return s.action==='cast'&&v===s.uid&&t===s.target&&args.slice(2).every(x=>x==null||Array.isArray(x)&&!x.length)
 case 'attune':return s.action==='attune'&&v===s.value
 case 'lockDeployment':return s.action==='deploy'
 case 'passInterrupt':return s.action==='pass'
 case 'lockAttacks':return s.action==='attacks'&&JSON.stringify(v)===JSON.stringify(s.ids)
 case 'lockBlocks':return s.action==='blocks'&&v.length===s.blocks.length&&v.every((x,j)=>x.attack===s.blocks[j].attack&&x.block===s.blocks[j].block)
 default:return false
 }
}
export function rivalLesson(g){
 switch(g.phase){
 case 'attune':return attune(g,'mana')
 case 'deploy':case 'post-deploy':return lockDeployment(g)
 case 'attack':{
   const raider=eligibleAttackers(g).find(u=>u.id==='pr')
   return lockAttacks(g,raider?[raider.uid]:[])
  }
 case 'block':return lockBlocks(g,[])
 case 'interrupt':return passInterrupt(g)
 }
 return false
}
const moves=new Set('cancel-play choose-card choose-playable card-mode target cast delete-cost recycle mulligan attune deploy pass attack-unit attacks lane block-unit confirm-blocks blocks mana-action unit-ability time-ability resolve-choice'.split(' '))
export function hint(app,s){
 if(!s)return
 for(const b of app.querySelectorAll('button[data-action]')){
  const {action,value}=b.dataset
  if(!moves.has(action))continue
  const ok=action===s.action&&(s.anyReady||s.value==null||String(s.value)===value)
  if(!ok){b.disabled=true;b.classList.add("lesson-locked");b.classList.remove('board-target');continue}
  b.classList.add('lesson-focus')
  b.setAttribute('aria-describedby','lesson-tip')
  if(action==='choose-card')b.closest('.hand-entry')?.classList.add('lesson-card')
 }
 const tip=app.querySelector('.coach span')
 if(tip){tip.id='lesson-tip';tip.textContent=s.text}
}
