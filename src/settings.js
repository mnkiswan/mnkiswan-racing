const KEY = 'mnkiswan-racing-settings';

export const DEFAULTS = {
  music: 0.6,        // 0..1
  sfx: 0.8,          // 0..1
  quality: 'low',   // auto | low | medium | high
  camera: 'chase',   // chase | close
  laps: 3,
  showFps: false,
  since: '',          // our special date (YYYY-MM-DD)
  note: '',           // my love note, shown on banners in my sweetheart's race
  mode: 'race',       // race | together
  autoGas: true,      // touch: accelerate automatically
  steer: 'buttons',   // touch: buttons | tilt
};

export function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(window.saves.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
export function saveSettings(s) {
  try { window.saves.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
}

/** Resolves 'auto' to a concrete level from the device. */
export function resolveQuality(q) {
  if (q !== 'auto') return q;
  const phone = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  return phone ? (cores >= 8 ? 'medium' : 'low') : 'medium'; // High (adds ambient occlusion) is opt-in
}

export const QUALITY = {
  low: { pixelRatio: 1, shadows: false, shadowSize: 512, post: false, ao: false },
  medium: { pixelRatio: 1.25, shadows: true, shadowSize: 1024, post: true, ao: false },
  high: { pixelRatio: 1.5, shadows: true, shadowSize: 2048, post: true, ao: true },
};

const BEST = 'mnkiswan-racing-best-wide';
export function getBest(trackId) { try { return JSON.parse(window.saves.getItem(BEST) || '{}')[trackId] || null; } catch { return null; } }
export function setBest(trackId, rec) {
  try { const all = JSON.parse(window.saves.getItem(BEST) || '{}'); all[trackId] = rec; window.saves.setItem(BEST, JSON.stringify(all)); } catch { /* ignore */ }
}
