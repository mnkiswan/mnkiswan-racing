import * as THREE from 'three';
import { placeModel } from './assets.js';

/**
 * The two racers. Drop Tripo3D / Hyper3D exports into public/assets/cars/ with these
 * names and they replace the built-in placeholder cars automatically (see docs/car-models.md).
 */
export const CARS = {
  mnki: {
    name: 'Mnki', color: '#e0342f', accent: 0xf2b632,
    glb: 'cars/mnki-car.glb',
    glbLength: 4.2,     // car length in metres after scaling
    glbRotationY: 0,    // turn this (radians) if the model doesn't face forward (-Z)
    glbHasDriver: false, // true if the character is already modelled inside the car
    driver: 'cast/mnki.glb',
  },
  swan: {
    name: 'Swan', color: '#f6f1ea', accent: 0xf28bb0,
    glb: 'cars/swan-car.glb',
    glbLength: 4.2,
    glbRotationY: 0,
    glbHasDriver: false,
    driver: 'cast/swan.glb',
  },
};

/** Builds a car: the GLB if the player has provided one, otherwise the themed placeholder. */
export async function createCar(id) {
  const cfg = CARS[id];
  const car = new THREE.Group();
  car.userData.wheels = []; car.userData.wheelRadius = 0.42;

  const glb = await placeModel(cfg.glb, { size: cfg.glbLength });
  if (glb) {
    glb.rotation.y = cfg.glbRotationY;
    car.add(glb);
  } else {
    buildPlaceholder(car, id, cfg);
  }

  if (!glb || !cfg.glbHasDriver) {
    const driver = await placeModel(cfg.driver, { height: 1.55 });
    if (driver) { driver.position.set(0, glb ? 0.45 : 0.42, 0.25); driver.rotation.y = Math.PI; car.add(driver); }
  }
  return car;
}

function buildPlaceholder(car, id, cfg) {
  const body = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.4 });
  const accent = new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2a30, roughness: 0.7 });
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; car.add(m); return m;
  };
  // Open-top kart-style body so the driver is visible.
  box(1.95, 0.55, 3.6, body, 0, 0.72, 0);
  box(1.95, 0.35, 0.9, body, 0, 1.12, -1.25);        // bonnet
  box(1.95, 0.4, 0.75, body, 0, 1.14, 1.38);         // rear deck
  box(0.3, 0.32, 1.2, body, -0.85, 1.15, 0.25);      // cockpit sides
  box(0.3, 0.32, 1.2, body, 0.85, 1.15, 0.25);
  box(0.5, 0.06, 3.62, accent, 0, 1.31, -0.1).scale.set(1, 1, 0.99); // racing stripe
  box(1.5, 0.05, 0.55, dark, 0, 1.55, -0.55).rotation.x = -0.5;      // windscreen
  box(2.1, 0.1, 0.4, accent, 0, 1.55, 1.85);         // spoiler
  box(0.12, 0.25, 0.12, dark, -0.7, 1.4, 1.8); box(0.12, 0.25, 0.12, dark, 0.7, 1.4, 1.8);

  if (id === 'mnki') {
    // Curly monkey-tail antenna.
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 20, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0x8a4b22 }));
    tail.position.set(0.7, 1.75, 1.55); tail.rotation.y = Math.PI / 2; tail.castShadow = true; car.add(tail);
  } else {
    // Little gold crown on the bonnet.
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.5, roughness: 0.3 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.22, 10, 1, true), gold);
    crown.position.set(0, 1.42, -1.25); car.add(crown);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), gold); const a = (i / 5) * Math.PI * 2; s.position.set(Math.cos(a) * 0.28, 1.6, -1.25 + Math.sin(a) * 0.28); car.add(s); }
  }

  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.38, 24);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.4, 16);
  for (const [x, z] of [[-1.02, -1.15], [1.02, -1.15], [-1.02, 1.2], [1.02, 1.2]]) {
    const wheel = new THREE.Group(); wheel.position.set(x, 0.42, z);
    const spin = new THREE.Group(); wheel.add(spin);
    const tire = new THREE.Mesh(tireGeo, dark); tire.rotation.z = Math.PI / 2; tire.castShadow = true; spin.add(tire);
    const hub = new THREE.Mesh(hubGeo, accent); hub.rotation.z = Math.PI / 2; spin.add(hub);
    car.add(wheel); car.userData.wheels.push({ wheel, spin, front: z < 0 });
  }
  const head = new THREE.MeshStandardMaterial({ color: 0xfff1ba, emissive: 0xffd780, emissiveIntensity: 0.7 });
  for (const x of [-0.65, 0.65]) box(0.4, 0.18, 0.08, head, x, 0.9, -1.82);
}
