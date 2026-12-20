// Miniature travel posters. Fixed coordinates keep the landmarks legible at phone size.
const themes={
  blossom:['6acfff ffe9d2 756394 549e80 e57893','sakura'],
  beach:['fe737f ffd277 a15072 339fae f1af72','palms'],
  lanterns:['342768 eb5d89 482361 341d49 c74768','festival'],
  heart:['48c6ea fff5cc 699e99 28aba8 46a878','gazebo'],
  coast:['159eda ffdc91 357487 2dbbb7 e3a468','lighthouse'],
  pass:['171448 9054ce 454686 273868 163052','peaks'],
  moon:['231459 9553cc 452167 5763c8 391658','moon'],
  aurora:['082856 50dbbd 2c4c7e 367d98 a8f4ed','northern'],
  peach:['ff996c ffe9bf d67677 f49ba4 ec8b76','balloons'],
  paris:['bd669b ffd09a 9b4d78 da7d82 7b3a5c','tower'],
  venice:['41317c f6a198 693368 30689e 9e4e79','canal'],
  alps:['398ddd e9f6ff 5674b2 97bada ffffff','chalet'],
  india:['51125d fc734f 922753 842452 d85339','palace'],
  poland:['7354a3 ffd9c5 675987 879fcf f5ecff','winter'],
  dream:['5b49e0 f3a5ff 9a5ad4 c293fc f8c2f7','rainbow']
}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
const stroke=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const place=(x,y,s,data)=>`<g transform="translate(${x} ${y}) scale(${s})">${data}</g>`
const gold='#ffe19b',ink='#382348',snow='#fff8ee'
const love=path('M0 11C-37 -9 -7 -22 0 -9C8 -22 36 -9 0 11','#ff4069')
const pine=c=>path('M0 0L-18 0L-9 -14H-15L-6 -29H-11L0 -52L11 -29H6L15 -14H9L18 0Z',c)
const tree=c=>stroke('M0 0Q-4 -30 3 -59M0 -17L-26 -40M0 -30L20 -50',ink,7)+repeat(13,i=>circle(26*Math.sin(i*2.2),-43-23*Math.cos(i*2.2),16+i%6,i%3?c:'#ffe1d9'))+circle(0,-50,26,c)
const palm=path('M-8 0Q10 -43 0 -83Q21 -47 5 0Z',ink)+repeat(6,i=>`<g transform="translate(0 -80) rotate(${i*42-101})">${path('M0 0Q38 -27 46 12Q25 -2 0 0','#284354')}</g>`)
function house(c,roof){
 return path('M-23 0V-39H23V0Z',c)+path('M-31 -36L0 -64L31 -36Z',roof)+path('M-6 0V-20H6V0M-18 -30h9v10h-9M9 -30h9v10h-9',gold)
}
const lamp=path('M-8 -13Q-13 -4 -7 5H7Q13 -4 8 -13Z','#ff6546')+path('M-4 -11H4V4H-4Z',gold)+stroke('M0 5v6','#ffcd62',2)
const peak=path('M-120 0L-18 -94L-5 -87L8 -111L109 0Z','#5271a9')+path('M-75 -44L-18 -94L-5 -87L8 -111L53 -60L17 -76L-3 -48L-8 -73L-25 -63L-25 -76Z',snow)
const balloon=c=>path('M-6 -9C-90 -110 90 -110 6 -9Z',c)+path('M-3 -9C-41 -110 41 -110 3 -9Z',snow)+path('M-7 -7h14l-2 8h-10Z',ink)
export function poster(id){
 const [colors,scene]=themes[id], [top,bottom,mountain,water,ground]=colors.split(' ').map(c=>'#'+c)
 const sky='sky-'+id
 const dark=['festival','moon','northern','peaks','palace','rainbow'].includes(scene)
 const x=['palms','tower','lighthouse','sakura'].includes(scene)?290:118
 let art=`<defs><linearGradient id="${sky}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="420" height="165" fill="url(#${sky})"/>`
 art+=circle(x,66,52,'#ffffff25')+circle(x,66,39,'#ffffff38')+circle(x,66,31,dark?snow:'#fff1ae')
 if(dark)art+=repeat(42,i=>circle(i*97%420,i*i*13%89,1+i%2,'#ffffffbb'))
 else art+=repeat(4,i=>place(35+i*116,20+i*39%52,.65+i%2*.33,path('M-54 0Q-45 -12 -25 -9Q-14 -33 9 -17Q23 -21 33 -7L65 0Z','#ffffff8c')))
 if(scene==='northern')art+=stroke('M-30 0Q90 118 199 39T440 26','#77ffbb99',28)+stroke('M-30 0Q90 118 199 39T440 26','#a8ffda',5)
 art+=path('M0 49L52 75L100 56L180 102L224 76L275 94L341 59L402 79L420 44V142H0Z',mountain)
 if(['peaks','chalet','northern'].includes(scene))art+=place(235,113,.95,peak)+place(72,115,.61,peak)
 art+=path('M0 105H420V180H0Z',water)+repeat(30,i=>path(`M${i*83%420} ${109+i*29%55}h${i%4*10+9}v2h-30Z`,'#ffedda55'))
 const left=place(38,148,1.4,tree('#ff8ba9'))
 let front=''
 switch(scene){
  case 'sakura':
   art+=place(208,107,.42,peak)+stroke('M125 120V45M199 120V45M104 65H222M94 42Q164 53 231 42','#c72c47',9)+stroke('M92 37Q164 46 232 37',ink,6)
   front=left+place(401,144,1.16,tree('#ff76ae'));break
  case 'palms': front=place(66,168,1.48,palm)+place(146,150,.82,palm)+place(412,153,1.14,palm);break
  case 'festival':case 'palace':
   if(scene==='palace')art+=repeat(5,i=>place(220+(i-2)*62,111,i===2?1.22:.75,path('M-29 0V-39H29V0Z','#ffad52')+path('M-25 -40Q-44 -60 0 -91Q44 -60 25 -40Z','#ffc344')+path('M-11 0V-20Q0 -40 11 -20V0',ink)+stroke('M0 -85v-15',gold,2)))
   else art+=stroke('M0 0Q210 97 420 0',ink,3)+repeat(9,i=>place(10+50*i,19+46*Math.sin(i*Math.PI/8),.98,lamp))
   front=repeat(11,i=>place(i*83%420,12+i*67%126,i%3===0?1.7:.64,lamp));break
  case 'gazebo':
   art+=place(222,121,1,path('M-66 -51L0 -92L66 -51Z','#c54772')+stroke('M-48 0V-52H48V0M-63 0H63',snow,7)+place(0,-26,1.5,love))
   front=place(24,137,1.3,tree('#60c096'))+place(392,131,1,tree('#319974'));break
  case 'lighthouse':
   art+=path('M80 125L118 76L152 89L195 124Z',ink)+place(135,94,1,path('M-16 0L-10 -64H10L16 0Z',snow)+path('M-14 -14L-12 -31H12L14 -14ZM-12 -44L-10 -59H10L12 -44Z','#ec4748')+path('M-16 -65L0 -82L16 -65Z',ink));front=place(400,149,1.3,palm);break
  case 'moon':art+=circle(x+12,52,30,'#7250ab');front=repeat(8,i=>place(i*57,146-i%3*9,.7+i%3*.2,lamp));break
  case 'balloons':art+=place(211,91,1,balloon('#e9405c'))+place(325,66,.66,balloon('#f99c27'))+place(55,81,.52,balloon('#fa6087'));front=left;break
  case 'tower':
   art+=place(160,114,1,path('M-47 0Q-7 -38 -2 -102H2Q9 -35 47 0H26Q0 -43 -26 0Z',ink)+stroke('M0 -92v-19M-14 -63H14M-30 -30H30',ink,5))
   front=place(405,140,1.35,tree('#fc7394'));break
  case 'canal':
   art+=repeat(8,i=>place(16+i*56,109,.8+i%3*.25,house(['#fa885f','#eb6687','#ffbe85'][i%3],ink)))+path('M88 133Q215 -5 345 133H322Q216 46 111 133Z','#ffe2bc')
   front=path('M232 129Q288 145 337 122Q306 164 232 129',ink);break
  case 'winter':case 'chalet':case 'peaks':case 'northern':
   front=repeat(14,i=>place(i<7?i*19:420-(i-7)*17,150-i%3*10,1.9-i%7*.17,pine(dark?ink:'#255371')))
   if(!dark)front+=repeat(scene==='chalet'?1:4,i=>place(130+i*65,126,i%2?.81:1.2,house(i%2?'#c9495f':'#96414d',snow)))+repeat(50,i=>circle(i*123%419,i*67%147,2,snow))
   if(scene==='peaks')art+=stroke('M55 93Q213 148 365 88',gold,4)
   break
  case 'rainbow':
   art+=repeat(6,i=>stroke(`M${92+9*i} 126a${118-9*i} ${105-8*i} 0 0 1 ${236-18*i} 0`,['#ff5276','#ff996d','#ffe865','#55e2bd','#4ec1fa','#9953fe'][i],10))
   front=place(210,80,1.8,love)+repeat(12,i=>circle(i<6?i*20:420-(i-6)*20,142-i%2*12,30,snow));break
 }
 art+=path('M0 110Q88 140 172 129T420 119V170H0Z',ground)+path('M122 170Q306 143 218 127Q350 137 260 170Z',dark?'#442955':'#655574')+stroke('M195 170Q312 143 225 129',snow,3)+front
 return `<svg viewBox="0 0 420 166" preserveAspectRatio="none" aria-hidden="true">${art}</svg>`
}
