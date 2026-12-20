import * as THREE from 'three';
import { landHeight } from './elevation.js';

export const ROAD_WIDTH = 13;

// Check every segment, including the closing edge and opposite sides of hairpins.
export function roadClear(pts,x,z,radius,margin=1.25){
  const min2=(ROAD_WIDTH/2+radius+margin)**2
  let a=pts[pts.length-1]
  for(const b of pts){
    const dx=b.x-a.x,dz=b.z-a.z
    const u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
    if((a.x+u*dx-x)**2+(a.z+u*dz-z)**2<min2)return false
    a=b
  }
  return true
}
export const BOOST_LENGTH = 7;

/**
 * Builds a circuit's meshes into `scene` (a Group) and returns helpers for progress,
 * road checks, boost pads and start slots. `def` is an entry of TRACKS.
 */
export function createTrack(scene, def) {
  const curve = new THREE.CatmullRomCurve3(
    def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
  );
  const length = curve.getLength();
  const SAMPLES = Math.max(600, Math.min(2800, Math.round(length / 1.5))); // ~1.5 m between samples
  const pts = curve.getSpacedPoints(SAMPLES);
  pts.pop(); // closed curve repeats the first point
  const N = pts.length;
  // Road elevation: follow the land, smoothed into gentle climbs and dips (flat tracks stay at 0).
  if (def.env.elev) {
    let ys = pts.map((p) => landHeight(p.x, p.z, def.env) + (def.env.elev.lift || 0));
    for (let pass = 0; pass < 4; pass++) {
      const W = 40, out = new Array(N);
      for (let i = 0; i < N; i++) { let sum = 0; for (let k = -W; k <= W; k++) sum += ys[(i + k + N) % N]; out[i] = sum / (2 * W + 1); }
      ys = out;
    }
    pts.forEach((p, i) => { p.y = ys[i]; });
  }
  const tangents = pts.map((p, i) => pts[(i + 1) % N].clone().sub(pts[(i - 1 + N) % N]).setY(0).normalize());
  const normals = tangents.map((t) => new THREE.Vector3(t.z, 0, -t.x)); // horizontal, across the road
  // Slope along the road (rise over run), for kart pitch and a little gravity on hills.
  const slopes = pts.map((p, i) => { const a = pts[(i - 2 + N) % N], b = pts[(i + 2) % N]; return (b.y - a.y) / (Math.hypot(b.x - a.x, b.z - a.z) || 1); });

  // --- road surface ---
  const road = ribbon(pts, normals, -ROAD_WIDTH / 2, ROAD_WIDTH / 2, 0.03, length / 12);
  const [roadMap, roadBump] = roadTextures(def.env.road);
  road.material = new THREE.MeshStandardMaterial({ map: roadMap, bumpMap: roadBump, bumpScale: 1.5, roughness: 0.86, metalness: 0 });
  road.receiveShadow = true;
  scene.add(road);

  // --- raised red/white kerbs (a gentle hump, not a flat stripe) ---
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTexture(def.env.kerb), roughness: 0.55 });
  for (const side of [-1, 1]) {
    const k = kerb(pts, normals, side, length / 4);
    k.material = kerbMat; k.receiveShadow = true; k.castShadow = false; scene.add(k);
  }

  // --- barriers on the outside of corners ---
  const barriers = [];
  {
    const spots = [];
    for (let i = 0; i < N; i += 2) {
      const a = tangents[i], b = tangents[(i + 10) % N];
      const turn = a.x * b.z - a.z * b.x;
      if (Math.abs(turn) < 0.12) continue;
      const side = Math.sign(turn), d = ROAD_WIDTH / 2 + 3.2;
      if(!roadClear(pts,pts[i].x+normals[i].x*side*d,pts[i].z+normals[i].z*side*d,1.56))continue
      spots.push({ x: pts[i].x + normals[i].x * side * d, y: pts[i].y, z: pts[i].z + normals[i].z * side * d, h: Math.atan2(tangents[i].x, tangents[i].z) });
    }
    const geo = new THREE.BoxGeometry(0.35, 0.95, 3.1);
    const mat = new THREE.MeshStandardMaterial({ map: barrierTexture(def.env.barrier), roughness: 0.5 });
    const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    inst.count=spots.length
    spots.forEach((p, i) => { inst.setMatrixAt(i, m.compose(v.set(p.x, p.y + 0.47, p.z), q.setFromAxisAngle(up, p.h), one)); barriers.push({ x: p.x, z: p.z, r: 1.0 }); });
    inst.count = spots.length; inst.castShadow = true; inst.receiveShadow = true; inst.computeBoundingSphere(); inst.userData.road = true;
    scene.add(inst);
  }

  // --- start/finish line ---
  const start = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 2.2), new THREE.MeshStandardMaterial({ map: checkerTexture() }));
  start.rotation.x = -Math.PI / 2;
  const startGroup = new THREE.Group();
  startGroup.add(start);
  startGroup.rotation.y = Math.atan2(-normals[0].z, normals[0].x); // plane width runs across the road
  startGroup.position.copy(pts[0]); startGroup.position.y += 0.06;
  scene.add(startGroup);

  // --- boost pads (glowing chevrons across the road) ---
  const sampleLen = length / N;
  const boostRanges = (def.boosts || []).map((f) => {
    const i0 = Math.floor(f * N), span = Math.ceil(BOOST_LENGTH / sampleLen);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(5, BOOST_LENGTH), new THREE.MeshBasicMaterial({ map: boostTexture(), transparent: true }));
    pad.rotation.x = -Math.PI / 2;
    const g = new THREE.Group(); g.add(pad);
    const mid = (i0 + Math.floor(span / 2)) % N;
    g.position.copy(pts[mid]); g.position.y += 0.07;
    g.rotation.y = Math.atan2(-tangents[mid].x, -tangents[mid].z);
    scene.add(g);
    return { from: i0, to: (i0 + span) % N, centre: pts[mid], mat: pad.material };
  });
  /** True if a car at sample `index`, `pos` is on a boost pad (within the pad's width). */
  function onBoost(index, pos) {
    for (const b of boostRanges) {
      const inRange = b.from <= b.to ? index >= b.from && index <= b.to : index >= b.from || index <= b.to;
      if (inRange && Math.hypot(pos.x - b.centre.x, pos.z - b.centre.z) < BOOST_LENGTH / 2 + 2.6) return true;
    }
    return false;
  }
  const bridges=[]
  if(def.id==='venice')for(const f of [.18,.68]){
    const i=Math.floor(f*N),deck=new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH,.3,16),new THREE.MeshStandardMaterial({color:0xd79f79}))
    deck.position.copy(pts[i]);deck.rotation.y=Math.atan2(tangents[i].x,tangents[i].z)
    scene.add(deck);bridges.push({deck,i})
  }
  function animate(t) {
    for(const {deck,i} of bridges)deck.rotation.x=.15*Math.sin(t*1.6+i)
 for (const b of boostRanges) b.mat.map.offset.y = -(t * 1.6) % 1; }

  /** Nearest sample index to a position, searching near `hint` first for speed. */
  function nearest(pos, hint = -1) {
    let best = 0, bestD = Infinity;
    const scan = (i) => { const d = (pts[i].x - pos.x) ** 2 + (pts[i].z - pos.z) ** 2; if (d < bestD) { bestD = d; best = i; } };
    if (hint >= 0) { for (let k = -40; k <= 40; k++) scan((hint + k + N) % N); if (bestD < (ROAD_WIDTH * 2) ** 2) return { index: best, dist: Math.sqrt(bestD) }; }
    for (let i = 0; i < N; i++) scan(i);
    return { index: best, dist: Math.sqrt(bestD) };
  }

  /** Grid slot behind the start line: slot 0 = left, slot 1 = right. */
  function startSlot(slot) {
    const i = N - 6;
    const pos = pts[i].clone().addScaledVector(normals[i], slot === 0 ? -3 : 3);
    const heading = Math.atan2(-tangents[i].x, -tangents[i].z); // car forward is -Z
    return { pos, heading };
  }

  /** Road surface height at a sample (interpolated toward the next one by position). */
  function roadY(index, pos) {
    for(const {deck,i} of bridges)if(Math.abs(index-i)<9){
      const z=(pos.x-pts[i].x)*tangents[i].x+(pos.z-pts[i].z)*tangents[i].z
      if(Math.abs(z)<8)return Math.max(pts[index].y,deck.position.y+.15-z*Math.tan(deck.rotation.x))
    }
    const a = pts[index], b = pts[(index + 1) % N];
    if (!pos) return a.y;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((pos.x - a.x) * dx + (pos.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return a.y + (b.y - a.y) * t;
  }

  // --- tunnels of lights (romantic arches of fairy lights over the road) ---
  if (def.tunnels) buildLightTunnels(scene, def.tunnels, pts, normals, tangents, N, length);

  return { id:def.id, curve, pts, normals, tangents, slopes, N, length, nearest, startSlot, onBoost, animate, boosts: boostRanges, barriers, roadY, heightAt: null };
}

function buildLightTunnels(scene, tunnels, pts, normals, tangents, N, length) {
  const step = Math.max(1, Math.round(5 / (length / N))); // an arch every ~5 m
  const list = [];
  for (const [from, to] of tunnels) for (let i = Math.floor(from * N); i < Math.floor(to * N); i += step) list.push(i % N);
  const arch = new THREE.TorusGeometry(ROAD_WIDTH / 2 + 1.6, 0.22, 8, 28, Math.PI);
  const mat = new THREE.MeshStandardMaterial({ color: 0xfff0f6, roughness: 0.4, emissive: 0xffc6dc, emissiveIntensity: 0.6 });
  const inst = new THREE.InstancedMesh(arch, mat, list.length);
  const bulbs = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  list.forEach((i, k) => {
    const p = pts[i], h = Math.atan2(-tangents[i].x, -tangents[i].z);
    inst.setMatrixAt(k, m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(0, h, 0)), one));
    for (let b = 0; b <= 10; b++) {
      const a = (b / 10) * Math.PI, r = ROAD_WIDTH / 2 + 1.6, lx = Math.cos(a) * r, ly = Math.sin(a) * r;
      bulbs.push(p.x + normals[i].x * lx, p.y + ly, p.z + normals[i].z * lx);
    }
  });
  inst.castShadow = false; inst.computeBoundingSphere(); inst.userData.road = true; scene.add(inst);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
  const bm = new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  bm.color.multiplyScalar(3);
  const pts3 = new THREE.Points(g, bm); pts3.userData.road = true; scene.add(pts3);
}

function ribbon(pts, normals, left, right, y, uLength) {
  const N = pts.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i % N], n = normals[i % N], v = (i / N) * uLength;
    pos.push(p.x + n.x * left, p.y + y, p.z + n.z * left, p.x + n.x * right, p.y + y, p.z + n.z * right);
    uv.push(0, v, 1, v);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // Winding may face down depending on the side; render both sides.
  const m = new THREE.Mesh(g); m.material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); m.userData.road = true;
  return m;
}

function canvasTexture(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8;
  return t;
}

function roadTextures(base = '#4a4b52') {
  const W = 512, H = 512;
  const map = canvasTexture(W, H, (g) => {
    if(base==='rainbow'){
      base=g.createLinearGradient(0,0,W,0)
      ;['#fa537f','#ffab48','#ffdc55','#1edbc2','#736cff','#da69ff'].forEach((c,i)=>base.addColorStop(i/5,c))
    }
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) { const s = 60 + Math.random() * 80; g.fillStyle = `rgba(${s},${s},${s + 4},${0.25 + Math.random() * 0.35})`; g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    // darker racing line / tyre wear
    for (const x of [W * 0.33, W * 0.67]) { const gr = g.createLinearGradient(x - 50, 0, x + 50, 0); gr.addColorStop(0, 'rgba(20,20,24,0)'); gr.addColorStop(0.5, 'rgba(20,20,24,0.22)'); gr.addColorStop(1, 'rgba(20,20,24,0)'); g.fillStyle = gr; g.fillRect(x - 50, 0, 100, H); }
    // patch repairs
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(40,40,46,0.35)'; g.fillRect(Math.random() * W * 0.8, Math.random() * H, 40 + Math.random() * 80, 20 + Math.random() * 50); }
    g.fillStyle = '#f2ecdc'; g.fillRect(W / 2 - 5, 0, 10, H * 0.5);     // centre dash
    g.fillRect(14, 0, 9, H); g.fillRect(W - 23, 0, 9, H);              // edge lines
  });
  const bump = canvasTexture(256, 256, (g) => {
    const img = g.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = 110 + Math.random() * 90; img.data.set([v, v, v, 255], i * 4); }
    g.putImageData(img, 0, 0);
  });
  bump.colorSpace = THREE.NoColorSpace; bump.repeat.set(4, 4);
  return [map, bump];
}
function barrierTexture([c1, c2] = ['#d8262a', '#f4f1ea']) {
  return canvasTexture(256, 64, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 32, 0, 32, 64); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 256, 4); g.fillRect(0, 60, 256, 4);
  });
}
/** A kerb strip with a raised middle, either side of the road. */
function kerb(pts, normals, side, uLength) {
  const N = pts.length, inner = ROAD_WIDTH / 2, prof = [[inner, 0.03], [inner + 0.35, 0.13], [inner + 0.8, 0.13], [inner + 1.15, 0.03]];
  const pos = [], uv = [], idx = [], C = prof.length;
  for (let i = 0; i <= N; i++) {
    const p = pts[i % N], n = normals[i % N], v = (i / N) * uLength;
    prof.forEach(([d, y], j) => { pos.push(p.x + n.x * side * d, p.y + y, p.z + n.z * side * d); uv.push(j / (C - 1), v); });
    if (i < N) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g); m.material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); m.userData.road = true;
  return m;
}
function kerbTexture([c1, c2] = ['#e23b3b', '#f7f3ea']) {
  return canvasTexture(16, 64, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h / 2); g.fillStyle = c2; g.fillRect(0, h / 2, w, h / 2); });
}
function boostTexture() {
  const t = canvasTexture(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,170,40,0.35)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffe66b'; g.lineWidth = 10; g.lineCap = 'round';
    for (const y of [20, 84]) { g.beginPath(); g.moveTo(10, y + 30); g.lineTo(w / 2, y); g.lineTo(w - 10, y + 30); g.stroke(); }
  });
  t.repeat.set(1, 2); return t;
}
function checkerTexture() {
  const t = canvasTexture(208, 32, (g, w, h) => { for (let x = 0; x < 13; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } }, false);
  t.magFilter = THREE.NearestFilter; return t;
}
