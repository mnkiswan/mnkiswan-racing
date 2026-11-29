import * as THREE from 'three';

export const ROAD_WIDTH = 13;
const SAMPLES = 600;

export const BOOST_LENGTH = 7;

/**
 * Builds a circuit's meshes into `scene` (a Group) and returns helpers for progress,
 * road checks, boost pads and start slots. `def` is an entry of TRACKS.
 */
export function createTrack(scene, def) {
  const curve = new THREE.CatmullRomCurve3(
    def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
  );
  const pts = curve.getSpacedPoints(SAMPLES);
  pts.pop(); // closed curve repeats the first point
  const N = pts.length;
  const tangents = pts.map((p, i) => pts[(i + 1) % N].clone().sub(pts[(i - 1 + N) % N]).normalize());
  const normals = tangents.map((t) => new THREE.Vector3(t.z, 0, -t.x)); // points to the right of travel
  const length = curve.getLength();

  // --- road surface ---
  const road = ribbon(pts, normals, -ROAD_WIDTH / 2, ROAD_WIDTH / 2, 0.03, length / 12);
  road.material = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.92 });
  road.receiveShadow = true;
  scene.add(road);

  // --- red/white kerbs ---
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTexture(), roughness: 0.8 });
  for (const side of [-1, 1]) {
    const a = side * ROAD_WIDTH / 2, b = side * (ROAD_WIDTH / 2 + 1.1);
    const k = ribbon(pts, normals, Math.min(a, b), Math.max(a, b), 0.05, length / 4);
    k.material = kerbMat; k.receiveShadow = true; scene.add(k);
  }

  // --- start/finish line ---
  const start = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 2.2), new THREE.MeshStandardMaterial({ map: checkerTexture() }));
  start.rotation.x = -Math.PI / 2;
  const startGroup = new THREE.Group();
  startGroup.add(start);
  startGroup.rotation.y = Math.atan2(-normals[0].z, normals[0].x); // plane width runs across the road
  startGroup.position.copy(pts[0]).setY(0.06);
  scene.add(startGroup);

  // --- boost pads (glowing chevrons across the road) ---
  const sampleLen = length / N;
  const boostRanges = (def.boosts || []).map((f) => {
    const i0 = Math.floor(f * N), span = Math.ceil(BOOST_LENGTH / sampleLen);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(5, BOOST_LENGTH), new THREE.MeshBasicMaterial({ map: boostTexture(), transparent: true }));
    pad.rotation.x = -Math.PI / 2;
    const g = new THREE.Group(); g.add(pad);
    const mid = (i0 + Math.floor(span / 2)) % N;
    g.position.copy(pts[mid]).setY(0.07);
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
  function animate(t) { for (const b of boostRanges) b.mat.map.offset.y = -(t * 1.6) % 1; }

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

  return { curve, pts, normals, tangents, N, length, nearest, startSlot, onBoost, animate, boosts: boostRanges };
}

function ribbon(pts, normals, left, right, y, uLength) {
  const N = pts.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i % N], n = normals[i % N], v = (i / N) * uLength;
    pos.push(p.x + n.x * left, y, p.z + n.z * left, p.x + n.x * right, y, p.z + n.z * right);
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

function roadTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6f6f76'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { const s = 60 + Math.random() * 70; g.fillStyle = `rgba(${s},${s},${s + 6},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = '#f3ecd8'; g.fillRect(w / 2 - 3, 0, 6, h * 0.55); // centre dash
    g.fillRect(8, 0, 5, h); g.fillRect(w - 13, 0, 5, h); // edge lines
  });
}
function kerbTexture() {
  return canvasTexture(16, 64, (g, w, h) => { g.fillStyle = '#e23b3b'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f7f3ea'; g.fillRect(0, h / 2, w, h / 2); });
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
