import * as THREE from 'three'

const ease=t=>t*t*(3-2*t)
const clamp=t=>Math.max(0,Math.min(1,t))
const up=new THREE.Vector3(0,1,0)

// A continuous dolly and crane shot. The finish straight stays in frame while
// the lens opens toward the inside of the circuit, never pointing straight down.
export function finishShot(track,camera,fog){
  const i=Math.round(10*track.N/track.length)
  const start=track.pts[i],forward=track.tangents[i].clone().setY(0).normalize()
  const center=new THREE.Box3().setFromPoints(track.pts).getCenter(new THREE.Vector3())
  const side=forward.clone().cross(up)
  const turn=center.clone().sub(start).dot(side)>0?1:-1
  const near=fog?.near,far=fog?.far,fov=camera.fov
  const aim=new THREE.Vector3(),offset=new THREE.Vector3()
  return {
    start,forward,
    frame(t){
      const sweep=ease(clamp(t)),lift=ease(clamp((t-.12)/.88))
      const distance=Math.max(5,3.75/camera.aspect)-3*(1-t)**4+sweep*7+lift*lift*120
      offset.copy(forward).applyAxisAngle(up,turn*(-.26+.38*sweep+.88*lift*lift))
      camera.position.copy(start).addScaledVector(offset,distance)
      camera.position.y+=1.9+3*sweep+lift*lift*63
      aim.copy(start).addScaledVector(forward,-4*(1-t)**4).lerp(center,.11*lift*lift)
      aim.y=start.y+1.38+lift*lift*5
      camera.lookAt(aim)
      camera.fov=48+12*sweep
      camera.updateProjectionMatrix()
      if(fog){fog.near=near+lift*76;fog.far=far+lift*265}
    },
    restore(){
      camera.fov=fov;camera.updateProjectionMatrix()
      if(fog){fog.near=near;fog.far=far}
    }
  }
}

export function raceTour(track,camera,scene,kart){
  const box=document.querySelector('#flyover'),skip=box.querySelector('button')
  const shot=finishShot(track,camera,scene.fog)
  // Stage the winning kart beyond the arch, even if its last network snapshot
  // was from before it crossed the line. Leave the actual race state untouched.
  const pos=kart.position.clone(),rot=kart.rotation.clone(),visible=kart.visible
  kart.visible=true
  kart.rotation.set(0,Math.atan2(-shot.forward.x,-shot.forward.z),0)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let elapsed=0,resolve
  const done=new Promise(r=>{resolve=r})
  const timer=setTimeout(end,2600)
  function end(){
    clearTimeout(timer)
    if(!resolve)return
    skip.onclick=null
    box.hidden=true
    kart.position.copy(pos);kart.rotation.copy(rot);kart.visible=visible
    shot.restore()
    resolve();resolve=null
  }
  function update(dt){
    if(!resolve)return
    elapsed+=dt
    const t=clamp(elapsed/(reduced ? .8 : 2.3))
    kart.position.copy(shot.start).addScaledVector(shot.forward,reduced?0:-4*(1-t)**4)
    shot.frame(reduced ? .08 : t)
    if(t>=1)end()
  }
  skip.onclick=end
  box.hidden=false
  update(0)
  return {update,done,end}
}
