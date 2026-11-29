import * as THREE from 'three';
import './style.css';
import { assetUrl } from './assets.js';
import { createTrack } from './track.js';
import { createScenery } from './scenery.js';
import { TRACKS, TRACK_IDS } from './tracks.js';
import { CARS, createCar, animateCar } from './car.js';
import { createControls } from './controls.js';
import { createDriving, spinWheels } from './driving.js';
import { createLapCounter, fmtTime } from './race.js';
import { createNet, makeCode } from './net.js';
import { createAI } from './ai.js';
import { createParticles, carParticles, createSkids } from './effects.js';
import { createRenderer } from './render.js';
import { createEnvironment } from './environment.js';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { playMusic, sfx, beep, createEngine, setVolumes } from './audio.js';
import { loadSettings, saveSettings, resolveQuality, QUALITY, getBest, setBest } from './settings.js';

const $ = (s) => document.querySelector(s);
const other = (id) => (id === 'mnki' ? 'swan' : 'mnki');
const settings = loadSettings();
setVolumes(settings);

// ---------- Canva art (optional: menus still work without it) ----------
const titleArt = new Image();
titleArt.onload = () => document.querySelectorAll('.title-bg').forEach((el) => { el.style.backgroundImage = `url(${titleArt.src})`; });
titleArt.src = assetUrl('art/title.jpg');
document.querySelectorAll('[data-art]').forEach((img) => {
  const probe = new Image(); probe.onload = () => { img.src = probe.src; }; probe.src = assetUrl(`art/${img.dataset.art}.jpg`);
});

// ---------- renderer & scene ----------
let quality = resolveQuality(settings.quality);
const scene = new THREE.Scene();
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
  renderer.shadowMap.enabled = q.shadows;
  sun.castShadow = q.shadows;
  if (sun.shadow.mapSize.x !== q.shadowSize) { sun.shadow.mapSize.set(q.shadowSize, q.shadowSize); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}
applyQuality();

const input = createControls();
const particles = createParticles(scene);
const skids = createSkids(scene);

// ---------- worlds (one per track, swapped on demand) ----------
let world = null; // { id, def, group, track, scenery }
let loadingWorld = null;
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
    applyEnv(def.env);
    minimapPath = null;
    return world;
  })();
  loadingWorld = { id, promise };
  try { return await promise; } finally { if (loadingWorld?.promise === promise) loadingWorld = null; }
}
function disposeWorld(group) {
  // GLB geometry/materials are cached and shared between worlds: free only per-world objects
  // (instance buffers, and the road/ground meshes built from code).
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else if (o.isMesh && (o.geometry.type === 'PlaneGeometry' || (o.geometry.type === 'BufferGeometry' && !o.geometry.attributes.normal?.isInterleavedBufferAttribute && o.userData.road))) {
      o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose();
    }
  });
}
function applyEnv(env) {
  envFx.apply(env);
  headlight.intensity = env.night ? 80 : 0;
}

const cars = {};
const carsReady = Promise.all(Object.keys(CARS).map((id) => createCar(id).then((c) => { c.visible = false; scene.add(c); cars[id] = c; })));
const firstWorld = loadWorld('meadow');
Promise.all([carsReady, firstWorld]).then(() => { $('#loading').textContent = ''; });

// ---------- state ----------
const state = {
  mode: 'menu',           // menu | lobby | countdown | racing | done
  kind: 'solo',           // online | cpu | solo
  isHost: false, paused: false,
  myCar: 'mnki', trackId: 'meadow', laps: settings.laps,
  me: null,               // { driving, laps, lapStart, bestLap, engine, out }
  rival: null,            // online: { id, snaps[], progress, ... } · cpu: { id, driving, laps, ai, ... }
  startAt: 0, finishTime: null, wantRematch: { me: false, them: false },
};
let net = null;

// ---------- screens ----------
const SCREENS = ['#menu', '#select', '#tracks', '#lobby', '#join', '#settings', '#pause', '#results', '#loader'];
let current = '#menu', settingsReturn = '#menu';
function show(id) {
  current = id;
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
  const racing = id === null || id === '#results' || id === '#pause' || (id === '#settings' && settingsReturn === '#pause');
  $('#hud').classList.toggle('hidden', !racing);
  if (!racing) playMusic('title-menu');
}
function toast(msg) {
  const t = $('#error'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add('hidden'), 5000);
}
function banner(text, ms = 1600) {
  const b = $('#banner'); b.textContent = text; b.classList.add('show');
  clearTimeout(banner.timer); banner.timer = setTimeout(() => b.classList.remove('show'), ms);
}
function loader(text) { $('#loader-text').textContent = text; show('#loader'); }
document.addEventListener('click', (e) => { if (e.target.closest('[data-sfx]')) sfx('click', { volume: 0.6 }); });

function toMenu() {
  net?.close(); net = null;
  stopEngines();
  state.mode = 'menu'; state.kind = 'solo'; state.rival = null; state.paused = false;
  for (const c of Object.values(cars)) c.visible = false;
  history.replaceState(null, '', location.pathname);
  show('#menu');
}
document.querySelectorAll('.back').forEach((b) => b.addEventListener('click', () => {
  if (current === '#tracks') show('#select'); else toMenu();
}));
$('#btn-menu').addEventListener('click', toMenu);

// Title buttons → car select → track select.
let purpose = 'host';
const startSelect = (p, sub) => { purpose = p; $('#select-sub').textContent = sub; show('#select'); };
$('#btn-host').addEventListener('click', () => startSelect('host', 'Your friend gets the other car.'));
$('#btn-cpu').addEventListener('click', () => startSelect('cpu', 'The CPU drives the other car.'));
$('#btn-trial').addEventListener('click', () => startSelect('solo', 'Set your best lap times.'));
$('#btn-join').addEventListener('click', () => { $('#join-status').textContent = ''; show('#join'); $('#join-code').focus(); });
document.querySelectorAll('.card').forEach((card) => card.addEventListener('click', () => { state.myCar = card.dataset.car; showTracks(); }));

function showTracks() {
  const wrap = $('#track-cards'); wrap.innerHTML = '';
  for (const id of TRACK_IDS) {
    const def = TRACKS[id], best = getBest(id);
    const b = document.createElement('button'); b.className = 'track-card'; b.dataset.sfx = '';
    b.innerHTML = `<canvas width="560" height="260"></canvas><div class="info"><h3>${def.name}</h3><p>${def.blurb}</p>${best ? `<div class="best">Best lap ${fmtTime(best.lap)}</div>` : ''}</div>`;
    drawTrackPreview(b.querySelector('canvas'), def);
    b.addEventListener('click', () => chooseTrack(id));
    wrap.appendChild(b);
  }
  syncSeg('#laps-seg', 'laps', String(state.laps));
  show('#tracks');
}
document.querySelectorAll('#laps-seg button').forEach((b) => b.addEventListener('click', () => {
  state.laps = Number(b.dataset.laps); settings.laps = state.laps; saveSettings(settings); syncSeg('#laps-seg', 'laps', b.dataset.laps);
}));
function syncSeg(sel, attr, value) { document.querySelectorAll(`${sel} button`).forEach((b) => b.classList.toggle('on', b.dataset[attr] === value)); }

function drawTrackPreview(canvas, def) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, env = def.env;
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, hex(env.sky)); grad.addColorStop(1, hex(env.ground));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const curve = new THREE.CatmullRomCurve3(def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const pts = curve.getSpacedPoints(200);
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const s = Math.min((W - 60) / (maxX - minX), (H - 40) / (maxZ - minZ)), ox = (W - (maxX - minX) * s) / 2, oz = (H - (maxZ - minZ) * s) / 2;
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, c] of [[22, '#00000055'], [16, '#fff'], [10, '#6f6f76']]) {
    g.lineWidth = w; g.strokeStyle = c; g.beginPath();
    pts.forEach((p, i) => { const x = ox + (p.x - minX) * s, y = oz + (p.z - minZ) * s; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.stroke();
  }
  const p0 = pts[0]; g.fillStyle = '#e0342f'; g.beginPath(); g.arc(ox + (p0.x - minX) * s, oz + (p0.z - minZ) * s, 9, 0, 7); g.fill();
}

async function chooseTrack(id) {
  state.trackId = id;
  if (purpose === 'host') { hostRace(); return; }
  loader(`Loading ${TRACKS[id].name}…`);
  await Promise.all([carsReady, loadWorld(id)]);
  startRace(purpose);
}

// ---------- settings ----------
function openSettings(from) {
  settingsReturn = from;
  $('#set-music').value = settings.music; $('#set-sfx').value = settings.sfx; $('#set-fps').checked = settings.showFps;
  syncSeg('#set-quality', 'v', settings.quality); syncSeg('#set-camera', 'v', settings.camera);
  show('#settings');
}
$('#btn-settings').addEventListener('click', () => openSettings('#menu'));
$('#btn-pause-settings').addEventListener('click', () => openSettings('#pause'));
$('#btn-settings-done').addEventListener('click', () => { saveSettings(settings); show(settingsReturn); });
$('#set-music').addEventListener('input', (e) => { settings.music = Number(e.target.value); setVolumes(settings); });
$('#set-sfx').addEventListener('input', (e) => { settings.sfx = Number(e.target.value); setVolumes(settings); sfx('pop'); });
$('#set-fps').addEventListener('change', (e) => { settings.showFps = e.target.checked; $('#fps').classList.toggle('hidden', !settings.showFps); });
document.querySelectorAll('#set-quality button').forEach((b) => b.addEventListener('click', () => { settings.quality = b.dataset.v; syncSeg('#set-quality', 'v', b.dataset.v); applyQuality(); }));
document.querySelectorAll('#set-camera button').forEach((b) => b.addEventListener('click', () => { settings.camera = b.dataset.v; syncSeg('#set-camera', 'v', b.dataset.v); }));
$('#fps').classList.toggle('hidden', !settings.showFps);

// ---------- pause ----------
function pause() {
  if (!['countdown', 'racing'].includes(state.mode) || current !== null) return;
  state.paused = state.kind !== 'online'; // online races keep running for your friend
  state.pausedAt = performance.now();
  $('#pause-note').textContent = state.kind === 'online' ? 'The race keeps going for your friend!' : '';
  $('#btn-restart').classList.toggle('hidden', state.kind === 'online');
  for (const k in input) input[k] = false;
  show('#pause');
}
function resume() {
  if (state.paused) {
    const d = performance.now() - state.pausedAt;
    state.startAt += d; if (state.me) state.me.lapStart += d; if (state.rival?.laps) state.rival.lapStart += d;
  }
  state.paused = false; show(null);
}
$('#btn-pause').addEventListener('click', pause);
$('#btn-resume').addEventListener('click', resume);
$('#btn-restart').addEventListener('click', () => startRace(state.kind));
$('#btn-quit').addEventListener('click', toMenu);
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' && e.code !== 'KeyP') return;
  if (current === null) pause(); else if (current === '#pause') resume(); else if (current === '#settings' && settingsReturn === '#pause') show('#pause');
});

// ---------- networking ----------
function makeNet() {
  net = createNet({
    onOpen: () => { if (state.isHost) net.send({ t: 'setup', hostCar: state.myCar, track: state.trackId, laps: state.laps }); },
    onMessage: handleMessage,
    onClose: (reason) => {
      if (state.mode === 'menu') return;
      if (['racing', 'countdown', 'done'].includes(state.mode)) {
        toast(reason);
        state.kind = 'solo'; if (state.rival) { cars[state.rival.id].visible = false; state.rival.engine?.stop(); state.rival = null; }
        $('#hud-rival').textContent = 'Friend disconnected'; $('#btn-rematch').disabled = true;
      } else if (!state.isHost) {
        net?.close(); net = null; state.mode = 'menu';
        $('#join-status').textContent = reason; show('#join');
      } else { toast(reason); toMenu(); }
    },
  });
}

async function hostRace() {
  state.isHost = true; state.kind = 'online';
  const code = makeCode();
  $('#room-code').textContent = code;
  $('#lobby-track').textContent = `${TRACKS[state.trackId].name} · ${state.laps} lap${state.laps > 1 ? 's' : ''}`;
  $('#lobby-status').textContent = 'Opening the room…';
  show('#lobby'); state.mode = 'lobby';
  loadWorld(state.trackId);
  makeNet();
  await net.host(code);
  $('#lobby-status').textContent = 'Waiting for your friend to join…';
}
$('#btn-copy').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}?join=${$('#room-code').textContent}`;
  try { await navigator.clipboard.writeText(url); $('#btn-copy').textContent = 'Link copied!'; } catch { prompt('Copy this link:', url); }
  setTimeout(() => { $('#btn-copy').textContent = 'Copy invite link'; }, 2000);
});

function joinRace(code) {
  code = code.trim().toUpperCase();
  if (code.length !== 5) { $('#join-status').textContent = 'Codes are 5 letters.'; return; }
  state.isHost = false; state.kind = 'online'; state.mode = 'lobby';
  $('#join-status').textContent = 'Connecting…';
  makeNet(); net.join(code);
}
$('#btn-join-go').addEventListener('click', () => joinRace($('#join-code').value));
$('#join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRace(e.target.value); });

// Clock sync: offset = smallest (local receive time − sender time) seen recently ≈ clock difference + one-way delay.
const clock = { samples: [], offset: null, rtt: 0 };
function noteOffset(sent) {
  clock.samples.push(performance.now() - sent); if (clock.samples.length > 90) clock.samples.shift();
  clock.offset = Math.min(...clock.samples);
}

async function handleMessage(m) {
  switch (m.t) {
    case 'full': toast('That race already has two players.'); toMenu(); break;
    case 'setup':
      state.myCar = other(m.hostCar); state.trackId = m.track; state.laps = m.laps;
      $('#join-status').textContent = `Connected! You are ${CARS[state.myCar].name} on ${TRACKS[m.track].name}. Loading…`;
      await Promise.all([carsReady, loadWorld(m.track)]);
      net.send({ t: 'ready' });
      break;
    case 'ready':
      $('#lobby-status').textContent = 'Friend joined! Starting…';
      await Promise.all([carsReady, loadWorld(state.trackId)]);
      net.send({ t: 'go' }); startRace('online');
      break;
    case 'go': startRace('online'); break;
    case 's': {
      const r = state.rival; if (!r || !r.snaps) break;
      noteOffset(m.ts);
      // Unordered channel: keep snapshots sorted by send time, drop duplicates.
      const snaps = r.snaps;
      if (!snaps.length || m.ts > snaps[snaps.length - 1].ts) snaps.push(m);
      else if (!snaps.some((s) => s.ts === m.ts)) { snaps.push(m); snaps.sort((a, b) => a.ts - b.ts); }
      if (snaps.length > 40) snaps.splice(0, snaps.length - 40);
      if (m.ts >= (r.newest || 0)) { r.newest = m.ts; r.progress = m.p; r.lap = m.l; }
      r.lastSeen = performance.now();
      break;
    }
    case 'ping': net.send({ t: 'pong', ts: m.ts }); break;
    case 'pong': clock.rtt = performance.now() - m.ts; break;
    case 'finish': if (state.rival) { state.rival.finishTime = m.time; updateResults(); } break;
    case 'rematch':
      state.wantRematch.them = true;
      if (state.wantRematch.me) beginRematch(); else $('#result-status').textContent = 'Your friend wants a rematch!';
      break;
  }
}

// ---------- race flow ----------
function stopEngines() { state.me?.engine.stop(); state.rival?.engine?.stop(); }
const enginePitch = (id) => (id === 'mnki' ? 1 : 1.12);

function startRace(kind) {
  stopEngines();
  state.kind = kind; state.paused = false;
  const track = world.track, colliders = world.scenery.colliders;
  const mySlot = kind === 'online' ? (state.isHost ? 0 : 1) : 0;
  for (const c of Object.values(cars)) { c.visible = false; c.rotation.set(0, 0, 0); }
  const me = cars[state.myCar]; me.visible = true; me.add(headlight); me.add(headlight.target);
  headlight.position.set(0, 1.4, -1.5); headlight.target.position.set(0, 0, -20);
  const driving = createDriving(me, track, colliders);
  const s = track.startSlot(mySlot); driving.place(s.pos, s.heading);
  state.me = { driving, laps: createLapCounter(track.N, state.laps), lapStart: 0, bestLap: null, engine: createEngine(enginePitch(state.myCar)), out: {} };
  state.finishTime = null; state.wantRematch = { me: false, them: false };
  clock.samples = []; clock.offset = null;
  particles.clear(); skids.clear();

  const rid = other(state.myCar), rc = cars[rid], rs = track.startSlot(1 - mySlot);
  if (kind === 'online') {
    rc.visible = true; rc.position.copy(rs.pos); rc.rotation.set(0, rs.heading, 0);
    state.rival = { id: rid, snaps: [], newest: 0, progress: -0.01, lap: 0, finishTime: null, lastSeen: performance.now(), engine: createEngine(enginePitch(rid)), v: 0 };
  } else if (kind === 'cpu') {
    rc.visible = true;
    const rd = createDriving(rc, track, colliders); rd.place(rs.pos, rs.heading);
    state.rival = { id: rid, driving: rd, laps: createLapCounter(track.N, state.laps), ai: createAI(rc, track, rd), finishTime: null, lapStart: 0, engine: createEngine(enginePitch(rid)), v: 0 };
  } else state.rival = null;
  $('#hud-rival').textContent = kind === 'online' ? `vs ${CARS[rid].name}` : kind === 'cpu' ? `vs ${CARS[rid].name} (CPU)` : TRACKS[state.trackId].name;
  $('#hud-pos').classList.toggle('hidden', kind === 'solo');
  const best = getBest(state.trackId); $('#hud-best').textContent = best ? fmtTime(best.lap) : '–';

  snapCamera();
  state.startAt = performance.now() + 5000; // 2 s intro sweep, then 3-2-1
  state.me.lapStart = state.startAt; if (state.rival?.laps) state.rival.lapStart = state.startAt;
  state.mode = 'countdown'; state.lastBeep = 4;
  $('#btn-rematch').disabled = false; $('#result-status').textContent = '';
  $('#btn-change-track').classList.toggle('hidden', kind === 'online');
  playMusic(TRACKS[state.trackId].music);
  show(null);
}

function onLap(me, now) {
  const lapTime = now - me.lapStart; me.lapStart = now;
  const best = getBest(state.trackId), rec = !best || lapTime < best.lap;
  if (!me.bestLap || lapTime < me.bestLap) me.bestLap = lapTime;
  if (rec) { setBest(state.trackId, { lap: lapTime, car: state.myCar }); $('#hud-best').textContent = fmtTime(lapTime); }
  if (me.laps.finished) return;
  sfx(rec ? 'achievement' : 'levelup', { volume: 0.7 });
  const final = me.laps.lap === state.laps - 1;
  banner(`${final ? 'FINAL LAP! ' : ''}Lap ${fmtTime(lapTime)}${rec ? ' · New record!' : ''}`);
}

function finish(now) {
  state.finishTime = now - state.startAt;
  state.mode = 'done';
  if (state.kind === 'online') net.send({ t: 'finish', time: state.finishTime });
  const won = amAhead();
  sfx(won ? 'fanfare' : 'duel_win', { volume: 0.8 });
  banner(state.kind === 'solo' ? 'FINISH!' : won ? 'YOU WIN!' : 'FINISHED', 2200);
  updateResults();
  setTimeout(() => { if (state.mode === 'done' && current === null) show('#results'); }, 2200);
}

function updateResults() {
  if (state.finishTime === null) return;
  const me = CARS[state.myCar].name;
  const lines = [`${me}: ${fmtTime(state.finishTime)}${state.me.bestLap ? ` <small>(best lap ${fmtTime(state.me.bestLap)})</small>` : ''}`];
  let title = 'Finished!';
  if (state.rival) {
    const r = state.rival, rn = CARS[r.id].name + (state.kind === 'cpu' ? ' (CPU)' : '');
    title = amAhead() ? `${me} wins! 🏆` : `${rn} wins!`;
    lines.push(`${rn}: ${r.finishTime === null ? 'still racing…' : fmtTime(r.finishTime)}`);
  }
  const best = getBest(state.trackId);
  if (best && state.me.bestLap && best.lap === state.me.bestLap) lines.push('<span class="rec">New lap record!</span>');
  $('#result-title').textContent = title;
  $('#result-lines').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
}

function amAhead() {
  const r = state.rival, mine = state.finishTime;
  if (!r) return true;
  if (mine !== null && r.finishTime !== null) return mine <= r.finishTime;
  if (mine !== null || r.finishTime !== null) return mine !== null;
  const rp = r.laps ? r.laps.progress() : r.progress;
  return state.me.laps.progress() >= rp;
}

$('#btn-rematch').addEventListener('click', () => {
  if (state.kind !== 'online') { startRace(state.kind); return; }
  state.wantRematch.me = true; net.send({ t: 'rematch' });
  if (state.wantRematch.them) beginRematch(); else $('#result-status').textContent = 'Waiting for your friend…';
});
$('#btn-change-track').addEventListener('click', () => { purpose = state.kind; stopEngines(); state.mode = 'menu'; showTracks(); });
function beginRematch() {
  if (!state.isHost) return; // the guest starts when the host's 'go' arrives
  net.send({ t: 'go' }); startRace('online');
}

const track = () => world?.track;
// ---------- remote car: snapshot interpolation ----------
// We draw the other car ~110 ms in the past, blending between the two snapshots around that moment.
// That hides network jitter completely; if packets are late we extrapolate briefly along its velocity.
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
  // Light smoothing hides the small jump when an extrapolation turns out wrong.
  const k = 1 - Math.exp(-25 * dt);
  rc.position.x += (x - rc.position.x) * k; rc.position.z += (z - rc.position.z) * k;
  let dh = h - rc.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); rc.rotation.y += dh * k;
  if (track()?.heightAt) rc.position.y += ((world.track.heightAt(rc.position.x, rc.position.z) + 0.02) - rc.position.y) * k;
  r.st = st;
  r.v = v;
  r.state = { drifting: !!src.d, boosting: !!src.b, onRoad: true, driftCharge: 0 };
  spinWheels(rc, v, st, dt);
}

// ---------- camera ----------
const camLook = new THREE.Vector3(), camPos = new THREE.Vector3();
let shake = 0;
function camTarget(car, speed) {
  const close = settings.camera === 'close';
  const back = (close ? 6.5 : 9.5) + Math.min(Math.abs(speed) / 45, 1) * 2, height = close ? 3.2 : 4.4;
  return camPos.set(0, height, back).applyAxisAngle(THREE.Object3D.DEFAULT_UP, car.rotation.y).add(car.position);
}
function snapCamera() { const c = cars[state.myCar]; camera.position.copy(camTarget(c, 0)); camera.lookAt(c.position); }
const camVel = new THREE.Vector3();
function updateCamera(dt, speed, out, now) {
  const c = cars[state.myCar];
  // Race intro: a slow sweep around the grid before the countdown numbers appear.
  const introLeft = state.startAt - 3000 - now;
  if (introLeft > 0) {
    const t = 1 - introLeft / 2000, a = c.rotation.y + Math.PI * 0.85 - t * Math.PI * 0.85;
    camera.position.set(c.position.x + Math.sin(a) * (7 + t * 3), c.position.y + 1.6 + t * 2.4, c.position.z + Math.cos(a) * (7 + t * 3));
    camera.lookAt(c.position.x, c.position.y + 1.1, c.position.z);
    envFx.follow(c.position);
    return;
  }
  camera.position.lerp(camTarget(c, speed), 1 - Math.exp(-7 * dt));
  // Never dip under the hills when the car is off-road.
  if (world.track.heightAt) { const gy = world.track.heightAt(camera.position.x, camera.position.z) + 1.2; if (camera.position.y < gy) camera.position.y = gy; }
  // Look a little ahead of the car, more so at speed.
  const ahead = Math.min(Math.abs(speed) / 45, 1) * 4;
  camLook.set(c.position.x - Math.sin(c.rotation.y) * ahead, c.position.y + 1.4, c.position.z - Math.cos(c.rotation.y) * ahead);
  if (shake > 0.01) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= Math.exp(-8 * dt); }
  camera.lookAt(camLook);
  const fov = 62 + Math.min(Math.abs(speed) / 45, 1) * 10 + (out.boosting ? 6 : 0);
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
  mm.lineWidth = 7; mm.strokeStyle = '#fff8e9cc'; mm.lineJoin = 'round'; mm.stroke(minimapPath);
  const [sx, sy] = P(track.pts[0].x, track.pts[0].z); mm.fillStyle = '#111'; mm.fillRect(sx - 4, sy - 4, 8, 8);
  const dot = (car, color) => { const [x, y] = P(car.position.x, car.position.z); mm.beginPath(); mm.arc(x, y, 6, 0, 7); mm.fillStyle = color; mm.fill(); mm.lineWidth = 2; mm.strokeStyle = '#000'; mm.stroke(); };
  if (state.rival) dot(cars[state.rival.id], CARS[state.rival.id].color);
  dot(cars[state.myCar], CARS[state.myCar].color);
}

// ---------- main loop ----------
const perf = { t: 0, n: 0 };
let last = performance.now(), sendTimer = 0, pingTimer = 0, hudTimer = 0, frames = 0, fpsTime = 0;
renderer.setAnimationLoop((now) => {
  const rawDt = (now - last) / 1000; last = now;
  const dt = Math.min(rawDt, 0.05);
  frames++; fpsTime += rawDt;
  if (world) { world.scenery.update(now / 1000); world.track.animate(now / 1000); }
  particles.update(dt);

  const active = ['countdown', 'racing', 'done'].includes(state.mode) && world && state.me;
  if (active && !state.paused) raceFrame(now, dt);
  else if (!active) {
    const a = now / 14000;
    camera.position.set(Math.cos(a) * 150, 55, Math.sin(a) * 150); camera.lookAt(0, 8, 0);
    envFx.follow(camera.position.clone().setY(0));
  }
  // Adaptive resolution while racing: step down if frames are slow, back up when there's headroom.
  // (Frames over 0.1 s are stalls or a throttled background tab, not a slow GPU: ignore them.)
  if (active && !document.hidden && rawDt < 0.1) {
    perf.t += rawDt; perf.n++;
    if (perf.t > 2) {
      const avg = perf.t / perf.n * 1000;
      if (avg > 19.5) view.setScale(view.scale - 0.12); else if (avg < 14 && view.scale < 1) view.setScale(view.scale + 0.06);
      perf.t = 0; perf.n = 0;
    }
  }
  if (fpsTime > 0.5) {
    if (settings.showFps) $('#fps').textContent = `${Math.round(frames / fpsTime)} fps · ${Math.round(view.scale * 100)}% res${state.kind === 'online' && clock.rtt ? ` · ping ${Math.round(clock.rtt)} ms` : ''}`;
    frames = 0; fpsTime = 0;
  }
  view.render(dt);
});

function raceFrame(now, dt) {
  const me = state.me, myCar = cars[state.myCar];
  const left = state.startAt - now;
  if (state.mode === 'countdown') {
    const n = Math.ceil(left / 1000);
    if (n < state.lastBeep && n >= 1 && n <= 3) { beep(520, 0.15); state.lastBeep = n; }
    if (left <= 0) { state.mode = 'racing'; beep(1040, 0.35, 0.3); }
  }
  const cdText = left > 0 && left < 3000 ? String(Math.ceil(left / 1000)) : left <= 0 && left > -900 ? 'GO!' : '';
  const cd = $('#countdown');
  if (cd.textContent !== cdText) { cd.textContent = cdText; cd.classList.remove('pop'); void cd.offsetWidth; if (cdText) cd.classList.add('pop'); }

  // Our car.
  if (input.respawn) { input.respawn = false; if (state.mode === 'racing') me.driving.respawn(); }
  const out = me.driving.update(dt, input, state.mode === 'racing');
  me.out = out;
  if (out.stuck) { me.driving.respawn(); banner('Back on track', 900); }
  if (out.bump > 4) { sfx('bonk', { volume: Math.min(out.bump / 20, 1) }); shake = Math.min(out.bump / 40, 0.6); }
  if (out.boostStarted) sfx(out.turbo === 2 ? 'coin' : 'poof', { volume: 0.7, rate: out.turbo ? 1.2 : 1 });
  carParticles(particles, myCar, out, me.driving.speed, dt);
  animateCar(myCar, { accel: out.accel, steer: me.driving.steer, speed: me.driving.speed, braking: out.braking, boosting: out.boosting, drifting: out.drifting }, dt);
  skids.mark(myCar, 'me', out.onRoad && (out.drifting || (out.braking && Math.abs(me.driving.speed) > 12) || out.slip > 4));
  me.engine.update(me.driving.speed, state.mode === 'racing' && input.up ? 1 : 0, out.drifting ? 1 : Math.min(out.slip / 8, 1));
  if (state.mode !== 'countdown') {
    const before = me.laps.lap;
    me.laps.update(me.driving.index);
    if (me.laps.lap > before) onLap(me, now);
    if (state.mode === 'racing' && me.laps.finished) finish(now);
  }

  // Rival.
  const r = state.rival;
  if (r) {
    const rc = cars[r.id];
    if (state.kind === 'cpu') {
      const gap = r.laps.progress() - me.laps.progress();
      const rout = r.driving.update(dt, r.ai(gap), state.mode !== 'countdown' && !r.laps.finished);
      if (state.mode !== 'countdown') { r.laps.update(r.driving.index); if (r.laps.finished && r.finishTime === null) { r.finishTime = now - state.startAt; updateResults(); } }
      carParticles(particles, rc, rout, r.driving.speed, dt);
      animateCar(rc, { accel: rout.accel, steer: r.driving.steer, speed: r.driving.speed, braking: rout.braking, boosting: rout.boosting, drifting: rout.drifting }, dt);
      skids.mark(rc, 'rival', rout.onRoad && (rout.drifting || rout.slip > 4));
      r.v = r.driving.speed; r.state = rout;
    } else {
      updateRemote(r, rc, now, dt);
      if (r.state) {
        carParticles(particles, rc, r.state, r.v, dt);
        animateCar(rc, { accel: ((r.v - (r.prevV ?? r.v)) / Math.max(dt, 1e-3)), steer: r.st || 0, speed: r.v, braking: false, boosting: r.state.boosting, drifting: r.state.drifting }, dt);
        skids.mark(rc, 'rival', r.state.drifting);
        r.prevV = r.v;
      }
    }
    const dist = Math.hypot(rc.position.x - myCar.position.x, rc.position.z - myCar.position.z);
    r.engine.update(r.v, 1, r.state?.drifting ? 1 : 0, Math.max(0, 1 - dist / 70) * 0.7);
    // Car-to-car bump (our car moves; the CPU car is pushed too).
    if (dist < 2.8 && dist > 0.01) {
      const nx = (myCar.position.x - rc.position.x) / dist, nz = (myCar.position.z - rc.position.z) / dist, push = 2.8 - dist;
      myCar.position.x += nx * push; myCar.position.z += nz * push; me.driving.nudge(nx, nz, 3);
      if (state.kind === 'cpu') r.driving.nudge(-nx, -nz, 3);
      if (now - (state.lastCarBump || 0) > 400) { sfx('bonk', { volume: 0.6, rate: 0.8 }); shake = 0.25; state.lastCarBump = now; }
    }
  }

  // Network: 30 position updates a second, plus a ping every 2 s.
  if (state.kind === 'online' && net) {
    sendTimer += dt; pingTimer += dt;
    if (sendTimer >= 1 / 30) {
      sendTimer = 0;
      const sp = me.driving.speed, h = myCar.rotation.y;
      net.send({ t: 's', ts: now, x: +myCar.position.x.toFixed(2), z: +myCar.position.z.toFixed(2), h: +h.toFixed(3), v: +sp.toFixed(2),
        vx: +(-Math.sin(h) * sp).toFixed(2), vz: +(-Math.cos(h) * sp).toFixed(2), st: +me.driving.steer.toFixed(2), roll: +myCar.rotation.z.toFixed(3),
        d: out.drifting ? 1 : 0, b: out.boosting ? 1 : 0, p: +me.laps.progress().toFixed(4), l: me.laps.lap });
    }
    if (pingTimer > 2) { pingTimer = 0; net.send({ t: 'ping', ts: now }); }
  }

  // HUD text (15 updates a second is plenty).
  hudTimer += dt;
  if (hudTimer > 1 / 15) {
    hudTimer = 0;
    const elapsed = state.mode === 'countdown' ? 0 : (state.finishTime ?? now - state.startAt);
    $('#hud-time').textContent = fmtTime(elapsed);
    $('#hud-lap').textContent = `${Math.min(me.laps.lap + 1, state.laps)}/${state.laps}`;
    const kmh = Math.abs(me.driving.speed) * 3.6;
    $('#hud-speed').textContent = Math.round(kmh);
    $('#needle').style.transform = `rotate(${-120 + Math.min(kmh / 170, 1) * 240}deg)`;
    $('#gauge-arc').style.strokeDashoffset = String(251 - Math.min(kmh / 170, 1) * 188);
    $('#hud-pos').textContent = amAhead() ? '1st' : '2nd';
    if (state.kind === 'online' && r) $('#hud-rival').textContent = now - r.lastSeen > 3000 ? `${CARS[r.id].name}: connection slow…` : `vs ${CARS[r.id].name}`;
    $('#wrongway').classList.toggle('hidden', !out.wrongWay || state.mode !== 'racing');
    const meter = $('#drift-meter'), c = out.driftCharge || 0;
    meter.querySelector('i').style.width = `${Math.min(c / 1.8, 1) * 100}%`; meter.classList.toggle('lvl2', c > 1.8);
    drawMinimap();
  }
  updateCamera(dt, me.driving.speed, out, now);
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); view.setSize(innerWidth, innerHeight); particles.resize(); });

// Invite link: ?join=CODE goes straight to joining.
const invite = new URLSearchParams(location.search).get('join');
if (invite) { show('#join'); $('#join-code').value = invite; joinRace(invite); } else show('#menu');

// Dev-only handle for debugging in the browser console.
if (import.meta.env.DEV) window.__game = { state, cars, renderer, scene, camera, view, applyQuality, settings, get world() { return world; }, loadWorld, clock, input, feed: handleMessage, startRace };
