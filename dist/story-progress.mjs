const key='cr-story-v1'
let memory,sessionClears=[]
function read(k){
 try{return JSON.parse(localStorage.getItem(k))}catch{return null}
}
export function progress(){
 const saved=memory??read(key),list=read('atelierLessons')
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=7
 const done=[...new Set([...(Array.isArray(list)?list.filter(valid):[]),...sessionClears])]
 const next=[1,2,3,4,5,6,7].find(i=>!done.includes(i))
 const returning=!!saved||done.length>0||!!read('cr-grand-commission-v1')||!!read('metarikor-decks-v2')?.length||!!read('cr-workshop-config-v1')
 const hasChapter=valid(saved?.chapter)
 const chapter=hasChapter?saved.chapter:next||1
 const line=hasChapter&&[2,4,6].includes(saved.line)?saved.line:2
 const practice=hasChapter&&chapter<7&&saved.practice===true
 // Optional dialogue beats share a line with the choice they return to.
 const aside=hasChapter&&chapter===1&&line===2&&['flask','both'].includes(saved?.aside)?saved.aside:
  line===6&&saved?.aside==='question'?'question':null
 return {done,returning,hasStory:hasChapter||done.length>0,practice,chapter,line,aside}
}
export function remember(chapter,line=2,practice=false,aside=null){
 memory={chapter,line,practice}
 if(aside)memory.aside=aside
 try{localStorage.setItem(key,JSON.stringify(memory))}catch{}
}
export function complete(n){
 const {done}=progress()
 const first=!done.includes(n)
 if(first){
  done.push(n)
  sessionClears=done
  try{localStorage.setItem('atelierLessons',JSON.stringify(done))}catch{}
 }
 remember([1,2,3,4,5,6,7].find(i=>!done.includes(i))||1)
 return first
}
export function entry(query){
 const direct=Number(new URLSearchParams(query).get('chapter'))
 if(Number.isInteger(direct)&&direct>0&&direct<=7)return direct
 return 0
}
