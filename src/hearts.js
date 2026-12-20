import {driver,stats,saveDriver,duoScores} from './rewards.js'
import {TRACKS} from './tracks.js'
const board = bridge.leaderboards
const id = 'hearts_collected'
let current='solo_points'
const el=id=>document.getElementById(id)
function identity(){
  el('personal').textContent=driver()+' · '+stats().total+' career pts · Best '+stats().best
  el('identity').textContent='Your nickname appears in game and on cards. Public ranks use '+(bridge.player?.name||'your platform name')+'.'
}
el('rank-name').onchange=e=>{saveDriver(e.target.value);e.target.value=stats().name||'';identity();if(current)tab(current)}
el('rank-name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}
const button = document.querySelector('#btn-hearts')
const modal = document.querySelector('#hearts')
const rows = modal.querySelector('ol')
let version=0
async function standings(period) {
  const request=++version
  rows.textContent='Loading…'
  try {
    const entries=await board.getEntries(current,{period})
    if(request!==version)return
    rows.textContent=entries.length?'':'No scores yet. Finish a run to enter.'
    const mine=e=>bridge.player?.id!=null&&String(e.id)===String(bridge.player.id)
    for(const entry of entries.filter((e,i)=>i<20||mine(e))) {
      const row=document.createElement('li')
      row.classList.toggle('mine',mine(entry))
      row.textContent=['#'+entry.rank,mine(entry)?driver()+' (you)':entry.name || 'Racer',entry.score+(current===id?' ♥':' pts')].join('  ·  ')
      rows.append(row)
    }
  } catch {
    if(request===version)rows.textContent='Could not load scores. Please try again.'
  }
}
const select=modal.querySelector('select')
const caption=modal.querySelector('p')
function tab(key){
  current=key
  const duo=!key
  el('solo-tab').disabled=key==='solo_points'
  version++
  select.hidden=duo||board?.type!=='in_game'
  modal.querySelector('#players').disabled=key===id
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
    caption.textContent=key==='solo_points'?'Finish solo runs to climb. +100 per lap, +10 per heart, +25 per drift boost (4 per lap), +15 per box (6 per lap), +75 for a win and +100 for today’s goal.':'Only hearts picked up in finished races count. Gifts and purchases stay out of the rankings.'
    if(board?.type==='in_game')standings(select.value)
    else if(board?.type==='native_popup'){
      rows.textContent=''
      const open=document.createElement('button')
      open.textContent='View standings'
      open.onclick=()=>board.showNativePopup(key).catch(()=>rows.textContent='Standings unavailable.')
      rows.append(open)
    }else rows.textContent='Player rankings unavailable here.'
  }
}
button.classList.remove('hidden')
button.onclick=()=>{identity();el('rank-name').value=stats().name||'';tab('solo_points');modal.showModal();modal.scrollTop=0;el('solo-tab').blur()}
el('solo-tab').onclick=()=>tab('solo_points')
modal.querySelector('#players').onclick=()=>tab(id)
modal.querySelector('#couples').onclick=()=>tab(null)
select.onchange=()=>standings(select.value)
modal.querySelector('#close-ranks').onclick=()=>modal.close()
export async function addHearts(count) {
  if(!count || !board || board.type==='not_available')return
  // Sum board. Never retry an ambiguous write or count an unfinished lap.
  try {await board.setScore(id,count)} catch {console.warn('Hearts could not be submitted')}
}
export async function submitCup(score){
  if(!board||board.type==='not_available')return 'Rankings unavailable'
  try{await board.setScore('solo_points',score);return 'Score sent'}
  catch{return 'Score submission unconfirmed'}
}
