import assert from "node:assert/strict";
import { newGame, play, passInterrupt } from "../dist/game.mjs";
import { presets } from "../dist/cards.mjs";

for (const mode of ["workshop","unit","rival","removed","canceled","lost","absent","self","enemyOnly"]) {
  const game = newGame([presets[0].cards,presets[0].cards]);
  game.phase = "deploy";
  const side = game.active = Number(mode === "rival");
  const caster = game.players[side], enemy = game.players[1-side];
  const unit = (id,uid) => ({id,uid,hp:2,items:[],boost:0,ward:0});
  if (mode !== "absent") (mode === "enemyOnly" ? enemy : caster).board.push(unit("aelune",90));
  enemy.board.push(unit("runner",91));
  caster.hand = [{id:"fireball",uid:92}];
  caster.mana = 5;
  caster.affinities = ["Fire"];
  game.battleEffects = [];
  const target = mode === "self" ? "u90" : ["unit","lost"].includes(mode) ? "u91" : "p"+(1-side);
  assert.ok(play(game,92,target));
  assert.equal(game.battleEffects.some(e=>e.aeluneCutIn),false);
  if (mode === "removed") caster.board = [];
  if (mode === "lost") enemy.board = [];
  if (mode === "canceled") game.window.queue[0].canceled = true;
  while (game.phase === "interrupt") passInterrupt(game);
  const cutIns = game.battleEffects.filter(e=>e.aeluneCutIn);
  assert.deepEqual(cutIns.map(e=>e.target), ["unit","self","rival","workshop"].includes(mode) ? [target] : [], mode);
  if (target.startsWith("p")) assert.equal(enemy.hp,mode === "canceled" ? 20 : 17);
}
