import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restore,planDate,complete} from '../src/progress.js'
import {TRACK_IDS} from '../src/tracks.js'
test('race preview and actual unlock agree, including new levels',()=>{
  const p=restore()
  let track='blossom'
  for(const expected of ['beach','moon','paris']){
    const preview=planDate(p,TRACK_IDS,track,true)
    complete(p,{track,hearts:1,rainbows:0},10)
    assert.deepEqual(planDate(p,TRACK_IDS,track),preview)
    assert.equal(preview.id,expected)
    assert.equal(preview.fresh,track!=='blossom')
    track=expected
  }
})
test('a completed passport cycles to a different unlocked date',()=>{
  const p=restore()
  p.visits=TRACK_IDS.slice()
  assert.equal(planDate(p,TRACK_IDS,'pass').id,'blossom')
})
