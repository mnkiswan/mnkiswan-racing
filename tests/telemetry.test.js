import test from 'node:test'
import assert from 'node:assert/strict'
import {progression,frameSampler} from '../src/events.js'
import {roadClear} from '../src/track.js'
import {TRACKS} from '../src/tracks.js'

test('no carousel assets and no landmarks across a hairpin or closing edge',()=>{
 for(const def of Object.values(TRACKS))for(const [asset] of def.landmarks)assert(!asset.includes('carousel'))
 const path=[{x:0,z:0},{x:0,z:100},{x:25,z:100},{x:25,z:0}]
 assert(!roadClear(path,26,50,5));assert(!roadClear(path,13,1,1))
 assert(roadClear(path,52,50,5))
})
test('attempts distinguish restart, loss, early exit, delayed duel and win without duplicates',()=>{
 const events=[]
 const f=progression((name,data)=>events.push({name,...data}))
 f.begin({},true);f.begin({},true);f.go();f.go();f.steer();f.steer()
 f.checkpoint(.27);f.checkpoint(.26);f.recovery('cpu',1,6);f.recovery('cpu',1,7)
 f.finish('loss','finish_order');f.finish('loss','finish_order')
 f.begin({},false);f.go();f.close('end_early');f.close('menu')
 f.begin({},false);f.go();f.finish('pending');f.finish('win','duel_score');f.close('menu')
 assert.deepEqual(events.filter(e=>e.name.startsWith('level')).map(e=>e.name),['level_abandoned','level_started','level_checkpoint','level_failed','level_started','level_abandoned','level_started','level_won'])
 assert.deepEqual(events.filter(e=>e.name==='level_abandoned').map(e=>e.reason),['restart','end_early'])
 for(const n of ['tutorial_completed','tutorial_abandoned','kart_recovered'])assert.equal(events.filter(e=>e.name===n).length,1)
})
test('30 active seconds exclude background gaps and reset slow frame counts',()=>{
 const data=[],frame=frameSampler((name,event)=>data.push(event))
 for(let i=0;i<=1000;i++)frame(i*20,true)
 frame(21000,false);frame(70000,true)
 for(let i=0;i<=1940;i++)frame(71200+i*20,true)
 assert.equal(data.length,2)
 assert.equal(data[0].window_ms,80000)
 assert.equal(data[0].active_ms,30000)
 assert.equal(data[0].frames_over_1000ms,1)
 assert.equal(data[1].frames_over_50ms,0)
 assert.equal(data[1].fps_p10,50)
})
