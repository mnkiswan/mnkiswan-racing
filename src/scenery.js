import {starters} from './starters.js'
import * as THREE from 'three';
import { placeModel } from './assets.js';
import { ROAD_WIDTH, roadClear } from './track.js';
import { createTerrain, pointInPoly } from './terrain.js';

/**
 * Adds a track's environment to `group`: ground, water, landmarks, trees and props.
 * Repeated models are merged into InstancedMeshes (one draw call per part instead of per tree).
 * Returns { colliders: [{x, z, r}], update(t) }.
 */
export async function createScenery(group, track, def, quality) {
  const env = def.env, colliders = [...track.barriers], animated = [];
  const terrain = createTerrain(group, track, def, quality);
  track.heightAt = terrain.heightAt;
  animated.push(terrain.update);
  const groundY = (x, z) => terrain.heightAt(x, z);
  buildBridges(group, track, terrain, colliders);

  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // same layout for both players
  const inWater = (z, r) => env.water && z - r < env.sand.z + 4;
  const inLake = (x, z) => env.__lake && pointInPoly(x, z, env.__lake.poly);
  const clearOfRoad = (x, z, r) => {
    if (inWater(z, r) || inLake(x, z)) return false;
    if(!roadClear(track.pts,x,z,r,3))return false
    return colliders.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > (c.r + r + 1) ** 2);
  };
  const atTrack = (t, side, dist) => {
    const i = Math.floor(t * track.N) % track.N, p = track.pts[i], n = track.normals[i];
    return [p.x + n.x * side * dist, p.z + n.z * side * dist, Math.atan2(-n.x * side, -n.z * side)];
  };

  // Landmarks and the start arch: unique, added as normal objects.
  let wave=()=>{}
  const jobs = [placeModel('models/town/festival_arch.glb', { size: ROAD_WIDTH + 6 }).then((m) => {
    if (!m) return;
    wave=starters(m);wave(2)
    m.position.copy(track.pts[0]); m.rotation.y = Math.atan2(-track.normals[0].z, track.normals[0].x); group.add(m);
  })];
  for (const [path, t, side, dist, size] of def.landmarks) {
    const [x, z, face] = atTrack(t, side, dist);
    // A rotated square can extend past its nominal half-width.
    if(!clearOfRoad(x,z,size*Math.SQRT1_2))continue
    colliders.push({ x, z, r: size * 0.42 });
    const y = groundY(x, z) - 0.6; // sink a little so slopes don't show gaps under the walls
    jobs.push(placeModel(`models/${path}.glb`, { size }).then((m) => { if (m) { m.position.set(x, y, z); m.rotation.y = face; group.add(m); } }));
  }
  // Romantic arches spanning the road (rose arches, heart arbors, arbors of lights).
  for (const [path, t] of def.arches || []) {
    // The heart arbor includes a solid wooden swing across the driving line.
    if(path==='decor/heart_arbor') continue
    const i = Math.floor(t * track.N) % track.N, p = track.pts[i], n = track.normals[i];
    if([-1,1].some(side=>!roadClear(track.pts,p.x+n.x*side*(ROAD_WIDTH/2+2.2),p.z+n.z*side*(ROAD_WIDTH/2+2.2),.9)))continue
    for (const side of [-1, 1]) colliders.push({ x: p.x + n.x * side * (ROAD_WIDTH / 2 + 2.2), z: p.z + n.z * side * (ROAD_WIDTH / 2 + 2.2), r: 0.9 });
    jobs.push(placeModel(`models/${path}.glb`, { size: ROAD_WIDTH + 5 }).then((m) => {
      if (!m) return; m.position.copy(p); m.rotation.y = Math.atan2(-n.z, n.x);
      // Some arches stand on a deck: sink it below the road so karts don't drive over a platform.
      if (path.includes('arbor_of_lights')) m.position.y -= 0.75;
      group.add(m);
    }));
  }
  // Island in the lake (Heart Lake).
  if (def.island && env.__lake && roadClear(track.pts,env.__lake.cx,env.__lake.cz,def.island[1]*Math.SQRT1_2,3)) {
    const [path, size] = def.island, L = env.__lake;
    jobs.push(placeModel(`models/${path}.glb`, { size }).then((m) => { if (m) { m.position.set(L.cx, 0.45, L.cz); group.add(m); } }));
  }
  for (const [x, z] of def.boats || []) {
    if(!roadClear(track.pts,x,z,12))continue
    const rot = rand() * 6, phase = rand() * 6;
    jobs.push(placeModel('models/props/barge.glb', { size: 16, shadows: false }).then((m) => {
      if (!m) return; m.position.set(x, -0.3, z); m.rotation.y = rot; group.add(m);
      animated.push((t) => { m.position.y = -0.4 + Math.sin(t + phase) * 0.25; m.rotation.z = Math.sin(t * 0.7 + phase) * 0.03; });
    }));
  }

  // Trees and props: decide every placement first, then build one instanced batch per model.
  const placements = [];
  const count = Math.round(def.density * (quality === 'low' ? 0.55 : 1));
  for (let k = 0; k < count * 1.4 && placements.length < count; k++) {
    const t = rand(), side = rand() < 0.5 ? -1 : 1, dist = ROAD_WIDTH / 2 + 5 + rand() * 48;
    const [x, z] = atTrack(t, side, dist);
    const tree = rand() < 0.75, r = tree ? 2.2 : 1.2;
    const list = tree ? def.trees : def.small, path = list[Math.floor(rand() * list.length)];
    const scale = tree ? 0.75 + rand() * 0.5 : 1, rot = rand() * Math.PI * 2;
    if (!clearOfRoad(x, z, r)) continue;
    colliders.push({ x, z, r });
    placements.push({ path, x, y: groundY(x, z) - 0.15, z, rot, scale, opts: tree ? { height: 9.5 } : { size: 2.5 } });
  }
  // Lanterns lining the road (twilight): glowing material instead of real lights, which would be costly.
  const halos = [];
  for (let k = 0; k < (def.lanterns || 0); k++) {
    const [x, z] = atTrack(k / def.lanterns, k % 2 ? 1 : -1, ROAD_WIDTH / 2 + 3);
    if(!roadClear(track.pts,x,z,.9))continue
    const y = groundY(x, z);
    placements.push({ path: 'decor/lantern', x, y, z, rot: 0, scale: 1, opts: { height: 2.6 }, glow: true });
    colliders.push({ x, z, r: 0.6 });
    halos.push(x, y + 2.0, z);
  }
  if (halos.length) {
    // Soft additive halos around each lantern: the look of light without the cost of real lights.
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(0.25, 'rgba(255,170,70,0.55)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 3.2, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff }));
    pts.material.color.multiplyScalar(1.3);
    group.add(pts);
    animated.push((t) => { pts.material.size = 3.2 + Math.sin(t * 7) * 0.08; });
  }
  jobs.push(buildInstances(group, placements, track.length > 1800 ? 220 : 100)); // bigger chunks on long maps = fewer draw calls

  for (let k = 0; k < (def.balloons || 0); k++) {
    const bx = -150 + rand() * 300, by = 35 + rand() * 25, bz = -150 + rand() * 300, phase = rand() * 6;
    jobs.push(placeModel('models/decor/hot_air_balloon.glb', { height: 14, shadows: false }).then((m) => {
      if (!m) return; m.position.set(bx, by, bz); group.add(m);
      animated.push((t) => { m.position.y = by + Math.sin(t * 0.4 + phase) * 1.5; });
    }));
  }
  const banners = createNoteBanners(group, track, def, groundY, colliders);
  await Promise.all(jobs);
  return { wave, colliders, update: (t) => { for (const f of animated) f(t); }, setNotes: banners.setNotes };
}

/**
 * Loads each model once and draws its copies with InstancedMeshes, one per 100 m chunk of the map,
 * so chunks behind the camera are skipped by frustum culling.
 */
async function buildInstances(group, placements, CHUNK = 100) {
  const byModel = new Map();
  for (const p of placements) {
    const key = `${p.path}|${Math.floor(p.x / CHUNK)}|${Math.floor(p.z / CHUNK)}`;
    if (!byModel.has(key)) byModel.set(key, []); byModel.get(key).push(p);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  await Promise.all([...byModel.values()].map(async (list) => {
    const { path, opts, glow } = list[0];
    const proto = await placeModel(`models/${path}.glb`, opts);
    if (!proto) return;
    proto.updateMatrixWorld(true);
    const parts = [];
    proto.traverse((o) => { if (o.isMesh) parts.push(o); });
    for (const part of parts) {
      let material = part.material;
      if (glow) { material = material.clone(); material.emissive = new THREE.Color(0xffb347); material.emissiveIntensity = 3.5; } // bright enough to bloom
      const inst = new THREE.InstancedMesh(part.geometry, material, list.length);
      inst.castShadow = !glow; inst.receiveShadow = true;
      list.forEach((p, i) => {
        m.compose(pos.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.rot), scl.setScalar(p.scale)).multiply(part.matrixWorld);
        inst.setMatrixAt(i, m);
      });
      inst.computeBoundingSphere();
      group.add(inst);
    }
  }));
}

/**
 * Love-note banners: a pink-framed board on two posts beside the road, angled toward drivers.
 * setNotes(['...', '...']) repaints them (the partner's note arrives over the network).
 */
function createNoteBanners(group, track, def, groundY, colliders) {
  const boards = [];
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf6efe6, roughness: 0.6 });
  const gates=(def.arches||[]).filter(([path])=>path==='decor/heart_arbor').map(([,t])=>t)
  const slots=def.notes.filter(t=>gates.every(g=>Math.abs(g-t)>.036))
  for (const [index,t] of [...slots,...gates].entries()) {
    const i = Math.floor(t * track.N) % track.N, p = track.pts[i], n = track.normals[i], tg = track.tangents[i];
    const overhead = gates.includes(t) || index % 2 === 0;
    const offset = overhead ? 0 : ROAD_WIDTH / 2 + 5.5;
    const x = p.x - n.x * offset, z = p.z - n.z * offset;
    if(!overhead&&!roadClear(track.pts,x,z,4.6,.6))continue
    if(overhead&&[-1,1].some(side=>!roadClear(track.pts,x+side*n.x*(ROAD_WIDTH/2+1),z+side*n.z*(ROAD_WIDTH/2+1),.2,.6)))continue
    const g = new THREE.Group();
    g.position.set(x,overhead ? p.y : Math.max(p.y-1,groundY(x,z)),z);
    g.rotation.y = Math.atan2(-tg.x, -tg.z) - (overhead ? 0 : .6);
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    // Separate front and rear faces keep the lettering readable in both directions.
    const face = new THREE.MeshBasicMaterial({map:tex,toneMapped:false});
    const height=overhead?8.5:4.4, width=overhead?ROAD_WIDTH+3:9;
    const board = new THREE.Mesh(new THREE.BoxGeometry(width,3.4,.25), [postMat,postMat,postMat,postMat,face,face]);
    board.position.y=height; board.name='Love letter'; g.add(board);
    const span=overhead ? ROAD_WIDTH/2+1 : 3.6;
    for (const px of [-span,span]) {
      const post=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,height+2,8),postMat);
      post.position.set(px,height/2-1,0); g.add(post);
    }
    group.add(g)
    if(!overhead)colliders.push({x,z,r:2.2});
    const data={cv,tex};
    boards.push(data);
    paint(data,'You make my heart race');
  }
  function paint(b, text) {
    const g = b.cv.getContext('2d'), W = b.cv.width, H = b.cv.height;
    const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#ff8fb8'); grad.addColorStop(1, '#ffc6a8');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff8f4'; roundRect(g, 22, 22, W - 44, H - 44, 36); g.fill();
    g.fillStyle = '#ff5c8a'; for (const [hx, hy, s] of [[70, 70, 1.1], [W - 70, H - 70, 1.1], [W - 80, 64, 0.7], [76, H - 70, 0.7]]) heart(g, hx, hy, 26 * s);
    g.fillStyle = '#c2185b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 114; g.font = `700 ${size}px Fredoka, sans-serif`;
    const lines = wrap(g, text, W - 200);
    while (lines.length > 2 || lines.some((l) => g.measureText(l).width > W - 180)) { size -= 6; g.font = `700 ${size}px Fredoka, sans-serif`; lines.splice(0, lines.length, ...wrap(g, text, W - 200)); if (size < 40) break; }
    lines.forEach((l, k) => g.fillText(l, W / 2, H / 2 + (k - (lines.length - 1) / 2) * size * 1.1,W-160));
    b.tex.needsUpdate = true;
  }
  return { setNotes(texts) { boards.forEach((b, i) => paint(b, texts[i % texts.length] || '')); } };
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function heart(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.7, y - s * 1.3, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.1, x, y + s * 0.9); g.fill();
}
function wrap(g, text, max) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (g.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}

/**
 * Bridges: wherever the ground under the road drops away (a river gorge, a valley), add railings,
 * stone pillars and a deck edge, plus colliders so karts can't drive off the side.
 */
function buildBridges(group, track, terrain, colliders) {
  const posts = [], pillars = [], deck = [];
  const N = track.N, step = Math.max(1, Math.round(2.2 / (track.length / N)));
  let onBridge = false;
  for (let i = 0; i < N; i += step) {
    const p = track.pts[i], ground = terrain.heightAt(p.x, p.z);
    const bridge = ground < p.y - 2.2;
    if (!bridge) { onBridge = false; continue; }
    const n = track.normals[i];
    const offset=ROAD_WIDTH/2+1.25
    if([-1,1].some(side=>!roadClear(track.pts,p.x+side*n.x*offset,p.z+side*n.z*offset,.75,.4)))continue
    for (const side of [-1, 1]) {
      const d = ROAD_WIDTH / 2 + 1.25, x = p.x + n.x * side * d, z = p.z + n.z * side * d;
      posts.push({ x, y: p.y, z, i }); colliders.push({ x, z, r: 0.75 });
      if (i % (step * 6) === 0) pillars.push({ x: p.x + n.x * side * (ROAD_WIDTH / 2 - 0.5), z: p.z + n.z * side * (ROAD_WIDTH / 2 - 0.5), top: p.y - 0.6, bottom: terrain.heightAt(x, z) - 2 });
    }
    deck.push(i);
    onBridge = true;
  }
  if (!posts.length) return;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.55 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc4b6, roughness: 0.9 });
  // Railing posts + a top rail segment between each post and the next one along the road.
  const postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 1.2, 0.28), white, posts.length);
  const railMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 1), white, posts.length);
  posts.forEach((pp, k) => {
    postMesh.setMatrixAt(k, m.compose(v.set(pp.x, pp.y + 0.6, pp.z), q.identity(), sc.set(1, 1, 1)));
    const nx = posts[k + 2]; // same side, next sample
    if (nx && nx.i - pp.i <= step) {
      const dx = nx.x - pp.x, dy = nx.y - pp.y, dz = nx.z - pp.z, len = Math.hypot(dx, dy, dz);
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.set(dx, dy, dz).normalize());
      railMesh.setMatrixAt(k, m.compose(v.set(pp.x + dx / 2, pp.y + 1.15, pp.z + dz / 2), q, sc.set(1, 1, len)));
    } else railMesh.setMatrixAt(k, m.makeScale(0, 0, 0));
  });
  for (const im of [postMesh, railMesh]) { im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.road = true; group.add(im); }
  if (pillars.length) {
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 1.15, 1, 10), stone, pillars.length);
    pillars.forEach((pl, k) => { const h = Math.max(1, pl.top - pl.bottom); pm.setMatrixAt(k, m.compose(v.set(pl.x, pl.bottom + h / 2, pl.z), q.identity(), sc.set(1, h, 1))); });
    pm.castShadow = true; pm.receiveShadow = true; pm.computeBoundingSphere(); pm.userData.road = true; group.add(pm);
  }
  // Deck edge: a thick slab under the road on bridge stretches.
  const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(ROAD_WIDTH + 3, 1.0, 1), stone, deck.length);
  deck.forEach((i, k) => {
    const p = track.pts[i], t = track.tangents[i], len = (track.length / N) * step + 0.4;
    slab.setMatrixAt(k, m.compose(v.set(p.x, p.y - 0.52, p.z), q.setFromAxisAngle(up, Math.atan2(t.x, t.z)), sc.set(1, 1, len)));
  });
  slab.castShadow = true; slab.receiveShadow = true; slab.computeBoundingSphere(); slab.userData.road = true; group.add(slab);
}
