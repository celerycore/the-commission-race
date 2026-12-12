import test from "node:test";
import assert from "node:assert/strict";
import {card,copyLimit,presets} from "../dist/cards.mjs";
import {rollArtwork,validDeck} from "../dist/game.mjs";
test("Elu's artwork has exactly 1% special, 50% alternate, 49% regular",()=>{
 const elu=card("elu-guild-assistant");
 assert.equal(elu.named,true);assert.equal(copyLimit(elu.id),1);assert.equal(elu.cost,3);assert.equal(elu.attack,0);assert.equal(elu.hp,2);
 for(const [r,want] of [[0,true],[0.009999,true],[0.01,"alternate"],[0.509999,"alternate"],[0.51,false],[0.999999,false]])assert.equal(rollArtwork(elu,()=>r),want);
 assert.ok(validDeck(presets.find(d=>d.id==="barrier-elves").cards));
});
