import {perform} from './stage.mjs'
import {progress} from './story-progress.mjs'
import {lessons} from './lessons.mjs?v=lesson4c'

function setQuality(low){
 document.documentElement.classList.toggle('guild-low',low)
 try{localStorage.setItem('cr-guild-quality',low?'low':'auto')}catch{}
}
try{if(localStorage.getItem('cr-guild-quality')==='low')setQuality(true)}catch{}

// The menu shares the live lobby controls, deck store and music crystal.
export function guildMenu(openStory){
 const {done,chapter,line,practice,aside}=progress()
 const graduated=done.includes(7)
 const menu=document.createElement('dialog')
 menu.id='guild-home'
 menu.setAttribute('aria-label','Capital Adventurers’ Guild')
 menu.innerHTML=`<section>
  <div class="guild-portrait" aria-hidden="true"></div>
  <div class="guild-choices">
   <h1>The Commissioner’s Race</h1>
   <p>Capital Adventurers’ Guild</p>
   <button class="guild-story" autofocus>Story<small></small></button>
   <button class="guild-run">Grand Commission</button>
   <div class="guild-tools">
    <button data-tab="duel">Duel</button><button data-tab="builder">Decks</button>
    <button class="guild-settings" aria-expanded="false">Settings</button>
   </div>
   <button class="guild-motion" hidden>Low 2D</button>
   <button class="guild-list">Chapters · ${done.length} / 7 complete</button>
  </div>
 </section>`
 const find=q=>menu.querySelector(q)
 const story=find('.guild-story'),run=find('.guild-run')
 const replay=graduated&&!practice&&!aside&&line===2
 const label=practice?'Restart practice':line>2||aside?'Resume scene':chapter===1?'Guided match':'Continue'
 story.querySelector('small').textContent=replay?'Replay your first day':lessons[chapter-1][0]+' · '+label
 if(graduated){
  story.before(run)
  story.removeAttribute('autofocus')
  run.autofocus=true
 }
 ;(graduated?run:story).classList.add('guild-feature')
 const close=()=>{menu.close();menu.remove()}
 story.onclick=()=>{close();openStory(replay?0:chapter,!replay)}
 find('.guild-list').onclick=()=>{close();openStory(0)}
 function tab(name){
  close()
  document.querySelector('.masthead [data-action="view"][data-value="'+name+'"]').click()
 }
 run.onclick=()=>tab('commission')
 for(const b of menu.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab)
 const toggle=find('.guild-settings'),quality=find('.guild-motion')
 toggle.onclick=()=>{
  quality.hidden=!quality.hidden
  toggle.setAttribute('aria-expanded',String(!quality.hidden))
  if(!quality.hidden)quality.focus()
 }
 function sync(){
  const low=document.documentElement.classList.contains('guild-low')
  quality.setAttribute('aria-pressed',String(low))
  quality.textContent='Low 2D · '+(low?'On':'Off')
 }
 quality.onclick=()=>{
  setQuality(!document.documentElement.classList.contains('guild-low'))
  sync()
  // A still portrait has no pending frame to resume when motion is enabled.
  perform(find('.guild-portrait'),'Gart','')
 }
 sync()
 menu.oncancel=e=>{e.preventDefault();close()}
 document.body.append(menu)
 menu.showModal()
 perform(find('.guild-portrait'),'Gart','')
}
