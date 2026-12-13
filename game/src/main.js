// Terrace Guard — game state and rules orchestration. Owns the battle:
// selection, movement, targeting with forecast confirmation, ability
// resolution, the animated enemy phase, mission win/lose, and the frame
// loop that draws board, units, effects and HUD in order.

import { BOARD_X, BOARD_Y, COLORS, DIFFICULTIES, TILE, tileCenterX, tileCenterY } from './config.js';
import { createRng, seedFromQuery } from './rng.js';
import { terrainAt } from './terrain.js';
import { ABILITIES, effectiveMove, makeUnit, resetUnitIds } from './units.js';
import { MISSIONS, buildBoard, missionByIndex } from './missions.js';
import { areaTiles, discTiles, key, manhattan, pathTo, rangeTiles, reachableTiles, threatTiles, unitAt } from './pathfinding.js';
import { canCounter, forecastAttack, inWeaponRange, rollStrike, weaponRange } from './combat.js';
import { enemyPhaseOrder, planEnemyAction } from './enemy-ai.js';
import { allActed, nextReadyUnit, readyUnits } from './turn-order.js';
import { drawAttackRange, drawBoardTiles, drawCursor, drawMoveRange, drawPathPreview, drawSelectedRing, drawTargetTiles, drawTelegraph } from './render-board.js';
import { drawUnit } from './render-units.js';
import { createEffects, drawBackdrop, drawBanner, drawEffects, showBanner, spawnFloater, spawnParticles, spawnProjectile, updateEffects } from './render-effects.js';
import { drawDefeatScreen, drawIntroScreen, drawSidePanel, drawTitleScreen, drawTopBar, drawVictoryScreen } from './hud.js';
import { attachInput, buttonAt } from './input.js';
import { isMuted, sfx, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

const state = {
  screen: 'title',
  showHow: false,
  difficulty: DIFFICULTIES.normal,
  missionIndex: 0,
  mission: MISSIONS[0],
  board: null,
  units: [],
  turn: 1,
  phase: 'player',
  selected: null,
  mode: 'idle', // idle | move | target | ability | confirm
  pendingAbility: null,
  reachable: new Map(),
  threat: [],
  forecast: null,
  hoverTile: null,
  hoverUnit: null,
  hoverTerrain: null,
  hoverButton: null,
  cursorTile: { col: 2, row: 4 },
  pathPreview: null,
  areaPreview: null,
  targetTiles: [],
  log: [],
  stats: { kills: 0, lost: 0 },
  result: { stars: 0, turns: 0, lost: 0, kills: 0 },
  campaignDone: false,
  defeatReason: '',
  confirmEndTurn: false,
  busy: false,
  muted: false,
  hint: '',
  buttons: [],
  time: 0,
  rng: createRng(seedFromQuery(params)),
  fx: createEffects(),
  preMove: null,
  shotMode: params.get('shot'),
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const unitCenter = (unit) => ({
  x: BOARD_X + unit.px * TILE + TILE / 2,
  y: BOARD_Y + unit.py * TILE + TILE / 2 - 14,
});

function log(text, color) {
  state.log.push({ text, color });
  if (state.log.length > 30) state.log.shift();
  if (statusEl) statusEl.textContent = text;
}

// --- Mission setup -----------------------------------------------------------

function startMission(index, { skipIntro = false } = {}) {
  state.missionIndex = index;
  state.mission = missionByIndex(index);
  state.board = buildBoard(state.mission);
  resetUnitIds();
  state.units = [
    ...state.mission.players.map(([cls, col, row]) => makeUnit(cls, col, row, state.difficulty)),
    ...state.mission.enemies.map(([cls, col, row]) => makeUnit(cls, col, row, state.difficulty)),
  ];
  state.turn = 1;
  state.phase = 'player';
  state.selected = null;
  state.mode = 'idle';
  state.pendingAbility = null;
  state.forecast = null;
  state.log = [];
  state.stats = { kills: 0, lost: 0 };
  state.campaignDone = false;
  state.confirmEndTurn = false;
  state.busy = false;
  state.fx = createEffects();
  state.screen = skipIntro ? 'battle' : 'intro';
  if (skipIntro) beginBattle();
}

function beginBattle() {
  state.screen = 'battle';
  log(`Objective: ${state.mission.objective}`, COLORS.gold);
  showBanner(state.fx, 'PLAYER PHASE', state.mission.objective, COLORS.teal);
  sfx.phase();
  const first = readyUnits(state.units, 'player')[0];
  if (first) selectUnit(first);
}

// --- Selection and movement --------------------------------------------------

function computeRanges(unit) {
  if (unit.moved || unit.acted) {
    state.reachable = new Map([[key(unit.col, unit.row), { col: unit.col, row: unit.row, cost: 0, prev: null }]]);
  } else {
    state.reachable = reachableTiles(state.board, state.units, unit, effectiveMove(unit));
  }
  const { min, max } = weaponRange(state.board, unit, null);
  state.threat = threatTiles(state.board, state.reachable, min, max);
}

function selectUnit(unit) {
  state.selected = unit;
  state.pendingAbility = null;
  state.forecast = null;
  state.areaPreview = null;
  state.targetTiles = [];
  state.confirmEndTurn = false;
  if (unit && unit.team === 'player' && !unit.acted && state.phase === 'player') {
    state.mode = 'move';
    computeRanges(unit);
    state.hint = unit.moved
      ? 'Moved. Attack, use an ability, or Wait.'
      : 'Blue: move range. Red: strike range. Click a tile or a beast.';
  } else {
    state.mode = 'idle';
    state.reachable = new Map();
    state.threat = [];
    state.hint = unit && unit.team === 'enemy'
      ? `${unit.name}: ${unit.cls.trait}`
      : 'Select a warden to command.';
  }
  if (unit) state.cursorTile = { col: unit.col, row: unit.row };
}

function clearSelection() {
  state.selected = null;
  state.mode = 'idle';
  state.pendingAbility = null;
  state.forecast = null;
  state.reachable = new Map();
  state.threat = [];
  state.targetTiles = [];
  state.areaPreview = null;
  state.pathPreview = null;
}

// Slide a unit along a tile path; resolves when it arrives.
function slideAlong(unit, path, stepMs = 105) {
  return new Promise((resolve) => {
    if (!path || path.length < 2) {
      unit.px = unit.col;
      unit.py = unit.row;
      resolve();
      return;
    }
    const steps = path.slice(1);
    let i = 0;
    const from = { x: unit.px, y: unit.py };
    let start = performance.now();
    function frame(now) {
      const k = Math.min(1, (now - start) / stepMs);
      const target = steps[i];
      unit.px = from.x + (target.col - from.x) * k;
      unit.py = from.y + (target.row - from.y) * k;
      unit.facing = target.col > from.x ? 1 : target.col < from.x ? -1 : unit.facing;
      if (k >= 1) {
        i++;
        if (i >= steps.length) {
          unit.px = unit.col;
          unit.py = unit.row;
          resolve();
          return;
        }
        from.x = unit.px;
        from.y = unit.py;
        start = now;
        sfx.step();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

async function moveSelectedTo(node) {
  const unit = state.selected;
  if (!unit || state.busy) return;
  const path = pathTo(node);
  state.preMove = { col: unit.col, row: unit.row };
  state.busy = true;
  state.pathPreview = null;
  unit.col = node.col;
  unit.row = node.row;
  unit.moved = true;
  unit.movedTiles = path.length - 1;
  const destTerrain = terrainAt(state.board, node.col, node.row);
  if (destTerrain.wet) sfx.splash();
  await slideAlong(unit, path);
  if (destTerrain.swift) unit.status.swift = 2;
  state.busy = false;
  computeRanges(unit);
  state.mode = 'move';
  state.hint = 'Moved. Attack, use an ability, Wait — or undo the move.';
  refreshForecast();
}

function undoMove() {
  const unit = state.selected;
  if (!unit || !unit.moved || unit.acted || !state.preMove) return;
  unit.col = state.preMove.col;
  unit.row = state.preMove.row;
  unit.px = unit.col;
  unit.py = unit.row;
  unit.moved = false;
  unit.movedTiles = 0;
  state.preMove = null;
  computeRanges(unit);
  sfx.cancel();
  log(`${unit.name} steps back.`, COLORS.textDim);
}

// --- Forecast and strikes ------------------------------------------------------

function buildForecast(attacker, defender, ability) {
  const result = forecastAttack(state.board, attacker, defender, {
    ability, allies: state.units, movedTiles: attacker.movedTiles,
  });
  let counter = null;
  if (!ability || ability.kind === 'strike') {
    if (canCounter(state.board, defender, attacker)) {
      counter = forecastAttack(state.board, defender, attacker, {
        allies: state.units, isCounter: true,
      });
    }
  }
  return { attacker, defender, result, counter, ability: ability || null };
}

// Recompute the hover forecast from the current hover/cursor tile.
function refreshForecast() {
  if (state.mode === 'confirm') return;
  const unit = state.selected;
  const tile = state.hoverTile || state.cursorTile;
  state.forecast = null;
  state.areaPreview = null;
  if (!unit || unit.team !== 'player' || unit.acted || state.phase !== 'player' || !tile) return;
  const target = unitAt(state.units, tile.col, tile.row);
  const ability = state.pendingAbility ? ABILITIES[state.pendingAbility] : null;
  state.abilityPreview = null;
  if (ability && (ability.area || ability.kind === 'heal')) {
    if (inWeaponRange(state.board, unit, tile, ability)) {
      state.areaPreview = ability.area
        ? areaTiles(state.board, tile.col, tile.row, ability.area)
        : [tile];
      const caught = state.areaPreview
        .map((t) => unitAt(state.units, t.col, t.row))
        .filter((u) => u && u.team === (ability.kind === 'heal' ? 'player' : 'enemy'));
      state.abilityPreview = { ability, targets: caught, tile };
    }
    return;
  }
  if (target && target.team === 'enemy' && inWeaponRange(state.board, unit, target, ability)) {
    state.forecast = buildForecast(unit, target, ability);
  }
}

function applyDamage(target, amount, color) {
  target.hp -= amount;
  target.flash = 0.32;
  const c = unitCenter(target);
  spawnParticles(state.fx, c.x, c.y, {
    count: 14, color: color || '#ffb84d', speed: 150, life: 0.5, size: 3.2,
  });
  if (target.hp <= 0 && target.alive) {
    target.hp = 0;
    target.alive = false;
    spawnParticles(state.fx, c.x, c.y, { count: 30, color: '#c8d6f2', speed: 190, life: 0.85, size: 3.6 });
    spawnFloater(state.fx, c.x, c.y - 34, 'FELLED!', { color: COLORS.gold, size: 22 });
    sfx.death();
    if (target.team === 'enemy') state.stats.kills++;
    else state.stats.lost++;
    log(`${target.name} is felled!`, target.team === 'enemy' ? COLORS.teal : '#ff8a7a');
  }
}

// One animated strike, including projectile, impact feedback and statuses.
async function animateStrike(attacker, defender, ability, isCounter = false) {
  const ranged = manhattan(attacker, defender) > 1;
  attacker.facing = defender.col >= attacker.col ? 1 : -1;
  const roll = rollStrike(state.board, attacker, defender, state.rng, {
    ability, allies: state.units, movedTiles: attacker.movedTiles, isCounter,
  });
  if (ranged) {
    const kind = attacker.classId === 'bow' ? 'arrow'
      : attacker.classId === 'slinger' ? 'stone'
        : attacker.classId === 'toad' ? 'spit' : 'flareBolt';
    if (kind === 'arrow') sfx.bow();
    else sfx.swing();
    await new Promise((resolve) => {
      spawnProjectile(state.fx, unitCenter(attacker), unitCenter(defender), {
        kind, dur: 0.36, onArrive: resolve,
      });
    });
  } else {
    attacker.lunge = 0.001;
    sfx.swing();
    await sleep(210);
  }
  const c = unitCenter(defender);
  if (!roll.hit) {
    sfx.miss();
    spawnFloater(state.fx, c.x, c.y - 40, `MISS — ${roll.reason}`, { color: '#b9c2dc', size: 17 });
    log(`${attacker.name} misses ${defender.name} (${roll.reason}).`, COLORS.textDim);
    return roll;
  }
  if (roll.crit) sfx.crit();
  else sfx.hit();
  state.fx.shake = Math.max(state.fx.shake, roll.crit ? 7 : 3.5);
  spawnFloater(state.fx, c.x, c.y - 42, roll.crit ? `CRIT ${roll.damage}!` : `-${roll.damage}`, {
    color: roll.crit ? '#ffd76a' : '#ffffff', size: roll.crit ? 27 : 23,
  });
  log(
    `${attacker.name} hits ${defender.name} for ${roll.damage}${roll.crit ? ' (critical!)' : ''}.`,
    attacker.team === 'player' ? COLORS.text : '#ffb0a0',
  );
  applyDamage(defender, roll.damage);
  // On-hit riders.
  if (defender.alive) {
    if (attacker.cls.poison && !ability) {
      defender.status.poison = 2;
      spawnFloater(state.fx, c.x, c.y - 66, 'POISONED', { color: '#9ee86a', size: 15 });
    }
    if (ability && ability.slow) {
      defender.status.slow = 2;
      spawnFloater(state.fx, c.x, c.y - 66, 'SLOWED', { color: '#8ac8ff', size: 15 });
    }
    if (ability && ability.stunChance && state.rng.chance(ability.stunChance)) {
      defender.status.stun = 1;
      spawnFloater(state.fx, c.x, c.y - 66, 'STUNNED', { color: '#ffe89a', size: 16 });
      log(`${defender.name} is stunned and will lose its phase.`, COLORS.gold);
    }
    if (ability && ability.knockback) {
      await knockback(attacker, defender, ability.knockback);
    }
  }
  await sleep(240);
  return roll;
}

async function knockback(attacker, defender, tiles) {
  if (defender.status.brace > 0) {
    const c = unitCenter(defender);
    spawnFloater(state.fx, c.x, c.y - 62, 'BRACED!', { color: '#c8d6f2', size: 15 });
    return;
  }
  const dc = Math.sign(defender.col - attacker.col);
  const dr = dc === 0 ? Math.sign(defender.row - attacker.row) : 0;
  const path = [{ col: defender.col, row: defender.row }];
  for (let i = 0; i < tiles; i++) {
    const nc = defender.col + dc;
    const nr = defender.row + dr;
    const terrain = terrainAt(state.board, nc, nr);
    const blocked = nc < 0 || nr < 0 || nc >= state.board.cols || nr >= state.board.rows ||
      terrain.blocks || unitAt(state.units, nc, nr);
    if (blocked) {
      const c = unitCenter(defender);
      spawnFloater(state.fx, c.x, c.y - 62, 'SLAM -2', { color: '#ffb84d', size: 16 });
      log(`${defender.name} slams into an obstacle (-2).`, COLORS.textDim);
      applyDamage(defender, 2);
      break;
    }
    defender.col = nc;
    defender.row = nr;
    path.push({ col: nc, row: nr });
  }
  if (path.length > 1) await slideAlong(defender, path, 90);
  const landed = terrainAt(state.board, defender.col, defender.row);
  if (defender.alive && landed.wet && !defender.flying) {
    const c = unitCenter(defender);
    sfx.splash();
    spawnParticles(state.fx, c.x, c.y + 16, { count: 18, color: '#8ac8ff', speed: 130, life: 0.6 });
    spawnFloater(state.fx, c.x, c.y - 62, 'INTO THE PADDY -4', { color: '#8ac8ff', size: 16 });
    log(`${defender.name} is shoved into the paddy (-4, Soaked).`, COLORS.teal);
    defender.status.soaked = 2;
    applyDamage(defender, 4, '#8ac8ff');
  }
}

// Full player action: strike (+ counter), then mark acted and advance.
async function executeStrike(attacker, defender, ability) {
  if (state.busy) return;
  state.busy = true;
  state.forecast = null;
  state.mode = 'idle';
  try {
    await animateStrike(attacker, defender, ability);
    if (defender.alive && attacker.alive && (!ability || ability.kind === 'strike') &&
        canCounter(state.board, defender, attacker)) {
      await sleep(160);
      log(`${defender.name} counters!`, COLORS.textDim);
      await animateStrike(defender, attacker, null, true);
    }
    if (ability) attacker.cooldowns[ability.id] = ability.cooldown;
  } finally {
    state.busy = false;
  }
  finishAction(attacker);
}

async function executeAreaAbility(unit, ability, tile) {
  if (state.busy) return;
  state.busy = true;
  state.areaPreview = null;
  const tiles = areaTiles(state.board, tile.col, tile.row, ability.area);
  const targets = tiles
    .map((t) => unitAt(state.units, t.col, t.row))
    .filter((u) => u && u.team === 'enemy');
  try {
    if (ability.kind === 'flare') {
      sfx.flare();
      state.fx.flash = 0.9;
      state.fx.flashColor = '255,240,200';
      const cx = tileCenterX(tile.col);
      const cy = tileCenterY(tile.row);
      spawnParticles(state.fx, cx, cy - 14, { count: 42, color: '#ffe89a', speed: 260, life: 0.7, size: 3.4, gravity: 60 });
      spawnFloater(state.fx, cx, cy - 52, 'FLARE BURST!', { color: COLORS.gold, size: 22 });
      await sleep(320);
      for (const target of targets) {
        const c = unitCenter(target);
        spawnFloater(state.fx, c.x, c.y - 60, 'BLINDED -30%', { color: '#ffd76a', size: 15 });
        target.status.blind = 2;
        applyDamage(target, ability.dmg, '#ffe89a');
      }
      log(`Flare Burst blinds ${targets.length} beast${targets.length === 1 ? '' : 's'}.`, COLORS.gold);
    } else if (ability.kind === 'rain') {
      sfx.bow();
      await Promise.all(tiles.map((t, i) => new Promise((resolve) => {
        setTimeout(() => {
          spawnProjectile(state.fx,
            { x: unitCenter(unit).x, y: unitCenter(unit).y - 30 },
            { x: tileCenterX(t.col), y: tileCenterY(t.row) - 8 },
            { kind: 'arrow', dur: 0.4, onArrive: resolve });
        }, i * 70);
      })));
      for (const target of targets) {
        const roll = rollStrike(state.board, unit, target, state.rng, {
          ability, allies: state.units,
        });
        const c = unitCenter(target);
        if (roll.hit) {
          spawnFloater(state.fx, c.x, c.y - 42, `-${roll.damage}`, { color: '#ffffff', size: 21 });
          applyDamage(target, roll.damage);
        } else {
          spawnFloater(state.fx, c.x, c.y - 42, `MISS — ${roll.reason}`, { color: '#b9c2dc', size: 15 });
        }
      }
      log(`Rain of Arrows falls on ${targets.length} beast${targets.length === 1 ? '' : 's'}.`, COLORS.text);
      sfx.hit();
    }
    unit.cooldowns[ability.id] = ability.cooldown;
    await sleep(260);
  } finally {
    state.busy = false;
  }
  finishAction(unit);
}

async function executeHeal(unit, ability, target) {
  if (state.busy) return;
  state.busy = true;
  try {
    sfx.heal();
    const healed = Math.min(ability.heal, target.maxHp - target.hp);
    target.hp += healed;
    const c = unitCenter(target);
    spawnParticles(state.fx, c.x, c.y + 10, {
      count: 22, color: '#8affc0', speed: 60, life: 0.9, size: 3, gravity: -140,
    });
    spawnFloater(state.fx, c.x, c.y - 46, `+${healed} HP`, { color: '#8affc0', size: 22 });
    log(`${unit.name} mends ${target.name} for ${healed} HP.`, COLORS.teal);
    unit.cooldowns[ability.id] = ability.cooldown;
    await sleep(420);
  } finally {
    state.busy = false;
  }
  finishAction(unit);
}

function executeSelfAbility(unit, ability) {
  if (ability.kind === 'brace') {
    unit.status.brace = 1;
    const c = unitCenter(unit);
    spawnFloater(state.fx, c.x, c.y - 52, 'BRACED +4 DEF', { color: '#c8d6f2', size: 17 });
    log(`${unit.name} braces behind the spear.`, COLORS.text);
    sfx.select();
  } else if (ability.kind === 'rally') {
    sfx.phase();
    let rallied = 0;
    for (const ally of state.units) {
      if (ally.alive && ally.team === 'player' && ally !== unit && manhattan(ally, unit) === 1) {
        ally.status.rallyAtk = 1;
        ally.status.blind = 0;
        ally.status.poison = 0;
        rallied++;
        const c = unitCenter(ally);
        spawnFloater(state.fx, c.x, c.y - 52, 'RALLIED +3 ATK', { color: '#ffb84d', size: 15 });
        spawnParticles(state.fx, c.x, c.y, { count: 12, color: '#ffb84d', speed: 90, life: 0.6, gravity: -60 });
      }
    }
    log(`Rallying Bell: ${rallied} ${rallied === 1 ? 'ally' : 'allies'} +3 attack, cleansed.`, COLORS.gold);
  }
  unit.cooldowns[ability.id] = ability.cooldown;
  finishAction(unit);
}

function finishAction(unit) {
  unit.acted = true;
  state.preMove = null;
  if (checkMissionEnd()) return;
  const next = nextReadyUnit(state.units, unit);
  if (next && next !== unit) {
    selectUnit(next);
  } else if (allActed(state.units, 'player')) {
    clearSelection();
    state.hint = 'All wardens have acted. End the turn (E).';
  } else {
    selectUnit(unit);
  }
  refreshForecast();
}

// --- Phases, enemy turn, mission end -------------------------------------------

function tickStatusesEndOfPhase(team) {
  for (const unit of state.units) {
    if (!unit.alive || unit.team !== team) continue;
    for (const k of ['blind', 'poison', 'slow', 'soaked', 'stun', 'rallyAtk', 'swift']) {
      if (unit.status[k] > 0) unit.status[k]--;
    }
  }
  if (team === 'enemy') {
    for (const unit of state.units) {
      if (unit.team === 'player' && unit.status.brace > 0) unit.status.brace--;
    }
  }
}

function poisonTicks(team) {
  for (const unit of state.units) {
    if (unit.alive && unit.team === team && unit.status.poison > 0) {
      const c = unitCenter(unit);
      spawnFloater(state.fx, c.x, c.y - 52, 'POISON -3', { color: '#9ee86a', size: 16 });
      log(`Poison bites ${unit.name} for 3.`, '#9ee86a');
      applyDamage(unit, 3, '#9ee86a');
    }
  }
}

async function endTurn() {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.busy) return;
  const ready = readyUnits(state.units, 'player').length;
  if (ready > 0 && !state.confirmEndTurn) {
    state.confirmEndTurn = true;
    sfx.ui();
    return;
  }
  state.confirmEndTurn = false;
  clearSelection();
  tickStatusesEndOfPhase('player');
  state.phase = 'enemy';
  showBanner(state.fx, 'ENEMY PHASE', 'The dusk beasts move', '#ff8a7a');
  sfx.phase();
  state.busy = true;
  try {
    await sleep(750);
    poisonTicks('enemy');
    if (checkMissionEnd()) return;
    for (const beast of enemyPhaseOrder(state.units)) {
      if (!beast.alive) continue;
      if (checkMissionEnd()) return;
      await enemyActivation(beast);
      await sleep(180);
    }
  } finally {
    state.busy = false;
  }
  if (checkMissionEnd()) return;
  tickStatusesEndOfPhase('enemy');
  startPlayerPhase();
}

async function enemyActivation(beast) {
  beast.acted = true;
  const c = unitCenter(beast);
  if (beast.status.stun > 0) {
    spawnFloater(state.fx, c.x, c.y - 52, 'STUNNED — skips', { color: '#ffe89a', size: 16 });
    log(`${beast.name} is stunned and loses its phase.`, COLORS.gold);
    await sleep(420);
    return;
  }
  // Boss stomp resolves first: the ring marked last phase slams shut.
  if (beast.cls.boss && beast.stompTelegraph && beast.stompTelegraph.length > 0) {
    await resolveStomp(beast);
    beast.stompTelegraph = null;
    if (checkMissionEnd()) return;
  }
  const plan = planEnemyAction(state.board, state.units, beast, state.mission, state.rng);
  const from = { col: beast.col, row: beast.row };
  beast.col = plan.dest.col;
  beast.row = plan.dest.row;
  beast.movedTiles = plan.path.length - 1;
  if (plan.path.length > 1) {
    await slideAlong(beast, plan.path, 88);
  }
  if (plan.target && plan.target.alive) {
    await animateStrike(beast, plan.target, null);
    if (plan.target.alive && beast.alive && canCounter(state.board, plan.target, beast)) {
      await sleep(150);
      log(`${plan.target.name} counters!`, COLORS.textDim);
      await animateStrike(plan.target, beast, null, true);
    }
  } else if (plan.lantern && plan.lantern.hp > 0) {
    beast.lunge = 0.001;
    beast.facing = plan.lantern.col >= beast.col ? 1 : -1;
    sfx.hit();
    await sleep(230);
    const dmg = Math.max(1, beast.atk - 1);
    plan.lantern.hp -= dmg;
    const lx = tileCenterX(plan.lantern.col);
    const ly = tileCenterY(plan.lantern.row);
    spawnParticles(state.fx, lx, ly - 12, { count: 18, color: '#ffb84d', speed: 150, life: 0.6 });
    spawnFloater(state.fx, lx, ly - 48, `LANTERN -${dmg}`, { color: '#ffb84d', size: 17 });
    if (plan.lantern.hp <= 0) {
      plan.lantern.hp = 0;
      log('A lantern post is snuffed out!', '#ff8a7a');
      showBanner(state.fx, 'LANTERN LOST', `${state.board.lanterns.filter((l) => l.hp > 0).length} still burning`, '#ff8a7a');
    } else {
      log(`${beast.name} mauls a lantern post (-${dmg}).`, '#ffb0a0');
    }
    await sleep(300);
  }
  // Boss marks its next stomp ring at the end of its activation.
  if (beast.cls.boss && beast.alive) {
    if (beast.stompCooldown > 0) {
      beast.stompCooldown--;
    } else {
      beast.stompTelegraph = discTiles(state.board, beast.col, beast.row, 2);
      beast.stompCooldown = 1;
      const bc = unitCenter(beast);
      spawnFloater(state.fx, bc.x, bc.y - 92, 'EARTHSHAKER — MOVE!', { color: '#ff8a7a', size: 18 });
      log('The Old Buffalo Spirit marks the earth — leave the red ring!', '#ff8a7a');
      sfx.stomp();
      await sleep(420);
    }
  }
  beast.movedTiles = 0;
  void from;
}

async function resolveStomp(beast) {
  const tiles = beast.stompTelegraph;
  showBanner(state.fx, 'EARTHSHAKER!', 'The marked earth slams shut', '#ff8a7a');
  sfx.stomp();
  state.fx.shake = 13;
  await sleep(420);
  for (const t of tiles) {
    const x = tileCenterX(t.col);
    const y = tileCenterY(t.row);
    spawnParticles(state.fx, x, y + 14, { count: 10, color: '#c9a876', speed: 150, life: 0.65, size: 3.6 });
  }
  for (const unit of state.units) {
    if (!unit.alive || unit.team !== 'player') continue;
    if (tiles.some((t) => t.col === unit.col && t.row === unit.row)) {
      const c = unitCenter(unit);
      spawnFloater(state.fx, c.x, c.y - 52, `STOMP -${beast.cls.stomp}`, { color: '#ff8a7a', size: 21 });
      log(`Earthshaker slams ${unit.name} for ${beast.cls.stomp}.`, '#ff8a7a');
      applyDamage(unit, beast.cls.stomp, '#c9a876');
    }
  }
  await sleep(420);
}

function startPlayerPhase() {
  state.turn++;
  state.phase = 'player';
  // Survive objective: dawn after the final turn.
  if (state.mission.objectiveKind === 'survive' && state.turn > state.mission.surviveTurns) {
    winMission('Dawn breaks over the water — the lanterns held.');
    return;
  }
  for (const unit of state.units) {
    unit.acted = false;
    unit.moved = false;
    unit.movedTiles = 0;
    if (unit.team === 'player') {
      for (const id of Object.keys(unit.cooldowns)) {
        if (unit.cooldowns[id] > 0) unit.cooldowns[id]--;
      }
    }
  }
  // Waves arrive at the field edge.
  for (const wave of state.mission.waves) {
    if (wave.turn === state.turn) {
      for (const [cls, col, row] of wave.spawns) {
        if (!unitAt(state.units, col, row)) {
          const beast = makeUnit(cls, col, row, state.difficulty);
          state.units.push(beast);
          const c = unitCenter(beast);
          spawnParticles(state.fx, c.x, c.y, { count: 20, color: '#b9a8e8', speed: 130, life: 0.7 });
          spawnFloater(state.fx, c.x, c.y - 50, 'A BEAST ARRIVES', { color: '#d8b8ff', size: 15 });
        }
      }
      log('More beasts slip in from the dark!', '#d8b8ff');
      showBanner(state.fx, 'REINFORCEMENTS', 'More dusk beasts arrive', '#d8b8ff');
    }
  }
  poisonTicks('player');
  // Lantern light mends wardens at the start of their phase.
  for (const unit of state.units) {
    if (!unit.alive || unit.team !== 'player' || unit.hp >= unit.maxHp) continue;
    const nearLamp = state.board.lanterns.some(
      (l) => l.hp > 0 && Math.abs(l.col - unit.col) + Math.abs(l.row - unit.row) <= 2,
    );
    if (nearLamp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + 2);
      const c = unitCenter(unit);
      spawnFloater(state.fx, c.x, c.y - 50, '+2 lantern mend', { color: '#ffe89a', size: 13.5 });
    }
  }
  if (checkMissionEnd()) return;
  showBanner(state.fx, 'PLAYER PHASE', `Turn ${state.turn} — ${state.mission.objective}`, COLORS.teal);
  sfx.phase();
  log(`Turn ${state.turn}. Your move, warden-keeper.`, COLORS.textDim);
  const first = readyUnits(state.units, 'player')[0];
  if (first) selectUnit(first);
}

function winMission(note) {
  if (state.screen === 'victory') return;
  const lost = state.stats.lost;
  let stars = 3;
  if (lost > 0) stars--;
  if (state.turn > state.mission.parTurns) stars--;
  stars = Math.max(1, stars);
  state.result = { stars, turns: state.turn, lost, kills: state.stats.kills };
  state.campaignDone = state.missionIndex >= MISSIONS.length - 1;
  state.screen = 'victory';
  clearSelection();
  sfx.victory();
  if (note) log(note, COLORS.gold);
}

function loseMission(reason) {
  if (state.screen === 'defeat') return;
  state.defeatReason = reason;
  state.screen = 'defeat';
  clearSelection();
  sfx.defeat();
}

// Returns true when the mission just ended.
function checkMissionEnd() {
  if (state.screen !== 'battle') return state.screen === 'victory' || state.screen === 'defeat';
  const playersAlive = state.units.some((u) => u.alive && u.team === 'player');
  const enemiesAlive = state.units.filter((u) => u.alive && u.team === 'enemy');
  if (!playersAlive) {
    loseMission('Every warden has fallen, and the mist takes the terraces. Light the posts again and retry.');
    return true;
  }
  if (state.mission.objectiveKind === 'survive' &&
      state.board.lanterns.every((l) => l.hp <= 0)) {
    loseMission('The last lantern is snuffed out. Without the light, the village cannot hold.');
    return true;
  }
  if (state.mission.objectiveKind === 'boss' &&
      !enemiesAlive.some((u) => u.cls.boss)) {
    winMission('The Old Buffalo Spirit bows its great head and sleeps.');
    return true;
  }
  if (enemiesAlive.length === 0) {
    winMission('The last beast flees into the bamboo.');
    return true;
  }
  return false;
}

// --- Player input --------------------------------------------------------------

function beginAbility(unit, abilityId) {
  const ability = ABILITIES[abilityId];
  if (!ability || (unit.cooldowns[abilityId] || 0) > 0) return;
  if (ability.self) {
    executeSelfAbility(unit, ability);
    return;
  }
  state.pendingAbility = abilityId;
  state.mode = 'ability';
  state.forecast = null;
  const { min, max } = weaponRange(state.board, unit, ability);
  state.targetTiles = rangeTiles(state.board, unit.col, unit.row, min, max);
  state.hint = `${ability.name}: ${ability.blurb} Click a highlighted tile.`;
  sfx.select();
  refreshForecast();
}

function beginAttackTargeting(unit) {
  state.pendingAbility = null;
  state.mode = 'target';
  const { min, max } = weaponRange(state.board, unit, null);
  state.targetTiles = rangeTiles(state.board, unit.col, unit.row, min, max);
  state.hint = 'Attack: click a beast in the red tiles to preview, click again to strike.';
  sfx.select();
  refreshForecast();
}

function cancelMode() {
  if (state.mode === 'confirm') {
    state.mode = state.pendingAbility ? 'ability' : 'target';
    refreshForecast();
    sfx.cancel();
    return;
  }
  if (state.mode === 'ability' || state.mode === 'target') {
    state.pendingAbility = null;
    state.mode = 'move';
    state.targetTiles = [];
    state.areaPreview = null;
    refreshForecast();
    sfx.cancel();
    return;
  }
  if (state.selected) {
    clearSelection();
    sfx.cancel();
  }
}

function boardClick(tile) {
  if (state.screen !== 'battle' || state.busy || state.phase !== 'player' || !tile) return;
  state.cursorTile = tile;
  const clicked = unitAt(state.units, tile.col, tile.row);
  const unit = state.selected;
  const ability = state.pendingAbility ? ABILITIES[state.pendingAbility] : null;

  // Confirming a locked forecast by clicking the same beast again.
  if (state.mode === 'confirm' && state.forecast && clicked === state.forecast.defender) {
    const { attacker, defender, ability: ab } = state.forecast;
    executeStrike(attacker, defender, ab);
    return;
  }

  if (unit && unit.team === 'player' && !unit.acted) {
    // Ability targeting.
    if (state.mode === 'ability' && ability) {
      if (ability.kind === 'heal') {
        if (clicked && clicked.team === 'player' && clicked.hp < clicked.maxHp &&
            inWeaponRange(state.board, unit, clicked, ability)) {
          executeHeal(unit, ability, clicked);
          return;
        }
        state.hint = 'Mend needs a wounded ally in range.';
        return;
      }
      if (ability.area) {
        if (inWeaponRange(state.board, unit, tile, ability)) {
          executeAreaAbility(unit, ability, tile);
          return;
        }
        state.hint = `${ability.name} cannot reach that tile.`;
        return;
      }
      if (clicked && clicked.team === 'enemy' && inWeaponRange(state.board, unit, clicked, ability)) {
        state.forecast = buildForecast(unit, clicked, ability);
        state.mode = 'confirm';
        sfx.select();
        return;
      }
      state.hint = `${ability.name}: pick a beast in the red tiles.`;
      return;
    }
    // Plain attack: click a beast in reach to lock the forecast.
    if (clicked && clicked.team === 'enemy') {
      if (inWeaponRange(state.board, unit, clicked, null)) {
        state.forecast = buildForecast(unit, clicked, null);
        state.mode = 'confirm';
        sfx.select();
      } else if (state.threat.some((t) => t.col === tile.col && t.row === tile.row)) {
        state.hint = `${clicked.name} is in strike range after a move — move closer first.`;
        selectUnit(clicked);
        state.hint = `${clicked.name}: ${clicked.cls.trait} Move a warden into reach, then strike.`;
      } else {
        selectUnit(clicked);
      }
      return;
    }
    // Movement.
    if (!unit.moved && state.mode === 'move') {
      const node = state.reachable.get(key(tile.col, tile.row));
      if (node && node.cost > 0) {
        moveSelectedTo(node);
        return;
      }
    }
  }

  if (clicked) {
    selectUnit(clicked);
    sfx.select();
  } else {
    clearSelection();
  }
  refreshForecast();
}

function handleButton(id) {
  if (id === 'mute') {
    state.muted = toggleMute();
    return;
  }
  if (id.startsWith('difficulty:')) {
    state.difficulty = DIFFICULTIES[id.split(':')[1]];
    sfx.ui();
    return;
  }
  switch (id) {
    case 'start-campaign':
      state.showHow = false;
      startMission(0);
      sfx.phase();
      break;
    case 'how-to-play':
      state.showHow = !state.showHow;
      sfx.ui();
      break;
    case 'begin-mission':
      beginBattle();
      break;
    case 'next-mission':
      startMission(state.missionIndex + 1);
      break;
    case 'replay-campaign':
      startMission(0);
      break;
    case 'retry-mission':
      startMission(state.missionIndex);
      break;
    case 'to-title':
      state.screen = 'title';
      startMission(0);
      state.screen = 'title';
      break;
    case 'end-turn':
      endTurn();
      break;
    case 'attack':
      if (state.selected) beginAttackTargeting(state.selected);
      break;
    case 'wait':
      if (state.selected && !state.busy) {
        log(`${state.selected.name} waits, lantern raised.`, COLORS.textDim);
        sfx.ui();
        finishAction(state.selected);
      }
      break;
    case 'undo-move':
      undoMove();
      break;
    default:
      if (id.startsWith('ability:') && state.selected && !state.busy) {
        beginAbility(state.selected, id.split(':')[1]);
      }
  }
}

function handleAction(action) {
  if (action === 'mute') {
    state.muted = toggleMute();
    return;
  }
  if (state.screen === 'title') {
    if (action === 'confirm') handleButton(state.showHow ? 'how-to-play' : 'start-campaign');
    if (action === 'cancel' && state.showHow) state.showHow = false;
    return;
  }
  if (state.screen === 'intro') {
    if (action === 'confirm') beginBattle();
    return;
  }
  if (state.screen === 'victory') {
    if (action === 'confirm') handleButton(state.campaignDone ? 'replay-campaign' : 'next-mission');
    return;
  }
  if (state.screen === 'defeat') {
    if (action === 'confirm') handleButton('retry-mission');
    return;
  }
  if (state.busy) return;
  const unit = state.selected;
  switch (action) {
    case 'cancel':
      cancelMode();
      break;
    case 'confirm':
      if (state.mode === 'confirm' && state.forecast) {
        const { attacker, defender, ability } = state.forecast;
        executeStrike(attacker, defender, ability);
      } else {
        boardClick(state.cursorTile);
      }
      break;
    case 'next-unit': {
      const next = nextReadyUnit(state.units, unit);
      if (next) {
        selectUnit(next);
        sfx.select();
      }
      break;
    }
    case 'end-turn':
      endTurn();
      break;
    case 'hotkey-1':
      if (unit && unit.team === 'player' && !unit.acted) beginAttackTargeting(unit);
      break;
    case 'hotkey-2':
    case 'hotkey-3': {
      if (unit && unit.team === 'player' && !unit.acted) {
        const abilityId = unit.cls.abilities[action === 'hotkey-2' ? 0 : 1];
        if (abilityId) beginAbility(unit, abilityId);
      }
      break;
    }
    case 'hotkey-4':
      handleButton('wait');
      break;
    case 'cursor-up':
    case 'cursor-down':
    case 'cursor-left':
    case 'cursor-right': {
      const d = { 'cursor-up': [0, -1], 'cursor-down': [0, 1], 'cursor-left': [-1, 0], 'cursor-right': [1, 0] }[action];
      state.cursorTile = {
        col: Math.max(0, Math.min(state.board.cols - 1, state.cursorTile.col + d[0])),
        row: Math.max(0, Math.min(state.board.rows - 1, state.cursorTile.row + d[1])),
      };
      state.hoverTile = state.cursorTile;
      updateHover(state.cursorTile);
      break;
    }
    default:
      break;
  }
}

function updateHover(tile) {
  state.hoverTile = tile;
  state.hoverUnit = tile ? unitAt(state.units, tile.col, tile.row) : null;
  state.hoverTerrain = tile ? terrainAt(state.board, tile.col, tile.row) : null;
  state.pathPreview = null;
  const unit = state.selected;
  if (unit && unit.team === 'player' && !unit.moved && !unit.acted &&
      state.mode === 'move' && tile) {
    const node = state.reachable.get(key(tile.col, tile.row));
    if (node && node.cost > 0) state.pathPreview = pathTo(node);
  }
  refreshForecast();
}

attachInput(canvas, {
  onHover(x, y, tile) {
    const btn = buttonAt(state.buttons, x, y);
    state.hoverButton = btn ? btn.id : null;
    canvas.style.cursor = btn ? 'pointer' : 'default';
    if (state.screen === 'battle' && !state.busy) updateHover(tile);
  },
  onClick(x, y, tile) {
    const btn = buttonAt(state.buttons, x, y);
    if (btn) {
      handleButton(btn.id);
      return;
    }
    boardClick(tile);
  },
  onAction: handleAction,
});

// --- Rendering -----------------------------------------------------------------

function drawBattle(ctx2) {
  drawBoardTiles(ctx2, state.board, state.time);
  const boss = state.units.find((u) => u.alive && u.cls.boss && u.stompTelegraph);
  if (boss) drawTelegraph(ctx2, boss.stompTelegraph, state.time);

  const unit = state.selected;
  if (unit && unit.team === 'player' && !unit.acted && state.phase === 'player' && !state.busy) {
    if (state.mode === 'move') {
      const moveKeys = new Set(state.reachable.keys());
      drawAttackRange(ctx2, state.threat, moveKeys);
      drawMoveRange(ctx2, state.reachable, state.time);
    } else if (state.mode === 'target' || state.mode === 'ability' || state.mode === 'confirm') {
      const ability = state.pendingAbility ? ABILITIES[state.pendingAbility] : null;
      const tiles = state.targetTiles.length > 0
        ? state.targetTiles
        : rangeTiles(state.board, unit.col, unit.row,
          ...(ability ? [ability.minRange, ability.maxRange] : [unit.cls.minRange, unit.cls.maxRange]));
      drawTargetTiles(ctx2, tiles, ability && ability.kind === 'heal' ? 'heal' : 'attack');
      if (state.areaPreview) {
        drawTargetTiles(ctx2, state.areaPreview, ability && ability.kind === 'heal' ? 'heal' : 'attack');
      }
    }
  }
  if (state.pathPreview) drawPathPreview(ctx2, state.pathPreview);
  if (unit && unit.alive) drawSelectedRing(ctx2, unit, state.time);

  const sorted = state.units.filter((u) => u.alive).slice().sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx2, u, state.time);

  if (state.screen === 'battle') {
    drawCursor(ctx2, state.hoverTile || state.cursorTile, state.time);
  }
  drawEffects(ctx2, state.fx);
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  state.time += dt;
  updateEffects(state.fx, dt);
  for (const unit of state.units) {
    if (unit.lunge > 0) {
      unit.lunge += dt * 3.6;
      if (unit.lunge >= 1) unit.lunge = 0;
    }
    if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt);
  }

  state.buttons = [];
  ctx.save();
  if (state.fx.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.fx.shake, (Math.random() - 0.5) * state.fx.shake);
  }
  drawBackdrop(ctx, state.time);
  drawBattle(ctx);
  ctx.restore();

  if (state.screen === 'battle' || state.screen === 'victory' || state.screen === 'defeat') {
    drawTopBar(ctx, state, state.time);
    drawSidePanel(ctx, state);
  }
  drawBanner(ctx, state.fx);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  else if (state.screen === 'intro') drawIntroScreen(ctx, state);
  else if (state.screen === 'victory') drawVictoryScreen(ctx, state);
  else if (state.screen === 'defeat') drawDefeatScreen(ctx, state);

  requestAnimationFrame(frame);
}

// Fit the 1280x720 logical canvas into the window, letterboxed.
function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// Boot: load mission 1 behind the title; screenshot modes stage a scene.
startMission(0);
state.screen = 'title';
state.muted = isMuted();

const api = {
  state,
  startMission,
  beginBattle,
  selectUnit,
  boardClick,
  endTurn,
  buildForecast,
  beginAbility,
  beginAttackTargeting,
  refreshForecast,
  handleButton,
  handleAction,
  log,
};
if (state.shotMode) {
  applyShot(api, state.shotMode, seedFromQuery(params));
}

// Handle for automated playtests (read state, drive real input paths).
window.__terraceGuard = api;

requestAnimationFrame(frame);
