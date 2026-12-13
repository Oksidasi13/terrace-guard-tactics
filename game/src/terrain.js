// Terrain definitions for the moonlit terraces. Every tile type carries its
// movement cost and combat modifiers in one place so the forecast panel, the
// enemy AI and the renderer all read the same numbers.

export const TERRAIN = {
  grass: {
    id: 'grass', name: 'Terrace Grass', glyph: '.',
    moveCost: 1, coverHit: 0, defense: 0, height: 0,
    blurb: 'Firm terrace turf. No modifiers.',
  },
  flowers: {
    id: 'flowers', name: 'Moonflower Bank', glyph: 'f',
    moveCost: 1, coverHit: 0, defense: 0, height: 0,
    blurb: 'Soft bank of night blooms. No modifiers.',
  },
  path: {
    id: 'path', name: 'Village Path', glyph: 'p',
    moveCost: 1, coverHit: 0, defense: 0, height: 0, swift: true,
    blurb: 'Packed earth. Ending a move here grants +1 move next turn.',
  },
  bridge: {
    id: 'bridge', name: 'Bamboo Bridge', glyph: 'B',
    moveCost: 1, coverHit: 0, defense: 0, height: 0,
    blurb: 'Dry planks over the paddy. No modifiers.',
  },
  water: {
    id: 'water', name: 'Paddy Water', glyph: 'w',
    moveCost: 3, coverHit: 0, defense: -2, height: 0, wet: true,
    blurb: 'Slow wading (cost 3), -2 defense. Knocked in: +4 damage and Soaked.',
  },
  grove: {
    id: 'grove', name: 'Bamboo Grove', glyph: 'b',
    moveCost: 2, coverHit: -20, defense: 2, height: 0,
    blurb: 'Cover: attackers -20% hit, +2 defense. Move cost 2.',
  },
  hill: {
    id: 'hill', name: 'Terrace Rise', glyph: 'h',
    moveCost: 2, coverHit: 0, defense: 1, height: 1,
    blurb: 'High ground: +15% hit, ranged +1 range and +1 damage, +1 defense.',
  },
  lantern: {
    id: 'lantern', name: 'Lantern Post', glyph: 'l',
    moveCost: Infinity, coverHit: 0, defense: 0, height: 0, blocks: true,
    blurb: 'Wardens within 2 tiles: +10% hit and mend 2 HP each dawn of their phase.',
  },
  rock: {
    id: 'rock', name: 'Standing Stone', glyph: 'r',
    moveCost: Infinity, coverHit: 0, defense: 0, height: 0, blocks: true,
    blurb: 'Impassable. Beasts must walk around it, and so must you.',
  },
};

const GLYPH_TO_TERRAIN = {};
for (const t of Object.values(TERRAIN)) GLYPH_TO_TERRAIN[t.glyph] = t.id;

export function terrainFromGlyph(glyph) {
  return TERRAIN[GLYPH_TO_TERRAIN[glyph] || 'grass'];
}

// Cost for `unit` to enter a tile of this terrain. Fliers skim everything at
// cost 1 except solid posts and stones, which they also cannot land on.
export function enterCost(terrain, unit) {
  if (terrain.blocks) return Infinity;
  if (unit && unit.flying) return 1;
  return terrain.moveCost;
}

export function isPassable(terrain, unit) {
  return enterCost(terrain, unit) !== Infinity;
}

// Lantern light: a warden standing within 2 tiles (Manhattan) of a lit post
// fights steadier. Returns true when the buff applies at (col,row).
export function inLanternLight(board, col, row) {
  for (const lamp of board.lanterns) {
    if (lamp.hp > 0 && Math.abs(lamp.col - col) + Math.abs(lamp.row - row) <= 2) return true;
  }
  return false;
}

export function terrainAt(board, col, row) {
  if (col < 0 || row < 0 || col >= board.cols || row >= board.rows) return TERRAIN.rock;
  return TERRAIN[board.tiles[row][col]];
}
