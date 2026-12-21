import assert from 'node:assert/strict'
import {starterDeck,editStep} from '../dist/starter.mjs'
import {validDeck} from '../dist/game.mjs?v=matchlog1'
const list=[...starterDeck.cards]
assert(validDeck(list));assert(!list.includes('gart'))
assert.equal(editStep(list)[1],'acolyte')
list.splice(list.indexOf('acolyte'),1)
assert.equal(editStep(list)[1],'gart')
list.push('gart')
assert(validDeck(list));assert.equal(editStep(list)[0],'use')
assert(starterDeck.cards.includes('acolyte'));assert(!starterDeck.cards.includes('gart'))
