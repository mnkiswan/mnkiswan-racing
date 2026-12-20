import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {recordHit,snowRun,stops} from '../src/christmas.js'
import {TRACKS} from '../src/tracks.js'
test('combo caps at five, then resets after a gap',()=>{
 const run={points:0,last:-Infinity,combo:0,broken:0,best:0}
 for(let i=0;i<6;i++)recordHit(run,i*1000,1)
 assert.equal(run.points,200)
 recordHit(run,9200,3)
 assert.deepEqual([run.points,run.broken,run.best,run.combo],[230,9,5,1])
})
test('each destination awards a gift row once per lap and releases its meshes',()=>{
 const scene=new T.Scene()
 const track={length:740,N:740,pts:Array.from({length:740},(_,z)=>({x:0,y:0,z})),normals:Array(740).fill({x:1,z:0})}
 stops.forEach(([key],stage)=>{
   assert(TRACKS[key])
   const game=snowRun(scene,track,stage,{emit(){}})
   const strike=lap=>game.smash({x:0,y:0,z:63},500,lap)
   assert.equal(strike(0).count,3)
   assert.equal(strike(0).count,0)
   game.tick(.1);game.tick(1)
   assert.equal(strike(1).count,3)
   game.dispose();assert.equal(scene.children.length,0)
 })
})
