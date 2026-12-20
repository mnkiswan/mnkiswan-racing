export const key = 'mnkiswan-love-v1'
export const today = () => Math.floor(Date.now()/86400000)
export const gifts = [5,8,10,12,15,20,35]
export const styles = {
  ruby:['Ruby crown',60,0xff3464],
  comet:['Twin comets',85,0x31ede2],
  dawn:['Sunrise halo',110,0xffaf56],
  classic: ['Classic',0,0xff6099],
  mint: ['Mint comet',15,0x36ead6],
  sunset: ['Sunset sparks',30,0xffad39],
  sky: ['Starlight',45,0x9785ff],
  berry:['Berry kiss',25,0xff245c],
  peach:['Peach fizz',35,0xff986e],
  lagoon:['Lagoon glow',55,0x26bfff],
  orchid:['Orchid wings',80,0xd655ff],
  aurora:['Northern lights',100,0x51ffab],
  pearl:['Pearl halo',125,0xfff1f9],
  wedding: ['Wedding gold',75,0xffde88],
}
export const tasks = [
  ['Finish a Together drive', r=>r.together],
  ['Pick up 3 hearts in one race', r=>r.hearts>=3],
  ['Finish Love Race', r=>!r.together],
  ['Hold hands and finish together', r=>r.hands && r.together],
  ['Finish a race with a heart trail', r=>r.trail],
  ['Finish with 25% love or more', r=>r.together && r.love>=25],
  ['Send a flirt and finish the race', r=>r.flirt]
]
export function restore(raw){
  let old
  try {old=JSON.parse(raw)} catch {}
  return {routes:[],visits:[],boosts:0,records:{},wallet:0,races:0,owned:['classic'],style:'classic',badges:[],streak:0,...old}
}
export function claim(p,day){
  if(p.day>=day)return 0
  p.streak=p.day===day-1?p.streak%7+1:1
  p.day=day
  const gift=gifts[p.streak-1]
  p.wallet+=gift
  return gift
}
export function equip(p,id){
  if(!Object.hasOwn(styles,id))return false
  if(!p.owned.includes(id)){
    const cost=styles[id][1]
    if(p.wallet<cost)return false
    p.wallet-=cost
    p.owned.push(id)
  }
  p.style=id
  return true
}
export function complete(p,r,day){
  const earned=r.hearts+5, events=[]
  let bonus=0
  if(r.rainbows>0&&p.rainbowDay!==day){p.rainbowDay=day;bonus+=10;events.push('Daily rainbow +10')}
  p.races++
  if(r.track && !p.visits.includes(r.track)){
    p.visits.push(r.track);bonus+=5;events.push('New stamp +5')
  }
  if(p.tourDay!==day){p.tourDay=day;p.tour=[]}
  if(r.track&&!p.tour.includes(r.track)){
    p.tour.push(r.track)
    if(p.tour.length===3){bonus+=25;events.push('Date tour +25')}
  }
  const routeBonus=Math.min(4,Math.max(0,(r.laps||1)-1))*3
  if(routeBonus){bonus+=routeBonus;events.push('Extra laps +'+routeBonus)}
  if(p.taskDay!==day && tasks[day%7][1](r)){
    p.taskDay=day;bonus+=15;events.push('Daily date +15')
  }
  if(r.anniversary && p.anniversaryDay!==day){
    p.anniversaryDay=day;bonus+=25;events.push('Anniversary +25')
  }
  for(const [name,met] of [['First date',true],['Hand in hand',r.hands],['Perfect pair',r.love>=100],['Two screens',r.online],['Globetrotters',r.track==='moon']]){
    if(met && !p.badges.includes(name)){p.badges.push(name);events.push(name+' +5');bonus+=5}
  }
  p.wallet+=earned+bonus
  return {earned,bonus,events}
}

export const routes={peach:[30,3],aurora:[65,5],paris:[15,2],venice:[25,3],alps:[35,4],india:[45,5],poland:[55,6],dream:[75,7]}
export const xp=p=>p.races+p.boosts
export const level=p=>1+Math.floor(xp(p)/3)
export function accessible(p,id){
  if(id==='moon')return p.races>=2
  return !Object.hasOwn(routes,id)||p.routes.includes(id)||level(p)>=routes[id][1]
}
export function unlock(p,id){
  if(accessible(p,id)||p.wallet<routes[id][0])return false
  p.wallet-=routes[id][0];p.routes.push(id);return true
}
export function boost(p,day){
  if(p.boostDay===day)return false
  p.boostDay=day;p.boosts++;p.wallet+=10;return true
}

// Show the nearest guaranteed unlock even when a player has bought routes early.
export function milestone(p){
  const remaining=Object.entries(routes).filter(([id])=>!accessible(p,id))
    .map(([id,[cost,lv]])=>({id,cost,left:3*(lv-1)-xp(p),unit:'XP'}))
  if(!accessible(p,'moon'))remaining.unshift({id:'moon',left:2-p.races,unit:'race'})
  return remaining.sort((a,b)=>a.left-b.left)[0]||null
}

// Prefer a newly unlocked date, then an unvisited destination in travel order.
export function planDate(p,ids,current,forecast=false){
  const races=p.races+(forecast?1:0),after={...p,races},before={...p,races:races-1}
  const i=ids.indexOf(current)
  const available=ids.slice(i+1).concat(ids.slice(0,i)).filter(id=>accessible(after,id))
  const unlocked=available.find(id=>!accessible(before,id)&&!p.visits.includes(id))
  const id=unlocked||available.find(id=>!p.visits.includes(id))||available[0]
  return id?{id,fresh:!!unlocked}:null
}
