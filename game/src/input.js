// Input translation: raw mouse/keyboard events become logical-canvas
// coordinates and named actions. main.js supplies the handlers; this file
// knows nothing about game rules.

import { VIEW_H, VIEW_W, pixelToTile } from './config.js';

export function canvasScale(canvas) {
  const rect = canvas.getBoundingClientRect();
  return { rect, sx: VIEW_W / rect.width, sy: VIEW_H / rect.height };
}

export function toLogical(canvas, event) {
  const { rect, sx, sy } = canvasScale(canvas);
  return {
    x: (event.clientX - rect.left) * sx,
    y: (event.clientY - rect.top) * sy,
  };
}

export function buttonAt(buttons, x, y) {
  // Later buttons draw on top, so search from the end.
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

const KEY_ACTIONS = {
  Escape: 'cancel',
  Enter: 'confirm',
  ' ': 'confirm',
  Tab: 'next-unit',
  e: 'end-turn',
  E: 'end-turn',
  m: 'mute',
  M: 'mute',
  1: 'hotkey-1',
  2: 'hotkey-2',
  3: 'hotkey-3',
  4: 'hotkey-4',
  ArrowUp: 'cursor-up',
  ArrowDown: 'cursor-down',
  ArrowLeft: 'cursor-left',
  ArrowRight: 'cursor-right',
  w: 'cursor-up',
  s: 'cursor-down',
  a: 'cursor-left',
  d: 'cursor-right',
  W: 'cursor-up',
  S: 'cursor-down',
  A: 'cursor-left',
  D: 'cursor-right',
};

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toLogical(canvas, event);
    handlers.onHover(x, y, pixelToTile(x, y));
  });
  canvas.addEventListener('mousedown', (event) => {
    const { x, y } = toLogical(canvas, event);
    handlers.onClick(x, y, pixelToTile(x, y), event.button);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.onAction('cancel');
  });
  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS[event.key];
    if (!action) return;
    if (event.key === 'Tab' || event.key === ' ' || event.key.startsWith('Arrow')) {
      event.preventDefault();
    }
    handlers.onAction(action);
  });
}
