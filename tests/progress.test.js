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
import {accessible,boost,unlock,level} from '../src/progress.js'
test('boost once daily, level or hearts route entry, no duplicate charges',()=>{
  const p=restore('{"races":5,"wallet":55}')
  assert.equal(accessible(p,'peach'),false)
  assert.ok(boost(p,3))
  assert.equal(boost(p,3),false)
  assert.equal(p.races,5)
  assert.equal(level(p),3)
  assert.ok(accessible(p,'peach'))
  assert.equal(unlock(p,'peach'),false)
  assert.ok(unlock(p,'aurora'))
  assert.equal(unlock(p,'aurora'),false)
  assert.equal(p.wallet,0)
  assert.ok(accessible(restore(JSON.stringify(p)),'aurora'))
})
test('daily tour needs three different finishes and pays once',()=>{
  const p=restore()
  const run=(track,d=1)=>complete(p,{track,hearts:0},d).events.includes('Date tour +25')
  assert.deepEqual(['beach','beach','heart','moon','moon','pass'].map(t=>run(t)),[false,false,false,true,false,false])
  assert.equal(run('moon',2),false)
  assert.deepEqual(p.tour,['moon'])
})
