// Skyward Rings entrypoint: game loop, modes, camera views and shot scenes.
import { newPlane, stepPlane } from './aircraft.js';
import { newSortie, stepSortie, finishScore, formatTime } from './missions.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeTrees, makeClouds, RINGS } from './world.js';
import { drawSky, drawTerrain, drawRunway, drawTreesClouds, drawRings, drawAircraft, makeCamera, projector } from './render.js';
import { drawHud, drawTitle, drawEnd } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = makeAudio();
const trees = makeTrees(), clouds = makeClouds();
const state = { mode: 'title', view: 'chase', plane: newPlane(), sortie: newSortie(), time: 0, paused: false };
const shot = new URLSearchParams(location.search).get('shot');
const shotMode = shot ? applyShot(shot, state) : false;

function reset() {
  state.plane = newPlane(); state.sortie = newSortie();
  state.mode = 'flying'; state.paused = false;
}
const input = makeInput(canvas, (code) => {
  audio.unlock();
  if ((code === 'Enter' || code === 'Pointer') && state.mode === 'title') reset();
  else if (code === 'KeyR' && state.mode !== 'title') reset();
  else if (code === 'KeyC') state.view = state.view === 'chase' ? 'cockpit' : 'chase';
  else if (code === 'KeyP' && state.mode === 'flying') state.paused = !state.paused;
  else if (code === 'KeyM') audio.toggleMute();
});
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize); resize();

function drawCockpitFrame(w, h) {
  // Nose, glareshield and lit panel edges frame the cockpit view.
  ctx.fillStyle = '#1b2a36';
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.8);
  ctx.quadraticCurveTo(w * 0.3, h * 0.72, w * 0.5, h * 0.74);
  ctx.quadraticCurveTo(w * 0.7, h * 0.72, w, h * 0.8); ctx.lineTo(w, h); ctx.fill();
  ctx.fillStyle = '#2c4252';
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.78, w * 0.09, h * 0.045, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff7a3c'; ctx.fillRect(w / 2 - w * 0.09, h * 0.755, w * 0.18, 6);
  for (const x of [w * 0.08, w * 0.92]) {
    ctx.strokeStyle = '#1b2a36'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + (x < w / 2 ? w * 0.05 : -w * 0.05), h * 0.42); ctx.stroke();
  }
}
function frame(now) {
  const w = canvas.width, h = canvas.height;
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  if (!shotMode && state.mode === 'flying' && !state.paused) {
    state.time += dt;
    const event = stepPlane(state.plane, input.axes(), dt);
    stepSortie(state.sortie, state.plane, dt, audio);
    audio.engine(state.plane.throttle, state.plane.speed, true);
    if (event === 'touchdown') { audio.thump(false); state.sortie.message = 'Touchdown! Brake with Space, roll to a stop.'; state.sortie.messageT = 5; }
    if (event === 'hard') { audio.thump(true); state.sortie.message = `Hard arrival — hull ${Math.round(state.plane.hull)}%. Climb away!`; state.sortie.messageT = 5; }
    if (event === 'crashed') { audio.thump(true); state.mode = 'crashed'; }
    if (event === 'landed') {
      if (state.sortie.ring >= RINGS.length) { state.mode = 'complete'; audio.fanfare(); }
      else { state.sortie.message = 'Landed, refuelled and patched. Take off for the rings!'; state.sortie.messageT = 6; }
    }
    status.textContent = `Altitude ${Math.round(state.plane.y)} metres, speed ${Math.round(state.plane.speed)} metres per second, rings ${state.sortie.ring} of ${RINGS.length}`;
  }
  const plane = state.plane;
  const cam = makeCamera(plane, state.view);
  const project = projector(cam, w, h);
  drawSky(ctx, w, h, plane);
  drawTerrain(ctx, w, h, plane, project);
  drawRunway(ctx, project);
  drawTreesClouds(ctx, project, trees, clouds, plane);
  drawRings(ctx, project, state.sortie, state.time);
  if (state.view === 'chase') drawAircraft(ctx, w, h, plane, state.time);
  else drawCockpitFrame(w, h);
  drawHud(ctx, w, h, plane, state.sortie, state.view);
  if (state.mode === 'title') drawTitle(ctx, w, h);
  if (state.paused) drawEnd(ctx, w, h, 'PAUSED', ['The dawn waits. Press P to fly on.']);
  if (state.mode === 'crashed') drawEnd(ctx, w, h, 'SORTIE LOST', [
    `Rings ${state.sortie.ring}/${RINGS.length} · Score ${state.sortie.score} · Time ${formatTime(state.sortie.time)}`,
    'The hull gave out. Slower, leveler arrivals keep her flying.',
  ], '#ff6b5e');
  if (state.mode === 'complete') drawEnd(ctx, w, h, 'DAWN PATROL COMPLETE', [
    `Final score ${finishScore(state.sortie, plane)} · Time ${formatTime(state.sortie.time)}`,
    `Fuel left ${Math.round(plane.fuel)}% · Hull ${Math.round(plane.hull)}% — a gentle arrival.`,
  ], '#7dff9a');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
