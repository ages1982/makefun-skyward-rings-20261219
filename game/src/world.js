// Terrain, runway, rings, trees and clouds: the recognisable ground below.
import { WORLD } from './config.js';

export function terrainHeight(x, z) {
  const hills = Math.sin(x * 0.0016) * Math.cos(z * 0.0013) * 55
    + Math.sin((x + z) * 0.0007) * 38
    + Math.max(0, Math.hypot(x - 2600, z - 3400) < 1800 ? (1800 - Math.hypot(x - 2600, z - 3400)) * 0.16 : 0)
    + Math.max(0, Math.hypot(x + 3000, z - 5200) < 2000 ? (2000 - Math.hypot(x + 3000, z - 5200)) * 0.13 : 0);
  // Flatten a valley around the airfield so the runway sits on honest ground.
  const d = Math.hypot(x, z - 200);
  const flat = Math.min(1, Math.max(0, (d - 650) / 900));
  return hills * flat - 6 * (1 - flat);
}
export function groundKind(x, z) {
  const h = terrainHeight(x, z);
  if (h > 150) return 'snow';
  if (h > 88) return 'rock';
  const river = Math.abs(x - Math.sin(z * 0.0009) * 700 + 900);
  if (river < 90 && z > 600) return 'water';
  const cell = Math.floor(x / 420) + Math.floor(z / 420) * 7;
  if ((cell & 7) === 3) return 'field';
  if ((cell & 5) === 1) return 'forest';
  return (Math.floor(x / 420) + Math.floor(z / 420)) % 2 ? 'grassA' : 'grassB';
}
export const RINGS = [
  { x: 0, y: 215, z: 1500 }, { x: -650, y: 265, z: 2600 },
  { x: -150, y: 330, z: 3800 }, { x: 750, y: 290, z: 4900 },
  { x: 1250, y: 380, z: 6100 }, { x: 350, y: 320, z: 7300 },
  { x: -700, y: 255, z: 8400 }, { x: -250, y: 300, z: 9600 },
];
export function makeTrees(seed = 7) {
  let s = seed * 2654435761 >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const x = (rnd() - 0.5) * 9000, z = rnd() * 11000 - 600;
    if (Math.abs(x) < 160 && Math.abs(z) < 700) continue;
    trees.push({ x, z, h: 16 + rnd() * 22, tone: rnd() });
  }
  return trees;
}
export function makeClouds(seed = 3) {
  let s = seed * 40503 >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 46 }, () => ({
    x: (rnd() - 0.5) * 12000, y: 520 + rnd() * 320, z: rnd() * 12000 - 800,
    r: 130 + rnd() * 260,
  }));
}
export function onRunway(x, z) {
  const r = WORLD.runway;
  return Math.abs(x - r.x) < r.width / 2 && Math.abs(z - r.z) < r.length / 2;
}
export function ringDistance(plane, ring) {
  return Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
}
