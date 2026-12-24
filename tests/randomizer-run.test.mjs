import assert from "node:assert/strict";
import * as gc from "../dist/commission.mjs";
import {commissionScreens} from "../dist/commission-ui.mjs";
const {view}=commissionScreens({button:(name,text)=>name+" "+text,mark:()=>"",cardArt:()=>""});
let seed=325;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
function resume(run) {
  const copy=gc.restoreRun(gc.serializeRun(run));
  assert(copy);
  assert.deepEqual(copy.decks,run.decks);
  assert(!view(copy,[]).includes("undefined"));
  return copy;
}
for(let trial=0;trial<100;trial++){
  const run=gc.randomRun(random);
  let high=-Infinity;
  for(let stage=0;stage<10;stage++){
    const options=run.route.slice(stage*3,stage*3+3).map(id=>run.decks[id]);
    assert.equal(new Set(options.flat()).size,3*(21+stage));
    for(const deck of options){
      assert.equal(deck.length,21+stage);
      assert.equal(new Set(deck).size,deck.length);
      assert(gc.deckPower(deck)>high);
    }
    high=Math.max(...options.map(gc.deckPower));
  }
}
let run=resume(gc.randomRun(random));
assert.equal(run.deck.length,21);
assert(!gc.restoreRun(gc.serializeRun({...run,deck:run.deck.map((id,i)=>i?id:run.deck[1])})));
for(let stage=1;stage<=10;stage++){
  assert.equal(gc.routes(run).length,3);
  assert.equal(gc.capacity(run),20+stage);
  assert(gc.faceOpponent(run,gc.routes(run)[stage%3],random));
  run=resume(run);
  run.duel.phase="over";run.duel.winner=0;
  assert(gc.finishDuel(run));
  run=resume(run);
  const picks=run.encounter.filter(id=>!run.deck.includes(id));
  const duplicate=run.deck.find(id=>run.encounter.includes(id));
  if(duplicate)assert(!gc.editReward(run,"take",duplicate));
  if(stage===1)assert(!gc.editReward(run,"cut",run.deck[0]));
  for(let i=0;i<5;i++){
    if(i)assert(gc.editReward(run,"cut",run.deck[i-1]));
    assert(gc.editReward(run,"take",picks[i]));
  }
  assert(!gc.editReward(run,"take",picks[5]));
  run=resume(run);
  assert(gc.commitReward(run));
  assert.equal(run.deck.length,21+stage);
  run=resume(run);
}
assert.equal(run.phase,"won");
const lost=gc.randomRun(random);
gc.faceOpponent(lost,gc.routes(lost)[0],random);
lost.duel.phase="over";lost.duel.winner=1;
gc.finishDuel(lost);
assert.equal(resume(lost).phase,"lost");
assert.equal(gc.stages(gc.beginRun(gc.starterIds[0])),5);

// Older runs could share any number of cards between rival decks.
const old=gc.randomRun(random);
for(let i=0;i<30;i+=3) old.decks[old.route[i+1]]=[...old.decks[old.route[i]]];
const upgrade=()=>gc.restoreRun(gc.serializeRun(old));
const migrated=upgrade();
assert.deepEqual(migrated.decks,upgrade().decks);
assert.deepEqual(migrated.deck,old.deck);
for(let i=0;i<10;i++){
  const ids=migrated.route.slice(i*3,i*3+3).flatMap(id=>migrated.decks[id]);
  assert.equal(new Set(ids).size,3*(21+i));
}
assert(gc.faceOpponent(old,old.route[1],random));
for(const phase of ["duel","reward"]){
  if(phase==="reward"){
    old.duel.phase="over";old.duel.winner=0;assert(gc.finishDuel(old));
    assert(gc.editReward(old,"take",old.encounter.find(id=>!old.deck.includes(id))));
  }
  const restored=upgrade();
  assert.equal(restored.phase,phase);
  assert.deepEqual(restored.encounter,old.encounter);
  assert.deepEqual(restored.edits,old.edits);
  for(const id of old.route.slice(3)) assert.deepEqual(restored.decks[id],migrated.decks[id]);
}
