import assert from 'node:assert/strict'
import test from 'node:test'
import {practice} from '../dist/lessons.mjs'
import {lessonStep,validMove,rivalLesson} from '../dist/script.mjs'
import {firstDay} from '../dist/orientation.mjs'
import {rehearsal,explainTurn,cardHelp} from '../dist/help.mjs'
import {pairs} from '../dist/starter.mjs'
import * as engine from '../dist/game.mjs'

function playScene(n,auto=true){
 const g=practice(n,pairs,n===6?engine.normalizeConfig({reinforce:2,modules:['barrier']}):undefined)
 if(auto)engine.passEmptyInterrupts(g)
 const match={n,page:0},events=[]
 const empty=()=>({attackers:[],blocks:[],blocksConfirmed:false})
 let input=empty()
 for(let i=0;i<100&&g.phase!=='over';i++){
  const step=lessonStep(n,g,input)
  if(firstDay(match,g,step)){assert.equal(n,4);match.page++;continue}
  if(!step){
   assert.equal(engine.actor(g),1)
   assert.ok(rivalLesson(g))
  }else{
   const {action,value,uid,target,ids,blocks}=step
   const before=JSON.stringify([g,input])
   assert.ok(rehearsal(step,g).length)
   assert.equal(JSON.stringify([g,input]),before)
   events.push({action,value,turn:g.turn,independent:step.independent})
   switch(action){
   case 'choose-card':assert.ok(engine.playable(g).some(c=>c.entry.uid===value));input.card=value;continue
   case 'target':input.target=value;continue
   case 'attack-unit':input.attackers.push(value);continue
   case 'lane':
    assert.ok(engine.blockableAttackers(g).some(u=>u.uid===value))
    assert.match(explainTurn(g,input),/attacking enemy first/)
    assert.equal(validMove(step,'lockBlocks',[[]]),false)
    input.lane=value;continue
   case 'block-unit':
    assert.ok(engine.eligibleBlockers(g).some(u=>u.uid===value))
    input.blocks.push({attack:input.lane,block:value});continue
   case 'confirm-blocks':input.blocksConfirmed=true;continue
   default:{
    const [op,...args]={
     cast:['play',uid,target,[],[],[],null],pass:['passInterrupt'],deploy:['lockDeployment'],
     attacks:['lockAttacks',ids],blocks:['lockBlocks',blocks],attune:['attune',value]
    }[action]
    assert.ok(validMove(step,op,args))
    assert.ok(engine[op](g,...args))
   }
   }
  }
  if(auto)engine.passEmptyInterrupts(g)
  input=empty()
 }
 assert.equal(g.winner,0)
 return {g,events}
}

test('start by choosing a card and deploy it without a reading gate',()=>{
 const {events}=playScene(1)
 assert.deepEqual(events.slice(0,3).map(e=>e.action),['choose-card','cast','deploy'])
 assert.equal(playScene(2).events.find(e=>e.action==='choose-card').independent,true)
})
test('block twice with two distinct Shields, keeping our last heart',()=>{
 const {g,events}=playScene(3)
 assert.equal(events[0].action,"lane")
 const blocks=events.filter(e=>e.action==='block-unit')
 assert.equal(blocks.length,2)
 assert.notEqual(blocks[0].value,blocks[1].value)
 assert.equal(blocks[0].independent,false)
 assert.equal(blocks[1].independent,true)
 assert.equal(g.players[0].hp,1)
 assert.deepEqual(g.players[0].board.map(u=>u.hp),[1,1])
})
test('all six scenes finish with automatic or manual priority',()=>{
 for(let n=1;n<=6;n++)for(const auto of [true,false])playScene(n,auto)
})
test('Gart distinguishes locks from extra costs before and after attuning',()=>{
 const g=practice(4,pairs)
 g.phase='deploy'
 assert.match(cardHelp(g)[0][1],/3 Mana/)
 assert.match(cardHelp(g)[1][1],/Requires Fire/)
 g.phase='attune'
 engine.attune(g,'Fire')
 assert.match(cardHelp(g)[0][1],/2 Mana/)
 assert.match(cardHelp(g)[1][1],/3 Mana/)
})

function mockGuide(t,reduced){
 const saved=['document','setTimeout','clearTimeout','matchMedia'].map(k=>[k,globalThis[k]])
 t.after(()=>{for(const [k,v] of saved)if(v===undefined)delete globalThis[k];else globalThis[k]=v})
 const pending=new Map(),nodes=[],levels=[]
 globalThis.setTimeout=(fn,ms)=>{pending.set(fn,ms);return fn}
 globalThis.clearTimeout=fn=>pending.delete(fn)
 globalThis.matchMedia=()=>({matches:reduced})
 const run=ms=>{for(const [fn,time] of pending)if(time===ms){pending.delete(fn);fn()}}
 function node(){return {
  animate:()=>({cancel(){}}),isConnected:true,dataset:{},classList:{add(){},remove(){},toggle(){}},
  style:{setProperty(){}},setAttribute(){},addEventListener(){},removeEventListener(){},
  closest:()=>null,remove(){this.isConnected=false},
  getBoundingClientRect:()=>({width:360,height:800,left:0,top:0})
 }}
 globalThis.document={createElement:node,querySelector:()=>null}
 const app={...node(),querySelector:()=>node(),append:n=>nodes.push(n)}
 return {app,nodes,levels,run,pending}
}

test('help escalates, demonstrates, and cancels without taking a turn',async t=>{
 const {assist}=await import('../dist/help.mjs')
 const g=practice(2,pairs)
 engine.attune(g,'mana')
 const step=lessonStep(2,g,{})
 firstDay({n:2},g,step)
 const before=JSON.stringify(g)
 const {app,nodes,levels,run,pending}=mockGuide(t,true)
 const line={textContent:step.text,parentElement:{}}
 const stop=assist(app,step,g,line,n=>levels.push(n))
 run(3000);run(6000)
 assert.equal(line.textContent,step.text)
 run(10000)
 assert.match(line.textContent,/Tap Practice Raider/)
 run(15000);run(0);run(1150)
 assert.equal(nodes[1].dataset.actionLabel,'Deploy')
 assert.deepEqual(levels,[1,2,3,4])
 stop()
 assert.equal(pending.size,0)
 assert.equal(JSON.stringify(g),before)
})

test('blocking preview survives idle hints and Fire needs only a highlight',async t=>{
 const {assist}=await import('../dist/help.mjs')
 const {app,nodes,run,pending}=mockGuide(t,false)
 const line={parentElement:{}}
 const game=practice(3,pairs)
 engine.passEmptyInterrupts(game)
 const step=lessonStep(3,game,{blocks:[]})
 firstDay({n:3},game,step)
 assert.equal(step.action,'lane')
 const stop=assist(app,step,game,line,()=>{})
 for(const [time,label] of [[0,'Attacker'],[2400,'Blocker'],[3000,'Blocker'],[4800,'Confirm'],[6000,'Confirm'],[7200,'Lock Combat'],[9600,'']]){
  run(time)
  assert.equal(nodes[1].textContent,label)
 }
 stop()
 const fire=practice(4,pairs)
 const end=assist(app,lessonStep(4,fire,{}),fire,line,()=>{})
 for(const ms of [3000,6000,10000,15000,0])run(ms)
 assert.ok(!nodes[3].textContent)
 end()
 assert.equal(pending.size,0)
})

test('first practice offers exactly eight moves and leaves the second Guard in hand',()=>{
 const {events,g}=playScene(1)
 assert.deepEqual(events.map(e=>e.action),[
  'choose-card','cast','deploy','attacks','attune','deploy','attack-unit','attacks'
 ])
 assert.equal(events[6].independent,true)
 assert.equal(events[6].value,events[0].value)
 const [us,gart]=g.players
 assert.deepEqual([us.hp,gart.hp,us.mana,us.capacity,us.manaBoosts],[20,0,4,4,1])
 assert.deepEqual(us.hand.map(c=>c.id),['wg'])
 assert.notEqual(us.hand[0].uid,events[6].value)
 assert.equal(gart.mana,2)
 assert.equal(gart.board.length,0)
})

test('story saves keep old practice checkpoints and award only the first clear',async t=>{
 const store=new Map([
  ['atelierLessons','[1,1,2,0,9]'],
  ['cr-story-v1','{"chapter":3,"line":6,"practice":true}']
 ])
 const original=globalThis.localStorage
 globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 t.after(()=>{if(original)globalThis.localStorage=original;else delete globalThis.localStorage})
 const {progress,remember,complete}=await import('../dist/story-progress.mjs')
 assert.deepEqual(progress().done,[1,2])
 assert.equal(progress().practice,true)
 assert.equal(complete(3),true)
 assert.equal(progress().chapter,4)
 assert.equal(progress().practice,false)
 remember(1,2,false,'both')
 assert.equal(progress().aside,'both')
 assert.equal(complete(1),false)
 assert.equal(progress().chapter,4)
 assert.equal(complete(7),true)
 assert.equal(complete(7),false)
 assert.deepEqual(JSON.parse(store.get('atelierLessons')),[1,2,3,7])
})
