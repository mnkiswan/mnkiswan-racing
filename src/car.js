import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { placeModel } from './assets.js';

/**
 * The two racers. Drop Tripo3D / Hyper3D exports into public/assets/cars/ with these
 * names and they replace the built-in karts automatically (see docs/car-models.md).
 */
export const CARS = {
  mnki: {
    name: 'Mnki', color: '#e0342f', paint: 0xd8231f, accent: 0xf2b632, rim: 0xf2b632,
    glb: 'cars/mnki-car.glb', glbLength: 3.4, glbRotationY: Math.PI, glbHasDriver: true, // Tripo3D model, Mnki at the wheel
    driver: 'cast/mnki.glb', emblem: 'M',
  },
  swan: {
    name: 'Swan', color: '#f6f1ea', paint: 0xf7f3ee, accent: 0xf27aa6, rim: 0xf2c94c,
    glb: 'cars/swan-car.glb', glbLength: 4.0, glbRotationY: Math.PI, glbHasDriver: true, // Tripo3D model, Swan at the wheel
    driver: 'cast/swan.glb', emblem: 'S',
  },
};

const WHEEL_R = 0.42;

/** Builds a car: the GLB if the player provided one, otherwise the procedural kart. */
export async function createCar(id) {
  const cfg = CARS[id];
  const car = new THREE.Group();
  const body = new THREE.Group(); car.add(body); // leans on the "suspension"; wheels stay planted
  car.userData = { wheels: [], wheelRadius: WHEEL_R, body, pitch: 0, roll: 0, lights: null };

  const glb = await placeModel(cfg.glb, { size: cfg.glbLength });
  if (glb) {
    glb.rotation.y = cfg.glbRotationY; body.add(glb);
    car.userData.tall = true;
    car.userData.lights = glbExtras(body, cfg);
  } else buildKart(car, body, id, cfg);

  if (!glb || !cfg.glbHasDriver) {
    const driver = await placeModel(cfg.driver, { height: 1.5 });
    if (driver) { driver.position.set(0, glb ? 0.45 : 0.5, 0.2); driver.rotation.y = Math.PI; body.add(driver); }
  }
  car.add(contactShadow());
  return car;
}

/** Per-frame visuals: suspension lean, brake lights, exhaust flames. */
export function animateCar(car, { accel = 0, steer = 0, speed = 0, braking = false, boosting = false, drifting = false }, dt) {
  const u = car.userData, k = Math.min(1, dt * 7);
  const s = Math.min(Math.abs(speed) / 34, 1);
  u.pitch += ((-accel * 0.006) - u.pitch) * k;                       // nose lifts accelerating, dips braking
  u.roll += ((-steer * s * (drifting ? 0.09 : 0.05)) - u.roll) * k;  // lean out of corners
  u.body.rotation.set(u.pitch, 0, u.roll);
  const L = u.lights; if (!L) return;
  L.brake.emissiveIntensity = braking ? 6 : 1.2;
  for (const f of L.flames) { f.visible = boosting; if (boosting) f.scale.set(1, 0.7 + Math.random() * 0.8, 1); }
}

// ---------- procedural kart ----------
function buildKart(car, body, id, cfg) {
  const paint = new THREE.MeshPhysicalMaterial({ color: cfg.paint, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  const accent = new THREE.MeshPhysicalMaterial({ color: cfg.accent, roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const carbon = new THREE.MeshStandardMaterial({ color: 0x24252b, roughness: 0.55, metalness: 0.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe8e8ec, roughness: 0.12, metalness: 1 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2b2b33, roughness: 0.8 });
  const rb = (w, h, d, r, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; m.receiveShadow = true; body.add(m); return m;
  };

  rb(1.55, 0.16, 3.3, 0.07, carbon, 0, 0.34, 0.05);            // floor
  rb(1.3, 0.52, 2.1, 0.22, paint, 0, 0.64, 0.2);               // tub
  rb(1.05, 0.34, 1.2, 0.16, paint, 0, 0.56, -1.3, 0.1);        // nose
  rb(0.32, 0.04, 2.9, 0.02, accent, 0, 0.91, -0.25).position.y = 0.905; // stripe
  for (const x of [-0.86, 0.86]) rb(0.46, 0.42, 1.45, 0.17, paint, x, 0.56, 0.38); // side pods
  rb(1.15, 0.52, 0.85, 0.22, paint, 0, 0.78, 1.25);            // engine cover
  rb(2.05, 0.08, 0.45, 0.035, accent, 0, 0.33, -1.88);         // front wing
  for (const x of [-0.98, 0.98]) rb(0.06, 0.22, 0.5, 0.025, accent, x, 0.38, -1.88);
  for (const x of [-0.45, 0.45]) rb(0.08, 0.5, 0.1, 0.03, carbon, x, 1.15, 1.55); // wing pillars
  rb(2.1, 0.09, 0.52, 0.04, accent, 0, 1.42, 1.58);            // rear wing
  for (const x of [-1.04, 1.04]) rb(0.06, 0.34, 0.6, 0.025, paint, x, 1.38, 1.58);
  rb(0.74, 0.72, 0.24, 0.1, seatMat, 0, 1.0, 0.62, -0.25);     // seat back

  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 24, Math.PI), chrome);
  hoop.position.set(0, 1.08, 0.86); hoop.castShadow = true; body.add(hoop);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20), carbon);
  wheel.position.set(0, 1.05, -0.32); wheel.rotation.x = -0.9; body.add(wheel);
  const bumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 1.4, 4, 10), chrome);
  bumper.rotation.z = Math.PI / 2; bumper.position.set(0, 0.32, -2.12); body.add(bumper);

  // Exhausts + boost flames.
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  flameMat.color.multiplyScalar(4); // HDR bright → blooms
  const flames = [];
  for (const x of [-0.32, 0.32]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 14, 1, true), chrome);
    pipe.rotation.x = Math.PI / 2 - 0.25; pipe.position.set(x, 0.72, 1.72); body.add(pipe);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.7, 10, 1, true), flameMat);
    flame.geometry.translate(0, 0.35, 0); flame.rotation.x = Math.PI / 2 - 0.25; flame.position.set(x, 0.78, 1.95); flame.visible = false;
    body.add(flame); flames.push(flame);
  }

  // Lights (emissive, so they glow through the bloom pass).
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff0c0, emissiveIntensity: 4 });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1010, emissiveIntensity: 1.2 });
  for (const x of [-0.36, 0.36]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), headMat); h.scale.z = 0.5; h.position.set(x, 0.6, -1.9); body.add(h);
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.1, 0.05, 2, 0.02), brakeMat); b.position.set(x, 0.86, 1.68); body.add(b);
  }

  // Emblem on the nose.
  const em = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), new THREE.MeshStandardMaterial({ map: emblemTexture(cfg), roughness: 0.4, transparent: true }));
  em.rotation.x = -Math.PI / 2 + 0.1; em.position.set(0, 0.735, -1.35); body.add(em);

  // Character touches.
  if (id === 'mnki') {
    const fur = new THREE.MeshStandardMaterial({ color: 0x7a4421, roughness: 0.9 });
    const curve = new THREE.CatmullRomCurve3([[0, 1.0, 1.5], [0, 1.6, 1.9], [0, 2.05, 1.65], [0, 2.0, 1.3], [0, 1.78, 1.38]].map((p) => new THREE.Vector3(...p)));
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.07, 8), fur); tail.castShadow = true; body.add(tail);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), fur); tip.position.copy(curve.getPoint(1)); body.add(tip);
  } else {
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 1, roughness: 0.25 });
    const crown = new THREE.Group(); crown.position.set(0, 0.78, -0.95);
    crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 16, 1, true), gold));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, s = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), gold); s.position.set(Math.cos(a) * 0.2, 0.13, Math.sin(a) * 0.2); crown.add(s); }
    body.add(crown);
    const feather = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0xffd6e6) });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeometry(), feather); wing.scale.set(side, 1, 1);
      wing.position.set(side * 1.1, 0.72, 0.4); wing.castShadow = true; body.add(wing);
    }
  }

  // Wheels: chunky tyres, coloured rims with spokes. The spin group rotates, the steer group turns.
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: cfg.rim, metalness: 0.9, roughness: 0.25 });
  for (const [x, z, w, front] of [[-0.98, -1.2, 0.36, true], [0.98, -1.2, 0.36, true], [-1.0, 1.15, 0.5, false], [1.0, 1.15, 0.5, false]]) {
    const steerG = new THREE.Group(); steerG.position.set(x, WHEEL_R, z);
    const spin = new THREE.Group(); steerG.add(spin);
    const tyre = new THREE.Mesh(tyreGeometry(WHEEL_R, w), rubber); tyre.castShadow = true; spin.add(tyre);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R * 0.55, WHEEL_R * 0.55, w * 0.9, 20), rimMat); rim.rotation.z = Math.PI / 2; spin.add(rim);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.95, 0.05, WHEEL_R * 0.95), chrome); sp.rotation.x = (i / 5) * Math.PI; spin.add(sp);
    }
    car.add(steerG);
    car.userData.wheels.push({ wheel: steerG, spin, front });
  }
  car.userData.lights = { brake: brakeMat, flames };
}

/** Boost flames and brake lights for the Tripo models (which have neither). */
function glbExtras(body, cfg) {
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  flameMat.color.multiplyScalar(4);
  const flames = [];
  for (const x of [-0.3, 0.3]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.8, 10, 1, true), flameMat);
    flame.geometry.translate(0, 0.4, 0); flame.rotation.x = Math.PI / 2 - 0.2; flame.position.set(x, 0.55, cfg.glbLength / 2 - 0.1); flame.visible = false;
    body.add(flame); flames.push(flame);
  }
  const brake = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1010, emissiveIntensity: 0, transparent: true, opacity: 0 });
  return { brake, flames };
}

function tyreGeometry(r, w) {
  // Lathe a rounded tyre profile around the axle.
  const pts = [], hw = w / 2, rr = 0.1;
  pts.push(new THREE.Vector2(r * 0.55, -hw));
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, -hw + rr + Math.sin(a) * rr)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - rr + Math.cos(a) * rr, hw - rr + Math.sin(a) * rr)); }
  pts.push(new THREE.Vector2(r * 0.55, hw));
  const g = new THREE.LatheGeometry(pts, 28); g.rotateZ(Math.PI / 2); return g;
}

function wingGeometry() {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.35, 0.45, 0.2, 0.75); s.quadraticCurveTo(0.12, 0.4, -0.1, 0.55);
  s.quadraticCurveTo(-0.05, 0.25, -0.35, 0.35); s.quadraticCurveTo(-0.2, 0.08, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  g.rotateY(Math.PI / 2); g.rotateX(-0.3); g.scale(1, 0.9, 1.5); return g;
}

function emblemTexture(cfg) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  g.fillStyle = `#${cfg.accent.toString(16).padStart(6, '0')}`; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 78px Fredoka, Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cfg.emblem, 64, 70);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function contactShadow() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32); grad.addColorStop(0, 'rgba(0,0,0,0.55)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 4.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.renderOrder = 1; return m;
}
