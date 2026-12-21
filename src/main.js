import {newTour,power} from './quick.js'
import './quick.css'
import {suggestDate} from './rewards.js'
import {invitation} from './invitations.js'
import {raceTour} from './tour.js'
import {pauseMusic} from './audio.js'
import {stops,snowRun} from './christmas.js'
import './winter.css'
import {conversation} from './patter.js'
import {poster} from './posters.js'
import {paginate} from './pages.js'
import {driver,stats,saveDriver,logRun} from './rewards.js'
import {points,mission} from './cup.js'
import {submitCup} from './hearts.js'
import {routes} from './progress.js'
import {trackEvent,progression,frameSampler} from './events.js'
import {bankQuickHearts,home,mergeHome,plant,rememberRace,clearDuo,look,canTravel,finishDate,betweenRaces,dance,trailColor} from './rewards.js'
import {dress} from './trim.js'
import {addHearts} from './hearts.js';
import * as THREE from 'three';
import './style.css';
import './blossom.css';
import './party.css';
import './tour.css'
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { assetUrl } from './assets.js';
import { createTrack } from './track.js';
import { createScenery } from './scenery.js';
import { TRACKS, TRACK_IDS } from './tracks.js';
import { CARS, createCar, animateCar } from './car.js';
import { createControls, goFullscreen, isTouch } from './controls.js';
import { boostTrail, createDriving, spinWheels } from './driving.js';
import { createLapCounter, fmtTime } from './race.js';
import { createNet,browseRooms } from './net.js';
import { createAI } from './ai.js';
import { createParticles, carParticles, createSkids } from './effects.js';
import { createRenderer } from './render.js';
import { createEnvironment } from './environment.js';
import { duet, playMusic, sfx, beep, createEngine, setVolumes, honk } from './audio.js';
import { loadSettings, saveSettings, resolveQuality, QUALITY, getBest, setBest } from './settings.js';
import { createCollectibles, createItemFx, createEmotes, createAmbience, rollItem, ITEMS, EMOTES, PHRASES, REPLIES, OVERTAKE, PASSED, STATIONS } from './romance.js';
import { createFinale } from './finale.js';

const $ = (s) => document.querySelector(s);
const other = (id) => (id === 'mnki' ? 'swan' : 'mnki');
const NAME = { mnki: 'Mnki', swan: 'Swan' };
const settings = loadSettings();
setVolumes(settings);

// ---------- Canva art ----------
const titleArt = new Image();
titleArt.onload = () => document.querySelectorAll('.title-bg').forEach((el) => { el.style.backgroundImage = `url(${titleArt.src})`; });
titleArt.src = assetUrl('art/title.jpg');
document.querySelectorAll('[data-art]').forEach((img) => {
  const probe = new Image(); probe.onload = () => { img.src = probe.src; }; probe.src = assetUrl(`art/${img.dataset.art}.jpg`);
});

// ---------- our story ----------
function storyInfo() {
  if (!settings.since) return { days: null, anniversary: false, sinceText: '' };
  const since = new Date(`${settings.since}T00:00:00`), now = new Date();
  const days = Math.floor((now - since) / 86400000);
  const anniversary = now.getMonth() === since.getMonth() && now.getDate() === since.getDate() && now.getFullYear() > since.getFullYear();
  const years = now.getFullYear() - since.getFullYear();
  return { days, anniversary, years, sinceText: since.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) };
}
function updateCoupleLine() {
  const s = storyInfo();
  let html = 'Mnki <b>♥</b> Swan';
  if (s.anniversary) html += ` · <b>Happy ${s.years > 1 ? `${s.years} year ` : ''}anniversary! 🎉</b>`;
  else if (s.days === 0) html += ' · <b>our very first day ♥</b>';
  else if (s.days > 0) html += ` · together <b>${s.days.toLocaleString()}</b> day${s.days === 1 ? '' : 's'}`;
  $('#couple-line').innerHTML = html;
}
updateCoupleLine();
const DEFAULT_NOTES = [
  'You make my heart race', 'I choose you, every lap', 'Home is wherever you are',
  'Save me a kiss at the finish', 'My favourite view is you', 'I love our little detours',
  'Your laugh is my favourite song', 'Let’s take the long way home', 'Meet me under the stars',
  'One road, two hearts', 'You’re my happy place', 'Forever starts with us',
];
DEFAULT_NOTES.push(
  'Listen for the little things','Let kindness take the wheel','A soft word can mend a day',
  'Slow down to stay close','Be curious, even years in','Tell me the long version',
  'Make room for two dreams','Small promises build trust','Hold hands through the bends',
  'Save time for silly dances','Love grows in daily choices','Take turns being brave',
  'Remember the first hello','Ask twice. Listen longer.','Share the last strawberry',
  'Give each other room to grow','Say thanks for ordinary days','Keep a little time for us',
  'Some days, love makes tea','Leave a light on for me','Cheer for each other’s wins',
  'An apology needs a change','Keep dating each other','Make a memory out of today',
  'Let a quiet hug speak','Laugh when plans go sideways','Take a walk after the rain',
  'Meet each other halfway','Dream out loud together','Say the kind thing now',
  'Be gentle on hard days','We can always start again','Notice what makes them smile',
  'Two whole hearts, one team','Grow at your own pace','Let silence feel like home')
let dateNumber = 0;
function writeLetters(lap){
  const notes=Array.from({length:8},(_,i)=>DEFAULT_NOTES[(state.noteOffset+lap*8+i)%DEFAULT_NOTES.length])
  const special=state.kind==='online'?state.partnerNote:myNote()
  if(!lap&&typeof special==='string'&&special.trim())notes[0]=special.trim().slice(0,48)
  if(!lap&&storyLine())notes[2]=storyLine()
  world.scenery.setNotes(notes)
}
function myNote() { return (settings.note || '').trim(); }

// ---------- renderer & scene ----------
let quality = resolveQuality(settings.quality);
import {makeRibbon,charge} from './ribbon.js'
import {card} from './postcard.js'
const scene = new THREE.Scene();
const ribbon=makeRibbon(scene)
const modeName=m=>m==='ribbon'?'Love Ribbon':m==='together'?'Together':'Love Race'
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1500);
const view = createRenderer($('#app'), scene, camera, QUALITY[quality]);
const renderer = view.renderer;
const envFx = createEnvironment(scene, renderer);
const sun = envFx.sun;
const headlight = new THREE.SpotLight(0xfff0c8, 0, 70, 0.55, 0.5, 1.2); // night tracks only

function applyQuality() {
  quality = resolveQuality(settings.quality);
  const q = QUALITY[quality];
  view.setQuality(q);
  renderer.shadowMap.enabled = q.shadows; sun.castShadow = q.shadows;
  if (sun.shadow.mapSize.x !== q.shadowSize) { sun.shadow.mapSize.set(q.shadowSize, q.shadowSize); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}
applyQuality();

const input = createControls();
let touchUI = isTouch();
addEventListener('pointerdown',e=>{
  if(!touchUI&&e.pointerType==='touch'){touchUI=true;applyTouchClasses()}
},{capture:true})
function applyTouchClasses() {
  document.body.classList.toggle('touch-ui', touchUI);
  document.body.classList.toggle('autogas', touchUI && settings.autoGas);
  document.body.classList.toggle('tilt', touchUI && settings.steer === 'tilt');
}
applyTouchClasses();
if (touchUI && settings.steer === 'tilt') addEventListener('pointerdown', () => changeSteering('tilt'), { once: true }); // iOS asks on a tap
// Phones: go full screen + landscape on the first menu tap (browsers only allow it during a tap).
$('#rotate-hint').addEventListener('click', (e) => e.currentTarget.classList.add('dismissed'));
const particles = createParticles(scene);
const skids = createSkids(scene);
const collect = createCollectibles(scene);
const itemFx = createItemFx(scene, particles);
const emotes = createEmotes(scene);
const ambience = createAmbience(scene);
ambience.onFirework = () => { if (state.mode !== 'menu') sfx('pop', { volume: 0.5, rate: 0.6 + Math.random() * 0.4 }); };

// ---------- worlds ----------
let world = null, loadingWorld = null;
async function loadWorld(id) {
  if (world?.id === id) return world;
  if (loadingWorld?.id === id) return loadingWorld.promise;
  const def = TRACKS[id];
  const promise = (async () => {
    const group = new THREE.Group();
    const track = createTrack(group, def);
    const scenery = await createScenery(group, track, def, quality);
    if (world) { scene.remove(world.group); disposeWorld(world.group); }
    scene.add(group);
    world = { id, def, group, track, scenery };
    envFx.apply(def.env); headlight.intensity = def.env.night ? 80 : 0;
    camera.far = Math.max(900, def.env.fogFar + 150); camera.updateProjectionMatrix(); // nothing past the fog is drawn
    ambience.setup(def.env);
    minimapPath = null;
    return world;
  })();
  loadingWorld = { id, promise };
  try { return await promise; } finally { if (loadingWorld?.promise === promise) loadingWorld = null; }
}
function disposeWorld(group) {
  group.traverse((o) => {
    if(o.name==='Love letter'){
      o.geometry.dispose(); o.material[4].map.dispose(); o.material[4].dispose();
    } else if (o.isInstancedMesh) o.dispose();
    else if (o.isMesh && (o.geometry.type === 'PlaneGeometry' || o.userData.road)) { o.geometry.dispose(); o.material.map?.dispose?.(); o.material.dispose?.(); }
  });
}

const cars = {};
const carsReady = Promise.all(Object.keys(CARS).map((id) => createCar(id).then((c) => { c.visible = false; scene.add(c); cars[id] = c; })));
const firstWorld = loadWorld('blossom');
Promise.all([carsReady, firstWorld]).then(() => { $('#loading').hidden=true; });

// ---------- state ----------
const state = {
  mode: 'menu',            // menu | lobby | countdown | racing | done | finale
  kind: 'cpu',             // online | cpu
  gameMode: settings.mode, // race | together
  isHost: false, paused: false,
  myCar: 'mnki', trackId: 'blossom', laps: settings.laps,
  me: null, rival: null,
  partnerNote: '',
  love: 0, partnerLove: 0, hearts: 0, station: -1,
  startAt: 0, finishTime: null, wantRematch: { me: false, them: false },
};
let net = null, finale = null;
const funnel=progression(),sampleFrames=frameSampler()
const steerKey='mnkiswan-steering-v1'
let needsHint=!window.saves.getItem(steerKey)
const hint=$('#drive-hint')
function resetSampling(){sampleFrames(0,false)}
for(const event of ['blur','focus','hostchange','pageshow'])window.addEventListener(event,resetSampling)
document.addEventListener('visibilitychange',resetSampling)
window.addEventListener('pagehide',e=>{
  resetSampling()
  if(!e.persisted)funnel.close('page_exit')
})
for(const [id,choice] of Object.entries({winter:'christmas','btn-cpu':'solo',named:'host','btn-host':'private','btn-join':'join','btn-reunite':'reunite'})){
  $('#'+id).addEventListener('click',()=>trackEvent('play_selected',{choice}))
}
function reportRecovery(actor,driver){
  funnel.recovery(actor,driver.laps.lap+1,Math.max(0,Math.floor(10*driver.driving.index/world.track.N)))
}
function resolveLevel(){
  if(state.finishTime===null)return
  if(state.stopped)return funnel.close('end_early')
  if(state.kind==='cpu-gone')return funnel.finish('finished','partner_left')
  if(state.gameMode!=='race')return funnel.finish('finished','cooperative')
  if(winter){
    if(state.kind==='cpu')return funnel.finish(winter.run.points>=500+stage*150?'win':'loss','score_target')
    if(!state.rival?.stopped&&state.rival?.finishTime==null)return funnel.finish('pending')
    return funnel.finish(winter.run.points===partnerPoints?'tie':winter.run.points>partnerPoints?'win':'loss','duel_score')
  }
  funnel.finish(amAhead()?'win':'loss','finish_order')
}


// ---------- screens ----------
const SCREENS = ['#menu', '#select', '#modes', '#tracks', '#lobby', '#join', '#settings', '#pause', '#results', '#loader'];
let current = '#menu', settingsReturn = '#menu';
function show(id) {
  wake();current = id;
  queueMicrotask(syncIdle)
  pauseMusic(id==='#pause'||(id==='#settings'&&settingsReturn==='#pause'))
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
  const inGame = id === null || id === '#pause' || (id === '#settings' && settingsReturn === '#pause');
  $('#hud').classList.toggle('hidden', !inGame);
  if (!inGame && id !== '#results' && !(tour&&id==='#loader')) playMusic('love-select');
}
const whispers=[
 'What tiny thing made you feel loved today?',
 'The best apology is a change you can see.',
 'If we could drive anywhere tonight, where would we go?',
 'Tell your favorite person one thing you notice about them.',
 'What song would you put on our road trip?',
 'Listen long enough to hear the little things.',
 'What was the first thing you noticed about me?',
 'A good date can be five minutes of undivided attention.'
]
let idleSince=performance.now(),whisper=0
function wake(){idleSince=performance.now();$('#wisdom').hidden=true}
for(const event of ['pointerdown','keydown'])addEventListener(event,wake,true)
setInterval(()=>{
  if(current!=='#menu'||document.hidden||document.querySelector('dialog[open]'))return wake()
  if(performance.now()-idleSince<9000)return
  const line=$('#wisdom')
  line.textContent=whispers[whisper++%whispers.length];line.hidden=false
  idleSince=performance.now()
},1000)
function toast(msg) {
  const t = $('#error'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add('hidden'), 5000);
}
function banner(text, ms = 1600) {
  const b = $('#banner'); b.textContent = text; b.classList.add('show');
  clearTimeout(banner.timer); banner.timer = setTimeout(() => b.classList.remove('show'), ms);
}
function loader(text) { $('#loader').classList.toggle('itinerary',!!tour); $('#loader-text').textContent = text; show('#loader'); }
document.addEventListener('click', (e) => { if (e.target.closest('[data-sfx]')) sfx('click', { volume: 0.6 }); });

function endFinale() { finishCamera?.end();finishCamera=null;state.partyLeft=0; finale?.dispose(); finale = null; }
let tour=null
const tally=()=> 'Mnki '+tour.wins.mnki+' – '+tour.wins.swan+' Swan'
const level=()=>tour.levels[tour.index]
function quickPlay(){
  leaveIdle()
  net?.close();net=null
  stage=-1;pairing=null
  Object.assign(state,{kind:'cpu',myCar:'mnki',isHost:true,gameMode:'race',laps:1})
  tour=newTour(crypto.getRandomValues(new Uint32Array(1))[0])
  trackEvent('play_selected',{choice:'quick'})
  nextLevel()
}
$('#quick-play').onclick=quickPlay

function tourTimeout(action,ms=20000){
  const q=tour
  clearTimeout(q.timer)
  q.timer=setTimeout(()=>{if(q===tour)action()},ms)
}
function soloAgain(){
  net?.close();net=null
  state.kind='cpu';state.isHost=true
  toast('Partner disconnected · AI takes over')
  if(tour.loaded)launchLevel()
}
async function nextLevel(winner){
  const q=tour
  endFinale()
  state.mode='tour'
  state.round=q.seed+q.index
  state.trackId=level().id
  q.loaded=q.ready=false
  stopEngines();input.reset();emotes.clear();itemFx.clear();collect.clear()
  $('#tour-poster').innerHTML=poster(state.trackId)
  loader((winner?NAME[winner]+' wins! · '+tally():'Quick Play · Most laps wins')+'\n'+
    (q.index+1)+' / '+q.levels.length+' · '+TRACKS[state.trackId].name+'\n'+level().start+' · '+level().rule)
  try{
    await Promise.all([carsReady,loadWorld(state.trackId),winner?null:betweenRaces(),new Promise(done=>setTimeout(done,1050))])
  }catch{
    if(tour===q){toMenu();toast('Track unavailable · Please retry')}
    return
  }
  if(q!==tour)return
  q.loaded=true
  if(state.kind==='cpu')return launchLevel()
  tourTimeout(soloAgain)
  if(!state.isHost)net.send({t:'q-ready',round:state.round})
  else if(q.ready)launchLevel()
}
function launchLevel(){
  if(!tour.loaded||state.mode!=='tour')return
  clearTimeout(tour.timer)
  if(state.kind==='online'&&state.isHost)net.send({t:'q-go',round:state.round})
  state.quickStart=true
  startRace(state.kind)
}
function crossLine(id){
  if(state.kind==='online'&&!state.isHost){
    state.mode='waiting';tour.loaded=false
    stopEngines();loader('Photo finish…')
    net.send({t:'q-line',round:state.round})
    tourTimeout(()=>{soloAgain();awardLap(id)},6000)
    return
  }
  if(state.kind==='online')net.send({t:'q-win',round:state.round,id})
  awardLap(id)
}
function awardLap(id){
  clearTimeout(tour.timer)
  if(state.kind==='cpu')clearSolo()
  state.paused=state.peerPause=false
  tour.wins[id]++
  tour.hearts+=state.hearts
  funnel.finish(id===state.myCar?'win':'loss','quick')
  trackEvent('quick_lap',{level:tour.index+1,won:id===state.myCar,track:state.trackId})
  if(++tour.index<tour.levels.length){
    bankQuickHearts(state.hearts)
    addHearts(state.hearts)
    sfx('levelup')
    return nextLevel(id)
  }
  tour.champion=tour.wins.mnki>tour.wins.swan?'mnki':'swan'
  state.rival.finishTime=Math.max(1,performance.now()-state.startAt)
  finish(performance.now())
}
function quickEffects(now){
  const seconds=(now-state.startAt)/1000,behind=!amAhead(),r=state.rival
  power(level(),state.me,seconds,state.hearts,behind,()=>setItem(rollItem(!behind)))
  if(!r.laps)return
  power(level(),r,seconds,state.partnerHearts,!behind,()=>{r.item=rollItem(behind);r.itemTimer=1.5})
  if(seconds>(r.tease??9)){
    const gap=(r.laps.progress()-state.me.laps.progress())*world.track.length
    const lines=gap>9?['I saved you a spot 💕','Catch me for a kiss!']:gap< -9?['Wait for my comeback!','Fast AND cute? Unfair!']:['Last one buys dessert!','Side by side again 💞','Race you to the next bend!']
    emotes.say(cars[r.id],lines[Math.floor(Math.random()*lines.length)])
    r.tease=seconds+14+Math.random()*8
  }
}

// Freeze only while the joining browser loads the track. The host keeps
// its original car and clock. The second seat inherits the CPU checkpoints.
function offerSeat(){
  $('#tour-poster').innerHTML=poster(state.trackId)
  if(!state.paused)pause()
  tour.transfer=true
  loader('Your rival is joining…')
  net.send({t:'q-seat',seed:tour.seed,index:tour.index,wins:tour.wins,slot:state.rival.id,
    speed:state.rival.driving.speed,snap:state.rival.laps.snapshot(),elapsed:state.pausedAt-state.startAt})
  tourTimeout(()=>{net?.close();net=null;cancelSeat();clearSolo();listSolo()})
}
function cancelSeat(){
  if(!tour?.transfer)return
  clearTimeout(tour.timer)
  tour.transfer=false
  resume()
}
function replayTour(){
  if(!state.isHost||!state.wantRematch.me||!state.wantRematch.them)return
  const seed=crypto.getRandomValues(new Uint32Array(1))[0]
  net.send({t:'q-replay',seed,round:state.round})
  tour=newTour(seed)
  nextLevel()
}
async function quickPacket(m){
  if(m.t==='q-seat'&&!state.isHost&&state.mode==='lobby'&&!tour){
    const q=newTour(m.seed,m.index,m.wins)
    if(!q||!['mnki','swan'].includes(m.slot)||!Number.isFinite(m.elapsed))return
    tour=q;stage=-1
    Object.assign(state,{myCar:m.slot,gameMode:'race',laps:1,trackId:level().id,round:q.seed+q.index,mode:'joining'})
    $('#tour-poster').innerHTML=poster(state.trackId)
    loader('Joining '+tally()+'\n'+TRACKS[state.trackId].name+' · '+level().rule)
    tourTimeout(()=>{toMenu();toast('Join timed out')})
    try{await Promise.all([carsReady,loadWorld(state.trackId)])}catch{if(q===tour)toMenu();return}
    if(tour!==q)return
    if(!createLapCounter(world.track.N,1).restore(m.snap)){toMenu();return}
    q.seat=m
    net.send({t:'q-seated',round:state.round})
    return
  }
  if(!tour||m.round!==state.round)return
  if(m.t==='q-seated'&&tour.transfer&&state.isHost){
    const r=state.rival
    state.rival={id:r.id,snaps:[],newest:0,progress:r.laps.progress(),lap:0,finishTime:null,lastSeen:performance.now(),engine:r.engine,v:r.v}
    soloCode='';$('#invite-live').hidden=true
    dialogue=null;$('#banter').hidden=true;$('#partner-route').hidden=false
    net.send({t:'q-drive',round:state.round})
    cancelSeat()
    state.kind='online'
    return
  }
  if(state.kind!=='online')return
  if(state.mode==='finale'){
    if(m.t==='q-again'){
      state.wantRematch.them=true
      $('#result-status').textContent='Your partner wants another tour!'
      replayTour()
    }else if(m.t==='q-replay'&&!state.isHost&&state.wantRematch.me&&newTour(m.seed)){
      tour=newTour(m.seed)
      nextLevel()
    }
    return
  }
  if(m.t==='q-drive'&&tour.seat&&state.mode==='joining'){
    clearTimeout(tour.timer)
    const {snap,elapsed,speed}=tour.seat
    tour.seat=null
    startRace('online')
    state.me.laps.restore(snap)
    if(snap.last>=0&&elapsed>=0){
      const i=snap.last,t=world.track.tangents[i]
      state.me.driving.place(world.track.pts[i],Math.atan2(-t.x,-t.z),Number.isFinite(speed)?speed:0)
      snapCamera()
    }
    state.startAt=state.me.lapStart=performance.now()-elapsed
    if(elapsed>=0){
      state.mode='racing';funnel.go()
      state.me.bonus={gate:snap.passed.length,hearts:0,next:elapsed/1000+8}
      state.me.driving.protect()
    }
    return
  }
  if(state.mode==='tour'){
    if(state.isHost&&m.t==='q-ready'){tour.ready=true;if(tour.loaded)launchLevel()}
    if(!state.isHost&&m.t==='q-go')launchLevel()
  }
  if(state.isHost&&m.t==='q-line'&&state.mode==='racing')crossLine(state.rival.id)
  if(!state.isHost&&m.t==='q-win'&&['racing','waiting','countdown'].includes(state.mode)&&['mnki','swan'].includes(m.id))awardLap(m.id)
}

let stage=-1,preview=0,winter=null,partnerPoints=0
const snowKey='mnkiswan-snow-v1'
let winterBests={}
try{winterBests=JSON.parse(window.saves.getItem(snowKey))||{}}catch{}
function chooseSnow(step){
  preview=(preview+step+stops.length)%stops.length
  const [track,name,icon]=stops[preview]
  $('#snow-art').innerHTML=poster(track)
  $('#snow-level').textContent=icon+' '+name
  $('#snow-best').textContent=(preview+1)+' / 5 · Best '+(winterBests[track]||0)+' pts · Target '+(500+preview*150)
}
$('#winter').onclick=()=>{
  chooseSnow(0)
  $('#snow-multi').hidden=$('#snow-how').hidden=!bridge.multiplayer?.isSupported
  $('#snow-box').showModal()
}
$('#snow-close').onclick=()=>$('#snow-box').close()
$('#snow-prev').onclick=()=>chooseSnow(-1)
$('#snow-next').onclick=()=>chooseSnow(1)
function launchSnow(mode){
  $('#snow-box').close()
  stage=preview
  purpose=mode==='solo'?'cpu':'host'
  Object.assign(state,{myCar:'mnki',trackId:stops[stage][0],laps:3,gameMode:mode==='team'?'together':'race'})
  chooseTrack(state.trackId)
}
$('#snow-solo').onclick=()=>launchSnow('solo')
$('#snow-pair').onclick=()=>launchSnow('team')
$('#snow-duel').onclick=()=>launchSnow('duel')
function smash(now,radius){
  const {count,chain}=winter.smash(cars[state.myCar].position,now,state.me.laps.lap,radius)
  if(!count)return
  const run=winter.run
  sfx(chain?'levelup':'pop',{rate:1+.08*run.combo,volume:.65})
  if(run.combo===5&&run.points>=run.nextRainbow){
    run.nextRainbow=run.points+650
    state.me.driving.boost(2)
    for(let i=0;i<6;i++)itemFx.burst(cars[state.myCar].position.clone().setY(cars[state.myCar].position.y+1+i*.32),[0xff4545,0xff9333,0xffdf29,0x40e0a0,0x529aff,0xcb55ff][i])
    banner('🌈 Rainbow smash! ×5',1050)
  }else if(chain){
    state.me.driving.boost(.85)
    banner('🎁 Chain reaction! ×'+run.combo,850)
  }
  if(state.kind==='online')net?.send({t:'snow',round:state.round,points:run.points})
}
function toMenu() {
  clearTimeout(tour?.timer);tour=null
  leaveIdle()
  clearSolo()
  funnel.close('menu')
  hint.hidden=true
  stage=-1;winter?.dispose();winter=null

  particles.clear()
  input.reset();
  net?.close(); net = null;
  stopEngines(); endFinale(); itemFx.clear(); collect.clear();
  state.mode = 'menu'; state.rival = null; state.paused = false;
  for (const c of Object.values(cars)) c.visible = false;
  updateCoupleLine();
  show('#menu');
}
document.querySelectorAll('.back').forEach((b) => b.addEventListener('click', () => {
  if (current === '#tracks') show('#modes'); else if (current === '#modes') show('#select'); else toMenu();
}));
$('#btn-menu').addEventListener('click', toMenu);

// Title → car → mode → track.
let purpose = 'host';
const startSelect = (p, sub) => { stage=-1;purpose = p;state.laps=settings.laps;syncLaps(state.laps);
  $('#solo-intro').hidden=p!=='cpu'
  $('#driver-name').value=stats().name||''
  const [,n,label]=mission(Math.floor(Date.now()/86400000))
  $('#solo-goal').textContent='Today • '+n+' '+label+' for +100 pts per run · Best '+stats().best+' pts'
   $('#quick').hidden=p!=='host'; $('#select-sub').textContent = sub; show('#select'); };
$('#btn-host').addEventListener('click', () => startSelect('host', 'Your sweetheart gets the other car.'));
$('#driver-name').onchange=e=>saveDriver(e.target.value)
$('#driver-name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}
$('#view-cup').onclick=()=>$('#btn-hearts').click()
$('#sprint').onclick=()=>{
  saveDriver($('#driver-name').value)
  Object.assign(state,{myCar:'mnki',gameMode:'race',laps:settings.laps})
  chooseTrack('blossom')
}
$('#btn-cpu').addEventListener('click', () => startSelect('cpu', 'Beat the CPU for +75 pts or choose a kart and mode below.'));
$('#btn-join').addEventListener('click', () => { $('#join-status').textContent = ''; show('#join'); refreshHosts(); });
document.querySelectorAll('.card').forEach((card) => card.addEventListener('click', () => { state.myCar = card.dataset.car; show('#modes'); }));
document.querySelectorAll('.mode-card').forEach((c) => c.addEventListener('click', () => {
  state.gameMode = c.dataset.mode; settings.mode = state.gameMode; saveSettings(settings); showTracks();
}));

function pageTracks(reset=false){
  if(current==='#tracks')paginate($('#track-cards'),innerHeight<460?2:innerWidth<=600?4:6,reset)
}
addEventListener('resize',()=>pageTracks())
function showTracks() {
  const wrap = $('#track-cards'); wrap.innerHTML = '';
  for (const id of TRACK_IDS) {
    const def = TRACKS[id], best = getBest(id);
    const b = document.createElement('button'); b.className = 'track-card'; b.dataset.sfx = '';
    const km = (trackLength(def) / 1000).toFixed(1);
    b.innerHTML = `<div class="destination">${poster(id)}<canvas width="360" height="300"></canvas></div><div class="info"><h3>${def.long ? '🛣️ ' : ''}${def.name}</h3><p>${def.blurb}</p><div class="best">${km} km lap${best ? ` · best ${fmtTime(best.lap)}` : ''}</div></div>`;
    if(!canTravel(id)){b.disabled=true;b.querySelector('.best').textContent=id==='moon'?'🔒 Finish two races':'🔒 Dates & shop · '+routes[id].join(' ♥ or Lv ')}
    drawTrackPreview(b.querySelector('canvas'), def);
    b.addEventListener('click', () => chooseTrack(id));
    wrap.appendChild(b);
  }
  syncSeg('#laps-seg', 'laps', String(state.laps));
  show('#tracks');
  pageTracks(true)

}
const lapCounts=[1,2,3,5]
function syncLaps(n){
  for(const button of document.querySelectorAll('[data-laps]')){
    const selected=Number(button.dataset.laps)===n
    button.classList.toggle('on',selected)
    button.setAttribute('aria-pressed',String(selected))
  }
  const label=n+(n===1?' lap':' laps')
  $('#sprint').textContent='Quick race · '+label
  $('#quick').textContent='🎀 Quick private date · '+label
}
for(const bar of document.querySelectorAll('.lap-pick')){
  bar.innerHTML='<span>Laps</span>'+lapCounts.map(n=>'<button type="button" data-laps="'+n+'">'+n+'</button>').join('')
}
for(const button of document.querySelectorAll('[data-laps]')){
  button.onclick=()=>{
    const n=Number(button.dataset.laps)
    if(state.mode==='finale'){
      if(state.wantRematch.me||(state.kind==='online'&&!state.isHost))return
      state.nextLaps=n
      if(state.kind==='online')net?.send({t:'laps',round:state.round,laps:n})
    }else state.laps=n
    settings.laps=n;saveSettings(settings);syncLaps(n)
  }
}
syncLaps(settings.laps)
const lengthCache = new Map();
function trackLength(def) {
  if (!lengthCache.has(def)) lengthCache.set(def, new THREE.CatmullRomCurve3(def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal').getLength());
  return lengthCache.get(def);
}
function syncSeg(sel, attr, value) { document.querySelectorAll(`${sel} button`).forEach((b) => b.classList.toggle('on', b.dataset[attr] === value)); }

function drawTrackPreview(canvas, def) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, env = def.env;
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, hex(env.fog)); grad.addColorStop(1, hex(env.ground));
  g.fillStyle = '#38152fd4'; g.fillRect(0, 0, W, H);
  const curve = new THREE.CatmullRomCurve3(def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const pts = curve.getSpacedPoints(200);
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const s = Math.min((W - 60) / (maxX - minX), (H - 40) / (maxZ - minZ)), ox = (W - (maxX - minX) * s) / 2, oz = (H - (maxZ - minZ) * s) / 2;
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, c] of [[22, '#00000044'], [16, '#fff'], [10, '#ff7aa2']]) {
    g.lineWidth = w; g.strokeStyle = c; g.beginPath();
    pts.forEach((p, i) => { const x = ox + (p.x - minX) * s, y = oz + (p.z - minZ) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.stroke();
  }
  g.font = '34px sans-serif'; g.textAlign = 'center'; g.fillText('♥', ox + (pts[0].x - minX) * s, oz + (pts[0].z - minZ) * s + 12);
}

async function chooseTrack(id) {
  state.trackId = id;
  if (purpose === 'host') { hostRace(); return; }
  loader(`Off to ${TRACKS[id].name}…`);
  await Promise.all([carsReady, loadWorld(id),betweenRaces()]);
  startRace('cpu');
}

// ---------- settings ----------
function openSettings(from) {
  pairingUI();
  settingsReturn = from;
  $('#set-music').value = settings.music; $('#set-sfx').value = settings.sfx; $('#set-fps').checked = settings.showFps;
  $('#set-since').value = settings.since || ''; $('#set-note').value = settings.note || '';
  syncSeg('#set-quality', 'v', settings.quality); syncSeg('#set-camera', 'v', settings.camera);
  $('#set-autogas').checked = settings.autoGas; syncSeg('#set-steer', 'v', settings.steer);
  show('#settings');
}
$('#btn-settings').addEventListener('click', () => openSettings('#menu'));
$('#btn-pause-settings').addEventListener('click', () => openSettings('#pause'));
$('#btn-settings-done').addEventListener('click', () => { saveSettings(settings); updateCoupleLine(); show(settingsReturn); });
$('#set-music').addEventListener('input', (e) => { settings.music = Number(e.target.value); setVolumes(settings); });
$('#set-sfx').addEventListener('input', (e) => { settings.sfx = Number(e.target.value); setVolumes(settings); sfx('pop'); });
$('#set-fps').addEventListener('change', (e) => { settings.showFps = e.target.checked; $('#fps').classList.toggle('hidden', !settings.showFps); });
$('#set-autogas').addEventListener('change', (e) => { input.reset();settings.autoGas = e.target.checked; saveSettings(settings); applyTouchClasses(); });
let steeringRequest=0
async function changeSteering(want){
  const ticket=++steeringRequest
  input.reset()
  const ok=await input.setTilt(want==='tilt')
  if(ticket!==steeringRequest)return
  if(!ok){want='buttons';toast('Motion access unavailable. Using buttons.')}
  settings.steer=want; saveSettings(settings); syncSeg('#set-steer','v',want);applyTouchClasses()
  if(want==='tilt')setTimeout(()=>{
    if(ticket===steeringRequest&&input.axis===null){changeSteering('buttons');toast('No motion detected. Steering buttons are ready.')}
  },3000)
}
document.querySelectorAll('#set-steer button').forEach(b=>b.onclick=()=>changeSteering(b.dataset.v))
$('#btn-fullscreen').addEventListener('click', goFullscreen);
$('#set-since').addEventListener('change', (e) => { settings.since = e.target.value; saveSettings(settings); updateCoupleLine(); });
$('#set-note').addEventListener('input', (e) => { settings.note = e.target.value.slice(0, 48); saveSettings(settings); });
document.querySelectorAll('#set-quality button').forEach((b) => b.addEventListener('click', () => { settings.quality = b.dataset.v; syncSeg('#set-quality', 'v', b.dataset.v); applyQuality(); }));
document.querySelectorAll('#set-camera button').forEach((b) => b.addEventListener('click', () => { settings.camera = b.dataset.v; syncSeg('#set-camera', 'v', b.dataset.v); }));
$('#fps').classList.toggle('hidden', !settings.showFps);

// ---------- pause ----------
function pause(remote=false) {
  if (!['countdown', 'racing'].includes(state.mode) || current !== null) return;
  state.paused=true
  state.peerPause=remote===true
  if(state.kind==='online'&&!state.peerPause)net?.send({t:'freeze',round:state.round,paused:true})
  $('#btn-resume').disabled=state.peerPause
  state.pausedAt = performance.now();
  $('#switch').classList.toggle('hidden',!!tour||!!winter||state.kind!=='cpu')
  $('#pause-note').textContent = state.kind === 'online' ? (state.peerPause?'Partner paused · Waiting for resume':'Both racers paused') : '';
  $('#btn-restart').classList.toggle('hidden', !!tour||state.kind === 'online');
  input.reset();
  show('#pause');
}
function resume(remote=false) {
  if(!state.paused||state.peerPause!==(remote===true))return
  if(remote!==true&&state.kind==='online')net?.send({t:'freeze',round:state.round,paused:false})
  state.peerPause=false
  $('#btn-resume').disabled=false
  input.reset()
  if (state.paused) {
    const d = performance.now() - state.pausedAt;
    state.startAt += d; if (state.me) state.me.lapStart += d; if (state.rival?.laps) state.rival.lapStart += d;
  }
  state.paused = false; show(null);
}
$('#switch').onclick=()=>{funnel.close('switch_track');toMenu();purpose='cpu';showTracks()}
$('#btn-pause').addEventListener('click', ()=>pause());
$('#btn-resume').addEventListener('click', ()=>resume());
$('#btn-restart').addEventListener('click', () => startRace(state.kind));
$('#btn-quit').addEventListener('click', toMenu);
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (current === null) pause(); else if (current === '#pause') resume(); else if (current === '#settings' && settingsReturn === '#pause') show('#pause');
  }
  const em = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[e.code];
  if (em !== undefined && current === null) sendEmote(em);
  if (current === null && state.me) {
    if (e.code === 'KeyH') sendHonk();
    if (e.code === 'KeyM') nextStation();
    if (e.code === 'KeyQ') toggleChat();
  }
});
document.querySelectorAll('#emotes button').forEach((b) => b.addEventListener('click', () => { sendEmote(Number(b.dataset.emote)); toggleChat(false); }));

// ---------- flirting & teasing: honk, flirt lines, heart trail, shared radio ----------
const phraseBox = $('#phrases');
PHRASES.forEach((p, i) => { const b = document.createElement('button'); b.textContent = p; b.addEventListener('click', () => { sendPhrase(i); toggleChat(false); }); phraseBox.appendChild(b); });
function toggleChat(open) {
  const panel = $('#chat-panel'), show = open ?? panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !show); $('#btn-chat').classList.toggle('on', show);
}
$('#btn-chat').addEventListener('click', () => toggleChat());
$('#btn-honk').addEventListener('click', () => sendHonk());
$('#btn-radio').addEventListener('click', () => nextStation());
const cool = {};
const ready = (k, ms) => { const t = performance.now(); if ((cool[k] || 0) > t) return false; cool[k] = t + ms; return true; };
const partnerCar = () => (state.rival ? cars[state.rival.id] : null);
function cpuAnswers(fn, chance = 0.6) { if (state.kind === 'cpu' && state.rival && Math.random() < chance) setTimeout(() => { if (state.rival && state.mode !== 'menu') fn(); }, 700 + Math.random() * 900); }

function sendHonk() {
  if (!state.me || !ready('honk', 700)) return;
  honk(); emotes.show(cars[state.myCar], '📯');
  if (state.kind === 'online') net?.send({ t: 'honk' });
  cpuAnswers(() => { honk(0.22); emotes.show(partnerCar(), '📯'); }, 0.4);
}
function sendPhrase(i) {
  if (!state.me || !ready('chat', 900)) return;
  state.flirted=true; emotes.say(cars[state.myCar], PHRASES[i]); duet(state.myCar);
  if (state.kind === 'online') net?.send({ t: 'chat', i });
  cpuAnswers(() => {duet(state.rival.id); emotes.say(partnerCar(), REPLIES[Math.floor(Math.random() * REPLIES.length)]);});
}
/** Radio: the music both of you hear. Changing the station changes it for your sweetheart too. */
function setStation(i, by) {
  state.station = i;
  const st = STATIONS[i];
  if (st.file) playMusic(st.file, st.intro || null); else playMusic(null);
  const label = $('#radio-name');
  label.textContent = `📻 ${by ? `${by} tuned to ` : ''}${st.name}${st.file ? ' 🎶' : ''}`;
  label.classList.add('show'); clearTimeout(setStation.t); setStation.t = setTimeout(() => label.classList.remove('show'), 2600);
}
function nextStation() {
  if (!state.me || !ready('radio', 300)) return;
  const i = ((state.station ?? -1) + 1) % STATIONS.length;
  setStation(i);
  if (state.kind === 'online') net?.send({ t: 'radio', i });
}
/** Tease automatically when you overtake each other (Love Race). */
function overtakeTease(now) {
  if (state.gameMode !== 'race' || !state.rival || state.mode !== 'racing' || now - state.startAt < 4000) return;
  const ahead = amAhead();
  if (state.wasAhead !== undefined && ahead !== state.wasAhead && ready('tease', 6000)) {
    if (ahead) { const line = OVERTAKE[Math.floor(Math.random() * OVERTAKE.length)]; emotes.say(cars[state.myCar], line); if (state.kind === 'online') net?.send({ t: 'say', text: line }); }
    else if (state.kind === 'cpu') emotes.say(partnerCar(), OVERTAKE[Math.floor(Math.random() * OVERTAKE.length)]);
    else emotes.say(cars[state.myCar], PASSED[Math.floor(Math.random() * PASSED.length)]);
  }
  state.wasAhead = ahead;
}

// ---------- networking ----------
const pairKey='mnkiswan-pair-v1';
const validPair=id=>typeof id==='string' && /^[0-9a-f]{32}$/.test(id);
let savedPair=null, pairing=null, returning=false, pairRegion=null;
try{
  const data=JSON.parse(window.saves.getItem(pairKey)||'null');
  if(data && validPair(data.id) && Object.hasOwn(CARS,data.car) &&
     Object.hasOwn(TRACKS,data.track) && [1,2,3,5].includes(data.laps) &&
     ['race','together','ribbon'].includes(data.mode)) savedPair=data;
}catch{}
function pairingUI(){
  $('#btn-reunite').classList.toggle('hidden',!savedPair || !bridge.multiplayer?.isSupported);
  $('#saved-pair').classList.toggle('hidden',!savedPair || state.mode!=='menu');
  $('#forget-pair').textContent='Forget partner';
}
function rememberPair(){
  if(!validPair(pairing))return;
  if(savedPair?.id!==pairing)clearDuo()
  savedPair={id:pairing,region:pairRegion,car:state.myCar,track:state.trackId,laps:state.laps,mode:state.gameMode,stage};
  pairingUI();
  window.saves.setItem(pairKey,JSON.stringify(savedPair)).catch(()=>toast('Could not save your partner on this device.'));
}
$('#forget-pair').onclick=async()=>{
  const b=$('#forget-pair');
  if(b.textContent==='Forget partner'){ b.textContent='Tap to confirm';return }
  try{
    await window.saves.setItem(pairKey,'null');
    savedPair=null; pairing=null; clearDuo();pairingUI(); toast('Partner forgotten on this device.');
  }catch{toast('Could not forget partner. Try again.')}
};
let publicRace=false,scanId=0
const nickname=s=>typeof s==='string'?s.replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim().slice(0,18):''
function trackPicker(next,initial,prefix=''){
  function choose(id){
    next.value=id
    if(next.id==='next-place'){if(state.mode==='finale'){state.dateChoice=id;nextStop();sendDate()}}
    else next.innerHTML=poster(id)+'<span>'+prefix+TRACKS[id].name+'</span>'
    $('#places').close()
  }
  choose(initial)
  next.onclick=()=>{
    const grid=$('#postcards')
    grid.replaceChildren()
    for(const id of TRACK_IDS.filter(id=>canTravel(id)||id===initial)){
      const card=document.createElement('button')
      card.innerHTML=poster(id)+'<span>'+TRACKS[id].name+'</span>'
      card.classList.toggle('picked',id===next.value)
      card.onclick=()=>choose(id)
      grid.append(card)
    }
    $('#places').showModal()
  }
  $('#close-places').onclick=()=>$('#places').close()
}
$('#named').onclick=()=>{stage=-1;state.laps=settings.laps;syncLaps(state.laps);
  trackPicker($('#public-track'),'blossom')
  $('#name-box').showModal()
  $('#nickname').focus()
}
$('#close-name').onclick=()=>$('#name-box').close()
$('#nickname').oninput=e=>e.target.setCustomValidity('')
$('#nickname').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#open-room').click()}
}
$('#open-room').onclick=()=>{
  const input=$('#nickname'),name=nickname(input.value)
  if(!name||name!==input.value.trim()){
    input.setCustomValidity('Use letters, numbers, spaces, hyphens or underscores.')
    input.reportValidity();return
  }
  $('#name-box').close()
  Object.assign(state,{myCar:'mnki',trackId:$('#public-track').value,gameMode:$('#public-mode').value})
  hostRace(name)
}
async function refreshHosts(){
  const n=++scanId,list=$('#host-list'),seen=new Set()
  const active=()=>n===scanId&&current==='#join'&&state.mode!=='lobby'
  list.textContent='Looking for racers…'
  try{
    await browseRooms(active,rooms=>{
      for(const {properties:p} of rooms){
        const id=p?.joinCode
        const name=nickname(p?.name)
        if(!p?.inviteOnly||id===idleCode||!name||seen.has(id)||!/^[A-Z0-9]{8}$/.test(id)||!Object.hasOwn(TRACKS,p.track))continue
        if(!seen.size)list.replaceChildren()
        seen.add(id)
        const b=document.createElement('button')
        const detail=document.createElement('small')
        detail.textContent=(p.idle?'Online · Available':(p.quick?'Quick Play '+p.quick+'/15 · ':p.live?'Solo · ':'')+TRACKS[p.track].name)+'  ·  Invite 💌'
        const label=document.createElement('span')
        label.textContent=name
        label.append(detail)
        b.append(label)
        b.onclick=()=>joinRace(id,true)
        list.append(b)
      }
    },bridge.multiplayer,!!idle)
    if(active()&&!seen.size)list.textContent='No available racers yet. Invite a friend or refresh.'
  }catch{if(active())list.textContent='Could not load racers. Tap refresh to try again.'}
}
$('#refresh-rooms').onclick=refreshHosts
setInterval(()=>{if(current==='#join'&&state.mode!=='lobby'&&!document.hidden&&!$('#host-list').textContent.startsWith('Looking'))refreshHosts()},8000)
$('#quick').onclick=()=>{
  Object.assign(state,{myCar:'mnki',trackId:'blossom',laps:settings.laps,gameMode:'ribbon'})
  hostRace()
}
function roomView(repeat){
  $('#manual').hidden=true
  publicRace=false
  $('#retry-room').classList.add('hidden')
  returning=repeat;
  $('#room-title').textContent=repeat?'Your next date':'Invite your sweetheart';
  for(const id of ['#room-code','#btn-copy'])$(id).classList.toggle('hidden',repeat);
  $('#room-help').textContent=repeat?'Both players tap Race together again. No code needed.':'Share an invite or use the code below. Your partner is saved after joining.';
}
$('#btn-reunite').onclick=async()=>{
  if(!savedPair || state.mode!=='menu')return;
  roomView(true);stage=savedPair.stage??-1;
  pairing=savedPair.id;pairRegion=savedPair.region;
  Object.assign(state,{isHost:false,kind:'online',mode:'lobby',myCar:savedPair.car,trackId:savedPair.track,laps:savedPair.laps,gameMode:savedPair.mode});
  $('#lobby-track').textContent=TRACKS[state.trackId].name+' · '+modeName(state.gameMode);
  $('#lobby-status').textContent='Finding your sweetheart…';
  show('#lobby');
  makeNet();
  const session=net;
  await session.reconnect(pairing,pairRegion);
  if(net===session && state.mode==='lobby' && state.isHost)$('#lobby-status').textContent='Waiting for your sweetheart… 💗';
  if(net===session)setTimeout(()=>{
    if(net===session && state.mode==='lobby')$('#room-help').textContent='Still waiting? Both players need the same saved pairing. If either cleared their saves, use a new invite.';
  },30000);
};
// An open solo ride owns a waiting room, but stays fully solo until a guest
// has loaded the track. Never list private pair IDs, account names or notes.
const openKey='mnkiswan-public-ride'
const alias=['Peach','Rose','Moon','Swift','Cherry','Sunny'][Math.floor(Math.random()*6)]+' '+(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000)
const openRide=$('#solo-open')
$('#solo-switch').lastChild.textContent=' '+alias+' · Invites'
openRide.checked=window.saves.getItem(openKey)!=='off'
openRide.onchange=()=>{syncIdle();window.saves.setItem(openKey,openRide.checked?'on':'off').catch(()=>{})}
let idle=null,idleCode='',offerTimer,inviting=false,heldRace=false
const offer=$('#offer')
function clearOffer(){
  clearTimeout(offerTimer)
  offer.close()
  if(heldRace){heldRace=false;if(current==='#pause'&&state.paused)resume()}
  inviting=false
}
function leaveIdle(){
  if(!idle)return
  idle.close()
  if(net===idle)net=null
  idle=null;idleCode=''
  clearOffer()
}
function syncIdle(){
  if(!bridge.multiplayer?.isSupported||!openRide.checked||state.mode!=='menu'||!['#menu','#join'].includes(current)){
    leaveIdle()
    return
  }
  if(net||idle||document.hidden)return
  makeNet()
  const session=idle=net
  session.host({name:alias,idle:true,track:'blossom',mode:'race'}).then(code=>{
    if(idle===session&&code)idleCode=code
  })
}
setInterval(syncIdle,10000)
document.addEventListener('visibilitychange',syncIdle)
function requestRace(name,setup){
  const session=net,atHome=session===idle
  inviting=true
  if(!atHome&&state.kind==='cpu'&&!state.paused&&current===null){pause();heldRace=state.paused}
  const racer=nickname(name)||'A racer'
  offer.querySelector('p').textContent=racer+(tour?' wants the AI seat · '+tally()+' · Keep racing?':atHome?' invited you to Cherry Blossom Lane · 1 lap':' invites you to start together. Accepting ends this solo run.')
  function decline(){
    if(net!==session||!inviting)return
    session.send({t:'declined'})
    clearOffer()
    session.close();net=null
    if(atHome){idle=null;idleCode='';syncIdle()}
    else{clearSolo();listSolo()}
  }
  $('#no-ride').onclick=decline
  offer.oncancel=e=>{e.preventDefault();decline()}
  $('#yes-ride').onclick=()=>{
    if(net!==session||!inviting)return
    const solo=!atHome&&state.kind==='cpu'
    if(solo)heldRace=false
    clearOffer()
    if(solo&&tour)return offerSeat()
    if(solo){
      funnel.close('accepted_invite')
      input.reset();stopEngines()
      for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
      state.mode='lobby';state.kind='online';state.paused=false
      soloCode='';$('#invite-live').hidden=true
      show('#join');$('#join-status').textContent='Starting together · '+TRACKS[state.trackId].name
    }
    if(atHome){
      for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
      idle=null;idleCode='';stage=-1;publicRace=true;pairing=null;returning=false
      Object.assign(state,{kind:'online',mode:'lobby',isHost:true,myCar:'mnki',trackId:'blossom',laps:1,gameMode:'race'})
      show('#join')
      $('#join-status').textContent='Invite accepted · Loading race…'
    }
    setup()
  }
  offer.showModal()
  offerTimer=setTimeout(decline,20000)
}

let soloCode=''
function clearSolo(){
  soloCode=''
  $('#invite-live').hidden=true
  if(state.kind==='cpu'){clearOffer();net?.close();net=null}
}
function listSolo(){
  if(!bridge.multiplayer?.isSupported||!openRide.checked||state.kind!=='cpu')return
  publicRace=true;pairing=null;returning=false;state.isHost=true
  makeNet()
  const session=net
  session.host({name:alias,track:state.trackId,mode:state.gameMode,live:true,quick:tour?tour.index+1:0,event:stage>=0}).then(code=>{
    if(net!==session||!code||state.kind!=='cpu')return
    soloCode=code;$('#invite-live').hidden=false
    $('#invite-live').textContent='Invite · '+alias
  })
}
$('#invite-live').onclick=async()=>{
  if(!soloCode)return
  const url='https://playgama.ai/play/gw47elqfgqvv6p?payload='+soloCode
  try{
    if(navigator.share)await navigator.share({title:'Join my race',url})
    else{await navigator.clipboard.writeText(url);toast('Race invite copied!')}
  }catch{ $('#pause-note').textContent='Join code · '+soloCode }
}
function makeNet() {
  leaveIdle()
  net = createNet({
    alias,
    matchRole:host=>{state.isHost=host},
    onOpen: name => {
      const setup=()=>{
      if(!state.isHost)return;
      pairRegion=bridge.multiplayer.region||null;
      net.breakReady=betweenRaces()
      net.send({ t: 'setup', stage, listed:publicRace, hostCar: state.myCar, pair:pairing, region:pairRegion, look:look(), track: state.trackId, laps: state.laps, mode: state.gameMode, note: publicRace?'':myNote() })
      }
      if(net===idle||publicRace)requestRace(name,setup)
      else setup()
    },
    onMessage: packet=>{
      if(inviting||idle)return
      if(packet.t==='declined'&&!state.isHost&&state.mode==='lobby'){
        net.close();net=null;state.mode='menu'
        $('#join-status').textContent='Invite declined or expired'
        syncIdle();refreshHosts()
        return
      }
      if(packet.t.startsWith('q-'))return quickPacket(packet)
      handleMessage(packet)
    },
    onClose: (reason) => {
      clearOffer()
      if(idle){idle=null;idleCode='';net=null;return}
      if (state.mode === 'menu') return
      net=null
      if(tour){
        if(state.mode==='joining'){toMenu();toast(reason);return}
        if(state.mode==='tour')return soloAgain()
        if(state.mode==='waiting'){soloAgain();awardLap(state.myCar);return}
        if(state.mode==='finale'){state.kind='cpu';state.wantRematch.me=false;$('#result-status').textContent='Partner left · Start a new solo tour';return}
        cancelSeat()
      }
      if(state.kind==='cpu'){
        const relist=!!soloCode
        clearSolo()
        if(relist&&['racing','countdown'].includes(state.mode))listSolo()
        return
      }
      if(state.peerPause&&state.paused)resume(true)
      if(state.finishTime!==null&&['done','finale'].includes(state.mode)){
        $('#btn-rematch').disabled=true;$('#next-stop').disabled=true;$('#result-status').textContent='Partner left · Return to menu'
        return
      }
      if(state.second && state.mode==='racing'){
        $('#btn-rematch').disabled=true
        toast('Partner left · You can still finish')
        return
      }
      if(state.kind==='online' && (state.mode==='racing'||tour&&state.mode==='countdown') && state.rival?.finishTime===null && !state.second){
        const r=state.rival,car=cars[r.id],track=world.track
        const driving=createDriving(car,track,world.scenery.colliders)
        const laps=createLapCounter(track.N,state.laps),snap=state.me.laps.snapshot()
        if(tour&&Number.isFinite(r.progress)){
          const f=Math.min(.999,Math.max(0,r.progress))
          snap.last=r.progress<0?track.N-6:Math.floor(f*track.N)
          snap.passed=[.25,.5,.75].filter(c=>c<=f)
        }
        laps.restore(snap)
        const i=snap.last<0?track.N-6:snap.last,t=track.tangents[i]
        driving.place(track.pts[i].clone().addScaledVector(track.normals[i],3.2),Math.atan2(-t.x,-t.z))
        driving.protect()
        state.rival={id:r.id,driving,laps,ai:createAI(car,track,driving,.9,state.gameMode!=='race',!!tour),finishTime:null,lapStart:performance.now(),engine:r.engine,v:0,item:null,itemTimer:0}
        state.kind='cpu';state.dropIn=true
        dialogue=conversation($('#banter'),window.saves)
        toast('Partner left · AI is back')
        if(state.isHost||tour)listSolo()
        return
      }
      if (['racing', 'countdown', 'done', 'finale'].includes(state.mode)) {
        toast(reason);
        ribbon.clear(); state.kind = 'cpu-gone'; if (state.rival) { cars[state.rival.id].visible = false; state.rival.engine?.stop(); state.rival = null; }
        $('#partner-route').hidden=true;$('#hud-rival').textContent = 'Your sweetheart disconnected'; $('#btn-rematch').disabled = true;
      } else if(current==='#join'&&state.isHost){
        toMenu();toast('Partner left before the start')
      } else if (returning) { toMenu();toast('Could not reconnect. Try again or use a new code.');
      } else if (!state.isHost) {
        net?.close(); net = null; state.mode = 'menu';
        $('#join-status').textContent = reason; show('#join');
      } else if(current==='#lobby'){
        state.mode='menu'
        $('#lobby-status').textContent=reason
        $('#retry-room').classList.remove('hidden')
        $('#btn-copy').classList.add('hidden')
      } else { toast(reason); toMenu(); }
    },
  });
}

async function hostRace(name) {
  roomView(false);
  $('#retry-room').onclick=()=>hostRace(name)
  publicRace=!!name
  if(publicRace){
    $('#room-title').textContent=name
    $('#room-help').textContent='Choose Online racers and tap your nickname to send an invitation.'
    $('#btn-copy').classList.add('hidden')
    $('#room-code').classList.add('hidden')
  }
  pairing=publicRace?null:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  state.isHost = true; state.kind = 'online';
  const code = '…';
  $('#room-code').textContent = code;
  $('#lobby-track').textContent = `${modeName(state.gameMode)} · ${TRACKS[state.trackId].name} · ${state.laps} lap${state.laps > 1 ? 's' : ''}`;
  if(stage>=0)$('#lobby-track').textContent=stops[stage][1]+(state.gameMode==='race'?' · Smash duel':' · Team up')
  $('#lobby-status').textContent = 'Opening the room…';
  show('#lobby'); state.mode = 'lobby';
  loadWorld(state.trackId);
  makeNet();
  const session=net;
  const slow=setTimeout(()=>{
    if(net===session&&current==='#lobby')$('#lobby-status').textContent='Still connecting to Playgama… You can cancel and retry.'
  },9000)
  const id=await session.host(name?{name,track:state.trackId,mode:state.gameMode}:null);
  clearTimeout(slow)
  if(net!==session || !id)return;
  $('#room-code').textContent=id;
  if(name)$('#room-title').textContent=name+' · '+id.slice(-3)
  $('#btn-copy').textContent=bridge.multiplayer.isInviteSupported?'Send invite':'Share invite';
  $('#lobby-status').textContent = 'Waiting for your sweetheart… 💗';
}
$('#btn-copy').addEventListener('click', async () => {
  const code=$('#room-code').textContent;
  if(code.length!==8)return;
  try {
    if(bridge.multiplayer.isInviteSupported) await bridge.multiplayer.inviteToRoom({text:'Race with me!'})
    else {
      const text='Race with me ♥ Room '+code+' — https://playgama.ai/play/gw47elqfgqvv6p?payload='+code+' · Choose Join and paste this invitation.'
      if(navigator.share){
        try{await navigator.share({text})}
        catch(e){
          if(e.name==='AbortError')return
          await navigator.clipboard.writeText(text);toast('Invite copied!')
        }
      }
      else {await navigator.clipboard.writeText(text);toast('Invite copied!')}
    }
  } catch {
    const area=$('#manual')
    area.value='Race with me ♥ https://playgama.ai/play/gw47elqfgqvv6p?payload='+code+' — Join with '+code
    area.hidden=false;area.select()
  }
});

function joinRace(code,listed=false) {
  code = code.trim().toUpperCase();
  code=code.match(/(?:ROOM\s+|[?&](?:PAYLOAD|MULTIPLAYER_ROOM)=)([A-Z0-9]{8})\b/)?.[1]||code
  if(state.mode==='lobby')return;
  if (!/^[A-Z0-9]{8}$/.test(code)) { $('#join-status').textContent = 'Enter all 8 characters.'; return; }
  returning=false;pairing=null;publicRace=listed;
  state.isHost = false; state.kind = 'online'; state.mode = 'lobby';
  $('#join-status').textContent = listed?'Invite sent · Waiting for acceptance…':'Connecting…';
  makeNet(); const sent=net
  sent.join(code)
  if(listed)setTimeout(()=>{
    if(net===sent&&state.mode==='lobby'&&$('#join-status').textContent.startsWith('Invite sent')){
      toMenu();toast('Invite expired')
    }
  },30000)
}
$('#btn-join-go').addEventListener('click', () => joinRace($('#join-code').value));
$('#join-code').addEventListener('input',e=>{
  if(/[?&](?:payload|multiplayer_room)=[a-z0-9]{8}\b/i.test(e.target.value))joinRace(e.target.value)
})
$('#join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRace(e.target.value); });

const clock = { samples: [], offset: null, rtt: 0 };
function noteOffset(sent) {
  clock.samples.push(performance.now() - sent); if (clock.samples.length > 90) clock.samples.shift();
  clock.offset = Math.min(...clock.samples);
}

async function handleMessage(m) {
  const r = state.rival, session=net;
  if(!session)return
  if(state.kind!=='online')return
  if(tour&&(['finish','go','switch','setup','ready','rematch','laps','date','still-racing'].includes(m.t)||
    m.t==='s'&&m.round!==state.round||['tour','joining','waiting'].includes(state.mode)))return
  switch (m.t) {
    case 'freeze':
      if(m.round!==state.round||!['racing','countdown'].includes(state.mode))return
      if(m.paused===true)pause(true)
      else if(m.paused===false)resume(true)
      return
    case 'full': toast('That date already has two people.'); toMenu(); break;
    case 'setup':
      if(state.isHost || state.mode!=='lobby' || !Object.hasOwn(TRACKS,m.track) || !Object.hasOwn(CARS,m.hostCar) || ![1,2,3,5].includes(m.laps) || !['race','together','ribbon'].includes(m.mode))return;
      if(returning && m.pair!==pairing){toMenu();toast('Pairing changed. Use a new code.');return}
      publicRace=publicRace||m.listed===true
      pairing=!publicRace&&validPair(m.pair)?m.pair:null;
      pairRegion=typeof m.region==='string' && /^[a-z0-9_-]{1,32}$/i.test(m.region)?m.region:null;
      stage=Number.isInteger(m.stage)&&stops[m.stage]?.[0]===m.track?m.stage:-1;state.hostLook=m.look; state.myCar = other(m.hostCar); state.trackId = m.track; state.laps = m.laps; state.gameMode = m.mode || 'race'; state.partnerNote = publicRace?'':m.note || '';
      $(returning?'#lobby-status':'#join-status').textContent = `Connected! You're ${NAME[state.myCar]} at ${TRACKS[m.track].name}. Loading… 💗`;
      await Promise.all([carsReady, loadWorld(m.track),m.live?null:betweenRaces()]);
      if(net!==session)return;
      net.send({ t: 'ready', canRemember:!!pairing,garden:returning&&pairing&&pairing===savedPair?.id?home():null, note: publicRace?'':myNote() });
      break;
    case 'ready':
      if(!state.isHost || state.mode!=='lobby')return;
      state.partnerNote = publicRace?'':m.note || '';
      $('#lobby-status').textContent = 'Your sweetheart is here! 💞';
      await Promise.all([carsReady, loadWorld(state.trackId),session.breakReady]);
      if(net!==session||state.mode!=='lobby')return;
      if(m.canRemember){rememberPair();if(returning&&pairing)mergeHome(m.garden)}
      state.round=crypto.getRandomValues(new Uint32Array(1))[0];net.send({ t: 'go',round:state.round,laps:state.laps,garden:pairing&&pairing===savedPair?.id?home():null }); startRace('online');
      break;
    case 'go':
      if(!state.isHost && (state.mode==='lobby'||(state.mode==='finale'&&state.wantRematch.me&&state.round!==m.round))){
        if(state.mode==='lobby')rememberPair();
        if(pairing&&pairing===savedPair?.id)mergeHome(m.garden)
        if(lapCounts.includes(m.laps))state.laps=m.laps
        state.round=m.round;startRace('online');
      }
      break;
    case 's': {
      if(state.finishTime!==null)break
      if (!r || !r.snaps) break;
      noteOffset(m.ts);
      r.lastUpdate=performance.now(); const snaps = r.snaps;
      if (!snaps.length || m.ts > snaps[snaps.length - 1].ts) snaps.push(m);
      else if (!snaps.some((s) => s.ts === m.ts)) { snaps.push(m); snaps.sort((a, b) => a.ts - b.ts); }
      if (snaps.length > 40) snaps.splice(0, snaps.length - 40);
      if (m.ts >= (r.newest || 0)) { r.newest = m.ts; r.progress = m.p; r.lap = m.l; state.bond.energy=!state.isHost&&Number.isFinite(m.energy)?m.energy:state.bond.energy; state.partnerLove = m.lv ?? state.partnerLove; }
      r.lastSeen = performance.now();
      break;
    }
    case 'ping': net.send({ t: 'pong', ts: m.ts }); break;
    case 'pong': clock.rtt = performance.now() - m.ts; break;
    case 'snow':
      if(winter&&m.round===state.round&&Number.isInteger(m.points)&&m.points>=0&&m.points<100000){
        partnerPoints=Math.max(partnerPoints,m.points)
        if(state.finishTime!==null)updateResults()
      }
      break
    case 'still-racing':
      if(m.round===state.round&&state.finishTime!==null&&r&&!r.stopped&&r.finishTime===null){
        state.ack=true
        if(!state.wantRematch.me)$('#result-status').textContent=NAME[r.id]+' is still racing 💗'
      }
      break
    case 'finish': {
      if(!r||m.round!==state.round||!['racing','countdown','done','finale'].includes(state.mode)||!Number.isFinite(m.time)||m.time<=0)return
      if(winter&&Number.isInteger(m.snow)&&m.snow>=0&&m.snow<100000)partnerPoints=m.snow
      if(m.crossed===false&&state.finishTime===null)return
      if(Number.isInteger(m.hearts)&&m.hearts>=0&&m.hearts<10000)state.partnerHearts=m.hearts
      if(Number.isFinite(m.love))state.partnerLove=Math.min(100,Math.max(0,m.love))
      if(m.crossed===false){
        r.stopped=true
        if(Number.isFinite(m.distance))r.stoppedAt=Math.max(0,Math.min(99,Math.floor(m.distance)))
      }else r.finishTime=m.time
      if(m.second)r.second=true
      if(state.finishTime===null){
        if(!state.second){
          state.second=true
          $('#choice strong').textContent=NAME[r.id]+' finished! Keep going?'
          $('#choice').hidden=false
          cars[r.id].visible=false
          r.engine.stop();r.v=0;state.me.driving.slipstream=0
          state.moment=0;state.loveBonus='';ribbon.clear()
        }
        session.send({t:'still-racing',round:state.round})
      }else{
        state.confirmed=true
        if(!m.reply)session.send(finishPacket(true))
        if(state.ack&&!state.wantRematch.me&&!state.wantRematch.them)$('#result-status').textContent=NAME[r.id]+(r.stopped?' ended the race':' finished! 💞')
        updateResults()
      }
      break
    }
    case 'move':
      if(m.round===state.round&&state.mode==='finale'&&ready('partnerMove',750))perform(m.i,true)
      break
    case 'emote': if (r) { emotes.show(cars[r.id], EMOTES[m.e]); sfx('pop', { volume: 0.6, rate: 1.3 }); } break;
    case 'honk': if (r) { honk(0.3); emotes.show(cars[r.id], '📯'); } break;
    case 'chat': if (r && PHRASES[m.i]) { emotes.say(cars[r.id], PHRASES[m.i]); duet(r.id); } break;
    case 'say': if (r && typeof m.text === 'string') emotes.say(cars[r.id], m.text.slice(0, 40)); break;
    case 'radio': if (STATIONS[m.i]) setStation(m.i, r ? NAME[r.id] : ''); break;
    case 'hands': if(r && state.gameMode !== 'race' && !state.heldHands){state.heldHands=true;state.love=Math.min(100,state.love+5);duet('hands');banner('Hand in hand! +5 love 💞',1600)} break;
    case 'heart': if(r && state.mode==='racing')state.partnerHearts++;collect.takeHeart(m.i); break;
    case 'box': collect.takeBox(m.i); break;
    case 'affection': if(r&&state.mode==='racing'&&ready('received',2400))flyingKiss(true);break
    case 'nudge': if(r&&state.mode==='racing')react();break
    case 'gift': gift(m.k,true); break;
    case 'bond': if(r&&!state.isHost&&state.mode==='racing'&&state.gameMode==='ribbon')celebrate(m.spin===true);break
    case 'item': if(state.gameMode==='race')remoteItem(m); break;
    case 'kissed': if (r) { emotes.show(cars[r.id], '😵'); banner('Your kiss landed! 😘', 1200); } break;
    case 'switch':
      if(state.isHost||!state.wantRematch.me||state.mode!=='finale'||!Object.hasOwn(TRACKS,m.track))return
      state.trackId=m.track
      state.mode='lobby';endFinale();loader('Next Date · '+TRACKS[m.track].name)
      await loadWorld(m.track)
      if(net===session)net.send({t:'ready',canRemember:!!pairing,garden:returning&&pairing&&pairing===savedPair?.id?home():null,note:publicRace?'':myNote()})
      break
    case 'laps':
      if(!state.isHost&&m.round===state.round&&lapCounts.includes(m.laps)){
        state.nextLaps=m.laps
        if(state.mode==='finale')syncLaps(m.laps)
      }
      break
    case 'date':
      if(!state.isHost&&m.round===state.round&&Object.hasOwn(TRACKS,m.id)){
        state.proposed=m.id
        if(state.mode==='finale')nextStop()
      }
      break
    case 'rematch':
      if(m.round!==state.round)return
      state.wantRematch.them = true;
      if (state.wantRematch.me) beginRematch(); else $('#result-status').textContent = 'Your sweetheart wants another go! 💕';
      break;
  }
}

// ---------- emotes & items ----------
function sendEmote(i) {
  if (!state.me) return;
  emotes.show(cars[state.myCar], EMOTES[i]); sfx('pop', { volume: 0.6, rate: 1.3 });
  if (state.kind === 'online') net?.send({ t: 'emote', e: i });
  else if (state.kind === 'cpu' && state.rival && Math.random() < 0.7) {
    setTimeout(() => { if (state.rival) emotes.show(cars[state.rival.id], EMOTES[[0, 1, 2, 3][Math.floor(Math.random() * 4)]]); }, 600 + Math.random() * 600);
  }
}
function setItem(k) {
  state.me.item = k;
  $('#item-slot').classList.toggle('hidden', !k);
  if(k&&winter){$('#item-icon').textContent='💋';return}
  if (k) { $('#item-icon').textContent = ITEMS[k].icon; banner(`${ITEMS[k].icon} ${ITEMS[k].name}!`, 1000); }
}
function flyingKiss(incoming){
  const mine=cars[state.myCar],other=partnerCar()
  if(!other)return
  state.kisses++
  const from=incoming?other:mine,to=incoming?mine:other
  const race=state.me
  from.userData.glow=performance.now()+12000
  emotes.show(from,'😘');duet('kiss')
  itemFx.kiss(from,()=>to.position,()=>{
    if(state.me!==race||state.mode!=='racing')return
    emotes.show(to,'🥰');itemFx.burst(to.position.clone().setY(to.position.y+2),0xff5488)
  })
}
$('#send-love').onclick=()=>{
  if(!state.rival||state.mode!=='racing'||!ready('sendLove',3000))return
  state.flirted=true
  flyingKiss(false)
  if(state.kind==='online')net?.send({t:'affection'})
  else if(state.kind==='cpu'){
    const race=state.me
    setTimeout(()=>{if(state.me===race&&state.mode==='racing'&&ready('cpuKiss',45000))flyingKiss(true)},1500)
  }
}
function react(){
  if(!ready('blush',2700))return false
  const pair=[['😳','🤭'],['😘','🥰'],['😂','🙈']][state.reaction++%3]
  emotes.show(cars.mnki,pair[0]);emotes.show(cars.swan,pair[1])
  const p=cars.mnki.position.clone().lerp(cars.swan.position,.5)
  p.y+=1.5;itemFx.burst(p,0xff6699);duet('heart')
  return true
}
function gift(k,incoming){
  const r=state.rival,me=state.me,b=state.bond
  if(!r||state.mode!=='racing')return
  const target=incoming?me.driving:r.driving
  if(state.gameMode!=='race'){
    if(k==='smooch'){target?.boost(2);flyingKiss(incoming)}
    else if(k==='shield')target?.protect()
    else if(k==='wings'){me.driving.fly();r.driving?.fly()}
    else if(k==='magnet'){
      const a=cars[state.myCar].position,c=cars[r.id].position,d=a.distanceTo(c)
      if(d>5&&d<18){
        me.driving.pull((c.x-a.x)/d,(c.z-a.z)/d,.28)
        r.driving?.pull((a.x-c.x)/d,(a.z-c.z)/d,.28)
      }else if(!amAhead())me.driving.boost(1.5)
      else if(d>=18)r.driving?.boost(1.5)
    }else if(k==='roses'){
      const car=cars[incoming?r.id:state.myCar]
      itemFx.petals(car.position.x,car.position.y,car.position.z)
      if(incoming||r.driving){b.roses=5;b.next=0;b.fromMe=!incoming}
    }else return
  }else return
  if(k!=='smooch')emotes.show(cars[incoming?r.id:state.myCar],ITEMS[k].icon)
  banner(ITEMS[k].icon+' '+ITEMS[k].name,1300)
  if(!incoming&&state.kind==='online')net.send({t:'gift',k})
}
function celebrate(spin){
  const b=state.bond
  if(spin){b.spin=.68;banner('Double twirl! 💫',900)}
  else{
    state.rainbows++;b.cool=6;b.energy=0
    state.me.driving.boost(2.3);state.rival.driving?.boost(2.3)
    duet('hands');banner('Rainbow boost! 🌈',1400)
  }
  if(state.isHost&&state.kind==='online')net.send({t:'bond',spin})
}
function useItem() {
  const me = state.me, k = me?.item; if (!k || state.mode !== 'racing') return;
  const car = cars[state.myCar], r = state.rival, rc = r ? cars[r.id] : null;
  setItem(null);
  if(winter){
    smash(performance.now(),26)
    me.driving.boost(1.4);itemFx.burst(car.position.clone().setY(car.position.y+2),0xff306a)
    duet('kiss');banner('💋 Kiss blast!',800);return
  }
  if(state.gameMode!=='race')return gift(k,false)
  if (k === 'cupid') { me.driving.boost(2.2); sfx('coin', { volume: 0.7, rate: 1.4 }); }
  if (k === 'hug') {
    if (rc) { const dx = rc.position.x - car.position.x, dz = rc.position.z - car.position.z, d = Math.hypot(dx, dz) || 1; me.driving.pull(dx / d, dz / d, 2.5); }
    else me.driving.boost(1.2);
    sfx('achievement', { volume: 0.6, rate: 1.3 }); emotes.show(car, '🤗');
  }
  if (k === 'petals') {
    const back = 4; const x = car.position.x + Math.sin(car.rotation.y) * back, z = car.position.z + Math.cos(car.rotation.y) * back;
    itemFx.petals(x, car.position.y, z); sfx('poof', { volume: 0.7 });
    if (state.kind === 'online') net?.send({ t: 'item', k, x, y: car.position.y, z });
  }
  if (k === 'kiss') {
    duet('kiss'); emotes.show(car, '😘');
    if (state.kind === 'online') {
      itemFx.kiss(car, () => (state.rival ? cars[state.rival.id].position : null), null); // visual; they decide the hit
      net?.send({ t: 'item', k });
    } else {
      itemFx.kiss(car, () => (state.rival ? rc.position : null), () => { r?.driving.spin(0.9); emotes.show(rc, '😵'); banner('Your kiss landed! 😘', 1200); });
    }
  }
}
function remoteItem(m) {
  const r = state.rival; if (!r) return;
  const rc = cars[r.id], me = cars[state.myCar];
  if (m.k === 'petals') itemFx.petals(m.x, m.y, m.z);
  if (m.k === 'kiss') {
    emotes.show(rc, '😘');
    itemFx.kiss(rc, () => me.position, () => {
      if (state.me) { state.me.driving.spin(0.9); shake = 0.4; duet('kiss'); banner('Kissed! 😳', 1000); net?.send({ t: 'kissed' }); }
    });
  }
}
/** The CPU uses its power-up a moment after getting one. */
function cpuItems(r, dt) {
  if (!r.item) return;
  r.itemTimer -= dt; if (r.itemTimer > 0) return;
  const rc = cars[r.id], me = cars[state.myCar], k = r.item; r.item = null;
  if(k==='kiss'||k==='smooch'){
    if(!ready('cpuKiss',45000))return
    if(k==='kiss'){flyingKiss(true);return}
  }
  if(state.gameMode!=='race')return gift(k,true)
  if (k === 'cupid') r.driving.boost(2.2);
  if (k === 'hug') { const dx = me.position.x - rc.position.x, dz = me.position.z - rc.position.z, d = Math.hypot(dx, dz) || 1; r.driving.pull(dx / d, dz / d, 2.5); emotes.show(rc, '🤗'); }
  if (k === 'petals') itemFx.petals(rc.position.x + Math.sin(rc.rotation.y) * 4, rc.position.y, rc.position.z + Math.cos(rc.rotation.y) * 4);

}

// ---------- race flow ----------
function stopEngines() { ribbon.clear(); $('#souvenir').close(); state.me?.engine.stop(); state.rival?.engine?.stop(); }
const enginePitch = (id) => (id === 'mnki' ? 1 : 1.12);

let dialogue
$('#keep-going').onclick=()=>$('#choice').classList.add('small')
$('#end-now').onclick=()=>{
  if(state.second&&state.mode==='racing')finish(performance.now(),true)
}
function startRace(kind) {
  state.nextLaps=state.laps
  clearSolo();state.cooldown=0;state.partialLap=false;state.dropIn=false
  winter?.dispose()
  winter=stage>=0?snowRun(scene,world.track,stage,particles):null
  partnerPoints=0
  if(winter)winter.run.nextRainbow=150
  $('#btn-rematch').textContent=winter?'Smash again':'Race again'

  state.ack=state.second=false;state.lastCount=0;state.talkAt=state.passAt=state.heartAt=undefined
  $('#choice').hidden=$('#banter').hidden=true
  $('#choice').classList.remove('small')
  dialogue=kind==='cpu'?conversation($('#banter'),window.saves):null
  perf.n=perf.t=0

  Object.assign(state,{confirmed:false,stopped:false,kisses:0,nearTime:0,moment:0,momentWait:0,reaction:0,bumps:0,partnerHearts:0,rainbows:0,handTime:0,bond:{energy:0,cool:0,spin:0,roses:0,next:0},recorded:false})
  Object.assign(state,{cup:null,drifts:0,boxes:0,cupDay:Math.floor(Date.now()/86400000),driver:driver()})
  $('#cup-result').textContent=$('#cup-hud').textContent=''
  $('#view-cup').hidden=!!tour||kind!=='cpu'
  $('#partner-route').hidden=kind!=='online'&&state.gameMode==='race'
  $('#partner-route').textContent=NAME[other(state.myCar)]+' · 0%'
  if(!tour)rememberRace(state.trackId,state.gameMode)
  input.reset();
  funnel.begin({quick:!!tour,track:state.trackId,online:kind==='online',mode:state.gameMode,together:state.gameMode!=='race',
    christmas:!!winter,laps:state.laps,controls:touchUI?'touch':'keyboard'},needsHint)
  hint.hidden=true
  hint.textContent=touchUI?(settings.autoGas?'Auto gas · Tap ◀ or ▶ to steer':'Hold Gas and tap ◀ or ▶ to steer'):'Hold ↑ to drive · Steer with ← → or A / D'
  state.loveBonus='';
  state.heldHands=state.flirted=state.usedTrail=false;
  state.trim=(kind==='online'&&!state.isHost?state.hostLook:look())||'classic';
  Object.values(cars).forEach(car=>dress(car,state.trim));
  stopEngines(); endFinale(); itemFx.clear();
  $('#hud').classList.toggle('winter',!!winter)
  state.kind = kind; state.paused = state.peerPause = false;state.dateHint=false;state.proposed=null;state.dateChoice=null;$('#btn-resume').disabled=false
  const track = world.track, colliders = world.scenery.colliders, together = state.gameMode !== 'race';
  const mySlot = kind === 'online' ? (state.isHost ? 0 : 1) : 0;
  for (const c of Object.values(cars)) { c.userData.glow=0;c.visible = false; c.rotation.set(0, 0, 0); }
  const me = cars[state.myCar]; me.visible = true; me.add(headlight); me.add(headlight.target);
  headlight.position.set(0, 1.4, -1.5); headlight.target.position.set(0, 0, -20);
  const driving = createDriving(me, track, colliders);
  const s = track.startSlot(mySlot); driving.place(s.pos, s.heading);
  state.me = { driving, laps: createLapCounter(track.N, state.laps), lapStart: 0, bestLap: null, engine: createEngine(enginePitch(state.myCar)), out: {}, item: null };
  state.finishTime = null; state.wantRematch = { me: false, them: false };
  state.love = 0; state.partnerLove = 0; state.hearts = 0; state.station = -1; state.wasAhead = undefined; toggleChat(false);
  clock.samples = []; clock.offset = null;
  particles.clear(); skids.clear();
  collect.build(track,state.gameMode);
  setItem(null);

  const rid = other(state.myCar), rc = cars[rid], rs = track.startSlot(1 - mySlot);
  if (kind === 'online') {
    rc.visible = true; rc.position.copy(rs.pos); rc.rotation.set(0, rs.heading, 0);
    state.rival = { id: rid, snaps: [], newest: 0, progress: -0.01, lap: 0, finishTime: null, lastSeen: performance.now(), engine: createEngine(enginePitch(rid)), v: 0 };
  } else {
    rc.visible = true;
    const rd = createDriving(rc, track, colliders); rd.place(rs.pos, rs.heading);
    state.rival = { id: rid, driving: rd, laps: createLapCounter(track.N, state.laps), ai: createAI(rc, track, rd, 0.9, together,!!tour), finishTime: null, lapStart: 0, engine: createEngine(enginePitch(rid)), v: 0, item: null, itemTimer: 0 };
  }
  state.noteOffset=(dateNumber++ * 7 + TRACK_IDS.indexOf(state.trackId)+Math.floor(Date.now()/86400000))%DEFAULT_NOTES.length
  writeLetters(0)

  $('#hud-rival').textContent = together ? `with ${NAME[rid]} 💞` : `vs ${NAME[rid]}${kind === 'cpu' ? ' (CPU)' : ''}`;
  $('#love-meter').classList.toggle('hidden', !together);
  $('#hud-pos').classList.toggle('hidden', together);
  const best = getBest(state.trackId); $('#hud-best').textContent = best ? fmtTime(best.lap) : '–';
  $('#hud-hearts').textContent = '0';
  $('#route-bar').style.transform='scaleX(0)'
  $('#percent').textContent='0%'
  $('#cup-hud').classList.remove('achieved')

  snapCamera();
  state.startAt = performance.now() + (tour?.index?1000:state.quickStart?2200:5000);state.quickStart=false; // 2 s intro sweep, then 3-2-1
  state.me.lapStart = state.startAt; if (state.rival?.laps) state.rival.lapStart = state.startAt;
  state.mode = 'countdown'; state.lastBeep = 4;
  $('#next-stop').disabled=false;$('#show-party').disabled=false;$('#see-progress').disabled=false;$('#btn-rematch').disabled = false; $('#result-status').textContent = '';
  const next=$('#next-place')
  next.classList.add('hidden')
  next.disabled=false
  trackPicker(next,state.trackId,"Next · ")
  $('#btn-change-track').textContent='All tracks'
  $('#btn-change-track').classList.toggle('hidden',!!tour||!!winter||(kind==='online'&&!state.isHost))
  $('#next-stop').classList.add('hidden')
  const def = TRACKS[state.trackId];
  if (together) playMusic('ice-cream-date', 'ice-cream-date-intro'); else playMusic(def.music);
  if (storyInfo().anniversary) setTimeout(() => banner('Happy anniversary! 🎉💞', 2500), 2200);
  show(null);
  if(kind==='cpu')listSolo()
}
function storyLine() {
  const s = storyInfo();
  if (s.anniversary) return `Happy anniversary! 🎉`;
  if (s.days === 0) return 'Day one of us ♥';
  if (s.days > 0) return `${s.days.toLocaleString()} day${s.days === 1 ? '' : 's'} of us ♥`;
  return '';
}

function onLap(me, now) {
  if(tour)return
  const lapTime = now - me.lapStart; me.lapStart = now;
  const best = getBest(state.trackId), rec = !state.partialLap&&(!best || lapTime < best.lap);
  if (!state.partialLap&&(!me.bestLap || lapTime < me.bestLap)) me.bestLap = lapTime;
  if (rec&&!state.partialLap) { setBest(state.trackId, { lap: lapTime, car: state.myCar }); $('#hud-best').textContent = fmtTime(lapTime); }
  state.partialLap=false
  if (me.laps.finished) return;
  writeLetters(me.laps.lap)
  const car=cars[state.myCar]
  itemFx.burst(car.position.clone().setY(car.position.y+1.8),trailColor(state.trim))
  sfx(rec ? 'achievement' : 'levelup', { volume: 0.7 });
  const final = me.laps.lap === state.laps - 1;
  banner(`${final ? 'FINAL LAP! ' : ''}Lap ${fmtTime(lapTime)}${rec ? ' · New record!' : ''}`);
}

function finishPacket(reply){
  return {t:'finish',snow:winter?.run.points??0,second:state.second,round:state.round,time:state.finishTime,hearts:state.hearts,love:state.love,reply,crossed:!state.stopped,distance:100*state.me.laps.progress()/state.laps}
}
function finish(now,stopped=false) {
  if(state.kind==='cpu')clearSolo()
  if(state.finishTime!==null)return
  hint.hidden=true
  state.stopped=stopped
  state.confirmed=false
  $('#choice').hidden=$('#banter').hidden=true
  state.paused=false
  input.reset()
  if(winter){
    const score=winter.run.points
    state.snowBonus=Math.min(45,Math.floor(score/100))+(score>=500+stage*150?10:0)
    state.hearts+=state.snowBonus
    winterBests[state.trackId]=Math.max(score,winterBests[state.trackId]||0)
    window.saves.setItem(snowKey,JSON.stringify(winterBests)).catch(()=>{})
  }
  addHearts(state.hearts-(winter?state.snowBonus:0));
  finishDate({laps:stopped?state.me.laps.lap:state.laps,paired:!!pairing&&pairing===savedPair?.id&&state.kind==='online',hearts:state.hearts,together:state.gameMode !== 'race',online:state.kind!=='cpu',
    rainbows:state.rainbows,hands:state.heldHands,trail:state.usedTrail,flirt:state.flirted,love:loveScore(),
    anniversary:storyInfo().anniversary,track:state.trackId});
  state.finishTime = stopped?state.rival.finishTime:Math.max(1,now - state.startAt);
  state.mode = 'done';
  if(!tour&&state.kind==='online'){
    const race=state.me,packet=finishPacket(false)
    net?.send(packet)
    for(const ms of [450,1400,3200,6500])setTimeout(()=>{
      if(state.me===race&&state.round===packet.round&&!state.confirmed&&!state.ack&&state.kind==='online')net?.send(packet)
    },ms)
  }
  if(state.kind==='online'&&current!==null)show(null)
  const together = state.gameMode !== 'race', won = amAhead();
  if(!tour&&state.kind==='cpu'&&!winter&&!state.dropIn){
    const run=state.cup=logRun(state,!together&&won)
    const [key,n]=mission(state.cupDay)
    const note=state.driver+' · +'+run.score+' pts'+(run.record?' · Best run!':'')+(state[key]>=n?' · +100 goal included':'')
    const box=$('#cup-result')
    box.textContent=note+' • Sending…'
    submitCup(run.score).then(msg=>{if(state.cup===run)box.textContent=note+' • '+msg})
  }
  sfx(together || won ? 'fanfare' : 'duel_win', { volume: 0.8 });
  banner(winter?'🎄 '+winter.run.points+' points!':together ? 'What a lovely date! 💞' : won ? `${NAME[state.myCar]} wins! 🏆` : 'Finished! 💗', 2200);
  updateResults();
  startFinale()
}

let finishCamera=null
function startFinale() {
  // The CPU stops when the finale starts: estimate its finish from its pace so far.
  const r = state.rival;
  if (r?.laps && r.finishTime === null) {
    // It's behind us, so it finishes later than our time, at its average pace so far.
    const prog = Math.min(state.laps - 0.01, Math.max(0.05, r.laps.progress()));
    r.finishTime = Math.max(state.finishTime + 100, state.finishTime / prog * state.laps); r.estimated = true;
  }
  state.mode = 'finale';$('#hud').classList.add('hidden')
  winter?.dispose();stopEngines(); setItem(null); emotes.clear(); itemFx.clear();
  playMusic('next-to-you'); duet('finish');
  updateResults()
  $('#again-laps').hidden=!!tour||!!winter
  const guest=state.kind==='online'&&!state.isHost
  $('#again-laps span').textContent=guest?'Host laps':'Next race laps'
  for(const button of document.querySelectorAll('#again-laps button'))button.disabled=guest
  syncLaps(state.nextLaps)
  if(tour){
    $('#btn-rematch').textContent='⚡ New tour'
    $('#next-place').classList.add('hidden')
  }else{nextStop();sendDate()}
  statsTab(false);panel(true);show('#results')
  $('#results .finale-panel').scrollTop=0
}
async function watchCelebration(){
  if(finishCamera||state.wantRematch.me||state.mode!=='finale')return
  if(finale){beginParty();return}
  const race=state.me
  const active=()=>state.me===race&&state.mode==='finale'&&$('#results').classList.contains('dancing')
  panel(false)
  try{
    const winner=(amAhead()||!state.rival)?state.myCar:state.rival.id
    const shot=finishCamera=raceTour(world.track,camera,scene,cars[winner])
    await shot.done
    if(finishCamera===shot)finishCamera=null
    if(!active())return
    const danceScene=await createFinale(scene,world,cars,ambience,dance(),state.trim,active)
    if(active()&&danceScene){finale=danceScene;beginParty()}
  }catch{
    if(active())panel(true)
  }
}

const moves=['😘','🌹','🥳','💃','💞']
const quips=['You took the lead. I stole a kiss!','A rose for my favorite driver','We make a good team!','One more dance?','Same time tomorrow?']
function panel(visible){
  if(visible){finishCamera?.end();finishCamera=null}
  state.partyLeft=0
  $('#results').classList.toggle('dancing',!visible)
  $('#party-line').textContent=''
  if(visible)$('#results .finale-panel').scrollTop=0
}
function statsTab(open){
  $('#results').classList.toggle('stats-open',open)
  $('#tab-play').setAttribute('aria-pressed',String(!open))
  $('#tab-details').setAttribute('aria-pressed',String(open))
}
function beginParty(){
  statsTab(false);panel(false);state.partyLeft=5
  const winner=amAhead()?state.myCar:state.rival?.id
  const quotes=['I won a lap. You won my heart!','Podium for two? Get over here!','First one here owes the other ice cream!','My favourite part was racing you.']
  $('#party-line').textContent=state.gameMode==='race'&&!winter&&winner?NAME[winner]+' 💬 '+quotes[state.kind==='online'?state.round%quotes.length:Math.floor(Math.random()*quotes.length)] : '💞 We did it together!'
  state.partyLeft=6
}
function perform(i,remote){
  if(!finale||!Number.isInteger(i)||!moves[i])return
  if(!remote&&!ready('localMove',800))return
  finale.perform(i)
  if(!remote&&state.partyLeft>0)state.partyLeft=5
  const text=moves[i]+' '+quips[i]
  if($('#results').classList.contains('dancing'))$('#party-line').textContent=text
  else if(remote)$('#result-status').textContent=text
  duet(i===0?'kiss':'hands')
  itemFx.burst(finale.focus.clone().setY(finale.focus.y+1.3),i===1?0xff425a:0xffacda)
  if(!remote&&state.kind==='online')net?.send({t:'move',round:state.round,i})
}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>perform(Number(b.dataset.move),false))
$('#show-score').onclick=()=>panel(true)
$('#show-party').onclick=watchCelebration
$('#tab-play').onclick=()=>statsTab(false)
$('#tab-details').onclick=()=>statsTab(true)
function loveScore() { return Math.round(state.kind === 'online' ? (state.love + state.partnerLove) / 2 : state.love); }
function updateResults() {
  if (state.finishTime === null) return;
  if(tour?.champion){
    $('#result-title').textContent=NAME[tour.champion]+' wins the tour! 🏆'
    $('#summary-line').textContent=tally()+' · '+tour.levels.length+' laps'
    $('#result-lines').textContent=tour.hearts+' hearts collected by you · '+tour.wins[state.myCar]+' laps won by your kart'
    return
  }
  resolveLevel()
  const me = NAME[state.myCar], r = state.rival, lines = [];
  if(!state.recorded&&r&&(state.confirmed||r.finishTime!==null)&&state.kind==='online'&&pairing&&pairing===savedPair?.id){
    state.recorded=true
    plant(state.trackId,state.hearts+state.partnerHearts)
    $('#payout').textContent+=($('#payout').textContent?' · ':'')+'Garden date '+home().dates+' ♥'
  }
  let title;
  const time=state.kind==='online'&&r?.finishTime!=null?Math.min(r.finishTime,state.finishTime):state.finishTime
  $('#summary-line').textContent=TRACKS[state.trackId].name+' · '+fmtTime(time)
  if (state.gameMode !== 'race') {
    const score = loveScore();
    title = score >= 85 ? 'Perfect date! 💞' : score >= 55 ? 'Sweet date 💗' : 'Cute date 💕';
    lines.push(`<div class="score">Love meter ${score}%</div>`, `<div>${state.hearts} hearts you collected · ${fmtTime(state.finishTime)}</div>`);
  } else {
    const rn = r ? NAME[r.id] + (state.kind === 'cpu' ? ' (CPU)' : '') : '';
    title = !r || amAhead() ? `${me} wins! 🏆` : `${rn} wins! 🏆`;
    lines.push(`<div>${me}: ${state.stopped?Math.min(99,Math.max(0,Math.floor(state.me.laps.progress()*100/state.laps)))+'% completed':fmtTime(state.finishTime)}${state.me.bestLap ? ` <small>(best lap ${fmtTime(state.me.bestLap)})</small>` : ''}</div>`);
    if (r) lines.push(`<div>${rn}: ${r.finishTime === null ? !r.stopped?'Still racing…':(r.stoppedAt??Math.min(99,Math.max(0,Math.floor((r.progress||0)*100/state.laps))))+'% completed' : `${r.estimated ? '≈ ' : ''}${fmtTime(r.finishTime)}`}</div>`);
    lines.push(`<div>💗 ${state.hearts} hearts collected</div>`);
  }
  if(state.kisses||state.bumps||state.handTime>=1)lines.push('<div>💋 '+state.kisses+' kisses · '+state.bumps+' bumps · '+state.handTime.toFixed(1)+'s hand in hand</div>')
  const s = storyInfo(); if (s.anniversary) lines.push('<div class="score">Happy anniversary! 🎉</div>');
  if(winter){
    const {points,broken,best}=winter.run
    const solo=state.kind==='cpu',team=state.gameMode==='together'
    title=solo?(points>=500+stage*150?'Target smashed!':'Christmas Chaos'):team?'Team Chaos!':!r?.finishTime&&!r?.stopped?'Duel in progress':points===partnerPoints?'A tie!':(points>partnerPoints?me:NAME[r.id])+' wins!'
    $('#summary-line').textContent=(team?points+partnerPoints+' team':solo?points:points+' vs '+partnerPoints)+' pts · +'+state.snowBonus+' bonus ♥'
    lines.splice(0,lines.length,broken+' smashed · Best combo ×'+best,'<div>'+points+' pts · Best '+winterBests[state.trackId]+'</div>')
  }
  $('#result-title').textContent = title;
  $('#result-lines').innerHTML = lines.join('');
}

function amAhead() {
  if(tour?.champion)return tour.champion===state.myCar
  const r = state.rival, mine = state.finishTime;
  if (!r) return !state.stopped;
  if(state.stopped||state.second)return false
  if(r.second)return true
  if (mine !== null && r.finishTime !== null) return mine===r.finishTime?state.isHost:mine<r.finishTime;
  if (mine !== null || r.finishTime !== null) return mine !== null;
  const rp = r.laps ? r.laps.progress() : r.progress;
  return state.me.laps.progress() >= rp;
}

$('#btn-memory').onclick=()=>card(state,loveScore(),TRACKS[state.trackId].name,fmtTime(state.finishTime))

$('#btn-rematch').addEventListener('click', async () => {
  if(state.wantRematch.me||window.raceAd||state.mode!=='finale')return
  for(const b of document.querySelectorAll('#again-laps button'))b.disabled=true
  if(tour){
    if(state.kind!=='online')return quickPlay()
    state.wantRematch.me=true
    $('#result-status').textContent='Waiting for your partner…'
    net.send({t:'q-again',round:state.round})
    return replayTour()
  }
  const session=net,kind=state.kind
  await betweenRaces()
  if(state.mode!=='finale'||session!==net||kind!==state.kind)return
  state.quickStart=true
  if(kind!=='online'){state.laps=state.nextLaps;return startRace('cpu')}
  $('#next-stop').disabled=true;$('#show-party').disabled=true;$('#see-progress').disabled=true;$('#double').disabled=true;$('#next-place').disabled=true;state.wantRematch.me = true; net?.send({ t: 'rematch',round:state.round });
  if (state.wantRematch.them) beginRematch(); else $('#result-status').textContent = 'Waiting for your sweetheart… 💗';
});
function ticket(button,id,label,name){
  button.value=id
  button.innerHTML=poster(id)+'<b><small>'+label+'</small>'+name+'</b><i aria-hidden="true">➜</i>'
}
const visits=new Map()
function sendDate(){
  if(state.kind==='online'&&state.isHost&&state.dateChoice&&!winter)net?.send({t:'date',round:state.round,id:state.dateChoice})
}
function nextStop(){
  const button=$('#next-stop')
  const online=state.kind==='online'
  const stageNext=stops[(stage+1)%stops.length]
  const choice=suggestDate(state.trackId)
  const id=winter?(online?null:stageNext[0]):online&&!state.isHost?state.proposed:state.dateChoice||choice?.id
  button.classList.toggle('hidden',!id)
  if(online&&!net)button.disabled=true
  if(!id)return
  state.dateChoice=id
  ticket(button,id,!winter&&choice?.fresh&&choice.id===id?'Next Date · New!':'Next Date',winter?stageNext[1]:TRACKS[id].name)
  const visit=visits.get(id)||0
  const line=document.createElement('em')
  line.textContent=NAME[other(state.myCar)]+' ♥ “'+invitation(id,visit,winter?(stage+1)%stops.length:-1)+'”'
  button.querySelector('b').append(line)
  visits.set(id,visit+1)
}
$('#next-stop').onclick=()=>{
  const id=$('#next-stop').value
  if(state.mode!=='finale'||window.raceAd)return
  if(state.kind==='online'){
    if(!net)return
    if(state.isHost)$('#next-place').value=id
    $('#btn-rematch').click()
    return
  }
  if(!winter&&!canTravel(id))return
  state.quickStart=true;state.laps=state.nextLaps
  purpose='cpu';stopEngines();endFinale();state.mode='loading'
  if(winter){preview=(stage+1)%stops.length;launchSnow('solo')}
  else chooseTrack(id)
}
$('#btn-change-track').onclick=()=>{
  if(state.kind==='online'){if(!state.wantRematch.me)$('#next-place').onclick();return}
  state.laps=state.nextLaps;purpose='cpu';stopEngines();endFinale();state.mode='menu';showTracks()
}
function beginRematch() {
  if (!state.isHost) return;
  if(state.mode!=='finale'||!net)return
  state.laps=state.nextLaps
  const id=$('#next-place').value
  if(id!==state.trackId && canTravel(id)){
    state.trackId=id
    state.mode='lobby';endFinale();loader('Next Date · '+TRACKS[id].name)
    net.send({t:'switch',track:id})
    loadWorld(id)
    return
  }
  state.round=crypto.getRandomValues(new Uint32Array(1))[0];net.send({ t: 'go',round:state.round,laps:state.laps,garden:pairing&&pairing===savedPair?.id?home():null }); startRace('online');
}

// ---------- remote car: snapshot interpolation ----------
const INTERP_DELAY = 110;
function updateRemote(r, rc, now, dt) {
  const snaps = r.snaps;
  if (!snaps.length || clock.offset === null) return;
  const renderTs = now - clock.offset - INTERP_DELAY;
  let a = null, b = null;
  for (let i = snaps.length - 1; i >= 0; i--) if (snaps[i].ts <= renderTs) { a = snaps[i]; b = snaps[i + 1] || null; break; }
  let x, z, h, v, st, src;
  if (a && b) {
    const k = (renderTs - a.ts) / (b.ts - a.ts);
    x = a.x + (b.x - a.x) * k; z = a.z + (b.z - a.z) * k;
    let dh = b.h - a.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); h = a.h + dh * k;
    v = a.v + (b.v - a.v) * k; st = b.st; src = b;
  } else {
    src = a || snaps[0];
    const ahead = Math.min(Math.max(renderTs - src.ts, 0), 250) / 1000;
    x = src.x + src.vx * ahead; z = src.z + src.vz * ahead; h = src.h; v = src.v; st = src.st;
  }
  const k = 1 - Math.exp(-25 * dt);
  rc.position.x += (x - rc.position.x) * k; rc.position.z += (z - rc.position.z) * k;
  {
    const T = world.track, n = T.nearest(rc.position, r.idx ?? -1); r.idx = n.index;
    const gy = n.dist < 10.1 ? T.roadY(n.index, rc.position) : (T.heightAt ? T.heightAt(rc.position.x, rc.position.z) : 0);
    rc.position.y += ((Number.isFinite(src.y)?src.y:gy + 0.02) - rc.position.y) * k;
  }
  let dh = h - rc.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); rc.rotation.y += dh * k;
  r.v = v; r.st = st;
  r.state = { drifting: !!src.d, boosting: !!src.b, speedUp: !!src.fast, onRoad: true, driftCharge: 0 };
  spinWheels(rc, v, st, dt);
}

// ---------- camera ----------
const camLook = new THREE.Vector3(), camPos = new THREE.Vector3();
let shake = 0, lookingBack = false;
function camTarget(car, speed) {
  const close = settings.camera === 'close';
  const tall = car.userData.tall ? 1 : 0; // Tripo karts are taller (big chibi heads): sit the camera higher
  const back = (close ? 6 : 8.2) + tall * 0.3 + Math.min(Math.abs(speed) / 45, 1) * 1.6, height = (close ? 3.2 : 4.0) + tall * 0.8;
  return camPos.set(0, height, back).applyAxisAngle(THREE.Object3D.DEFAULT_UP, car.rotation.y).add(car.position);
}
function snapCamera() { lookingBack = false; const c = cars[state.myCar]; camera.position.copy(camTarget(c, 0)); camera.lookAt(c.position); }
function updateCamera(dt, speed, out, now) {
  const c = cars[state.myCar];
  const introLeft = state.startAt - 3000 - now;
  if (introLeft > 0 && !input.rear) {
    // Intro: sweep around the two karts on the grid.
    const r = state.rival ? cars[state.rival.id] : c, mid = c.position.clone().lerp(r.position, 0.5);
    const t = 1 - introLeft / 2000, a = c.rotation.y + Math.PI * 0.9 - t * Math.PI * 0.9;
    camera.position.set(mid.x + Math.sin(a) * (8 + t * 3), mid.y + 1.8 + t * 2.4, mid.z + Math.cos(a) * (8 + t * 3));
    camera.lookAt(mid.x, mid.y + 1.1, mid.z);
    envFx.follow(c.position);
    return;
  }
  const flipped = lookingBack !== input.rear;
  lookingBack = input.rear;
  if (lookingBack) {
    // Look over the driver without reversing the controls or moving through the kart.
    camera.position.set(0, 3.8, -5.6).applyAxisAngle(THREE.Object3D.DEFAULT_UP,c.rotation.y).add(c.position);
  } else if (flipped) camera.position.copy(camTarget(c,speed));
  else camera.position.lerp(camTarget(c, speed), 1 - Math.exp(-7 * dt));
  if (world.track.heightAt) { const gy = world.track.heightAt(camera.position.x, camera.position.z) + 1.2; if (camera.position.y < gy) camera.position.y = gy; }
  const ahead = lookingBack ? -5 : Math.min(Math.abs(speed) / 45, 1) * 4;
  camLook.set(c.position.x - Math.sin(c.rotation.y) * ahead, c.position.y + (c.userData.tall ? 2.2 : 1.4), c.position.z - Math.cos(c.rotation.y) * ahead);
  // A short two-shot after three steady seconds together. Never move the steering camera behind the driver.
  const partner=partnerCar()
  const close=partner&&state.mode==='racing'&&!lookingBack&&state.rival.finishTime===null&&speed>8&&state.rival.v>8&&
    c.position.distanceToSquared(partner.position)<49&&Math.cos(c.rotation.y-partner.rotation.y)>.8
  state.momentWait=Math.max(0,state.momentWait-dt)
  state.nearTime=close&&!state.momentWait?state.nearTime+dt:0
  if(state.nearTime>=3){state.moment=3;state.momentWait=23;state.nearTime=0;duet('hands');banner('Just us two ♥',1200)}
  if(!close)state.moment=0
  state.moment=Math.max(0,state.moment-dt)
  const blend=Math.sin(Math.PI*state.moment/3)**2
  if(blend){
    camLook.x+=(partner.position.x-c.position.x)*.4*blend
    camLook.z+=(partner.position.z-c.position.z)*.4*blend
  }
  if (shake > 0.01) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= Math.exp(-8 * dt); }
  camera.lookAt(camLook);
  const baseFov = camera.aspect < 0.8 ? 82 : 62; // portrait phones: wider view so you see the road ahead
  const fov = baseFov - 5*blend + Math.min(Math.abs(speed) / 45, 1) * 10 + (out.boosting ? 6 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  envFx.follow(c.position);
}

// ---------- minimap ----------
const mm = $('#minimap').getContext('2d');
let minimapPath = null, mmB = null;
function drawMinimap() {
  const track = world.track;
  if (!minimapPath) {
    const xs = track.pts.map((p) => p.x), zs = track.pts.map((p) => p.z);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const s = 150 / Math.max(maxX - minX, maxZ - minZ);
    mmB = { minX, minZ, s, ox: 15 + (150 - (maxX - minX) * s) / 2, oz: 15 + (150 - (maxZ - minZ) * s) / 2 };
    minimapPath = new Path2D();
    track.pts.forEach((p, i) => { const x = mmB.ox + (p.x - minX) * s, y = mmB.oz + (p.z - minZ) * s; i ? minimapPath.lineTo(x, y) : minimapPath.moveTo(x, y); });
    minimapPath.closePath();
  }
  const P = (x, z) => [mmB.ox + (x - mmB.minX) * mmB.s, mmB.oz + (z - mmB.minZ) * mmB.s];
  mm.clearRect(0, 0, 180, 180);
  mm.lineWidth = 7; mm.strokeStyle = '#fff2f6cc'; mm.lineJoin = 'round'; mm.stroke(minimapPath);
  const dot = (car, color) => { const [x, y] = P(car.position.x, car.position.z); mm.beginPath(); mm.arc(x, y, 6, 0, 7); mm.fillStyle = color; mm.fill(); mm.lineWidth = 2; mm.strokeStyle = '#000'; mm.stroke(); };
  if (state.rival&&!state.second) dot(cars[state.rival.id], CARS[state.rival.id].color);
  dot(cars[state.myCar], CARS[state.myCar].color);
}

// ---------- main loop ----------
const perf = { t: 0, n: 0 };
let last = performance.now(), sendTimer = 0, pingTimer = 0, hudTimer = 0, frames = 0, fpsTime = 0;
renderer.setAnimationLoop((now) => {
  sampleFrames(now,state.mode==='racing'&&!state.paused&&!current&&!document.hidden&&!window.hostPaused&&document.hasFocus())
  if(['tour','joining','waiting'].includes(state.mode)||document.hidden || window.hostPaused || window.raceAd || state.paused){last=now;return}
  if(current && $(current).classList.contains("title-bg")) {last=now;return}
  const rawDt = (now - last) / 1000; last = now;
  const dt = Math.min(rawDt, 0.05);
  frames++; fpsTime += rawDt;
  const t = now / 1000;
  if (world) { world.scenery.update(t); world.track.animate(t); }
  particles.update(dt); itemFx.update(dt); emotes.update(dt); collect.update(dt, t);

  const racing = ['countdown', 'racing'].includes(state.mode) && world && state.me;
  if(finishCamera)finishCamera.update(rawDt)
  else if (racing && !state.paused) raceFrame(now, dt);
  else if (state.mode === 'finale' && finale&&$('#results').classList.contains('dancing')){
    finale.update(dt,camera)
    if(state.partyLeft>0&&(state.partyLeft-=rawDt)<=0)panel(true)
  }
  else if (!racing && state.mode!=='done' && state.mode!=='finale') {
    const a = now / 14000;
    camera.position.set(Math.cos(a) * 150, 55, Math.sin(a) * 150); camera.lookAt(0, 8, 0);
    envFx.follow(camera.position.clone().setY(0));
  }
  ambience.update(dt, t, state.mode === 'finale' && finale ? finale.focus : (state.me ? cars[state.myCar].position : camera.position));

  if (racing && !state.paused && rawDt>0 && rawDt<1) {
    perf.t += Math.min(.16,rawDt); perf.n++;
    if (perf.t > 1.2 && perf.n>=8) {
      const avg = perf.t / perf.n * 1000;
      if (avg > 21) view.setScale(view.scale - (avg > 34 ? .2 : .1)); else if (avg < 17.4 && view.scale < 1) view.setScale(view.scale + 0.06);
      perf.t = 0; perf.n = 0;
    }
  }
  if (fpsTime > 0.5) {
    if (settings.showFps) $('#fps').textContent = `${Math.round(frames / fpsTime)} fps · ${Math.round(view.scale * 100)}% res${state.kind === 'online' && clock.rtt ? ` · ping ${Math.round(clock.rtt)} ms` : ''}`;
    frames = 0; fpsTime = 0;
  }
  view.render(dt);
});

function hudText(selector,value){
  const node=$(selector)
  if(node.textContent!==String(value))node.textContent=value
}
function raceFrame(now, dt) {
  if(state.paused)return
  const me = state.me, myCar = cars[state.myCar], together = state.gameMode !== 'race';
  const left = state.startAt - now;
  if (state.mode === 'countdown') {
    const n = Math.ceil(left / 1000);
    if (n < state.lastBeep && n >= 1 && n <= 3) { beep(520, 0.15); state.lastBeep = n; }
    if (left <= 0) { state.mode = 'racing';funnel.go(); if(tour){banner(level().rule,2000)}else if(winter){setItem('kiss');banner('Smash the presents! 🎁',1400)}else if(together){setItem(state.myCar==='mnki'?'smooch':'roses');banner(touchUI?'🎁 Tap your gift to share it':'🎁 Press E to share your gift',1800)}else if(state.rival)setItem(state.myCar==='mnki'?'kiss':'petals'); beep(1040, 0.35, 0.3); }
  }
  const cdText = left > 0 && left < 3000 ? String(Math.ceil(left / 1000)) : left <= 0 && left > -900 ? (together ? 'GO! 💞' : 'GO!') : '';
  const cd = $('#countdown');
  if (cd.textContent !== cdText) { cd.textContent = cdText; cd.classList.remove('pop'); void cd.offsetWidth; if (cdText) cd.classList.add('pop'); }

  world.scenery.wave((now-state.startAt)/1000)
  if(tour&&state.mode==='racing')quickEffects(now)
  if(input.turbo && state.mode==='racing' && !state.cooldown){
    me.driving.boost(1.35)
    state.cooldown=tour&&level().rule==='Turbo every 4s'?4:10
  }
  input.turbo=false
  state.cooldown=Math.max(0,state.cooldown-dt)
  const boost=$('#turbo'),caption=state.cooldown?'⚡ '+Math.ceil(state.cooldown)+'s':'⚡ Boost'
  if(boost.textContent!==caption){boost.textContent=caption;boost.classList.toggle('cool',!!state.cooldown)}

  // --- our car ---
  if (touchUI && settings.autoGas) input.up = state.mode === 'racing' && !input.down; // phones: gas is automatic
  if (input.respawn) { input.respawn = false; if (state.mode === 'racing') me.driving.respawn(); }
  if (input.item) { input.item = false; useItem(); }
  if (state.gameMode==='race' && itemFx.onPetals(myCar.position) && me.driving.slip(1.1)) { banner('🌹 Slipped on rose petals!', 1100); emotes.show(myCar, '😵'); }
  const out = me.driving.update(dt, input, state.mode === 'racing');
  me.out = out;
  if(state.trackId==='dream'&&out.boostStarted)me.driving.fly()
  if(!tour&&!state.dateHint&&state.mode==='racing'&&state.kind==='cpu'&&!winter&&me.laps.progress()/state.laps>=.72){
    state.dateHint=true
    const next=suggestDate(state.trackId,true)
    if(next)banner((next.fresh?'Finish to unlock ':'Next Date ♥ ')+TRACKS[next.id].name,2200)
  }
  if(state.mode==='racing'&&needsHint){
    hint.hidden=now-state.startAt<1300||now-state.startAt>6500
    if(me.driving.speed>1&&(input.left||input.right)&&funnel.steer()){
      needsHint=false;hint.hidden=true
      window.saves.setItem(steerKey,'1').catch(()=>{})
    }else if(now-state.startAt>6500)hint.hidden=true
  }
  if (out.stuck) { reportRecovery('player',me);me.driving.respawn(); banner('Back on track', 900); }
  if (out.bump > 4) { sfx('bonk', { volume: Math.min(out.bump / 20, 1) }); shake = Math.min(out.bump / 40, 0.6); }
  if(out.turbo&&state.mode==='racing')state.drifts++
  if (out.boostStarted) sfx(out.turbo === 2 ? 'coin' : 'poof', { volume: 0.7, rate: out.turbo ? 1.2 : 1 });
  carParticles(particles, myCar, out, me.driving.speed, dt);
  animateCar(myCar, { accel: out.accel, steer: me.driving.steer, speed: me.driving.speed, braking: out.braking, boosting: out.boosting, drifting: out.drifting }, dt);
  skids.mark(myCar, 'me', out.onRoad && (out.drifting || (out.braking && Math.abs(me.driving.speed) > 12) || out.slip > 4));
  me.engine.update(me.driving.speed, state.mode === 'racing' && input.up ? 1 : 0, out.drifting ? 1 : Math.min(out.slip / 8, 1));
  if (state.mode !== 'countdown') {
    const before = me.laps.lap;
    me.laps.update(me.driving.index);
    funnel.checkpoint(me.laps.progress()/state.laps)
    if (me.laps.lap > before) onLap(me, now);
    if (state.mode === 'racing' && me.laps.finished) {if(tour)return crossLine(state.myCar);finish(now);return}
  }
  // Hearts and love boxes.
  if (state.mode === 'racing') {
    if(winter){winter.tick(dt);smash(now,out.boosting?5.1:2.85)}
    const got = collect.check(myCar.position);
    for (const i of got.hearts) {
      collect.takeHeart(i); state.hearts++; if (together) state.love = Math.min(100, state.love + 1.5);
      duet('heart'); itemFx.burst(myCar.position.clone().setY(myCar.position.y + 1.2), 0xff6f9a);
      if(state.trackId==='paris'&&state.hearts%3===0){me.driving.boost(1);banner('Three roses! 🌹',900)}
      if (state.kind === 'online') net?.send({ t: 'heart', i });
      $('#hud-hearts').textContent = String(state.hearts);
    }
    if (got.box >= 0) {
      state.boxes++;collect.takeBox(got.box); if (state.kind === 'online') net?.send({ t: 'box', i: got.box });
      if (!me.item) { setItem(rollItem(amAhead(),state.gameMode)); sfx('levelup', { volume: 0.5, rate: 1.4 }); }
    }
  }

  // --- partner / rival ---
  const r = state.rival;
  if (r && !state.second) {
    const rc = cars[r.id];
    if (state.kind === 'cpu') {
      const gap = r.laps.progress() - me.laps.progress();
      if (state.gameMode==='race' && itemFx.onPetals(rc.position)) r.driving.slip(1.1);
      const rout = r.driving.update(dt, r.ai(gap, me.driving.speed,dt,state.mode==='racing'&&!r.laps.finished), state.mode !== 'countdown' && !r.laps.finished);
      if(state.mode==='racing'&&!r.laps.finished){
        // Catch a CPU spinning against a barrier even if it never reports zero speed.
        const progress=r.laps.progress()
        if(r.watch==null || progress-r.watch>5/world.track.length){
          r.watch=progress;r.idle=0
        }else r.idle+=dt
        if((rout.stuck||r.idle>5)&&!(tour&&gap*world.track.length>10)){
          reportRecovery('cpu',r);r.driving.respawn();r.watch=null
        }
      }
      if(state.trackId==='dream'&&rout.boostStarted)r.driving.fly()
      if (state.mode !== 'countdown') { r.laps.update(r.driving.index); if (r.laps.finished && r.finishTime === null) { if(tour)return crossLine(r.id); r.finishTime = now - state.startAt; updateResults(); } }
      if (state.mode === 'racing') {
        const got = collect.check(rc.position);
        state.partnerHearts+=got.hearts.length; for (const i of got.hearts) collect.takeHeart(i);
        if (got.box >= 0) { collect.takeBox(got.box); if (!r.item) { r.item = rollItem(gap > 0,state.gameMode); r.itemTimer = 1.5 + Math.random() * 4; } }
        cpuItems(r, dt);
      }
      carParticles(particles, rc, rout, r.driving.speed, dt);
      animateCar(rc, { accel: rout.accel, steer: r.driving.steer, speed: r.driving.speed, braking: rout.braking, boosting: rout.boosting, drifting: rout.drifting }, dt);
      skids.mark(rc, 'rival', rout.onRoad && (rout.drifting || rout.slip > 4));
      r.v = r.driving.speed; r.state = rout;
    } else {
      updateRemote(r, rc, now, dt);
      if (r.state) {
        carParticles(particles, rc, r.state, r.v, dt);
        animateCar(rc, { accel: (r.v - (r.prevV ?? r.v)) / Math.max(dt, 1e-3), steer: r.st || 0, speed: r.v, braking: false, boosting: r.state.boosting, drifting: r.state.drifting }, dt);
        skids.mark(rc, 'rival', r.state.drifting);
        r.prevV = r.v;
      }
    }
    const dx = rc.position.x - myCar.position.x, dz = rc.position.z - myCar.position.z, dist = Math.hypot(dx, dz);
    r.engine.update(r.v, 1, r.state?.drifting ? 1 : 0, Math.max(0, 1 - dist / 70) * 0.7);

    // Together: love meter, holding hands, slipstream.
    let bonus = '';
    if (together && state.mode === 'racing') {
      const fx = -Math.sin(myCar.rotation.y), fz = -Math.cos(myCar.rotation.y);
      const along = dx * fx + dz * fz, lateral = Math.abs(dx * fz - dz * fx);
      if (dist < 16) state.love = Math.min(100, state.love + dt * 2.2 * (1 - dist / 16));
      const hands = dist < 6.5 && lateral > 1.8 && Math.abs(along) < 3.5 && me.driving.speed > 14;
      if (hands) { state.handTime+=dt;
        if(!state.heldHands){banner('Hand in hand! +5 love 💞',1600); state.love=Math.min(100,state.love+5);if(state.kind==='online')net?.send({t:'hands'})}
        state.heldHands=true;
        state.love = Math.min(100, state.love + dt * 3); bonus = 'holding hands ♥';
        if (Math.random() < dt * 8) particles.emit((myCar.position.x + rc.position.x) / 2, myCar.position.y + 1.6, (myCar.position.z + rc.position.z) / 2, 0, 1.4, 0, 0xff6f9a, 0.6, 1.1);
      }
      const drafting = along > 3 && along < 14 && lateral < 2.5;
      me.driving.slipstream = drafting ? 5 : 0;
      if (drafting && !hands) bonus = 'slipstream »';
      if(state.trackId==='india'&&dist<12&&me.driving.speed>8&&ready('light',3500)){
        itemFx.burst(myCar.position.clone().setY(myCar.position.y+3),0xffb731)
        state.love=Math.min(100,state.love+3);banner('Lantern lit together! +3 ♥',900)
      }
    } else me.driving.slipstream = 0;
    if(state.gameMode==='ribbon'&&state.mode==='racing'&&r.finishTime===null){
      const b=state.bond, local=state.kind==='cpu'
      const turn=me.driving.steer*(r.driving?.steer??r.st??0)>.08
      const active=dist<13&&me.driving.speed>7&&r.v>7
      if(local||state.isHost){
        if(charge(b,dt,active,turn,turn&&out.drifting&&r.state?.drifting))celebrate(false)
        if(dist<15&&(out.bump>10||r.state?.bump>10||now===state.lastCarBump&&Math.abs(r.v-me.driving.speed)>9)&&ready('twirl',8000))celebrate(true)
      }else b.cool=Math.max(0,b.cool-dt)
      if(dist>15){
        if(!amAhead())me.driving.slipstream=8
        bonus=amAhead()?'ease up ♥':'catch-up lift'
      }else if(active&&turn){me.driving.slipstream=5;bonus='in sync ♥'}
      if(local)r.driving.slipstream=dist>15&&amAhead()?8:active&&turn?5:0
      if(b.cool>3.7)bonus='rainbow boost'
      else if(active&&b.cool<=0)bonus=(bonus||'ribbon')+' '+Math.floor(b.energy/3*100)+'%'
      if(b.spin>0){
        b.spin=Math.max(0,b.spin-dt)
        myCar.userData.body.rotation.y=2*Math.PI*b.spin/.68
        rc.userData.body.rotation.y=-myCar.userData.body.rotation.y
      }
    }
    if(together&&state.mode==='racing'&&r.finishTime===null){
      const b=state.bond
      if(b.roses&&(b.next-=dt)<=0){ribbon.drop(b.fromMe?myCar.position:rc.position);b.next=.25;b.roses--}
      const count=ribbon.frame(myCar.position,rc.position,dist,now,b.cool>3.7,dt,b.fromMe?rc.position:myCar.position,state.gameMode==='ribbon')
      if(count){
        if(b.fromMe)state.partnerHearts+=count
        else{state.hearts+=count;$('#hud-hearts').textContent=String(state.hearts)}
        duet('heart')
      }
    }else if(together)ribbon.clear()
    if(bonus==='holding hands ♥' && state.loveBonus!==bonus) duet('hands');
    state.loveBonus = bonus;

    // Gentle bump between karts.
    if (dist < 2.8 && dist > 0.01) {
      const nx = -dx / dist, nz = -dz / dist, push = 2.8 - dist;
      myCar.position.x += nx * push; myCar.position.z += nz * push; me.driving.nudge(nx, nz, 3);
      if (state.kind === 'cpu') r.driving.nudge(-nx, -nz, 3);
      if (now - (state.lastCarBump || 0) > 400) { sfx('bonk', { volume: 0.6, rate: 0.8 }); shake = 0.25; state.lastCarBump = now; if(state.mode==='racing')state.bumps++; if(state.mode==='racing'&&react()&&state.kind==='online')net?.send({t:'nudge'}); }
    }
  }

  // Each kart uses its own boost state, including network snapshots.
  for(const id of Object.keys(cars)){
    const c=cars[id],mine=id===state.myCar
    const active=mine?boostTrail(out,me.driving.speed):
      r?.id===id&&r.finishTime==null&&(!r.snaps||performance.now()-r.lastUpdate<500)&&boostTrail(r.state,r.v)
    if(state.mode!=='racing'||!c.visible||!active){
      particles.stopTrail(id)
      continue
    }
    if(mine)state.usedTrail=true
    if (Math.random() < dt * 30) particles.emit(c.position.x + Math.sin(c.rotation.y) * 2.2 + (Math.random() - 0.5), c.position.y + 1.2, c.position.z + Math.cos(c.rotation.y) * 2.2 + (Math.random() - 0.5), 0, 0.8, 0, now<c.userData.glow?0xff3478:Math.random() < 0.5 ? trailColor(state.trim) : 0xffe8cd, now<c.userData.glow?1.05:0.75, 0.55,id);
  }
  if(dialogue&&state.mode==='racing'){
    const ahead=amAhead()
    if(state.wasAhead!==undefined&&ahead!==state.wasAhead)state.passAt=now
    state.wasAhead=ahead
    if(state.hearts>state.lastCount)state.heartAt=now
    state.lastCount=state.hearts
    const topic=now-state.lastCarBump<4200?'bump':now-state.passAt<4000?'pass':
      now-state.heartAt<4000?'heart':myCar.position.distanceToSquared(cars[r.id].position)<65?'close':'date'
    dialogue(Math.min(.25,Math.max(dt,(now-(state.talkAt??now))/1000)),topic,!$('#chat-panel').classList.contains('hidden'))
    state.talkAt=now
  }else if(!state.second)overtakeTease(now);

  // --- network: 15 position updates a second, ping every 2 s ---
  if (state.kind === 'online' && net) {
    sendTimer += dt; pingTimer += dt;
    if (sendTimer >= 1 / 15) {
      sendTimer = 0;
      const sp = me.driving.speed, h = myCar.rotation.y;
      net.send({ t: 's', round:state.round, ts: now, y:+myCar.position.y.toFixed(2), x: +myCar.position.x.toFixed(2), z: +myCar.position.z.toFixed(2), h: +h.toFixed(3), v: +sp.toFixed(2),
        vx: +(-Math.sin(h) * sp).toFixed(2), vz: +(-Math.cos(h) * sp).toFixed(2), st: +me.driving.steer.toFixed(2),
        d: out.drifting ? 1 : 0, b: out.boosting ? 1 : 0, fast: out.speedUp ? 1 : 0, p: +me.laps.progress().toFixed(4), l: me.laps.lap, energy:+state.bond.energy.toFixed(2),lv: Math.round(state.love) });
    }
    if (pingTimer > 2) { pingTimer = 0; net.send({ t: 'ping', ts: now }); }
  }

  // --- HUD ---
  hudTimer += dt;
  if (hudTimer > 1 / 15) {
    hudTimer = 0;
    const elapsed = state.mode === 'countdown' ? 0 : (state.finishTime ?? now - state.startAt);
    if(tour)hudText('#cup-hud',tally())
    else if(winter){
      const run=winter.run
      hudText('#cup-hud',run.points+' pts · ×'+(now-run.last<3500?run.combo:1))
      $('#hud-pos').classList.remove('hidden')
      hudText('#hud-pos',state.kind==='cpu'?'🎄 '+run.broken:state.gameMode==='race'?'vs '+partnerPoints:'♥ '+(run.points+partnerPoints))
    }else if(state.kind==='cpu'){
      const [key,n,label]=mission(state.cupDay)
      const done=state[key]>=n
      $('#cup-hud').classList.toggle('achieved',done)
      hudText('#cup-hud',(state.cup?.score??points(state))+' pts · '+(done?'✓ Goal met':Math.min(n,state[key])+'/'+n+' '+label))
    }
    const fraction=me.laps.finished?1:Math.min(.999,Math.max(0,me.laps.progress()/state.laps))
    if(r&&!$('#partner-route').hidden){
      const value=r.finishTime!=null?100:Math.min(99,Math.max(0,Math.floor(100*(r.laps?.progress()??r.progress??0)/state.laps)))
      hudText('#partner-route',NAME[r.id]+' · '+value+'%')
    }
    $('#route-bar').style.transform='scaleX('+fraction+')'
    hudText('#percent',Math.floor(fraction*100)+'%')
    hudText('#hud-time',fmtTime(elapsed));
    hudText('#hud-lap',tour?(tour.index+1)+'/'+tour.levels.length:`${Math.min(me.laps.lap + 1, state.laps)}/${state.laps}`);
    const kmh = Math.abs(me.driving.speed) * 3.6;
    hudText('#hud-speed',Math.round(kmh)); hudText('#hud-speed-mini',Math.round(kmh));
    $('#needle').style.transform = `rotate(${-120 + Math.min(kmh / 170, 1) * 240}deg)`;
    $('#gauge-arc').style.strokeDashoffset = String(251 - Math.min(kmh / 170, 1) * 188);
    if (!together&&!winter) hudText('#hud-pos',amAhead() ? '1st' : '2nd');
    if (together) {
      const score = loveScore();
      $('#love-fill').style.width = `${score}%`; hudText('#love-text',`💞 ${score}%`); hudText('#love-bonus',state.loveBonus || '');
    }
    if (state.kind === 'online' && r) hudText('#hud-rival',state.second ? NAME[r.id]+' finished' : now - r.lastSeen > 3000 ? `${NAME[r.id]}: connection slow…` : together ? `with ${NAME[r.id]} 💞` : `vs ${NAME[r.id]}`);
    $('#wrongway').classList.toggle('hidden', !out.wrongWay || state.mode !== 'racing');
    const meter = $('#drift-meter'), c = out.driftCharge || 0;
    meter.querySelector('i').style.width = `${Math.min(c / 1.8, 1) * 100}%`; meter.classList.toggle('lvl2', c > 1.8);
    drawMinimap();
  }
  updateCamera(dt, me.driving.speed, out, now);
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); view.setSize(innerWidth, innerHeight); particles.resize(); });

// Invite link: ?join=CODE goes straight to joining.

if (import.meta.env.DEV) window.__game = { get tour(){return tour}, state, cars, renderer, scene, camera, view, applyQuality, settings, get world() { return world; }, loadWorld, clock, input, feed: handleMessage, startRace, collect, ambience, finish, startFinale, raceFrame, itemFx, emotes };
window.addEventListener('hostchange',()=>{if(window.hostPaused||document.hidden) pause()})
document.addEventListener('contextmenu',e=>e.preventDefault())
if(window.lang==='es') { $('#btn-cpu').textContent='Jugar'; $('#btn-settings').textContent='Ajustes' }
bridge.setGameLoadingProgress(55)
Promise.all([carsReady,firstWorld]).then(()=>{
 const mp=bridge.multiplayer
 pairingUI();
 document.body.classList.toggle('online',!!mp?.isSupported)
 show('#menu')
 trackEvent('menu_ready')
 const room=mp?.launchRoomId||bridge.platform.payload
 if(mp?.isSupported && typeof room==='string' && /^[A-Z0-9]{8}$/i.test(room)){
   show('#join'); $('#join-code').value=room; joinRace(room)
 }
 bridge.setGameLoadingProgress(100)
 requestAnimationFrame(()=>bridge.platform.sendMessage('game_ready'))
})
