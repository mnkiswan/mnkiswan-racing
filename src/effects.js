import * as THREE from 'three';

/** Pooled particles (dust, drift smoke, boost sparks) drawn as one Points object. */
export function createParticles(scene, max = 400) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), alpha = new Float32Array(max), size = new Float32Array(max);
  const vel = new Float32Array(max * 3), life = new Float32Array(max), maxLife = new Float32Array(max);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { scale: { value: innerHeight / 2 } },
    vertexShader: `attribute float alpha; attribute float size; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
      void main(){ vA=size<0.0?-alpha:alpha; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=abs(size)*scale/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; varying vec3 vC;
      void main(){ vec2 uv=gl_PointCoord-0.5;
        if(vA<0.0){
          vec2 p=vec2(uv.x,-uv.y)*2.5;
          float h=p.y-0.68*sqrt(abs(p.x))+0.28;
          float edge=p.x*p.x+h*h;
          if(edge>0.84)discard;
          gl_FragColor=vec4(vC,-vA*(1.0-smoothstep(0.72,0.84,edge)));
        }else{
          float d=length(uv);
          if(d>0.5)discard;
          gl_FragColor=vec4(vC,vA*(1.0-smoothstep(0.15,0.5,d)));
        } }`,
  });
  const points = new THREE.Points(g, mat); points.frustumCulled = false; scene.add(points);
  const owners=new Array(max)
  let next = 0;
  const c = new THREE.Color();

  return {
    /** Emit one particle at (x,y,z) with velocity, colour (hex), size (m) and lifetime (s). */
    emit(x, y, z, vx, vy, vz, color, s, t, heart=false) {
      const i = next; next = (next + 1) % max;
      pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3);
      c.set(color); col.set([c.r, c.g, c.b], i * 3);
      owners[i]=heart; size[i] = heart?-s:s; life[i] = maxLife[i] = t;
    },
    stopTrail(id){
      for(let i=0;i<max;i++)if(owners[i]===id){
        life[i]=alpha[i]=0
        owners[i]=null
      }
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) { alpha[i] = 0; continue; }
        life[i] -= dt;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        vel[i * 3 + 1] -= 0.5 * dt;
        const k = Math.max(0, life[i] / maxLife[i]);
        alpha[i] = k * 0.75; size[i] *= 1 + dt * 0.9;
      }
      for (const n of ['position', 'alpha', 'size', 'color']) g.attributes[n].needsUpdate = true;
    },
    resize() { mat.uniforms.scale.value = innerHeight / 2; },
    clear() { life.fill(0); alpha.fill(0); },
  };
}

/** Emits the right particles for a car this frame, from the driving state. */
export function carParticles(p, car, state, speed, dt) {
  const s = Math.abs(speed);
  const sin = Math.sin(car.rotation.y), cos = Math.cos(car.rotation.y);
  for (const side of [-1, 1]) {
    // Rear wheels in world space (car forward is -Z, rear is +Z).
    const lx = side * 1.0, lz = 1.3;
    const x = car.position.x + lx * cos + lz * sin, z = car.position.z - lx * sin + lz * cos;
    if (state.drifting && Math.random() < dt * 40) p.emit(x, car.position.y + 0.3, z, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), state.driftCharge > 1.8 ? 0xff8a3d : state.driftCharge > 0.8 ? 0x7fd3ff : 0xdddddd, 0.9, 0.7);
    else if (!state.onRoad && s > 4 && Math.random() < dt * s * 1.2) p.emit(x, car.position.y + 0.25, z, (Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2, 0xb59a6a, 0.8, 0.8);
    if (state.boosting && Math.random() < dt * 50) p.emit(x * 0.5 + car.position.x * 0.5, car.position.y + 0.75, z, sin * s * 0.2, 0.3, cos * s * 0.2, Math.random() < 0.5 ? 0xffd04a : 0xff7a2a, 0.5, 0.35);
  }
}

/**
 * Tyre marks laid while drifting or braking hard: a ring buffer of dark quads on the road.
 * Call mark(car, key) each frame the car should leave marks; keys keep each car's trail separate.
 */
export function createSkids(scene, max = 900) {
  const geo = new THREE.PlaneGeometry(0.32, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0x15151a, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const inst = new THREE.InstancedMesh(geo, mat, max); inst.frustumCulled = false; inst.renderOrder = 1;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < max; i++) inst.setMatrixAt(i, zero);
  scene.add(inst);
  let next = 0; const last = new Map();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  return {
    mark(car, key, on) {
      const sin = Math.sin(car.rotation.y), cos = Math.cos(car.rotation.y);
      for (const side of [-1, 1]) {
        const lx = side * 1.0, lz = 1.15, k = `${key}${side}`;
        const x = car.position.x + lx * cos + lz * sin, z = car.position.z - lx * sin + lz * cos;
        const prev = last.get(k);
        if (on && prev) {
          const dx = x - prev[0], dz = z - prev[1], len = Math.hypot(dx, dz);
          if (len > 0.25 && len < 4) {
            inst.setMatrixAt(next, m.compose(v.set((x + prev[0]) / 2, car.position.y + 0.045, (z + prev[1]) / 2), q.setFromAxisAngle(up, Math.atan2(dx, dz)), sc.set(1, 1, len)));
            next = (next + 1) % max; inst.instanceMatrix.needsUpdate = true;
          } else if (len <= 0.25) continue;
        }
        last.set(k, on ? [x, z] : null);
      }
    },
    clear() { for (let i = 0; i < max; i++) inst.setMatrixAt(i, zero); inst.instanceMatrix.needsUpdate = true; last.clear(); },
  };
}
