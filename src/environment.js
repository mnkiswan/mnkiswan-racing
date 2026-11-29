import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

/**
 * Sky dome, sun/moon light, image-based lighting (the sky is baked into an environment map so
 * paint, chrome and water reflect it), fog and stars. apply(env) switches per track.
 */
export function createEnvironment(scene, renderer) {
  // Drawn first with no depth, so it's always behind the hills and mountains whatever their distance.
  const sky = new Sky(); sky.scale.setScalar(900); sky.material.fog = false;
  sky.material.depthTest = false; sky.material.depthWrite = false; sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 300 });
  scene.add(sun, sun.target);

  // Stars for dusk/night.
  const starGeo = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 1500; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.random() * 0.45 + 0.05;
    sp.push(Math.cos(u) * Math.cos(v) * 420, Math.sin(v) * 420, Math.sin(u) * Math.cos(v) * 420);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false }));
  stars.visible = false; stars.renderOrder = -1; stars.frustumCulled = false; scene.add(stars);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;
  const sunDir = new THREE.Vector3();

  function apply(env) {
    const s = env.skyParams;
    const u = sky.material.uniforms;
    u.turbidity.value = s.turbidity; u.rayleigh.value = s.rayleigh;
    u.mieCoefficient.value = s.mie; u.mieDirectionalG.value = 0.8;
    const phi = THREE.MathUtils.degToRad(90 - s.elevation), theta = THREE.MathUtils.degToRad(s.azimuth);
    sunDir.setFromSphericalCoords(1, phi, theta);
    u.sunPosition.value.copy(sunDir);

    // Bake the sky into an environment map (reflections + soft ambient light).
    const envScene = new THREE.Scene(); const skyCopy = new Sky(); skyCopy.scale.setScalar(4500);
    Object.assign(skyCopy.material.uniforms.sunPosition.value, sunDir);
    for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) skyCopy.material.uniforms[k].value = u[k].value;
    envScene.add(skyCopy);
    envRT?.dispose(); envRT = pmrem.fromScene(envScene, 0, 1, 5000);
    scene.environment = envRT.texture;
    scene.environmentIntensity = env.envIntensity ?? 0.7;
    skyCopy.material.dispose(); skyCopy.geometry.dispose();

    scene.fog = new THREE.Fog(env.fog, env.fogNear, env.fogFar);
    scene.background = null;
    hemi.color.set(env.hemi[0]); hemi.groundColor.set(env.hemi[1]); hemi.intensity = env.hemi[2];
    sun.color.set(env.sun[0]); sun.intensity = env.sun[1];
    // The light comes from the sky's sun, except at dusk where a moon-ish light from above keeps shapes readable.
    sun.userData.dir = env.lightDir ? new THREE.Vector3(...env.lightDir).normalize() : sunDir.clone();
    renderer.toneMappingExposure = env.exposure;
    stars.visible = !!env.night;
  }

  /** Keeps the shadow box centred on the player's car. */
  const snapped = new THREE.Vector3();
  function follow(target) {
    const d = sun.userData.dir || sunDir;
    // Snap the shadow area to whole shadow-map texels, so shadows don't shimmer as the kart moves.
    const step = 140 / (sun.shadow.mapSize.x || 1024);
    snapped.set(Math.round(target.x / step) * step, target.y, Math.round(target.z / step) * step);
    sun.position.copy(snapped).addScaledVector(d, 120);
    sun.target.position.copy(snapped);
    stars.position.copy(target);
    sky.position.copy(target);
  }

  return { apply, follow, sun, hemi, sky };
}
