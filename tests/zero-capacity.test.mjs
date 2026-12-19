import assert from "node:assert/strict";
import { newGame, randomDuelDeck, playable, play, passInterrupt, attune } from "../dist/game.mjs";

for (const mana of [0,1]) {
  const game = newGame([randomDuelDeck(), randomDuelDeck()], {first:0});
  const [player,rival] = game.players;
  game.phase = "deploy";
  game.active = 0;
  game.turn = 3;
  player.affinities = ["Ice"];
  player.mana = player.capacity = 6;
  player.hand = [1,2].map(()=>({id:"ice-storm",uid:++game.seq}));
  rival.hand = [];
  rival.affinities = ["Wind"];
  rival.baseCapacity = rival.capacity = 1;
  rival.mana = mana;
  const cast = () => play(game,player.hand[0].uid,"p1",[],[],[],"loss");
  const targets = () => playable(game)[0].modes.find(m=>m.id==="loss").targets;
  assert(targets().includes("p1"));
  assert(cast());
  for(let i=0;i<4 && game.phase==="interrupt";i++) passInterrupt(game);
  assert.deepEqual([rival.mana,rival.capacity,rival.loss],[0,0,1]);
  assert(!targets().includes("p1"));
  assert(!cast());
  game.active = 1;
  game.phase = "attune";
  assert(attune(game,"recover"));
  assert.deepEqual([rival.mana,rival.capacity,rival.loss],[1,1,0]);
}
