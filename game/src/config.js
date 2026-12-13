// Terrace Guard — shared constants: canvas layout, board geometry, palette.
// The whole game draws on one 1280x720 logical canvas, scaled to fit the window.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;
export const BOARD_X = 20;
export const BOARD_Y = 104;
export const BOARD_W = COLS * TILE; // 768
export const BOARD_H = ROWS * TILE; // 576

export const PANEL_X = BOARD_X + BOARD_W + 16; // 804
export const PANEL_W = VIEW_W - PANEL_X - 16; // 460
export const TOP_H = 92;

export const tileCenterX = (col) => BOARD_X + col * TILE + TILE / 2;
export const tileCenterY = (row) => BOARD_Y + row * TILE + TILE / 2;
export const tileLeft = (col) => BOARD_X + col * TILE;
export const tileTop = (row) => BOARD_Y + row * TILE;

export function pixelToTile(px, py) {
  const col = Math.floor((px - BOARD_X) / TILE);
  const row = Math.floor((py - BOARD_Y) / TILE);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}

export const COLORS = {
  ink: '#10182b',
  inkSoft: '#1b2742',
  panel: '#16213c',
  panelEdge: '#33477a',
  panelInner: '#1e2c4f',
  text: '#f2ecd9',
  textDim: '#b9c2dc',
  textFaint: '#7e8cb3',
  gold: '#f4c95d',
  goldDeep: '#c9932f',
  teal: '#3fd6c0',
  playerRing: '#ffd76a',
  enemyRing: '#ff6a7a',
  moveBlue: 'rgba(74,156,255,0.42)',
  moveEdge: 'rgba(150,205,255,0.95)',
  attackRed: 'rgba(255,84,84,0.40)',
  attackEdge: 'rgba(255,150,150,0.95)',
  healGreen: 'rgba(92,230,150,0.42)',
  telegraph: 'rgba(255,64,64,0.30)',
  cursor: '#ffffff',
  hpGood: '#5fe08a',
  hpMid: '#f4c95d',
  hpLow: '#ff6a6a',
  enemyHp: '#ff8a7a',
};

export const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';
export const FONT_TITLE = 'Georgia, "Times New Roman", serif';

export function font(size, weight = 600) {
  return `${weight} ${size}px ${FONT}`;
}

export const DIFFICULTIES = {
  story: { id: 'story', name: 'Story', enemyAtk: -2, enemyHpMul: 0.8, note: 'Gentler beasts, for the story' },
  normal: { id: 'normal', name: 'Normal', enemyAtk: 0, enemyHpMul: 1.0, note: 'The intended dusk' },
  hard: { id: 'hard', name: 'Hard', enemyAtk: 2, enemyHpMul: 1.2, note: 'Beasts bite harder' },
};
