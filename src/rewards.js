import {planDate} from './progress.js'
import {intermission} from './intermission.js'
import {paginate} from './pages.js'
import {setupAlbum} from './album.js'
import {journalKey} from './journal.js'
import {trackEvent} from './events.js'
import {key,today,restore,claim,equip,complete,gifts,styles,tasks} from './progress.js'
import {TRACKS} from './tracks.js'
import {xp,level,routes,accessible,unlock,boost} from './progress.js'
import {duet} from './audio.js'
const $=s=>document.querySelector(s)
import {racer,record} from './cup.js'
const p=restore(window.saves.getItem(key))
const cup=p.cup??={total:0,best:0}
export const driver=()=>racer(cup.name)||'Racer'
export const stats=()=>cup
export function saveDriver(name){
  const next=racer(name)
  if(next===cup.name)return
  cup.name=next
  save()
}
export function logRun(s,win){
  const result=record(cup,s,win)
  save()
  return result
}
const journal=JSON.parse(window.saves.getItem(journalKey))
export function rememberRace(track,mode){
  journal.track=track
  journal.mode=mode
  window.saves.setItem(journalKey,JSON.stringify(journal))
  showJournal()
}
function showJournal(){
  const name=TRACKS[journal.track]?.name
  $('#history').textContent=journal.days+(journal.days===1?' day':' days')+' visited · '+journal.opens+(journal.opens===1?' visit':' visits')+(name?' · Last drive at '+name+' ('+(journal.mode==='ribbon'?'Love Ribbon':journal.mode==='together'?'Together':'Love Race')+')':'')
}
showJournal()
const ad=bridge.advertisement, pay=bridge.payments
const shop=$('#dates'), status=$('#date-status')
const selectPage=setupAlbum(shop)
import {bindJourney,refreshJourney,receipt} from './journey.js'
bindJourney(openBook)
const products={wings_pack:'Orchid, Aurora & Pearl wings',forever_pass:'Remove automatic ads',wedding_pack:'Wedding gold + dance'}
let catalog=[], purchases=[], pending=null, lastRace, noAds=false, paidReady=!pay?.isSupported
export const look=()=>p.style
export const canTravel=id=>accessible(p,id)
export const dance=()=>p.dance
export const trailColor=id=>styles[id]?.[2]??styles.classic[2]

const save=()=>{window.saves.setItem(key,JSON.stringify(p));refresh()}
function button(label,action,disabled=false){
  const b=document.createElement('button')
  b.textContent=label;b.disabled=disabled;b.onclick=action
  return b
}
export const home=()=>p.home||{dates:0,hearts:0,album:[],decor:0}
export function mergeHome(h){
  if(!h||!Number.isSafeInteger(h.dates)||h.dates<0||h.dates>1e6||!Number.isSafeInteger(h.hearts)||h.hearts<0||h.hearts>1e9||!Array.isArray(h.album))return
  const old=home()
  if(h.dates<old.dates)return
  p.home={dates:h.dates,hearts:h.hearts,album:h.album.slice(0,4).filter(id=>typeof id==='string'&&Object.hasOwn(TRACKS,id)),decor:old.decor|(h.decor&15)}
  save()
}
export function plant(track,hearts){
  const h=home()
  mergeHome({...h,dates:h.dates+1,hearts:h.hearts+hearts,album:[track,...h.album].slice(0,4)})
}
function pageShop(){
  for(const id of ['extras','looks','routes'])paginate($('#'+id),innerHeight<460?3:4)
}
addEventListener('resize',pageShop)
function refresh(){
  const h=home(),pieces=['🌹','🪑','🐈','🌳']
  $('#shared-totals').textContent=h.dates+(h.dates===1?' date · ':' dates · ')+h.hearts+' ♥ together'
  $('#shared-bar').value=Math.min(5,h.dates)
  const goal=[1,2,3,5].find(n=>n>h.dates)
  $('#shared-goal').textContent=goal?'Next '+pieces[[1,2,3,5].indexOf(goal)]+' in '+(goal-h.dates)+' private '+(goal-h.dates===1?'date':'dates'):'All garden rewards unlocked!'
  $('#garden').textContent=[0,1,-1,2,3].map(i=>i<0?'🏡':h.decor&(1<<i)?pieces[i]:'·').join(' ')
  $('#memories').textContent=h.dates?h.album.map(id=>TRACKS[id].name).join(' / '):'Finish a private drive together to grow your garden. Forgetting your partner resets it.'
  $('#decorate').replaceChildren(...pieces.map((icon,i)=>{
    const n=[1,2,3,5][i]
    return button(icon+(h.dates<n?' · '+n+' dates':h.decor&(1<<i)?' ✓':' Add'),()=>mergeHome({...h,decor:h.decor|(1<<i)}),h.dates<n||!!(h.decor&(1<<i)))
  }))
  $('#rainbow-task').textContent=p.rainbowDay===today()?'✓ Rainbow date':'Finish with a rainbow boost · +10 ♥'
  const day=today()
  refreshJourney(p)
  $('#btn-dates').textContent='Date book'
  $('#balance').textContent=p.wallet+' ♥'
  $('#rank').textContent='Bond level '+level(p)+' · '+(3-xp(p)%3)+' XP to go'
  $('#bond').value=xp(p)%3
  $('#tour').textContent='Daily tour · '+(p.tourDay===day?Math.min(3,p.tour.length):0)+'/3 places · +25 ♥'
  $('#bonus').replaceChildren()
  if(p.boostDay===day)$('#bonus').textContent='✓ Daily boost collected'
  else if(ad.isRewardedSupported)$('#bonus').append(button('▶ Watch ad · +1 XP & 10 ♥',()=>reward('bond_boost',()=>{
    if(boost(p,day))status.textContent='You earned 1 XP and 10 ♥!'
  })))
  else $('#bonus').textContent='Video bonuses unavailable here.'
  $('#routes').replaceChildren(...Object.entries(routes).map(([id,[cost,lv]])=>{
    const name=TRACKS[id].name
    return button(name+(canTravel(id)?' ✓':' · '+cost+' ♥ or Lv '+lv),()=>{
      if(unlock(p,id)){save();status.textContent=name+' unlocked!'}
    },canTravel(id)||p.wallet<cost)
  }))
  $('#mission').textContent=(p.taskDay===day?'✓ ':'')+tasks[day%7][0]+(p.taskDay===day?' · Done':' · +15 ♥')
  $('#passport').textContent=canTravel('moon')?'✓ Moonlight Lagoon unlocked':'Moonlight Lagoon · Finish '+(2-p.races)+' more race'+(p.races?'':'s')
  $('#badges').textContent=p.badges.join('  ·  ')||'Finish a race to earn your first keepsake.'
  const claimed=p.day===day, streak=claimed?p.streak:p.day===day-1?p.streak%7:0
  $('#poll').replaceChildren()
  if(bridge.analytics?.send && p.voteDay!==day){
    $('#poll').append('What would you like next? ',...['Tracks','Outfits','Duets'].map(choice=>button(choice,()=>{
      p.voteDay=day;trackEvent('date_feedback',{choice});save()
    })))
  }else if(p.voteDay===day)$('#poll').textContent='Thanks for sharing your pick ♥'
  $('#daily').replaceChildren(...gifts.map((n,i)=>{
    const cell=document.createElement('span')
    cell.textContent=i<streak?'✓':n+'♥'
    if(!claimed && i===streak)cell.className='next'
    return cell
  }))
  $('#gift-box').hidden=claimed
  $('#gift-box strong').textContent='Daily +'+gifts[streak]+' ♥'
  $('#claim').disabled=claimed
  $('#claim').textContent=claimed?'Gift claimed today':'Claim '+gifts[streak]+' ♥'
  $('#looks').replaceChildren(...Object.entries(styles).map(([id,[name,cost,color]])=>{
    const owned=p.owned.includes(id)
    const b=button(name+' · '+(id===p.style?'On':owned?'Wear':cost+' ♥'),()=>{
      if(equip(p,id)){trackEvent('kart_equipped',{style:id});save();duet('hands');status.textContent=name+' equipped for both karts'}
    },id===p.style||(!owned&&p.wallet<cost))
    b.style.borderLeft='8px solid #'+color.toString(16).padStart(6,'0')
    return b
  }))
  $('#extras').replaceChildren()
  const shelf=$('#extras')
  if(!p.welcomeKarts)shelf.append(button('🎁 Open gift · Ruby crown',()=>{
    p.welcomeKarts=true
    if(!p.owned.includes('ruby'))p.owned.push('ruby')
    p.style='ruby';save();duet('finish');status.textContent='Ruby crown equipped!'
  }))
  for(const id of ['comet','dawn']){
    const [name,cost]=styles[id],owned=p.owned.includes(id)
    shelf.append(button(name+' · '+(p.style===id?'On':owned?'Wear':cost+' ♥'),()=>{
      if(equip(p,id)){save();duet('heart');status.textContent=name+' equipped!'}
    },p.style===id||(!owned&&p.wallet<cost)))
  }
  if(ad.isRewardedSupported && !p.owned.includes("mint"))$("#extras").append(button("Watch ad · Mint comet",()=>reward("mint_trail",()=>{p.owned.push("mint");p.style="mint";status.textContent="Mint comet equipped!"})))
  if(ad.isRewardedSupported && p.mystery!==day)$('#extras').append(button('Watch ad · Mystery gift (5–15 ♥)',()=>reward('daily_gift',()=>{
    const n=5+Math.floor(Math.random()*11);p.wallet+=n;p.mystery=day;status.textContent='You got '+n+' ♥!'
  })))
  if(ad.isRewardedSupported){
    for(const id of ['berry','sunset','sky','peach','lagoon']){
      if(p.owned.includes(id))continue
      const [name,,color]=styles[id]
      const offer=button('▶ Watch ad · '+name,()=>reward('kart_gift',()=>{
        if(!p.owned.includes(id))p.owned.push(id)
        p.style=id
        status.textContent='Unlocked and wearing '+name+' ♥'
      }))
      offer.style.borderLeft='8px solid #'+color.toString(16).padStart(6,'0')
      $('#extras').append(offer)
    }
  }else $('#extras').append('Video gifts unavailable here. ')
  if(!p.dance) {
    $('#extras').append(button('Upgrade dance · 40 ♥',()=>{p.wallet-=40;p.dance=true;save();duet('finish')},p.wallet<40))
    if(ad.isRewardedSupported)$('#extras').append(button('Watch ad · Upgrade dance',()=>reward('dance',()=>{p.dance=true;status.textContent='Victory dance unlocked!'})))
  } else $('#extras').append(button('✓ Dance upgrade owned',()=>{},true))
  for(const item of catalog){
    if(!Object.hasOwn(products,item.id)||!item.price||!item.priceCurrencyCode||purchases.includes(item.id))continue
    if(item.id==='wings_pack'&&['orchid','aurora','pearl'].every(s=>p.owned.includes(s)))continue
    if(item.id==='wedding_pack' && p.dance && p.owned.includes('wedding'))continue
    $('#extras').append(button(products[item.id]+' · '+item.price+' '+(item.priceCurrencyCode||''),()=>buy(item.id)))
  }
  pageShop()
}
function entitle(id){
  if(id==='wings_pack')for(const style of ['orchid','aurora','pearl'])if(!p.owned.includes(style))p.owned.push(style)
  if(id==='forever_pass')noAds=true
  if(id==='wedding_pack'){p.dance=true;if(!p.owned.includes('wedding'))p.owned.push('wedding')}
}
async function restorePaid(){
  if(!pay?.isSupported)return
  try{
    purchases=(await pay.getPurchases()).map(i=>i.id)
    purchases.forEach(entitle)
    paidReady=true
    catalog=await pay.getCatalog()
    refresh()
  }catch{console.warn('Store unavailable')}
}
async function buy(id){
  if(pending)return
  pending='payment'; shop.inert=true
  try{
    const result=await pay.purchase(id)
    if(result?.id!==id)throw Error()
    purchases.push(id);entitle(id);save();status.textContent='Purchase complete.'
  }catch{status.textContent='Purchase not confirmed.'}
  finally{pending=null;shop.inert=false}
}
function reward(placement,grant){
  if(pending || !ad.isRewardedSupported)return
  const panel=shop.open?shop:$('#results')
  trackEvent('bonus_requested',{placement});pending={placement,grant,panel,out:shop.open?status:$('#payout')}
  panel.inert=true
  try{ad.showRewarded(placement)?.catch?.(()=>settle('failed'))}catch{settle('failed')}
}
function settle(state){
  if(!pending?.grant||!['closed','failed','rewarded'].includes(state))return
  const {grant,panel,out,placement}=pending;trackEvent('bonus_result',{placement,state})
  pending=null;panel.inert=false
  if(state==='rewarded'){grant();save();duet('heart')}
  else out.textContent=state==='failed'?'No ad available. Try again later.':'Ad closed. No bonus added.'
}
ad.on(bridge.EVENT_NAME.REWARDED_STATE_CHANGED,settle)
shop.oncancel=e=>{if(pending)e.preventDefault()}
function openBook(page=0){
  status.textContent='';$('#extras').dataset.page=0;refresh();selectPage(page);shop.showModal();shop.scrollTop=0
  shop.querySelector('.book-nav').scrollLeft=0
}
$('#btn-dates').onclick=()=>openBook()
$('#gifts').onclick=()=>openBook(4)
for(const id of ['couple-progress','pause-couple','journey-pair']){
  $('#'+id).onclick=()=>{$('#journey').close();openBook(2)}
}
let lastDay=today()
setInterval(()=>{if(today()!==lastDay&&!pending){lastDay=today();refresh()}},15000)
$('#gift-box').onclick=()=>{
  const amount=claim(p,today())
  if(!amount){refresh();return}
  trackEvent('daily_claim',{day:p.streak});save();duet('heart')
  const note=$('#gift-note')
  note.textContent='Day '+p.streak+' · +'+amount+' ♥ added!'
  note.hidden=false
  setTimeout(()=>note.hidden=true,2600)
}
$('#close-dates').onclick=()=>shop.close()
$('#claim').onclick=()=>{
  const n=claim(p,today())
  if(n){trackEvent('daily_claim',{day:p.streak});save();duet('heart');status.textContent='Day '+p.streak+' · +'+n+' ♥'}
}
export function finishDate(stats){
  if(stats.online&&stats.together&&stats.paired){
    p.records[stats.track]=Math.max(p.records[stats.track]||0,stats.love)
  }
  const oldLevel=level(p),locked=Object.keys(TRACKS).filter(id=>!canTravel(id))
  breaks.completed()
  lastRace=complete(p,stats,today())
  trackEvent('race_completed',{track:stats.track,online:stats.online,together:stats.together,hearts:stats.hearts})
  save()
  const {earned}=lastRace
  receipt(p,oldLevel,locked,lastRace)
  $('#payout').textContent=''
  const double=$('#double')
  double.disabled=false
  double.classList.toggle('hidden',!ad.isRewardedSupported)
  const gift=earned+10
  double.textContent='🎁 Watch an ad for +'+gift+' ♥ · '+(stats.online?'Matching kart fund':'Kart shop bonus')
  if(!ad.isRewardedSupported)$('#payout').textContent='Video bonus unavailable'
  const race=lastRace
  double.onclick=()=>reward('double_hearts',()=>{
    if(race!==lastRace||race.doubled)return
    race.doubled=true;p.wallet+=gift;double.classList.add('hidden')
    $('#receipt-balance').textContent=p.wallet.toLocaleString()+' ♥ in wallet'
    $('#payout').textContent='Gift opened! +'+gift+' ♥ · '+p.wallet+' banked'
  })
}
const breaks=intermission(ad,bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,trackEvent,active=>{
  window.raceAd=active
  for(const el of document.querySelectorAll('.screen,#hud'))el.inert=active
  window.dispatchEvent(new Event('racead'))
})
export const betweenRaces=()=>breaks.next(paidReady&&!noAds&&!pending)

export const duoScores=()=>Object.entries(p.records).sort((a,b)=>b[1]-a[1])
export function clearDuo(){delete p.home;p.records={};save()}
if(bridge.social?.isRateSupported){
  $('#review').hidden=false
  $('#review').onclick=async()=>{
    try{await bridge.social.rate()}catch{status.textContent='Reviews unavailable here.'}
  }
}
refresh()
restorePaid()
export const suggestDate=(current,forecast=false)=>planDate(p,Object.keys(TRACKS),current,forecast)

// The last map uses the usual finish receipt. Earlier maps bank immediately.
export function bankQuickHearts(count){
  if(count>0){p.wallet+=count;save()}
}
