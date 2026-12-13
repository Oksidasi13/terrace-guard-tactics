// Board rendering: moonlit terraced fields drawn tile by tile in code —
// paddy water with shimmer, bamboo groves, raised terrace steps, plank
// bridges, glowing lantern posts — then the tactical overlays (move range,
// attack range, boss telegraph, path preview) that never hide the board.

import { BOARD_H, BOARD_W, BOARD_X, BOARD_Y, COLORS, TILE, tileLeft, tileTop } from './config.js';
import { tileHash } from './rng.js';
import { key } from './pathfinding.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { roundedRect };

const GRASS_TONES = ['#3d6b46', '#41734b', '#396542', '#457a50'];
const HILL_TONES = ['#6b8f4e', '#719856', '#648748'];

function drawGrassTile(ctx, col, row, x, y, flowers) {
  const tone = GRASS_TONES[Math.floor(tileHash(col, row, 1) * GRASS_TONES.length)];
  ctx.fillStyle = tone;
  ctx.fillRect(x, y, TILE, TILE);
  // Terrace contour lines sweeping across the tile.
  ctx.strokeStyle = 'rgba(20,40,26,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const bend = tileHash(col, row, 2) * 10 - 5;
  ctx.moveTo(x, y + TILE * 0.72);
  ctx.quadraticCurveTo(x + TILE / 2, y + TILE * 0.72 + bend, x + TILE, y + TILE * 0.72);
  ctx.stroke();
  // Grass tufts.
  ctx.strokeStyle = 'rgba(150,220,150,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const gx = x + 6 + tileHash(col, row, 10 + i) * (TILE - 12);
    const gy = y + 10 + tileHash(col, row, 20 + i) * (TILE - 16);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 2.5, gy - 6);
    ctx.moveTo(gx + 2, gy);
    ctx.lineTo(gx + 3.5, gy - 7);
    ctx.stroke();
  }
  if (flowers) {
    const petals = ['#f6e7ff', '#ffd9ec', '#fff3b0'];
    for (let i = 0; i < 7; i++) {
      const fx = x + 7 + tileHash(col, row, 30 + i) * (TILE - 14);
      const fy = y + 8 + tileHash(col, row, 40 + i) * (TILE - 14);
      ctx.fillStyle = petals[i % petals.length];
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 2.4, fy + Math.sin(a) * 2.4, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f4c95d';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWaterTile(ctx, col, row, x, y, time) {
  const grad = ctx.createLinearGradient(x, y, x, y + TILE);
  grad.addColorStop(0, '#2a5a8f');
  grad.addColorStop(1, '#1f4673');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, TILE, TILE);
  // Moon shimmer: drifting light dashes.
  ctx.strokeStyle = 'rgba(190,225,255,0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const phase = tileHash(col, row, 50 + i) * Math.PI * 2;
    const sx = x + 8 + tileHash(col, row, 60 + i) * (TILE - 26) + Math.sin(time * 0.9 + phase) * 3;
    const sy = y + 10 + i * 13 + tileHash(col, row, 70 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 11 + Math.sin(time * 1.3 + phase) * 3, sy);
    ctx.stroke();
  }
  // Rice sprouts poking through the surface.
  ctx.strokeStyle = 'rgba(140,230,160,0.8)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    const gx = x + 7 + tileHash(col, row, 80 + i) * (TILE - 14);
    const gy = y + 12 + tileHash(col, row, 90 + i) * (TILE - 18);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx - 3, gy - 7, gx - 5, gy - 10);
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 7, gx + 5, gy - 10);
    ctx.stroke();
  }
}

function drawGroveTile(ctx, col, row, x, y, time) {
  ctx.fillStyle = '#2c5238';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = 'rgba(16,34,22,0.55)';
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + TILE - 9, TILE * 0.42, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bamboo culms with node rings and leaf sprays.
  const culms = [0.22, 0.42, 0.62, 0.8];
  culms.forEach((fx, i) => {
    const cx = x + TILE * fx + (tileHash(col, row, 100 + i) - 0.5) * 5;
    const sway = Math.sin(time * 0.8 + col + i * 1.7) * 1.6;
    const topY = y + 3 + tileHash(col, row, 110 + i) * 7;
    ctx.strokeStyle = i % 2 ? '#5da85e' : '#4c9450';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, y + TILE - 5);
    ctx.quadraticCurveTo(cx + sway * 0.4, y + TILE * 0.55, cx + sway, topY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,255,220,0.65)';
    ctx.lineWidth = 1.6;
    for (let n = 1; n <= 3; n++) {
      const ny = y + TILE - 5 - n * (TILE - 14) / 3.4;
      ctx.beginPath();
      ctx.moveTo(cx - 3 + sway * (n / 4), ny);
      ctx.lineTo(cx + 3 + sway * (n / 4), ny);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(140,220,140,0.85)';
    ctx.lineWidth = 2;
    for (let leaf = 0; leaf < 3; leaf++) {
      const dir = leaf % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx + sway, topY + leaf * 6);
      ctx.quadraticCurveTo(cx + sway + dir * 9, topY + leaf * 6 - 4, cx + sway + dir * 14, topY + leaf * 6 + 2);
      ctx.stroke();
    }
  });
}

function drawHillTile(ctx, col, row, x, y) {
  const tone = HILL_TONES[Math.floor(tileHash(col, row, 3) * HILL_TONES.length)];
  // Raised plateau: bright top, earthen front lip for depth.
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(x, y + TILE - 12, TILE, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x, y + TILE - 12, TILE, 3);
  ctx.fillStyle = tone;
  ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 15);
  ctx.strokeStyle = 'rgba(255,246,200,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 15);
  ctx.strokeStyle = 'rgba(40,70,34,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const gx = x + 10 + tileHash(col, row, 120 + i) * (TILE - 20);
    const gy = y + 12 + tileHash(col, row, 130 + i) * (TILE - 30);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 2, gy - 6);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 5, gy - 7);
    ctx.stroke();
  }
  // Height chevrons: the universal "you are above them" mark.
  ctx.strokeStyle = 'rgba(255,215,106,0.9)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const cy = y + 13 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x + TILE - 20, cy + 4);
    ctx.lineTo(x + TILE - 14, cy - 2);
    ctx.lineTo(x + TILE - 8, cy + 4);
    ctx.stroke();
  }
}

function drawPathTile(ctx, col, row, x, y, bridge) {
  if (bridge) drawWaterTile(ctx, col, row, x, y, 0);
  ctx.fillStyle = bridge ? '#9a7448' : '#a8895c';
  if (bridge) ctx.fillRect(x, y + 8, TILE, TILE - 16);
  else ctx.fillRect(x, y, TILE, TILE);
  // Planks / stepping stones.
  for (let i = 0; i < 4; i++) {
    const px = x + 4 + i * 15;
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(255,240,210,0.13)';
    if (bridge) ctx.fillRect(px, y + 9, 12, TILE - 18);
    else {
      ctx.beginPath();
      ctx.ellipse(px + 6, y + 14 + tileHash(col, row, 140 + i) * (TILE - 28), 8, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (bridge) {
    ctx.strokeStyle = '#6e5230';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 9);
    ctx.lineTo(x + TILE, y + 9);
    ctx.moveTo(x, y + TILE - 9);
    ctx.lineTo(x + TILE, y + TILE - 9);
    ctx.stroke();
  }
}

function drawRockTile(ctx, col, row, x, y) {
  drawGrassTile(ctx, col, row, x, y, false);
  ctx.fillStyle = 'rgba(10,16,12,0.4)';
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + TILE - 10, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(x + 14, y + 8, x + 50, y + 54);
  grad.addColorStop(0, '#8d97ad');
  grad.addColorStop(1, '#525c72');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 54);
  ctx.lineTo(x + 20, y + 24);
  ctx.lineTo(x + 34, y + 10);
  ctx.lineTo(x + 48, y + 26);
  ctx.lineTo(x + 50, y + 54);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,240,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 10);
  ctx.lineTo(x + 32, y + 38);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,200,130,0.7)';
  ctx.beginPath();
  ctx.ellipse(x + 26, y + 20, 7, 3.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLanternPost(ctx, lamp, time) {
  const x = tileLeft(lamp.col);
  const y = tileTop(lamp.row);
  const cx = x + TILE / 2;
  drawGrassTile(ctx, lamp.col, lamp.row, x, y, false);
  const lit = lamp.hp > 0;
  if (lit) {
    const flicker = 0.85 + Math.sin(time * 7 + lamp.col * 2.1) * 0.08 + Math.sin(time * 13.7) * 0.05;
    const glow = ctx.createRadialGradient(cx, y + 20, 4, cx, y + 20, TILE * 1.9);
    glow.addColorStop(0, `rgba(255,196,92,${0.5 * flicker})`);
    glow.addColorStop(0.5, `rgba(255,170,70,${0.18 * flicker})`);
    glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - TILE * 2, y + 20 - TILE * 2, TILE * 4, TILE * 4);
  }
  // Post and crossbar.
  ctx.strokeStyle = '#5a4230';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, y + TILE - 6);
  ctx.lineTo(cx, y + 8);
  ctx.moveTo(cx - 13, y + 10);
  ctx.lineTo(cx + 13, y + 10);
  ctx.stroke();
  // Paper lantern body.
  const bodyGrad = ctx.createRadialGradient(cx, y + 22, 2, cx, y + 22, 13);
  if (lit) {
    bodyGrad.addColorStop(0, '#fff3c4');
    bodyGrad.addColorStop(0.7, '#ffb84d');
    bodyGrad.addColorStop(1, '#e07f2e');
  } else {
    bodyGrad.addColorStop(0, '#6a6a72');
    bodyGrad.addColorStop(1, '#3c3c44');
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(cx, y + 22, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,20,0.65)';
  ctx.lineWidth = 1.4;
  for (const fx of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.ellipse(cx + fx * 0.4, y + 22, Math.abs(fx) + 3, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a2e2e';
  ctx.fillRect(cx - 5, y + 7, 10, 4);
  ctx.fillRect(cx - 5, y + 33, 10, 4);
  if (lamp.hp < lamp.maxHp) {
    // Lantern HP pips when beasts have been at it.
    ctx.fillStyle = 'rgba(10,14,24,0.8)';
    roundedRect(ctx, x + 8, y + TILE - 11, TILE - 16, 7, 3);
    ctx.fill();
    ctx.fillStyle = lit ? COLORS.gold : '#666';
    roundedRect(ctx, x + 9.5, y + TILE - 9.5, (TILE - 19) * Math.max(0, lamp.hp / lamp.maxHp), 4, 2);
    ctx.fill();
  }
}

const TILE_PAINTERS = {
  grass: (ctx, c, r, x, y) => drawGrassTile(ctx, c, r, x, y, false),
  flowers: (ctx, c, r, x, y) => drawGrassTile(ctx, c, r, x, y, true),
  path: (ctx, c, r, x, y) => drawPathTile(ctx, c, r, x, y, false),
  bridge: (ctx, c, r, x, y) => drawPathTile(ctx, c, r, x, y, true),
  water: drawWaterTile,
  grove: drawGroveTile,
  hill: drawHillTile,
  rock: drawRockTile,
  lantern: (ctx, c, r, x, y) => drawGrassTile(ctx, c, r, x, y, false),
};

export function drawBoardTiles(ctx, board, time) {
  // Board frame with a moonlit rim.
  ctx.fillStyle = '#0d1526';
  roundedRect(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_W + 16, BOARD_H + 16, 14);
  ctx.fill();
  ctx.strokeStyle = '#3a4f85';
  ctx.lineWidth = 2;
  roundedRect(ctx, BOARD_X - 8, BOARD_Y - 8, BOARD_W + 16, BOARD_H + 16, 14);
  ctx.stroke();

  ctx.save();
  roundedRect(ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 8);
  ctx.clip();
  for (let row = 0; row < board.rows; row++) {
    for (let col = 0; col < board.cols; col++) {
      const painter = TILE_PAINTERS[board.tiles[row][col]] || TILE_PAINTERS.grass;
      painter(ctx, col, row, tileLeft(col), tileTop(row), time);
    }
  }
  // Checker shading + grid lines: readable at a glance, never heavy.
  for (let row = 0; row < board.rows; row++) {
    for (let col = 0; col < board.cols; col++) {
      if ((col + row) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,240,0.045)';
        ctx.fillRect(tileLeft(col), tileTop(row), TILE, TILE);
      }
    }
  }
  ctx.strokeStyle = 'rgba(10,18,34,0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let col = 1; col < board.cols; col++) {
    ctx.moveTo(BOARD_X + col * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + col * TILE, BOARD_Y + BOARD_H);
  }
  for (let row = 1; row < board.rows; row++) {
    ctx.moveTo(BOARD_X, BOARD_Y + row * TILE);
    ctx.lineTo(BOARD_X + BOARD_W, BOARD_Y + row * TILE);
  }
  ctx.stroke();
  // Lantern posts last so their glow spills over neighbours.
  for (const lamp of board.lanterns) drawLanternPost(ctx, lamp, time);
  ctx.restore();
}

// --- Tactical overlays -------------------------------------------------------

function overlayTile(ctx, col, row, fill, edge, inset = 2) {
  const x = tileLeft(col) + inset;
  const y = tileTop(row) + inset;
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, TILE - inset * 2, TILE - inset * 2, 7);
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    roundedRect(ctx, x, y, TILE - inset * 2, TILE - inset * 2, 7);
    ctx.stroke();
  }
}

export function drawMoveRange(ctx, reachable, time) {
  const pulse = 0.9 + Math.sin(time * 3.2) * 0.1;
  for (const node of reachable.values()) {
    if (node.cost === 0) continue;
    overlayTile(ctx, node.col, node.row, COLORS.moveBlue, COLORS.moveEdge);
    // Cost pips: how much of the move budget this tile eats.
    ctx.fillStyle = `rgba(220,240,255,${0.85 * pulse})`;
    ctx.font = '700 11px Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(node.cost), tileLeft(node.col) + TILE - 6, tileTop(node.row) + TILE - 6);
  }
}

export function drawAttackRange(ctx, tiles, moveKeys) {
  for (const t of tiles) {
    if (moveKeys && moveKeys.has(key(t.col, t.row))) continue; // blue wins
    overlayTile(ctx, t.col, t.row, COLORS.attackRed, COLORS.attackEdge, 5);
  }
}

export function drawTargetTiles(ctx, tiles, kind) {
  const fill = kind === 'heal' ? COLORS.healGreen : COLORS.attackRed;
  const edge = kind === 'heal' ? 'rgba(150,255,190,0.95)' : COLORS.attackEdge;
  for (const t of tiles) overlayTile(ctx, t.col, t.row, fill, edge, 3);
}

export function drawTelegraph(ctx, tiles, time) {
  const pulse = 0.75 + Math.sin(time * 5) * 0.25;
  for (const t of tiles) {
    const x = tileLeft(t.col);
    const y = tileTop(t.row);
    ctx.fillStyle = `rgba(255,64,64,${0.34 * pulse + 0.16})`;
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = `rgba(255,120,120,${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
    ctx.setLineDash([]);
    // Warning diamond.
    ctx.fillStyle = `rgba(255,220,120,${pulse})`;
    const cx = x + TILE / 2;
    const cy = y + 13;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawPathPreview(ctx, path) {
  if (!path || path.length < 2) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([1, 9]);
  ctx.beginPath();
  path.forEach((p, i) => {
    const cx = tileLeft(p.col) + TILE / 2;
    const cy = tileTop(p.row) + TILE / 2;
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const end = path[path.length - 1];
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(tileLeft(end.col) + TILE / 2, tileTop(end.row) + TILE / 2, 13, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawCursor(ctx, tile, time) {
  if (!tile) return;
  const x = tileLeft(tile.col);
  const y = tileTop(tile.row);
  const inset = 2 + Math.sin(time * 4) * 1.2;
  ctx.strokeStyle = COLORS.cursor;
  ctx.lineWidth = 2.6;
  const L = 14;
  const corners = [
    [x + inset, y + inset, 1, 1], [x + TILE - inset, y + inset, -1, 1],
    [x + inset, y + TILE - inset, 1, -1], [x + TILE - inset, y + TILE - inset, -1, -1],
  ];
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of corners) {
    ctx.moveTo(cx + dx * L, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * L);
  }
  ctx.stroke();
}

export function drawSelectedRing(ctx, unit, time) {
  const cx = BOARD_X + unit.px * TILE + TILE / 2;
  const cy = BOARD_Y + unit.py * TILE + TILE - 12;
  const r = 24 + Math.sin(time * 4) * 2;
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.38, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.4)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r + 3, (r + 3) * 0.38, 0, 0, Math.PI * 2);
  ctx.stroke();
}
