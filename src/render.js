import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset,
  VignetteEffect, ToneMappingEffect, ToneMappingMode, HueSaturationEffect, BrightnessContrastEffect,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

/**
 * Renderer + post-processing chain:
 *   scene → ambient occlusion (high) → bloom → colour grade → tone mapping → vignette → SMAA.
 * Low quality skips post-processing and renders straight to screen.
 */
export function createRenderer(container, scene, camera, quality) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  let composer = null, aoPass = null, bloom = null, level = null, scale = 1;

  function build(q) {
    composer?.dispose(); composer = null; aoPass = null;
    level = q;
    if (q.post === false) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      return;
    }
    renderer.toneMapping = THREE.NoToneMapping; // done by the ToneMappingEffect instead
    composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new RenderPass(scene, camera));
    if (q.ao) {
      aoPass = new N8AOPostPass(scene, camera, innerWidth, innerHeight);
      Object.assign(aoPass.configuration, { aoRadius: 2.5, distanceFalloff: 1.2, intensity: 2.2, halfRes: true, gammaCorrection: false });
      aoPass.setQualityMode('Low');
      composer.addPass(aoPass);
    }
    bloom = new BloomEffect({ luminanceThreshold: 1.05, luminanceSmoothing: 0.25, intensity: 0.6, mipmapBlur: true, radius: 0.65 });
    composer.addPass(new EffectPass(camera,
      bloom,
      new HueSaturationEffect({ saturation: 0.16 }),
      new BrightnessContrastEffect({ contrast: 0.1 }),
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new VignetteEffect({ offset: 0.32, darkness: 0.5 }),
    ));
    composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
    composer.setSize(innerWidth, innerHeight);
  }
  build(quality);

  return {
    renderer,
    setQuality(q) { scale = 1; renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixelRatio)); if (!level || level.post !== q.post || level.ao !== q.ao) build(q); composer?.setSize(innerWidth, innerHeight); },
    /** Adaptive resolution: scale 0.6..1 of the quality level's pixel ratio. */
    setScale(s) {
      s = Math.min(1, Math.max(0.6, s)); if (Math.abs(s - scale) < 0.01) return; scale = s;
      renderer.setPixelRatio(Math.min(devicePixelRatio, level.pixelRatio) * scale); composer?.setSize(innerWidth, innerHeight);
    },
    get scale() { return scale; },
    setSize(w, h) { renderer.setSize(w, h); composer?.setSize(w, h); },
    setBloom(intensity) { if (bloom) bloom.intensity = intensity; },
    render(dt) { if (composer) composer.render(dt); else renderer.render(scene, camera); },
  };
}
