import assert from "node:assert/strict";
import {play, passInterrupt, newGame,randomDuelDeck,manaActions,useManaAction} from "../dist/game.mjs";
import {cards,card} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
const id="mana-equalizer", c=card(id);
assert(cards.some(entry=>entry.id===id));
assert.equal(catalogEntry(id).number,195);
assert.deepEqual([c.element,c.type,c.cost,c.attack,c.hp],["Elementless","Unit",1,0,1]);
for(const phase of ["deploy","post-deploy","interrupt","block","attune"]){
  for(const capacity of [0,3,4]){
    const g=newGame([randomDuelDeck(),randomDuelDeck()],{first:0});
    g.active=0;
    g.phase=phase;
    const side=phase==="interrupt"?1:0;
    if(side)g.window={actor:1,used:[false,false],queue:[]};
    const p=g.players[side], q=g.players[1-side];
    const unit={uid:++g.seq,id,fresh:true,items:[],hp:1};
    Object.assign(p,{capacity,board:[unit],mana:0,hand:[]});
    Object.assign(q,{capacity:3,mana:0});
    assert(!useManaAction(g,unit.uid));
    unit.fresh=false;
    unit.time="Stasis";
    assert(!useManaAction(g,unit.uid));
    unit.time=null;
    if(["block","attune"].includes(phase)){assert(!useManaAction(g,unit.uid));continue}
    const amount=capacity<3?2:1;
    assert.equal(manaActions(g)[0].amount,amount);
    assert(useManaAction(g,unit.uid));
    assert.deepEqual([p.mana,p.usableMana,p.capacity,unit.exhausted],[amount,amount,capacity,true]);
    assert(!useManaAction(g,unit.uid));
  }
}

const duel=newGame([randomDuelDeck(),randomDuelDeck()],{first:0});
duel.phase="deploy";
duel.active=0;
const [owner,rival]=duel.players;
owner.capacity=owner.mana=1;
rival.capacity=2;
rival.hand=[];
const uid=++duel.seq;
owner.hand=[{id,uid}];
assert(play(duel,uid));
for(let i=0;i<4 && duel.phase==="interrupt";i++)passInterrupt(duel);
const deployed=owner.board.find(u=>u.uid===uid);
assert.equal(deployed.time,"Haste");
assert.equal(deployed.fresh,false);
assert(useManaAction(duel,uid));
assert.equal(owner.usableMana,2);
assert(!useManaAction(duel,uid));
