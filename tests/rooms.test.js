import test from 'node:test'
import assert from 'node:assert/strict'
import {browseRooms,createNet} from '../src/net.js'

test('scan visits other regions and restores home',async()=>{
  const mp={region:'eu',getRegions:async()=>['eu','us'],setRegion:async id=>{mp.region=id},
    getRooms:async options=>{
      assert.deepEqual(options.filter,{namedRace:1})
      return [mp.region]
    }}
  const found=[]
  await browseRooms(()=>true,r=>found.push(...r),mp)
  assert.deepEqual(found,['eu','us'])
  assert.equal(mp.region,'eu')
})
test('only named hosts create listed rooms',async()=>{
  globalThis.bridge={EVENT_NAME:{}}
  const requests=[]
  const mp={setRoomProperties(data){assert.equal(data.joinCode,'ABCDE123')},on(){},off(){},leaveRoom(){},createRoom:async o=>{requests.push(o);return 'ABCDE123'}}
  const listing={name:'Swan',track:'beach',mode:'race'}
  for(const info of [undefined,listing]){
    const net=createNet({},mp)
    await net.host(info)
    net.close()
  }
  assert.deepEqual(requests,[{maxPlayers:2},{maxPlayers:2,isVisible:true,filter:{namedRace:1},properties:{...listing,inviteOnly:true}}])
})

test('presence scans stay in the current region while waiting for invitations',async()=>{
  const mp={region:'eu',getRooms:async()=>['available']}
  const out=[]
  await browseRooms(()=>true,rooms=>out.push(...rooms),mp,true)
  assert.deepEqual(out,['available'])
})
test('an invitation carries only the racing alias and opens once',async()=>{
  globalThis.bridge={EVENT_NAME:{MULTIPLAYER_MESSAGE_RECEIVED:'msg'}}
  const callbacks={},names=[]
  const mp={on:(k,f)=>callbacks[k]=f,off(){},setRoomOpen(){},leaveRoom(){},createRoom:async()=> 'ABCDE123'}
  const net=createNet({onOpen:name=>names.push(name)},mp)
  await net.host()
  for(let i=0;i<2;i++)callbacks.msg({type:'date-v1',data:{t:'hello',name:'Rose 1180'}})
  assert.deepEqual(names,['Rose 1180'])
  net.close()
})
