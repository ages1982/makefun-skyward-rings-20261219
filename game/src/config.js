// Skyward Rings tuning: one place for every number the flight model reads.
export const WORLD = {
  runway: { x: 0, z: 0, heading: 0, length: 900, width: 46 },
  ringRadius: 34,
  startAltitude: 210,
  ceiling: 950,
  fuelMax: 100,
  hullMax: 100,
};
export const PLANE = {
  maxSpeed: 92,        // m/s at full throttle, level
  stallSpeed: 24,
  cruiseThrottle: 0.62,
  turnRate: 0.85,      // rad/s at full bank
  pitchRate: 0.62,
  fuelBurn: 0.55,      // per second at full throttle
};
export const COLORS = {
  skyTop: '#2e6da8', skyMid: '#7db6d9', horizon: '#f6c98b', sun: '#fff3c4',
  grassA: '#5d9b4a', grassB: '#7cb45c', field: '#c9b458', forest: '#2f6b3a',
  rock: '#8a7f72', snow: '#eef4f6', water: '#2f7fae', runway: '#33383f',
  ring: '#ffb52e', ringNext: '#ffe45e', ink: '#10202e', panel: 'rgba(10,24,36,0.82)',
  hud: '#bff3ff', warn: '#ff6b5e', ok: '#7dff9a',
};
export const MISSIONS = [
  { name: 'Dawn Rings', goal: 'Thread every glowing ring, then land on runway 36.' },
  { name: 'Fuel Discipline', goal: 'Full throttle burns fast — cruise between rings.' },
  { name: 'Gentle Arrival', goal: 'Touch down slow and level: hull damage ends a sortie.' },
];
