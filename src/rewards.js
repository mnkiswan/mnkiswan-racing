import {trackEvent} from './events.js'
import {key,today,restore,claim,equip,complete,gifts,styles,tasks} from './progress.js'
import {duet} from './audio.js'
const $=s=>document.querySelector(s)
const p=restore(window.saves.getItem(key))
const ad=bridge.advertisement, pay=bridge.payments
const shop=$('#dates'), status=$('#date-status')
const products={forever_pass:'Remove automatic ads',wedding_pack:'Wedding gold + dance'}
let catalog=[], purchases=[], pending=null, lastRace, noAds=false, paidReady=!pay?.isSupported
export const look=()=>p.style
export const canTravel=()=>p.races>=2
export const dance=()=>p.dance
export const trailColor=id=>styles[id]?.[2]??styles.classic[2]
const level=()=>1+Math.floor(p.races/3)
const save=()=>{window.saves.setItem(key,JSON.stringify(p));refresh()}
function button(label,action,disabled=false){
  const b=document.createElement('button')
  b.textContent=label;b.disabled=disabled;b.onclick=action
  return b
}
function refresh(){
  const day=today()
  $('#btn-dates').textContent='♥ '+p.wallet+' · Dates'+(p.day===day?'':' 🎁')
  $('#balance').textContent=p.wallet+' ♥'
  $('#rank').textContent='Bond level '+level()+' · '+(3-p.races%3)+' races to next level'
  $('#mission').textContent=(p.taskDay===day?'✓ ':'')+tasks[day%7][0]+(p.taskDay===day?' · Done':' · +15 ♥')
  $('#passport').textContent=canTravel()?'✓ Moonlight Lagoon unlocked':'Moonlight Lagoon · Finish '+(2-p.races)+' more race'+(p.races?'':'s')
  $('#badges').textContent=p.badges.join('  ·  ')||'Finish a race to earn your first keepsake.'
  const claimed=p.day===day, streak=claimed?p.streak:p.day===day-1?p.streak%7:0
  $('#daily').replaceChildren(...gifts.map((n,i)=>{
    const cell=document.createElement('span')
    cell.textContent=i<streak?'✓':n+'♥'
    if(!claimed && i===streak)cell.className='next'
    return cell
  }))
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
  if(ad.isRewardedSupported && !p.owned.includes("mint"))$("#extras").append(button("Watch ad · Unlock Mint comet trim and trail",()=>reward("mint_trail",()=>{p.owned.push("mint");p.style="mint";status.textContent="Mint comet equipped!"})))
  if(ad.isRewardedSupported && p.mystery!==day)$('#extras').append(button('Watch ad · Mystery gift (5–15 ♥)',()=>reward('daily_gift',()=>{
    const n=5+Math.floor(Math.random()*11);p.wallet+=n;p.mystery=day;status.textContent='You got '+n+' ♥!'
  })))
  if(!p.dance) {
    $('#extras').append(button('Unlock victory dance · 40 ♥',()=>{p.wallet-=40;p.dance=true;save();duet('finish')},p.wallet<40))
    if(ad.isRewardedSupported)$('#extras').append(button('Watch ad · Unlock victory dance',()=>reward('dance',()=>{p.dance=true;status.textContent='Victory dance unlocked!'})))
  } else $('#extras').append('✓ Victory dance unlocked')
  for(const item of catalog){
    if(!Object.hasOwn(products,item.id)||!item.price||!item.priceCurrencyCode||purchases.includes(item.id))continue
    if(item.id==='wedding_pack' && p.dance && p.owned.includes('wedding'))continue
    $('#extras').append(button(products[item.id]+' · '+item.price+' '+(item.priceCurrencyCode||''),()=>buy(item.id)))
  }
}
function entitle(id){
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
$('#btn-dates').onclick=()=>{status.textContent='';refresh();shop.showModal()}
$('#close-dates').onclick=()=>shop.close()
$('#claim').onclick=()=>{
  const n=claim(p,today())
  if(n){trackEvent('daily_claim',{day:p.streak});save();duet('heart');status.textContent='Day '+p.streak+' · +'+n+' ♥'}
}
export function finishDate(stats){
  lastRace=complete(p,stats,today())
  trackEvent('race_completed',{track:stats.track,online:stats.online,together:stats.together,hearts:stats.hearts})
  save()
  const {earned,bonus,events}=lastRace
  $('#payout').textContent='+'+(earned+bonus)+' ♥ · '+p.wallet+' banked'+(events.length?' · '+events.join(' · '):'')
  const double=$('#double')
  double.classList.toggle('hidden',!ad.isRewardedSupported||stats.online)
  double.textContent='Watch ad · Double race hearts (+'+earned+' ♥)'
  const race=lastRace
  double.onclick=()=>reward('double_hearts',()=>{
    if(race!==lastRace||race.doubled)return
    race.doubled=true;p.wallet+=earned;double.classList.add('hidden')
    $('#payout').textContent='Bonus +'+earned+' ♥ · '+p.wallet+' banked'
  })
}
// Keep the next countdown stopped until the SDK reports a terminal state.
let resumeAfterAd
function endInterstitial(state){
  if(!resumeAfterAd||!['closed','failed'].includes(state))return
  const next=resumeAfterAd
  resumeAfterAd=null
  $('#results').inert=false
  next()
}
ad.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,endInterstitial)
export function betweenRaces(next){
  if(pending||resumeAfterAd)return
  if(!paidReady||noAds||lastRace?.doubled||!ad.isInterstitialSupported)return next()
  resumeAfterAd=next
  $('#results').inert=true
  try{ad.showInterstitial('level_completed')?.catch?.(()=>endInterstitial('failed'))}
  catch{endInterstitial('failed')}
}

refresh()
restorePaid()
