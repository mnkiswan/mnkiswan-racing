import test from 'node:test'
import assert from 'node:assert/strict'
import {intermission} from '../src/intermission.js'

test('first game is free, repeated requests share one break, next game waits for close',async()=>{
  const holds=[]
  let send,n=0
  const gate=intermission({isInterstitialSupported:true,on:(_,fn)=>send=fn,showInterstitial:()=>{n++}},'event',()=>{},v=>holds.push(v))
  await gate.next(true)
  assert.equal(n,0)
  gate.completed()
  const wait=gate.next(true)
  assert.equal(gate.next(true),wait)
  send('opened')
  assert.deepEqual(holds,[true])
  send('closed')
  await wait
  await gate.next(true)
  assert.equal(n,1)
  gate.completed()
  const next=gate.next(true)
  send('failed')
  await next
  assert.equal(n,2)
  assert.deepEqual(holds,[true,false,true,false])
})
test('ad-free players skip, errors never block a new countdown',async()=>{
  let n=0
  const gate=intermission({isInterstitialSupported:true,on(){},showInterstitial(){n++;throw Error()}},'event',()=>{},()=>{})
  gate.completed()
  await gate.next(false)
  assert.equal(n,0)
  gate.completed()
  await gate.next(true)
  assert.equal(n,1)
})
