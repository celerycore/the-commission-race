import {test} from "node:test";
import assert from "node:assert/strict";
import {card,copyLimit,presets} from "../dist/cards.mjs";
import {catalogEntry} from "../dist/card-catalog.mjs";
import {validDeck,validCommissionDeck,newGame,play,playable,passInterrupt,lockDeployment} from "../dist/game.mjs";
import {rivalStep} from "../dist/rival.mjs";

const id = "tidal-insight";
const deck = [id, ...presets[0].cards.slice(1)];
function setup() {
  const g = newGame([deck,deck],{commission:true,random:()=>.9999});
  g.phase="deploy";
  g.turn=5;
  for (const p of g.players) {
    p.hand=p.hand.filter(c=>c.id===id);
    p.affinities=["Water"];
    p.mana=1;
  }
  return g;
}

test("Tidal Insight is a Unique GC Water Interrupt gated by attunement even when free",()=>{
  const c=card(id);
  assert.equal(catalogEntry(id).number,132);
  assert.ok(c.commissionOnly && c.interrupt && c.unique);
  assert.equal(c.type,"Tactic");
  assert.equal(c.element,"Water");
  assert.equal(copyLimit(id),1);
  assert.ok(!validDeck(deck) && validCommissionDeck(deck));
  const g=setup(), p=g.players[0];
  p.affinities=[];
  p.mana=10;
  assert.equal(playable(g).length,0);
  p.faceDown=p.hand.splice(0);
  assert.equal(playable(g).length,0);
  p.affinities=["Water"];
  assert.equal(playable(g)[0].cost,0);
});

test("either player draws three, only after the response window closes",()=>{
  for (const side of [0,1]) {
    const g=setup(), p=g.players[0], recipient=g.players[side];
    const top=recipient.deck.slice(0,3);
    assert.ok(!play(g,p.hand[0].uid,"u1"));
    assert.ok(play(g,p.hand[0].uid,"p"+side));
    assert.equal(p.mana,0);
    assert.equal(g.phase,"interrupt");
    assert.deepEqual(recipient.deck.slice(0,3),top);
    passInterrupt(g);
    assert.deepEqual(recipient.hand.slice(-3),top);
  }
});

test("rival can Interrupt to refuel or finish the other player with fatigue",()=>{
  for (const lethal of [false,true]) {
    const g=setup();
    if (lethal) {g.players[0].deck=[]; g.players[0].hp=6;}
    lockDeployment(g);
    if (g.window.actor===0) passInterrupt(g);
    assert.equal(g.window.actor,1);
    assert.ok(rivalStep(g));
    while(g.phase==="interrupt") passInterrupt(g);
    assert.equal(g.players[1].mana,0);
    if (lethal) assert.equal(g.winner,1);
    else assert.equal(g.players[1].hand.length,3);
  }
});
