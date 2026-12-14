import test from "node:test";
import assert from "node:assert/strict";
import { presets, ELEMENTS } from "../dist/cards.mjs";
import { newGame, playable, play, unitKey } from "../dist/game.mjs";

for (const side of [0, 1, null]) {
  test(`Edelweiss deploy — ${side === null ? "draw" : "freeze side " + side}`, () => {
    const g = newGame([presets[0].cards, presets[1].cards], {random: () => 0.42});
    g.active = 0;
    g.phase = "deploy";
    const p = g.players[0], owner = g.players[side ?? 1];
    const entry = id => ({ id, uid: ++g.seq });
    const target = { ...entry("adept"), hp: 4, items: [], exhausted: true };
    const ready = { ...target, uid: ++g.seq, exhausted: false };
    owner.board = [target, ready];
    p.hand = [entry("edelweiss")];
    p.deck = [entry("runner")];
    p.affinities = [...ELEMENTS];
    p.mana = 10;
    assert.deepEqual(playable(g)[0].targets, ["draw-card", unitKey(target.uid)]);
    assert.ok(play(g, p.hand[0].uid, side === null ? "draw-card" : unitKey(target.uid)));
    assert.ok(owner.board.includes(target));
    assert.equal(target.hp, 4);
    assert.equal(target.frozenUntil != null, side !== null);
    assert.deepEqual(p.hand.map(c => c.id), side === null ? ["runner"] : []);
  });
}
