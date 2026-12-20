import test from 'node:test'
import assert from 'node:assert/strict'
import {TRACK_IDS} from '../src/tracks.js'
import {poster} from '../src/posters.js'
test('every destination has a distinct illustration',()=>{
 const art=TRACK_IDS.map(id=>poster(id))
 assert.equal(new Set(art).size,TRACK_IDS.length)
 for(const svg of art){
   assert.match(svg,/<svg/)
   assert.doesNotMatch(svg,/undefined|NaN/)
 }
})
