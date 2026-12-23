import test from 'node:test';
import assert from 'node:assert/strict';
import {turnSteps,stripMarkup} from '../dist/turn-strip.mjs';
import {practice} from '../dist/lessons.mjs';
import {pairs} from '../dist/starter.mjs';
import {lockDeployment,lockAttacks,passInterrupt} from '../dist/game.mjs';

test('skipping combat shows the final interrupt then end turn',()=>{
  const g=practice(1,pairs);
  assert.deepEqual(turnSteps(g),['Deploy','Attack']);
  lockDeployment(g);
  assert.deepEqual(turnSteps(g),['Interrupt','Attack']);
  passInterrupt(g);
  assert.deepEqual(turnSteps(g),['Attack','End turn']);
  assert.deepEqual(turnSteps(g,true,true),['Attack','Block']);
  lockAttacks(g,[]);
  assert.deepEqual(turnSteps(g),['Interrupt','End turn']);
});
test('show the next timing point without changing response or combat rules',()=>{
  const g=practice(3,pairs);
  assert.deepEqual(turnSteps(g),['Interrupt','Block']);
  assert.deepEqual(turnSteps(g,false),['Interrupt','Post-Attack']);
  for(const [lane,next] of [['clash','Combat'],['after-damage','Post-Attack'],['tactic-response','Post-Attack']]){
    const state={phase:'interrupt',window:{lane,resumePhase:'post-deploy',queue:[]}};
    assert.equal(turnSteps(state)[1],next);
    state.window.queue.push({});
    assert.equal(turnSteps(state)[1],'Resolve');
  }
  assert.deepEqual(turnSteps({phase:'over'}),['Result',undefined]);
  assert.match(stripMarkup('Rival turn 3',false,'Pre-Block Interrupt',turnSteps(g)),/Rival turn 3. Now: Pre-Block Interrupt. Next: Block/);
});
