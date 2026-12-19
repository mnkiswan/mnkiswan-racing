import test from 'node:test'
import assert from 'node:assert/strict'
import {restore,claim,complete,equip} from '../src/progress.js'
test('a gift survives reload, repeats after seven days, resets after missed dates',()=>{
  let p=restore()
  for(let d=1;d<=7;d++){
    assert.ok(claim(p,d)>0)
    p=restore(JSON.stringify(p))
    assert.equal(claim(p,d),0)
  }
  assert.equal(claim(p,8),5)
  assert.equal(claim(p,9),8)
  assert.equal(claim(p,11),5)
})
test('cosmetics cannot overdraw, and re-equipping is free',()=>{
  const p=restore()
  assert.equal(equip(p,'mint'),false)
  p.wallet=15
  assert.ok(equip(p,'mint')&&equip(p,'classic')&&equip(p,'mint'))
  assert.equal(p.wallet,0)
})
test('daily, anniversary and first milestones pay once',()=>{
  const p=restore(), r={together:true,hearts:7,hands:true,anniversary:true,online:true}
  assert.equal(complete(p,r,7).bonus,15+25+15)
  assert.equal(complete(p,r,7).bonus,0)
  assert.equal(p.wallet,79)
  assert.equal(p.races,2)
  assert.equal(complete(p,r,8).bonus,40)
})
