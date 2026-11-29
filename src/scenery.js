import * as THREE from 'three';
import { placeModel } from './assets.js';
import { ROAD_WIDTH } from './track.js';

// Models from the MNKISWAN Meadow repo (CC0 sources, see public/assets/models/CREDITS.md).
const TREES = ['trees/pine', 'trees/apple_tree', 'trees/cherry_tree', 'trees/maple_tree', 'trees/orange_tree'];
const SMALL = ['decor/hay_bales', 'decor/scarecrow', 'decor/sunflower_planter', 'decor/flower_bed'];
// Landmarks: [model, sample position along lap 0..1, side (+1 right / -1 left), distance from centre, size]
const LANDMARKS = [
  ['decor/grand_windmill', 0.08, -1, 30, 22],
  ['buildings/barn', 0.17, 1, 26, 16],
  ['town/watermill', 0.27, -1, 28, 16],
  ['town/lighthouse', 0.36, 1, 30, 24],
  ['town/cottages', 0.45, -1, 30, 22],
  ['town/chapel', 0.55, 1, 28, 16],
  ['buildings/mill', 0.63, -1, 28, 16],
  ['town/tea_room', 0.72, 1, 26, 14],
  ['town/village_bakery', 0.82, -1, 26, 14],
  ['buildings/farmhouse', 0.91, 1, 26, 14],
];

/** Adds the countryside around the track. Returns colliders [{x, z, r}] that cars bounce off. */
export async function createScenery(scene, track) {
  const colliders = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x8ebd68, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // same layout for both players

  const clearOfRoad = (x, z, r) => {
    for (const p of track.pts) if ((p.x - x) ** 2 + (p.z - z) ** 2 < (ROAD_WIDTH / 2 + 3 + r) ** 2) return false;
    return colliders.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > (c.r + r + 1) ** 2);
  };
  const add = async (path, x, z, opts, rotY = rand() * Math.PI * 2, solid = true) => {
    const m = await placeModel(`models/${path}.glb`, opts);
    if (!m) return;
    m.position.set(x, 0, z); m.rotation.y = rotY; scene.add(m);
    if (solid) colliders.push({ x, z, r: m.userData.radius * 0.7 });
  };
  const atTrack = (t, side, dist) => {
    const i = Math.floor(t * track.N) % track.N, p = track.pts[i], n = track.normals[i];
    return [p.x + n.x * side * dist, p.z + n.z * side * dist, Math.atan2(-n.x * side, -n.z * side)];
  };

  const jobs = [];
  // Festival arch over the start line.
  jobs.push(placeModel('models/town/festival_arch.glb', { size: ROAD_WIDTH + 6 }).then((m) => {
    if (!m) return;
    m.position.copy(track.pts[0]);
    m.rotation.y = Math.atan2(-track.normals[0].z, track.normals[0].x);
    scene.add(m);
  }));

  for (const [path, t, side, dist, size] of LANDMARKS) {
    const [x, z, face] = atTrack(t, side, dist);
    colliders.push({ x, z, r: size * 0.45 }); // reserve the spot right away
    jobs.push(add(path, x, z, { size }, face, false));
  }
  await Promise.all(jobs);

  // Trees and farm props scattered along both sides of the road.
  const props = [];
  for (let k = 0; k < 170; k++) {
    const t = rand(), side = rand() < 0.5 ? -1 : 1, dist = ROAD_WIDTH / 2 + 5 + rand() * 45;
    const [x, z] = atTrack(t, side, dist);
    const tree = rand() < 0.78;
    const r = tree ? 2.2 : 1.2;
    if (!clearOfRoad(x, z, r)) continue;
    colliders.push({ x, z, r });
    const path = tree ? TREES[Math.floor(rand() * TREES.length)] : SMALL[Math.floor(rand() * SMALL.length)];
    props.push(add(path, x, z, tree ? { height: 7 + rand() * 5 } : { size: 2.5 }, rand() * Math.PI * 2, false)); // collider already added above
  }
  // Hot-air balloons drifting overhead (decor only).
  for (let k = 0; k < 4; k++) {
    props.push(placeModel('models/decor/hot_air_balloon.glb', { height: 14, shadows: false }).then((m) => {
      if (!m) return; m.position.set(-150 + rand() * 300, 35 + rand() * 25, -150 + rand() * 300);
      m.userData.bob = rand() * 6; scene.add(m); balloons.push(m);
    }));
  }
  await Promise.all(props);
  return { colliders, update: (t) => { for (const b of balloons) b.position.y += Math.sin(t * 0.4 + b.userData.bob) * 0.01; } };
}
const balloons = [];
