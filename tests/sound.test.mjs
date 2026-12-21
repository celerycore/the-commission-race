import fs from 'node:fs'
import assert from 'node:assert/strict'
const src=fs.readFileSync('dist/sound.mjs','utf8')
const files=[...src.matchAll(/prepareSample\("([^"]+)"\)/g)].map(m=>m[1]+'.wav')
files.push('aelune-v4.wav')
for(const file of files){
 const bytes=fs.readFileSync('dist/'+file)
 assert.equal(bytes.toString('ascii',0,4),'RIFF')
 assert.equal(bytes.toString('ascii',8,12),'WAVE')
 assert(bytes.length>44)
}
console.log('Verified duel audio assets',files)

const ui=fs.readFileSync('dist/ui.mjs','utf8')
assert.ok(files.includes('ManaBoost.wav'))
assert.ok(ui.includes('playSampleEvents("ManaBoost", priorBoosts, totalBoosts(game))'))
assert.ok(ui.includes('playSampleEvents("ManaBoost", totalBoosts(game), totalBoosts(next))'))
assert.ok(!ui.includes('playSampleEvents("Cure",'))
