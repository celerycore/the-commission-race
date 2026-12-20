import {card,presets} from "./cards.mjs?v=light-alpha3a";
import {FACILITIES,configCost,normalizeConfig,validDeck,newGame} from "./game.mjs?v=light-alpha3a";

const pairs="wg pr ps capital-guild-firebrand fireball stasis snap white-slime luminous defense-potion".split(" ").flatMap(id=>[id,id]);
const dialogue=[['Gart','“Wait. I lost? But I was actually trying!”'],['Miko','“We noticed, Master Gart.”'],['Gart','“This morning I had to show you how to put a Guard on the field. Now I’m sitting here trying to work out where I lost you.”'],['Narrator','Gart gathers her cards, leaves one face down, and comes around to sit beside you.'],['Gart','“I hired you because I needed someone to keep track of my ingredients. And occasionally find my notes.”'],['Shiori','“Occasionally?”'],['Gart','“Fine. Daily. But you just ran a whole duel on your own. I kept wanting to lean over and help you, and then I remembered I was the one in trouble.”'],['Gart','“I trust you to run our Workshop for the Commissioner’s Race. I mean it. You make the calls.”'],['Narrator','She nudges the last card across the table. It’s her own.'],['Gart','“Which leaves me with a small problem. I’d quite like to be on your side next time.”'],['Gart','“So… are you hiring?”']];

export function graduation(launch){
  const dialog=document.createElement("dialog");
  dialog.setAttribute("aria-label","Chapter 7 · The Real Deal");
  dialog.style.cssText="padding:0;border:1px solid #cba576;border-radius:16px;width:min(94vw,510px);max-height:94dvh;background:#191a2b;color:#fff2d6;overflow:auto";
  document.body.append(dialog);
  const host=document.createElement("div");
  dialog.append(host);
  const root=host.attachShadow({mode:"open"});
  root.innerHTML=`<style>
    *,*::before,*::after,::placeholder,::file-selector-button{font-family:"Guild Ledger",system-ui,sans-serif!important;font-synthesis:none!important}
    *{box-sizing:border-box}section{padding:20px;display:grid;gap:10px;font:16px/1.4 Georgia,serif}
    header{display:flex;align-items:center;justify-content:space-between;color:#f4d49f;font:12px system-ui;letter-spacing:1px}
    h1,h2,p{margin:0}h1{font:34px Georgia;color:#ffe5b6}
    .portrait{width:100%;height:clamp(120px,26dvh,260px);object-fit:cover;object-position:50% 30%;border-radius:9px}
    button,input{padding:11px;background:#303247;border:1px solid #ac926d80;border-radius:8px;color:inherit;font:15px system-ui;cursor:pointer}
    button:disabled{opacity:.48;cursor:default}button:hover:not(:disabled){border-color:#ffd28c}
    .primary{background:#f5ce8e;color:#261d21;font-weight:bold}
    article{background:#25273b;border-radius:8px;padding:12px}b{color:#f1ce98}
    small{font:13px/1.4 system-ui;color:#ddd2bd}article img{width:64px;height:80px;object-fit:cover;float:left;margin-right:12px;border-radius:4px}
    article:has(img){min-height:104px}em{display:block;font-size:14px;color:#eddbbf}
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
  dialog.oncancel=close;
  function page(label,portrait=false){
    panel.replaceChildren();
    const header=node("header","VII  /  "+label);
    header.append(action("Lobby",close));
    if(portrait)node("img","","portrait").src=card("gart").art;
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
  function opening(){
    page("FALKIRK RUINS WORKSHOP",true);
    node("h1","The Real Deal");
    node("article","Gart　“Miko, get the twenty-heart Workshops! And my good deck. The one I hid so I wouldn’t lose it.”");
    node("p","Miko　“You mean the one I found in the bread bin?”");
    node("p","Gart　“…Yes. That one.”");
    action("Register my deck",register,true);
    action("Duel Gart now",()=>start(false));
    node("small","Chapter rewards last for this session. Your saved decks stay unchanged.");
  }
  function register(){
    page("DECK REGISTRATION");
    node("h1",count+" / 21");
    const input=node("input","");input.value=name;input.maxLength=34;input.setAttribute("aria-label","Deck name");input.oninput=()=>name=input.value;
    node("p","Gart　“Two Defense Potions. I made a stronger batch!”");
    display("defense-potion");
    node("p","Shiori　“You’re still one short. Borrow my Lantern Acolyte.”");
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
    page("WORKSHOP CONFIGURATION");
    const left=4-configCost(conf);
    node("h2",(20+conf.reinforce)+" HP · "+left+" CP left");
    action("Duel Gart",()=>start(false),true);
    action("Reinforce +1",()=>{conf.reinforce++;config()},false,!left);
    for(const [id,f] of Object.entries(FACILITIES)){
      const on=conf.modules.includes(id);
      action((on?"✓ ":"")+f.name+" · "+f.cp+" CP",()=>{
        conf.modules=on?conf.modules.filter(x=>x!==id):[...conf.modules,id];config();
      },on,!on&&(f.cp>left||conf.modules.length>=2));
      node("small",f.text);
    }
    action("Reset",()=>{conf=normalizeConfig();config()});
    action("Back",register);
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
    if(final)return epilogue();
    if(duel.winner===0)return scene(0);
    page(duel.winner===null?"DRAW":"GART WINS",true);
    node("h1","Another round?");
    node("p",duel.winner===null?"Gart　“A draw? Miko, leave the table out!”":"Gart　“YES! I WON! …Oh. Miko’s giving me that look. Come on, sit back down. I want to see what you do next.”");
    action("Rematch",()=>start(false),true);action("Change Workshop",config);
  }
  function scene(i){
    page("AFTER THE DUEL",true);const [who,line]=dialogue[i];
    node("h2",who);node("article",line);
    if(i+1<dialogue.length)action("Continue ▸",()=>scene(i+1),true);
    else {action("Welcome aboard, Gart.",()=>award(false),true);action("Only if you label your bottles.",()=>award(true))}
  }
  function award(joke){
    page("FIRST NAMED CARD",true);
    display("gart");
    node("p",joke?"Gart　“I do label them! …All right, I’ll use words this time.”":"Gart　“Gart Bernstein, reporting for duty! You kept those empty potion bottles, right?”");
    node("p","Shiori takes back her Lantern Acolyte. Gart joins "+name+".");
    action("View completed deck",()=>review(true,()=>award(joke)));action("Epilogue",epilogue,true);
  }
  function epilogue(){
    page("TRAINING COMPLETE",true);
    node("h1","Welcome to the Workshop");
    node("article","Shiori　“So what will you do with all that free time?”");
    node("p","Gart　“Alchemy!”");
    node("p","Miko　“You were already doing that.”");
    node("p","Gart　“MORE ALCHEMY!”");
    node("p","Something bubbles behind her.");
    node("p","Gart　“…Assistant? Where did I put the lid?”");
    action("Duel with Gart in my deck",()=>start(true),true);
    action("View completed deck",()=>review(true,epilogue));
    action("Replay graduation",()=>{count=18;opening()});
  }
  opening();
  return {finish,close};
}
