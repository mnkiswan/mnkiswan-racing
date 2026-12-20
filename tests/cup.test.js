import test from 'node:test'
import assert from 'node:assert/strict'
import {racer,points,record} from '../src/cup.js'
test('solo points reward completed runs, cap repeat actions and ignore wallet',()=>{
 const s={hearts:6,boxes:10,drifts:10,laps:1,cupDay:0,wallet:900}
 assert.equal(points(s),250)
 assert.equal(points(s,true,true),525)
 const p={}
 assert.equal(record(p,s,true).record,true)
 assert.equal(record(p,s,false).record,false)
 assert.equal(p.total,975)
 assert.equal(p.best,525)
})
test('nickname retains international letters and removes markup',()=>{
 assert.equal(racer('  Luna✨ ★ '),'Luna')
 assert.equal(racer(' Łucja सखी '),'Łucja सखी')
 assert.equal(racer('<>&'),'')
})
