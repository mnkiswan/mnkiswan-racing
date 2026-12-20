import {visit,journalKey} from './journal.js'
async function start(){
 await bridge.initialize()
 bridge.setGameLoadingProgress(5)
 const keys=['mnkiswan-steering-v1','mnkiswan-snow-v1','mnkiswan-dialogue-v1','mnkiswan-pair-v1','mnkiswan-love-v1','mnkiswan-racing-settings','mnkiswan-racing-best-wide','mnkiswan-public-ride',journalKey]
 const cache=new Map(), unavailable=new Set()
 const warn=()=>{document.querySelector('#save-warning').hidden=false}
 // Some hosts omit absent keys in multi-key responses. Read each independently.
 await Promise.all(keys.map(async key=>{
   for(let attempt=0;attempt<2;attempt++){
     try{
       const value=await bridge.storage.get(key)
       cache.set(key,value!=null&&typeof value==='object'?JSON.stringify(value):value)
       return
     }catch{await new Promise(resolve=>setTimeout(resolve,300))}
   }
   unavailable.add(key)
   warn()
 }))
 let writes=Promise.resolve()
 window.saves={
   getItem:key=>cache.get(key),
   setItem(key,value){
     cache.set(key,value)
     const result=writes.then(()=>{
       if(unavailable.has(key))throw Error('Cannot overwrite unread progress')
       return bridge.storage.set(key,value)
     })
     writes=result.catch(warn)
     return result
   }
 }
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
