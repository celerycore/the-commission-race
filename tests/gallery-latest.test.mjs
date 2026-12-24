import test from 'node:test'
import assert from 'node:assert/strict'
import {cards} from '../dist/cards.mjs'
import {cardCatalog, catalogEntry} from '../dist/card-catalog.mjs'

test('gallery includes every playable card with a distinct permanent number',()=>{
 const numbers=cardCatalog.map(e=>e.number)
 assert.equal(new Set(numbers).size,numbers.length)
 assert.equal(new Set(cardCatalog.map(e=>e.definition.id)).size,numbers.length)
 for(const c of cards)assert.ok(catalogEntry(c.id),c.id)
 assert.equal(catalogEntry('chihiro').number,274)
 assert.equal(catalogEntry('rosewood-berserker').number,273)
})
