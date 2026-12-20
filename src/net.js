// Bridge has one room per browser. Serialize transitions so a cancelled join
// cannot remove a newer session when its promise eventually settles.
let pending = Promise.resolve()
export function createNet({onOpen,onMessage,onClose,matchRole,alias}, mp=bridge.multiplayer) {
  const events=bridge.EVENT_NAME
  let active=true, entered=false, paired=false, host=false
  const listeners=[]
  function listen(key,fn) {
    const event=events['MULTIPLAYER_'+key]
    mp.on(event,fn)
    listeners.push(()=>mp.off(event,fn))
  }
  function close(leave=true) {
    if(!active) return
    active=false
    for(const remove of listeners) remove()
    if(entered && leave) pending=pending.then(()=>mp.leaveRoom()).catch(console.warn)
  }
  function end(text,leave=true) {
    if(!active) return
    close(leave)
    onClose(text)
  }
  function send(packet) {
    if(active && entered) mp.send('date-v1',packet)
  }
  function connect(code,match,region,listing) {
    host=!code
    pending=pending.then(async()=>{
      if(!active)return
      listen('PLAYER_LEFT',()=>end('Your partner left the room.'))
      listen('ROOM_LEFT',()=>end('Connection lost. Please open a new room.',false))
      listen('MESSAGE_RECEIVED',({type,data})=>{
        if(!active || type!=='date-v1' || !data || typeof data.t!=='string') return
        if(host && data.t==='hello' && !paired) {
          if(match && data.pair!==match){end('Could not confirm this partner.');return}
          paired=true
          mp.setRoomOpen(false)
          onOpen(data.name)
        } else if(data.t!=='hello'&&(!host||paired)) onMessage(data)
      })
      let id
      if(match){
        // Only a client with this exact random filter can find our waiting room.
        if(region)await mp.setRegion(region)
        if(!active)return
        id=await mp.joinOrCreateRoom({maxPlayers:2,filter:{dateV1:match}})
        host=mp.isHost
      } else id=host ? await mp.createRoom({maxPlayers:2,...(listing?{isVisible:true,filter:{namedRace:1},properties:{...listing,inviteOnly:true}}:{})}) : await mp.joinRoom(code)
      if(!active){await mp.leaveRoom();return}
      entered=true
      if(listing)mp.setRoomProperties({joinCode:id})
      if(match)matchRole(host)
      if(!host)send(match?{t:'hello',pair:match}:{t:'hello',name:alias})
      return id
    }).catch(e=>end(e.code==='MULTIPLAYER_ROOM_FULL'?'Room full.':host?'Playgama could not open the room. Check your connection and retry. '+(e?.code||''):'Could not join. Check the code and try again.'))
    return pending
  }
  return {host:listing=>connect(null,null,null,listing),join:connect,reconnect:(id,region)=>connect(null,id,region),send,close}
}

// Bridge uses one selected region per browser. Serialize scans with room changes.
export function browseRooms(active,append,mp=bridge.multiplayer,local=false){
  const scan=pending.then(async()=>{
    if(!active())return
    const regions=local?[]:await mp.getRegions()
    const home=mp.region
    let successes=0
    try{
      for(const region of new Set([home,...regions])){
        if(!active())return
        if(!region)continue
        try{
          if(mp.region!==region)await mp.setRegion(region)
          const rooms=await mp.getRooms({filter:{namedRace:1},maxPlayers:2,limit:50})
          if(active())append(rooms)
          successes++
        }catch{}
      }
    }finally{
      if(home&&mp.region!==home)await mp.setRegion(home)
    }
    if(!successes)throw Error('Room list unavailable')
  })
  pending=scan.catch(()=>{})
  return scan
}
