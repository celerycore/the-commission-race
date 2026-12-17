import test from "node:test";
import assert from "node:assert/strict";
import { presets } from "../dist/cards.mjs";
import { lockAttacks, lockBlocks, lockDeployment, newGame, passEmptyInterrupts, unitKey } from "../dist/game.mjs";

function setup(faces) {
  const g = newGame(presets.slice(0,2).map(p => p.cards), {first:0, random:()=>0.5});
  g.turn = 6;
  g.battleEffects = [];
  for (const p of g.players) {
    p.hand = [];
    // Isolate status dice from the random artwork roll performed on draws.
    p.deck = [{id:"tidemote", uid:++g.seq}];
  }
  g.random = () => {
    assert.ok(faces.length, "unexpected extra roll");
    return (faces.shift() - 0.5) / 6;
  };
  return g;
}

function unit(g, side, changes) {
  const u = {id:"automaton",uid:++g.seq,hp:5,ward:0,items:[],boost:0,exhausted:false,fresh:false,...changes};
  g.players[side].board.push(u);
  return u;
}

function endTurn(g) {
  g.phase = "post-deploy";
  assert.ok(lockDeployment(g));
  passEmptyInterrupts(g);
}

function clash(g, a, b) {
  g.phase = "attack";
  assert.ok(lockAttacks(g,[a.uid]));
  passEmptyInterrupts(g);
  assert.ok(lockBlocks(g,b ? [{attack:a.uid,block:b.uid}] : []));
  passEmptyInterrupts(g);
}

const rolls = g => g.battleEffects.filter(e => e.kind === "roll");

for (const [status, field] of [["Sleep","sleepTurns"], ["Burn","burnTurns"]]) {
  test(status + " shows each actual D6 face against the correct threshold on turns one to four", () => {
    for (const [elapsed, minimum] of [6,5,4,3].entries()) for (let face=1; face<=6; face++) {
      const g = setup([face]);
      const u = unit(g,0,{[field]:elapsed});
      const other = unit(g,1,{[field]:0});
      endTurn(g);
      assert.equal(other[field],0);
      assert.equal(u[field],face >= minimum ? undefined : elapsed + 1);
      assert.equal(u.hp,status === "Burn" ? 4 : 5);
      assert.equal(rolls(g).length,1);
      const [event] = rolls(g);
      assert.deepEqual([event.target,event.owner,event.status,event.turn,event.roll,event.minimum,event.success],
        [unitKey(u.uid),g.players[0].name,status,elapsed+1,face,minimum,face >= minimum]);
      assert.ok(g.log.some(entry => entry.text.includes("Rolled " + face) && entry.text.includes(event.label)));
      if (status === "Burn") assert.equal(g.battleEffects[0].kind,"hit");
    }
  });
  test(status + " ends automatically on turn five without rolling", () => {
    const g = setup([]);
    const u = unit(g,0,{[field]:4});
    endTurn(g);
    assert.equal(u[field],undefined);
    assert.equal(rolls(g).length,0);
    assert.equal(g.battleEffects.at(-1).kind,"recovery");
    assert.equal(g.battleEffects.at(-1).roll,null);
  });
}

test("Burn deaths skip the recovery roll, and separate Units check in order", () => {
  const g = setup([1,6]);
  unit(g,0,{burnTurns:0,hp:1});
  const sleeper = unit(g,0,{sleepTurns:2}), burning = unit(g,0,{burnTurns:1});
  endTurn(g);
  assert.equal(g.players[0].board.length,2);
  assert.deepEqual(rolls(g).map(e => [e.target,e.roll,e.success]),[
    [unitKey(sleeper.uid),1,false], [unitKey(burning.uid),6,true],
  ]);
});

test("Confuse rolls once per valid attack or block, before damage, on every D6 face", () => {
  for (let face=1; face<=6; face++) for (const action of ["attack","block"]) {
    const g = setup([face]);
    const a = unit(g,0,action==="attack" ? {confusedUntil:8} : {});
    const b = unit(g,1,action==="block" ? {confusedUntil:7} : {});
    clash(g,a,b);
    assert.equal(rolls(g).length,1);
    const [result] = g.battleEffects;
    assert.deepEqual([result.kind,result.action,result.roll,result.minimum,result.success],["roll",action,face,4,face>=4]);
    assert.equal(result.target,unitKey(action==="attack"?a.uid:b.uid));
    assert.equal(g.players[1].hp,action==="block" && face<4 ? 16 : 20);
    assert.equal(b.hp,face>=4 ? 1 : 5);
    assert.equal(a.hp,face>=4 ? 1 : 5);
  }
});

test("a failed attack never makes its blocker roll, and Stunned overrides Confuse", () => {
  for (const stunned of [true,false]) {
    const g = setup(stunned ? [] : [2]);
    const a = unit(g,0,{confusedUntil:8,stunnedUntil:stunned ? 8 : undefined});
    const b = unit(g,1,{confusedUntil:7});
    clash(g,a,b);
    assert.equal(rolls(g).length,stunned ? 0 : 1);
    assert.equal(g.lastClash.length,0);
  }
});
