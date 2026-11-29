// Each player drives their own car on their own device, so both WASD and arrows work.
const MAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'brake', KeyR: 'respawn', KeyE: 'item', ShiftLeft: 'item', ShiftRight: 'item',
};
// One-shot actions stay "pressed" until the game uses them, so a quick tap is never missed.
const LATCH = new Set(['item', 'respawn']);

export const isTouch = () => matchMedia('(pointer: coarse)').matches;

/**
 * Keyboard, touch buttons and (optional) tilt steering. `input.axis` is an analog steer value
 * (-1 right … +1 left) used when tilting; otherwise steering is left/right buttons.
 */
export function createControls() {
  const input = { up: false, down: false, left: false, right: false, brake: false, respawn: false, item: false, axis: null };
  const typing = (e) => e.target instanceof HTMLInputElement;
  // Track every key held for an action, so letting go of A while still holding ← keeps steering.
  const held = new Map();
  addEventListener('keydown', (e) => {
    const a = MAP[e.code]; if (!a || typing(e)) return;
    e.preventDefault(); if (!held.has(a)) held.set(a, new Set()); held.get(a).add(e.code); input[a] = true;
  });
  addEventListener('keyup', (e) => {
    const a = MAP[e.code]; if (!a) return;
    held.get(a)?.delete(e.code);
    if (!LATCH.has(a) && !held.get(a)?.size) input[a] = false;
  });
  addEventListener('blur', () => { held.clear(); for (const k in input) if (k !== 'axis' && typeof input[k] === 'boolean') input[k] = false; });

  // Touch buttons: several can be held at once (steer + drift), each tracks its own pointer.
  for (const btn of document.querySelectorAll('[data-touch]')) {
    const k = btn.dataset.touch;
    if (btn.closest('.steer')) continue; // the steering pads work as one zone (below)
    const on = (e) => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); input[k] = true; btn.classList.add('down'); navigator.vibrate?.(8); };
    const off = (e) => { e.preventDefault(); if (!LATCH.has(k)) input[k] = false; btn.classList.remove('down'); };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Steering zone: the ◀ ▶ pads act as one area, so you can slide your thumb from one to the other.
  const zone = document.querySelector('.touch .steer');
  if (zone) {
    const pads = zone.querySelectorAll('[data-touch]');
    const fingers = new Map();
    const update = () => {
      let l = false, r = false;
      for (const x of fingers.values()) { const rect = zone.getBoundingClientRect(); if (x < rect.left + rect.width / 2) l = true; else r = true; }
      input.left = l; input.right = r;
      pads.forEach((p) => p.classList.toggle('down', p.dataset.touch === 'left' ? l : r));
    };
    zone.addEventListener('pointerdown', (e) => { e.preventDefault(); zone.setPointerCapture?.(e.pointerId); fingers.set(e.pointerId, e.clientX); navigator.vibrate?.(8); update(); });
    zone.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, e.clientX); update(); } });
    const end = (e) => { fingers.delete(e.pointerId); update(); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Tilt steering (phone held in landscape like a steering wheel).
  let tilt = false;
  function onOrient(e) {
    if (!tilt) return;
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    let v = angle === 90 ? e.beta : angle === 270 || angle === -90 ? -e.beta : e.gamma; // degrees
    if (v == null) return;
    v = Math.abs(v) < 3 ? 0 : v - Math.sign(v) * 3;          // small dead zone
    input.axis = Math.max(-1, Math.min(1, -v / 22));          // ~25° = full lock
  }
  addEventListener('deviceorientation', onOrient);
  input.setTilt = async (on) => {
    tilt = on; input.axis = null;
    if (on && typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') { tilt = false; return false; } } catch { tilt = false; return false; }
    }
    return true;
  };
  return input;
}

/** Full screen + landscape on phones (Android/desktop; iPhone uses "Add to Home Screen" instead). */
export async function goFullscreen() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation?.lock?.('landscape');
  } catch { /* not allowed here (iOS Safari, desktop): fine */ }
}
