// Turn order: the initiative bar across the top of the screen. Units are
// listed by speed (fastest first); the current phase's side is lit, spent
// units dim, and the dead drop out. Phases alternate player / enemy, and
// within a phase the player commands in any order — the bar is the readable
// promise of who acts next.

export function initiativeList(units) {
  return units
    .filter((u) => u.alive)
    .slice()
    .sort((a, b) => (b.spd - a.spd) || (a.id - b.id));
}

export function phaseName(phase) {
  return phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE';
}

// Units of `team` that can still act this phase.
export function readyUnits(units, team) {
  return units.filter((u) => u.alive && u.team === team && !u.acted);
}

export function allActed(units, team) {
  return readyUnits(units, team).length === 0;
}

// Next ready player unit after `current` in initiative order (Tab key).
export function nextReadyUnit(units, current) {
  const ready = initiativeList(units).filter((u) => u.team === 'player' && !u.acted);
  if (ready.length === 0) return null;
  if (!current) return ready[0];
  const idx = ready.findIndex((u) => u.id === current.id);
  if (idx === -1) return ready[0];
  return ready[(idx + 1) % ready.length];
}
