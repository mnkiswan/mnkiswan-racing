import * as THREE from 'three'
import {trailColor} from './rewards.js'
const box=new THREE.BoxGeometry(1,1,1)
const gem=new THREE.OctahedronGeometry(.13)
const ring=new THREE.TorusGeometry(.24,.035,8,24)
const materials=new Map()
function enamel(style){
  if(!materials.has(style)){
    const color=trailColor(style)
    materials.set(style,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.45,metalness:.33,roughness:.3}))
  }
  return materials.get(style)
}
function attach(parent,geometry,style,x,y,z){
  const mesh=new THREE.Mesh(geometry,enamel(style))
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
export function dress(car,style){
  car.userData.trim?.removeFromParent()
  if(style==='classic')return
  const trim=new THREE.Group()
  car.userData.body.add(trim)
  car.userData.trim=trim
  attach(trim,box,style,0,1.05,1.57).scale.set(2.02,.09,.32)
  for(const sign of [-1,1]){
    attach(trim,box,style,sign*.66,.81,1.48).scale.set(.09,.48,.12)
    attach(trim,box,style,sign*.98,.42,0).scale.set(.095,.09,2.25)
    attach(trim,gem,style,sign*.93,1.18,1.57)
    if(['orchid','aurora','pearl'].includes(style)){
      for(let i=0;i<3;i++){
        const wing=attach(trim,gem,style,sign*(.97+i*.13),1.28+i*.07,1.56)
        wing.scale.set(.64,1.9-i*.3,.6);wing.rotation.z=-sign*(.45+i*.25)
      }
    }
    if(style==='ruby'||style==='comet'){
      for(let i=0;i<3;i++){
        const fin=attach(trim,gem,style,sign*(.29+i*.28),1.22+.11*i,1.56)
        fin.scale.set(.75,i===1?2.5:1.6,.75)
        fin.rotation.z=sign*(style==='comet'?-1.05:-.22)
      }
    }
    if(style==='dawn')attach(trim,ring,style,sign*.64,1.46,1.57).scale.setScalar(1.45)
    if(style==='pearl')attach(trim,ring,style,sign*.64,1.4,1.57)
    if(style==='wedding')attach(trim,ring,style,sign*.16,1.34,1.6)
  }
}
export function accessories(model,style,id){
  if(style==='classic')return
  const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
  const mount=new THREE.Group()
  model.add(mount)
  mount.scale.set(1/model.scale.x,1/model.scale.y,1/model.scale.z)
  const height=size.y+.06
  const bowHeight=height*(id==="mnki"?.50:.46)
  for(const dir of [-1,1]){
    const ribbon=attach(mount,gem,style,.12*dir,bowHeight,.29)
    ribbon.scale.set(1.3,.86,.52);ribbon.rotation.z=dir*.18
  }
  attach(mount,gem,style,0,bowHeight,.32).scale.setScalar(.56)
  attach(mount,ring,style,0,height,0).rotation.x=Math.PI/2
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5
    attach(mount,gem,style,.23*Math.sin(angle),height+.08,.23*Math.cos(angle)).scale.set(.48,i===0?1.1:.65,.48)
  }
}
