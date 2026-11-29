// Each player drives their own car on their own device, so both WASD and arrows work.
const MAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'brake', KeyR: 'respawn', KeyE: 'item', ShiftLeft: 'item', ShiftRight: 'item',
};

export function createControls() {
  const input = { up: false, down: false, left: false, right: false, brake: false, respawn: false, item: false };
  const typing = (e) => e.target instanceof HTMLInputElement;
  addEventListener('keydown', (e) => { if (MAP[e.code] && !typing(e)) { e.preventDefault(); input[MAP[e.code]] = true; } });
  addEventListener('keyup', (e) => { if (MAP[e.code]) input[MAP[e.code]] = false; });
  addEventListener('blur', () => { for (const k in input) input[k] = false; });

  // Touch buttons for phones/tablets.
  for (const btn of document.querySelectorAll('[data-touch]')) {
    const k = btn.dataset.touch;
    const on = (e) => { e.preventDefault(); input[k] = true; btn.classList.add('down'); };
    const off = (e) => { e.preventDefault(); input[k] = false; btn.classList.remove('down'); };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off); btn.addEventListener('pointerleave', off);
  }
  return input;
}
