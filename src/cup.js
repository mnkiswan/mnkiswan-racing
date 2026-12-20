export function racer(value){
  return Array.from(String(value||'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim()).slice(0,18).join('')
}
export function mission(day){
  return [['hearts',6,'hearts'],['drifts',2,'drift boosts'],['boxes',3,'gift boxes']][day%3]
}
export function points(s,finished=false,win=false){
  const [key,target]=mission(s.cupDay)
  const driving=10*s.hearts+25*Math.min(s.drifts,4*s.laps)+15*Math.min(s.boxes,6*s.laps)
  return driving+(finished?100*s.laps+(win?75:0)+(s[key]>=target?100:0):0)
}
export function record(profile,s,win){
  const score=points(s,true,win)
  const best=profile.best||0
  profile.best=Math.max(best,score)
  profile.total=(profile.total||0)+score
  profile.runs=(profile.runs||0)+1
  return {score,record:score>best,best:profile.best,total:profile.total}
}
