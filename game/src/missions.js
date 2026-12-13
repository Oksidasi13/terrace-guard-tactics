// The three missions of the campaign. Maps are 12x9 glyph rows (see
// terrain.js for the legend); spawns name a class and a tile. Each mission
// ends: rout the beasts, hold the lanterns until dawn, or fell the spirit.

import { COLS, ROWS } from './config.js';
import { terrainFromGlyph } from './terrain.js';

export const MISSIONS = [
  {
    id: 'first-dusk',
    title: 'Mission 1 — First Dusk at the Paddies',
    objective: 'Rout the dusk beasts',
    objectiveKind: 'rout',
    parTurns: 6,
    intro:
      'Dusk spills over the terraces and the beasts come down from the bamboo. ' +
      'Five wardens, one lit post, and a paddy crossing the beasts must wade. ' +
      'Hold the bridge, use the grove cover, and put the Bow Keeper on high ground.',
    map: [
      '..b...ww..b.',
      '.p..h.ww.b..',
      '.p.bh.ww....',
      'pp....ww.bf.',
      '.p.l..BB..p.',
      '.p....ww....',
      '..b.h.ww.b..',
      '.f..hhww..r.',
      '...b..ww....',
    ],
    players: [
      ['spear', 2, 4], ['shield', 2, 3], ['bow', 4, 2],
      ['lantern', 2, 5], ['slinger', 4, 6],
    ],
    enemies: [
      ['boar', 8, 3], ['wolf', 9, 5], ['wolf', 10, 6], ['bat', 8, 1],
      ['toad', 10, 2], ['boar', 9, 7], ['wolf', 8, 6],
    ],
    waves: [],
  },
  {
    id: 'lanterns-on-water',
    title: 'Mission 2 — Lanterns on the Water',
    objective: 'Survive 6 turns — keep a lantern lit',
    objectiveKind: 'survive',
    surviveTurns: 6,
    parTurns: 6,
    intro:
      'Three lantern posts keep the mist-beasts from the village. The beasts ' +
      'know it, and tonight they hunt the light itself. Keep at least one post ' +
      'burning until the sixth turn ends — or rout them all first.',
    map: [
      '....ww....b.',
      '.b..ww.h....',
      '..l.ww..b.p.',
      '.p..BB...p..',
      '.p..wwl..b..',
      '.p..ww...p..',
      '..l.ww.b....',
      '.b..ww..h...',
      '....ww....b.',
    ],
    players: [
      ['spear', 3, 3], ['shield', 3, 4], ['bow', 3, 1],
      ['lantern', 2, 4], ['slinger', 3, 5],
    ],
    enemies: [
      ['wolf', 9, 2], ['boar', 10, 4], ['bat', 8, 0],
      ['toad', 10, 6], ['wolf', 9, 7],
    ],
    waves: [
      { turn: 3, spawns: [['boar', 11, 1], ['bat', 11, 7]] },
      { turn: 5, spawns: [['wolf', 11, 4], ['toad', 11, 0]] },
    ],
  },
  {
    id: 'old-buffalo',
    title: 'Mission 3 — The Old Buffalo Spirit',
    objective: 'Defeat the Old Buffalo Spirit',
    objectiveKind: 'boss',
    parTurns: 6,
    intro:
      'The oldest spirit of the terraces has woken angry, and its stomps shake ' +
      'the bunds. Watch the red ring it marks — next phase the earth there ' +
      'slams shut. Blind it, shove its kin into the paddy, and bring it down.',
    map: [
      '..b....b..r.',
      '.h..ww....b.',
      '...bww.h....',
      '.p...BB..b..',
      '.p.l....h...',
      '.p...BB..b..',
      '...bww.h....',
      '.h..ww....b.',
      '..b....b..r.',
    ],
    players: [
      ['spear', 2, 4], ['shield', 2, 3], ['bow', 1, 1],
      ['lantern', 2, 5], ['slinger', 4, 4],
    ],
    enemies: [
      ['buffalo', 9, 4], ['boar', 8, 2],
      ['wolf', 10, 3], ['wolf', 10, 5], ['bat', 8, 0],
    ],
    waves: [],
  },
];

// Build the mutable board for a mission: terrain ids per tile plus the list
// of lantern posts (each with HP, so beasts can snuff them in mission 2).
export function buildBoard(mission) {
  const tiles = [];
  const lanterns = [];
  for (let row = 0; row < ROWS; row++) {
    const line = mission.map[row] || '';
    const outRow = [];
    for (let col = 0; col < COLS; col++) {
      const terrain = terrainFromGlyph(line[col] || '.');
      outRow.push(terrain.id);
      if (terrain.id === 'lantern') {
        lanterns.push({ col, row, hp: 20, maxHp: 20 });
      }
    }
    tiles.push(outRow);
  }
  return { cols: COLS, rows: ROWS, tiles, lanterns };
}

export function missionByIndex(index) {
  return MISSIONS[Math.max(0, Math.min(MISSIONS.length - 1, index))];
}
