const key='cr-story-v1'
let memory
function read(k){
 try{return JSON.parse(localStorage.getItem(k))}catch{return null}
}
export function progress(){
 const saved=memory??read(key),list=read('atelierLessons')
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=7
 const done=Array.isArray(list)?[...new Set(list.filter(valid))]:[]
 const next=[1,2,3,4,5,6,7].find(i=>!done.includes(i))
 const returning=!!saved||done.length>0||!!read('cr-grand-commission-v1')||!!read('metarikor-decks-v2')?.length||!!read('cr-workshop-config-v1')
 return {done,returning,hasStory:valid(saved?.chapter)||done.length>0,practice:saved?.practice===true,chapter:valid(saved?.chapter)?saved.chapter:next||1,line:[2,4,6].includes(saved?.line)?saved.line:2}
}
export function remember(chapter,line=2,practice=false){
 memory={chapter,line,practice}
 try{localStorage.setItem(key,JSON.stringify(memory))}catch{}
}
export function complete(n){
 const {done}=progress()
 if(!done.includes(n))done.push(n)
 try{localStorage.setItem('atelierLessons',JSON.stringify(done))}catch{}
 remember([1,2,3,4,5,6,7].find(i=>!done.includes(i))||1)
}
export function entry(query){
 const direct=Number(new URLSearchParams(query).get('chapter'))
 if(Number.isInteger(direct)&&direct>0&&direct<=7)return direct
 return 0
}
