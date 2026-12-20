import * as T from 'three'
import {heartShape} from './romance.js'

export function charge(b,dt,close,turn,drift){
  b.cool=Math.max(0,b.cool-dt)
  if(b.cool)return false
  b.energy=Math.max(0,b.energy+dt*(close?(drift?4:turn?2:0.5):-1))
  if(b.energy<3)return false
  b.energy=0
  b.cool=6
  return true
}
export function makeRibbon(scene){
  const group=new T.Group(), color=new T.Color(), strips=[]
  scene.add(group)
  for(const width of [.09,.23,.48]){
    const geo=new T.PlaneGeometry(1,1,32,1)
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(66*3),3))
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:width===.09?1:width===.23?.42:.14,depthWrite:false,blending:width===.09?T.NormalBlending:T.AdditiveBlending}))
    mesh.frustumCulled=false
    group.add(mesh)
    strips.push({width,...geo.attributes})
  }
  const shape=new T.ShapeGeometry(heartShape(.64)),mat=new T.MeshBasicMaterial({color:0xff3166,side:T.DoubleSide})
  const drops=Array.from({length:12},()=>{
    const h=new T.Mesh(shape,mat)
    scene.add(h)
    return h
  })
  let cursor=0
  function clear(){group.visible=false;for(const h of drops)h.visible=false}
  clear()
  return {clear,drop(p){
    const h=drops[cursor++%drops.length]
    h.visible=true; h.position.copy(p);h.position.y+=1;h.life=9
  },frame(a,b,dist,now,rainbow,dt,target,linked=true){
    let count=0
    for(const h of drops)if(h.visible){
      h.rotation.y+=dt*3
      h.life-=dt
      if(h.position.distanceToSquared(target)<10){count++;h.visible=false}
      if(h.life<=0)h.visible=false
    }
    group.visible=linked&&dist<85
    if(!group.visible)return count
    const slack=Math.max(0,1-dist/22)
    for(const {position,color:c,width} of strips){
      for(let i=0;i<=32;i++){
        const t=i/32,w=Math.sin(Math.PI*t)
        const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
        const y=a.y+(b.y-a.y)*t+1.12+w*slack*(.7+.19*Math.sin(now*.006+t*9))
        position.setXYZ(i,x,y-width,z);position.setXYZ(i+33,x,y+width,z)
        color.setHSL(rainbow?(t+now*.00065)%1:.99-slack*(.04+t*.18),1,.54+slack*.17)
        for(const j of [i,i+33])c.setXYZ(j,color.r,color.g,color.b)
      }
      position.needsUpdate=c.needsUpdate=true
    }
    return count
  }}
}
