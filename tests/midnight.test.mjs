import test from "node:test";
import assert from "node:assert/strict";
import { card, presets } from "../dist/cards.mjs";
import { newGame, play, playable, unitKey, passInterrupt, lockBlocks, lockDeployment } from "../dist/game.mjs";

const id = "midnight-elixir";
function setup(unitId = "automaton") {
  const g = newGame(presets.slice(0,2).map(p => p.cards),{first:0});
  g.active=0; g.turn=6; g.phase="deploy";
  const [p,q]=g.players;
  const entry = id => ({id,uid:++g.seq});
  for (const player of g.players) Object.assign(player,{mana:6,affinities:["Dark"],hp:10,board:[],hand:[]});
  const u={...entry(unitId),hp:card(unitId).hp,items:[],ward:0,boost:0,exhausted:false};
  q.board.push(u);
  const potion=entry(id);
  p.hand.push(potion);
  const cast = mode => play(g,potion.uid,unitKey(u.uid),[],[],[],mode);
  return {g,p,q,u,cast,potion,entry};
}
test("every mode needs Dark attunement and a legal Unit at deployment",()=>{
  const {g,p,q,u,cast}=setup();
  p.affinities=[];
  assert.equal(playable(g).length,0);
  p.affinities=["Dark"];
  assert.equal(playable(g)[0].modes.length,3);
  u.immuneElement="Dark";
  for (const mode of ["drain","quickstrike","exhaust"]) assert.equal(cast(mode),false);
  q.board=[];
  assert.equal(playable(g).length,0);
  assert.equal(p.mana,6);
});
for (const change of ["none","ward","leaves","immune","cancel"]) test("drain resolution: "+change,()=>{
  const {g,p,q,u,cast,potion,entry}=setup();
  const hp=u.hp;
  assert.ok(cast("drain"));
  if (change==="ward") u.ward=1;
  if (change==="leaves") q.board=[];
  if (change==="immune") u.immuneElement="Dark";
  if (change==="cancel") {
    const counter=entry("void");
    q.hand.push(counter);
    assert.ok(play(g,counter.uid,"i"+potion.uid));
  }
  assert.ok(passInterrupt(g));
  assert.equal(p.hp,change==="cancel"?10:11);
  assert.equal(u.hp,change==="none"?hp-1:hp);
  assert.equal(p.mana,5);
  assert.equal(p.discard.filter(e=>e.id===id).length,1);
});
test("Quickstrike in Clash prevents a defeated attacker from striking and expires",()=>{
  const {g,p,q,u,cast,entry}=setup("duelist");
  const a={...u,...entry("duelist")};
  p.board.push(a);
  g.phase="block"; g.attacks=[a.uid];
  assert.ok(lockBlocks(g,[{attack:a.uid,block:u.uid}]));
  assert.ok(cast("quickstrike"));
  passInterrupt(g);
  assert.equal(p.board.length,0);
  assert.equal(q.board[0].hp,1);
  assert.equal(u.quickstrikeThisTurn,true);
  lockDeployment(g); passInterrupt(g);
  assert.equal(u.quickstrikeThisTurn,undefined);
});
for(const name of ["automaton","revenant"]) test("Exhaust respects Restless and never applies Sleep: "+name,()=>{
  const {g,u,cast}=setup(name);
  assert.ok(cast("exhaust")); passInterrupt(g);
  assert.equal(u.exhausted,name==="automaton");
  assert.equal(u.sleepTurns,undefined);
});
