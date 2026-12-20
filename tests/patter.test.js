import test from 'node:test'
import assert from 'node:assert/strict'
import {exchanges,pick,conversation} from '../src/patter.js'
test('both racers speak, with 24 exchanges excluded even when a topic runs out',()=>{
 let history=[]
 for(let n=0;n<500;n++){
  const old=history.slice()
  const lines=pick(history,n%2?'close':'bump',()=>0)
  assert(!old.includes(history.at(-1)))
  assert.deepEqual(lines.map(l=>l[0]).sort(),['Mnki','Swan'])
  assert(history.length<=24)
 }
 assert.equal(Object.values(exchanges).flat().length,48)
})
test('saved lines stay out of the next race and the other speaker replies',()=>{
 let stored
 const saves={getItem:()=>stored,setItem:async(_,v)=>{stored=v}}
 const el={hidden:true,dataset:{},firstElementChild:{},lastElementChild:{}}
 for(let i=0;i<20;i++){
  const tick=conversation(el,saves)
  tick(4,'pass',false)
  const first=el.dataset.speaker
  tick(4,'pass',false)
  assert.notEqual(el.dataset.speaker,first)
  assert.equal(new Set(JSON.parse(stored)).size,i+1)
  tick(4,'pass',false)
  assert(el.hidden)
 }
})
