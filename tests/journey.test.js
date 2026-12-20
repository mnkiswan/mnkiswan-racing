import test from 'node:test'
import assert from 'node:assert/strict'
import {milestone,restore,complete,boost,unlock} from '../src/progress.js'
test('next destination follows races, XP and early purchases without changing progress',()=>{
 const p=restore()
 assert.equal(milestone(p).id,'moon')
 complete(p,{hearts:20},4)
 assert.equal(milestone(p).left,1)
 complete(p,{hearts:5},4)
 assert.equal(milestone(p).id,'paris')
 assert.equal(unlock(p,'paris'),true)
 assert.equal(milestone(p).left,4)
 boost(p,4)
 assert.equal(milestone(p).left,3)
 assert.equal(milestone(restore(JSON.stringify(p))).left,3)
 p.races=20
 assert.equal(milestone(p),null)
})
