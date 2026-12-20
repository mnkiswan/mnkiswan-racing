import {milestone,level,xp,accessible,today,tasks,styles} from './progress.js'
import {TRACKS} from './tracks.js'
const el=id=>document.getElementById(id)
const all=Object.keys(TRACKS)
const number=v=>v.toLocaleString()
function target(p){
  const m=milestone(p)
  if(!m)return p.visits.length>=all.length?'Passport complete!':(all.length-p.visits.length)+' new places to visit'
  return TRACKS[m.id].name+' in '+m.left+' '+m.unit+(m.unit==='race'&&m.left>1?'s':'')
}
function meter(node,p){
  node.style.setProperty('--fill',(xp(p)%3)*100/3+'%')
  node.setAttribute('aria-label',(xp(p)%3)+' of 3 XP toward level '+(level(p)+1))
}
export function refreshJourney(p){
  const day=today(),goal=target(p),m=milestone(p)
  el('my-level').textContent='Lv '+level(p)
  el('my-hearts').textContent=number(p.wallet)+' ♥'
  el('my-next').textContent=goal
  el('tracker').setAttribute('aria-label','View progress. Level '+level(p)+'. '+goal+'. '+p.wallet+' hearts.')
  for(const id of ['home-xp','detail-xp'])meter(el(id),p)
  el('journey-title').textContent='Bond level '+level(p)
  el('tier').textContent=(3-xp(p)%3)+' XP to level '+(level(p)+1)+' · Each finish earns 1 XP'
  el('goal-title').textContent=goal
  el('goal-tip').textContent=m?.cost?'Or unlock now for '+m.cost+' ♥':m?'Finish any race to get closer.':'Pick a place in your passport.'
  if(m?.cost>p.wallet)el('goal-tip').textContent='Early unlock costs '+m.cost+' ♥ · Need '+(m.cost-p.wallet)+' more'
  el('journey-stats').replaceChildren(...[[p.races,'Finishes'],[number(p.wallet),'Hearts'],[number(p.cup.best||0),'Best solo'],[p.visits.length+'/'+all.length,'Visited']].map(([v,label])=>{
    const cell=document.createElement('div'),b=document.createElement('strong')
    b.textContent=v;cell.append(b,label);return cell
  }))
  el('journey-task').textContent=(p.taskDay===day?'✓ Completed · ':'')+tasks[day%7][0]+' · +15 ♥'
  el('journey-tour').textContent='Tour · '+(p.tourDay===day?Math.min(3,p.tour.length):0)+'/3 different tracks today · +25 ♥'
  el('journey-style').textContent=p.owned.length+'/'+Object.keys(styles).length+' styles · '+all.filter(id=>accessible(p,id)).length+' tracks open'
  el('journey-daily').textContent=p.day===day?'Daily gifts':'Claim daily gift'
  el('journey-save').hidden=el('save-warning').hidden
}
export function receipt(p,oldLevel,locked,race){
  const fresh=locked.filter(id=>accessible(p,id)).map(id=>TRACKS[id].name)
  const up=oldLevel<level(p)
  el('receipt-title').textContent=up?'★ Level '+level(p)+' reached!':'Bond level '+level(p)
  el('receipt-xp').textContent='+1 XP · '+(3-xp(p)%3)+' to next level'
  meter(el('race-xp'),p)
  el('race-xp').style.setProperty('--before',((xp(p)-1)%3)*100/3+'%')
  el('race-xp').classList.toggle('levelled',up)
  el('receipt-next').textContent=fresh.length?'Unlocked • '+fresh.join(' + '):target(p)
  el('receipt-next').classList.toggle('fresh',!!fresh.length)
  el('receipt-total').textContent='+'+(race.earned+race.bonus)+' ♥'
  el('receipt-balance').textContent=number(p.wallet)+' ♥ in wallet'
  el('breakdown').open=false
  el('receipt-items').textContent=['Race +'+race.earned,...race.events].join('  ·  ')
}
export function bindJourney(openBook){
  const dialog=el('journey')
  for(const id of ['tracker','see-progress'])el(id).onclick=()=>{
    el('journey-save').hidden=el('save-warning').hidden
    dialog.showModal();dialog.scrollTop=0
  }
  el('close-journey').onclick=()=>dialog.close()
  for(const [id,page] of [['journey-daily',0],['journey-karts',1],['journey-travel',3]]){
    el(id).onclick=()=>{dialog.close();openBook(page)}
  }
}
