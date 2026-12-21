import assert from 'node:assert/strict'
import {coach} from '../dist/guide.mjs'
const tag={},line={}
globalThis.document={createElement:()=>({setAttribute(){},getContext(){},querySelector:q=>q==='strong'?tag:line,firstChild:{isConnected:false}})}
globalThis.fetch=()=>new Promise(()=>{})
const field={querySelector:()=>null},app={querySelector:()=>field,append(el){this.children.push(el)}}
for(const n of [1,2,2,3,4,5,6,7]){
app.children=[field]
coach(app,{n},{players:[{hand:[]}],phase:'attack'}, {attackers:[]},true,null,false,true)
assert.equal(app.children[0],field)
assert.equal(app.children[1].className,'coach')
if(n===2)assert.match(tag.textContent,/Miko/)
}
console.log("Guide is present in all chapters and on rerender")
import {readFileSync} from 'node:fs'
const css=readFileSync('dist/atelier.css','utf8')
const split=Number(css.match(/--guideY:calc\(var\(--tableH\) \* ([.0-9]+)\)/)[1])
for(const h of [568,642,720,844,915,1024]){
 const guide=Math.max(56,Math.min(94,h*.1)),table=h-guide
 assert(table*.64<=table*split)
 assert(table*split+guide<=table*.648+guide)
 assert.equal(table+guide,h)
}
for(const n of [1,2,3,4,5,6,7])for(const winner of [0,1,null]){
 app.children=[field]
 coach(app,{n},{players:[{}],phase:'over',winner},{},false,null,false,false)
 assert.equal(app.children[1]?.className,'coach')
 assert.match(line.textContent,/Continue|Talk to Gart/)
}
