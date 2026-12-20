import {test} from 'node:test'
import assert from 'node:assert/strict'
import {invitation} from '../src/invitations.js'
import {TRACK_IDS} from '../src/tracks.js'
import {stops} from '../src/christmas.js'
test('each date has two different invitations and each winter stop has its own line',()=>{
  const lines=TRACK_IDS.flatMap(id=>[invitation(id,0),invitation(id,1)])
  stops.forEach(([id],i)=>lines.push(invitation(id,0,i)))
  assert.ok(lines.every(Boolean))
  assert.equal(new Set(lines).size,lines.length)
})
