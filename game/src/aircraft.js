// Flight model: throttle, lift, stall, banked turns, fuel, hull and landings.
import { PLANE, WORLD } from './config.js';
import { terrainHeight, onRunway } from './world.js';

export function newPlane() {
  return {
    x: 0, y: WORLD.startAltitude, z: -420, heading: 0, pitch: 0.04, roll: 0,
    speed: 58, throttle: PLANE.cruiseThrottle, fuel: WORLD.fuelMax,
    hull: WORLD.hullMax, verticalSpeed: 0, stalled: false, grounded: false,
  };
}
export function stepPlane(p, input, dt) {
  if (input.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (input.throttleDown) p.throttle = Math.max(0, p.throttle - dt * 0.55);
  const authority = Math.min(1, p.speed / 46); // controls answer less when slow
  p.roll += (input.roll * 1.05 - p.roll) * Math.min(1, dt * (2.2 + authority * 2));
  p.pitch += (input.pitch * 0.5 - p.pitch) * Math.min(1, dt * 1.9);
  p.heading += Math.sin(p.roll) * PLANE.turnRate * authority * dt;

  const boost = input.boost && p.fuel > 0 ? 18 : 0;
  const target = p.fuel > 0 ? 14 + p.throttle * (PLANE.maxSpeed - 14) + boost : 16;
  const drag = input.brake ? 26 : 0;
  p.speed += ((target - drag) - p.speed) * Math.min(1, dt * 0.55)
    - Math.sin(p.pitch) * 22 * dt; // climbing trades speed, diving gains it
  p.speed = Math.max(0, Math.min(125, p.speed));
  p.stalled = p.speed < PLANE.stallSpeed && !p.grounded;

  const lift = p.stalled ? -13 : Math.sin(p.pitch) * p.speed * 0.92;
  p.verticalSpeed = lift - (p.speed < 34 ? (34 - p.speed) * 0.35 : 0);
  p.x += Math.sin(p.heading) * Math.cos(p.pitch) * p.speed * dt;
  p.z += Math.cos(p.heading) * Math.cos(p.pitch) * p.speed * dt;
  p.y = Math.min(WORLD.ceiling, p.y + p.verticalSpeed * dt);
  if (p.fuel > 0) p.fuel = Math.max(0, p.fuel - PLANE.fuelBurn * (0.25 + p.throttle) * (input.boost ? 2.1 : 1) * dt);

  const ground = terrainHeight(p.x, p.z) + 3;
  let event = null;
  if (p.y <= ground) {
    const sink = -p.verticalSpeed, bank = Math.abs(p.roll);
    if (onRunway(p.x, p.z) && sink < 7 && bank < 0.45 && p.speed < 72) {
      event = p.speed > 34 ? 'touchdown' : 'landed';
      p.y = ground; p.grounded = true; p.pitch *= 0.8; p.roll *= 0.8;
      p.speed = Math.max(0, p.speed - dt * (input.brake ? 30 : 11));
      if (event === 'landed') { p.fuel = WORLD.fuelMax; p.hull = Math.min(WORLD.hullMax, p.hull + 35); }
    } else {
      const damage = Math.round(12 + sink * 4 + bank * 26 + Math.max(0, p.speed - 60) * 0.5);
      p.hull = Math.max(0, p.hull - damage);
      event = p.hull <= 0 ? 'crashed' : 'hard';
      p.y = ground + 2; p.speed *= 0.45; p.pitch = Math.max(p.pitch, 0.12);
    }
  } else p.grounded = false;
  return event;
}
export function headingDeg(p) {
  return ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
}
export function compassPoint(deg) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
}
