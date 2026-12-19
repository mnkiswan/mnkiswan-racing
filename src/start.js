import {visit,journalKey} from './journal.js'
async function start(){
 await bridge.initialize()
 bridge.setGameLoadingProgress(5)
 const keys=['mnkiswan-pair-v1','mnkiswan-love-v1','mnkiswan-racing-settings','mnkiswan-racing-best',journalKey]
 let values
 for(let attempt=0;attempt<3;attempt++){
   try{
     values=await bridge.storage.get(keys)
     if(Array.isArray(values)&&values.length===keys.length)break
   }catch{}
   await new Promise(resolve=>setTimeout(resolve,400))
 }
 if(!Array.isArray(values)||values.length!==keys.length)throw Error('Unable to load saves')
 let writes=Promise.resolve()
 const cache=new Map(keys.map((k,i)=>[k,typeof values[i]==="object" && values[i]!==null?JSON.stringify(values[i]):values[i]]))
 window.saves={getItem:k=>cache.get(k),setItem(k,v){cache.set(k,v);const result=writes.then(()=>bridge.storage.set(k,v));writes=result.catch(error=>{console.warn(error);document.querySelector("#save-warning").hidden=false});return result}}
 // A visit advances the date book even before a race or a gift claim.
 const journal=visit(cache.get(journalKey),Math.floor(Date.now()/86400000))
 window.saves.setItem(journalKey,JSON.stringify(journal)).catch(()=>{})
 window.lang=bridge.platform.language
 window.hostPaused=false
 window.hostAudio=bridge.platform.isAudioEnabled!==false
 const update=()=>window.dispatchEvent(new Event('hostchange'))
 bridge.platform.on(bridge.EVENT_NAME.PAUSE_STATE_CHANGED,v=>{window.hostPaused=v;update()})
 bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED,v=>{window.hostAudio=v;update()})
 document.addEventListener('visibilitychange',update)
 bridge.setGameLoadingProgress(20)
 await import('./main.js')
 update()
}
start().catch(e=>{console.error(e);document.body.innerText='Loading failed. Please reload.'})
