// Grid movement maths: Dijkstra over terrain costs for move ranges and path
// previews, Manhattan range diamonds for weapons and abilities.

import { enterCost, terrainAt } from './terrain.js';

export const key = (col, row) => `${col},${row}`;
export const manhattan = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function unitAt(units, col, row) {
  return units.find((u) => u.alive && u.col === col && u.row === row) || null;
}

// Every tile `unit` can reach with `budget` move points. Allies may be
// passed through but not stopped on; enemies block entirely. Returns a Map
// key -> {col,row,cost,prev} where prev chains back to the start tile.
export function reachableTiles(board, units, unit, budget) {
  const start = { col: unit.col, row: unit.row, cost: 0, prev: null };
  const best = new Map([[key(unit.col, unit.row), start]]);
  const frontier = [start];
  while (frontier.length > 0) {
    // Small grid: a linear-scan priority queue is plenty.
    let bi = 0;
    for (let i = 1; i < frontier.length; i++) if (frontier[i].cost < frontier[bi].cost) bi = i;
    const cur = frontier.splice(bi, 1)[0];
    if (best.get(key(cur.col, cur.row)) !== cur) continue;
    for (const [dc, dr] of DIRS) {
      const col = cur.col + dc;
      const row = cur.row + dr;
      if (col < 0 || row < 0 || col >= board.cols || row >= board.rows) continue;
      const step = enterCost(terrainAt(board, col, row), unit);
      if (step === Infinity) continue;
      const occupant = unitAt(units, col, row);
      if (occupant && occupant.team !== unit.team) continue;
      const cost = cur.cost + step;
      if (cost > budget) continue;
      const k = key(col, row);
      const known = best.get(k);
      if (!known || cost < known.cost) {
        const node = { col, row, cost, prev: cur };
        best.set(k, node);
        frontier.push(node);
      }
    }
  }
  // Cannot end a move on another unit's tile.
  for (const [k, node] of [...best.entries()]) {
    const occupant = unitAt(units, node.col, node.row);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

// Path from the unit's tile to `node` (a reachableTiles entry), start first.
export function pathTo(node) {
  const path = [];
  let cur = node;
  while (cur) {
    path.push({ col: cur.col, row: cur.row });
    cur = cur.prev;
  }
  return path.reverse();
}

// Tiles a weapon/ability with [minRange,maxRange] can hit from (col,row).
// High ground stretches ranged weapons by one (handled by the caller passing
// an already-adjusted maxRange); this is pure geometry.
export function rangeTiles(board, col, row, minRange, maxRange) {
  const out = [];
  for (let r = row - maxRange; r <= row + maxRange; r++) {
    for (let c = col - maxRange; c <= col + maxRange; c++) {
      if (c < 0 || r < 0 || c >= board.cols || r >= board.rows) continue;
      const d = Math.abs(c - col) + Math.abs(r - row);
      if (d >= minRange && d <= maxRange) out.push({ col: c, row: r });
    }
  }
  return out;
}

// Union of attack tiles from every reachable move tile: the full threat
// footprint shown when a unit is selected (red) beside its move range (blue).
export function threatTiles(board, reachable, minRange, maxRange) {
  const seen = new Set();
  const out = [];
  for (const node of reachable.values()) {
    for (const t of rangeTiles(board, node.col, node.row, minRange, maxRange)) {
      const k = key(t.col, t.row);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(t);
      }
    }
  }
  return out;
}

// Area shapes for abilities, centred on (col,row), clipped to the board.
export function areaTiles(board, col, row, shape) {
  const offsets = shape === 'cross'
    ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
    : [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]; // diamond1 is the same plus
  const out = [];
  for (const [dc, dr] of offsets) {
    const c = col + dc;
    const r = row + dr;
    if (c >= 0 && r >= 0 && c < board.cols && r < board.rows) out.push({ col: c, row: r });
  }
  return out;
}

// Ring of tiles at exactly `radius` (the boss stomp marks radius 1..2 disc).
export function discTiles(board, col, row, radius) {
  const out = [];
  for (let r = row - radius; r <= row + radius; r++) {
    for (let c = col - radius; c <= col + radius; c++) {
      if (c < 0 || r < 0 || c >= board.cols || r >= board.rows) continue;
      const d = Math.abs(c - col) + Math.abs(r - row);
      if (d >= 1 && d <= radius) out.push({ col: c, row: r });
    }
  }
  return out;
}
