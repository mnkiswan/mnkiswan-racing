import * as THREE from 'three';
import { ROAD_WIDTH } from './track.js';
import { landHeight, polylineDist } from './elevation.js';

// ---------- noise ----------
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const FLAT = ROAD_WIDTH / 2 + 9; // flat verge either side of the road

/**
 * Ground height at (x, z), given the distance `d` to the road's centre line and the road height `ry`
 * there: level with the road on the verge, rolling into the land (and local hills) further away.
 */
export function terrainHeight(x, z, d, env, ry = 0) {
  const s = smooth(FLAT, FLAT + 45, d);
  const hill = env.hillAmp ?? 15, peak = env.mountainAmp ?? 110; // each map has its own landforms
  let h = ry + (landHeight(x, z, env) - ry) * s + s * (fbm(x * 0.011 + 3, z * 0.011) * hill + hill / 6);
  if (d < ROAD_WIDTH / 2 + 2) h -= 0.3 * smooth(ROAD_WIDTH / 2 + 2, ROAD_WIDTH / 2, d); // keep the ground just under the tarmac
  const r = Math.hypot(x, z), r0 = (env.__R || 180) + 120;
  h += smooth(r0, r0 + 220, r) * (peak * 0.27 + fbm(x * 0.0045 + 9, z * 0.0045) * peak);
  if (env.river) {
    // A river gorge: carves down to the water whatever the land does (the road crosses on a bridge).
    const R = env.river, cut = smooth(R.width * 1.8, R.width * 0.55, polylineDist(x, z, R.points));
    h += (R.level - 3 - h) * cut;
  }
  if (env.water) { const w = smooth(env.sand.z + 4, env.sand.z - 26, z); h = h * (1 - w) - w * 4; }
  if (env.__lake) {
    // Heart Lake: a basin inside the lake outline, with a small island in the middle.
    const L = env.__lake, inside = pointInPoly(x, z, L.poly);
    if (inside) {
      const edge = polyEdgeDist(x, z, L.poly);
      h = h * (1 - smooth(0, 10, edge)) - smooth(0, 10, edge) * 3;
      const ri = Math.hypot(x - L.cx, z - L.cz);
      if (ri < L.island + 6) h = Math.max(h, 0.6 - smooth(L.island - 3, L.island + 6, ri) * 3.6);
    }
  }
  return h;
}
export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function polyEdgeDist(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
/** Heart Lake outline: the track's own centre line shrunk towards the lake centre. */
export function setupLake(track, env) {
  if (!env.lake) { env.__lake = null; return null; }
  const [cx, cz] = env.lake.center, s = env.lake.scale;
  const poly = [];
  for (let i = 0; i < track.N; i += 6) poly.push([cx + (track.pts[i].x - cx) * s, cz + (track.pts[i].z - cz) * s]);
  env.__lake = { poly, cx, cz, island: env.lake.island };
  return env.__lake;
}

/** Fast distance-to-road lookup on a grid hash (used while building the terrain mesh). */
function distanceField(track) {
  const cell = 25, map = new Map();
  for (const p of track.pts) { const k = `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`; if (!map.has(k)) map.set(k, []); map.get(k).push(p); }
  return (x, z) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell); let best = Infinity, by = null;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const list = map.get(`${cx + i},${cz + j}`); if (!list) continue;
      for (const p of list) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; by = p.y; } }
    }
    return { d: Math.min(Math.sqrt(best), 90), ry: by ?? 0 };
  };
}

/** Builds the ground mesh (+ grass) into `group`. Returns heightAt(x, z, distToRoad). */
export function createTerrain(group, track, def, quality) {
  const env = def.env, field = distanceField(track);
  const dist = (x, z) => field(x, z).d;
  const lake = setupLake(track, env);
  env.__R = Math.max(...track.pts.map((p) => Math.hypot(p.x, p.z)));
  const SIZE = Math.max(1400, Math.round(2 * (env.__R + 650)));
  const SEG = quality === 'low' ? Math.min(200, Math.round(SIZE / 10)) : Math.min(340, Math.round(SIZE / 6));
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color(env.ground), dark = grass.clone().multiplyScalar(0.62), light = grass.clone().multiplyScalar(1.05).lerp(new THREE.Color(0xd9d77a), 0.12);
  const dirt = new THREE.Color(env.dirt || 0x9c7a50), rock = new THREE.Color(env.rock || 0x8c8a86), snow = new THREE.Color(0xf4f6fa);
  const sand = new THREE.Color(env.sand?.color || 0xe8d6a6), c = new THREE.Color();
  const patchCol = new THREE.Color(env.patch ? env.patch[0] : 0);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), f = field(x, z), d = f.d, h = terrainHeight(x, z, d, env, f.ry);
    pos.setY(i, h);
    const n = fbm(x * 0.05, z * 0.05, 3), n2 = fbm(x * 0.3 + 5, z * 0.3, 2);
    c.copy(dark).lerp(light, n);                                    // patchy grass
    if (env.patch) c.lerp(patchCol, smooth(0.45, 0.75, fbm(x * 0.018 + 7, z * 0.018 - 3, 3)) * env.patch[1]); // map-specific patches
    c.lerp(dirt, smooth(ROAD_WIDTH / 2 + 3.5, ROAD_WIDTH / 2 + 1.5, d) * 0.85); // worn verge by the kerb
    c.lerp(rock, smooth(28, 55, h) * (0.6 + n2 * 0.4));             // rocky slopes
    c.lerp(snow, smooth(85, 120, h));                               // snowy peaks
    if (env.water) c.lerp(sand, smooth(env.sand.z + 10, env.sand.z, z));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, map: detailTexture() });
  mat.map.repeat.set(SIZE / 6, SIZE / 6);
  // Split the index only. Shared normals and vertices keep all tile edges seamless.
  // Explicit bounds let Three skip the hills behind the camera.
  const stride = Math.ceil(SEG / 5)
  const point = new THREE.Vector3()
  for(let z=0;z<SEG;z+=stride)for(let x=0;x<SEG;x+=stride){
    const tile = new THREE.BufferGeometry()
    for(const [name,attribute] of Object.entries(geo.attributes))tile.setAttribute(name,attribute)
    const indices=[],bounds=new THREE.Box3()
    const endX=Math.min(SEG,x+stride),endZ=Math.min(SEG,z+stride)
    for(let row=z;row<=endZ;row++){
      for(let col=x;col<=endX;col++)bounds.expandByPoint(point.fromBufferAttribute(pos,row*(SEG+1)+col))
      if(row<endZ)indices.push(...geo.index.array.subarray(6*(row*SEG+x),6*(row*SEG+endX)))
    }
    tile.setIndex(indices)
    tile.boundingBox=bounds
    tile.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere())
    const ground = new THREE.Mesh(tile, mat)
    ground.receiveShadow = true
    ground.userData.road = true
    group.add(ground)
  }

  const heightAt = (x, z) => { const f = field(x, z); return terrainHeight(x, z, f.d, env, f.ry); };
  const update = [];
  if (env.water) update.push(addWater(group, env));
  if (lake) update.push(addLake(group, env, lake));
  if (env.river) update.push(addRiver(group, env));
  const grassScale = Math.min(1.5, Math.max(1, track.length / 950));
  if (quality !== 'low') update.push(addGrass(group, track, env, heightAt, dist, Math.round((quality === 'high' ? 9000 : 4000) * grassScale)));
  return { heightAt, update: (t) => { for (const f of update) f(t); } };
}

function detailTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const img = g.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const v = 185 + Math.random() * 55; img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---------- water (Seaside) ----------
function addWater(group, env) {
  const nm = noiseNormalMap();
  const mat = new THREE.MeshPhysicalMaterial({ color: env.water.color, roughness: 0.06, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.88, envMapIntensity: 1.3, clearcoat: 0.6 });
  nm.repeat.set(60, 30);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 700), mat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, -0.3, env.water.z - 330); group.add(water);
  return (t) => { nm.offset.set(t * 0.012, t * 0.02); };
}
function noiseNormalMap() {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), img = g.createImageData(N, N);
  const h = (x, y) => fbm(x / 22, y / 22, 3) + fbm(x / 7 + 3, y / 9, 2) * 0.4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h((x + 1) % N, y) - h((x - 1 + N) % N, y), dy = h(x, (y + 1) % N) - h(x, (y - 1 + N) % N);
    const nx = -dx * 6, ny = -dy * 6, nz = 1, l = Math.hypot(nx, ny, nz);
    img.data.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (nz / l * 0.5 + 0.5) * 255, 255], (y * N + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function addLake(group, env, lake) {
  const shape = new THREE.Shape(lake.poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  shape.holes.push(new THREE.Path().absarc(lake.cx, -lake.cz, lake.island - 1, 0, Math.PI * 2, true));
  const geo = new THREE.ShapeGeometry(shape, 24); geo.rotateX(-Math.PI / 2);
  const nm = noiseNormalMap(); nm.repeat.set(0.05, 0.05);
  const mat = new THREE.MeshPhysicalMaterial({ color: env.lake.color, roughness: 0.05, normalMap: nm, normalScale: new THREE.Vector2(0.3, 0.3), transparent: true, opacity: 0.9, clearcoat: 0.6, envMapIntensity: 1.3 });
  const water = new THREE.Mesh(geo, mat); water.position.y = -0.35; water.userData.road = true; group.add(water);
  return (t) => { nm.offset.set(t * 0.008, t * 0.013); };
}

function addRiver(group, env) {
  const R = env.river;
  const curve = new THREE.CatmullRomCurve3(R.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false);
  const pts = curve.getSpacedPoints(Math.round(curve.getLength() / 4)), pos = [], idx = [];
  pts.forEach((p, i) => {
    const t = curve.getTangentAt(Math.min(1, i / (pts.length - 1))), nx = t.z, nz = -t.x, w = R.width * 1.25;
    pos.push(p.x + nx * w, R.level, p.z + nz * w, p.x - nx * w, R.level, p.z - nz * w);
    if (i < pts.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nm = noiseNormalMap(); nm.repeat.set(0.04, 0.04);
  const mat = new THREE.MeshPhysicalMaterial({ color: R.color || 0x2f86b8, roughness: 0.06, normalMap: nm, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.9, clearcoat: 0.6, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  const water = new THREE.Mesh(g, mat); water.userData.road = true; group.add(water);
  // World-space UVs so the ripples don't stretch.
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 2]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return (t) => { nm.offset.set(t * 0.02, -t * 0.03); };
}

// ---------- grass & flowers (instanced, swaying in the wind) ----------
const windTime = { value: 0 };
function addGrass(group, track, env, heightAt, dist, count) {
  const tex = grassTexture();
  // Grass glows a little by itself: with a low sun or at night, up-facing normals would leave it black.
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, emissiveMap: tex, emissive: new THREE.Color(env.night ? 0x4a5f78 : 0x6f8a4a), emissiveIntensity: env.night ? 0.55 : 0.4 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windTime;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sway = sin(uTime * 1.8 + ip.x * 0.13 + ip.z * 0.09) * 0.5 + sin(uTime * 3.1 + ip.z * 0.31) * 0.2;
      transformed.x += sway * 0.22 * position.y; transformed.z += sway * 0.1 * position.y;`);
  };
  // Two crossed quads, pivot at the bottom.
  const q1 = new THREE.PlaneGeometry(1.4, 0.9); q1.translate(0, 0.45, 0);
  const q2 = q1.clone(); q2.rotateY(Math.PI / 2);
  const geo = mergeGeos([q1, q2]);
  let seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const chunks = new Map(), base = new THREE.Color(env.ground);
  for (let k = 0; k < count; k++) {
    const i = Math.floor(rand() * track.N), side = rand() < 0.5 ? -1 : 1, off = ROAD_WIDTH / 2 + 2 + rand() * rand() * 40;
    const p = track.pts[i], n = track.normals[i];
    const x = p.x + n.x * side * off + (rand() - 0.5) * 3, z = p.z + n.z * side * off + (rand() - 0.5) * 3;
    if (env.water && z < env.sand.z + 8) continue;
    if (env.__lake && pointInPoly(x, z, env.__lake.poly)) continue;
    if (env.river && polylineDist(x, z, env.river.points) < env.river.width * 1.6) continue;
    const d = dist(x, z); if (d < ROAD_WIDTH / 2 + 1.6) continue;
    const key = `${Math.floor(x / 160)},${Math.floor(z / 160)}`;
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push({ x, z, y: heightAt(x, z, d), s: 0.7 + rand() * 0.8, r: rand() * Math.PI, c: base.clone().multiplyScalar(0.75 + rand() * 0.35) });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const list of chunks.values()) {
    const inst = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((g, i) => { inst.setMatrixAt(i, m.compose(v.set(g.x, g.y, g.z), q.setFromAxisAngle(up, g.r), sc.setScalar(g.s))); inst.setColorAt(i, g.c); });
    inst.computeBoundingSphere(); inst.receiveShadow = true;
    group.add(inst);
  }
  return (t) => { windTime.value = t; };
}
function grassTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; const g = cv.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = 8 + Math.random() * 112, h = 40 + Math.random() * 54, bend = (Math.random() - 0.5) * 22;
    const shade = 120 + Math.random() * 80;
    g.strokeStyle = `rgb(${shade * 0.5},${shade},${shade * 0.32})`; g.lineWidth = 3 + Math.random() * 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 96); g.quadraticCurveTo(x + bend * 0.3, 96 - h * 0.6, x + bend, 96 - h); g.stroke();
  }
  for (let i = 0; i < 5; i++) { // a few flowers
    const x = 12 + Math.random() * 104, y = 20 + Math.random() * 30;
    g.fillStyle = ['#fff6f0', '#ffd23f', '#ff8fb3', '#c9a7ff'][Math.floor(Math.random() * 4)];
    for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(x + Math.cos(a * 1.256) * 4, y + Math.sin(a * 1.256) * 4, 3.4, 0, 7); g.fill(); }
    g.fillStyle = '#f2a900'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mergeGeos(list) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g of list) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + off); off += g.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  // Point normals up so the grass is lit like the ground under it (no dark backfaces).
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
