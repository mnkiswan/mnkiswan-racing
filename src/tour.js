// Draw the actual circuit and both finish positions before the podium scene.
export function raceTour(track,title,racers){
  const box=document.querySelector('#flyover'),ctx=box.querySelector('canvas').getContext('2d')
  box.hidden=false
  box.querySelector('strong').textContent=title
  box.querySelector('span').textContent=racers.map(r=>r.name+' · '+r.status).join('    ♥    ')
  const xs=track.pts.map(p=>p.x),zs=track.pts.map(p=>p.z)
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
  const s=Math.min(734/w,438/h)
  const pts=track.pts.map(p=>[480+(p.x-x-w/2)*s,300+(p.z-z-h/2)*s])
  const path=new Path2D()
  pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))
  path.closePath()
  const grad=ctx.createLinearGradient(120,0,850,600)
  grad.addColorStop(0,'#70ffed');grad.addColorStop(.52,'#ffe687');grad.addColorStop(1,'#ff6499')
  const start=performance.now()
  return new Promise(resolve=>{
    let frame
    const skip=box.querySelector('button')
    function done(){cancelAnimationFrame(frame);skip.onclick=null;box.hidden=true;resolve()}
    skip.onclick=done
    function paint(now){
      ctx.clearRect(0,0,960,600)
      ctx.lineJoin=ctx.lineCap='round'
      for(const [size,col] of [[31,'#180f2b'],[23,grad],[14,'#473861']]){
        ctx.lineWidth=size;ctx.strokeStyle=col;ctx.stroke(path)
      }
      const step=Math.floor(pts.length*Math.min(1,(now-start)/1600))
      ctx.lineWidth=5;ctx.strokeStyle='#fffdda';ctx.beginPath()
      for(let i=0;i<=step;i++)ctx.lineTo(...pts[i%pts.length])
      ctx.stroke()
      racers.forEach(({name,index},i)=>{
        const [x,y]=pts[Math.max(0,index)%pts.length]
        const yy=y+(i?48:-48)
        ctx.fillStyle=ctx.strokeStyle=i?'#83ffed':'#ff96bf'
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,yy);ctx.stroke()
        ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill()
        ctx.beginPath();ctx.roundRect(x-73,yy-25,146,50,21);ctx.fill()
        ctx.fillStyle='#231132';ctx.textAlign='center';ctx.font='900 34px system-ui';ctx.fillText(name,x,yy+12)
      })
      if(now-start>=3000)done()
      else frame=requestAnimationFrame(paint)
    }
    frame=requestAnimationFrame(paint)
  })
}
