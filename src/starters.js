import * as T from 'three'

// The festival GLB bakes both officials and the arch into one indexed mesh.
// Partition triangles in arch-local space without changing shared asset buffers.
export function starters(arch){
  arch.updateMatrixWorld(true)
  const mesh=arch.getObjectByProperty('isMesh',true)
  const original=mesh.geometry,points=original.attributes.position
  const parts=[[],[],[]],v=new T.Vector3()
  const ids=original.index?.array??Array.from({length:points.count},(_,i)=>i)
  for(let i=0;i<ids.length;i+=3){
    const tri=[ids[i],ids[i+1],ids[i+2]]
    const inside=tri.every(j=>{
      v.fromBufferAttribute(points,j).applyMatrix4(mesh.matrixWorld)
      return Math.abs(v.x)<6.5&&v.y<5.8
    })
    parts[inside?(v.x<0?1:2):0].push(...tri)
  }
  function slice(indices){
    const g=original.clone();g.setIndex(indices);return g
  }
  mesh.geometry=slice(parts[0])
  const crew=[-1,1].map((side,k)=>{
    const root=new T.Group(),body=new T.Mesh(slice(parts[k+1]),mesh.material)
    body.applyMatrix4(mesh.matrixWorld);root.add(body)
    const pole=new T.Group()
    pole.position.set(side*3.1,2.4,3)
    const stick=new T.Mesh(new T.CylinderGeometry(.055,.055,3),new T.MeshBasicMaterial({color:0xfff3c4}))
    stick.position.y=1.4
    const flag=new T.Mesh(new T.BoxGeometry(2.15,1.36,.08),new T.MeshBasicMaterial({color:0x00ed69}))
    flag.position.set(-side*1.07,2.25,0)
    pole.add(stick,flag);root.add(pole);arch.add(root)
    return {root,pole,flag,side}
  })
  return elapsed=>{
    const t=Math.min(1,Math.max(0,elapsed/1.25))
    for(const {root,pole,flag,side} of crew){
      root.visible=t<1
      root.position.x=side*10*t*t*(3-2*t)
      root.position.y=.24*Math.abs(Math.sin(12*t))
      pole.rotation.z=side*(elapsed<0?.1:.85*Math.sin(elapsed*10))
      flag.visible=elapsed>=0
    }
  }
}
