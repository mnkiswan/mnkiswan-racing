// Each spread uses the same sky and hills, with a different illustrated foreground.
const heart='<path d="M0 17Q-27 -1 -14 -12Q-6 -18 0 -8Q8 -18 15 -11Q26 -1 0 17" fill="#ff4263" stroke="#fff3d8" stroke-width="3"/>'
const stamp=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${heart}</g>`
const parcel=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})">
<rect x="-40" y="-14" width="80" height="60" rx="9" fill="${c}"/>
<path d="M0 -22C-50 -65 -60 -16 0 -22C42 -70 59 -19 0 -22" fill="#ffbd37" stroke="#fff3b7" stroke-width="5"/>
<rect x="-46" y="-24" width="92" height="19" rx="6" fill="${c}" stroke="#fff4ce" stroke-width="3"/>
<path d="M-8 -24h16v70H-8z" fill="#ffe58a"/>${stamp(0,6,.73)}</g>`
const wheel=x=>`<circle cx="${x}" cy="125" r="23" fill="#392745"/><circle cx="${x}" cy="125" r="14" fill="#f8b743" stroke="#fff3c6" stroke-width="4"/>`
const pages=[
 ['Today','Claim your daily hearts, then finish a challenge to earn more.', '#ff99a0',
 parcel(196,108,.65,'#3aabaa')+parcel(361,106,.72,'#9865cf')+parcel(278,87,1.18,'#ee3965')+stamp(148,48,.66)+stamp(409,63,.53)],
 ['Karts','Spend hearts on a matching look. Your trail lights up when you boost.', '#73d4ea',
 '<path d="M56 120L235 96L159 120L242 130L75 143L167 124" fill="#fff4a5"/><path d="M194 83l-21 -29h47l9 35M191 118V79H299Q370 73 391 114L374 127H204Z" fill="#eb385b" stroke="#992752" stroke-width="5"/><path d="M248 78Q260 17 312 44L341 80Z" fill="#7de1dd" stroke="#fff" stroke-width="7"/><path d="M190 102H370" stroke="#ffcf4c" stroke-width="9"/>'+wheel(227)+wheel(349)+stamp(288,103,.93)],
 ['Garden','Finish private drives together. Tap an unlocked decoration to add it to your home.', '#92e0cc',
 '<path d="M203 81h154v60H203Z" fill="#ffe399"/><path d="M181 89L280 14L378 89Z" fill="#fd5165" stroke="#fff3c8" stroke-width="6"/><path d="M259 141V112a21 21 0 0 1 42 0v29M218 99h23v24h-23M319 99h23v24h-23" fill="#387b8c"/>'+stamp(280,61,.85)+[138,412].map(x=>`<path d="M${x} 140v-55" stroke="#924e48" stroke-width="11"/><circle cx="${x}" cy="76" r="37" fill="#338e7c"/>${stamp(x,78)}`).join('')],
 ['Travel','Earn levels by finishing races or use hearts to unlock a route. Pick it on the track screen.', '#c5a5fb',
 '<path d="M155 40L233 20L320 47L394 24L410 123L325 152L239 125L151 146Z" fill="#ffe6ac" stroke="#fff" stroke-width="6"/><path d="M233 20L239 125L325 152L320 47" fill="#95d8bb"/><path d="M190 108Q204 43 265 88T365 66" fill="none" stroke="#b63865" stroke-dasharray="5 10" stroke-width="6" stroke-linecap="round"/>'+stamp(190,108,.74)+stamp(365,59,1.18)],
 ['Extras','Optional upgrades and gifts never buy Solo Cup points.', '#f6b565',
 parcel(280,94,1.11,'#8f57c5')+stamp(178,79,1.2)+stamp(391,66,.96)],
 ['Story','Meet the couple who made the game and tell us what to build next.', '#ff9cab',
 '<path d="M146 40H414V144H146Z" fill="#fff7da"/><path d="M146 40L280 127L414 40" fill="#ffd3a9" stroke="#fa9471" stroke-width="5"/>'+stamp(280,96,1.55)]
]
export function setupAlbum(shop){
 const nav=document.createElement('nav')
 nav.className='book-nav'
 nav.setAttribute('aria-label','Date book pages')
 shop.querySelector('main').before(nav)
 const sections=[...shop.querySelectorAll('main section')]
 function select(i){
   sections.forEach((section,j)=>{
     section.hidden=i!==j
     nav.children[j].setAttribute('aria-pressed',String(i===j))
   })
   shop.dataset.page=i
   document.querySelector('#date-title').textContent=i===4?'Gifts & upgrades':'Date book'
   shop.scrollTop=0
 }
 pages.forEach(([label,hint,color,art],i)=>{
   const tab=document.createElement('button')
   tab.textContent=label
   if(i===4)tab.hidden=true
   tab.onclick=()=>select(i)
   nav.append(tab)
   sections[i].insertAdjacentHTML('afterbegin',`<svg class="guide" viewBox="0 0 560 170" aria-hidden="true" style="background:${color}">
   <circle cx="367" cy="77" r="68" fill="#fff0bc"/>
   <path d="M0 85Q47 10 145 88T350 86T560 74V170H0" fill="#fff7ea" opacity=".6"/>
   <path d="M0 140Q87 63 255 132T560 104V170H0" fill="#5fafa0"/>
   <path d="M0 159Q96 111 276 145T560 133V170H0" fill="#246d80"/>
   <ellipse cx="280" cy="143" rx="135" ry="12" fill="#381642" opacity=".22"/>
   ${art}
   <path d="M94 37v28M80 51h28M458 79v24M446 91h24" stroke="white" stroke-width="6" stroke-linecap="round"/></svg>`)
   const copy=document.createElement('p')
   copy.className='hint';copy.textContent=hint
   sections[i].querySelector('h3').after(copy)
 })
 select(0)
 return select
}
