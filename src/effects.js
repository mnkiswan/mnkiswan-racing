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
      void main(){ vA=alpha; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; varying vec3 vC;
      void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor=vec4(vC, vA*smoothstep(0.5,0.15,d)); }`,
  });
  const points = new THREE.Points(g, mat); points.frustumCulled = false; scene.add(points);
  let next = 0;
  const c = new THREE.Color();

  return {
    /** Emit one particle at (x,y,z) with velocity, colour (hex), size (m) and lifetime (s). */
    emit(x, y, z, vx, vy, vz, color, s, t) {
      const i = next; next = (next + 1) % max;
      pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3);
      c.set(color); col.set([c.r, c.g, c.b], i * 3);
      size[i] = s; life[i] = maxLife[i] = t;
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
    if (state.drifting && Math.random() < dt * 40) p.emit(x, 0.3, z, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), state.driftCharge > 1.8 ? 0xff8a3d : state.driftCharge > 0.8 ? 0x7fd3ff : 0xdddddd, 0.9, 0.7);
    else if (!state.onRoad && s > 4 && Math.random() < dt * s * 1.2) p.emit(x, 0.25, z, (Math.random() - 0.5) * 2, 0.8, (Math.random() - 0.5) * 2, 0xb59a6a, 0.8, 0.8);
    if (state.boosting && Math.random() < dt * 50) p.emit(x * 0.5 + car.position.x * 0.5, 0.6, z, sin * s * 0.2, 0.3, cos * s * 0.2, Math.random() < 0.5 ? 0xffd04a : 0xff7a2a, 0.5, 0.35);
  }
}
