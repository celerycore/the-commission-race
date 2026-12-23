import test from 'node:test';
import assert from 'node:assert/strict';
import {pairs} from '../dist/starter.mjs';
import {practice} from '../dist/lessons.mjs';
import {firstDay} from '../dist/orientation.mjs';
import {lessonStep} from '../dist/script.mjs';
import {attune,elementCosts,manaCost} from '../dist/game.mjs';
import {card} from '../dist/cards.mjs';

test('Fire lesson teaches the surcharge and lock before a single free Attunement',()=>{
  const g=practice(4,pairs), p=g.players[0], m={n:4,page:0};
  const brand=card('capital-guild-firebrand'), ball=card('fireball');
  const locked=()=>elementCosts(p,ball)[0].locked;
  const page=()=>firstDay(m,g,lessonStep(4,g,{}));
  assert.deepEqual(g.players.map(x=>x.affinities),[[],[]]);
  assert.equal(manaCost(p,brand),3);
  assert.equal(locked(),true);
  for(const title of ['Attunement','Extra Cost','Locks','Firebrand','Fireball']){
    assert.equal(page()[0],title);
    m.page++;
  }
  const step=lessonStep(4,g,{});
  assert.equal(firstDay(m,g,step),undefined);
  assert.match(step.text,/\+1 and the lock/);
  assert.equal(step.value,'Fire');
  assert.equal(p.mana,5);
  assert.ok(attune(g,step.value));
  assert.equal(p.mana,5);
  assert.equal(manaCost(p,brand),2);
  assert.equal(locked(),false);
  assert.equal(manaCost(p,ball),3);
  for(const title of ['Attuned','Unlocked']){
    assert.equal(page()[0],title);
    m.page++;
  }
  assert.equal(page(),undefined);
  assert.equal(lessonStep(4,g,{}).action,'choose-card');
});
