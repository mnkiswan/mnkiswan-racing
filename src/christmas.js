import * as T from 'three'
export const stops=[
 ['alps','Gingerbread Village','🏠',0xe76636],
 ['poland','Frozen Love Lake','⛄',0x28c5db],
 ['lanterns','Santa’s Toy Factory','🎁',0xf04462],
 ['aurora','Christmas Carnival','🎄',0x00bf97],
 ['dream','North Pole Castle','🏰',0x9960ed]
]
export function recordHit(run,now,count){
 run.combo=now-run.last<3500?Math.min(5,run.combo+1):1
 run.last=now
 run.best=Math.max(run.best,run.combo)
 run.broken+=count
 run.points+=count*10*run.combo
}
export function snowRun(scene,track,stage,particles){
 const group=new T.Group(), parts=[[],[],[],[],[]], targets=[]
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,9,7),cone=new T.ConeGeometry(.5,1,8)
 const red=0xe42b46,white=0xfffaff,gold=0xffc42e,green=0x008265,dark=0x301833,ginger=0xb45123
 const accent=stops[stage][3]
 function part(k,geo,color,x,y,z,w,h,d,roll=0){
   parts[k].push({geo,color,local:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,0,roll)),new T.Vector3(w,h,d))})
 }
 // A gingerbread cookie with icing on both faces, never a building in the lane.
 part(0,ball,ginger,0,1.84,0,1.25,1.25,.54)
 part(0,ball,ginger,0,1,0,.88,1.14,.48)
 for(const sign of [-1,1]){
   part(0,ball,ginger,sign*.58,1.17,0,.98,.39,.39,sign*.33)
   part(0,ball,ginger,sign*.33,.37,0,.46,1,.43,sign*.42)
   part(0,ball,white,sign*.21,1.94,0,.16,.16,.57)
 }
 part(0,ball,white,0,1.65,0,.39,.11,.56)
 part(0,ball,red,0,1.15,0,.21,.21,.52)
 part(0,ball,gold,0,.84,0,.18,.18,.51)
 // Snowman
 part(1,ball,white,0,.83,0,1.9,1.85,1.9)
 part(1,ball,white,0,2,0,1.38,1.38,1.38)
 part(1,cube,red,0,1.53,0,1.48,.27,1.43)
 part(1,cube,dark,0,2.67,0,1.65,.15,1.6)
 part(1,cube,dark,0,3,0,.97,.65,.94)
 for(const x of [-.23,.23])part(1,cube,dark,x,2.15,0,.14,.18,1.3)
 part(1,cube,0xff7925,0,1.94,0,.2,.18,1.8)
 // Wrapped chain bomb
 part(2,cube,accent,0,.83,0,1.65,1.65,1.65)
 part(2,cube,gold,0,.83,0,.34,1.7,1.7)
 part(2,cube,gold,0,.86,0,1.7,.3,1.7)
 for(const s of [-1,1])part(2,ball,gold,s*.33,1.81,0,.94,.44,.54,s*.53)
 for(let i=0;i<3;i++){
   part(3,cone,i===1?0x11b083:green,0,1.1+i*.76,0,2.55-i*.47,2,2.55-i*.47)
   part(3,ball,red,(i%2?-.5:.5),.54+i*.73,.56,.44,.44,.44)
 }
 part(3,cube,gold,0,3.61,0,.49,.49,.49,.78)
 for(let i=0;i<8;i++)part(4,cube,i%2?red:white,0,.2+i*.4,0,.5,.41,.5)
 part(4,ball,red,0,3.42,0,1.24,1.24,1.24)
 part(4,cube,white,0,3.4,0,1.27,.2,1.27)
 const rows=Math.max(16,Math.floor(track.length/37))
 for(let i=0;i<rows;i++){
   const mid=Math.floor((i+.71)/rows*track.N)
   for(let j=-1;j<=1;j++){
     const idx=(mid+Math.round(j*3*track.N/track.length)+track.N)%track.N
     const p=track.pts[idx],n=track.normals[idx],lane=j*4.35
     targets.push({x:p.x+n.x*lane,y:p.y,z:p.z+n.z*lane,angle:Math.atan2(-n.z,n.x),kind:j===0&&i%4===1?2:(i+stage+(j+1)*3)%5,row:i,slots:[]})
   }
 }
 const material=new T.MeshStandardMaterial({roughness:.8})
 const tmp=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0)
 for(const geo of [cube,ball,cone]){
   const entries=targets.flatMap(t=>parts[t.kind].filter(p=>p.geo===geo).map(p=>[t,p]))
   const mesh=new T.InstancedMesh(geo,material,entries.length)
   mesh.frustumCulled=false
   entries.forEach(([t,p],i)=>{
     mesh.setColorAt(i,new T.Color(p.color))
     t.slots.push({mesh,i,m:tmp.makeRotationY(t.angle).setPosition(t.x,t.y,t.z).clone().multiply(p.local)})
   })
   group.add(mesh)
 }
 // Pool the actual pieces so a gift chain never allocates new meshes mid-race.
 const shards=new T.InstancedMesh(cube,material,72),pool=[]
 shards.frustumCulled=false
 shards.count=0
 group.add(shards)
 const pose=new T.Object3D()
 function tick(dt){
   if(!pool.length)return
   let live=0
   for(const bit of pool){
     bit.age+=dt
     const {age,x,y,z,angle,color}=bit
     if(age>=.78)continue
     pose.position.set(x+Math.cos(angle)*age*6,y+age*(7-13*age),z+Math.sin(angle)*age*6)
     pose.rotation.set(7*age,angle+age*9,angle)
     pose.scale.setScalar(.52*(1-age/.78))
     pose.updateMatrix()
     shards.setMatrixAt(live,pose.matrix);shards.setColorAt(live,color)
     pool[live++]=bit
   }
   pool.length=shards.count=live
   shards.instanceMatrix.needsUpdate=true
   if(shards.instanceColor)shards.instanceColor.needsUpdate=true
 }
 scene.add(group)
 const run={points:0,broken:0,last:-Infinity,best:0,combo:0}
 let lap=-1
 function reset(number){
   lap=number
   for(const t of targets){
     t.gone=false
     for(const {mesh,i,m} of t.slots){mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true}
   }
 }
 reset(0)
 function smash(pos,now,number,radius=2.85){
   if(number>lap)reset(number)
   let count=0,chain=false
   function hit(t){
     if(t.gone)return
     t.gone=true;count++
     for(const {mesh,i} of t.slots){mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true}
     for(let i=0;i<15;i++)particles.emit(t.x,t.y+1.4,t.z,Math.random()*18-9,Math.random()*12,Math.random()*18-9,[red,white,gold,accent][i%4],.68,.66,i%5===0)
     for(let i=0;i<9&&pool.length<72;i++)pool.push({age:0,x:t.x,y:t.y+1.2,z:t.z,angle:i*.698,color:new T.Color(parts[t.kind][i%parts[t.kind].length].color)})
     if(t.kind===2){
       chain=true
       for(let i=t.row*3;i<t.row*3+3;i++)hit(targets[i])
     }
   }
   for(const t of targets)if(!t.gone&&Math.abs(pos.y-t.y)<5&&(pos.x-t.x)**2+(pos.z-t.z)**2<radius*radius)hit(t)
   if(count)recordHit(run,now,count)
   return {count,chain}
 }
 let closed=false
 return {run,smash,tick,dispose(){if(closed)return;closed=true;scene.remove(group);group.children.forEach(m=>m.dispose());for(const g of [cube,ball,cone,material])g.dispose()}}
}
