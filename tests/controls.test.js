import test from 'node:test'
import assert from 'node:assert/strict'
import {createControls} from '../src/controls.js'

test('opposing inputs, pause, tilt, multi-touch and lost focus',()=>{
  const win = new EventTarget()
  const zone = Object.assign(new EventTarget(), {
    getBoundingClientRect:()=>({left:0,width:200}),
    contains:()=>false
  })
  const rear = Object.assign(new EventTarget(), {dataset:{touch:'rear'},classList:{toggle(){}}})
  globalThis.document = Object.assign(new EventTarget(),{querySelector:()=>zone,querySelectorAll:()=>[rear]})
  globalThis.addEventListener = win.addEventListener.bind(win)
  const input=createControls()
  const fire=(target,type,data)=>target.dispatchEvent(Object.assign(new Event(type),data))
  const key=(code,down=true)=>fire(win,down?'keydown':'keyup',{code})
  key('KeyB');key('KeyB',false)
  assert.equal(input.turbo,true)
  input.reset();assert.equal(input.turbo,false)
  key('ArrowLeft')
  key('ArrowRight')
  assert.equal(input.sampleTurn(),-1)
  key('ArrowRight',false)
  assert.equal(input.sampleTurn(),1)
  input.reset()
  assert.equal(input.axis,null)
  assert.equal(typeof input.setTilt,'function')
  key('KeyD');key('KeyD',false)
  assert.equal(input.sampleTurn(),-1)
  assert.equal(input.sampleTurn(),0)
  input.axis=.3
  fire(zone,'pointerdown',{pointerId:2,button:0,clientX:40})
  assert.equal(input.sampleTurn(),1)
  fire(zone,'pointerdown',{pointerId:3,button:0,clientX:155})
  fire(rear,'pointerdown',{pointerId:4,button:0})
  assert.equal(input.sampleTurn(),-1)
  assert.equal(input.rear,true)
  fire(win,'pointerup',{pointerId:3})
  assert.equal(input.sampleTurn(),1)
  fire(win,'pointermove',{pointerId:2,clientX:140})
  assert.equal(input.sampleTurn(),-1)
  fire(win,'pointercancel',{pointerId:2})
  assert.equal(input.sampleTurn(),.3)
  fire(win,'blur',{})
  assert.equal(input.sampleTurn(),0)
  assert.equal(input.rear,false)
})

import {boostTrail} from '../src/driving.js'
test('hearts require a moving kart with a live boost or slipstream speed bonus',()=>{
 assert.equal(boostTrail({},34),false)
 assert.equal(boostTrail({boosting:true},0),false)
 assert.equal(boostTrail({boosting:true},28),true)
 assert.equal(boostTrail({speedUp:true},38),true)
 assert.equal(boostTrail({boosting:false},43),false)
})
