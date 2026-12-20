import * as THREE from 'three'

// Capture one overhead frame of the loaded world, then animate its presentation
// without rendering the entire circuit a second time on every phone frame.
export function raceTour(track,title,racers,scene,renderer){
  const box=document.querySelector('#flyover'),canvas=box.querySelector('canvas')
  const ctx=canvas.getContext('2d'),bounds=new THREE.Box3().setFromPoints(track.pts)
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3())
  const aspect=Math.min(1.8,Math.max(.8,innerWidth/(innerHeight*.64)))
  const h=Math.max((size.z+45)/.75,(size.x+45)/(.74*aspect)),w=h*aspect
  const camera=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,2000)
  camera.position.set(center.x,center.y+700,center.z)
  camera.up.set(0,0,-1);camera.lookAt(center)
  canvas.width=1200;canvas.height=Math.round(1200/aspect)
  const fog=scene.fog
  try{
    scene.fog=null
    renderer.render(scene,camera)
    ctx.drawImage(renderer.domElement,0,0,1200,canvas.height)
  }finally{scene.fog=fog}
  box.querySelector('strong').textContent=title
  box.querySelector('span').textContent=racers.map(r=>r.name+' · '+r.status).join('   ♥   ')
  racers.forEach(({index,name},i)=>{
    const point=track.pts[Math.max(0,index)%track.N].clone().project(camera)
    const x=600*(1+point.x),y=canvas.height*(1-point.y)/2
    const dy=i?1:-1,yy=y+dy*72
    ctx.fillStyle=ctx.strokeStyle=i?'#77ffe9':'#ff9ec0'
    ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,yy);ctx.stroke()
    ctx.beginPath();ctx.arc(x,y+dy*10,16,0,7);ctx.fill()
    ctx.beginPath();ctx.roundRect(x-95,yy-32,190,64,27);ctx.fill()
    ctx.fillStyle='#241630';ctx.font='900 44px system-ui';ctx.textAlign='center';ctx.fillText(name,x,yy+15)
  })
  box.hidden=false
  return new Promise(resolve=>{
    const skip=box.querySelector('button'),timer=setTimeout(done,4000)
    function done(){clearTimeout(timer);skip.onclick=null;box.hidden=true;resolve()}
    skip.onclick=done
  })
}
