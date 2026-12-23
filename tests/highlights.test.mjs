import test from 'node:test'
import assert from 'node:assert/strict'
import {playCue,fieldCues} from '../dist/highlights.mjs'
import {practice} from '../dist/lessons.mjs'
import {pairs} from '../dist/starter.mjs'
import {attune,playable,play,actor} from '../dist/game.mjs'
import {lessonStep} from '../dist/script.mjs'

function shown(g,step){
 return playable(g,0).flatMap(choice=>{
  const label=playCue(g,0,choice,step)
  return label?[[choice.entry.id,label]]:[]
 })
}
test('hand highlights respect Mana, locks, targets, guided pages and rival priority',()=>{
 const g=practice(4,pairs),p=g.players[0]
 assert.deepEqual(shown(g),[])
 g.phase='deploy'
 assert.deepEqual(shown(g),[['capital-guild-firebrand','Play']])
 g.phase='attune'
 assert.ok(attune(g,'Fire'))
 assert.deepEqual(shown(g),[['capital-guild-firebrand','Play'],['fireball','Play']])
 assert.deepEqual(shown(g,null),[])
 assert.deepEqual(shown(g,lessonStep(4,g,{})),[['fireball','Play']])
 p.mana=2
 assert.deepEqual(shown(g),[['capital-guild-firebrand','Play']])
 p.hand=[{id:'snap',uid:101}]
 assert.deepEqual(shown(g),[])
 g.players[1].board.push({...p.board[0],uid:102,id:'pr'})
 assert.deepEqual(shown(g),[['snap','Play']])
 g.phase='post-deploy'
 assert.deepEqual(shown(g),[['snap','Play']])
 const legal=playable(g,0)[0]
 g.active=1
 assert.equal(playCue(g,0,legal),'')
 assert.deepEqual(shown(g),[])
})
test('only legal responses glow in an interrupt',()=>{
 const g=practice(5,pairs)
 g.players[0].hand.push({id:'wg',uid:190})
 assert.deepEqual(shown(g),[['stasis','Respond']])
 const move=playable(g,0)[0]
 assert.ok(play(g,move.entry.uid,move.targets[0]))
 assert.deepEqual(shown(g),[])
 assert.equal(playCue(g,0,move),'')
})
test('blocked input, other phases and recycle-only actions do not advertise plays',()=>{
 const g=practice(1,pairs)
 const choice=playable(g)[0]
 assert.equal(actor(g),0)
 for(const key of ['canDelete','canRecycle'])assert.equal(playCue(g,0,{...choice,targets:[],[key]:true}),'')
 g.requests=[{side:0}]
 assert.equal(playCue(g,0,choice),'')
 delete g.requests
 for(const phase of ['mulligan','block','attune','attack','over']){
  g.phase=phase
  assert.equal(playCue(g,0,choice),'')
 }
})
test('field badges follow ability availability, including New and Exhausted',()=>{
 const g=practice(1,pairs)
 const u={id:'goblin-shaman',uid:105,hp:1,items:[],fresh:true}
 g.players[0].board.push(u)
 assert.equal(fieldCues(g,0).size,0)
 u.fresh=false
 assert.equal(fieldCues(g,0).get(u.uid),'Ability')
 u.exhausted=true
 assert.equal(fieldCues(g,0).size,0)
 u.exhausted=false
 g.active=1
 assert.equal(fieldCues(g,0).size,0)
})
