// Bridge has one room per browser. Serialize transitions so a cancelled join
// cannot remove a newer session when its promise eventually settles.
let pending = Promise.resolve()
export function createNet({onOpen,onMessage,onClose}, mp=bridge.multiplayer) {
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
  function connect(code) {
    host=!code
    pending=pending.then(async()=>{
      if(!active)return
      listen('PLAYER_LEFT',()=>end('Your partner left the room.'))
      listen('ROOM_LEFT',()=>end('Connection lost. Please open a new room.',false))
      listen('MESSAGE_RECEIVED',({type,data})=>{
        if(!active || type!=='date-v1' || !data || typeof data.t!=='string') return
        if(host && data.t==='hello' && !paired) {
          paired=true
          mp.setRoomOpen(false)
          onOpen()
        } else if(data.t!=='hello') onMessage(data)
      })
      const id=host ? await mp.createRoom({maxPlayers:2}) : await mp.joinRoom(code)
      if(!active){await mp.leaveRoom();return}
      entered=true
      if(!host)send({t:'hello'})
      return id
    }).catch(e=>end(e.code==='MULTIPLAYER_ROOM_FULL'?'Room full.':host?'Could not open a room. Try again.':'Could not join. Check the code and try again.'))
    return pending
  }
  return {host:()=>connect(),join:connect,send,close}
}
