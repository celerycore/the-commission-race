import {dialogue} from './dist/dialogue.mjs'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const player=()=>({hp:20,board:[],get hand(){throw Error('private hand')}})
for(const side of [0,1]){
 const g={phase:'deploy',turn:1,active:side,players:[player(),player()]}
 assert.equal(dialogue(g,side)[0],'Miko')
 for(const id of ['gart','aelune','shiori-pictomancer','mizuki','edelweiss']){
 g.players[side].board=[{id,uid:1}]
 const [speaker]=dialogue(g,side)
 assert.notEqual(speaker,'Miko')
 assert(existsSync('dist/speakers/'+speaker+'.webp'))
 }
 g.phase='block';g.attacks=[1]
 assert.equal(dialogue(g,1-side)[0],'Edelweiss')
 g.phase='over';g.winner=side
 assert.match(dialogue(g,side)[1],/did it/)
 assert.match(dialogue(g,1-side)[1],/gather/)
}
