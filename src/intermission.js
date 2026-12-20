// One opportunity per completed race. The Bridge owns the ad interval.
export function intermission(ad,event,report,hold){
  let due=false,flight,finish
  ad.on(event,state=>{
    if(!finish)return
    if(state==='opened')report('interstitial_opened')
    if(state==='failed'||state==='closed')finish(state)
  })
  return {
    completed(){due=true},
    next(eligible){
      if(flight)return flight
      if(!due)return Promise.resolve()
      due=false
      if(!eligible||!ad.isInterstitialSupported)return Promise.resolve()
      let resume
      const wait=flight=new Promise(resolve=>{resume=resolve})
      hold(true)
      const end=state=>{
        if(finish!==end)return
        clearTimeout(timeout)
        finish=flight=null
        hold(false)
        report('interstitial_'+state)
        resume()
      }
      finish=end
      const timeout=setTimeout(()=>{
        if(ad.interstitialState!=='opened')end('timeout')
      },15000)
      report('interstitial_requested')
      try{ad.showInterstitial('level_completed')?.catch?.(()=>end('failed'))}
      catch{end('failed')}
      return wait
    }
  }
}
