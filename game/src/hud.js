// Instruments: compass tape, speed/altitude tapes, gauges, minimap, banners.
import { COLORS, MISSIONS } from './config.js';
import { headingDeg, compassPoint } from './aircraft.js';
import { RINGS } from './world.js';
import { formatTime } from './missions.js';
import { CONTROLS } from './input.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.strokeStyle = 'rgba(191,243,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color = COLORS.hud, align = 'center', bold = true) {
  ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
export function drawCompass(ctx, w, plane) {
  const deg = headingDeg(plane), bw = Math.min(520, w * 0.52), x = w / 2 - bw / 2;
  panel(ctx, x, 14, bw, 46);
  for (let d = -60; d <= 60; d += 15) {
    const hd = ((Math.round((deg + d) / 15) * 15) % 360 + 360) % 360;
    const px = w / 2 + (hd - deg + (hd - deg > 180 ? -360 : hd - deg < -180 ? 360 : 0)) * bw / 130;
    if (px < x + 16 || px > x + bw - 16) continue;
    const label = hd % 90 === 0 ? compassPoint(hd) : String(hd / 10).padStart(2, '0');
    text(ctx, label, px, 32, hd % 90 === 0 ? 19 : 13, hd % 90 === 0 ? '#ffe45e' : COLORS.hud);
    ctx.fillStyle = COLORS.hud; ctx.fillRect(px - 1, 48, 2, 7);
  }
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.moveTo(w / 2 - 8, 12); ctx.lineTo(w / 2 + 8, 12); ctx.lineTo(w / 2, 24); ctx.fill();
  text(ctx, `${String(Math.round(deg)).padStart(3, '0')}° ${compassPoint(deg)}`, w / 2, 76, 17, '#fff');
}
function tape(ctx, x, y, h, value, label, unit, step, warn) {
  panel(ctx, x, y, 86, h);
  text(ctx, label, x + 43, y + 18, 12, '#9fd8e8');
  for (let d = -3; d <= 3; d++) {
    const v = Math.round((value + d * step) / step) * step;
    if (v < 0) continue;
    const py = y + h / 2 - (v - value) / step * 34;
    text(ctx, String(v), x + 43, py, d === 0 ? 20 : 13, d === 0 ? '#fff' : '#8fc6d8');
  }
  ctx.strokeStyle = warn ? COLORS.warn : '#ffe45e'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 7, y + h / 2 - 17, 72, 34);
  text(ctx, unit, x + 43, y + h - 15, 11, '#9fd8e8');
}
function gauge(ctx, x, y, r, frac, label, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(8,20,30,0.9)'; ctx.fill();
  ctx.strokeStyle = 'rgba(191,243,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 6, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac))));
  ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.stroke();
  text(ctx, label, x, y + r * 0.42, 11, '#cfeef7');
  text(ctx, `${Math.round(frac * 100)}`, x, y - 2, 19, '#fff');
}
export function drawHud(ctx, w, h, plane, sortie, view) {
  drawCompass(ctx, w, plane);
  const knots = plane.speed * 1.944, feet = plane.y * 3.281;
  tape(ctx, 16, h * 0.3, 250, knots, 'SPEED', 'knots', 20, plane.stalled);
  tape(ctx, w - 102, h * 0.3, 250, feet, 'ALTITUDE', 'feet', 200, plane.y < 60);
  // Mission card.
  panel(ctx, 16, 14, 292, 104);
  text(ctx, `SKYWARD RINGS · ${view.toUpperCase()} VIEW`, 30, 34, 14, '#ffe45e', 'left');
  text(ctx, `Rings ${sortie.ring}/${RINGS.length}   Score ${sortie.score}   Time ${formatTime(sortie.time)}`, 30, 60, 16, '#fff', 'left');
  const target = RINGS[sortie.ring];
  const dist = target ? Math.round(Math.hypot(plane.x - target.x, plane.z - target.z)) : Math.round(Math.hypot(plane.x, plane.z));
  text(ctx, target ? `Next ring ${sortie.ring + 1}: ${dist} m` : `Runway 36: ${dist} m — land gentle`, 30, 86, 15, COLORS.hud, 'left');
  // Instrument cluster: throttle, fuel, hull, attitude.
  const gy = h - 78;
  panel(ctx, w / 2 - 270, h - 142, 540, 128);
  gauge(ctx, w / 2 - 196, gy, 44, plane.throttle, 'THROTTLE', '#ffb52e');
  gauge(ctx, w / 2 - 66, gy, 44, plane.fuel / 100, 'FUEL', plane.fuel < 22 ? COLORS.warn : '#7dff9a');
  gauge(ctx, w / 2 + 66, gy, 44, plane.hull / 100, 'HULL', plane.hull < 35 ? COLORS.warn : '#6fd3ff');
  // Attitude ball.
  const ax = w / 2 + 196;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, gy, 44, 0, 7); ctx.clip();
  ctx.translate(ax, gy); ctx.rotate(-plane.roll);
  ctx.fillStyle = '#3d84b8'; ctx.fillRect(-60, -70 + plane.pitch * 55, 120, 70);
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(-60, plane.pitch * 55, 120, 70);
  ctx.restore();
  ctx.beginPath(); ctx.arc(ax, gy, 44, 0, 7); ctx.strokeStyle = 'rgba(191,243,255,0.6)'; ctx.stroke();
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ax - 26, gy); ctx.lineTo(ax - 8, gy); ctx.lineTo(ax, gy + 7); ctx.lineTo(ax + 8, gy); ctx.lineTo(ax + 26, gy); ctx.stroke();
  text(ctx, 'ATTITUDE', ax, gy + 58, 11, '#cfeef7');
  text(ctx, `VS ${plane.verticalSpeed >= 0 ? '+' : ''}${Math.round(plane.verticalSpeed * 196.85)} fpm`, w / 2, h - 152, 14, plane.verticalSpeed < -9 ? COLORS.warn : COLORS.hud);
  if (sortie.messageT > 0) {
    panel(ctx, w / 2 - 330, 104, 660, 42, 21);
    text(ctx, sortie.message, w / 2, 125, 19, '#fff7d6');
  }
  drawMinimap(ctx, w - 176, 14, 160, plane, sortie);
}
function drawMinimap(ctx, x, y, size, plane, sortie) {
  panel(ctx, x, y, size, size);
  const map = (wx, wz) => [x + size / 2 + wx / 55, y + size - 14 - (wz + 700) / 72];
  ctx.strokeStyle = '#f4f6f7'; ctx.lineWidth = 4;
  let [rx, ry] = map(0, -450); ctx.beginPath(); ctx.moveTo(rx, ry);
  [rx, ry] = map(0, 450); ctx.lineTo(rx, ry); ctx.stroke();
  RINGS.forEach((ring, i) => {
    const [px, py] = map(ring.x, ring.z);
    ctx.beginPath(); ctx.arc(px, py, i === sortie.ring ? 7 : 4.5, 0, 7);
    ctx.strokeStyle = i < sortie.ring ? '#7dff9a' : i === sortie.ring ? '#ffe45e' : '#ffb52e';
    ctx.lineWidth = 2.5; ctx.stroke();
  });
  const [px, py] = map(plane.x, plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(plane.heading);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.fill();
  ctx.restore();
  text(ctx, 'MAP · N ↑', x + size / 2, y + 14, 11, '#9fd8e8');
}
export function drawTitle(ctx, w, h) {
  ctx.fillStyle = 'rgba(6,18,30,0.42)'; ctx.fillRect(0, 0, w, h);
  text(ctx, 'SKYWARD RINGS', w / 2, h * 0.2, Math.min(84, w * 0.07), '#fff7d6');
  text(ctx, 'Dawn Patrol Flight — thread the rings, mind the fuel, land her gentle.', w / 2, h * 0.2 + 62, 21, COLORS.hud);
  const bw = Math.min(680, w * 0.86);
  panel(ctx, w / 2 - bw / 2, h * 0.42, bw, 238);
  MISSIONS.forEach((m, i) => {
    text(ctx, m.name, w / 2 - bw / 2 + 28, h * 0.42 + 38 + i * 34, 17, '#ffe45e', 'left');
    text(ctx, m.goal, w / 2 - bw / 2 + 230, h * 0.42 + 38 + i * 34, 15, '#e8f6fb', 'left', false);
  });
  CONTROLS.forEach((line, i) => text(ctx, line, w / 2, h * 0.42 + 152 + i * 24, 15, '#bfe9f5', 'center', false));
  text(ctx, 'Press ENTER or click to take off', w / 2, h * 0.42 + 272, 24, '#7dff9a');
}
export function drawEnd(ctx, w, h, title, lines, color = '#ffe45e') {
  ctx.fillStyle = 'rgba(6,18,30,0.5)'; ctx.fillRect(0, 0, w, h);
  text(ctx, title, w / 2, h * 0.3, 58, color);
  lines.forEach((line, i) => text(ctx, line, w / 2, h * 0.3 + 66 + i * 34, 21, '#eef9fd', 'center', i === 0));
  text(ctx, 'Press R for a new sortie', w / 2, h * 0.3 + 66 + lines.length * 34 + 26, 20, '#7dff9a');
}
