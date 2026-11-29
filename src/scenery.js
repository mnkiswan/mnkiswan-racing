import * as THREE from 'three';
import { placeModel } from './assets.js';
import { ROAD_WIDTH } from './track.js';

/**
 * Adds a track's environment to `group`: ground, water, landmarks, trees and props.
 * Repeated models are merged into InstancedMeshes (one draw call per part instead of per tree).
 * Returns { colliders: [{x, z, r}], update(t) }.
 */
export async function createScenery(group, track, def, quality) {
  const env = def.env, colliders = [], animated = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshStandardMaterial({ color: env.ground, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  if (env.sand) {
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(1000, 60), new THREE.MeshStandardMaterial({ color: env.sand.color, roughness: 1 }));
    sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.01, env.sand.z - 20); sand.receiveShadow = true; group.add(sand);
  }
  if (env.water) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1000, 500), new THREE.MeshStandardMaterial({ color: env.water.color, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.04, env.water.z - 250); group.add(water);
    animated.push((t) => { water.position.y = 0.04 + Math.sin(t * 0.8) * 0.05; });
  }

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
    jobs.push(placeModel(`models/${path}.glb`, { size }).then((m) => { if (m) { m.position.set(x, 0, z); m.rotation.y = face; group.add(m); } }));
  }
  for (const [x, z] of def.boats || []) {
    const rot = rand() * 6, phase = rand() * 6;
    jobs.push(placeModel('models/props/barge.glb', { size: 16, shadows: false }).then((m) => {
      if (!m) return; m.position.set(x, 0, z); m.rotation.y = rot; group.add(m);
      animated.push((t) => { m.position.y = Math.sin(t + phase) * 0.25; m.rotation.z = Math.sin(t * 0.7 + phase) * 0.03; });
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
    placements.push({ path, x, z, rot, scale, opts: tree ? { height: 9.5 } : { size: 2.5 } });
  }
  // Lanterns lining the road (twilight): glowing material instead of real lights, which would be costly.
  for (let k = 0; k < (def.lanterns || 0); k++) {
    const [x, z] = atTrack(k / def.lanterns, k % 2 ? 1 : -1, ROAD_WIDTH / 2 + 3);
    placements.push({ path: 'decor/lantern', x, z, rot: 0, scale: 1, opts: { height: 2.6 }, glow: true });
    colliders.push({ x, z, r: 0.6 });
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
      if (glow) { material = material.clone(); material.emissive = new THREE.Color(0xffb347); material.emissiveIntensity = 1.4; }
      const inst = new THREE.InstancedMesh(part.geometry, material, list.length);
      inst.castShadow = !glow; inst.receiveShadow = true;
      list.forEach((p, i) => {
        m.compose(pos.set(p.x, 0, p.z), q.setFromAxisAngle(up, p.rot), scl.setScalar(p.scale)).multiply(part.matrixWorld);
        inst.setMatrixAt(i, m);
      });
      inst.computeBoundingSphere();
      group.add(inst);
    }
  }));
}
