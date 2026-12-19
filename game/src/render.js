// Chase/cockpit rendering: dawn sky, projected terrain, runway, rings, aircraft.
import { COLORS, WORLD } from './config.js';
import { terrainHeight, groundKind, RINGS } from './world.js';

export function makeCamera(plane, view) {
  const back = view === 'cockpit' ? 0 : 42, up = view === 'cockpit' ? 3 : 13;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + up,
    z: plane.z - Math.cos(plane.heading) * back,
    heading: plane.heading, pitch: plane.pitch, roll: plane.roll,
  };
}
export function projector(cam, w, h) {
  const focal = h * 1.05, cx = w / 2, horizon = h * (0.46 + cam.pitch * 0.55);
  const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
  const cosR = Math.cos(-cam.roll * 0.72), sinR = Math.sin(-cam.roll * 0.72);
  return (x, y, z) => {
    const dx = x - cam.x, dz = z - cam.z;
    const fwd = dx * sinH + dz * cosH;
    if (fwd < 6) return null;
    const right = dx * cosH - dz * sinH;
    let sx = right / fwd * focal, sy = -(y - cam.y) / fwd * focal;
    const rx = sx * cosR - sy * sinR, ry = sx * sinR + sy * cosR;
    return { x: cx + rx, y: horizon + ry, fwd, scale: focal / fwd };
  };
}
function poly(ctx, pts, fill) {
  if (pts.some((p) => !p)) return;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) * f), g = Math.min(255, (n >> 8 & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}
export function drawSky(ctx, w, h, plane) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  g.addColorStop(0, COLORS.skyTop); g.addColorStop(0.55, COLORS.skyMid); g.addColorStop(1, COLORS.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const sunX = w * 0.78 - Math.sin(plane.heading) * w * 0.25, sunY = h * 0.2 + plane.pitch * h * 0.3;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.42);
  glow.addColorStop(0, 'rgba(255,243,196,0.95)'); glow.addColorStop(0.12, 'rgba(255,214,140,0.55)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = COLORS.sun; ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.035, 0, 7); ctx.fill();
}
export function drawTerrain(ctx, w, h, plane, project) {
  const sinH = Math.sin(plane.heading), cosH = Math.cos(plane.heading);
  const rows = [];
  for (let d = -120; d < 6800; d = d < 500 ? d + 55 : d * 1.16 + 40) rows.push(d);
  const cols = 35, grid = [];
  for (const d of rows) {
    const row = [], half = Math.abs(d) * 1.15 + 260;
    for (let i = 0; i < cols; i++) {
      const lat = (i / (cols - 1) - 0.5) * 2 * half;
      const x = plane.x + sinH * d + cosH * lat;
      const z = plane.z + cosH * d - sinH * lat;
      const y = terrainHeight(x, z);
      row.push({ p: project(x, y, z), x, z, y });
    }
    grid.push(row);
  }
  for (let r = grid.length - 2; r >= 0; r--) {
    for (let c = 0; c < cols - 1; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d2 = grid[r + 1][c + 1], e = grid[r + 1][c];
      if (!a.p || !b.p || !d2.p || !e.p) continue;
      const kind = groundKind((a.x + d2.x) / 2, (a.z + d2.z) / 2);
      const fog = Math.min(0.55, a.p.fwd / 9000);
      const lift = 0.82 + Math.min(0.45, Math.max(0, a.y) / 260);
      ctx.globalAlpha = 1;
      poly(ctx, [a.p, b.p, d2.p, e.p], shade(COLORS[kind], lift));
      if (fog > 0.04) { ctx.globalAlpha = fog; poly(ctx, [a.p, b.p, d2.p, e.p], COLORS.horizon); ctx.globalAlpha = 1; }
    }
  }
}
export function drawRunway(ctx, project) {
  const r = WORLD.runway, hw = r.width / 2, hl = r.length / 2;
  const c = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([x, z]) => project(x, 0.4, z));
  poly(ctx, c, COLORS.runway);
  ctx.strokeStyle = '#f4f6f7'; ctx.lineWidth = 2;
  for (let z = -hl + 50; z < hl - 40; z += 90) {
    const a = project(0, 0.7, z), b = project(0, 0.7, z + 42);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (const sx of [-hw + 3, hw - 3]) {
    const a = project(sx, 0.7, -hl), b = project(sx, 0.7, hl);
    if (a && b) { ctx.strokeStyle = '#ffd75e'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // Threshold bars and runway number, readable on final approach.
  for (let i = -3; i <= 3; i++) {
    const a = project(i * 5.4, 0.8, -hl + 18), b = project(i * 5.4, 0.8, -hl + 78);
    if (a && b) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, a.scale * 2.4); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  const num = project(0, 1, -hl + 150);
  if (num && num.fwd < 2600) {
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(10, num.scale * 26)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText('36', num.x, num.y);
  }
  // Hangars and tower beside the strip.
  for (const [x, z, ww, hh, col] of [[-150, -180, 90, 26, '#7a4a3a'], [-165, 60, 110, 30, '#5d6d7a'], [150, -60, 70, 22, '#8a6a44'], [135, 190, 26, 58, '#d8dee2']]) {
    const base = [[x - ww / 2, z - 30], [x + ww / 2, z - 30], [x + ww / 2, z + 30], [x - ww / 2, z + 30]];
    const top = base.map(([bx, bz]) => project(bx, hh, bz));
    const bot = base.map(([bx, bz]) => project(bx, 0, bz));
    poly(ctx, top, shade(col, 1.18));
    poly(ctx, [bot[1], bot[2], top[2], top[1]], col);
    poly(ctx, [bot[0], bot[1], top[1], top[0]], shade(col, 0.78));
  }
}
export function drawTreesClouds(ctx, project, trees, clouds, plane) {
  const visible = trees.map((t) => ({ t, p: project(t.x, terrainHeight(t.x, t.z), t.z) }))
    .filter((v) => v.p && v.p.fwd < 3200).sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { t, p } of visible) {
    const s = Math.max(1.5, p.scale * t.h);
    ctx.fillStyle = t.tone > 0.5 ? '#2f6b3a' : '#3d7d43';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x - s * 0.34, p.y); ctx.lineTo(p.x + s * 0.34, p.y); ctx.fill();
    ctx.fillStyle = '#5a4030'; ctx.fillRect(p.x - s * 0.04, p.y - s * 0.12, s * 0.08, s * 0.12);
  }
  for (const c of clouds) {
    const p = project(c.x, c.y, c.z);
    if (!p || p.fwd > 9000) continue;
    const r = Math.max(8, p.scale * c.r);
    ctx.fillStyle = 'rgba(255,250,240,0.78)';
    for (const [ox, oy, rr] of [[0, 0, 1], [-0.7, 0.12, 0.66], [0.72, 0.1, 0.72], [0.1, -0.28, 0.62]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * r, p.y + oy * r * 0.4, r * rr, r * rr * 0.34, 0, 0, 7); ctx.fill();
    }
  }
}
export function drawRings(ctx, project, sortie, time) {
  RINGS.forEach((ring, i) => {
    if (i < sortie.ring) return;
    const p = project(ring.x, ring.y, ring.z);
    if (!p || p.fwd > 8000) return;
    const next = i === sortie.ring;
    const r = Math.max(5, p.scale * WORLD.ringRadius);
    if (next) {
      const foot = project(ring.x, terrainHeight(ring.x, ring.z), ring.z);
      if (foot) {
        const g = ctx.createLinearGradient(p.x, p.y, foot.x, foot.y);
        g.addColorStop(0, 'rgba(255,228,94,0.55)'); g.addColorStop(1, 'rgba(255,228,94,0)');
        ctx.strokeStyle = g; ctx.lineWidth = Math.max(2, r * 0.16);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(foot.x, foot.y); ctx.stroke();
      }
    }
    ctx.strokeStyle = next ? COLORS.ringNext : 'rgba(255,181,46,0.75)';
    ctx.lineWidth = Math.max(2, r * 0.11);
    ctx.shadowColor = COLORS.ring; ctx.shadowBlur = next ? 18 + Math.sin(time * 5) * 6 : 6;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff7d6'; ctx.font = `bold ${Math.max(11, r * 0.5)}px system-ui`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), p.x, p.y - r - Math.max(8, r * 0.32));
  });
}
export function drawAircraft(ctx, w, h, plane, time) {
  const cx = w / 2, cy = h * 0.64 + plane.pitch * h * 0.05, s = Math.min(w, h) / 620;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(plane.roll * 0.78); ctx.scale(s, s);
  // Propeller blur and spinner, ahead of the cowling.
  ctx.fillStyle = 'rgba(30,40,50,0.28)';
  ctx.beginPath(); ctx.ellipse(0, -118, 86, 15, time * 2 % 0.6 - 0.3, 0, 7); ctx.fill();
  // Wings with dawn-orange tips and navigation lights.
  const wing = (dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 18, -6); ctx.lineTo(dir * 238, 34); ctx.lineTo(dir * 252, 58);
    ctx.lineTo(dir * 30, 44); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, dir * 250, 0);
    g.addColorStop(0, '#e8eef2'); g.addColorStop(0.78, '#b9c9d4'); g.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#5d7484'; ctx.lineWidth = 2; ctx.stroke();
  };
  wing(-1); wing(1);
  ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.arc(-248, 48, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#2ee66b'; ctx.beginPath(); ctx.arc(248, 48, 7, 0, 7); ctx.fill();
  // Tailplane and fin.
  ctx.fillStyle = '#c7d5de';
  ctx.beginPath(); ctx.moveTo(-96, 128); ctx.lineTo(96, 128); ctx.lineTo(74, 150); ctx.lineTo(-74, 150); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-7, 92); ctx.lineTo(9, 92); ctx.lineTo(16, 152); ctx.lineTo(-14, 152); ctx.fill();
  ctx.fillStyle = '#ff7a3c'; ctx.fillRect(-14, 138, 30, 14);
  // Fuselage, canopy glass and lit instrument glow through it.
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#8fa9ba'); body.addColorStop(0.45, '#f2f6f8'); body.addColorStop(1, '#7d97a9');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -132); ctx.quadraticCurveTo(34, -104, 30, -30);
  ctx.quadraticCurveTo(26, 70, 13, 148); ctx.lineTo(-13, 148);
  ctx.quadraticCurveTo(-26, 70, -30, -30); ctx.quadraticCurveTo(-34, -104, 0, -132); ctx.fill();
  ctx.strokeStyle = '#5d7484'; ctx.stroke();
  ctx.fillStyle = '#17394f';
  ctx.beginPath(); ctx.ellipse(0, -34, 21, 48, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(140,220,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, -52, 9, 28, -0.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#7dff9a'; ctx.fillRect(-13, 2, 26, 5);
  ctx.fillStyle = '#ffb52e'; ctx.fillRect(-13, 10, 18, 4);
  // Cowling stripes and spinner.
  ctx.fillStyle = '#ff7a3c'; ctx.fillRect(-27, -96, 54, 12);
  ctx.fillStyle = '#263746'; ctx.beginPath(); ctx.arc(0, -126, 13, 0, 7); ctx.fill();
  ctx.restore();
}
