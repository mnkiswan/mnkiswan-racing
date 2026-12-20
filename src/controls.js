// Each player drives their own car on their own device, so both WASD and arrows work.
const MAP = {
  KeyB:'turbo', KeyV: 'rear', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'brake', KeyR: 'respawn', KeyE: 'item', ShiftLeft: 'item', ShiftRight: 'item',
};
// One-shot actions stay "pressed" until the game uses them, so a quick tap is never missed.
const LATCH = new Set(['item', 'respawn','turbo']);

export const isTouch = () => matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints>0;

/**
 * Keyboard, touch buttons and (optional) tilt steering. `input.axis` is an analog steer value
 * (-1 right … +1 left) used when tilting; otherwise steering is left/right buttons.
 */
export function createControls() {
  const input = { up:false, down:false, left:false, right:false, brake:false, rear:false, respawn:false, item:false, axis:null };
  // Keep each finger/key independent. A new direction wins until released.
  const active = new Map();
  const pads = [...document.querySelectorAll('[data-touch]')];
  const zone = document.querySelector('.touch .steer');
  const steering = a => a === 'left' || a === 'right';
  let tap = null;
  function sync() {
    const actions = [...active.values()];
    const turn = actions.filter(steering).pop();
    for (const k of ['up','down','brake','rear']) input[k] = actions.includes(k);
    input.left = turn === 'left';
    input.right = turn === 'right';
    for (const btn of pads) {
      const k = btn.dataset.touch;
      btn.classList.toggle('down', steering(k) ? k === turn : actions.includes(k));
    }
  }
  function press(id, action) {
    if (active.get(id) === action) return;
    active.delete(id);
    active.set(id,action);
    if (steering(action)) tap = {action, time:performance.now()};
    if (LATCH.has(action)) input[action] = true;
    sync();
  }
  function release(id) {
    if (active.delete(id)) sync();
  }
  // Preserve quick taps that began and ended between two render frames.
  input.sampleTurn = () => {
    const quick = tap && performance.now()-tap.time < 160 ? tap.action : null;
    tap = null;
    if (input.left || input.right) return input.left ? 1 : -1;
    if (quick) return quick === 'left' ? 1 : -1;
    return input.axis ?? 0;
  };
  input.reset = () => {
    active.clear(); tap = null; input.axis = null;
    input.turbo = input.respawn = input.item = false;
    sync();
  };
  addEventListener('keydown',e=>{
    if(!MAP[e.code] || e.target.closest?.('input,textarea,select,dialog,[contenteditable=true]')) return;
    e.preventDefault();
    if (!e.repeat) press(e.code, MAP[e.code]);
  });
  addEventListener('keyup',e=>release(e.code));
  addEventListener('blur',input.reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) input.reset()});
  const direction = x => {
    const rect=zone.getBoundingClientRect();
    return x < rect.left + rect.width/2 ? 'left' : 'right';
  };
  for(const el of [zone,...pads.filter(btn=>!zone.contains(btn))]){
    el.addEventListener('pointerdown',e=>{
      e.preventDefault();
      if (e.button!==0) return;
      try {el.setPointerCapture(e.pointerId)} catch {}
      press(e.pointerId,el===zone?direction(e.clientX):el.dataset.touch);
      navigator.vibrate?.(8);
    });
    el.addEventListener('lostpointercapture',e=>{
      if(e.target===el) release(e.pointerId);
    });
  }
  addEventListener('pointermove',e=>{
    if (!active.has(e.pointerId)) return;
    if (!e.buttons && e.pointerType==='mouse') return release(e.pointerId);
    if (steering(active.get(e.pointerId))) press(e.pointerId,direction(e.clientX));
  },true);
  for (const event of ['pointerup','pointercancel']) addEventListener(event,e=>release(e.pointerId),true);

  // Tilt steering (phone held in landscape like a steering wheel).
  let tilt = false, generation=0;
  function onOrient(e) {
    if (!tilt) return;
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    let v = angle === 90 ? e.beta : angle === 270 || angle === -90 ? -e.beta : e.gamma; // degrees
    if (!Number.isFinite(v)) return;
    v = Math.abs(v) < 3 ? 0 : v - Math.sign(v) * 3;          // small dead zone
    input.axis = Math.max(-1, Math.min(1, -v / 22));          // ~25° = full lock
  }
  addEventListener('deviceorientation', onOrient);
  input.setTilt = async (on) => {
    const request=++generation;
    tilt = on && typeof DeviceOrientationEvent !== 'undefined'; input.axis = null;
    if (on && !tilt) return false;
    if (on && typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      try { const allowed=await DeviceOrientationEvent.requestPermission(); if(request!==generation)return false; if (allowed !== 'granted') { tilt = false; return false; } } catch { if(request===generation)tilt = false; return false; }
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
