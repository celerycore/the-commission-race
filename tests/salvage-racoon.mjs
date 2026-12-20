import assert from "node:assert/strict";
import {presets} from "../dist/cards.mjs";
import {newGame, play, decide} from "../dist/game.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
const id="salvage-racoon";
assert.equal(catalogEntry(id).number,216);
for (const choice of ["51","52","53","54","skip",null]) {
  const g=newGame(presets.slice(0,2).map(p=>p.cards));
  const p=g.players[0];
  g.phase="deploy"; g.turn=1;
  p.hand=[{uid:50,id}]; p.mana=3;
  const entries=["racoon","petrification","ribbon","racoon"].map((id,i)=>({uid:51+i,id}));
  p.discard=choice ? [...entries] : [];
  assert.equal(play(g,50),false);
  p.affinities=["Earth"];
  assert.ok(play(g,50));
  assert.equal(p.board[0].id,id);
  assert.equal(p.mana,0);
  if(choice){
    assert.equal(decide(g,"999"),false);
    assert.ok(decide(g,choice));
    assert.deepEqual(p.hand,entries.filter(e=>String(e.uid)===choice));
    assert.deepEqual(p.discard,entries.filter(e=>String(e.uid)!==choice));
  }
  assert.ok(!g.requests?.length);
}
