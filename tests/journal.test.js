import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from '../src/journal.js'
test('reload restores last drive without inflating days or changing rewards',()=>{
 const j={...visit(null,13),track:'blossom',mode:'race'}
 const again=visit(JSON.stringify(j),13)
 assert.deepEqual(again,{...j,opens:2})
 assert.equal(visit(JSON.stringify(again),14).days,2)
})
