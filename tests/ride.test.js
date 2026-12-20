import test from 'node:test'
import assert from 'node:assert/strict'
import {createLapCounter} from '../src/race.js'
import {ROAD_WIDTH} from '../src/track.js'
import {ITEMS} from '../src/romance.js'

test('live seat preserves checkpoints and rejects out-of-range route indices',()=>{
  const host=createLapCounter(100,2),guest=createLapCounter(100,2)
  for(let i=0;i<=168;i++)host.update(i%100)
  assert.equal(guest.restore(host.snapshot()),true)
  assert.deepEqual(guest.snapshot(),{lap:1,last:68,passed:[.25,.5]})
  assert.equal(guest.restore({...host.snapshot(),last:100}),false)
  for(let i=69;i<=100;i++)guest.update(i%100)
  assert.equal(guest.finished,true)
})
test('wide roads and no steering reversal pickup',()=>{
  assert.equal(ROAD_WIDTH,17)
  assert.ok(!('broken' in ITEMS))
})
