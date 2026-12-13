// Unit figures: every class drawn from shapes with a silhouette you can
// name at a glance — tall spear and conical hat, bow arc, glowing lantern
// pole, whirling sling, tower shield; tusked boar, flapping mist bat,
// bramble wolf, warty mire toad, and the horned buffalo spirit.

import { BOARD_X, BOARD_Y, COLORS, TILE, font } from './config.js';
import { roundedRect } from './render-board.js';
import { statusList } from './units.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWardenBody(ctx, cls, f) {
  // Robe: a tapered trapezoid with a sash.
  ctx.fillStyle = cls.robe;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-7, -26);
  ctx.quadraticCurveTo(0, -30, 7, -26);
  ctx.lineTo(11, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(2, -28);
  ctx.lineTo(7, -26);
  ctx.lineTo(11, 0);
  ctx.lineTo(4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cls.trim;
  ctx.fillRect(-8, -15, 16, 3.4); // sash
  // Head.
  ctx.fillStyle = cls.skin;
  ellipse(ctx, 0, -33, 6.4, 6.8);
  // Eyes look toward facing.
  ctx.fillStyle = '#20242e';
  ellipse(ctx, f * 2.4 - 2.2, -33.5, 1.05, 1.4);
  ellipse(ctx, f * 2.4 + 2.2, -33.5, 1.05, 1.4);
}

function drawSpearWarden(ctx, cls, f) {
  drawWardenBody(ctx, cls, f);
  // Conical straw hat.
  ctx.fillStyle = cls.hat;
  ctx.beginPath();
  ctx.moveTo(-12, -37);
  ctx.lineTo(0, -47);
  ctx.lineTo(12, -37);
  ctx.quadraticCurveTo(0, -33.5, -12, -37);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,30,0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-8, -38.5);
  ctx.quadraticCurveTo(0, -35.5, 8, -38.5);
  ctx.stroke();
  // Tall spear held upright, steel leaf tip, red tassel.
  const sx = f * 13;
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, 0);
  ctx.lineTo(sx + f * 2, -52);
  ctx.stroke();
  ctx.fillStyle = '#dfe8f2';
  ctx.beginPath();
  ctx.moveTo(sx + f * 2, -62);
  ctx.lineTo(sx + f * 2 - 3.4, -50);
  ctx.lineTo(sx + f * 2 + 3.4, -50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c93b4a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sx + f * 2, -50);
  ctx.quadraticCurveTo(sx + f * 6, -44, sx + f * 4, -38);
  ctx.stroke();
  // Arm to the shaft.
  ctx.strokeStyle = cls.robe;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(f * 5, -24);
  ctx.lineTo(sx, -28);
  ctx.stroke();
}

function drawBowKeeper(ctx, cls, f) {
  drawWardenBody(ctx, cls, f);
  // Hood + headband.
  ctx.fillStyle = cls.hat;
  ctx.beginPath();
  ctx.arc(0, -34, 8, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(0, -28, -8, -34);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-6.6, -38.5, 13.2, 2.6);
  // Quiver on the back.
  ctx.save();
  ctx.rotate(f * 0.35);
  ctx.fillStyle = '#7a5a36';
  roundedRect(ctx, -f * 11 - 3, -34, 6, 17, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 1.6;
  for (const dx of [-1.6, 1.6]) {
    ctx.beginPath();
    ctx.moveTo(-f * 11 + dx, -34);
    ctx.lineTo(-f * 11 + dx, -40);
    ctx.stroke();
  }
  ctx.restore();
  // Long bow arc with string and nocked arrow.
  const bx = f * 14;
  ctx.strokeStyle = '#8a5f30';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(bx - f * 9, -27, 21, f > 0 ? -1.15 : Math.PI - 1.15 + 2.3, f > 0 ? 1.15 : Math.PI + 1.15, f < 0);
  ctx.stroke();
  const topX = bx - f * 9 + Math.cos(f > 0 ? -1.15 : Math.PI + 1.15) * 21;
  const botX = bx - f * 9 + Math.cos(f > 0 ? 1.15 : Math.PI - 1.15) * 21;
  ctx.strokeStyle = 'rgba(240,240,230,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(topX, -27 - 19);
  ctx.lineTo(bx - f * 4, -27);
  ctx.lineTo(botX, -27 + 19);
  ctx.stroke();
  ctx.strokeStyle = '#d9c9a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx - f * 4, -27);
  ctx.lineTo(bx + f * 9, -27);
  ctx.stroke();
  ctx.fillStyle = '#dfe8f2';
  ctx.beginPath();
  ctx.moveTo(bx + f * 13, -27);
  ctx.lineTo(bx + f * 8, -29.6);
  ctx.lineTo(bx + f * 8, -24.4);
  ctx.closePath();
  ctx.fill();
}

function drawLanternBearer(ctx, cls, f, time) {
  drawWardenBody(ctx, cls, f);
  // Violet hood with gold trim.
  ctx.fillStyle = cls.hat;
  ctx.beginPath();
  ctx.arc(0, -33.5, 8.4, Math.PI * 0.9, Math.PI * 2.1);
  ctx.quadraticCurveTo(0, -27, -8.4, -33.5);
  ctx.fill();
  ctx.strokeStyle = cls.trim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -33.5, 8.4, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // Pole over the shoulder, lantern swinging at its end.
  const swing = Math.sin(time * 2.2) * 2.2;
  ctx.strokeStyle = '#6e5230';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-f * 8, -14);
  ctx.lineTo(f * 15, -46);
  ctx.stroke();
  const lx = f * 15 + swing * 0.4;
  const ly = -38 + Math.abs(swing) * 0.3;
  ctx.strokeStyle = '#6e5230';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(f * 15, -46);
  ctx.lineTo(lx, ly - 8);
  ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
  glow.addColorStop(0, 'rgba(255,205,110,0.75)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ellipse(ctx, lx, ly, 26, 26);
  const body = ctx.createRadialGradient(lx, ly, 1, lx, ly, 9);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(1, '#e07f2e');
  ctx.fillStyle = body;
  ellipse(ctx, lx, ly, 7.4, 8.8);
  ctx.fillStyle = '#7a2e2e';
  ctx.fillRect(lx - 3.6, ly - 10.4, 7.2, 3);
  ctx.fillRect(lx - 3.6, ly + 7.6, 7.2, 3);
}

function drawSlinger(ctx, cls, f, time) {
  drawWardenBody(ctx, cls, f);
  // Flat cap and scarf tail.
  ctx.fillStyle = cls.hat;
  ctx.beginPath();
  ctx.arc(0, -36, 7.4, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(f > 0 ? 0 : -11, -37.4, 11, 2.6);
  ctx.strokeStyle = '#f2ecd9';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-f * 4, -27);
  ctx.quadraticCurveTo(-f * 12, -24 + Math.sin(time * 3) * 1.6, -f * 15, -18);
  ctx.stroke();
  // Sling whirling overhead: two cords and the stone.
  const hx = f * 8;
  const hy = -38;
  const a = time * 6.5;
  const sx = hx + Math.cos(a) * 13;
  const sy = hy + Math.sin(a) * 6.5;
  ctx.strokeStyle = cls.robe;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(f * 5, -25);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,210,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.fillStyle = '#9aa4b5';
  ellipse(ctx, sx, sy, 3.6, 3.2);
  // Stone pouch at the belt.
  ctx.fillStyle = '#7a5a36';
  ellipse(ctx, -f * 8, -11, 4.6, 5.4);
}

function drawShieldBearer(ctx, cls, f) {
  drawWardenBody(ctx, cls, f);
  // Kettle helm.
  ctx.fillStyle = '#8d97ad';
  ctx.beginPath();
  ctx.arc(0, -35, 7.6, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -36.4, 20, 2.8);
  ctx.fillStyle = cls.trim;
  ellipse(ctx, 0, -43.4, 2, 2);
  // Tower shield planted in front, lantern-sun emblem.
  const sx = f * 12;
  const grad = ctx.createLinearGradient(sx - 10, -40, sx + 10, 0);
  grad.addColorStop(0, '#5a7ab5');
  grad.addColorStop(1, '#33497a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(sx - 10, -40);
  ctx.lineTo(sx + 10, -40);
  ctx.lineTo(sx + 10, -12);
  ctx.quadraticCurveTo(sx + 10, -2, sx, 1);
  ctx.quadraticCurveTo(sx - 10, -2, sx - 10, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c8d6f2';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ellipse(ctx, sx, -27, 5.4, 6.4);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 7, -27 + Math.sin(a) * 8);
    ctx.lineTo(sx + Math.cos(a) * 9.4, -27 + Math.sin(a) * 10.4);
    ctx.stroke();
  }
  // Short mace peeking over the shield.
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-f * 7, -20);
  ctx.lineTo(-f * 13, -34);
  ctx.stroke();
  ctx.fillStyle = '#aab6cc';
  ellipse(ctx, -f * 13.6, -36, 4, 4.6);
}

function drawBoar(ctx, cls, f) {
  // Legs.
  ctx.fillStyle = '#4a3226';
  for (const dx of [-11, -4, 6, 12]) ctx.fillRect(dx - 2, -9, 4, 9);
  // Bristled body.
  const grad = ctx.createLinearGradient(0, -30, 0, -6);
  grad.addColorStop(0, '#7d5741');
  grad.addColorStop(1, '#54382a');
  ctx.fillStyle = grad;
  ellipse(ctx, 0, -17, 19, 12.5);
  ctx.strokeStyle = '#3c281c';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = -14 + i * 4.4;
    ctx.beginPath();
    ctx.moveTo(bx, -27 + Math.abs(i - 3) * 1.1);
    ctx.lineTo(bx - 2, -34 + Math.abs(i - 3) * 1.4);
    ctx.stroke();
  }
  // Head, snout, tusks, angry eye.
  ctx.fillStyle = '#6e4a36';
  ellipse(ctx, f * 17, -16, 9, 8);
  ctx.fillStyle = '#a87a5e';
  ellipse(ctx, f * 24, -13, 4.6, 4);
  ctx.fillStyle = '#3c281c';
  ellipse(ctx, f * 25.4, -13.6, 1.1, 1.5);
  ctx.strokeStyle = '#f2e8d0';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(f * 21, -9);
  ctx.quadraticCurveTo(f * 27, -10, f * 27, -17);
  ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  ellipse(ctx, f * 16, -19, 1.8, 1.8);
  ctx.strokeStyle = '#3c281c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(f * 12, -23);
  ctx.lineTo(f * 19, -21);
  ctx.stroke();
  // Curly tail.
  ctx.strokeStyle = '#54382a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-f * 20, -22, 3.4, 0, Math.PI * 1.6);
  ctx.stroke();
}

function drawBat(ctx, cls, f, time) {
  const flap = Math.sin(time * 9) * 9;
  // Membranous wings.
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(96,78,150,0.92)';
    ctx.beginPath();
    ctx.moveTo(side * 4, -26);
    ctx.quadraticCurveTo(side * 20, -38 - flap, side * 27, -30 - flap);
    ctx.quadraticCurveTo(side * 21, -24 - flap * 0.5, side * 19, -18);
    ctx.quadraticCurveTo(side * 13, -22, side * 11, -15);
    ctx.quadraticCurveTo(side * 6, -19, side * 4, -16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(50,38,80,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(side * 4, -26);
    ctx.quadraticCurveTo(side * 16, -34 - flap, side * 27, -30 - flap);
    ctx.stroke();
  }
  // Fuzzy body, ears, fangs.
  ctx.fillStyle = cls.robe;
  ellipse(ctx, 0, -21, 8.4, 10.5);
  ctx.fillStyle = '#8a76c2';
  ellipse(ctx, 0, -16, 5, 6.4);
  ctx.fillStyle = cls.robe;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3, -30);
    ctx.lineTo(side * 6.4, -39);
    ctx.lineTo(side * 8, -29);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffd9ec';
  ellipse(ctx, -3, -24.5, 1.7, 2.1);
  ellipse(ctx, 3, -24.5, 1.7, 2.1);
  ctx.fillStyle = '#20242e';
  ellipse(ctx, -3 + f * 0.7, -24.5, 0.85, 1.2);
  ellipse(ctx, 3 + f * 0.7, -24.5, 0.85, 1.2);
  ctx.fillStyle = '#ffffff';
  for (const dx of [-2.6, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(dx - 1.1, -19.4);
    ctx.lineTo(dx + 1.1, -19.4);
    ctx.lineTo(dx, -15.8);
    ctx.closePath();
    ctx.fill();
  }
  // Little feet.
  ctx.strokeStyle = '#32264a';
  ctx.lineWidth = 2;
  for (const dx of [-3.4, 3.4]) {
    ctx.beginPath();
    ctx.moveTo(dx, -11);
    ctx.lineTo(dx, -6);
    ctx.stroke();
  }
}

function drawWolf(ctx, cls, f) {
  ctx.fillStyle = '#38422f';
  for (const dx of [-12, -5, 6, 12]) ctx.fillRect(dx - 1.8, -11, 3.6, 11);
  const grad = ctx.createLinearGradient(0, -30, 0, -8);
  grad.addColorStop(0, '#67755c');
  grad.addColorStop(1, '#45523e');
  ctx.fillStyle = grad;
  ellipse(ctx, 0, -18, 18, 10.5);
  // Bramble spikes along the spine.
  ctx.strokeStyle = '#2e3a28';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = -13 + i * 5;
    ctx.beginPath();
    ctx.moveTo(bx, -26 + Math.abs(i - 2.5));
    ctx.lineTo(bx - 3.4, -33 + Math.abs(i - 2.5) * 1.2);
    ctx.stroke();
    ctx.fillStyle = '#7a4a5e';
    ellipse(ctx, bx - 3.4, -33 + Math.abs(i - 2.5) * 1.2, 1.5, 1.5);
  }
  // Head with ears and long snout.
  ctx.fillStyle = '#57664c';
  ellipse(ctx, f * 16, -22, 8, 7);
  for (const dx of [-3.4, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(f * 16 + dx - 2.4, -27);
    ctx.lineTo(f * 16 + dx, -35);
    ctx.lineTo(f * 16 + dx + 2.8, -27);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#6e7f60';
  ctx.beginPath();
  ctx.moveTo(f * 20, -25);
  ctx.lineTo(f * 29, -20.5);
  ctx.lineTo(f * 20, -16.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#20242e';
  ellipse(ctx, f * 28, -20.6, 1.9, 1.6);
  ctx.fillStyle = '#ffd76a';
  ellipse(ctx, f * 17.5, -23.5, 1.7, 1.7);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(f * 24, -17.6);
  ctx.lineTo(f * 26, -17.8);
  ctx.lineTo(f * 25, -14.6);
  ctx.closePath();
  ctx.fill();
  // Bushy tail.
  ctx.strokeStyle = '#45523e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-f * 16, -20);
  ctx.quadraticCurveTo(-f * 25, -24, -f * 26, -15);
  ctx.stroke();
}

function drawToad(ctx, cls, f, time) {
  const breathe = Math.sin(time * 2.4) * 0.8;
  // Squat warty body.
  const grad = ctx.createLinearGradient(0, -30, 0, 0);
  grad.addColorStop(0, '#71954c');
  grad.addColorStop(1, '#4c6e32');
  ctx.fillStyle = grad;
  ellipse(ctx, 0, -13 + breathe * 0.3, 18, 13.5);
  ctx.fillStyle = '#cfe0a0';
  ellipse(ctx, f * 3, -8, 10.5, 7.6);
  // Warts.
  ctx.fillStyle = 'rgba(64,90,38,0.85)';
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    ellipse(ctx, Math.cos(a) * 12, -19 + Math.sin(a) * 5.5, 2.2, 1.8);
  }
  // Stalk eyes.
  for (const dx of [-7.5, 7.5]) {
    ctx.strokeStyle = '#4c6e32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(dx, -23);
    ctx.lineTo(dx, -29);
    ctx.stroke();
    ctx.fillStyle = '#f4e28a';
    ellipse(ctx, dx, -31, 4.4, 4.4);
    ctx.fillStyle = '#20242e';
    ellipse(ctx, dx + f * 1.4, -31, 2, 2.6);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, dx + f * 1.4 - 0.8, -32.4, 0.8, 0.8);
  }
  // Wide mouth with a venom drip.
  ctx.strokeStyle = '#33491f';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(f * 2, -16, 9, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.fillStyle = '#9ee86a';
  ellipse(ctx, f * 10, -11.5 + Math.sin(time * 3) * 0.7, 1.7, 2.6);
  // Splayed feet.
  ctx.fillStyle = '#4c6e32';
  ellipse(ctx, -15, -2.4, 6.4, 3);
  ellipse(ctx, 15, -2.4, 6.4, 3);
}

function drawBuffalo(ctx, cls, f, time) {
  // Spirit wisps curling off the hide.
  ctx.strokeStyle = 'rgba(170,190,255,0.45)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const wx = -16 + i * 14;
    const wob = Math.sin(time * 2 + i * 2.1) * 3;
    ctx.beginPath();
    ctx.moveTo(wx, -34);
    ctx.quadraticCurveTo(wx + wob, -44, wx - wob, -52);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a2440';
  for (const dx of [-15, -6, 8, 16]) ctx.fillRect(dx - 3, -13, 6, 13);
  const grad = ctx.createLinearGradient(0, -42, 0, -8);
  grad.addColorStop(0, '#554b78');
  grad.addColorStop(1, '#38304f');
  ctx.fillStyle = grad;
  ellipse(ctx, 0, -24, 25, 17);
  // Shaggy shoulder hump.
  ctx.fillStyle = '#463d63';
  ellipse(ctx, f * 11, -36, 14, 10);
  ctx.strokeStyle = 'rgba(30,25,48,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const bx = f * (2 + i * 3.4);
    ctx.beginPath();
    ctx.moveTo(bx, -42 + i * 0.8);
    ctx.lineTo(bx - f * 1.6, -33 + i * 0.8);
    ctx.stroke();
  }
  // Massive head, crescent horns, gold nose ring, burning eyes.
  ctx.fillStyle = '#4a4066';
  ellipse(ctx, f * 24, -24, 11.5, 10.5);
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 4.6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(f * 24 + side * 4, -32);
    ctx.quadraticCurveTo(f * 24 + side * 15, -36, f * 24 + side * 16, -24);
    ctx.stroke();
  }
  ctx.fillStyle = '#6a5f8f';
  ellipse(ctx, f * 31, -18, 6, 5);
  ctx.fillStyle = '#2a2440';
  ellipse(ctx, f * 29.6, -18.6, 1.4, 1.9);
  ellipse(ctx, f * 33.4, -18.6, 1.4, 1.9);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(f * 31.5, -12.5, 4.2, 0.15, Math.PI - 0.15);
  ctx.stroke();
  const eyeGlow = 0.75 + Math.sin(time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,120,80,${eyeGlow})`;
  ellipse(ctx, f * 21, -27, 2.3, 2.3);
  ellipse(ctx, f * 28.5, -27, 2.3, 2.3);
  // Tail with tuft.
  ctx.strokeStyle = '#38304f';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-f * 24, -28);
  ctx.quadraticCurveTo(-f * 30, -18, -f * 28, -8);
  ctx.stroke();
  ctx.fillStyle = '#2a2440';
  ellipse(ctx, -f * 28, -6.4, 3.4, 4.6);
}

const FIGURE_PAINTERS = {
  spear: drawSpearWarden,
  bow: drawBowKeeper,
  lantern: drawLanternBearer,
  slinger: drawSlinger,
  shield: drawShieldBearer,
  boar: drawBoar,
  bat: drawBat,
  wolf: drawWolf,
  toad: drawToad,
  buffalo: drawBuffalo,
};

// Draw a class figure standing on ground point (cx, groundY). Used on the
// board, in the initiative bar and on unit cards.
export function drawFigure(ctx, classId, cls, cx, groundY, scale, facing, time) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);
  const painter = FIGURE_PAINTERS[classId];
  if (painter) painter(ctx, cls, facing || 1, time || 0);
  ctx.restore();
}

function drawHpBar(ctx, unit, cx, topY, width) {
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(8,12,22,0.85)';
  roundedRect(ctx, cx - width / 2 - 1.5, topY - 1.5, width + 3, 9, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundedRect(ctx, cx - width / 2, topY, width, 6, 3);
  ctx.fill();
  const color = unit.team === 'enemy'
    ? COLORS.enemyHp
    : (frac > 0.55 ? COLORS.hpGood : frac > 0.28 ? COLORS.hpMid : COLORS.hpLow);
  if (frac > 0) {
    ctx.fillStyle = color;
    roundedRect(ctx, cx - width / 2, topY, width * frac, 6, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = font(10, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.ceil(unit.hp)}`, cx, topY + 3.2);
  ctx.textBaseline = 'alphabetic';
}

// Full board unit: shadow, team ring, figure with idle bob and lunge,
// HP bar, status pips, boss name plate.
export function drawUnit(ctx, unit, time) {
  const cx = BOARD_X + unit.px * TILE + TILE / 2;
  const groundY = BOARD_Y + unit.py * TILE + TILE - 9;
  const isBoss = !!unit.cls.boss;
  const scale = isBoss ? 1.18 : 0.94;
  const bob = unit.flying
    ? Math.sin(time * 5 + unit.bobSeed) * 3.4 - 7
    : Math.sin(time * 2.4 + unit.bobSeed) * 1.5;

  // Shadow + team ring.
  ctx.fillStyle = 'rgba(6,12,10,0.42)';
  ellipse(ctx, cx, groundY + 2, isBoss ? 30 : 21, 6.4);
  ctx.strokeStyle = unit.team === 'player' ? COLORS.playerRing : COLORS.enemyRing;
  ctx.lineWidth = 2.6;
  ctx.globalAlpha = unit.acted && unit.team === 'player' ? 0.45 : 0.95;
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 2, isBoss ? 29 : 20.5, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Lunge toward the facing during a strike.
  const lungeX = Math.sin(Math.min(1, unit.lunge) * Math.PI) * unit.facing * 13;
  ctx.save();
  if (unit.acted && unit.team === 'player') ctx.globalAlpha = 0.62;
  if (unit.status.stun > 0) ctx.translate(Math.sin(time * 9) * 1.6, 0);
  drawFigure(ctx, unit.classId, unit.cls, cx + lungeX, groundY + bob, scale, unit.facing, time + unit.bobSeed);
  ctx.restore();

  // Hit flash.
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash * 2.4);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, cx, groundY - 24 * scale, 20 * scale, 26 * scale);
    ctx.globalAlpha = 1;
  }

  // Status pips above the HP bar.
  const statuses = statusList(unit);
  const barW = isBoss ? 58 : 42;
  const barY = groundY - (isBoss ? 84 : 70) + bob * 0.4;
  if (statuses.length > 0) {
    const totalW = statuses.length * 15;
    statuses.forEach((s, i) => {
      const px = cx - totalW / 2 + i * 15 + 7;
      ctx.fillStyle = 'rgba(8,12,22,0.85)';
      ellipse(ctx, px, barY - 9, 6.6, 6.6);
      ctx.fillStyle = s.color;
      ctx.font = font(9, 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label[0], px, barY - 8.6);
      ctx.textBaseline = 'alphabetic';
    });
  }
  drawHpBar(ctx, unit, cx, barY, barW);

  if (isBoss) {
    ctx.font = font(12.5, 900);
    ctx.textAlign = 'center';
    const label = 'OLD BUFFALO SPIRIT';
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(24,16,40,0.88)';
    roundedRect(ctx, cx - w / 2, barY - 34, w, 17, 5);
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.4;
    roundedRect(ctx, cx - w / 2, barY - 34, w, 17, 5);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(label, cx, barY - 21.5);
  }
  if (unit.acted && unit.team === 'player') {
    ctx.fillStyle = 'rgba(220,230,255,0.95)';
    ctx.font = font(11, 900);
    ctx.textAlign = 'center';
    ctx.fillText('✓', cx + 24, barY + 8);
  }
}
