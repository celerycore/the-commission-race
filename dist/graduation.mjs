import {confirmSkip} from "./skip.mjs?v=day1"
import {progress,remember,complete} from "./story-progress.mjs"
import {card,presets} from "./cards.mjs?v=wind3a";
import {FACILITIES,configCost,normalizeConfig,validDeck,newGame,passEmptyInterrupts} from "./game.mjs?v=wind3a";

import {pairs} from "./starter.mjs"
const dialogue=[["Gart","Wait. I lost? But I was actually trying!"],["Miko","We noticed, Master Gart."],["Gart","Halfway through, I nearly told you which card to play. I had my finger right over it."],["Shiori","I saw. You pretended to pick a crumb off it."],["Gart","There was a crumb."],["Narrator","Gart gathers her cards. She leaves one face down and pulls her chair around to your side of the table."],["Gart","This morning I was worried I’d have to lean over your shoulder for the whole Race."],["Gart","Then you played something I wouldn’t have picked. I spent the rest of the duel trying to work out how to stop you."],["Miko","How did that go?"],["Gart","I’m sitting over here now, aren’t I?"],["Gart","Kōbōchō, I meant what I said this morning. When the Commissioner’s Race starts, you run the Workshop. I trust you."],["Narrator","She turns over the last card. It’s Gart Bernstein, Master Alchemist."],["Gart","There’s just one thing. I’d quite like to be on your side next time."],["Gart","So… are you hiring?"]];
const lessonWins=["","See? I knew you were a good hire. Miko, what are we paying them?","Paid in full. Now, where’s the off switch? …Gart? Why are there two of them?","Two Raiders stopped. Not a scratch on the Workshop. Gart, you can put the glasses down now.","Three damage, right on target. If Gart asks, that scorch mark was here when we arrived.","You caught my first step. Good. Gart, you can stop watching my foot now. It’s frozen to the floor.","See that little circle in the ink? Gart put the soup down before it dried. I think I’ll leave it. It looks like a signature."]
const lessonRetries=["","Let’s give the Guard another go. Deploy him, skip the first attack, then send him in next turn.","Let’s work it out again. Start with Mana Boost. Then you’ll have exactly 2 Mana for the Raider.","Back behind me. This time, select the attacking Raider first, then assign your Practice Shield.","One more spark. Attune to Fire first, then aim Fireball at the rival Workshop.","Watch my heel this time. Queue Frostbound Stasis on me before blocking begins.","Fresh sheet. Fit Emergency Barrier, reinforce twice, then leave the Raider unblocked."]

import {practice,lessons,questions,catches} from "./lessons.mjs?v=lesson4c";
import {perform} from "./stage.mjs";
export function graduation(launch,chapter=0,{unlock,edit,home,main,resume}={}){
  let n=chapter;
  const dialog=document.createElement("dialog");
  dialog.className="guild-scene"
  dialog.setAttribute("aria-label","Your first day at the Capital Adventurers’ Guild");
  dialog.style.cssText="padding:0;border:1px solid #cba576;border-radius:16px;width:min(94vw,760px);max-height:94dvh;background:#191a2b;color:#fff2d6;overflow:auto";
  document.body.append(dialog);
  const host=document.createElement("div");
  host.classList.toggle("still",document.documentElement.classList.contains("guild-low"))
  dialog.append(host);
  const root=host.attachShadow({mode:"open"});
  root.innerHTML=`<style>
    *,*::before,*::after,::placeholder,::file-selector-button{font-family:"Guild Ledger",system-ui,sans-serif!important;font-synthesis:none!important}
    *{box-sizing:border-box}section{padding:20px;display:grid;gap:10px;font:16px/1.4 Georgia,serif}
    header{display:flex;align-items:center;justify-content:space-between;color:#f4d49f;font:12px system-ui;letter-spacing:0}
    h1,h2,p{margin:0}h1{font:34px Georgia;color:#ffe5b6}
    .portrait{width:100%;height:clamp(120px,26dvh,260px);object-fit:cover;object-position:50% 30%;border-radius:9px}
    button,input{padding:11px;background:#303247;border:1px solid #ac926d80;border-radius:8px;color:inherit;font:15px system-ui;cursor:pointer}
    button:disabled{opacity:.48;cursor:default}button:hover:not(:disabled){border-color:#ffd28c}
    .primary{background:#f5ce8e;color:#261d21;font-weight:bold}
    article{background:#25273b;border-radius:8px;padding:12px}b{color:#f1ce98}
    small{font:13px/1.4 system-ui;color:#ddd2bd}article img{width:64px;height:80px;object-fit:cover;float:left;margin-right:12px;border-radius:4px}
    article:has(img){min-height:104px}em{display:block;font-size:14px;color:#eddbbf}
  section{background:linear-gradient(#13182399,#121425fa),url(atelier.webp) center/cover;isolation:isolate;position:relative}
section.vn{height:min(90dvh,720px);grid-template-rows:auto minmax(100px,1fr) auto;gap:0;padding:12px;background:linear-gradient(0deg,#081822 0%,transparent 60%),url(atelier.webp) center/cover}
header button{flex-shrink:0}header{background:#10232bef;padding:5px 36px 5px 9px;border-bottom:1px solid #e1b66a;gap:6px}header button{min-width:44px;padding:8px}
.stage{position:relative;min-height:0;overflow:hidden;mask-image:linear-gradient(black 87%,transparent)}
.stage img,.stage canvas{width:100%;height:100%;object-fit:contain;display:block}
.stage img[src="gart.png"]{object-position:75% center}.stage img{animation:arrive .45s ease-out;object-fit:cover;object-position:50% 24%}
.stage canvas{object-position:center bottom}
.speech{background:linear-gradient(116deg,#163e40fa,#111427fa);border:1px solid #d8b475;border-radius:4px 20px 4px 20px;padding:14px;position:relative}
.speech b{display:inline-block;margin-top:-32px;padding:5px 25px;background:#ffedc8;color:#413119;border:2px solid #bd8c48;border-radius:24px;font-size:18px}
.speech p{margin:7px 0 12px;line-height:1.45}
footer{display:flex;gap:7px;justify-content:flex-end;flex-wrap:wrap}footer button{padding:9px 13px}button{min-height:44px}.speech small{display:block;margin:4px 0 10px;color:#ffe3a3}
@keyframes arrive{from{opacity:.4;transform:translateX(12px)}}
@media(prefers-reduced-motion:reduce){.stage img[src="gart.png"]{object-position:75% center}.stage img{animation:none}}
@media(max-height:500px){section.vn{grid-template-columns:40% 60%;grid-template-rows:auto 1fr;height:auto;min-height:89dvh}header{grid-column:1/-1}.speech{align-self:center;margin-top:15px}.stage{height:65dvh}}
/* Keep the desk, the choices and the crystal clear of each other on phones. */
footer.catches{display:grid;grid-template-columns:1.15fr 1fr}
@media(max-width:460px){
 section.vn{padding:7px;height:92dvh}
 header{font-size:11px;padding-left:4px}
 header button{padding:5px;font-size:13px}
 .speech{padding:10px}
 .speech p{font-size:clamp(14px,2.35dvh,16px);line-height:1.28}
 .speech b{font-size:15px;padding:3px 15px;margin:0}
 footer button{font-size:13px;padding:6px}
}

.actor{height:100%}
.stage:has(.register){mask-image:none}
.register{
 position:absolute;bottom:0;left:50%;width:min(74%,240px);height:16%;translate:-50% 0;
 border:3px solid #754323;border-radius:12% 12% 2px 2px;box-shadow:0 2px 0 #3e251e;
 background:linear-gradient(90deg,transparent 47%,#83543388 50%,transparent 53%),
 repeating-linear-gradient(#ffedbe 0 5px,#dcbb82 5px 6px);
}
.register i{position:absolute;bottom:68%;filter:drop-shadow(0 2px 2px #29213477)}
.flask{left:21%;width:31px;height:31px;background:radial-gradient(circle at 25% 38%,white 1px,transparent 4px),
 linear-gradient(#dcfcffcc 36%,#63e9ff 38%,#226ecb 75%,#1b407e);
 border:2px solid #e0ffff;border-radius:50%;rotate:-28deg}
.flask:before{content:"";position:absolute;left:7px;top:-13px;width:9px;height:12px;border:2px solid #e0ffff;border-top:5px solid #b57639;background:#bbeeff;border-radius:2px}
.tea{right:16%;width:32px;height:23px;border-radius:3px 3px 14px 14px;border-top:4px solid #e6ae57;background:linear-gradient(90deg,#fff6d0,#fbfcff,#d1ac7f)}
.tea:after{content:"";position:absolute;right:-8px;top:1px;width:8px;height:9px;border:3px solid #f5e8c7;border-radius:50%}
@media(prefers-reduced-motion:no-preference){
 :host(:not(.still)) .register:not(.caught-both,.caught-flask) .flask{animation:roll 1.2s ease-out}
 :host(:not(.still)) .register:is(.caught-both,.caught-flask) .flask,:host(:not(.still)) .register.caught-both .tea{animation:catch .4s ease-out}
}
@keyframes roll{from{translate:180% 0;rotate:100deg}70%{rotate:-42deg}}
@keyframes catch{50%{translate:0 -16px;rotate:0deg}}
</style><section></section>`;
  const panel=root.querySelector("section");
  let conf=normalizeConfig(),count=18,name="Workshop Fundamentals",current=null;
  function node(tag,text,cls=""){
    const el=document.createElement(tag);el.textContent=text;el.className=cls;panel.append(el);return el;
  }
  function action(label,fn,primary=false,disabled=false){
    const el=node("button",label,primary?"primary":"");el.disabled=disabled;el.onclick=fn;return el;
  }
  function close(){dialog.close();dialog.remove()}
  function lobby(){close();home?.()}
  function leave(){if(n)confirmSkip(lobby);else lobby()}
  function teach(){close();edit(name)}
  dialog.oncancel=event=>{event.preventDefault();leave()};
  function page(label,portrait=false){
    panel.className="";panel.replaceChildren();
    const header=node("header",(n?"Chapter "+n+"  /  ":"")+label);
    header.prepend(action(n?"Skip":"Lobby",leave));
    if(portrait)perform(node("div","","stage portrait"),"Gart",label);
    dialog.scrollTop=0;
    if(!dialog.open)dialog.showModal();
  }
  function display(id,n=1){
    const c=card(id),row=node("article","");
    const art=document.createElement("img");art.src=c.art;art.alt="";row.append(art);
    const title=document.createElement("b");title.textContent=(n>1?n+" × ":"")+c.name;row.append(title,document.createElement("br"));
    row.append([c.cost+" Mana",c.element,c.interrupt?"Interrupt":"",c.type,c.subtype,c.hp?c.attack+"/"+c.hp:""].filter(Boolean).join(" · "));
    if(c.rule)row.append(document.createElement("br"),c.rule);
    if(c.flavor){const em=document.createElement("em");em.textContent="“"+c.flavor+"”";row.append(em)}
  }
  function menu(){
    if(n===6)conf=normalizeConfig();n=0;page("CAPITAL ADVENTURERS’ GUILD");node("h1","Your first day");node("small","A couple of months after Tales from the Atelier · Falkirk Ruins Workshop")
    const {done,chapter,line,aside,practice:inPractice}=progress()
    if(main)action("Main menu",()=>{close();main()})
    if(done.includes(7))action("Deck Lab · Add Gart to a copy",teach)
    if(done.length<7||inPractice||line>2||aside)action((inPractice?"Restart practice":line>2||aside?"Resume scene":"Continue")+" · Chapter "+chapter+" · "+lessons[chapter-1][0],()=>{n=chapter;resumeStory()},true)
    node("small",done.length+" / 7 complete · Replay any chapter")
    lessons.forEach(([title,mentor],i)=>action((done.includes(i+1)?"✓ ":"")+String(i+1).padStart(2,"0")+"   "+title+"  ·  "+mentor,()=>{if(n===6)conf=normalizeConfig();n=i+1;opening()},false))
  }
  function speak(who,line,label){
    page(label);panel.className="vn"
    panel.querySelector("header").append(action("Chapters",menu))
    const stage=node("div","","stage")
    if(who!=="Narrator"){
      const actor=node("div","","actor")
      stage.append(actor)
      perform(actor,who,line)
    }
    const box=node("div","","speech");box.append(node("b",who),node("p",line))
    const foot=node("footer","");box.append(foot);return foot
  }
  function resumeStory(){
    const saved=progress()
    if(saved.practice && n<7){
      if(n===6){conf=normalizeConfig();config()}else train()
    } else if(saved.aside==='question')answerQuestion(saved.line)
    else if(saved.aside)catchReply(saved.aside)
    else opening(saved.line)
  }
  function answerQuestion(i){
    remember(n,i,false,'question')
    const buttons=speak(lessons[n-1][1],questions[n][1],lessons[n-1][0])
    buttons.append(action('Got it',()=>opening(i),true))
  }
  function registerDesk(caught=''){
    const desk=node("div","","register "+(caught?"caught-"+caught:""))
    desk.setAttribute("aria-hidden","true")
    desk.innerHTML='<i class="flask"></i><i class="tea"></i>'
    panel.querySelector('.stage').append(desk)
  }
  function catchReply(choice){
    remember(1,2,false,choice)
    const buttons=speak('Gart',catches[choice==='both'?1:0][1],lessons[0][0])
    registerDesk(choice)
    buttons.append(action('Next ▸',()=>opening(4),true))
  }
  function opening(i=2){
    if(n===6&&i===2)conf=normalizeConfig()
    remember(n,i)
    const lines=lessons[n-1]
    if(n===1&&i===2){
      const foot=speak('Mizuki','Name here, please. And if you could keep the ink off the— Gart, that’s the practice table.',lines[0])
      registerDesk()
      foot.before(node('small','A blue flask rolls across the Guild register.'),node('p','Gart  ·  '+lines[i+1]))
      foot.className='catches'
      catches.forEach(([label],index)=>foot.append(action(label,()=>catchReply(index?'both':'flask'),!index)))
      return
    }
    const foot=speak(lines[i],lines[i+1],lines[0])
    if(i>2)foot.append(action("Back",()=>opening(i-2)))
    if(i+2<lines.length)foot.append(action("Next ▸",()=>opening(i+2),true))
    else if(n===7)foot.append(action("Register my deck",register,true),action("Duel Gart now",()=>start(false)))
    else foot.append(action(["","Take Gart’s chair","Check the ledger","Save the glassware","Open the window","Face Edelweiss","Configure Workshop"][n],n===6?config:train,true))
    if(i===lines.length-2){
      foot.append(action(questions[n][0],()=>answerQuestion(i)))
    }
  }
  function train(){
    remember(n,6,true)
    current=practice(n,pairs,conf)
    passEmptyInterrupts(current)
    dialog.close()
    launch(current,false,n)
  }
  function register(){
    page("DECK REGISTRATION");
    node("h1",count+" / 21");
    const input=node("input","");input.value=name;input.maxLength=34;input.setAttribute("aria-label","Deck name");input.oninput=()=>name=input.value;
    node("p","Gart　“We need 21 cards. Add both Defense Potions. Each gives Ward 3. See? I drew a shield on the bottle.”");
    display("defense-potion");
    node("p","Shiori　“Oh, shields! I thought those were tulips. Borrow my Lantern Acolyte for the last slot. Attune to Light to play her. She’ll heal your Workshop by 3.”");
    action("Defense Potion · "+Math.min(2,count-18)+" / 2",()=>{count++;register()},count<20,count>=20);
    action(count===21?"Lantern Acolyte borrowed":"Borrow Lantern Acolyte",()=>{count++;register()},count===20,count!==20);
    action("Review deck",()=>review(false,register));
    action("Configure Workshop",config,true,count!==21);
  }
  function review(final,back){
    page("DECK REVIEW");node("h2",name);
    action("Back",back);
    const ids=pairs.slice(0,final?20:count);
    if(final||count===21)ids.push(final?"gart":"acolyte");
    for(const id of new Set(ids))display(id,ids.filter(x=>x===id).length);
    action("Back",back);
  }
  function config(){
    if(n===6){
      page("WORKSHOP CONFIGURATION")
      const barrier=conf.modules.includes("barrier")
      const finish=barrier&&conf.reinforce===2
      node("h2",(20+conf.reinforce)+" HP · "+(4-configCost(conf))+" CP left")
      perform(node("div","","stage portrait"),"Shiori","Emergency Barrier and two reinforcements")
      node("article",!barrier?"Shiori  ·  First, fit Emergency Barrier. That’s the outline. It prevents up to 2 damage from the first hit.":finish?"Shiori  ·  There. Four points, two coats. Leave my Raider unblocked so we can see the barrier work.":"Shiori  ·  Trace the outline again. Each tap of Reinforce adds 1 to your starting and maximum HP.")
      const fit=action((barrier?"✓ ":"")+"Emergency Barrier · 2 CP",()=>{conf.modules=["barrier"];config()},!barrier,barrier)
      const plus=action("Reinforce +1 HP · "+conf.reinforce+" / 2",()=>{conf.reinforce++;config()},barrier&&!finish,!barrier||finish)
      const fight=action("Duel Shiori",train,finish,!finish)
      const next=!barrier?fit:finish?fight:plus
      next.style.boxShadow="0 0 0 3px #fff5aa,0 0 15px #f4b744"
      next.focus()
      return
    }
    page("WORKSHOP CONFIGURATION");
    const left=4-configCost(conf);
    node("h2",(20+conf.reinforce)+" HP · "+left+" CP left");
    action(n===6?"Duel Shiori":"Duel Gart",n===6?train:()=>start(false),true);
    action("Reinforce +1",()=>{conf.reinforce++;config()},false,!left);
    for(const [id,f] of Object.entries(FACILITIES)){
      const on=conf.modules.includes(id);
      action((on?"✓ ":"")+f.name+" · "+f.cp+" CP",()=>{
        conf.modules=on?conf.modules.filter(x=>x!==id):[...conf.modules,id];config();
      },on,!on&&(f.cp>left||conf.modules.length>=2));
      node("small",f.text);
    }
    action("Reset",()=>{conf=normalizeConfig();config()});
    action("Back",n===6?()=>opening(6):register);
  }
  function start(final){
    const decks=[pairs.concat(final?"gart":"acolyte"),presets.find(p=>p.id==="gart")?.cards];
    if(!decks.every(validDeck)){node("p","Deck validation failed. Please return to the lobby.");return}
    const duel=newGame(decks,{first:0,names:["Your Workshop","Gart"],configurations:[normalizeConfig(conf),normalizeConfig({reinforce:0,modules:["barrier","repair"]})]});
    dialog.close();current=duel;launch(duel,final);
  }
  function finish(duel,final){
    if(duel!==current||duel.phase!=="over")return;
    current=null;
    if(n<7){
      const win=duel.winner===0
      if(win)complete(n)
      const foot=speak(lessons[n-1][1],win?lessonWins[n]:lessonRetries[n],win?(n===1?"Guild practice complete":"Back at the Workshop"):"Another chance")
      if(win&&n===1)foot.before(node("small","Miko opens the ledger."))
      foot.append(action(win?"Play again":"Try again",n===6?config:train))
      if(win)foot.append(action("Back to Story",menu))
      if(win)foot.append(action(lessons[n][0]+" ▸",()=>{if(n===6)conf=normalizeConfig();n++;opening()},true))
      return
    }
    if(final)return epilogue();
    if(duel.winner===0){if(complete(n))unlock();return scene(0)}
    page(duel.winner===null?"DRAW":"GART WINS",true);
    node("h1","Another round?");
    node("p",duel.winner===null?"Gart　“A draw! Miko, leave the table out. I’ve just had an idea.”":"Gart　“Ha! I won! …Oh, that was close. Stay a minute, Kōbōchō. I want to see if I can get away with that twice.”");
    action("Rematch",()=>start(false),true);action("Change Workshop",config);
  }
  function scene(i){
    const [who,line]=dialogue[i];
    const foot=speak(who,line,"After the duel");
    if(i+1<dialogue.length)foot.append(action("Continue ▸",()=>scene(i+1),true));
    else foot.append(action("Welcome aboard, Gart.",()=>award(false),true),action("Only if you label your bottles.",()=>award(true)))
  }
  function award(joke){
    page("FIRST NAMED CARD",true);
    display("gart");
    node("p",joke?"Gart　“I do label them! …Fine. I’ll use words this time.”":"Gart　“Gart Bernstein, reporting for duty! May I make a suggestion? …Oh. You’re already doing it.”");
    node("p","Your Workshop Fundamentals starter is ready. Lantern Acolyte stays in the deck until you choose to swap her for Gart in Deck Lab.")
    action("Epilogue",epilogue,true)
  }
  function epilogue(i=0){
    const closing=[["Shiori","Now that Kōbōchō’s running the Workshop, what will you do with all that free time?"],["Gart","Alchemy!"],["Miko","You were already doing that."],["Gart","MORE ALCHEMY!"],["Narrator","Pop! The flask from this morning sails off the shelf."],["Gart","Kōbōchō! Catch the—"],["Miko","They caught it, Master Gart. That’s twice. I’m putting them down for a raise."]]
    if(typeof i!=="number")i=0
    if(i<closing.length){const foot=speak(...closing[i],"Welcome to the Workshop");foot.append(action(i===5?"Catch it!":"Next ▸",()=>epilogue(i+1),true));return}

    page("THE END OF YOUR FIRST DAY",true);
    node("h1","Welcome to the Workshop");node("p","Miko  ·  First, let’s make a copy of your 21-card starter. Swap Lantern Acolyte for Gart in the copy. I’ll keep the original safe in the lobby.")
    action("Put Gart in my deck",teach,true)
    if(main)action("Main menu",()=>{close();main()})
    action("Go to lobby",lobby)
    action("Face Gart again",()=>{count=18;opening()});
  }
  // A practice restart launches the duel immediately. Let the caller store
  // this story's finish/close callbacks before it can receive the duel.
  if(n && resume)queueMicrotask(()=>{if(dialog.isConnected)resumeStory()})
  else if(n)opening()
  else menu()
  return {finish,close};
}
