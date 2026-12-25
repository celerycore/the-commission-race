import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {unitViews,spriteRow,spriteMarkup,strikePose} from "../dist/unit-view.mjs";

const a = Object.freeze({id:"runner",uid:1,specialArt:"alternate-3"});
const b = Object.freeze({...a,uid:2});
test("individual copies, viewer and online snapshot isolation",()=>{
  const v = unitViews();
  assert.equal(v.active(0,a),false);
  assert.equal(v.toggle(0,a),true);
  assert.equal(v.active(0,b),false);
  assert.equal(v.active(1,a),false);
  assert.equal(v.active(0,{...a,tile:3}),true);
  assert.equal(v.toggle(1,a),true);
  assert.equal(v.toggle(0,a),false);
  assert.equal(v.active(1,a),true);
  v.reset();
  assert.equal(v.active(1,a),false);
});
test("all twelve choices remain independent after reordering",()=>{
  const v = unitViews();
  const field = Array.from({length:12},(_,uid)=>({...a,uid}));
  for(const u of field) if(u.uid%2) v.toggle(0,u);
  for(const u of field.reverse()) assert.equal(v.active(0,u),Boolean(u.uid%2));
});
test("five exact atlas rows and unsupported card fallback",()=>{
  const v = unitViews();
  for(const [i,art] of ["regular","alternate-1","alternate-2","alternate-3","alternate-4"].entries()){
    const u = {...a,specialArt:art};
    assert.equal(spriteRow(u),i);
    assert.ok(spriteMarkup(u).includes("--sprite-y:"+i*25+"%"));
  }
  assert.equal(spriteRow({...a,specialArt:false}),0);
  for(const u of [{...a,id:"duelist"},{...a,specialArt:"unknown"}]){
    assert.equal(spriteMarkup(u),"");
    assert.equal(v.toggle(0,u),false);
  }
});
test("strike poses use the existing contact duration and ignore ordinary cards",()=>{
  strikePose({querySelector:()=>null},420);
  let calls=0;
  strikePose({querySelector:()=>({animate(frames,ms){
    calls++;
    assert.equal(ms,420);
    assert.deepEqual(frames.map(f=>Math.round(parseFloat(f.backgroundPositionX)*7/100)),[0,2,3,0,1]);
  }})},420);
  assert.equal(calls,1);
});
test("sprite sheet matches the 8 columns by 5 rows used in CSS",()=>{
  const data=readFileSync(new URL("../dist/art/flicker-field.webp",import.meta.url));
  assert.equal(data.toString("ascii",12,16),"VP8X");
  assert.equal(data.readUIntLE(24,3)+1,400*8);
  assert.equal(data.readUIntLE(27,3)+1,260*5);
});

import {visualArt} from "../dist/unit-view.mjs";
import {pairs} from "../dist/starter.mjs";
import {practice} from "../dist/lessons.mjs";
import {card} from "../dist/cards.mjs";
test("Gate and Patrol use corresponding portraits and sprites",()=>{
  const gate=practice(1,pairs).players[0].hand.find(u=>u.id==="wg");
  const patrol=practice(5,pairs).players[0].board.find(u=>u.id==="wg");
  assert.equal(visualArt(gate,1),"gate");
  assert.equal(visualArt(patrol,5),"patrol");
  assert.equal(spriteRow(gate,1),0);
  assert.match(spriteMarkup(patrol,5),/guard-sprite.*100%/);
  assert.deepEqual([card("wg").cost,card("wg").attack,card("wg").hp],[2,3,1]);
  const views=unitViews();
  const copies=[1,2].map(uid=>({id:"wg",uid}));
  assert.deepEqual(copies.map(u=>visualArt(u)),["gate","patrol"]);
  views.toggle(0,copies[0]);
  assert.equal(views.active(0,copies[1]),false);
  assert.equal(visualArt(a),a.specialArt);
});
