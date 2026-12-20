// Record game actions only. Do not include room codes, names, dates or notes.
export function trackEvent(name,fields={}){
  try{
    bridge.analytics?.send(name,{...fields,build_version:'1.14.6'})?.catch?.(()=>{})
  }catch{}
}

// One attempt per countdown. A finish without a decided online result waits for
// the peer. Do not turn a missing reply into a loss or a second completion.
export function progression(send=trackEvent){
  let step=null,stage='idle',learning=false,quarter=0,recovered
  function event(name,extra={}){send(name,{...step,...extra})}
  function close(reason){
    if(stage==='idle')return
    if(learning)event('tutorial_abandoned',{reason})
    event(stage==='pending'?'level_unresolved':'level_abandoned',{reason,phase:stage,quarter})
    stage='idle'; learning=false
  }
  return {
    begin(fields,tutorial){
      close('restart')
      step=fields;stage='countdown';learning=tutorial;quarter=0;recovered=new Set()
      event('race_started')
      if(learning)event('tutorial_started')
    },
    go(){
      if(stage!=='countdown')return
      stage='driving';event('level_started')
    },
    steer(){
      if(learning&&stage==='driving'){
        learning=false;event('tutorial_completed');return true
      }
      return false
    },
    checkpoint(progress){
      if(stage!=='driving')return
      const next=Math.min(3,Math.floor(progress*4))
      if(next>quarter){quarter=next;event('level_checkpoint',{quarter})}
    },
    recovery(actor,lap,section){
      if(stage!=='driving'||recovered.has(actor))return
      recovered.add(actor)
      event('kart_recovered',{actor,lap,section})
    },
    finish(outcome,reason){
      if(stage!=='driving'&&stage!=='pending')return
      if(learning){event('tutorial_abandoned',{reason:'no_steering'});learning=false}
      if(outcome==='pending'){stage='pending';return}
      event(outcome==='loss'?'level_failed':outcome==='win'?'level_won':'level_completed',{outcome,reason})
      stage='idle'
    },
    close
  }
}

export function frameSampler(send=trackEvent){
  let last=null,start=null,active=0,frames=[]
  const round=x=>Math.round(x*100)/100
  return function sample(now,playing){
    if(!playing){last=null;return}
    if(last===null){last=now;start??=now;return}
    const dt=now-last;last=now
    if(dt<=0)return
    frames.push(dt);active+=dt
    if(active<30000)return
    frames.sort((a,b)=>a-b)
    const quantile=p=>round(frames[Math.ceil(p*frames.length)-1])
    const data={target_fps:60,window_ms:Math.round(now-start),active_ms:Math.round(active),frame_count:frames.length,
      fps_avg:round(1000*frames.length/active),fps_p10:round(1000/frames[frames.length-Math.ceil(.1*frames.length)]),
      frame_time_p50_ms:quantile(.5),frame_time_p95_ms:quantile(.95),frame_time_p99_ms:quantile(.99),frame_time_max_ms:quantile(1)}
    for(const threshold of [50,100,250,500,1000])data['frames_over_'+threshold+'ms']=frames.filter(ms=>ms>threshold).length
    send('performance_sample',data)
    start=now;active=0;frames=[]
  }
}
