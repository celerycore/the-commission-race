import test from 'node:test'
import assert from 'node:assert/strict'
import {actor,newGame,mulligan,play,passInterrupt,passEmptyInterrupts,decide,syncAttachments,playable} from '../dist/game.mjs'
import {pairs} from '../dist/starter.mjs'
import {applyMove,guestView} from '../dist/rooms.mjs'

function duel(items=[],side=0){
 const deck=pairs.concat('acolyte')
 const g=newGame([deck,deck],{first:0})
 mulligan(g,[]);mulligan(g,[])
 g.phase='deploy'
 for(const p of g.players){p.mana=6;p.affinities=['Light','Fire'];p.hand=[]}
 const unit={id:'ps',uid:100,hp:3,boost:0,ward:0,items:items.map((id,i)=>({id,uid:101+i,owner:1-side}))}
 syncAttachments(unit)
 g.players[side].board.push(unit)
 g.players[side].hand.push({id:'defense-potion',uid:110})
 return {g,unit}
}
function potion(g,key='u100'){
 assert.ok(play(g,110,key))
 assert.ok(passInterrupt(g))
}
test('Workshop and bare Unit get Ward 3 without a prompt',()=>{
 for(const key of ['u100','p0']){
  const {g,unit}=duel(key==='p0'?['tidal-bind']:[])
  potion(g,key)
  assert.equal((key==='p0'?g.players[0]:unit).ward,3)
  assert.equal(g.phase,'deploy')
  assert.ok(!g.requests?.length)
  assert.equal(g.players[0].discard[0].id,'defense-potion')
 }
})
test('remove only the selected attachment, undo its effects and resume play',()=>{
 const {g,unit}=duel(['hand-taser','tidal-bind'])
 assert.equal(unit.time,'Stasis')
 potion(g)
 assert.equal(actor(g),0)
 assert.equal(unit.ward,3)
 assert.equal(passInterrupt(g),false)
 assert.deepEqual(playable(g),[])
 assert.equal(decide(g,'110'),false)
 assert.ok(decide(g,'102'))
 assert.equal(unit.time,'Haste')
 assert.ok(!unit.soaked)
 assert.deepEqual(unit.items.map(x=>x.id),['hand-taser'])
 assert.deepEqual(g.players[1].discard,[{id:'tidal-bind',uid:102}])
 assert.equal(g.phase,'deploy')
 assert.equal(decide(g,'101'),false)
})
test('decline keeps all cards and still grants Ward',()=>{
 const {g,unit}=duel(['evocation-gravity'])
 potion(g)
 assert.ok(decide(g,'keep'))
 assert.equal(unit.items.length,1)
 assert.equal(unit.ward,3)
 assert.equal(g.phase,'deploy')
})
test('duplicate items are distinct and HP cannot exceed the new maximum',()=>{
 const {g,unit}=duel(['guild-pennant','guild-pennant'])
 unit.hp=5
 unit.items[1].owner=0
 potion(g)
 assert.ok(decide(g,'102'))
 assert.equal(unit.hp,4)
 assert.equal(unit.items[0].uid,101)
 assert.equal(g.players[0].discard.at(-1).uid,102)
})
test('guest controls the choice before the pending enemy spell resolves',()=>{
 const {g,unit}=duel(['evocation-gravity'],1)
 g.players[0].hand.push({id:'snap',uid:111})
 assert.ok(play(g,111,'u100'))
 assert.ok(play(g,110,'u100'))
 passEmptyInterrupts(g)
 assert.equal(actor(g),1)
 assert.equal(unit.ward,3)
 assert.equal(guestView(g).requests[0].side,1)
 assert.ok(applyMove(g,'decide',['101']))
 assert.equal(unit.items.length,0)
 assert.equal(unit.ward,2)
 assert.equal(g.phase,'deploy')
 assert.equal(g.players[0].discard.filter(e=>e.id==='snap').length,1)
})
test('canceled potion leaves the attachment and grants no Ward',()=>{
 const {g,unit}=duel(['evocation-gravity'])
 assert.ok(play(g,110,'u100'))
 g.window.queue[0].canceled=true
 passInterrupt(g)
 assert.equal(unit.items.length,1)
 assert.equal(unit.ward,0)
 assert.ok(!g.requests?.length)
})
