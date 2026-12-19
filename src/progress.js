export const key = 'mnkiswan-love-v1'
export const today = () => Math.floor(Date.now()/86400000)
export const gifts = [5,8,10,12,15,20,35]
export const styles = {
  classic: ['Classic',0,0xff6099],
  mint: ['Mint comet',15,0x36ead6],
  sunset: ['Sunset sparks',30,0xffad39],
  sky: ['Starlight',45,0x9785ff],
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
  return {wallet:0,races:0,owned:['classic'],style:'classic',badges:[],streak:0,...old}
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
  p.races++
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
