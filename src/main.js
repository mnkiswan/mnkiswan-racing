import * as THREE from 'three';
import './style.css';
import { assetUrl } from './assets.js';
import { createTrack } from './track.js';
import { createScenery } from './scenery.js';
import { CARS, createCar } from './car.js';
import { createControls } from './controls.js';
import { createDriving, spinWheels } from './driving.js';
import { createLapCounter, LAPS, fmtTime } from './race.js';
import { createNet, makeCode } from './net.js';

const $ = (s) => document.querySelector(s);
const other = (id) => (id === 'mnki' ? 'swan' : 'mnki');

// ---------- art from Canva (optional: the menus still work without it) ----------
const titleArt = new Image();
titleArt.onload = () => document.querySelectorAll('.title-bg').forEach((el) => { el.style.backgroundImage = `url(${titleArt.src})`; });
titleArt.src = assetUrl('art/title.jpg');
document.querySelectorAll('[data-art]').forEach((img) => {
  const probe = new Image(); probe.onload = () => { img.src = probe.src; }; probe.src = assetUrl(`art/${img.dataset.art}.jpg`);
});

// ---------- 3D scene ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ed8ed);
scene.fog = new THREE.Fog(0x9ed8ed, 120, 340);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 800);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
$('#app').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xfff4dc, 0x78965b, 1.9));
const sun = new THREE.DirectionalLight(0xffefd0, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 200 });
scene.add(sun, sun.target);

const track = createTrack(scene);
const input = createControls();

const cars = {}; // id -> THREE.Group
let scenery = { colliders: [], update() {} };
const ready = Promise.all([
  createScenery(scene, track).then((s) => { scenery = s; }),
  ...Object.keys(CARS).map((id) => createCar(id).then((c) => { c.visible = false; scene.add(c); cars[id] = c; })),
]).then(() => { $('#loading').textContent = ''; });

// ---------- game state ----------
const state = {
  mode: 'menu',        // menu | lobby | countdown | racing | done
  online: false, isHost: false,
  myCar: 'mnki',
  driving: null, laps: null,
  startAt: 0, finishTime: null,
  rival: null,         // { id, target pos/heading, speed, progress, lap, finishTime, lastSeen }
  wantRematch: { me: false, them: false },
};
let net = null;

// ---------- screens ----------
const screens = ['#menu', '#select', '#lobby', '#join', '#results'];
function show(id) {
  for (const s of screens) $(s).classList.toggle('hidden', s !== id);
  $('#hud').classList.toggle('hidden', id !== null && id !== '#results');
}
function toast(msg) {
  const t = $('#error'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add('hidden'), 5000);
}
function toMenu() {
  net?.close(); net = null;
  state.mode = 'menu'; state.online = false; state.rival = null;
  for (const c of Object.values(cars)) c.visible = false;
  history.replaceState(null, '', location.pathname);
  show('#menu');
}
document.querySelectorAll('.back').forEach((b) => b.addEventListener('click', toMenu));
$('#btn-menu').addEventListener('click', toMenu);

let selectPurpose = 'host';
$('#btn-host').addEventListener('click', () => { selectPurpose = 'host'; $('#select-sub').textContent = 'Your friend gets the other car.'; show('#select'); });
$('#btn-practice').addEventListener('click', () => { selectPurpose = 'practice'; $('#select-sub').textContent = 'Practice laps on your own.'; show('#select'); });
$('#btn-join').addEventListener('click', () => { $('#join-status').textContent = ''; show('#join'); $('#join-code').focus(); });

document.querySelectorAll('.card').forEach((card) => card.addEventListener('click', async () => {
  state.myCar = card.dataset.car;
  if (selectPurpose === 'practice') { await ready; startRace({ online: false }); }
  else hostRace();
}));

// ---------- networking ----------
function makeNet() {
  net = createNet({
    onOpen: () => {
      if (state.isHost) net.send({ t: 'setup', hostCar: state.myCar });
    },
    onMessage: handleMessage,
    onClose: (reason) => {
      if (state.mode === 'menu') return;
      toast(reason);
      if (state.mode === 'racing' || state.mode === 'countdown' || state.mode === 'done') {
        state.online = false; if (state.rival) { cars[state.rival.id].visible = false; state.rival = null; }
        $('#hud-rival').textContent = 'Friend disconnected';
        $('#btn-rematch').disabled = true;
      } else if (!state.isHost) {
        // Stay on the join screen so the player can read why and try again.
        net?.close(); net = null; state.mode = 'menu';
        $('#join-status').textContent = reason; show('#join');
      } else toMenu();
    },
  });
}

async function hostRace() {
  state.isHost = true;
  const code = makeCode();
  $('#room-code').textContent = code;
  $('#lobby-status').textContent = 'Opening the room…';
  show('#lobby');
  state.mode = 'lobby';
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
  state.isHost = false; state.mode = 'lobby';
  $('#join-status').textContent = 'Connecting…';
  makeNet(); net.join(code);
}
$('#btn-join-go').addEventListener('click', () => joinRace($('#join-code').value));
$('#join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRace(e.target.value); });

async function handleMessage(m) {
  switch (m.t) {
    case 'full': toast('That race already has two players.'); toMenu(); break;
    case 'setup': // guest learns which car is free
      state.myCar = other(m.hostCar);
      $('#join-status').textContent = `Connected! You are ${CARS[state.myCar].name}. Loading…`;
      await ready;
      net.send({ t: 'ready' });
      break;
    case 'ready': // host: guest loaded, start
      $('#lobby-status').textContent = 'Friend joined! Starting…';
      await ready;
      net.send({ t: 'go' });
      startRace({ online: true });
      break;
    case 'go': startRace({ online: true }); break;
    case 's': if (state.rival) Object.assign(state.rival, { x: m.x, z: m.z, h: m.h, v: m.v, st: m.st, progress: m.p, lap: m.l, lastSeen: performance.now() }); break;
    case 'finish': if (state.rival) { state.rival.finishTime = m.time; updateResults(); } break;
    case 'rematch':
      state.wantRematch.them = true;
      if (state.wantRematch.me) beginRematch(); else $('#result-status').textContent = 'Your friend wants a rematch!';
      break;
  }
}

// ---------- race flow ----------
function startRace({ online }) {
  state.online = online;
  const mySlot = online ? (state.isHost ? 0 : 1) : 0;
  for (const c of Object.values(cars)) c.visible = false;
  const me = cars[state.myCar]; me.visible = true;
  state.driving = createDriving(me, track, scenery.colliders);
  const s = track.startSlot(mySlot); state.driving.place(s.pos, s.heading);
  state.laps = createLapCounter(track.N);
  state.finishTime = null; state.wantRematch = { me: false, them: false };

  if (online) {
    const rid = other(state.myCar), rc = cars[rid], rs = track.startSlot(1 - mySlot);
    rc.visible = true; rc.position.copy(rs.pos); rc.rotation.set(0, rs.heading, 0);
    state.rival = { id: rid, x: rs.pos.x, z: rs.pos.z, h: rs.heading, v: 0, st: 0, progress: 0, lap: 0, finishTime: null, lastSeen: performance.now() };
    $('#hud-rival').textContent = `vs ${CARS[rid].name}`;
  } else { state.rival = null; $('#hud-rival').textContent = 'Practice'; }

  snapCamera();
  state.startAt = performance.now() + 3000;
  state.mode = 'countdown';
  $('#btn-rematch').disabled = false; $('#result-status').textContent = '';
  show(null);
}

function finish() {
  state.finishTime = performance.now() - state.startAt;
  state.mode = 'done';
  if (state.online) net.send({ t: 'finish', time: state.finishTime });
  updateResults();
  setTimeout(() => { if (state.mode === 'done') show('#results'); }, 1200);
}

function updateResults() {
  if (state.finishTime === null) return;
  const me = CARS[state.myCar].name, lines = [`${me}: ${fmtTime(state.finishTime)}`];
  let title = 'Finished!';
  if (state.rival) {
    const r = state.rival, rn = CARS[r.id].name;
    const iWon = amAhead();
    title = iWon ? `${me} wins! 🏆` : `${rn} wins!`;
    lines.push(`${rn}: ${r.finishTime === null ? 'still racing…' : fmtTime(r.finishTime)}`);
  }
  $('#result-title').textContent = title;
  $('#result-lines').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
}

$('#btn-rematch').addEventListener('click', () => {
  if (!state.online) { startRace({ online: false }); return; }
  state.wantRematch.me = true; net.send({ t: 'rematch' });
  if (state.wantRematch.them) beginRematch(); else $('#result-status').textContent = 'Waiting for your friend…';
});
function beginRematch() {
  if (!state.isHost) return; // the guest starts when the host's 'go' arrives
  net.send({ t: 'go' });
  startRace({ online: true });
}

// ---------- camera ----------
const camOffset = new THREE.Vector3(0, 4.6, 10), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();
function camTarget(car) { return tmp.copy(camOffset).applyAxisAngle(THREE.Object3D.DEFAULT_UP, car.rotation.y).add(car.position); }
function snapCamera() { const c = cars[state.myCar]; camera.position.copy(camTarget(c)); camera.lookAt(c.position); }
function updateCamera(dt) {
  const c = cars[state.myCar];
  camera.position.lerp(camTarget(c), 1 - Math.exp(-6 * dt));
  camLook.set(c.position.x, c.position.y + 1.4, c.position.z);
  camera.lookAt(camLook);
  sun.position.set(c.position.x + 30, 60, c.position.z + 20); sun.target.position.copy(c.position);
}

// ---------- minimap ----------
const mm = $('#minimap').getContext('2d');
let mmBounds = null;
function drawMinimap() {
  if (!mmBounds) {
    const xs = track.pts.map((p) => p.x), zs = track.pts.map((p) => p.z);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    mmBounds = { minX, minZ, s: 150 / Math.max(maxX - minX, maxZ - minZ), ox: 15 + (150 - (maxX - minX) * 150 / Math.max(maxX - minX, maxZ - minZ)) / 2, oz: 15 + (150 - (maxZ - minZ) * 150 / Math.max(maxX - minX, maxZ - minZ)) / 2 };
  }
  const b = mmBounds, P = (x, z) => [b.ox + (x - b.minX) * b.s, b.oz + (z - b.minZ) * b.s];
  mm.clearRect(0, 0, 180, 180);
  mm.lineWidth = 7; mm.strokeStyle = '#fff8e9cc'; mm.lineJoin = 'round'; mm.beginPath();
  track.pts.forEach((p, i) => { const [x, y] = P(p.x, p.z); i ? mm.lineTo(x, y) : mm.moveTo(x, y); }); mm.closePath(); mm.stroke();
  const [sx, sy] = P(track.pts[0].x, track.pts[0].z); mm.fillStyle = '#111'; mm.fillRect(sx - 4, sy - 4, 8, 8);
  const dot = (car, color) => { const [x, y] = P(car.position.x, car.position.z); mm.beginPath(); mm.arc(x, y, 6, 0, 7); mm.fillStyle = color; mm.fill(); mm.lineWidth = 2; mm.strokeStyle = '#000'; mm.stroke(); };
  if (state.rival) dot(cars[state.rival.id], CARS[state.rival.id].color);
  dot(cars[state.myCar], CARS[state.myCar].color);
}

function amAhead() {
  const r = state.rival, mine = state.finishTime;
  if (!r) return true;
  if (mine !== null && r.finishTime !== null) return mine <= r.finishTime;
  if (mine !== null || r.finishTime !== null) return mine !== null;
  return state.laps.progress() >= r.progress;
}

// ---------- main loop ----------
let last = performance.now(), sendTimer = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  scenery.update(now / 1000);

  if (state.mode === 'countdown' || state.mode === 'racing' || state.mode === 'done') {
    const left = state.startAt - now;
    if (state.mode === 'countdown' && left <= 0) state.mode = 'racing';
    const cd = $('#countdown');
    cd.textContent = left > 0 ? String(Math.ceil(left / 1000)) : left > -900 ? 'GO!' : '';

    const me = cars[state.myCar];
    state.driving.update(dt, input, state.mode === 'racing');
    if (state.mode !== 'countdown') { state.laps.update(state.driving.index); if (state.mode === 'racing' && state.laps.finished) finish(); }

    if (state.rival) {
      const r = state.rival, rc = cars[r.id], k = 1 - Math.exp(-12 * dt);
      rc.position.x += (r.x - rc.position.x) * k; rc.position.z += (r.z - rc.position.z) * k;
      let dh = r.h - rc.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); rc.rotation.y += dh * k;
      spinWheels(rc, r.v, r.st, dt);
      // Bump off the other car (only our own car moves; theirs does the same on their screen).
      const dx = me.position.x - rc.position.x, dz = me.position.z - rc.position.z, d = Math.hypot(dx, dz);
      if (d < 2.8 && d > 0.01) { me.position.x = rc.position.x + dx / d * 2.8; me.position.z = rc.position.z + dz / d * 2.8; state.driving.speed *= 0.85; }

      sendTimer += dt;
      if (sendTimer > 1 / 20 && state.online) {
        sendTimer = 0;
        net.send({ t: 's', x: me.position.x, z: me.position.z, h: me.rotation.y, v: state.driving.speed, st: 0, p: state.laps.progress(), l: state.laps.lap });
      }
    }

    // HUD
    const elapsed = state.mode === 'countdown' ? 0 : (state.finishTime ?? now - state.startAt);
    $('#hud-time').textContent = fmtTime(elapsed);
    $('#hud-lap').textContent = `${Math.min(state.laps.lap + 1, LAPS)}/${LAPS}`;
    $('#hud-speed').textContent = Math.round(Math.abs(state.driving.speed) * 3.6);
    $('#hud-pos').textContent = amAhead() ? '1st' : '2nd';
    if (state.rival && now - state.rival.lastSeen > 3000) $('#hud-rival').textContent = `${CARS[state.rival.id].name}: connection slow…`;
    else if (state.rival) $('#hud-rival').textContent = `vs ${CARS[state.rival.id].name}`;
    drawMinimap();
    updateCamera(dt);
  } else {
    // Gentle fly-around behind the menus.
    const a = now / 9000;
    camera.position.set(Math.cos(a) * 160, 70, Math.sin(a) * 160); camera.lookAt(0, 0, 0);
    sun.position.set(40, 80, 30); sun.target.position.set(0, 0, 0);
  }
  renderer.render(scene, camera);
});

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// Invite link: ?join=CODE goes straight to joining.
const invite = new URLSearchParams(location.search).get('join');
if (invite) { show('#join'); $('#join-code').value = invite; joinRace(invite); } else show('#menu');

// Dev-only handle for debugging in the browser console.
if (import.meta.env.DEV) window.__game = { state, cars, track, renderer, scene, camera, get scenery() { return scenery; } };
