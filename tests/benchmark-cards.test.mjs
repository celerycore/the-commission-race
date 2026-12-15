import test from "node:test";
import assert from "node:assert/strict";
import { card, cards, copyLimit, presets } from "../dist/cards.mjs";
import { catalogEntry } from "../dist/card-catalog.mjs";
import {
  attune, canBlockAttacker, eligibleAttackers, incomingDamage, isFrozen, lockAttacks, lockDeployment,
  manaCost, newGame, passEmptyInterrupts, passInterrupt, play, playable, power, recycle, statusCanAffect,
  unitKey, validCommissionDeck, validDeck,
} from "../dist/game.mjs";
import { beginRun, commitReward, editReward, faceOpponent, finishDuel, opponentDeck, restoreRun,
  rivalSingles, schools, serializeRun } from "../dist/commission.mjs";
import { rivalStep } from "../dist/rival.mjs";

const ids = ["ribbon", "rally-horn", "brass-charger", "clockwork-kestrel", "magic-missile"];
const statuses = ["blind", "burn", "confuse", "freeze", "petrify", "sleep", "soak", "stun"];
const fields = ["blinded", "burnTurns", "confusedUntil", "frozenUntil", "petrified", "sleepTurns", "soaked", "stunnedUntil"];

function duel(commission = false) {
  const game = newGame(presets.slice(0, 2).map(p => p.cards), { commission, random: () => .75 });
  game.phase = "deploy";
  game.turn = 5;
  for (const p of game.players) {
    p.hand = [];
    p.mana = 12;
  }
  return game;
}

function unit(g, side, id, extra = {}) {
  const u = {id, uid: ++g.seq, hp: card(id).hp, ward: 0, boost: 0, items: [], fresh: false, exhausted: false, ...extra};
  g.players[side].board.push(u);
  return u;
}

function hand(g, side, id) {
  const entry = { id, uid: ++g.seq };
  g.players[side].hand.push(entry);
  return entry;
}

function cast(g, id, target = "", mode) {
  const entry = hand(g, g.active, id);
  assert.ok(play(g, entry.uid, target, [], [], [], mode), id);
  if (g.window) assert.ok(passInterrupt(g));
  return entry;
}

test("the five Elementless cards use permanent slots and respect mode and copy limits", () => {
  for (const [i, id] of ids.entries()) {
    const c = card(id);
    assert.equal(c.element, "Elementless");
    assert.equal(catalogEntry(id).number, 125+i);
    assert.equal(manaCost({ affinities: [] }, c), [2, 2, 6, 5, 1][i]);
    assert.equal(copyLimit(id), [1, 2, 2, 2, 1][i]);
    const sample = [id, ...presets[0].cards.slice(1)];
    assert.equal(cards.some(c => c.id === id), i < 4);
    assert.equal(validDeck(sample), i < 4);
    assert.ok(validCommissionDeck(sample));
    assert.equal(validCommissionDeck([id, ...sample]), copyLimit(id) > 1);
  }
});

test("rivals carry recruitable cards without losing their required singles or exceeding the growing cap", () => {
  const r = beginRun("rush", () => .99);
  r.route = ["toolbox", ...r.route.slice(0,6).filter(id => id !== "toolbox").slice(0,5), ...r.route.slice(6)];
  assert.ok(faceOpponent(r, "toolbox"));
  assert.ok(r.encounter.includes("magic-missile"));
  r.duel.phase = "over";
  r.duel.winner = 0;
  assert.ok(finishDuel(r));
  assert.ok(editReward(r,"take","magic-missile"));
  assert.ok(commitReward(r));
  assert.ok(restoreRun(serializeRun(r)).deck.includes("magic-missile"));
  const found = new Set();
  for (const school of Object.keys(schools)) {
    const deck = opponentDeck(r,school);
    assert.ok(validCommissionDeck(deck));
    assert.equal(deck.length,24);
    for (const id of rivalSingles) assert.equal(deck.filter(k => k === id).length, 1);
    for (const id of deck) if (ids.includes(id)) found.add(id);
  }
  assert.deepEqual(found,new Set(ids));
});

test("Ribbon preserves existing statuses, protects only its bearer and grants Auto Ward at first Deployment", () => {
  for (const field of fields) {
    const g = duel();
    const u = unit(g,0,"runner",{ [field]: 1, exhausted: true });
    const foe = unit(g,1,"runner");
    const ribbon = hand(g,0,"ribbon");
    assert.deepEqual(playable(g)[0].targets,[unitKey(u.uid)]);
    assert.equal(play(g,ribbon.uid,unitKey(foe.uid)),false);
    assert.ok(play(g,ribbon.uid,unitKey(u.uid)));
    assert.ok(passInterrupt(g));
    assert.equal(g.players[0].mana,10);
    assert.equal(u[field],1);
    assert.equal(u.ward,0);
    assert.ok(u.exhausted);
    assert.equal(power(u,g),field === "blinded" ? 0 : 1);
    for (const status of statuses) {
      assert.equal(statusCanAffect(status,u),false,status);
      assert.equal(statusCanAffect(status,foe),true,status);
    }
    g.phase = "attune";
    assert.ok(attune(g,"Wind"));
    assert.equal(u.ward,1);
    assert.equal(foe.ward,0);
  }
});

test("Ribbon resists targeted, triggered and mass statuses, including Freeze under Absolute Zero", () => {
  const g = duel();
  const u = unit(g,0,"automaton");
  const neighbor = unit(g,0,"automaton");
  cast(g,"ribbon",unitKey(u.uid));
  g.active = 1;
  unit(g,1,"edelweiss");
  for (const [id,mode] of [["flash"],["incendiary-flask"],["disorientation-powder"],["stasis"],["petrification"],
    ["sleep-evocation"],["water-ball","soak"],["shock-capsule"],["blinding-radiance"],["icicle"],["absolute-zero"]]) {
    g.players[1].mana = 12;
    cast(g,id,["icicle","absolute-zero","blinding-radiance"].includes(id) ? "" : unitKey(u.uid),mode);
    for (const field of fields) assert.equal(u[field],undefined,id);
    assert.equal(isFrozen(u),false,id);
  }
  assert.equal(u.hp,3);
  assert.ok(neighbor.blinded == null && neighbor.thawLocked);
  assert.ok(isFrozen(neighbor));
  g.active = 0;
  cast(g,"ribbon",unitKey(neighbor.uid));
  assert.equal(isFrozen(neighbor),true, "Ribbon cannot thaw an already locked Unit");
  cast(g,"runner");
  assert.equal(isFrozen(g.players[0].board.at(-1)),true);
});

test("Ribbon can be recycled with no target and costs exactly 2", () => {
  const g = duel();
  const p = g.players[0];
  const entry = hand(g,0,"ribbon");
  const top = p.deck[0];
  p.mana = 1;
  assert.equal(recycle(g,entry.uid),false);
  p.mana = 2;
  assert.ok(recycle(g,entry.uid));
  assert.deepEqual(p.hand,[top]);
  assert.equal(p.mana,0);
  assert.deepEqual(p.discard,[entry]);
});

test("Rally Horn boosts only current allies, stacks, goes to discard and expires at end of turn", () => {
  const g = duel();
  const a = unit(g,0,"automaton"), b = unit(g,0,"runner"), c = unit(g,1,"sentry");
  const first = cast(g,"rally-horn");
  const later = unit(g,0,"sentry");
  assert.equal(g.players[0].mana,10);
  assert.ok(g.players[0].discard.includes(first));
  assert.deepEqual([a,b,c,later].map(u => power(u,g)),[5,2,0,0]);
  cast(g,"rally-horn");
  assert.deepEqual([a,b,c,later].map(u => power(u,g)),[6,3,0,1]);
  g.phase = "post-deploy";
  assert.ok(lockDeployment(g));
  passEmptyInterrupts(g);
  assert.deepEqual([a,b,c,later].map(u => power(u,g)),[4,1,0,0]);
});

test("Brass Charger can attack immediately, Kestrel stays ready and needs Aerial or Anti-Air blockers", () => {
  const g = duel();
  cast(g,"brass-charger");
  cast(g,"clockwork-kestrel");
  const [charger,kestrel] = g.players[0].board;
  assert.deepEqual([power(charger,g),charger.hp,power(kestrel,g),kestrel.hp],[5,4,4,4]);
  assert.deepEqual(eligibleAttackers(g),[charger]);
  assert.equal(statusCanAffect("sleep",kestrel),false);
  assert.equal(canBlockAttacker(charger,kestrel),false);
  assert.ok(canBlockAttacker({id:"draw-bow"},kestrel));
  assert.ok(canBlockAttacker({id:"clockwork-kestrel"},kestrel));
  kestrel.fresh = false;
  g.phase = "attack";
  assert.ok(lockAttacks(g,[charger.uid,kestrel.uid]));
  assert.ok(charger.exhausted);
  assert.equal(kestrel.exhausted,false);
});

test("Magic Missile hits any Unit or Workshop through prevention with a choice to draw", () => {
  for (const targetSide of [0,1]) for (const workshop of [false,true]) for (const mode of ["draw","no-draw"]) {
    const g = duel(true);
    const u = unit(g,targetSide,"automaton",{petrified:true});
    const target = workshop ? g.players[targetSide] : u;
    const key = workshop ? "p"+targetSide : unitKey(u.uid);
    Object.assign(target,{ward:4,protectedThroughTurn:8,hp:1,config:{modules:["barrier"],reinforce:0},facilitiesUsed:[]});
    const p = g.players[0];
    const missile = hand(g,0,"magic-missile");
    const top = p.deck[0];
    assert.ok(play(g,missile.uid,key,[],[],[],mode));
    assert.equal(p.mana,11);
    const warning = incomingDamage(g,1);
    if (targetSide) {
      assert.ok(warning.unpreventable && warning.lethal);
      assert.equal(warning.damage,1);
    } else assert.equal(warning,null);
    assert.equal(target.hp,1);
    assert.ok(passInterrupt(g));
    assert.equal(target.hp,0);
    assert.equal(target.ward,4);
    assert.equal(target.protectedThroughTurn,8);
    assert.deepEqual(target.facilitiesUsed,[]);
    assert.deepEqual(p.hand,mode === "draw" ? [top] : []);
    assert.ok(p.discard.includes(missile));
    if (workshop) assert.equal(g.winner,1-targetSide);
    else assert.ok(!g.players[targetSide].board.includes(u));
  }
});

test("canceling Magic Missile or returning its target stops both the damage and draw", () => {
  for (const answer of ["void","backwash"]) {
    const g = duel(true);
    const [p,q] = g.players;
    const u = unit(g,0,"automaton");
    const missile = hand(g,0,"magic-missile");
    const reply = hand(g,1,answer);
    assert.ok(play(g,missile.uid,answer==="void" ? "p1" : unitKey(u.uid),[],[],[],"draw"));
    assert.ok(play(g,reply.uid,answer==="void" ? "i"+missile.uid : unitKey(u.uid)));
    assert.ok(passInterrupt(g));
    assert.equal(q.hp,20);
    assert.equal(u.hp,5);
    assert.deepEqual(p.hand.map(e => e.id),answer==="void" ? [] : ["automaton"]);
    assert.equal(p.deck.length,16);
  }
});

test("rivals choose lethal Missile through Ward and avoid drawing from an empty deck", () => {
  for (const empty of [false,true]) {
    const g = duel(true);
    const [p,q] = g.players;
    if (empty) p.deck = [];
    p.hp = q.hp = 1;
    q.ward = 3;
    q.protectedThroughTurn = 10;
    unit(g,1,"runner");
    hand(g,0,"magic-missile");
    assert.ok(rivalStep(g));
    assert.equal(g.window.queue[0].target,"p1");
    assert.equal(g.window.queue[0].mode,empty ? "no-draw" : "draw");
    passEmptyInterrupts(g);
    assert.equal(g.winner,0);
  }
});

test("rivals cancel Missile with Void Screen and save ineffective Ward effects", () => {
  for (const counter of [false,true]) {
    const g = duel(true);
    const [p,q] = g.players;
    const missile = hand(g,0,"magic-missile");
    q.hp = 1;
    for (const id of ["luminous","shiori-brush",...(counter ? ["void"] : [])]) hand(g,1,id);
    assert.ok(play(g,missile.uid,"p1",[],[],[],"no-draw"));
    assert.ok(rivalStep(g));
    if (counter) {
      assert.equal(g.window.queue.at(-1).entry.id,"void");
      passEmptyInterrupts(g);
    }
    assert.equal(q.hp,counter ? 1 : 0);
    assert.ok(q.hand.some(e => e.id === "luminous"));
    assert.ok(q.hand.some(e => e.id === "shiori-brush"));
    assert.equal(p.hand.length,0);
  }
});

test("rivals use Ribbon for prevention, skip futile statuses and time Rally Horn before attacks", () => {
  const g = duel(true);
  const sleeper = unit(g,0,"runner",{sleepTurns:1});
  const target = unit(g,0,"automaton");
  hand(g,0,"ribbon");
  assert.ok(rivalStep(g));
  assert.equal(g.window.queue[0].target,unitKey(target.uid));
  passEmptyInterrupts(g);
  hand(g,0,"rally-horn");
  assert.ok(rivalStep(g));
  passEmptyInterrupts(g);
  assert.equal(power(target,g),5);
  assert.equal(sleeper.sleepTurns,1);
  g.players[0].board = [target];
  g.active = 1;
  for (const id of ["stasis","petrification","absolute-zero","disorientation-powder","rally-horn"]) hand(g,1,id);
  assert.ok(rivalStep(g));
  assert.equal(g.window.lane,"deployment");
  assert.equal(g.players[1].hand.length,5);
});

test("Ribbon names each prevention, including area attacks, on the bearer alone", () => {
  for (const [id, label] of Object.entries({
    "flash-bomb":"Blind", "incendiary-flask":"Burn", "shock-capsule":"Stun",
    "disorientation-powder":"Confuse", "sleep-evocation":"Sleep", petrification:"Petrify",
    "water-ball":"Soaked", stasis:"Freeze", "absolute-zero":"Freeze", "blinding-radiance":"Blind"
  })) {
    const g = duel();
    g.active = 0;
    const u = unit(g,1,"automaton",{items:[{id:"ribbon",uid:++g.seq}]});
    unit(g,1,"duelist");
    g.battleEffects = [];
    const area = ["absolute-zero","blinding-radiance"].includes(id);
    cast(g,id,area ? "" : unitKey(u.uid),id === "water-ball" ? "soak" : undefined);
    const blocks = g.battleEffects.filter(e => e.kind === "ribbon");
    assert.equal(blocks.length,1,id);
    assert.equal(blocks[0].target,unitKey(u.uid));
    assert.equal(blocks[0].label,label+" prevented");
  }
});
