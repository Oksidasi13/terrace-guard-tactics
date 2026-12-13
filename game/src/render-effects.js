// Transient effects: damage numbers that explain themselves, hit sparks,
// heal motes, arcing projectiles, phase banners, fireflies and the night
// sky behind the board. All state lives in one Effects object main.js owns.

import { COLORS, VIEW_H, VIEW_W, font } from './config.js';
import { roundedRect } from './render-board.js';
import { tileHash } from './rng.js';

export function createEffects() {
  return {
    particles: [],
    floaters: [],
    projectiles: [],
    banner: null, // {text, sub, t, dur, color}
    shake: 0,
    flash: 0, // full-screen flash alpha (flare)
    flashColor: '255,240,200',
  };
}

export function spawnParticles(fx, x, y, { count = 12, color = '#ffd76a', speed = 130, life = 0.55, size = 3, gravity = 260, spread = Math.PI * 2, angle = -Math.PI / 2 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const v = speed * (0.35 + Math.random() * 0.85);
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      t: 0, life: life * (0.6 + Math.random() * 0.7),
      size: size * (0.6 + Math.random() * 0.8),
      color, gravity,
    });
  }
}

export function spawnFloater(fx, x, y, text, { color = '#ffffff', size = 21, life = 1.25 } = {}) {
  fx.floaters.push({ x, y, text, color, size, t: 0, life });
}

export function spawnProjectile(fx, from, to, { kind = 'arrow', dur = 0.34, onArrive = null } = {}) {
  fx.projectiles.push({ from, to, kind, t: 0, dur, onArrive });
}

export function showBanner(fx, text, sub, color) {
  fx.banner = { text, sub, color: color || COLORS.gold, t: 0, dur: 1.5 };
}

export function updateEffects(fx, dt) {
  for (const p of fx.particles) {
    p.t += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  fx.particles = fx.particles.filter((p) => p.t < p.life);
  for (const f of fx.floaters) {
    f.t += dt;
    f.y -= 34 * dt;
  }
  fx.floaters = fx.floaters.filter((f) => f.t < f.life);
  const arrived = [];
  for (const pr of fx.projectiles) {
    pr.t += dt;
    if (pr.t >= pr.dur) arrived.push(pr);
  }
  fx.projectiles = fx.projectiles.filter((pr) => pr.t < pr.dur);
  for (const pr of arrived) if (pr.onArrive) pr.onArrive();
  if (fx.banner) {
    fx.banner.t += dt;
    if (fx.banner.t >= fx.banner.dur) fx.banner = null;
  }
  fx.shake = Math.max(0, fx.shake - dt * 26);
  fx.flash = Math.max(0, fx.flash - dt * 2.6);
}

function projectilePos(pr) {
  const k = Math.min(1, pr.t / pr.dur);
  const x = pr.from.x + (pr.to.x - pr.from.x) * k;
  const arc = Math.sin(k * Math.PI) * (pr.kind === 'stone' ? 46 : 30);
  const y = pr.from.y + (pr.to.y - pr.from.y) * k - arc;
  return { x, y, k };
}

export function drawEffects(ctx, fx) {
  for (const pr of fx.projectiles) {
    const { x, y } = projectilePos(pr);
    if (pr.kind === 'arrow') {
      const ahead = projectilePos({ ...pr, t: Math.min(pr.dur, pr.t + 0.03) });
      const ang = Math.atan2(ahead.y - y, ahead.x - x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.strokeStyle = '#e8d9b0';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      ctx.fillStyle = '#f2f6fb';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(7, -3.2);
      ctx.lineTo(7, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c93b4a';
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(-16, -4);
      ctx.lineTo(-15, 0);
      ctx.lineTo(-16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (pr.kind === 'stone') {
      ctx.fillStyle = '#aab4c4';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(x - 1.6, y - 1.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'spit') {
      ctx.fillStyle = '#9ee86a';
      ctx.beginPath();
      ctx.arc(x, y, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220,255,180,0.8)';
      ctx.beginPath();
      ctx.arc(x - 1.8, y - 1.8, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'flareBolt') {
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 20);
      glow.addColorStop(0, 'rgba(255,240,190,0.95)');
      glow.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const p of fx.particles) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const f of fx.floaters) {
    const k = f.t / f.life;
    const alpha = k < 0.12 ? k / 0.12 : 1 - Math.max(0, (k - 0.62) / 0.38);
    const scale = f.t < 0.14 ? 0.7 + (f.t / 0.14) * 0.45 : 1.15 - Math.min(0.15, (f.t - 0.14) * 0.4);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = font(f.size, 900);
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = 'rgba(8,12,22,0.9)';
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(${fx.flashColor},${fx.flash * 0.55})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawBanner(ctx, fx) {
  if (!fx.banner) return;
  const b = fx.banner;
  const k = b.t / b.dur;
  const slide = k < 0.16 ? easeOut(k / 0.16) : k > 0.82 ? 1 - easeOut((k - 0.82) / 0.18) : 1;
  const cx = VIEW_W / 2 - 110;
  const cy = 330;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, slide));
  ctx.translate(cx, cy);
  ctx.scale(0.92 + slide * 0.08, 1);
  ctx.fillStyle = 'rgba(10,16,32,0.82)';
  roundedRect(ctx, -300, -52, 600, 104, 16);
  ctx.fill();
  ctx.strokeStyle = b.color;
  ctx.lineWidth = 2.4;
  roundedRect(ctx, -300, -52, 600, 104, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = font(44, 900);
  ctx.fillStyle = b.color;
  ctx.fillText(b.text, 0, 4);
  if (b.sub) {
    ctx.font = font(17, 700);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(b.sub, 0, 34);
  }
  ctx.restore();
}

function easeOut(k) {
  return 1 - Math.pow(1 - k, 3);
}

// Night sky, moon, distant terrace silhouettes and fireflies behind the UI.
export function drawBackdrop(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a1226');
  grad.addColorStop(0.55, '#12203c');
  grad.addColorStop(1, '#0d1a2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars.
  for (let i = 0; i < 90; i++) {
    const sx = tileHash(i, 7, 3) * VIEW_W;
    const sy = tileHash(i, 11, 5) * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + i * 1.7));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, tileHash(i, 13, 7) * 1.5 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon with halo, top right behind the panel edge.
  const mx = 1218;
  const my = 52;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 90);
  halo.addColorStop(0, 'rgba(240,244,220,0.35)');
  halo.addColorStop(1, 'rgba(240,244,220,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f1dc';
  ctx.beginPath();
  ctx.arc(mx, my, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,195,175,0.55)';
  for (const [dx, dy, r] of [[-9, -6, 5], [7, 4, 6.5], [-3, 11, 4], [11, -11, 3.6]]) {
    ctx.beginPath();
    ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant terrace ridges along the bottom.
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['rgba(18,36,52,0.75)', 'rgba(14,30,44,0.85)', 'rgba(10,24,36,0.95)'][layer];
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W; x += 80) {
      const y = VIEW_H - 26 - layer * 20 - Math.sin(x * 0.006 + layer * 2.2) * 13;
      ctx.lineTo(x, y);
      ctx.lineTo(x + 40, y);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  // Fireflies drifting over the fields.
  for (let i = 0; i < 26; i++) {
    const fx = (tileHash(i, 21, 9) * VIEW_W + Math.sin(time * 0.24 + i * 2.4) * 34 + VIEW_W) % VIEW_W;
    const fy = 130 + tileHash(i, 23, 11) * 540 + Math.cos(time * 0.4 + i * 1.9) * 16;
    const glow = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.6 + i * 2.7));
    ctx.globalAlpha = glow * 0.75;
    ctx.fillStyle = '#ffe89a';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
