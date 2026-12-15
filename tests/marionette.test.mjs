import test from "node:test";
import assert from "node:assert/strict";
import { card, presets } from "../dist/cards.mjs";
import { newGame, configCost, facilityOptions, useFacility, lockDeployment, passInterrupt, play, unitKey, validCommissionDeck } from "../dist/game.mjs";

const id = "marionette-prototype";
function setup(commission = false) {
  const config = {modules:["marionette","barrier"],reinforce:0};
  assert.equal(configCost(config),4);
  const game = newGame(presets.slice(0,2).map(p=>p.cards), {commission, configurations:[config,config]});
  game.phase = "deploy";
  game.turn = 3;
  for (const p of game.players) p.hand = [];
  return game;
}
function finish(game) {
  game.phase = "post-deploy";
  assert.ok(lockDeployment(game));
  assert.ok(passInterrupt(game));
}
test("Marionette Workshop only fills the active empty field and repeats after a bounce", () => {
  for (const mode of [false,true]) {
    const g = setup(mode), [p,q] = g.players;
    assert.deepEqual(facilityOptions(g,0),[]);
    assert.equal(useFacility(g,"marionette"),false);
    finish(g);
    assert.equal(q.board.length,0);
    const [u] = p.board;
    assert.deepEqual([u.id,card(id).attack,u.hp,card(id).subtype,card(id).token],[id,1,1,"Construct",true]);
    assert.ok(!validCommissionDeck([...presets[0].cards,id]));
    finish(g);
    finish(g);
    assert.equal(p.board.length,1);
    assert.equal(p.board[0].uid,u.uid);
    g.phase="deploy";
    q.mana=4;
    q.hand=[{id:"backwash",uid:++g.seq}];
    assert.ok(play(g,q.hand[0].uid,unitKey(u.uid)));
    passInterrupt(g);
    assert.equal(p.board.length,0);
    assert.ok(![...p.deck,...p.discard,...p.hand].some(c=>c.uid===u.uid));
    finish(g);
    assert.equal(p.board.length,0);
    finish(g);
    assert.equal(p.board[0].id,id);
    assert.notEqual(p.board[0].uid,u.uid);
  }
});
test("end-step Burn defeat deletes the prototype before the empty field check", () => {
  const g=setup(), p=g.players[0];
  finish(g);
  finish(g);
  const old=p.board[0];
  old.burnTurns=0;
  finish(g);
  assert.equal(p.board.length,1);
  assert.notEqual(p.board[0].uid,old.uid);
  assert.equal(p.discard.length,0);
});
