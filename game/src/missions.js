// Sortie structure: ring sequence, score, timer and the landing finish.
import { RINGS, ringDistance } from './world.js';
import { WORLD } from './config.js';

export function newSortie() {
  return { ring: 0, score: 0, time: 0, message: 'Thread ring 1 — follow the golden beacon.', messageT: 6, finished: false };
}
export function stepSortie(sortie, plane, dt, audio) {
  sortie.time += dt;
  sortie.messageT = Math.max(0, sortie.messageT - dt);
  const target = RINGS[sortie.ring];
  if (target && ringDistance(plane, target) < WORLD.ringRadius) {
    sortie.ring += 1;
    const bonus = 250 + Math.round(plane.fuel);
    sortie.score += bonus;
    audio.ring();
    sortie.message = sortie.ring >= RINGS.length
      ? `All rings threaded! +${bonus} — now land on runway 36.`
      : `Ring ${sortie.ring} of ${RINGS.length} — +${bonus}. Next beacon lit.`;
    sortie.messageT = 5;
  }
  if (plane.fuel <= 0 && sortie.messageT <= 0) {
    sortie.message = 'Fuel empty — glide to the runway or a flat field!';
    sortie.messageT = 4; audio.warn();
  } else if (plane.stalled && sortie.messageT <= 0) {
    sortie.message = 'STALL — nose down, add throttle!';
    sortie.messageT = 2.5; audio.warn();
  }
  return target || null;
}
export function finishScore(sortie, plane) {
  return sortie.score + Math.round(plane.fuel * 4 + plane.hull * 6 - sortie.time * 2);
}
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
