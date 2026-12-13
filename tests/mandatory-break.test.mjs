import test from "node:test";
import assert from "node:assert/strict";
import { card, ELEMENTS, presets } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import { newGame, play, playable, passInterrupt, rollArtwork, statusCanAffect, unitKey, lockAttacks, lockBlocks, combatPreview } from "../dist/game.mjs";

function duel() {
  const game = newGame([presets[0].cards, presets[1].cards], { random: () => 0.5 });
  game.active = 0; game.phase = "deploy";
  for (const p of game.players) { p.hand = []; p.affinities = [...ELEMENTS]; p.mana = 24; p.board = []; }
  return game;
}
function put(game, side, id, traits = {}) {
  const u = { id, uid: ++game.seq, hp: card(id).hp, ward: 0, boost: 0, items: [], exhausted: false, ...traits };
  game.players[side].board.push(u); return u;
}
function cast(game, id, target, mode) {
  const side = game.window?.actor ?? game.active;
  const e = { id, uid: ++game.seq }; game.players[side].hand.push(e);
  assert.ok(play(game, e.uid, unitKey(target.uid), [], [], [], mode));
  assert.ok(passInterrupt(game));
}
test("Mandatory Break card, catalog, Interrupt, and exact art probabilities", () => {
  const c = card("mandatory-break");
  assert.equal(catalogEntry(c.id).number, 114);
  assert.equal(c.cost, 4); assert.equal(c.element, "Dark"); assert.equal(c.interrupt, true);
  for (const [r, want] of [[0,true],[0.009999,true],[0.01,"alternate"],[0.019999,"alternate"],[0.02,false],[0.999999,false]]) assert.equal(rollArtwork(c,()=>r),want);
  assert.equal(card("elu-guild-assistant").alternateArt.chance, 0.5);
});
test("Mandatory Break exhausts ready Units and applies Sleep only when already Exhausted", () => {
  const g = duel(), u = put(g,1,"automaton");
  const n = g.players[0].deck.length;
  cast(g,"mandatory-break",u,"no-draw"); assert.equal(u.exhausted,true); assert.equal(u.sleepTurns,undefined);
  assert.equal(g.players[0].deck.length,n);
  cast(g,"mandatory-break",u,"draw"); assert.equal(u.sleepTurns,0); assert.equal(g.players[0].deck.length,n-1);
});
test("Restless prevents both effects but does not prevent the optional draw", () => {
  const g = duel(), u = put(g,1,"revenant");
  assert.equal(statusCanAffect("sleep",u),false);
  cast(g,"sleep-evocation",u); assert.equal(u.sleepTurns,undefined);
  const n=g.players[0].deck.length;
  cast(g,"mandatory-break",u,"draw"); assert.equal(u.exhausted,false); assert.equal(u.sleepTurns,undefined); assert.equal(g.players[0].deck.length,n-1);
  u.exhausted=true; cast(g,"mandatory-break",u,"no-draw"); assert.equal(u.sleepTurns,undefined);
});
test("Existing Sleep immunity still applies and draw remains independent", () => {
  const g=duel(),u=put(g,0,"automaton",{exhausted:true,soaked:1});
  const n=g.players[0].deck.length;
  cast(g,"mandatory-break",u,"draw"); assert.equal(u.sleepTurns,undefined); assert.equal(g.players[0].deck.length,n-1);
});
test("Exhausting an assigned blocker during clash opens its lane", () => {
  const g=duel(),a=put(g,0,"automaton"),b=put(g,1,"automaton");
  g.phase="attack";
  assert.ok(lockAttacks(g,[a.uid]));
  passInterrupt(g); passInterrupt(g);
  assert.ok(lockBlocks(g,[{attack:a.uid,block:b.uid}]));
  assert.equal(combatPreview(g)[0].blocker.uid,b.uid);
  cast(g,"mandatory-break",b,"no-draw"); assert.equal(b.exhausted,true);
  assert.equal(g.players[1].hp,g.players[1].maxHP-card(a.id).attack);
});
