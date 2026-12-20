import test from "node:test";
import assert from "node:assert/strict";
import { card, presets } from "../dist/cards.mjs";
import { newGame, lockBlocks, passInterrupt, power, playable } from "../dist/game.mjs";

test("Chrome Knuckle Dusters grant +1 ATK and Pierce only while equipped", () => {
  for (const equipped of [true, false]) {
    const g = newGame(presets.slice(0,2).map(p => p.cards), {first:0});
    g.phase = "block";
    const [p,q] = g.players;
    p.hand = q.hand = [];
    const unit = id => ({id, uid:++g.seq, hp:1, ward:0, boost:0, items:[], fresh:false, exhausted:false});
    const a = unit("duelist"), b = unit("runner");
    p.board.push(a);
    q.board.push(b);
    a.items.push({id:"knuckle-dusters",uid:++g.seq});
    if (!equipped) a.items.pop();
    assert.equal(power(a,g),card(a.id).attack + Number(equipped));
    g.attacks = [a.uid];
    const hp = q.hp;
    assert.ok(lockBlocks(g,[{attack:a.uid,block:b.uid}]));
    for(let i=0; i<4 && g.phase==="interrupt"; i++) passInterrupt(g);
    assert.equal(hp-q.hp, equipped ? card(a.id).attack : 0);
  }
});

test("Static Cut is deployment only and Lightning Punch deals four", () => {
  const g = newGame(presets.slice(0,2).map(p=>p.cards), {first:0});
  const [p,q] = g.players;
  p.affinities=["Lightning"];
  p.mana=1;
  p.hand=[{id:"static",uid:++g.seq}];
  q.board=[{id:"runner",uid:++g.seq,hp:1,items:[]}];
  g.phase="deploy";
  assert.equal(playable(g)[0].cost,1);
  g.phase="interrupt";
  g.window={actor:0,used:[false,false],queue:[]};
  assert.equal(playable(g).length,0);
  const punch=card("lightning-punch");
  assert.deepEqual([punch.cost,punch.effect.amount,punch.interrupt],[2,4,true]);
});
