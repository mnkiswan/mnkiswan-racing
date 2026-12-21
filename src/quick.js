import { TRACK_IDS } from './tracks.js'

// Both browsers reconstruct the same itinerary from one small seed.
export function itinerary(seed){
  let x=seed
  function shuffle(values){
    const a=[...values]
    for(let i=a.length-1;i>0;i--){
      x=(Math.imul(x,1664525)+1013904223)>>>0
      const j=Math.floor(x/4294967296*(i+1))
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  const rules=shuffle(['Turbo every 4s','Fly at checkpoints','Mystery gifts every 8s','3 hearts = boost','Slingshot from second'])
  const starts=shuffle(['Shield','Launch boost','Surprise gift'])
  return shuffle(TRACK_IDS).map((id,i)=>({id,rule:rules[i%5],start:starts[i%3]}))
}

export function newTour(seed,index=0,wins={mnki:0,swan:0}){
  if(!Number.isInteger(seed)||seed<0||seed>4294967295||
    !Number.isInteger(index)||index<0||index>=TRACK_IDS.length||
    ![wins?.mnki,wins?.swan].every(n=>Number.isInteger(n)&&n>=0)||
    wins.mnki+wins.swan!==index)return null
  return {seed,index,wins:{mnki:wins.mnki,swan:wins.swan},levels:itinerary(seed),hearts:0}
}

export function power(level,kart,seconds,hearts,behind,gift){
  const d=kart.driving
  if(!kart.bonus){
    kart.bonus={gate:0,hearts:0,next:8}
    if(level.start==='Shield')d.protect()
    if(level.start==='Launch boost')d.boost(1.3)
    if(level.start==='Surprise gift')gift()
  }
  const b=kart.bonus
  switch(level.rule){
    case 'Fly at checkpoints':
      if(b.gate<3&&kart.laps.progress()>=(b.gate+1)/4){b.gate++;d.fly()}
      break
    case '3 hearts = boost':
      if(hearts>=b.hearts+3){b.hearts=hearts;d.boost(1)}
      break
    case 'Mystery gifts every 8s':
      if(seconds>=b.next){b.next=seconds+8;gift()}
      break
    case 'Slingshot from second':
      if(behind&&seconds>=b.next){b.next=seconds+6;d.boost(1.2)}
      break
  }
}
