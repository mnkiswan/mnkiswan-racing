import {duoScores} from './rewards.js'
import {TRACKS} from './tracks.js'
const board = bridge.leaderboards
const id = 'hearts_collected'
const button = document.querySelector('#btn-hearts')
const modal = document.querySelector('#hearts')
const rows = modal.querySelector('ol')
let version=0
async function standings(period) {
  const request=++version
  rows.textContent='Loading…'
  try {
    const entries=await board.getEntries(id,{period})
    if(request!==version)return
    rows.textContent=entries.length?'':'Finish a race with a heart to be the first!'
    for(const entry of entries.slice(0,20)) {
      const row=document.createElement('li')
      row.textContent=[entry.rank,entry.name || 'Racer',entry.score+' ♥'].join('  ·  ')
      rows.append(row)
    }
  } catch {
    if(request===version)rows.textContent='Could not load scores. Please try again.'
  }
}
const select=modal.querySelector('select')
const caption=modal.querySelector('p')
function tab(duo){
  version++
  select.hidden=duo||board?.type!=='in_game'
  modal.querySelector('#players').disabled=!duo
  modal.querySelector('#couples').disabled=duo
  if(duo){
    caption.textContent='Private best love meter by track when you finish online Together with your saved partner.'
    rows.textContent='Play Together online to start your collection.'
    const scores=duoScores()
    if(scores.length)rows.replaceChildren(...scores.map(([id,value],i)=>{
      const li=document.createElement('li')
      li.textContent=(i+1)+' · '+TRACKS[id].name+' · '+value+'% ♥'
      return li
    }))
  }else{
    caption.textContent='Only hearts picked up in finished races count. Gifts and purchases stay out of the rankings.'
    if(board?.type==='in_game')standings(select.value)
    else if(board?.type==='native_popup'){
      rows.textContent=''
      const open=document.createElement('button')
      open.textContent='View standings'
      open.onclick=()=>board.showNativePopup(id).catch(()=>rows.textContent='Standings unavailable.')
      rows.append(open)
    }else rows.textContent='Player rankings unavailable here.'
  }
}
button.classList.remove('hidden')
button.onclick=()=>{tab(false);modal.showModal()}
modal.querySelector('#players').onclick=()=>tab(false)
modal.querySelector('#couples').onclick=()=>tab(true)
select.onchange=()=>standings(select.value)
modal.querySelector('#close-ranks').onclick=()=>modal.close()
export async function addHearts(count) {
  if(!count || !board || board.type==='not_available')return
  // Sum board. Never retry an ambiguous write or count an unfinished lap.
  try {await board.setScore(id,count)} catch {console.warn('Hearts could not be submitted')}
}
