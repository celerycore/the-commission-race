import test from "node:test";
import assert from "node:assert/strict";
import {rewards} from "../dist/guild-rewards.mjs";
import {card,copyLimit,presets,ELEMENTS} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {beginRun,faceOpponent,finishDuel,guildOffers,editReward,serializeRun,restoreRun,commitReward,routes} from "../dist/commission.mjs";
import {pool} from "../dist/builder.mjs";
import {newGame,unitKey,passEmptyInterrupts,play,decide,power,lockDeployment,lockAttacks,lockBlocks,actor,statusCanAffect,validDeck} from "../dist/game.mjs";
const list=presets.find(p=>p.id==="unbound-tempest").cards;
function setup(){
 const g=newGame([list,list],{commission:true,first:0,random:()=>.5});
 g.phase="deploy";g.turn=5;
 for(const p of g.players){p.hand=[];p.affinities=[...ELEMENTS];p.mana=p.capacity=12}
 return g;
}
function put(g,s,id="wg",props={}){
 const u={id,uid:++g.seq,hp:card(id).hp,ward:0,items:[],boost:0,exhausted:false,fresh:false,...props};
 g.players[s].board.push(u);return u;
}
function give(g,s,id){const e={id,uid:++g.seq};g.players[s].hand.push(e);return e.uid}
function cast(g,id,key="",mode){
 assert.ok(play(g,give(g,actor(g),id),key,[],[],[],mode),id);
 passEmptyInterrupts(g);
}
function choose(g,id){assert.ok(decide(g,id??g.requests[0].choices[0].id));passEmptyInterrupts(g)}
test("25 singleton rewards, stable offers, Honor unlock and third victory",()=>{
 assert.equal(rewards.length,25);
 for(const c of rewards){
  assert.ok(c.commissionOnly && !pool.includes(c) && catalogEntry(c.id));
  assert.equal(copyLimit(c.id),1);
  assert.ok(!validDeck([c.id,...list.slice(1)]));
 }
 const run=beginRun("rush",()=>.99);
 for(let i=0;i<3;i++){
  assert.ok(faceOpponent(run,routes(run)[0],()=>.99));
  run.duel.phase="over";run.duel.winner=0;finishDuel(run);
  run.honor=false;
  const ids=guildOffers(run);
  assert.equal(ids.length,i<2?5:6);
  run.honor=true;assert.ok(card(guildOffers(run).at(-1)).unique);run.honor=false;
  assert.ok(editReward(run,"take",ids[0]));
  assert.ok(!editReward(run,"take",ids[0]));
  assert.deepEqual(guildOffers(restoreRun(serializeRun(run))),ids);
  assert.ok(commitReward(run));
 }
});
test("Authority cleanses, boosts and draws without opening Unit responses",()=>{
 const g=setup(),p=g.players[0];
 const id=give(g,0,"draw-bow");
 assert.ok(play(g,id,"p1"));assert.equal(g.phase,"deploy");assert.ok(!g.window);
 const u=p.board[0];Object.assign(u,{blinded:true,stunnedUntil:7,burnTurns:0,time:"Slow"});
 const hp=u.hp;
 cast(g,"commissioners-authority",unitKey(u.uid));
 assert.equal(u.hp,hp+1);assert.equal(u.boost,1);
 assert.ok(!u.blinded && !u.stunnedUntil && u.burnTurns==null && !u.time);
 assert.equal(p.hand.length,2);
 lockDeployment(g);passEmptyInterrupts(g);lockAttacks(g,[]);passEmptyInterrupts(g);
 assert.equal(u.hp,hp);assert.equal(u.boost,0);
});
test("Recruitment resolves targeted On Deploy directly and Manuscript searches twice",()=>{
 const g=setup(),[p,q]=g.players;
 p.deck.unshift({id:"draw-bow",uid:++g.seq});
 cast(g,"emergency-recruitment");
 const choice=g.requests[0].choices.find(c=>c.uid===p.deck[0].uid&&c.target==="p1");
 choose(g,choice.id);assert.equal(g.phase,"deploy");assert.ok(q.hp<20);
 cast(g,"forbidden-manuscript");choose(g);choose(g);
 assert.equal(p.hand.length,3);assert.ok(!p.discard.some(e=>e.id==="forbidden-manuscript"));
});
test("Equal Passage gives each Workshop its own choice",()=>{
 const g=setup();for(const s of [0,1]){put(g,s);put(g,s,"ps")}
 cast(g,"equal-passage");choose(g);assert.equal(actor(g),1);choose(g);
 assert.deepEqual(g.players.map(p=>p.board.length),[1,1]);assert.equal(g.phase,"deploy");
});
test("Chain Overload continues only on defeats",()=>{
 const g=setup(),a=put(g,1);put(g,1);
 cast(g,"chain-overload",unitKey(a.uid));choose(g);choose(g,"p1");
 assert.equal(g.players[1].hp,19);assert.equal(g.players[1].board.length,0);
});
test("Guardian can block twice only at critical HP",()=>{
 const g=setup(),[p,q]=g.players;
 cast(g,"guardian-of-the-last-gate");const u=p.board[0];
 assert.ok(u.mock);
 g.active=1;g.phase="block";g.attacks=[put(g,1).uid,put(g,1).uid];
 const pairs=g.attacks.map(attack=>({attack,block:u.uid}));
 assert.ok(!lockBlocks(g,pairs));p.hp=5;assert.ok(lockBlocks(g,pairs));passEmptyInterrupts(g);
 assert.equal(u.hp,5);assert.equal(p.hp,5);
});
test("Bargain bypasses Last Stand, Miracle heals, Seal gives deployment mana",()=>{
 const g=setup(),[p]=g.players;
 assert.ok(!play(g,give(g,0,"last-stand")));p.hand=[];p.hp=5;
 cast(g,"last-stand");cast(g,"desperate-bargain");assert.equal(p.hp,2);
 cast(g,"miracle-in-a-bottle");assert.equal(p.hp,10);
 const mana=p.mana;cast(g,"commissioners-seal");assert.equal(p.mana,mana+2);
 assert.deepEqual(p.discard.map(e=>e.id),["desperate-bargain"]);
});
test("Requisition modes and Foundation",()=>{
 for(const mode of ["heal","recover","draw"]){
  const g=setup(),p=g.players[0];p.loss=2;p.capacity=10;p.hp=9;
  cast(g,"requisition-order","",mode);
  assert.equal(p.hp,mode==="heal"?15:9);assert.equal(p.loss,mode==="recover"?0:2);
  assert.equal(p.hand.length,mode==="draw"?3:0);
  cast(g,"reinforced-foundation");assert.equal(p.loss,0);assert.ok(p.foundation);
  cast(g,"structural-weakness","p0");assert.equal(p.loss,0);
 }
});
test("Momentum, Favorable Winds and Final Commission",()=>{
 const g=setup(),u=put(g,0,"wg",{blinded:true,fleeting:true});
 cast(g,"unstoppable-momentum",unitKey(u.uid));assert.ok(!statusCanAffect("stun",u)&&!u.blinded);
 cast(g,"favorable-winds",unitKey(u.uid));assert.equal(u.time,"Haste");assert.equal(g.players[0].hand.length,1);
 cast(g,"the-final-commission");assert.equal(power(u,g),5);assert.ok(u.pierceThisTurn);
});
test("area effects, one-source prevention and restoration",()=>{
 const g=setup(),[p,q]=g.players;
 p.hp=10;put(g,1);put(g,0);
 cast(g,"divine-intervention","p0");cast(g,"scorched-battlefield");
 assert.equal(p.hp,12);assert.equal(q.hp,18);assert.equal(p.board.length,0);
 const u=put(g,0,"ps",{hp:1,blinded:true});cast(g,"radiant-restoration");
 assert.equal(u.hp,3);assert.ok(!u.blinded);assert.equal(p.hp,15);
});
test("Shattering Point, Decree and Reversal",()=>{
 const g=setup(),[p,q]=g.players;
 put(g,1,"ps",{frozenUntil:7,ward:5});put(g,1,"ps");
 cast(g,"shattering-point");assert.equal(q.board.length,1);
 for(let i=0;i<3;i++)put(g,1);
 cast(g,"guildmasters-decree");assert.equal(p.hand.length,3);assert.equal(q.board.length,0);
 p.mana=5;put(g,1);put(g,0);cast(g,"reversal-of-fortune");assert.equal(p.hand.length,5);assert.equal(q.hand.length,2);
});
for(const id of ["overwhelming-force","eye-of-the-tempest","whiteout","borrowed-tomorrow"]){
 test(id+" during Clash",()=>{
  const g=setup(),[p,q]=g.players,a=put(g,0,"riki"),b=put(g,1,"ps");
  g.phase="block";g.attacks=[a.uid];lockBlocks(g,[{attack:a.uid,block:b.uid}]);
  cast(g,id,card(id).effect.target==="attackingUnit"?unitKey(a.uid):"");
  if(id==="overwhelming-force")assert.equal(q.hp,15);
  if(id==="eye-of-the-tempest")assert.equal(q.hp,17);
  if(id==="whiteout")assert.ok(a.frozenUntil && p.boostBlocked);
  if(id==="borrowed-tomorrow")assert.ok(a.time==="Stasis" && p.hand.length===1);
 });
}
test("reward screen offers five Guild cards plus an Honor pick, separate from Randomizer",async()=>{
 const {commissionScreens}=await import("../dist/commission-ui.mjs");
 const run=beginRun("rush",()=>.99);
 faceOpponent(run,routes(run)[0]);
 run.duel.phase="over";run.duel.winner=0;finishDuel(run);run.honor=true;
 const screens=commissionScreens({button:(_id,text)=>text,mark:()=>"",cardArt:()=>""});
 const html=screens.view(run);
 for(const id of guildOffers(run))assert.ok(html.includes('data-value="'+id+'"'));
 assert.equal(guildOffers(run).length,6);
 assert.deepEqual(guildOffers({...run,randomizer:true}),[]);
});
test("Authority can cleanse Blind in Clash after the block resolves",()=>{
 const g=setup(),a=put(g,0,"wg"),b=put(g,1,"radiant-barrier-elf");
 g.phase="block";g.attacks=[a.uid];lockBlocks(g,[{attack:a.uid,block:b.uid}]);
 assert.ok(a.blinded);
 cast(g,"commissioners-authority",unitKey(a.uid));
 assert.ok(!a.blinded);assert.equal(g.players[1].board.length,0);assert.equal(g.players[0].hand.length,1);
});
test("Recruiting Cyclone Roc pays the return cost",()=>{
 const g=setup(),p=g.players[0],a=put(g,0);
 p.deck.unshift({id:"cyclone-roc",uid:++g.seq});
 cast(g,"emergency-recruitment");choose(g);
 assert.equal(p.hand[0].uid,a.uid);assert.equal(p.board[0].id,"cyclone-roc");
});
