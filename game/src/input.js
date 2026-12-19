// Keyboard and mouse: arrows/WASD fly, Shift boosts, Space brakes, mouse steers.
export function makeInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, active: false };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onAction(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / innerHeight - 0.5) * 2;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => { mouse.down = true; onAction('Pointer'); });
  addEventListener('pointerup', () => { mouse.down = false; });
  const has = (...codes) => codes.some((c) => keys.has(c));
  return {
    axes() {
      let pitch = (has('ArrowUp', 'KeyS') ? 1 : 0) - (has('ArrowDown', 'KeyW') ? 1 : 0);
      let roll = (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0);
      if (mouse.down) { roll += mouse.x * 1.2; pitch += mouse.y * 1.1; }
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        roll: Math.max(-1, Math.min(1, roll)),
        throttleUp: has('KeyE', 'Equal'), throttleDown: has('KeyQ', 'Minus'),
        boost: has('ShiftLeft', 'ShiftRight'), brake: has('Space'),
      };
    },
  };
}
export const CONTROLS = [
  'W/S or ↑/↓  pitch      A/D or ←/→  bank & turn',
  'Q/E  throttle down/up   Shift  boost   Space  brake & flaps',
  'Hold mouse  steer toward pointer    C  chase / cockpit view',
  'P  pause    R  new sortie    M  sound on/off',
];
