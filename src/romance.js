import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ROAD_WIDTH } from './track.js';

// ---------- shared shapes ----------
export function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.6 * s, 0.1 * s, -0.7 * s, 1.3 * s, 0, 0.45 * s);
  h.bezierCurveTo(0.7 * s, 1.3 * s, 1.6 * s, 0.1 * s, 0, -0.9 * s);
  return h;
}
function heartGeometry(s) {
  const g = new THREE.ExtrudeGeometry(heartShape(s), { depth: 0.22 * s, bevelEnabled: true, bevelSize: 0.12 * s, bevelThickness: 0.12 * s, bevelSegments: 1, curveSegments: 8 });
  g.center(); return g;
}
// Always bright pink, whatever the lighting (no black silhouettes against the sun).
const heartMat = () => { const m = new THREE.MeshBasicMaterial({ color: 0xff4f8b }); m.color.multiplyScalar(1.6); return m; };

function rose(){
  const flower=new THREE.Shape()
  for(let i=0;i<=80;i++){
    const a=i*Math.PI/40,r=.46+.12*Math.cos(a*6)
    flower.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  return new THREE.ExtrudeGeometry(flower,{depth:.1,bevelSegments:1,bevelThickness:.05,bevelSize:.05})
}
export const ITEMS = {
  broken:{icon:'💔',name:'Reverse steering · 1s'},
  smooch:{icon:'💋',name:'Kiss boost for your partner'},
  wings:{icon:'🦋',name:'Butterfly flight'},
  roses:{icon:'🌹',name:'Rose trail · collect the hearts'},
  magnet:{icon:'🧲',name:'Love magnet'},
  shield:{icon:'🫧',name:'Heart shield · 7s'},
  kiss: { icon: '💋', name: 'Blow a kiss', hint: 'A homing heart that makes your sweetheart spin' },
  petals: { icon: '🌹', name: 'Rose petals', hint: 'Drop a slippery petal patch behind you' },
  cupid: { icon: '💘', name: "Cupid's arrow", hint: 'A big burst of speed' },
  hug: { icon: '🤗', name: 'Hug magnet', hint: 'Pulls you towards your sweetheart' },
};

/** Hearts to collect and love boxes (power-ups) along the track. */
export function createCollectibles(scene) {
  const group = new THREE.Group(); scene.add(group);
  let hearts = [], heartMesh = null, boxes = [];
  const dummy = new THREE.Object3D();

  function build(track, mode) {
    clear();
    // Rows of hearts on the racing line every ~8% of the lap (skipping the start).
    const rowStep = Math.min(0.08, 75 / track.length); // a row of hearts every ~75 m at most
    for (let f = 0.06; f < 0.98; f += rowStep) {
      const lane = [-3.2, 0, 3.2][Math.floor(f * 37) % 3];
      for (let k = 0; k < 4; k++) {
        const i = (Math.floor(f * track.N) + k * 4) % track.N, p = track.pts[i], n = track.normals[i];
        hearts.push({ x: p.x + n.x * lane, z: p.z + n.z * lane, y: p.y + 1.2, taken: 0, phase: Math.random() * 6 });
      }
    }
    heartMesh = new THREE.InstancedMesh(track.id==='paris'?rose():heartGeometry(0.42), heartMat(), hearts.length);
    heartMesh.castShadow = true; heartMesh.frustumCulled = false; group.add(heartMesh);

    // Love boxes: rows of three across the road in all modes.
    if (['race','ribbon','together'].includes(mode)) {
      const body = new RoundedBoxGeometry(1.3, 1.3, 1.3, 1, 0.2);
      const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xffd1e3, roughness: 0.2, transmission: 0.0, clearcoat: 1, emissive: 0xff7fae, emissiveIntensity: 0.35 });
      const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xffd34d, metalness: 0.6, roughness: 0.3, emissive: 0xffb300, emissiveIntensity: 0.3 });
      const rib1 = new THREE.BoxGeometry(1.36, 1.36, 0.22), rib2 = new THREE.BoxGeometry(0.22, 1.36, 1.36);
      const hg = heartGeometry(0.28), hm = heartMat();
      const boxRows = track.length > 1800 ? [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92] : [0.24, 0.56, 0.82];
      for (const f of boxRows) {
        const i = Math.floor(f * track.N) % track.N, p = track.pts[i], n = track.normals[i];
        for (const lane of [-3.8, 0, 3.8]) {
          const g = new THREE.Group(); g.position.set(p.x + n.x * lane, p.y + 1.3, p.z + n.z * lane); g.userData.baseY = p.y + 1.3;
          const b = new THREE.Mesh(body, bodyMat); b.castShadow = true; g.add(b);
          g.add(new THREE.Mesh(rib1, ribbonMat), new THREE.Mesh(rib2, ribbonMat));
          const top = new THREE.Mesh(hg, hm); top.position.y = 1.0; g.add(top);
          group.add(g); boxes.push({ g, taken: 0 });
        }
      }
    }
  }
  function clear() {
    for (const c of [...group.children]) { group.remove(c); if (c.isInstancedMesh) c.dispose(); }
    hearts = []; boxes = []; heartMesh = null;
  }
  function update(dt, t) {
    if (heartMesh) {
      hearts.forEach((h, i) => {
        if (h.taken > 0) h.taken -= dt;
        const s = h.taken > 0 ? 0 : 1;
        dummy.position.set(h.x, h.y + Math.sin(t * 2.4 + h.phase) * 0.25, h.z);
        dummy.rotation.set(0, t * 2 + h.phase, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
        heartMesh.setMatrixAt(i, dummy.matrix);
      });
      heartMesh.instanceMatrix.needsUpdate = true;
    }
    for (const b of boxes) {
      if (b.taken > 0) { b.taken -= dt; b.g.visible = b.taken <= 0; }
      b.g.rotation.y = t * 1.3; b.g.position.y = b.g.userData.baseY + Math.sin(t * 2 + b.g.position.x) * 0.15;
    }
  }
  /** Returns { hearts: [indices], box: index|-1 } collected by a car at `pos` this frame. */
  function check(pos) {
    const res = { hearts: [], box: -1 };
    hearts.forEach((h, i) => { if (h.taken <= 0 && (h.x - pos.x) ** 2 + (h.z - pos.z) ** 2 < 6) res.hearts.push(i); });
    boxes.forEach((b, i) => { if (b.taken <= 0 && (b.g.position.x - pos.x) ** 2 + (b.g.position.z - pos.z) ** 2 < 6.5) res.box = i; });
    return res;
  }
  const takeHeart = (i) => { if (hearts[i]) hearts[i].taken = 9; };
  const takeBox = (i) => { if (boxes[i]) { boxes[i].taken = 4; boxes[i].g.visible = false; } };
  return { build, clear, update, check, takeHeart, takeBox, get heartCount() { return hearts.length; } };
}

/** Power-up effects in the world: homing kisses and rose-petal patches. */
export function createItemFx(scene, particles) {
  const kisses = [], patches = [];
  const kissGeo = heartGeometry(0.55);
  const kissMat = new THREE.MeshBasicMaterial({ color: 0xff3d7f }); kissMat.color.multiplyScalar(3); // HDR → bloom
  const petalTex = petalPatchTexture();
  const patchGeo = new THREE.CircleGeometry(3.2, 28); patchGeo.rotateX(-Math.PI / 2);

  /** A kiss flies from `from` (Object3D) toward target() (returns a Vector3-ish or null). */
  function kiss(from, target, onHit) {
    const m = new THREE.Mesh(kissGeo, kissMat);
    const dir = new THREE.Vector3(-Math.sin(from.rotation.y), 0, -Math.cos(from.rotation.y));
    m.position.copy(from.position).addScaledVector(dir, 3).setY(from.position.y + 1.2);
    scene.add(m); kisses.push({ m, vel: dir.multiplyScalar(50), life: 5, target, onHit });
  }
  function petals(x, y, z) {
    const m = new THREE.Mesh(patchGeo, new THREE.MeshStandardMaterial({ map: petalTex, transparent: true, depthWrite: false, roughness: 0.8 }));
    m.position.set(x, y + 0.06, z); m.renderOrder = 2; scene.add(m);
    patches.push({ m, life: 16, x, z });
  }
  function update(dt) {
    for (let i = kisses.length - 1; i >= 0; i--) {
      const k = kisses[i]; k.life -= dt;
      const tp = k.target?.();
      if (tp) {
        const want = new THREE.Vector3(tp.x - k.m.position.x, tp.y + 1 - k.m.position.y, tp.z - k.m.position.z);
        const d = want.length();
        if (d < 2.2) { k.onHit?.(); burst(k.m.position, 0xff4f8b); remove(kisses, i, k.m); continue; }
        k.vel.lerp(want.normalize().multiplyScalar(55), Math.min(1, dt * 3.5));
      }
      k.m.position.addScaledVector(k.vel, dt);
      k.m.rotation.y += dt * 8; k.m.lookAt(k.m.position.clone().add(k.vel));
      if (Math.random() < dt * 40) particles.emit(k.m.position.x, k.m.position.y, k.m.position.z, 0, 0.3, 0, 0xff8fb3, 0.5, 0.5);
      if (k.life <= 0) remove(kisses, i, k.m);
    }
    for (let i = patches.length - 1; i >= 0; i--) {
      const p = patches[i]; p.life -= dt; p.m.material.opacity = Math.min(1, p.life);
      if (p.life <= 0) { remove(patches, i, p.m); p.m.material.dispose(); }
    }
  }
  function burst(pos, color) {
    for (let i = 0; i < 24; i++) particles.emit(pos.x, pos.y, pos.z, (Math.random() - 0.5) * 8, Math.random() * 5, (Math.random() - 0.5) * 8, color, 0.6, 0.8);
  }
  function remove(list, i, m) { scene.remove(m); list.splice(i, 1); }
  /** Is a car at `pos` on a petal patch? */
  const onPetals = (pos) => patches.some((p) => (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2 < 10);
  function clear() { for (const k of kisses) scene.remove(k.m); for (const p of patches) scene.remove(p.m); kisses.length = 0; patches.length = 0; }
  return { kiss, petals, update, onPetals, burst, clear };
}

function petalPatchTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  for (let i = 0; i < 140; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 118;
    g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(Math.random() * 6);
    g.fillStyle = ['#ff3d6e', '#ff6b8e', '#e0204f', '#ff9ab3'][i % 4];
    g.beginPath(); g.ellipse(0, 0, 9, 5, 0, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- emotes ----------
export const EMOTES = ['❤️', '😘', '😉', '🌹'];
export const PHRASES = ['Winner picks our next date 🌙','I brake for your smile 💋','You look cute in my mirror 😉','One more lap, one more kiss?','Meet me under the heart 💞','Catch me if you can 😜', 'Love you 💕', 'Too slow, darling! 😏', 'Wait for me 🥺', 'Nice drift! 😍', "You're cute when you lose 😘", 'Race you to the arch! 🏁', 'Eyes on the road… not me 😉'];
export const REPLIES = ['Deal! You bring the stars ✨','Then smile back 😘','Watch the road, cutie 😂','Make it two 💕','Race you there! 🌹','Oh you wish 😏', 'Love you more 💗', 'Coming for you! 😤', 'Aww 🥰', 'Hehe 😘', 'Not fair! 🙈'];
export const OVERTAKE = ['Bye bye! 😜', 'See you at the finish 💋', 'Keep up, cutie 😏', 'Missed me? 😘'];
export const PASSED = ['Hey! Wait for me 🥺', 'Not fair! 😤', "I'm coming back! 💪"];
export const STATIONS = [
  { name: 'Love FM', file: 'love-race-1' }, { name: 'Sunset Radio', file: 'love-race-2' },
  { name: 'Lantern Lounge', file: 'love-race-3' }, { name: 'Heartbeat 99', file: 'love-race-4' },
  { name: 'Ice Cream Date', file: 'ice-cream-date', intro: 'ice-cream-date-intro' }, { name: 'Slow Dance', file: 'next-to-you' },
  { name: 'Radio off', file: null },
];
export function createEmotes(scene) {
  const live = [];
  const textures = new Map();
  const tex = (e) => {
    if (!textures.has(e)) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
      g.font = '96px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(e, 64, 72);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; textures.set(e, t);
    }
    return textures.get(e);
  };
  return {
    show(car, e) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(e), transparent: true, depthWrite: false }));
      s.scale.setScalar(2.2); s.renderOrder = 5; scene.add(s); live.push({ s, car, t: 0 });
    },
    /** A speech bubble with a line of text above a kart. */
    say(car, text) {
      const cv = document.createElement('canvas'); cv.width = 768; cv.height = 160; const g = cv.getContext('2d');
      g.font = '600 52px Fredoka, sans-serif';
      const w = Math.min(740, g.measureText(text).width + 70);
      g.fillStyle = '#fffaf4'; g.strokeStyle = '#ff5c8a'; g.lineWidth = 8;
      const x = (768 - w) / 2; g.beginPath(); g.roundRect(x, 8, w, 112, 40); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(384 - 18, 118); g.lineTo(384, 150); g.lineTo(384 + 18, 118); g.fill();
      g.fillStyle = '#c2185b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 384, 66);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
      s.scale.set(7.2, 1.5, 1); s.renderOrder = 6; scene.add(s);
      live.push({ s, car, t: -0.9, bubble: true }); // lives a little longer than emojis
    },
    clear() { for (const l of live) { scene.remove(l.s); l.s.material.map?.dispose?.(); l.s.material.dispose(); } live.length = 0; },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const l = live[i]; l.t += dt;
        if (l.bubble) {
          l.s.position.set(l.car.position.x, l.car.position.y + 4.6 + Math.max(0, l.t) * 0.3, l.car.position.z);
          l.s.material.opacity = Math.min(1, 2.2 - l.t * 1.2);
        } else {
          l.s.position.set(l.car.position.x, l.car.position.y + 3.2 + l.t * 1.2, l.car.position.z);
          l.s.material.opacity = Math.min(1, 2.2 - l.t * 1.2);
          l.s.scale.setScalar(2.2 + Math.sin(Math.min(l.t * 8, Math.PI)) * 0.6);
        }
        if (l.t > 1.8) { scene.remove(l.s); l.s.material.map?.dispose?.(); l.s.material.dispose(); live.splice(i, 1); }
      }
    },
  };
}

// ---------- ambience: falling petals, sky lanterns, fireworks ----------
export function createAmbience(scene) {
  const group = new THREE.Group(); scene.add(group);
  let petals = null, lanterns = null, fireworksOn = false, fwTimer = 1;
  const bursts = [];

  function setup(env) {
    for (const c of [...group.children]) { group.remove(c); c.geometry?.dispose(); }
    petals = null; lanterns = null; fireworksOn = !!env.fireworks;
    if (env.petals) {
      const N = 700, pos = new Float32Array(N * 3), seed = new Float32Array(N);
      for (let i = 0; i < N; i++) { pos.set([(Math.random() - 0.5) * 90, Math.random() * 30, (Math.random() - 0.5) * 90], i * 3); seed[i] = Math.random() * 100; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c2 = cv.getContext('2d');
      c2.fillStyle = '#fff'; c2.beginPath(); c2.ellipse(16, 16, 13, 7, 0.6, 0, 7); c2.fill();
      const m = new THREE.PointsMaterial({ color: env.petals, size: 0.45, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, alphaTest: 0.2 });
      petals = new THREE.Points(g, m); petals.userData.seed = seed; petals.frustumCulled = false; group.add(petals);
    }
    if (env.skyLanterns) {
      const N = env.skyLanterns;
      const geo = new THREE.CylinderGeometry(0.55, 0.42, 1.1, 8, 1);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffa64d }); mat.color.multiplyScalar(2.6);
      lanterns = new THREE.InstancedMesh(geo, mat, N); lanterns.frustumCulled = false;
      lanterns.userData.list = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 360, y: Math.random() * 120, z: (Math.random() - 0.5) * 360, s: 0.6 + Math.random() * 0.8, v: 1.2 + Math.random() * 1.5, p: Math.random() * 6 }));
      group.add(lanterns);
    }
  }
  const dummy = new THREE.Object3D();
  function update(dt, t, focus) {
    if (petals) {
      const pos = petals.geometry.attributes.position, seed = petals.userData.seed;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        y -= dt * (1.2 + (seed[i] % 1)); x += Math.sin(t * 1.3 + seed[i]) * dt * 1.5; z += Math.cos(t + seed[i]) * dt * 0.8;
        if (y < 0) { y = 25 + Math.random() * 6; x = (Math.random() - 0.5) * 90; z = (Math.random() - 0.5) * 90; }
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true; petals.position.set(focus.x, focus.y, focus.z);
    }
    if (lanterns) {
      lanterns.userData.list.forEach((l, i) => {
        l.y += l.v * dt; if (l.y > 130) { l.y = 0; l.x = (Math.random() - 0.5) * 360; l.z = (Math.random() - 0.5) * 360; }
        dummy.position.set(l.x + Math.sin(t * 0.5 + l.p) * 2, l.y, l.z); dummy.rotation.set(0, 0, Math.sin(t + l.p) * 0.1);
        dummy.scale.setScalar(l.s); dummy.updateMatrix(); lanterns.setMatrixAt(i, dummy.matrix);
      });
      lanterns.instanceMatrix.needsUpdate = true;
    }
    if (fireworksOn) { fwTimer -= dt; if (fwTimer < 0) { firework(focus.x + (Math.random() - 0.5) * 160, 55 + Math.random() * 35, focus.z + (Math.random() - 0.5) * 160); fwTimer = 1.5 + Math.random() * 2.5; } }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.t += dt;
      const pos = b.pts.geometry.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const v = b.vel[k]; v.y -= 6 * dt; v.multiplyScalar(1 - dt * 0.8);
        pos.setXYZ(k, pos.getX(k) + v.x * dt, pos.getY(k) + v.y * dt, pos.getZ(k) + v.z * dt);
      }
      pos.needsUpdate = true; b.pts.material.opacity = Math.max(0, 1 - b.t / 2.2);
      if (b.t > 2.2) { group.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); }
    }
  }
  /** One firework burst (also used by the finale). */
  function firework(x, y, z, color) {
    const N = 140, pos = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) {
      pos.set([x, y, z], i * 3);
      const v = new THREE.Vector3().randomDirection().multiplyScalar(14 + Math.random() * 6); vel.push(v);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = new THREE.Color(color ?? [0xff4f8b, 0xffd34d, 0x7fd3ff, 0xc38bff, 0xff8a3d][Math.floor(Math.random() * 5)]).multiplyScalar(3);
    const m = new THREE.PointsMaterial({ color: c, size: 1.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; group.add(pts); bursts.push({ pts, vel, t: 0 });
    onFirework?.();
  }
  let onFirework = null;
  return { setup, update, firework, set fireworks(v) { fireworksOn = v; }, get fireworks() { return fireworksOn; }, set onFirework(f) { onFirework = f; } };
}

/** Pick a power-up; whoever is behind gets the helpful ones more often. */
export function rollItem(ahead,mode='race') {
  if(mode==='together')return Math.random()<.5?'smooch':'roses'
  if(mode==='ribbon')return ['smooch','wings','roses','magnet','shield'][Math.floor(Math.random()*5)]
  if(mode==='race'&&Math.random()<.08)return 'broken'
  const table = ahead ? [['petals', 40], ['kiss', 35], ['cupid', 15], ['hug', 10]] : [['cupid', 30], ['hug', 30], ['kiss', 30], ['petals', 10]];
  let r = Math.random() * 100;
  for (const [k, w] of table) { if ((r -= w) < 0) return k; }
  return 'cupid';
}

export { ROAD_WIDTH };
