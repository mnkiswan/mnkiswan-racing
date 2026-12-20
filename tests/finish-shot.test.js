import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera,Fog} from 'three'
import {finishShot} from '../src/tour.js'
import {createAI} from '../src/ai.js'

const track={N:200,length:300,pts:[],tangents:[],normals:[]}
for(let i=0;i<track.N;i++){
  track.pts.push(new Vector3(0,0,-i*1.5))
  track.tangents.push(new Vector3(0,0,-1))
  track.normals.push(new Vector3(1,0,0))
}
test('finish pullback stays angled and restores the lens and fog',()=>{
  for(const aspect of [.45,1.8]){
    const camera=new PerspectiveCamera(62,aspect,.1,1500),fog=new Fog(0,100,500)
    const shot=finishShot(track,camera,fog)
    for(let i=0;i<=100;i++){
      shot.frame(i/100)
      assert.ok(camera.getWorldDirection(new Vector3()).y>-.72)
    }
    assert.ok(camera.position.distanceTo(shot.start)>120)
    shot.restore()
    assert.equal(camera.fov,62)
    assert.deepEqual([fog.near,fog.far],[100,500])
  }
})
test('AI saves boost for an open road, then backs off near the player',()=>{
  let boosts=0
  const driving={index:0,speed:25,boost:()=>boosts++}
  const ai=createAI({position:new Vector3(),rotation:{y:0}},track,driving)
  track.tangents[20].set(1,0,0)
  ai(-.2,30)
  assert.equal(boosts,0)
  track.tangents[20].set(0,0,-1)
  ai(-.2,30,1/30,false)
  assert.equal(boosts,0)
  ai(-.2,30);ai(-.2,30)
  assert.equal(boosts,1)
  assert.ok(driving.slipstream>0)
  ai(0,30)
  assert.equal(driving.slipstream,0)
})
