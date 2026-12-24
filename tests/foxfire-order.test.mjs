import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import { newGame, play, passEmptyInterrupts, unitKey, workshopKey } from "../dist/game.mjs";

test("Summon Foxfire resolves its Tactic window, then lands before damaging the Workshop", () => {
  const g = newGame(presets.slice(0,2).map(p => p.cards), {first:0});
  const [p,q] = g.players;
  g.phase = "deploy";
  p.affinities = ["Fire"];
  p.mana = 3;
  p.hand = [{id:"foxfire",uid:++g.seq}];
  q.hand = [];
  const hp = q.hp;
  const steps = [];
  g.battleEffects = [];
  g.onBattleStep = stage => steps.push({
    stage, hp:q.hp, field:p.board.map(u=>u.id), events:g.battleEffects.splice(0)
  });
  assert.ok(play(g,p.hand[0].uid));
  assert.equal(g.phase,"interrupt");
  assert.equal(p.board.length,0);
  passEmptyInterrupts(g);
  assert.deepEqual(steps.map(s=>s.stage),["Tactic pending","Deployed","Resolved"]);
  assert.deepEqual(steps[1].field,["foxfire-token"]);
  assert.equal(steps[1].hp,hp);
  assert.equal(steps[2].hp,hp-1);
  const hit = steps[2].events.find(e=>e.kind==="hit");
  assert.equal(hit.deployOrigin,unitKey(p.board[0].uid));
  assert.equal(hit.target,workshopKey(1));
});
