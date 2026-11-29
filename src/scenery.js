import * as THREE from 'three';
import { placeModel } from './assets.js';
import { ROAD_WIDTH } from './track.js';
import { createTerrain } from './terrain.js';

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
  const groundY = (x, z) => terrain.heightAt(x, z, track.nearest({ x, z }).dist);

  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // same layout for both players
  const inWater = (z, r) => env.water && z - r < env.sand.z + 4;
  const clearOfRoad = (x, z, r) => {
    if (inWater(z, r)) return false;
    for (const p of track.pts) if ((p.x - x) ** 2 + (p.z - z) ** 2 < (ROAD_WIDTH / 2 + 3 + r) ** 2) return false;
    return colliders.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > (c.r + r + 1) ** 2);
  };
  const atTrack = (t, side, dist) => {
    const i = Math.floor(t * track.N) % track.N, p = track.pts[i], n = track.normals[i];
    return [p.x + n.x * side * dist, p.z + n.z * side * dist, Math.atan2(-n.x * side, -n.z * side)];
  };

  // Landmarks and the start arch: unique, added as normal objects.
  const jobs = [placeModel('models/town/festival_arch.glb', { size: ROAD_WIDTH + 6 }).then((m) => {
    if (!m) return;
    m.position.copy(track.pts[0]); m.rotation.y = Math.atan2(-track.normals[0].z, track.normals[0].x); group.add(m);
  })];
  for (const [path, t, side, dist, size] of def.landmarks) {
    const [x, z, face] = atTrack(t, side, dist);
    colliders.push({ x, z, r: size * 0.42 });
    const y = groundY(x, z) - 0.6; // sink a little so slopes don't show gaps under the walls
    jobs.push(placeModel(`models/${path}.glb`, { size }).then((m) => { if (m) { m.position.set(x, y, z); m.rotation.y = face; group.add(m); } }));
  }
  for (const [x, z] of def.boats || []) {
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
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 5.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff }));
    pts.material.color.multiplyScalar(1.6);
    group.add(pts);
    animated.push((t) => { pts.material.size = 5.5 + Math.sin(t * 7) * 0.12; });
  }
  jobs.push(buildInstances(group, placements));

  for (let k = 0; k < (def.balloons || 0); k++) {
    const bx = -150 + rand() * 300, by = 35 + rand() * 25, bz = -150 + rand() * 300, phase = rand() * 6;
    jobs.push(placeModel('models/decor/hot_air_balloon.glb', { height: 14, shadows: false }).then((m) => {
      if (!m) return; m.position.set(bx, by, bz); group.add(m);
      animated.push((t) => { m.position.y = by + Math.sin(t * 0.4 + phase) * 1.5; });
    }));
  }
  await Promise.all(jobs);
  return { colliders, update: (t) => { for (const f of animated) f(t); } };
}

/**
 * Loads each model once and draws its copies with InstancedMeshes, one per 100 m chunk of the map,
 * so chunks behind the camera are skipped by frustum culling.
 */
const CHUNK = 100;
async function buildInstances(group, placements) {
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
