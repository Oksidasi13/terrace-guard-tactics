// Combat maths: the forecast shown before a blow is confirmed, and the
// resolution that rolls it. Every modifier carries a human reason so a miss
// can explain itself ("MISS — grove cover") in the log and floating text.

import { inLanternLight, terrainAt } from './terrain.js';
import { effectiveAtk } from './units.js';
import { manhattan } from './pathfinding.js';

// Weapon reach of a unit standing where it stands: high ground stretches
// ranged weapons (maxRange 2+) by one tile.
export function weaponRange(board, unit, ability) {
  const min = ability ? ability.minRange : unit.cls.minRange;
  let max = ability ? ability.maxRange : unit.cls.maxRange;
  const here = terrainAt(board, unit.col, unit.row);
  if (max >= 2 && here.height > 0) max += 1;
  return { min, max };
}

export function inWeaponRange(board, attacker, target, ability) {
  const { min, max } = weaponRange(board, attacker, ability);
  const d = manhattan(attacker, target);
  return d >= min && d <= max;
}

// Full forecast of attacker -> defender. `opts`: {ability, movedTiles,
// isCounter, allies} where allies is every unit (for pack/guard auras).
export function forecastAttack(board, attacker, defender, opts = {}) {
  const ability = opts.ability || null;
  const allies = opts.allies || [];
  const atkTile = terrainAt(board, attacker.col, attacker.row);
  const defTile = terrainAt(board, defender.col, defender.row);
  const reasons = [];

  let hit = 88;
  const spdEdge = (attacker.spd - defender.spd) * 2;
  if (spdEdge !== 0) {
    hit += spdEdge;
    reasons.push({ label: spdEdge > 0 ? 'Faster hands' : 'Slower than target', value: spdEdge });
  }
  if (atkTile.height > 0) {
    hit += 15;
    reasons.push({ label: 'High ground', value: 15 });
  }
  if (defTile.coverHit !== 0) {
    hit += defTile.coverHit;
    reasons.push({ label: 'Grove cover', value: defTile.coverHit });
  }
  if (attacker.status.blind > 0) {
    hit -= 30;
    reasons.push({ label: 'Blinded', value: -30 });
  }
  if (defender.cls.evasive) {
    hit -= defender.cls.evasive;
    reasons.push({ label: 'Evasive wings', value: -defender.cls.evasive });
  }
  if (attacker.team === 'player' && inLanternLight(board, attacker.col, attacker.row)) {
    hit += 10;
    reasons.push({ label: 'Lantern light', value: 10 });
  }
  if (ability && ability.hitBonus) {
    hit += ability.hitBonus;
    reasons.push({ label: ability.name, value: ability.hitBonus });
  }
  hit = Math.max(5, Math.min(100, hit));

  let atk = effectiveAtk(attacker, allies);
  if (ability && ability.dmgBonus) atk += ability.dmgBonus;
  if (attacker.cls.charge && (opts.movedTiles || 0) >= 3) {
    atk += attacker.cls.charge;
    reasons.push({ label: 'Charge momentum', value: attacker.cls.charge, dmg: true });
  }
  if (atkTile.height > 0 && attacker.cls.maxRange >= 2) atk += 1;

  let def = defender.def + defTile.defense;
  if (defender.status.brace > 0) def += 4;
  if (ability && ability.pierce) def = 0;
  let guard = 0;
  if (defender.team === 'player') {
    for (const other of allies) {
      if (other !== defender && other.alive && other.cls.guardAura &&
          manhattan(other, defender) === 1) {
        guard = Math.max(guard, other.cls.guardAura);
      }
    }
  }
  let damage = Math.max(1, atk - def - guard);
  if (opts.isCounter) damage = Math.max(1, Math.round(damage * 0.7));
  if (ability && ability.dmgMul) damage = Math.max(1, Math.round(damage * ability.dmgMul));

  const crit = attacker.cls.crit;
  const critDamage = Math.round(damage * 1.5);
  return {
    hit, damage, crit, critDamage, reasons,
    lethal: damage >= defender.hp,
    guardApplied: guard,
    defApplied: def,
  };
}

// Why a roll missed, in words: the biggest negative modifier, if any.
export function missReason(forecast) {
  let worst = null;
  for (const r of forecast.reasons) {
    if (!r.dmg && r.value < 0 && (!worst || r.value < worst.value)) worst = r;
  }
  return worst ? worst.label.toLowerCase() : 'the beast slipped aside';
}

// Roll one strike. Returns {hit, crit, damage, forecast} without applying
// damage; the caller animates, then applies, so HP bars fall on impact.
export function rollStrike(board, attacker, defender, rng, opts = {}) {
  const forecast = forecastAttack(board, attacker, defender, opts);
  const roll = rng.roll100();
  if (roll > forecast.hit) {
    return { hit: false, crit: false, damage: 0, forecast, reason: missReason(forecast) };
  }
  const crit = rng.roll100() <= forecast.crit;
  return {
    hit: true, crit,
    damage: crit ? forecast.critDamage : forecast.damage,
    forecast, reason: null,
  };
}

// Can `defender` counter `attacker` after surviving a strike?
export function canCounter(board, defender, attacker) {
  if (!defender.alive || !defender.cls.counter) return false;
  if (defender.status.stun > 0) return false;
  return inWeaponRange(board, defender, attacker, null);
}
