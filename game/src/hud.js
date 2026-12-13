// Heads-up display: initiative turn-order bar, objective card, unit card,
// combat forecast with its reasons, ability buttons, battle log, and the
// title / intro / victory / defeat screens. Buttons register themselves in
// state.buttons each frame; input.js hit-tests them.

import { COLORS, FONT_TITLE, PANEL_W, PANEL_X, VIEW_H, VIEW_W, font } from './config.js';
import { roundedRect } from './render-board.js';
import { drawFigure } from './render-units.js';
import { initiativeList } from './turn-order.js';
import { ABILITIES, statusList } from './units.js';
import { DIFFICULTIES } from './config.js';

export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function panelBox(ctx, x, y, w, h, fill = COLORS.panel) {
  ctx.fillStyle = 'rgba(6,10,20,0.45)';
  roundedRect(ctx, x + 3, y + 4, w, h, 12);
  ctx.fill();
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.6;
  roundedRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

export function drawButton(ctx, state, btn) {
  const hover = state.hoverButton === btn.id;
  const fill = btn.primary
    ? (hover ? '#ffd76a' : COLORS.gold)
    : btn.danger
      ? (hover ? '#ff8a7a' : '#e05a4e')
      : hover ? '#2c4170' : COLORS.panelInner;
  ctx.fillStyle = btn.disabled ? '#232f4a' : fill;
  roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.strokeStyle = btn.primary ? COLORS.goldDeep : btn.active ? COLORS.teal : COLORS.panelEdge;
  ctx.lineWidth = btn.active ? 2.6 : 1.6;
  roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = btn.disabled ? COLORS.textFaint : btn.primary ? '#2a1e08' : COLORS.text;
  ctx.font = font(btn.fontSize || 16.5, 800);
  const labelY = btn.sub ? btn.y + btn.h / 2 - 3 : btn.y + btn.h / 2 + 6;
  ctx.fillText(btn.label, btn.x + btn.w / 2, labelY);
  if (btn.sub) {
    ctx.font = font(11.5, 650);
    ctx.fillStyle = btn.disabled ? COLORS.textFaint : btn.primary ? '#5a4512' : COLORS.textDim;
    ctx.fillText(btn.sub, btn.x + btn.w / 2, btn.y + btn.h / 2 + 15);
  }
  if (btn.hotkey) {
    ctx.font = font(10.5, 900);
    ctx.textAlign = 'left';
    ctx.fillStyle = btn.primary ? '#5a4512' : COLORS.textFaint;
    ctx.fillText(btn.hotkey, btn.x + 7, btn.y + 14);
  }
  state.buttons.push(btn);
}

// --- Top bar: title, initiative order, turn + phase -------------------------

export function drawTopBar(ctx, state, time) {
  ctx.fillStyle = 'rgba(10,17,34,0.88)';
  ctx.fillRect(0, 0, VIEW_W, 92);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, 91, VIEW_W, 1.6);

  ctx.textAlign = 'left';
  ctx.font = `700 21px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('TERRACE GUARD', 20, 32);
  ctx.font = font(12.5, 650);
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(state.mission ? state.mission.title : 'Lantern wardens of the moonlit terraces', 20, 54);
  ctx.font = font(11.5, 650);
  ctx.fillStyle = COLORS.textFaint;
  ctx.fillText('Turn order by speed →', 20, 76);

  // Initiative portraits.
  const order = initiativeList(state.units);
  const slot = 47;
  const startX = 268;
  order.forEach((unit, i) => {
    const cx = startX + i * slot + slot / 2;
    const cy = 42;
    const isCurrentSide = unit.team === state.phase;
    const spent = unit.acted;
    ctx.fillStyle = unit.team === 'player' ? 'rgba(46,143,134,0.35)' : 'rgba(160,60,80,0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.selected === unit
      ? COLORS.gold
      : unit.team === 'player' ? COLORS.playerRing : COLORS.enemyRing;
    ctx.lineWidth = state.selected === unit ? 3.2 : 2;
    ctx.globalAlpha = spent ? 0.4 : isCurrentSide ? 1 : 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = spent ? 0.45 : 1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.clip();
    drawFigure(ctx, unit.classId, unit.cls, cx, cy + 19, 0.52, unit.team === 'player' ? 1 : -1, time);
    ctx.restore();
    ctx.globalAlpha = 1;
    // Speed badge + spent tick.
    ctx.fillStyle = '#0d1526';
    ctx.beginPath();
    ctx.arc(cx + 15, cy + 15, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = font(10, 900);
    ctx.textAlign = 'center';
    ctx.fillText(String(unit.spd), cx + 15, cy + 18.6);
    if (spent) {
      ctx.fillStyle = '#dfe9ff';
      ctx.font = font(13, 900);
      ctx.fillText('✓', cx - 14, cy - 11);
    }
    ctx.font = font(9.5, 750);
    ctx.fillStyle = COLORS.textFaint;
    const SHORT = {
      spear: 'SPEAR', bow: 'BOW', lantern: 'LAMP', slinger: 'SLING', shield: 'SHIELD',
      boar: 'BOAR', bat: 'BAT', wolf: 'WOLF', toad: 'TOAD', buffalo: 'SPIRIT',
    };
    ctx.fillText(SHORT[unit.classId] || unit.cls.name.split(' ')[0].toUpperCase(), cx, 80);
  });

  // Turn + phase pill on the right.
  const pillX = VIEW_W - 252;
  ctx.textAlign = 'center';
  ctx.font = font(13, 800);
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`TURN ${state.turn}`, pillX + 62, 28);
  const phaseColor = state.phase === 'player' ? COLORS.teal : '#ff8a7a';
  ctx.fillStyle = state.phase === 'player' ? 'rgba(63,214,192,0.18)' : 'rgba(255,106,122,0.18)';
  roundedRect(ctx, pillX, 38, 124, 30, 15);
  ctx.fill();
  ctx.strokeStyle = phaseColor;
  ctx.lineWidth = 1.8;
  roundedRect(ctx, pillX, 38, 124, 30, 15);
  ctx.stroke();
  ctx.fillStyle = phaseColor;
  ctx.font = font(14.5, 900);
  ctx.fillText(state.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE', pillX + 62, 58);
  drawButton(ctx, state, {
    id: 'mute', x: VIEW_W - 112, y: 34, w: 96, h: 38,
    label: state.muted ? '🔇 Sound' : '🔊 Sound', fontSize: 14,
  });
}

// --- Right panel -------------------------------------------------------------

function drawObjectiveCard(ctx, state, y) {
  panelBox(ctx, PANEL_X, y, PANEL_W, 56);
  ctx.textAlign = 'left';
  ctx.font = font(11, 900);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('OBJECTIVE', PANEL_X + 14, y + 19);
  ctx.font = font(16.5, 800);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(state.mission.objective, PANEL_X + 14, y + 42);
  // Progress readout on the right.
  const enemies = state.units.filter((u) => u.alive && u.team === 'enemy');
  let progress = '';
  if (state.mission.objectiveKind === 'survive') {
    const lit = state.board.lanterns.filter((l) => l.hp > 0).length;
    progress = `🏮 ${lit}/3 lit · Turn ${state.turn}/${state.mission.surviveTurns}`;
  } else if (state.mission.objectiveKind === 'boss') {
    const boss = enemies.find((u) => u.cls.boss);
    progress = boss ? `Spirit HP ${Math.ceil(boss.hp)}/${boss.maxHp}` : 'Spirit felled!';
  } else {
    progress = `Beasts left: ${enemies.length}`;
  }
  ctx.textAlign = 'right';
  ctx.font = font(13.5, 800);
  ctx.fillStyle = COLORS.teal;
  ctx.fillText(progress, PANEL_X + PANEL_W - 14, y + 42);
  return y + 56 + 10;
}

function statCell(ctx, x, y, label, value, color) {
  ctx.textAlign = 'left';
  ctx.font = font(10.5, 900);
  ctx.fillStyle = COLORS.textFaint;
  ctx.fillText(label, x, y);
  ctx.font = font(17, 900);
  ctx.fillStyle = color || COLORS.text;
  ctx.fillText(String(value), x, y + 19);
}

function drawUnitCard(ctx, state, unit, y) {
  const h = 136;
  panelBox(ctx, PANEL_X, y, PANEL_W, h);
  if (!unit) {
    ctx.textAlign = 'left';
    ctx.font = font(15, 750);
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('Select a warden to command.', PANEL_X + 16, y + 34);
    ctx.font = font(13, 600);
    ctx.fillStyle = COLORS.textFaint;
    const lines = wrapText(ctx, 'Blue tiles are where they can move; red tiles are what they can strike. Hover any beast to preview the fight before you commit.', PANEL_W - 32);
    lines.forEach((line, i) => ctx.fillText(line, PANEL_X + 16, y + 60 + i * 19));
    return y + h + 10;
  }
  // Portrait.
  const px = PANEL_X + 14;
  const py = y + 14;
  ctx.fillStyle = unit.team === 'player' ? 'rgba(46,143,134,0.3)' : 'rgba(160,60,80,0.3)';
  roundedRect(ctx, px, py, 86, 94, 10);
  ctx.fill();
  ctx.strokeStyle = unit.team === 'player' ? COLORS.playerRing : COLORS.enemyRing;
  ctx.lineWidth = 2;
  roundedRect(ctx, px, py, 86, 94, 10);
  ctx.stroke();
  ctx.save();
  roundedRect(ctx, px, py, 86, 94, 10);
  ctx.clip();
  drawFigure(ctx, unit.classId, unit.cls, px + 43, py + 90, 1.12, unit.team === 'player' ? 1 : -1, state.time);
  ctx.restore();

  const tx = px + 100;
  ctx.textAlign = 'left';
  ctx.font = font(19, 900);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(unit.name, tx, y + 32);
  ctx.font = font(11, 900);
  ctx.fillStyle = unit.team === 'player' ? COLORS.teal : '#ff8a7a';
  ctx.fillText(unit.team === 'player' ? (unit.acted ? 'WARDEN · DONE ✓' : 'WARDEN · READY') : 'DUSK BEAST', tx, y + 50);

  // HP bar with numbers.
  const barW = PANEL_W - (tx - PANEL_X) - 16;
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundedRect(ctx, tx, y + 58, barW, 15, 5);
  ctx.fill();
  ctx.fillStyle = unit.team === 'enemy' ? COLORS.enemyHp : frac > 0.55 ? COLORS.hpGood : frac > 0.28 ? COLORS.hpMid : COLORS.hpLow;
  if (frac > 0) {
    roundedRect(ctx, tx, y + 58, barW * frac, 15, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#0d1526';
  ctx.font = font(11.5, 900);
  ctx.textAlign = 'center';
  ctx.fillText(`HP ${Math.ceil(unit.hp)} / ${unit.maxHp}`, tx + barW / 2, y + 70);
  ctx.textAlign = 'left';

  const range = unit.cls.minRange === unit.cls.maxRange
    ? String(unit.cls.maxRange)
    : `${unit.cls.minRange}-${unit.cls.maxRange}`;
  const sx = tx;
  statCell(ctx, sx, y + 88, 'ATK', unit.atk, '#ffb84d');
  statCell(ctx, sx + 62, y + 88, 'DEF', unit.def, '#8ac8ff');
  statCell(ctx, sx + 124, y + 88, 'MOVE', unit.move, COLORS.teal);
  statCell(ctx, sx + 192, y + 88, 'SPD', unit.spd, '#d8b8ff');
  statCell(ctx, sx + 252, y + 88, 'RANGE', range, '#ff9a9a');

  // Trait line under the portrait, clear of the stat values.
  ctx.font = font(12, 650);
  ctx.fillStyle = COLORS.textDim;
  const trait = unit.cls.trait;
  ctx.fillText(trait.length > 66 ? `${trait.slice(0, 65)}…` : trait, PANEL_X + 14, y + h - 10);
  const statuses = statusList(unit);
  if (statuses.length > 0) {
    ctx.font = font(11.5, 850);
    ctx.fillStyle = '#ffd76a';
    ctx.textAlign = 'right';
    ctx.fillText(statuses.map((st) => `${st.label} ${st.turns}`).join(' · '), PANEL_X + PANEL_W - 14, y + 32);
    ctx.textAlign = 'left';
  }
  return y + h + 10;
}

// Combat forecast: the numbers and, crucially, the reasons behind them.
function drawForecastCard(ctx, state, y) {
  const h = 146;
  panelBox(ctx, PANEL_X, y, PANEL_W, h, '#1a2440');
  const fc = state.forecast;
  ctx.textAlign = 'left';
  if (!fc && state.abilityPreview) {
    const { ability, targets } = state.abilityPreview;
    ctx.font = font(11, 900);
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('ABILITY PREVIEW', PANEL_X + 14, y + 20);
    ctx.font = font(19, 900);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`✦ ${ability.name}`, PANEL_X + 14, y + 48);
    ctx.font = font(13.5, 620);
    ctx.fillStyle = COLORS.textDim;
    wrapText(ctx, ability.blurb, PANEL_W - 28).forEach((line, i) => {
      ctx.fillText(line, PANEL_X + 14, y + 74 + i * 20);
    });
    ctx.font = font(14, 850);
    ctx.fillStyle = targets.length > 0 ? COLORS.teal : COLORS.hpLow;
    const names = targets.map((t) => t.name).join(', ');
    ctx.fillText(
      targets.length > 0 ? `Catches ${targets.length}: ${names}` : 'Catches nothing — aim at a cluster',
      PANEL_X + 14, y + h - 34,
    );
    ctx.font = font(11.5, 750);
    ctx.fillStyle = COLORS.gold;
    ctx.fillText('Click the highlighted tile to unleash · Esc to cancel', PANEL_X + 14, y + h - 12);
    return y + h + 10;
  }
  if (!fc) {
    const terrain = state.hoverTerrain;
    ctx.font = font(11, 900);
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(terrain ? 'TERRAIN' : 'FORECAST', PANEL_X + 14, y + 20);
    if (terrain) {
      ctx.font = font(17, 900);
      ctx.fillStyle = COLORS.text;
      ctx.fillText(terrain.name, PANEL_X + 14, y + 46);
      ctx.font = font(13.5, 620);
      ctx.fillStyle = COLORS.textDim;
      wrapText(ctx, terrain.blurb, PANEL_W - 28).forEach((line, i) => {
        ctx.fillText(line, PANEL_X + 14, y + 72 + i * 20);
      });
    }
    ctx.font = font(12.5, 650);
    ctx.fillStyle = COLORS.textFaint;
    const hint = state.hint || 'Hover a beast in range to preview hit, damage and counter.';
    wrapText(ctx, hint, PANEL_W - 28).forEach((line, i) => {
      ctx.fillText(line, PANEL_X + 14, y + h - 36 + i * 18);
    });
    return y + h + 10;
  }

  const { attacker, defender, result, counter, ability } = fc;
  ctx.font = font(11, 900);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(ability ? `FORECAST — ${ability.name.toUpperCase()}` : 'COMBAT FORECAST', PANEL_X + 14, y + 20);
  ctx.font = font(15.5, 850);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${attacker.name}  →  ${defender.name}`, PANEL_X + 14, y + 44);

  // Three big numbers: hit, damage, crit.
  const cells = [
    { label: 'HIT', value: `${result.hit}%`, color: result.hit >= 75 ? COLORS.hpGood : result.hit >= 50 ? COLORS.gold : COLORS.hpLow },
    { label: 'DAMAGE', value: String(result.damage), color: '#ffb84d' },
    { label: 'CRIT', value: `${result.crit}%`, color: '#d8b8ff' },
  ];
  cells.forEach((cell, i) => {
    const cx = PANEL_X + 16 + i * 104;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundedRect(ctx, cx, y + 54, 96, 52, 9);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = font(10.5, 900);
    ctx.fillStyle = COLORS.textFaint;
    ctx.fillText(cell.label, cx + 48, y + 72);
    ctx.font = font(25, 900);
    ctx.fillStyle = cell.color;
    ctx.fillText(cell.value, cx + 48, y + 99);
    ctx.textAlign = 'left';
  });
  // Lethal / counter summary at the right of the numbers.
  const rx = PANEL_X + 16 + 3 * 104 + 4;
  ctx.font = font(12.5, 800);
  if (result.lethal) {
    ctx.fillStyle = COLORS.hpLow;
    ctx.fillText('☠ LETHAL', rx, y + 72);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = font(11.5, 650);
    ctx.fillText('if it lands', rx, y + 90);
  } else {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(`leaves ${Math.max(0, Math.ceil(defender.hp) - result.damage)} HP`, rx, y + 72);
  }
  if (counter) {
    ctx.font = font(12.5, 800);
    ctx.fillStyle = '#ff9a9a';
    ctx.fillText(`Counter ${counter.hit}% · ${counter.damage}`, rx, y + 99);
  } else {
    ctx.font = font(12, 700);
    ctx.fillStyle = COLORS.teal;
    ctx.fillText('No counter', rx, y + 99);
  }

  // Reasons, two columns of small signed modifiers.
  const reasons = result.reasons.filter((r) => r.value !== 0);
  ctx.font = font(12, 700);
  if (reasons.length === 0) {
    ctx.fillStyle = COLORS.textFaint;
    ctx.fillText('Clean shot — no terrain or status modifiers.', PANEL_X + 14, y + 128);
  } else {
    reasons.slice(0, 4).forEach((r, i) => {
      const colX = PANEL_X + 14 + (i % 2) * 222;
      const rowY = y + 126 + Math.floor(i / 2) * 17;
      ctx.fillStyle = r.value > 0 ? COLORS.hpGood : COLORS.hpLow;
      const sign = r.value > 0 ? '+' : '';
      ctx.fillText(`${sign}${r.value}${r.dmg ? ' dmg' : '%'}  ${r.label}`, colX, rowY);
    });
  }
  ctx.font = font(11.5, 750);
  ctx.fillStyle = state.mode === 'confirm' ? COLORS.gold : COLORS.textFaint;
  ctx.fillText(
    state.mode === 'confirm' ? 'Click the target again (or Enter) to strike · Esc to cancel' : 'Click the beast to lock this forecast in',
    PANEL_X + 14, y + h - 9,
  );
  return y + h + 10;
}

const ABILITY_SUBS = {
  piercingThrust: 'Ignores defense, +2 dmg',
  brace: '+4 defense, no knockback',
  aimedShot: '+30% hit, +4 dmg',
  rainArrows: 'Cross of tiles, 60% dmg',
  mend: 'Restore 11 HP to an ally',
  flare: 'Blind a diamond, -30% hit',
  knockbackShot: 'Shove 2 tiles — into water!',
  tripStone: '-3 move next turn',
  shieldBash: 'Shove 1, 45% stun',
  rally: 'Allies +3 ATK, cleansed',
};

function abilityButtonLabel(unit, ability) {
  const cd = unit.cooldowns[ability.id] || 0;
  return {
    label: ability.name,
    sub: cd > 0 ? `Cooldown ${cd} turn${cd > 1 ? 's' : ''}` : ABILITY_SUBS[ability.id] || '',
    disabled: cd > 0,
  };
}

// Action buttons for the selected warden: Attack, two abilities, Wait/Undo.
function drawActionButtons(ctx, state, y) {
  const unit = state.selected;
  const bw = (PANEL_W - 10) / 2;
  const bh = 42;
  if (!unit || unit.team !== 'player' || state.phase !== 'player' || state.busy) {
    drawButton(ctx, state, {
      id: 'noop', x: PANEL_X, y, w: PANEL_W, h: bh,
      label: state.phase === 'enemy' ? 'The beasts are moving…' : 'Select a warden',
      disabled: true, fontSize: 15,
    });
    return y + bh + 10;
  }
  const [a1, a2] = unit.cls.abilities.map((id) => ABILITIES[id]);
  const moved = unit.moved;
  drawButton(ctx, state, {
    id: 'attack', x: PANEL_X, y, w: bw, h: bh, hotkey: '1',
    label: '⚔ Attack', sub: `Range ${unit.cls.minRange}-${unit.cls.maxRange}`,
    active: state.mode === 'target' && !state.pendingAbility,
  });
  drawButton(ctx, state, {
    id: 'wait', x: PANEL_X + bw + 10, y, w: bw, h: bh, hotkey: '4',
    label: moved ? '✓ Wait (done)' : '✓ Wait', sub: moved ? 'End this warden' : 'Stay and end',
  });
  const b1 = abilityButtonLabel(unit, a1);
  const b2 = abilityButtonLabel(unit, a2);
  drawButton(ctx, state, {
    id: `ability:${a1.id}`, x: PANEL_X, y: y + bh + 8, w: bw, h: bh, hotkey: '2',
    label: `✦ ${b1.label}`, sub: b1.sub, disabled: b1.disabled,
    active: state.pendingAbility === a1.id, fontSize: 15,
  });
  drawButton(ctx, state, {
    id: `ability:${a2.id}`, x: PANEL_X + bw + 10, y: y + bh + 8, w: bw, h: bh, hotkey: '3',
    label: `✦ ${b2.label}`, sub: b2.sub, disabled: b2.disabled,
    active: state.pendingAbility === a2.id, fontSize: 15,
  });
  if (moved && !unit.acted) {
    drawButton(ctx, state, {
      id: 'undo-move', x: PANEL_X, y: y + (bh + 8) * 2, w: PANEL_W, h: 34,
      label: '↩ Undo move (before acting)', fontSize: 13.5,
    });
    return y + (bh + 8) * 2 + 34 + 10;
  }
  return y + (bh + 8) * 2 + 2;
}

function drawLog(ctx, state, y) {
  const h = 68;
  panelBox(ctx, PANEL_X, y, PANEL_W, h, 'rgba(18,28,52,0.92)');
  ctx.textAlign = 'left';
  ctx.font = font(10.5, 900);
  ctx.fillStyle = COLORS.textFaint;
  ctx.fillText('BATTLE LOG', PANEL_X + 12, y + 16);
  ctx.font = font(12.5, 650);
  const lines = state.log.slice(-3);
  lines.forEach((entry, i) => {
    ctx.fillStyle = entry.color || COLORS.textDim;
    const text = entry.text.length > 64 ? `${entry.text.slice(0, 63)}…` : entry.text;
    ctx.fillText(text, PANEL_X + 12, y + 36 + i * 17);
  });
  return y + h + 10;
}

export function drawSidePanel(ctx, state) {
  let y = 104;
  y = drawObjectiveCard(ctx, state, y);
  const focus = state.forecast ? state.forecast.defender : (state.hoverUnit || state.selected);
  y = drawUnitCard(ctx, state, state.selected || focus, y);
  y = drawForecastCard(ctx, state, y);
  y = drawActionButtons(ctx, state, y);
  // End turn + log share the remaining space; log sits above the button.
  const endY = VIEW_H - 24 - 50;
  drawLog(ctx, state, Math.min(y + 2, endY - 76));
  const ready = state.units.filter((u) => u.alive && u.team === 'player' && !u.acted).length;
  drawButton(ctx, state, {
    id: 'end-turn', x: PANEL_X, y: endY, w: PANEL_W, h: 50, primary: true, hotkey: 'E',
    label: state.confirmEndTurn
      ? `${ready} warden${ready > 1 ? 's' : ''} still ready — end anyway?`
      : 'End Turn ▶',
    sub: state.confirmEndTurn ? 'Click again to confirm' : ready > 0 ? `${ready} warden${ready > 1 ? 's' : ''} can still act` : 'All wardens have acted',
    disabled: state.phase !== 'player' || state.busy,
    fontSize: 18,
  });
  ctx.textAlign = 'left';
  ctx.font = font(11, 650);
  ctx.fillStyle = COLORS.textFaint;
  ctx.fillText('Click select/move · Tab next · Esc cancel · M mute', PANEL_X + 2, VIEW_H - 8);
}

// --- Full screens ------------------------------------------------------------

function dimScreen(ctx, alpha = 0.62) {
  ctx.fillStyle = `rgba(6,10,22,${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawTitleScreen(ctx, state) {
  dimScreen(ctx, 0.7);
  const cx = VIEW_W / 2;
  ctx.textAlign = 'center';
  // Lantern emblem.
  const glow = ctx.createRadialGradient(cx, 128, 4, cx, 128, 90);
  glow.addColorStop(0, 'rgba(255,205,110,0.8)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, 128, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.ellipse(cx, 128, 26, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(cx, 128, 15, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a2e2e';
  ctx.fillRect(cx - 12, 92, 24, 8);
  ctx.fillRect(cx - 12, 156, 24, 8);
  ctx.strokeStyle = '#5a4230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, 92);
  ctx.lineTo(cx, 66);
  ctx.stroke();

  ctx.font = `700 76px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('TERRACE GUARD', cx, 248);
  ctx.font = font(19, 650);
  ctx.fillStyle = COLORS.text;
  ctx.fillText('Five lantern wardens. Three dusks. One moonlit valley to hold.', cx, 284);
  ctx.font = font(14.5, 600);
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('Turn-based tactics on flooded rice terraces — grove cover, high ground,', cx, 310);
  ctx.fillText('knockbacks into the paddy, and a buffalo spirit that shakes the earth.', cx, 332);

  // Difficulty choice.
  ctx.font = font(12, 900);
  ctx.fillStyle = COLORS.textFaint;
  ctx.fillText('DIFFICULTY', cx, 372);
  const diffs = Object.values(DIFFICULTIES);
  diffs.forEach((d, i) => {
    drawButton(ctx, state, {
      id: `difficulty:${d.id}`,
      x: cx - 258 + i * 176, y: 384, w: 164, h: 52,
      label: d.name, sub: d.note,
      active: state.difficulty.id === d.id,
      primary: state.difficulty.id === d.id,
      fontSize: 17,
    });
  });

  drawButton(ctx, state, {
    id: 'start-campaign', x: cx - 170, y: 458, w: 340, h: 60, primary: true,
    label: '▶  Begin the Campaign', sub: '3 missions · rout, defend, fell the spirit', fontSize: 20,
  });
  drawButton(ctx, state, {
    id: 'how-to-play', x: cx - 170, y: 532, w: 340, h: 48,
    label: state.showHow ? 'Close How to Play' : 'How to Play', fontSize: 16,
  });
  ctx.font = font(12.5, 600);
  ctx.fillStyle = COLORS.textFaint;
  ctx.fillText('Mouse + keyboard · Tab cycles wardens · E ends turn · M mutes', cx, 622);

  if (state.showHow) drawHowToPlay(ctx, state);
}

function drawHowToPlay(ctx, state) {
  const w = 860;
  const h = 560;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panelBox(ctx, x, y, w, h, '#141f3a');
  ctx.textAlign = 'left';
  ctx.font = font(26, 900);
  ctx.fillStyle = COLORS.gold;
  ctx.fillText('How to Play', x + 32, y + 46);
  const sections = [
    ['Your phase', 'Click a warden: blue tiles are its move range (numbers are terrain cost), red tiles are what it can strike. Click a blue tile to move — you may undo before acting — then Attack, use an ability (keys 1-4), or Wait. Tab jumps to the next ready warden; E ends the turn.'],
    ['Forecast first', 'Hover or click a beast in range to see hit %, damage, crit and the counter — with every modifier named (grove cover -20%, high ground +15%, blinded -30%…). Click again to strike. Misses tell you why.'],
    ['Terrain is a weapon', 'Bamboo groves give cover. Terrace rises stretch bows and steady aim. Paddy water is slow and exposing — shove beasts in with the Slinger for bonus damage and Soaked. Lantern light steadies wardens and mends them.'],
    ['Abilities combine', 'Flare blinds a cluster so the pack whiffs; Rain of Arrows softens a cross; Mend keeps the line standing; the Shield Bearer\'s guard aura and Rallying Bell turn a held bridge into a wall. Watch cooldowns.'],
    ['The beasts', 'Boars charge, wolves hunt in packs, mist bats fly the paddy, mire toads spit poison from afar. The Old Buffalo Spirit marks a red ring — move out before its next phase slams it.'],
  ];
  let cy = y + 82;
  for (const [title, body] of sections) {
    ctx.font = font(15.5, 900);
    ctx.fillStyle = COLORS.teal;
    ctx.fillText(title, x + 32, cy);
    ctx.font = font(13.5, 600);
    ctx.fillStyle = COLORS.text;
    const lines = wrapText(ctx, body, w - 64);
    lines.forEach((line, i) => ctx.fillText(line, x + 32, cy + 21 + i * 18));
    cy += 30 + lines.length * 18 + 12;
  }
  drawButton(ctx, state, {
    id: 'how-to-play', x: x + w / 2 - 110, y: y + h - 58, w: 220, h: 44,
    label: 'Back', primary: true, fontSize: 16,
  });
}

export function drawIntroScreen(ctx, state) {
  dimScreen(ctx, 0.58);
  const w = 760;
  const h = 470;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 10;
  panelBox(ctx, x, y, w, h, '#141f3a');
  ctx.textAlign = 'center';
  ctx.font = font(13, 900);
  ctx.fillStyle = COLORS.teal;
  ctx.fillText(`${state.difficulty.name.toUpperCase()} · MISSION ${state.missionIndex + 1} OF 3`, VIEW_W / 2, y + 44);
  ctx.font = `700 36px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(state.mission.title.split('— ')[1] || state.mission.title, VIEW_W / 2, y + 88);
  ctx.font = font(16, 850);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`Objective: ${state.mission.objective}`, VIEW_W / 2, y + 122);
  ctx.font = font(15, 600);
  ctx.fillStyle = COLORS.textDim;
  wrapText(ctx, state.mission.intro, w - 110).forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, y + 158 + i * 23);
  });
  // Squad parade.
  const squad = state.units.filter((u) => u.team === 'player');
  squad.forEach((unit, i) => {
    const cx = VIEW_W / 2 - (squad.length - 1) * 62 + i * 124;
    drawFigure(ctx, unit.classId, unit.cls, cx, y + 330, 1.05, 1, state.time + i);
    ctx.font = font(11.5, 800);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(unit.name, cx, y + 352);
    ctx.font = font(10.5, 650);
    ctx.fillStyle = COLORS.textFaint;
    ctx.fillText(`HP ${unit.maxHp} · ATK ${unit.atk} · MOV ${unit.move}`, cx, y + 368);
  });
  drawButton(ctx, state, {
    id: 'begin-mission', x: VIEW_W / 2 - 150, y: y + h - 72, w: 300, h: 54,
    label: '⚔  To the Terraces', primary: true, fontSize: 18,
  });
}

function drawStars(ctx, cx, cy, stars) {
  for (let i = 0; i < 3; i++) {
    const sx = cx + (i - 1) * 74;
    const lit = i < stars;
    ctx.save();
    ctx.translate(sx, cy);
    ctx.fillStyle = lit ? COLORS.gold : 'rgba(255,255,255,0.14)';
    ctx.strokeStyle = lit ? COLORS.goldDeep : COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? 27 : 11.5;
      const a = -Math.PI / 2 + (p / 10) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawVictoryScreen(ctx, state) {
  dimScreen(ctx, 0.55);
  const w = 680;
  const h = 500;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panelBox(ctx, x, y, w, h, '#16233f');
  const cx = VIEW_W / 2;
  ctx.textAlign = 'center';
  ctx.font = `700 46px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(state.campaignDone ? 'DAWN BREAKS' : 'VICTORY', cx, y + 70);
  ctx.font = font(15.5, 650);
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(
    state.campaignDone
      ? 'The spirit sleeps, the lanterns still burn, and the terraces are yours.'
      : `${state.mission.title} — the terraces hold another night.`,
    cx, y + 100,
  );
  drawStars(ctx, cx, y + 152, state.result.stars);

  const stats = [
    ['Turns taken', `${state.result.turns} (par ${state.mission.parTurns})`],
    ['Wardens lost', String(state.result.lost)],
    ['Beasts felled', String(state.result.kills)],
    ['Difficulty', state.difficulty.name],
  ];
  stats.forEach(([label, value], i) => {
    const sy = y + 216 + i * 34;
    ctx.textAlign = 'left';
    ctx.font = font(15, 700);
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(label, cx - 190, sy);
    ctx.textAlign = 'right';
    ctx.font = font(16, 900);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(value, cx + 190, sy);
  });
  ctx.textAlign = 'center';

  if (!state.campaignDone) {
    drawButton(ctx, state, {
      id: 'next-mission', x: cx - 250, y: y + h - 78, w: 240, h: 54,
      label: 'Next Mission ▶', primary: true, fontSize: 17,
    });
    drawButton(ctx, state, {
      id: 'to-title', x: cx + 10, y: y + h - 78, w: 240, h: 54,
      label: 'Title Screen', fontSize: 16,
    });
  } else {
    drawButton(ctx, state, {
      id: 'replay-campaign', x: cx - 250, y: y + h - 78, w: 240, h: 54,
      label: '↻ Play Again', primary: true, fontSize: 17,
    });
    drawButton(ctx, state, {
      id: 'to-title', x: cx + 10, y: y + h - 78, w: 240, h: 54,
      label: 'Title Screen', fontSize: 16,
    });
  }
}

export function drawDefeatScreen(ctx, state) {
  dimScreen(ctx, 0.66);
  const w = 640;
  const h = 420;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panelBox(ctx, x, y, w, h, '#221a33');
  const cx = VIEW_W / 2;
  ctx.textAlign = 'center';
  ctx.font = `700 46px ${FONT_TITLE}`;
  ctx.fillStyle = '#ff8a7a';
  ctx.fillText('THE LIGHT FAILS', cx, y + 76);
  ctx.font = font(15.5, 650);
  ctx.fillStyle = COLORS.textDim;
  wrapText(ctx, state.defeatReason || 'The beasts take the terraces tonight. The wardens will light the posts again tomorrow.', w - 120)
    .forEach((line, i) => ctx.fillText(line, cx, y + 116 + i * 23));
  ctx.font = font(14, 700);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`Survived to turn ${state.turn} · Beasts felled ${state.stats.kills}`, cx, y + 196);
  drawButton(ctx, state, {
    id: 'retry-mission', x: cx - 250, y: y + h - 86, w: 240, h: 54,
    label: '↻ Retry Mission', primary: true, fontSize: 17,
  });
  drawButton(ctx, state, {
    id: 'to-title', x: cx + 10, y: y + h - 86, w: 240, h: 54,
    label: 'Title Screen', fontSize: 16,
  });
}
