// Deterministic screenshot scenes (?shot=cover|rings|landing|title): the same
// render path as play, posed so the cover shows aircraft, ring, runway and HUD.
export function applyShot(name, state) {
  const { plane, sortie } = state;
  if (name === 'title') { state.mode = 'title'; return true; }
  state.mode = 'flying';
  if (name === 'cover') {
    Object.assign(plane, { x: -60, y: 228, z: 820, heading: 0.06, pitch: 0.05, roll: -0.22, speed: 64, throttle: 0.68, fuel: 88, hull: 100, verticalSpeed: 3 });
    sortie.ring = 0; sortie.score = 0; sortie.time = 42;
    sortie.message = 'Ring 1 ahead — thread the golden circle!'; sortie.messageT = 9;
  } else if (name === 'rings') {
    Object.assign(plane, { x: 620, y: 318, z: 5450, heading: 0.42, pitch: 0.08, roll: 0.38, speed: 71, throttle: 0.74, fuel: 61, hull: 92, verticalSpeed: 5 });
    sortie.ring = 4; sortie.score = 1380; sortie.time = 168;
    sortie.message = 'Ring 5 of 8 — +311. Next beacon lit.'; sortie.messageT = 9;
  } else if (name === 'landing') {
    Object.assign(plane, { x: 14, y: 96, z: -1250, heading: 0.01, pitch: -0.06, roll: 0.05, speed: 41, throttle: 0.34, fuel: 38, hull: 92, verticalSpeed: -3 });
    sortie.ring = 8; sortie.score = 2740; sortie.time = 342;
    sortie.message = 'All rings threaded! Land on runway 36 — slow and level.'; sortie.messageT = 9;
  } else if (name === 'cockpit') {
    Object.assign(plane, { x: -420, y: 282, z: 2050, heading: -0.3, pitch: 0.03, roll: -0.3, speed: 66, throttle: 0.66, fuel: 74, hull: 100, verticalSpeed: 2 });
    sortie.ring = 1; sortie.score = 340; sortie.time = 96;
    sortie.message = 'Cockpit view — instruments lit, ring 2 ahead.'; sortie.messageT = 9;
    state.view = 'cockpit';
  } else return false;
  return true;
}
