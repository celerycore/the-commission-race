import test from "node:test";
import assert from "node:assert/strict";
import {card,copyLimit,presets,MAX_COPIES,ELEMENTLESS} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {newGame,play,playable,passInterrupt,rollArtwork,unitKey,workshopKey} from "../dist/game.mjs";
const specs=[["golden",3,3,2,0,0],["verdant",3,2,0,1,0],["crimson",2,2,0,0,1]];
for(const [name,cost,heal,ward,draw,boost] of specs){
  const id=name+"-recovery-potion";
  test(id+" is a collectible colorless consumable with a one-percent art roll",()=>{
    const c=card(id);
    assert.deepEqual([c.type,c.subtype,c.element,c.cost,copyLimit(id)],["Item","Potion",ELEMENTLESS,cost,MAX_COPIES]);
    assert.ok(!c.interrupt);
    assert.ok(!c.commissionOnly);
    assert.equal(catalogEntry(id).number,135+specs.findIndex(s=>s[0]===name));
    assert.equal(rollArtwork(c,()=>.009),true);
    assert.equal(rollArtwork(c,()=>.01),false);
  });
  for(const startHp of [1,4])test(id+" heals and resolves its bonus independently at "+startHp+" HP",()=>{
    const g=newGame(presets.slice(0,2).map(p=>p.cards),{first:0,random:()=>.5});
    g.turn=5;g.phase="deploy";
    for(const p of g.players){p.hand=[];p.affinities=[];p.mana=p.capacity=6;}
    const p=g.players[0], enemy=g.players[1];
    const unit={id:"adept",uid:++g.seq,hp:startHp,items:[],ward:0,boost:0,exhausted:false,fresh:false};
    const foe={...unit,uid:++g.seq,items:[]};p.board=[unit];enemy.board=[foe];
    const e={id,uid:++g.seq};p.hand=[e];
    const top=p.deck[0];
    assert.deepEqual(playable(g).find(o=>o.entry.uid===e.uid).targets,[unitKey(unit.uid)]);
    assert.ok(!play(g,e.uid,workshopKey(0)));
    assert.ok(!play(g,e.uid,unitKey(foe.uid)));
    assert.ok(play(g,e.uid,unitKey(unit.uid)));
    while(g.phase==="interrupt")passInterrupt(g);
    assert.equal(unit.hp,Math.min(card("adept").hp,startHp+heal));
    assert.equal(unit.ward,ward);assert.equal(unit.boost,boost);
    assert.equal(p.mana,6-cost);assert.ok(p.discard.some(x=>x.uid===e.uid));
    assert.equal(p.hand.length,draw);if(draw)assert.equal(p.hand[0].uid,top.uid);
    assert.equal(foe.hp,startHp);
    assert.equal(unit.items.length,0);
  });
}
