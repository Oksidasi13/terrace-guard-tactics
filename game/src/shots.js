// Deterministic screenshot scenes (?shot=cover|ability|boss|victory&seed=N).
// Each stages a real mid-battle state through the same state and forecast
// code normal play uses — no mock art, no compositing — so the screenshots
// show the game exactly as a player sees it, overlays and HUD included.

import { ABILITIES } from './units.js';
import { areaTiles, discTiles, rangeTiles } from './pathfinding.js';
import { weaponRange } from './combat.js';
import { createRng } from './rng.js';

function place(state, classId, col, row, hp) {
  const unit = state.units.find((u) => u.classId === classId && u.alive && !u._staged);
  if (!unit) return null;
  unit._staged = true;
  unit.col = col;
  unit.row = row;
  unit.px = col;
  unit.py = row;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function stageCover(api) {
  const { state } = api;
  api.startMission(0, { skipIntro: true });
  state.turn = 3;
  const spear = place(state, 'spear', 5, 4, 21);
  const shield = place(state, 'shield', 4, 3, 30);
  place(state, 'bow', 4, 2, 18);
  place(state, 'lantern', 3, 5, 16);
  place(state, 'slinger', 5, 6, 20);
  const boar = place(state, 'boar', 6, 4, 14);
  const wolf = place(state, 'wolf', 8, 5, 9);
  wolf.status.poison = 1;
  place(state, 'wolf', 9, 6, 17);
  place(state, 'bat', 8, 1, 12);
  place(state, 'toad', 10, 2, 19);
  place(state, 'boar', 9, 7, 18);
  place(state, 'wolf', 8, 3, 13);
  shield.acted = true;
  state.stats.kills = 1;
  api.log('Bow Keeper hits Dusk Boar for 7 from the rise.', '#f2ecd9');
  api.log('Shield Bearer waits, guarding the bridge.', '#b9c2dc');
  api.log('Mire Toad spits — Bramble Wolf is poisoned.', '#9ee86a');
  api.selectUnit(spear);
  state.hoverTile = { col: boar.col, row: boar.row };
  state.hoverUnit = boar;
  state.forecast = api.buildForecast(spear, boar, null);
  state.hint = 'Blue: move range. Red: strike range. Forecast previews the fight.';
}

function stageAbility(api) {
  const { state } = api;
  api.startMission(0, { skipIntro: true });
  state.turn = 4;
  const lantern = place(state, 'lantern', 6, 4, 17);
  place(state, 'spear', 5, 3, 24);
  place(state, 'shield', 5, 5, 28);
  place(state, 'bow', 4, 2, 15);
  place(state, 'slinger', 4, 6, 18);
  place(state, 'boar', 8, 3, 16);
  place(state, 'wolf', 9, 4, 12);
  place(state, 'wolf', 8, 5, 17);
  const bat = place(state, 'bat', 7, 3, 8);
  bat.status.blind = 1;
  place(state, 'toad', 10, 2, 19);
  place(state, 'boar', 9, 7, 23);
  place(state, 'wolf', 10, 6, 10);
  api.log('Slinger shoves a wolf into the paddy (-4, Soaked).', '#3fd6c0');
  api.log('The pack bunches up at the bridge — perfect for a flare.', '#f4c95d');
  api.selectUnit(lantern);
  api.beginAbility(lantern, 'flare');
  const target = { col: 8, row: 4 };
  state.hoverTile = target;
  state.areaPreview = areaTiles(state.board, target.col, target.row, 'diamond1');
  api.refreshForecast();
  state.hint = 'Flare Burst: 3 damage and Blind (-30% hit) in the diamond.';
}

function stageBoss(api) {
  const { state } = api;
  api.startMission(2, { skipIntro: true });
  state.turn = 5;
  place(state, 'spear', 7, 4, 19);
  place(state, 'shield', 7, 3, 26);
  const bow = place(state, 'bow', 7, 2, 14);
  place(state, 'lantern', 6, 5, 15);
  place(state, 'slinger', 7, 6, 17);
  const boss = place(state, 'buffalo', 9, 4, 41);
  place(state, 'boar', 8, 2, 11);
  place(state, 'boar', 8, 6, 23);
  const wolf = place(state, 'wolf', 10, 3, 9);
  wolf.status.blind = 2;
  place(state, 'wolf', 10, 5, 17);
  place(state, 'bat', 8, 0, 12);
  place(state, 'toad', 11, 4, 13);
  boss.stompTelegraph = discTiles(state.board, boss.col, boss.row, 2);
  state.stats.kills = 2;
  api.log('Flare Burst blinds the Bramble Wolf (-30% hit).', '#f4c95d');
  api.log('The Old Buffalo Spirit marks the earth — leave the red ring!', '#ff8a7a');
  api.selectUnit(bow);
  state.hoverTile = { col: boss.col, row: boss.row };
  state.hoverUnit = boss;
  state.forecast = api.buildForecast(bow, boss, null);
  state.hint = 'High ground stretches the bow to range 4. Mind the stomp ring!';
}

function stageVictory(api) {
  const { state } = api;
  api.startMission(0, { skipIntro: true });
  state.turn = 5;
  place(state, 'spear', 7, 4, 23);
  place(state, 'shield', 6, 3, 31);
  place(state, 'bow', 6, 2, 18);
  place(state, 'lantern', 6, 5, 17);
  place(state, 'slinger', 8, 5, 20);
  for (const unit of state.units) {
    if (unit.team === 'enemy') {
      unit.alive = false;
      unit.hp = 0;
    }
  }
  state.stats = { kills: 7, lost: 0 };
  state.result = { stars: 3, turns: 5, lost: 0, kills: 7 };
  state.campaignDone = false;
  state.selected = null;
  state.mode = 'idle';
  state.reachable = new Map();
  state.threat = [];
  state.forecast = null;
  state.screen = 'victory';
  api.log('The last beast flees into the bamboo.', '#f4c95d');
}

export function applyShot(api, name, seed) {
  api.state.rng = createRng(seed);
  // Keep ability/range helpers referenced for the staged overlays above.
  void ABILITIES;
  void rangeTiles;
  void weaponRange;
  if (name === 'cover') stageCover(api);
  else if (name === 'ability') stageAbility(api);
  else if (name === 'boss') stageBoss(api);
  else if (name === 'victory') stageVictory(api);
  api.state.busy = false;
  // No phase banner in a staged scene: the screenshot is the steady state.
  api.state.fx.banner = null;
  api.state.fx.shake = 0;
}
