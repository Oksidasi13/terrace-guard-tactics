// Seeded deterministic RNG (mulberry32) so battles and screenshot scenes
// replay identically for a given seed. Combat rolls, AI tie-breaks and
// decorative scatter all draw from streams created here.

export function createRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    // Inclusive integer in [lo, hi].
    int(lo, hi) {
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    // True with probability p (0..1).
    chance(p) {
      return next() < p;
    },
    // A 1..100 roll, compared against hit percentages.
    roll100() {
      return 1 + Math.floor(next() * 100);
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// Stable per-tile hash for decorative scatter (grass tufts, stones) that must
// look the same every frame without storing anything.
export function tileHash(col, row, salt = 0) {
  let h = (col * 374761393 + row * 668265263 + salt * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function seedFromQuery(params, fallback = 20261213) {
  const raw = params.get('seed');
  const n = raw === null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n >>> 0 : fallback;
}
