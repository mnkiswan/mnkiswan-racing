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
if(board?.type==='in_game'||board?.type==='native_popup'){
  button.classList.remove('hidden')
  button.onclick=async()=>{
    if(board.type==='native_popup'){
      try {await board.showNativePopup(id);return} catch {rows.textContent='Standings unavailable.'}
    } else standings(modal.querySelector('select').value)
    modal.showModal()
  }
  modal.querySelector('select').onchange=e=>standings(e.target.value)
  modal.querySelector('button').onclick=()=>modal.close()
}
export async function addHearts(count) {
  if(!count || !board || board.type==='not_available')return
  // Sum board. Never retry an ambiguous write or count an unfinished lap.
  try {await board.setScore(id,count)} catch {console.warn('Hearts could not be submitted')}
}
