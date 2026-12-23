import assert from 'node:assert/strict'
import {confirmSkip} from '../dist/skip.mjs'
let active,exits=0
const cancel={},skip={}
globalThis.document={getElementById:()=>active,body:{append:d=>active=d},createElement:()=>({style:{},setAttribute(){},querySelectorAll:()=>[cancel,skip],showModal(){this.open=true},close(){this.open=false},remove(){active=null}})}
for(const ok of [false,true]){
 cancel.style={};skip.style={}
 confirmSkip(()=>exits++)
 assert.match(active.innerHTML,/Return through Story in the lobby to replay this scene/)
 if(ok)skip.onclick();else cancel.onclick()
 assert(!active);assert.equal(exits,Number(ok))
}
