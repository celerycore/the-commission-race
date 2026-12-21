import {lessonStep,validMove,rivalLesson} from '../dist/script.mjs'
import {actor,passEmptyInterrupts} from '../dist/game.mjs?v=matchlog1'
import {applyMove} from '../dist/rooms.mjs?v=matchlog1'
import {practice} from '../dist/lessons.mjs'
import assert from 'node:assert/strict'
const pairs="wg pr ps capital-guild-firebrand fireball stasis snap white-slime luminous defense-potion".split(" ").flatMap(x=>[x,x])
for(let n=1;n<=6;n++){
 const g=practice(n,pairs,{reinforce:2,modules:['barrier']})
 let i,actions=[]
 const reset=()=>i={attackers:[],blocks:[]}
 reset()
 for(let j=0;j<80&&g.phase!=='over';j++){
 if(actor(g)===1){assert(rivalLesson(g));passEmptyInterrupts(g);continue}
 const s=lessonStep(n,g,i)
 assert(s,g.phase)
 actions.push(s.action)
 assert(!lessonStep(7,g,i))
 assert(!validMove(s,'recycle',[1]))
 assert(!validMove(s,'play',[s.uid,'p0']))
 if(s.action!=='pass')assert(!validMove(s,'passInterrupt',[]))
 if(s.action!=='deploy')assert(!validMove(s,'lockDeployment',[]))
 if(s.action==='choose-card'){i.card=s.value;continue}
 if(s.action==='target'){i.target=s.value;continue}
 if(s.action==='attack-unit'){i.attackers.push(s.value);continue}
 if(s.action==='lane'){i.lane=s.value;continue}
 if(s.action==='block-unit'){i.blocks.push({attack:i.lane,block:s.value});continue}
 if(s.action==='confirm-blocks'){i.blocksConfirmed=true;continue}
 const [op,...args]={cast:['play',i.card,i.target??'',[],[],[],null],attune:['attune',s.value],deploy:['lockDeployment'],pass:['passInterrupt'],attacks:['lockAttacks',i.attackers],blocks:['lockBlocks',i.blocks]}[s.action]
 assert(validMove(s,op,args))
 assert(applyMove(g,op,args),s.action)
 passEmptyInterrupts(g);reset()
 }
 console.log(n,actions.join(' '),g.winner,g.players[0].hp)
 assert.equal(g.winner,0)
 if(n===6){assert.equal(g.players[0].hp,22);assert(g.players[0].facilitiesUsed.includes('barrier'))}
}
import {hint} from '../dist/script.mjs'
function control(action,value){
 const classes=new Set()
 return {dataset:{action,value},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},classes,setAttribute(){},closest(){return null}}
}
for(const [action,value,bad] of [['choose-card','4','8'],['target','p1','p0'],['attune','Fire','Ice'],['block-unit','21','22']]){
 const buttons=[control(action,value),control(action,bad),control('deploy'),control('pass'),control('restart')]
 hint({querySelectorAll:()=>buttons,querySelector:()=>null},{action,value})
 assert(buttons[0].classes.has('lesson-focus'))
 assert(buttons.slice(1,4).every(b=>b.disabled))
 assert(!buttons[4].disabled)
}
