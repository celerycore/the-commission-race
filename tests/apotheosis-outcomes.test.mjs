import test from "node:test";
import assert from "node:assert/strict";
import { newGame, lockDeployment } from "../dist/game.mjs";
import { presets } from "../dist/cards.mjs";

function fixture() {
  const g = newGame([presets[0].cards, presets[1].cards], {random: () => .4});
  g.phase = "deploy";
  g.turn = 6;
  for (const [side, p] of g.players.entries()) {
    p.discard = [{id:"brass-charger", uid:55+side}];
    p.board = [{id:side ? "runner" : "apotheosis", uid:50+side, hp:3, items:[], boost:0, glitch:!side}];
  }
  return g;
}

test("Glitchy explains every roll, including both critical targets", () => {
  const labels = new Set(), critical = new Set();
  for (const roll of [0, .5, .8, .999]) {
    for (let i = 0; i < 40; i++) {
      const g = fixture();
      const sequence = [roll, i / 40];
      g.random = () => sequence.shift() ?? .1;
      lockDeployment(g);
      const [event] = g.diagnostics.events;
      assert.ok(event.result && !event.result.includes("undefined"));
      assert.ok(g.log.some(entry => entry.text.includes(event.result)));
      labels.add(event.label);
      if (event.label === "CRITICAL SYSTEM FAILURE") critical.add(event.result);
      if (event.label === "MEMORY LEAK") {
        const player = g.players.find(p => p.discard.length === 2);
        assert.equal(event.result, player.name + " drops 1 card at random.");
      }
    }
  }
  assert.equal(labels.size, 13);
  assert.equal(critical.size, 2);
});

test("simultaneous Glitchy notifications survive snapshot serialization in order", () => {
  const g = fixture();
  g.players[0].board.push({...g.players[0].board[0], uid:60});
  g.random = () => 0;
  lockDeployment(g);
  const {events} = JSON.parse(JSON.stringify(g.diagnostics));
  assert.deepEqual(events.map(e => [e.seq,e.uid]), [[1,50],[2,60]]);
});
