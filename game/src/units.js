// Unit classes: five lantern wardens, four dusk beasts and the boss.
// Each class owns its stats, weapon range, silhouette colours and abilities;
// combat.js and enemy-ai.js read these tables, render-units.js draws them.

// Ability kinds understood by the action system in main.js / combat.js:
//   strike  - a weapon attack with modifiers (hit/dmg/pierce/knockback...)
//   heal    - restore an ally's HP
//   flare   - area blast that blinds (lowers enemy hit chance)
//   rain    - area arrows over a cross of tiles
//   rally   - buff adjacent allies
//   brace   - self guard stance
export const ABILITIES = {
  piercingThrust: {
    id: 'piercingThrust', name: 'Piercing Thrust', icon: 'spear', kind: 'strike',
    minRange: 1, maxRange: 1, cooldown: 3, pierce: true, dmgBonus: 2,
    blurb: 'Spear through hide and bamboo: ignores defense, +2 damage.',
  },
  brace: {
    id: 'brace', name: 'Brace', icon: 'shield', kind: 'brace',
    minRange: 0, maxRange: 0, cooldown: 3, self: true,
    blurb: 'Plant feet: +4 defense and immune to knockback until next phase.',
  },
  aimedShot: {
    id: 'aimedShot', name: 'Aimed Shot', icon: 'bow', kind: 'strike',
    minRange: 2, maxRange: 3, cooldown: 3, hitBonus: 30, dmgBonus: 4,
    blurb: 'One held breath: +30% hit, +4 damage.',
  },
  rainArrows: {
    id: 'rainArrows', name: 'Rain of Arrows', icon: 'rain', kind: 'rain',
    minRange: 2, maxRange: 4, cooldown: 4, area: 'cross', dmgMul: 0.6,
    blurb: 'Arrows fall on a cross of tiles for 60% damage. No counter.',
  },
  mend: {
    id: 'mend', name: 'Mend', icon: 'mend', kind: 'heal',
    minRange: 1, maxRange: 3, cooldown: 2, heal: 11,
    blurb: 'Lantern-light knits wounds: restore 11 HP to an ally.',
  },
  flare: {
    id: 'flare', name: 'Flare Burst', icon: 'flare', kind: 'flare',
    minRange: 1, maxRange: 3, cooldown: 4, area: 'diamond1', dmg: 3,
    blurb: 'Blinding flash in a diamond: 3 damage, Blind (-30% hit, 2 turns).',
  },
  knockbackShot: {
    id: 'knockbackShot', name: 'Knockback Shot', icon: 'sling', kind: 'strike',
    minRange: 1, maxRange: 2, cooldown: 2, knockback: 2,
    blurb: 'Heavy stone shoves the target 2 tiles. Into paddy water: +4 and Soaked.',
  },
  tripStone: {
    id: 'tripStone', name: 'Trip Stone', icon: 'trip', kind: 'strike',
    minRange: 1, maxRange: 2, cooldown: 3, slow: 3, dmgBonus: -2,
    blurb: 'A stone at the ankles: -3 move next turn, lighter damage.',
  },
  shieldBash: {
    id: 'shieldBash', name: 'Shield Bash', icon: 'bash', kind: 'strike',
    minRange: 1, maxRange: 1, cooldown: 3, knockback: 1, stunChance: 0.45,
    blurb: 'Shove 1 tile with a 45% chance to Stun (lose next phase).',
  },
  rally: {
    id: 'rally', name: 'Rallying Bell', icon: 'bell', kind: 'rally',
    minRange: 0, maxRange: 0, cooldown: 4, self: true,
    blurb: 'Adjacent allies +3 attack this phase and shake off Blind/Poison.',
  },
};

export const CLASSES = {
  spear: {
    id: 'spear', name: 'Spear Warden', team: 'player', glyph: 'S',
    hp: 30, move: 5, atk: 10, def: 3, spd: 7, minRange: 1, maxRange: 1,
    crit: 10, counter: true,
    robe: '#2e8f86', trim: '#ffd76a', skin: '#e8b48c', hat: '#d9a441',
    trait: 'Counter: always strikes back in reach.',
    abilities: ['piercingThrust', 'brace'],
  },
  bow: {
    id: 'bow', name: 'Bow Keeper', team: 'player', glyph: 'B',
    hp: 20, move: 5, atk: 9, def: 1, spd: 8, minRange: 2, maxRange: 3,
    crit: 15, counter: true,
    robe: '#5b7f3a', trim: '#f2ecd9', skin: '#d99e73', hat: '#3f5a2a',
    trait: 'Long bow: range 2-3, cannot shoot point-blank.',
    abilities: ['aimedShot', 'rainArrows'],
  },
  lantern: {
    id: 'lantern', name: 'Lantern Bearer', team: 'player', glyph: 'L',
    hp: 21, move: 5, atk: 6, def: 1, spd: 6, minRange: 1, maxRange: 2,
    crit: 5, counter: false,
    robe: '#8a4f9e', trim: '#ffb84d', skin: '#e8b48c', hat: '#5d3470',
    trait: 'Carries the light: heals and blinds.',
    abilities: ['mend', 'flare'],
  },
  slinger: {
    id: 'slinger', name: 'Slinger', team: 'player', glyph: 'G',
    hp: 22, move: 6, atk: 8, def: 2, spd: 9, minRange: 1, maxRange: 2,
    crit: 12, counter: true,
    robe: '#c96f3b', trim: '#f2ecd9', skin: '#c98a5e', hat: '#8a4a26',
    trait: 'Fast feet, heavy stones: shoves beasts around.',
    abilities: ['knockbackShot', 'tripStone'],
  },
  shield: {
    id: 'shield', name: 'Shield Bearer', team: 'player', glyph: 'D',
    hp: 38, move: 4, atk: 8, def: 5, spd: 4, minRange: 1, maxRange: 1,
    crit: 5, counter: true, guardAura: 3,
    robe: '#3a5a8f', trim: '#c8d6f2', skin: '#d99e73', hat: '#2a4066',
    trait: 'Guard aura: adjacent allies take -3 damage.',
    abilities: ['shieldBash', 'rally'],
  },

  boar: {
    id: 'boar', name: 'Dusk Boar', team: 'enemy', glyph: 'b',
    hp: 21, move: 6, atk: 9, def: 2, spd: 6, minRange: 1, maxRange: 1,
    crit: 10, counter: true, charge: 4,
    robe: '#6e4a3a', trim: '#e8dcc8', skin: '#8a6552', hat: '#4a3226',
    trait: 'Charge: +4 damage after moving 3+ tiles.',
    abilities: [],
  },
  bat: {
    id: 'bat', name: 'Mist Bat', team: 'enemy', glyph: 't',
    hp: 12, move: 7, atk: 6, def: 0, spd: 10, minRange: 1, maxRange: 1,
    crit: 10, counter: false, flying: true, evasive: 15,
    robe: '#4a3a6e', trim: '#b9a8e8', skin: '#6e5a9e', hat: '#32264a',
    trait: 'Flies over paddy water. Evasive: attackers -15% hit.',
    abilities: [],
  },
  wolf: {
    id: 'wolf', name: 'Bramble Wolf', team: 'enemy', glyph: 'w',
    hp: 15, move: 7, atk: 7, def: 1, spd: 9, minRange: 1, maxRange: 1,
    crit: 12, counter: true, pack: 2,
    robe: '#4f5a4a', trim: '#cfe0c0', skin: '#6e7a66', hat: '#38422f',
    trait: 'Pack hunter: +2 attack per adjacent wolf.',
    abilities: [],
  },
  toad: {
    id: 'toad', name: 'Mire Toad', team: 'enemy', glyph: 'm',
    hp: 19, move: 4, atk: 7, def: 2, spd: 3, minRange: 2, maxRange: 3,
    crit: 5, counter: true, poison: 3,
    robe: '#5a7a3a', trim: '#d8e88a', skin: '#7a9e4f', hat: '#405a26',
    trait: 'Spits venom from range 2-3: Poison 3/turn for 2 turns.',
    abilities: [],
  },
  buffalo: {
    id: 'buffalo', name: 'Old Buffalo Spirit', team: 'enemy', glyph: 'O',
    hp: 56, move: 4, atk: 12, def: 3, spd: 5, minRange: 1, maxRange: 1,
    crit: 10, counter: true, boss: true, stomp: 11,
    robe: '#3d3654', trim: '#ffd76a', skin: '#5a5278', hat: '#2a2440',
    trait: 'Earthshaker Stomp telegraphs a ring, then slams it next phase.',
    abilities: [],
  },
};

let nextUnitId = 1;

export function makeUnit(classId, col, row, difficulty) {
  const cls = CLASSES[classId];
  const isEnemy = cls.team === 'enemy';
  const hpMul = isEnemy && difficulty ? difficulty.enemyHpMul : 1;
  const maxHp = Math.round(cls.hp * hpMul);
  return {
    id: nextUnitId++,
    classId,
    cls,
    name: cls.name,
    team: cls.team,
    col, row,
    // Render position in tile units; eases toward (col,row) for slide motion.
    px: col, py: row,
    hp: maxHp, maxHp,
    atk: cls.atk + (isEnemy && difficulty ? difficulty.enemyAtk : 0),
    def: cls.def,
    spd: cls.spd,
    move: cls.move,
    flying: !!cls.flying,
    acted: false,
    moved: false,
    alive: true,
    cooldowns: Object.fromEntries(cls.abilities.map((a) => [a, 0])),
    status: { blind: 0, poison: 0, slow: 0, soaked: 0, stun: 0, brace: 0, rallyAtk: 0, swift: 0 },
    facing: cls.team === 'player' ? 1 : -1,
    lunge: 0, // 0..1 attack lunge animation
    flash: 0, // white hit-flash timer
    bobSeed: (nextUnitId * 1.37) % (Math.PI * 2),
    movedTiles: 0, // tiles travelled this phase (boar charge)
    stompTelegraph: null, // boss: list of {col,row} marked last phase
    stompCooldown: 0,
  };
}

export function resetUnitIds() {
  nextUnitId = 1;
}

export function effectiveMove(unit) {
  let m = unit.move + (unit.status.swift > 0 ? 1 : 0);
  if (unit.status.slow > 0) m -= 3;
  if (unit.status.soaked > 0) m -= 2;
  return Math.max(1, m);
}

export function effectiveAtk(unit, allies) {
  let atk = unit.atk + (unit.status.rallyAtk > 0 ? 3 : 0);
  if (unit.cls.pack && allies) {
    for (const other of allies) {
      if (other !== unit && other.alive && other.classId === 'wolf' &&
          Math.abs(other.col - unit.col) + Math.abs(other.row - unit.row) === 1) {
        atk += unit.cls.pack;
      }
    }
  }
  if (unit.cls.boss && unit.hp <= unit.maxHp / 2) atk += 3; // enrage
  return atk;
}

export function statusList(unit) {
  const out = [];
  const s = unit.status;
  if (s.blind > 0) out.push({ id: 'blind', label: 'Blind', turns: s.blind, color: '#ffd76a' });
  if (s.poison > 0) out.push({ id: 'poison', label: 'Poison', turns: s.poison, color: '#9ee86a' });
  if (s.slow > 0) out.push({ id: 'slow', label: 'Slowed', turns: s.slow, color: '#8ac8ff' });
  if (s.soaked > 0) out.push({ id: 'soaked', label: 'Soaked', turns: s.soaked, color: '#6ab8ff' });
  if (s.stun > 0) out.push({ id: 'stun', label: 'Stunned', turns: s.stun, color: '#ffe89a' });
  if (s.brace > 0) out.push({ id: 'brace', label: 'Braced', turns: s.brace, color: '#c8d6f2' });
  if (s.rallyAtk > 0) out.push({ id: 'rally', label: 'Rallied', turns: s.rallyAtk, color: '#ffb84d' });
  if (s.swift > 0) out.push({ id: 'swift', label: 'Swift', turns: s.swift, color: '#a8e8d8' });
  return out;
}
