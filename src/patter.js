// Each exchange is a pair, with MNKI's line first in the data.
// A leading * gives Swan the opening line.
export const exchanges = {
 date:[
 ["Did you just wink at me?","Both eyes. That was a sneeze."],
 ["*I wore my lucky socks.","What's your secret weapon?"],
 ["You stole my hoodie again.","It missed me."],
 ["*Only if you bring the snacks.","Can I keep you forever?"],
 ["Can we take the long way?","I already hid the map."],
 ["*We met in a traffic jam.","How did you fall for me?"],
 ["I wrote you a love song.","Is that why you keep honking?"],
 ["*I vote for breakfast at midnight.","What if we skip dinner?"],
 ["My hands are shaking.","First date nerves on date 93?"],
 ["*My heart did a donut.","What happened when we met?"],
 ["I saved you the last fry.","Okay. Now I believe in love."],
 ["*You. With extra sprinkles.","What did you wish for?"],
 ["I'm trying to look cool.","Your helmet is on backwards."],
 ["*Your laugh. Even the snort.","What's your favourite song?"],
 ["I named a star after you.","Did you keep the receipt?"],
 ["*We can split my scarf.","My nose is freezing!"],
 ["I packed a picnic for two.","Three. I brought the duck."],
 ["*I'd still pick your kart.","What if I turned into a snail?"],
 ["I rehearsed a cute line.","Was it the starting line?"],
 ["*So you can hold my hand.","Why did we buy one umbrella?"],
 ["I miss you at red lights.","I'm literally one lane over."],
 ["*I told the moon about us.","Why is the moon smiling?"],
 ["You're my favourite notification.","Even more than food delivery?"],
 ["*I made us matching playlists.","What kept you up last night?"],
 ["I think we need a pit stop.","For fuel or forehead kisses?"],
 ["*You said dress for a date.","Are those heels on the pedals?"],
 ["I'm saving up for a ring.","Please tell me it's an onion ring."],
 ["*The bit where you smile.","Which part should we replay?"],
 ["If I win, I get a kiss?","If you lose, you get two."],
 ["*I'm drawing us a sunset.","Why are your hands orange?"],
 ["I got butterflies again.","Did you leave the window open?"],
 ["*Your sleepy morning voice.","What's worth waking up for?"]
 ],
 close:[
 ["You're in my personal space.","You called it our space yesterday."],
 ["*Blame the magnets in my heart.","How are we this close?"],
 ["Look, matching shadows!","Even our shadows are dating."],
 ["*Just checking your dimples.","Why are you staring at me?"]
 ],
 bump:[
 ["Did our bumpers just kiss?","They moved faster than we did."],
 ["*I was aiming for a hug.","Was that a love tap?"],
 ["Oops! That was my elbow.","Your elbow drives a kart?"],
 ["*My brakes got shy.","You could just say you like me."]
 ],
 pass:[
 ["Was that a wink or a pass?","I can multitask."],
 ["*I'll meet you at the cake.","Where's the finish line?"],
 ["One of us is very fast.","The other is very cute."],
 ["*I'm racing for dessert.","Why the sudden hurry?"]
 ],
 heart:[
 ["How many hearts do you need?","Just yours. These are spares."],
 ["*I'm making you a necklace.","What's with all the hearts?"],
 ["Pink looks good on us.","Especially on your cheeks."],
 ["*Mine skipped a beat too.","Did you see that heart bounce?"]
 ]
}
const key='mnkiswan-dialogue-v1'
export function pick(history,event,random=Math.random){
  const pool=exchanges[event]||exchanges.date
  const unused=pool.filter(pair=>!history.includes(pair[0]))
  if(!unused.length)return pick(history,'date',random)
  const pair=unused[Math.floor(random()*unused.length)]
  history.push(pair[0])
  if(history.length>24)history.shift()
  const lines=[['Mnki',pair[0].replace(/^\*/,'')],['Swan',pair[1]]]
  return pair[0].startsWith('*')?lines.reverse():lines
}
export function conversation(el,saves){
  let history=[]
  try{const data=JSON.parse(saves.getItem(key));if(Array.isArray(data))history=data.slice(-24)}catch{}
  let wait=3,reply=null,previous=null
  function show([name,text]){
    el.dataset.speaker=name
    el.firstElementChild.textContent=name
    el.lastElementChild.textContent=text
    el.hidden=false
    wait=3.8
  }
  return (dt,event,blocked)=>{
    if(blocked){el.hidden=true;wait=2;reply=null;return}
    wait-=dt
    if(wait>0)return
    if(reply){show(reply);reply=null;return}
    if(!el.hidden){el.hidden=true;wait=4+Math.random()*5;return}
    const topic=event&&event!==previous&&Math.random()<.72?event:'date'
    previous=topic
    const lines=pick(history,topic)
    saves.setItem(key,JSON.stringify(history))?.catch(()=>{})
    show(lines[0]);reply=lines[1]
  }
}
