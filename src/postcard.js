const $=s=>document.querySelector(s)
const dialog=$('#souvenir'),canvas=$('#print'),ctx=canvas.getContext('2d')
export function card(s,score,place,time){
  const title=s.bumps>=3?'Chaotic Soulmates':s.rainbows?'Rainbow Romantics':s.handTime>=3?'Hand in Hand':'Sunset Sweethearts'
  const stats=[place+'  ·  '+time,s.gameMode==='race'?'Love Race':score+'% compatibility • just for fun',s.handTime.toFixed(1)+'s hand in hand   /   '+s.bumps+' kart bumps',s.hearts+s.partnerHearts+' hearts collected   /   '+s.rainbows+' rainbows']
  const g=ctx.createLinearGradient(0,0,0,750)
  ;['#382057','#cb437a','#ffa275'].forEach((c,i)=>g.addColorStop(i/2,c))
  ctx.fillStyle=g;ctx.fillRect(0,0,900,750)
  ctx.textAlign='center'
  function line(t,y,size,c='#fff8e1'){
    ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui';ctx.fillText(t,450,y,810)
  }
  for(let i=0;i<60;i++){ctx.fillStyle='#fff7';ctx.fillRect(i*97%900,i*i*13%710,4,4)}
  ctx.fillStyle='#ffcc81';ctx.beginPath();ctx.arc(450,775,180,0,7);ctx.fill()
  line('MNKI  ♥  SWAN'+(s.kind==='cpu'?'   •   CPU':''),92,35)
  line(title,191,70)
  ctx.fillStyle='#fff8ed';ctx.beginPath();ctx.roundRect(54,240,792,315,40);ctx.fill()
  stats.forEach((v,i)=>line(v,310+i*64,34,i===1?'#ce285d':'#52264b'))
  line('MNKISWAN   /   A LOVE RACE',678,33,'#442045')
  $('#souvenir').showModal()
  $('#snapshot').src=canvas.toDataURL()
  async function send(challenge){
    const text=(challenge?'Your turn! Can you beat our heart count? ':'')+'MNKI ♥ SWAN '+(s.kind==='cpu'?'(CPU) ':'')+title+' · '+stats.join(' · ')+' https://playgama.ai/play/gw47elqfgqvv6p'
    $('#copy-card').value=text
    try{
      const file=new File([await new Promise(resolve=>canvas.toBlob(resolve))],'our-date.png',{type:'image/png'})
      if(navigator.share)await navigator.share(navigator.canShare?.({files:[file]})?{text,files:[file]}:{text})
      else {await navigator.clipboard.writeText(text);$('#card-help').textContent='Copied! Hold the picture to save it.'}
    }catch(e){if(e.name!=='AbortError'){$('#copy-card').select();$('#card-help').textContent='Copy the selected text or hold the image.'}}
  }
  $('#copy-card').value=title+' · '+stats.join(' · ')
  $('#card-help').textContent='Hold the picture to save it.'
  $('#send-card').onclick=()=>send(false)
  $('#challenge').onclick=()=>send(true)
}
