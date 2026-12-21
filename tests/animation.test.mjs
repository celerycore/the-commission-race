import {perform} from '../dist/stage.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.fetch=async path=>{const b=fs.readFileSync('dist/'+path);return {json:()=>JSON.parse(b),arrayBuffer:()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}}
globalThis.Image=class{width=1024;height=1024;decode(){assert(fs.existsSync('dist/'+this.src))}}
globalThis.matchMedia=()=>({matches:false})
let next,frames=new Set(),heights=new Set()
globalThis.requestAnimationFrame=f=>next=f
globalThis.document={createElement:()=>({isConnected:true,setAttribute(){},getContext:()=>({clearRect(){},drawImage(pic,u,v,w,h,x,y){frames.add([u,v].join());heights.add(y)}})})}
for(const name of ['Gart','Miko','Aelune','Shiori','Edelweiss','Mizuki']){
 frames.clear();heights.clear()
 await perform({isConnected:true,replaceChildren(){}},name,'Speaking for the entire lesson and keeping the Kōbōchō informed as we go.')
 const t=performance.now()
 for(let i=1;i<90;i++)next(t+45*i)
 assert.equal(frames.size,4);assert(heights.size>50);console.log(name,frames.size,heights.size)
}
