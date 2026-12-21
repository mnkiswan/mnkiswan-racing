import {test} from 'node:test'
import assert from 'node:assert/strict'
import {itinerary,newTour,power} from '../src/quick.js'
import {TRACK_IDS} from '../src/tracks.js'
import {createAI} from '../src/ai.js'

test('shared seed gives one of each route and each perk/rule combination',()=>{
  for(let i=0;i<100;i++){
    const levels=itinerary(i)
    assert.deepEqual(levels,itinerary(i))
    assert.deepEqual(new Set(levels.map(x=>x.id)),new Set(TRACK_IDS))
    assert.equal(new Set(levels.map(x=>x.rule+x.start)).size,15)
    assert.ok(levels.every((x,j)=>!j||x.rule!==levels[j-1].rule&&x.start!==levels[j-1].start))
  }
  assert.notDeepEqual(itinerary(0),itinerary(1))
})
test('a takeover only accepts a score that matches completed laps',()=>{
  assert.equal(newTour(4,7,{mnki:3,swan:4}).index,7)
  for(const score of [null,{mnki:2,swan:4},{mnki:8,swan:-1},{mnki:3.5,swan:3.5}])
    assert.equal(newTour(4,7,score),null)
  assert.equal(newTour(4,15,{mnki:8,swan:7}),null)
})
test('perks trigger once per milestone, even with many frames',()=>{
  let shields=0,flights=0
  const kart={driving:{protect(){shields++},fly(){flights++}},laps:{progress:()=>.6}}
  for(let i=0;i<120;i++)power({rule:'Fly at checkpoints',start:'Shield'},kart,i/60,0,false,()=>{})
  assert.deepEqual([shields,flights],[1,2])
})
test('rival eases off ahead of beginners and chases fast drivers',()=>{
  const t={x:0,z:-1,dot:()=>1}
  const track={N:100,length:200,pts:Array(100).fill(t),tangents:Array(100).fill(t),normals:Array(100).fill({x:1,z:0})}
  const car={position:{x:0,z:4},rotation:{y:0}}
  const drive={index:0,speed:19,boost(){}}
  const think=createAI(car,track,drive,.9,false,true)
  assert.ok(think(.1,3).down)
  for(let i=0;i<300;i++)think(-.1,32)
  assert.ok(think(-.1,32).up)
  assert.ok(drive.slipstream>0)
})
