import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const cache = new Map();

/** Path relative to the page, so it works on GitHub Pages (/<repo>/) and locally. */
export const assetUrl = (path) => `${import.meta.env.BASE_URL}assets/${path}`;

/** Loads a GLB once; resolves to the glTF scene, or null if the file is missing/broken. */
export function loadGLB(path) {
  if (!cache.has(path)) {
    cache.set(path, loader.loadAsync(assetUrl(path)).then(
      (gltf) => gltf.scene,
      () => null,
    ));
  }
  return cache.get(path);
}

/**
 * AI-generated models (Tripo3D: the karts and the Meadow characters) export as fully metallic.
 * A metal surface shows reflections instead of its colour, so the painted texture turned black
 * wherever it reflected the dark ground. Make them matte paint, and single-sided (closed meshes)
 * so they don't shadow themselves.
 */
const fixed = new WeakSet();
function fixMaterial(mesh) {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    if (!m || fixed.has(m)) continue;
    fixed.add(m);
    if (m.name?.startsWith('tripo') || (m.metalness >= 0.99 && m.map)) {
      m.metalness = 0; m.metalnessMap = null;
      m.roughness = 0.72; m.roughnessMap = null;
      m.side = THREE.FrontSide; m.shadowSide = THREE.FrontSide;
      m.needsUpdate = true;
    }
  }
}

/**
 * Returns a fresh copy of a model, scaled so its largest size (or height) equals `size`,
 * centred on X/Z and standing on y=0.
 */
export async function placeModel(path, { size, height, shadows = true } = {}) {
  const src = await loadGLB(path);
  if (!src) return null;
  const model = cloneSkinned(src); // keeps rigged characters (mnki, swan) bound to their skeletons
  const wrap = new THREE.Group();
  wrap.add(model);
  const box = new THREE.Box3().setFromObject(model);
  const dims = box.getSize(new THREE.Vector3());
  let s = 1;
  if (height) s = height / dims.y;
  else if (size) s = size / Math.max(dims.x, dims.y, dims.z);
  model.scale.multiplyScalar(s);
  const box2 = new THREE.Box3().setFromObject(model);
  const c = box2.getCenter(new THREE.Vector3());
  model.position.x -= c.x;
  model.position.z -= c.z;
  model.position.y -= box2.min.y;
  model.traverse((o) => {
    if (o.isMesh) { o.castShadow = shadows; o.receiveShadow = true; fixMaterial(o); }
  });
  wrap.userData.radius = Math.max(dims.x, dims.z) * s * 0.5;
  return wrap;
}
