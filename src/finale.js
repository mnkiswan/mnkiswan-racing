import * as THREE from 'three';
import { placeModel } from './assets.js';
import { CARS } from './car.js';
import { accessories } from './trim.js'
import { heartShape } from './romance.js';

/**
 * The end-of-race moment: both characters together beside their karts, a big glowing heart,
 * floating hearts and fireworks, with the camera slowly circling. Returns { update, dispose, focus }.
 */
export async function createFinale(scene, world, cars, ambience, dance, trim, active=()=>true) {
  const track = world.track, group = new THREE.Group();
  // On the road just past the start line (flat, no tall grass in front of the camera).
  const i = Math.floor(track.N * 0.03), p = track.pts[i], n = track.normals[i], t = track.tangents[i];
  const spot = new THREE.Vector3(p.x + n.x * 2.5, p.y + 0.03, p.z + n.z * 2.5);
  const face = Math.atan2(-n.x, -n.z); // facing across the road, the camera on the far side

  const bench = await placeModel('models/decor/sunset_bench-3.glb', { size: 4.2 });
  if (bench) { bench.position.copy(spot).addScaledVector(new THREE.Vector3(Math.sin(face), 0, Math.cos(face)), -1.6); bench.rotation.y = face; group.add(bench); }
  const arch = await placeModel('models/decor/heart_arbor.glb', { size: 6 });
  if (arch) { arch.position.copy(spot).addScaledVector(new THREE.Vector3(Math.sin(face), 0, Math.cos(face)), -2.6); arch.rotation.y = face; group.add(arch); }

  // The couple, side by side and turned a little toward each other.
  const side = new THREE.Vector3(Math.cos(face), 0, -Math.sin(face));
  const people = [];
  for (const [id, off, turn] of [['mnki', -0.75, 0.35], ['swan', 0.75, -0.35]]) {
    const m = await placeModel(CARS[id].driver, { height: 2.3 });
    if (!m) continue;
    m.position.copy(spot).addScaledVector(side, off); m.rotation.y = face + turn; group.add(m); people.push(m); accessories(m,trim,id);
  }
  // The rigs load in a T-pose: lower the arms, and let the inner hands reach for each other.
  if (people.length === 2) { poseArms(people[0], people[1].position); poseArms(people[1], people[0].position); }
  // The karts (which have their drivers modelled in) step aside for this moment.
  if(!active())return null
  scene.add(group)
  const parked = [];
  for (const id of ['mnki', 'swan']) { const c = cars[id]; parked.push({ c, pos: c.position.clone(), rot: c.rotation.clone(), vis: c.visible }); c.visible = false; }

  // Big glowing heart above them.
  const hg = new THREE.ExtrudeGeometry(heartShape(0.8), { depth: 0.25, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }); hg.center();
  const hm = new THREE.MeshBasicMaterial({ color: 0xff4f8b }); hm.color.multiplyScalar(2.2);
  const big = new THREE.Mesh(hg, hm); big.scale.setScalar(0.7); big.position.copy(spot).setY(spot.y + 3.9); big.rotation.y = face; group.add(big);

  // Small hearts drifting up.
  const small = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(heartShape(0.18), { depth: 0.06, bevelEnabled: false }).center(), new THREE.MeshBasicMaterial({ color: 0xff8fb3 }), 40);
  small.frustumCulled = false; group.add(small);
  const floaters = Array.from({ length: 40 }, () => ({ x: (Math.random() - 0.5) * 6, y: Math.random() * 6, z: (Math.random() - 0.5) * 3, v: 0.6 + Math.random() * 0.8, p: Math.random() * 6 }));
  const dummy = new THREE.Object3D();

  const prevFw = ambience.fireworks; ambience.fireworks = true;
  let time = 0, move=-1, beatTime=0;
  const focus = spot.clone().setY(spot.y + 1.15); // aim low so the couple sits in the upper half, above the results card

  return {
    focus,
    perform(index){move=index;beatTime=2.4},
    update(dt, camera) {
      time += dt;
      big.position.y = spot.y + 3.9 + Math.sin(time * 2) * 0.15; big.scale.setScalar(0.7 + Math.sin(time * 6) * 0.04);
      floaters.forEach((f, k) => {
        f.y += f.v * dt; if (f.y > 7) f.y = 0;
        dummy.position.set(spot.x + f.x + Math.sin(time + f.p) * 0.4, spot.y + f.y, spot.z + f.z); dummy.rotation.set(0, face + Math.sin(time + f.p), 0);
        dummy.scale.setScalar(Math.min(1, f.y) * (1 - f.y / 8)); dummy.updateMatrix(); small.setMatrixAt(k, dummy.matrix);
      });
      small.instanceMatrix.needsUpdate = true;
      for (const [k, m] of people.entries()) m.position.y = spot.y + Math.abs(Math.sin(time * 3 + k)) * 0.12; // happy little bounce
      beatTime=Math.max(0,beatTime-dt)
      const special=beatTime>0?move:-1
      const pulse=Math.sin(Math.PI*beatTime/2.4)**2
      {
        people.forEach((person,i)=>{
          const beat=time*(dance?5.4:3.8)+i*Math.PI
          person.rotation.z=(dance?.16:.09)*Math.sin(beat)+(i?-1:1)*pulse*(special===0?.29:0)
          person.rotation.y=face+(i?-1:1)*(.35+((special===0||special===4)?.72*pulse:0))+.23*Math.sin(beat)
          if(special===3)person.rotation.y+=(i?-1:1)*Math.PI*2*(1-beatTime/2.4)
          if(special===1)person.rotation.x=.28*pulse
          else person.rotation.x=0
          person.position.y=spot.y+(dance?.32:.16)*Math.max(0,Math.sin(beat))+(special===2?.55*pulse:0)
        })
        big.rotation.y=face+time*1.6
      }
      // Slow orbit in front of the couple.
      const a = face + Math.sin(time * 0.25) * 0.55;
      const radius=Math.max(4.4,2.25/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))
      camera.position.set(spot.x + Math.sin(a) * radius, spot.y + 1.45 + Math.sin(time * 0.3) * 0.2, spot.z + Math.cos(a) * radius);
      camera.lookAt(focus);
    },
    dispose() {
      scene.remove(group); ambience.fireworks = prevFw;
      for (const pk of parked) { pk.c.position.copy(pk.pos); pk.c.rotation.copy(pk.rot); pk.c.visible = pk.vis; }
    },
  };
}

/**
 * Saves the current view as a polaroid-style "memory" PNG with a caption.
 * renderNow() must render the frame; the canvas is read straight after, in the same task.
 */
export function saveMemory(canvas, renderNow, caption, subcaption) {
  renderNow();
  const shot = canvas.toDataURL('image/png');
  const img = new Image();
  img.onload = () => {
    const W = 1400, photoW = W - 120, photoH = Math.round(photoW * img.height / img.width), H = photoH + 300;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#fffaf4'; g.fillRect(0, 0, W, H);
    g.drawImage(img, 60, 60, photoW, photoH);
    g.fillStyle = '#c2185b'; g.textAlign = 'center';
    g.font = '700 64px Fredoka, sans-serif'; g.fillText(caption, W / 2, photoH + 160);
    g.fillStyle = '#7a5a66'; g.font = '500 36px Fredoka, sans-serif'; g.fillText(subcaption, W / 2, photoH + 225);
    g.fillStyle = '#ff5c8a'; g.font = '48px sans-serif'; g.fillText('♥', 110, photoH + 160); g.fillText('♥', W - 110, photoH + 160);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png');
    a.download = `mnkiswan-memory-${new Date().toISOString().slice(0, 10)}.png`; a.click();
  };
  img.src = shot;
}

/** Rotates each upper arm from the T-pose toward a relaxed pose; the arm nearest `partner` reaches for their hand. */
function poseArms(model, partner) {
  model.updateMatrixWorld(true);
  const bones = {}; model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  for (const s of ['l', 'r']) {
    const up = bones[`upperarm_${s}`], lo = bones[`lowerarm_${s}`];
    if (!up || !lo) continue;
    const a = up.getWorldPosition(V()), b = lo.getWorldPosition(V());
    const cur = b.clone().sub(a).normalize();
    const out = cur.clone().setY(0).normalize();
    const toPartner = partner.clone().sub(a).setY(0).normalize();
    const holding = out.dot(toPartner) > 0.3;
    const target = holding ? out.clone().multiplyScalar(0.85).add(V().set(0, -0.75, 0)).normalize() // reach down toward them
      : out.clone().multiplyScalar(0.3).add(V().set(0, -1, 0)).normalize();                          // relaxed at the side
    const turn = Q().setFromUnitVectors(cur, target);
    const parentWorld = up.parent.getWorldQuaternion(Q());
    const newWorld = turn.multiply(up.getWorldQuaternion(Q()));
    up.quaternion.copy(parentWorld.invert().multiply(newWorld));
    model.updateMatrixWorld(true);
  }
}
