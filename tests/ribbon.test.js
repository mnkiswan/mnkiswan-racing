import test from 'node:test'
import assert from 'node:assert/strict'
import {charge} from '../src/ribbon.js'
import {rollItem} from '../src/romance.js'
import {restore,complete,accessible,unlock} from '../src/progress.js'
test('sync fills faster on turns and has a cooldown',()=>{
 const b={energy:0,cool:0}
 for(let i=0;i<10;i++)charge(b,.05,true,true,false)
 assert.ok(Math.abs(b.energy-1)<.001)
 for(let i=0;i<25;i++)charge(b,.05,false,false,false)
 assert.equal(b.energy,0)
 assert.equal(charge(b,.75,true,true,true),true)
 assert.equal(charge(b,.75,true,true,true),false)
})
test('coop boxes only help and competitive boxes stay separate',()=>{
 for(let i=0;i<500;i++){
   assert.ok(['smooch','shield','magnet','wings','roses'].includes(rollItem(true,'ribbon')))
   assert.ok(['cupid','hug','petals','kiss','broken'].includes(rollItem(false,'race')))
 }
})
test('rainbow pays once per day, travel survives reload',()=>{
 let p=restore()
 const race={rainbows:1,hearts:0,together:true}
 for(let i=0;i<2;i++){
   assert.equal(complete(p,race,32).events.includes('Daily rainbow +10'),!i)
   p=restore(JSON.stringify(p))
 }
 assert.equal(accessible(p,'paris'),false)
 assert.equal(unlock(p,'paris'),true)
 assert.equal(accessible(restore(JSON.stringify(p)),'paris'),true)
})
test('Together boxes only give kisses and roses',()=>{
  for(let i=0;i<100;i++)assert.ok(['roses','smooch'].includes(rollItem(false,'together')))
})
