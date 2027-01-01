// Prefer Cubism Core when available. The local player below also works offline.
let core
function getCore(){
 return core??=new Promise(resolve=>{
 const script=document.createElement('script')
 script.src='https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js'
 script.onload=()=>resolve(window.Live2DCubismCore)
 script.onerror=()=>resolve(null)
 document.head.appendChild(script)
 })
}
function attach(data,buf){
 if(!globalThis.window)return
 getCore().then(lib=>{
 if(!lib)return
 const moc=lib.Moc.fromArrayBuffer(buf.slice(0))
 if(!moc)return
 const model=lib.Model.fromMoc(moc)
 if(!model)return
 const poses=[]
 for(let i=0;i<8;i++){
 model.parameters.values.set([i&1,(i>>1)&1,i>>2])
 model.update()
 const m=model.drawables.opacities.findIndex(x=>x>.99)
 if(m<0||m!==i%4)return
 poses.push({m,top:model.drawables.vertexPositions[m][1]})
 }
 if(poses[4].top>poses[0].top)data.poses=poses
 model.release();moc._release()
 }).catch(()=>{})
}
// Local player for the four-mesh Instructor.moc3 layout exported by rig.mjs.
// Nearest drawn key for speech and eyelids, linear interpolation for breath.
const cache=new Map()
async function read(who){
 const spec=await (await fetch('./cast/'+who+'.model3.json')).json()
 const pic=new Image();pic.src='./cast/'+spec.FileReferences.Textures[0]
 const buf=await (await fetch('./cast/'+spec.FileReferences.Moc)).arrayBuffer()
 await pic.decode()
 const slots=new Uint32Array(buf,64,102)
 const array=(n,len)=>new Float32Array(buf,slots[n],len)
 if(new Uint32Array(buf,slots[0],6)[4]!==4)throw Error('Unexpected rig')
 const uv=array(78,32),alpha=array(68,32),xy=array(71,256)
 const data={pic,uv,alpha,xy};attach(data,buf);return data
}
export async function perform(stage,who,words){
 if(!cache.has(who))cache.set(who,read(who))
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',who)
 const ctx=canvas.getContext('2d')
 const data=await cache.get(who),{pic,uv,alpha,xy}=data
 if(!stage.isConnected)return
 stage.replaceChildren(canvas)
 const start=performance.now(),still=document.documentElement?.classList?.contains('guild-low')||matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=-1
 function frame(now){
 if(!canvas.isConnected)return
 const t=still?0:(now-start)/1000
 if(t-last>.04){
 last=t
 const index=Math.floor(t/.049),mouth=+(index<words.length&&/\p{L}/u.test(words[index])&&Math.sin(t*27)>.03)
 const blink=+(t%3.61>1.82&&t%3.61<1.97),breath=(1-Math.cos(t*1.9))/2
 const key=mouth+2*blink
 ctx.clearRect(0,0,512,512)
 for(let m=0;m<4;m++){
 const k=m*8+key
 if(data.poses?data.poses[key].m!==m:!alpha[k])continue
 const low=data.poses?.[key].top??xy[k*8+1],high=data.poses?.[key+4].top??xy[(k+4)*8+1]
 const y=256*(1-low*(1-breath)-high*breath)
 const u=m*8
 ctx.drawImage(pic,uv[u]*pic.width,uv[u+1]*pic.height,(uv[u+4]-uv[u])*pic.width,(uv[u+5]-uv[u+1])*pic.height,0,y,512,512-y)
 }
 }
 if(!still&&!document.documentElement?.classList?.contains('guild-low'))requestAnimationFrame(frame)
 }
 frame(start)
}
