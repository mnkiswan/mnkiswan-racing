// Record game actions only. Do not include room codes, names, dates or notes.
export function trackEvent(name,fields={}){
  try{
    bridge.analytics?.send(name,{...fields,build_version:'1.10.0'})?.catch?.(()=>{})
  }catch{}
}
