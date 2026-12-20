import test from "node:test";
import assert from "node:assert/strict";
import { presets, ELEMENTS } from "../dist/cards.mjs";
import { newGame, playable, play, decide, passInterrupt } from "../dist/game.mjs";

for (const mode of ["sleepDoll","wakeDoll"]) for (const choice of ["pay","pass","no mana"]) {
  test(`Marionette ${mode} only damages the rival Workshop, ${choice}`, () => {
    const g=newGame(presets.slice(0,2).map(p=>p.cards),{first:0});
    g.phase="deploy";
    const [p,q]=g.players;
    p.affinities=[...ELEMENTS];
    p.mana=5;
    q.mana=choice==="no mana"?0:2;
    q.hand=[];
    const uid=++g.seq;
    p.hand=[{id:"prank",uid}];
    const u={id:"runner",uid:++g.seq,hp:1,ward:0,items:[]};
    q.board=[u];
    const cast=target=>play(g,uid,target,[],[],[],mode);
    assert.deepEqual(playable(g)[0].targets,["p1"]);
    assert.ok(!cast("u"+u.uid));
    assert.ok(!cast("p0"));
    assert.ok(cast("p1"));
    if(g.phase==="interrupt"&&!g.requests?.length) passInterrupt(g);
    if(choice!=="no mana") {
      assert.ok(g.requests[0].doll);
      decide(g,choice);
    }
    assert.equal(q.hp,choice==="pay"?20:18);
    assert.equal(q.mana,choice==="pass"?2:0);
    assert.equal(u.hp,1);
    assert.equal(p.hp,20);
  });
}
