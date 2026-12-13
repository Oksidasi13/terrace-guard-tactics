// Enemy brain: one beast at a time, it weighs every tile it can reach and
// every warden it could strike from there. Expected damage leads, kills and
// soft targets tempt, grove cover and high ground attract, standing in the
// paddy repels. In the lantern mission some beasts hunt the posts instead.

import { forecastAttack, inWeaponRange } from './combat.js';
import { manhattan, pathTo, reachableTiles } from './pathfinding.js';
import { terrainAt } from './terrain.js';
import { effectiveMove } from './units.js';

// Score a hypothetical strike from `fromTile` (the beast's would-be home).
function strikeScore(board, beast, target, fromTile, units, movedTiles) {
  const ghost = { ...beast, col: fromTile.col, row: fromTile.row };
  if (!inWeaponRange(board, ghost, target, null)) return -Infinity;
  const fc = forecastAttack(board, ghost, target, { allies: units, movedTiles });
  let score = (fc.hit / 100) * fc.damage * 2;
  if (fc.lethal && fc.hit >= 50) score += 26; // finish them
  score += (1 - target.hp / target.maxHp) * 7; // prefer the wounded
  if (target.classId === 'lantern' || target.classId === 'bow') score += 4; // soft, valuable
  // Counter risk: a spear warden bites back.
  if (target.cls.counter && inWeaponRange(board, target, ghost, null)) {
    const back = forecastAttack(board, target, ghost, { allies: units, isCounter: true });
    score -= (back.hit / 100) * back.damage * 0.9;
  }
  return score;
}

function tileComfort(board, col, row) {
  const t = terrainAt(board, col, row);
  let score = t.defense * 1.6;
  if (t.coverHit < 0) score += 3.5; // grove cover
  if (t.height > 0) score += 2.5; // high ground
  if (t.wet) score -= 5; // nobody loves wading
  return score;
}

// Plan one beast's activation. Returns {path, dest, target, lantern} where
// target/lantern may be null (move only). Deterministic given rng tie-breaks.
export function planEnemyAction(board, units, beast, mission, rng) {
  const budget = effectiveMove(beast);
  const reachable = reachableTiles(board, units, beast, budget);
  const wardens = units.filter((u) => u.alive && u.team === 'player');
  const litLanterns = board.lanterns.filter((l) => l.hp > 0);
  const huntsLanterns = mission.objectiveKind === 'survive' &&
    (beast.classId === 'wolf' || beast.classId === 'bat' || beast.classId === 'boar');

  let best = null;
  for (const node of reachable.values()) {
    const movedTiles = pathTo(node).length - 1;
    const comfort = tileComfort(board, node.col, node.row);
    for (const target of wardens) {
      const s = strikeScore(board, beast, target, node, units, movedTiles);
      if (s === -Infinity) continue;
      const total = s + comfort + rng.next() * 0.6;
      if (!best || total > best.score) {
        best = { score: total, node, target, lantern: null };
      }
    }
    if (huntsLanterns) {
      for (const lamp of litLanterns) {
        const d = Math.abs(lamp.col - node.col) + Math.abs(lamp.row - node.row);
        if (d < beast.cls.minRange || d > beast.cls.maxRange) continue;
        const total = 15 + comfort + rng.next() * 0.6;
        if (!best || total > best.score) {
          best = { score: total, node, target: null, lantern: lamp };
        }
      }
    }
  }
  if (best) {
    return { path: pathTo(best.node), dest: best.node, target: best.target, lantern: best.lantern };
  }

  // No strike in reach: close on the nearest prey (or lantern), ending on
  // the most comfortable tile that gets closest.
  const prey = huntsLanterns && litLanterns.length > 0 && rng.chance(0.55)
    ? litLanterns
    : wardens;
  let bestMove = null;
  for (const node of reachable.values()) {
    let nearest = Infinity;
    for (const p of prey) nearest = Math.min(nearest, manhattan(node, p));
    const score = -nearest * 4 + tileComfort(board, node.col, node.row) + rng.next() * 0.6;
    if (!bestMove || score > bestMove.score) bestMove = { score, node };
  }
  const node = bestMove ? bestMove.node : { col: beast.col, row: beast.row };
  return { path: pathTo(node), dest: node, target: null, lantern: null };
}

// Order beasts act in the enemy phase: fastest first, boss last so its
// telegraph lands after the pack has moved.
export function enemyPhaseOrder(units) {
  return units
    .filter((u) => u.alive && u.team === 'enemy')
    .sort((a, b) => ((a.cls.boss ? 1 : 0) - (b.cls.boss ? 1 : 0)) || (b.spd - a.spd) || (a.id - b.id));
}
