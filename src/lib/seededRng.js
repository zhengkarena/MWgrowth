// seededRng.js — deterministic PRNG factory for reproducible mock data + MC sims.
//
// Mulberry32 uniforms + Box-Muller normals (with z1 caching).
// No global singleton: every consumer calls createRng(seed) and owns its own
// state. Same seed in => bit-identical sequence out.

export const RNG_SEED = 20260508; // 2026-05-08 build date. Single source of truth.

export function createRng(seed = RNG_SEED) {
  let s = seed | 0;
  let cachedNormal = null;

  function uniform() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function uniformInRange(lo, hi) {
    return lo + (hi - lo) * uniform();
  }

  function int(lo, hi) {
    return Math.floor(lo + (hi - lo + 1) * uniform());
  }

  function normal(mu = 0, sigma = 1) {
    if (cachedNormal !== null) {
      const z = cachedNormal;
      cachedNormal = null;
      return mu + sigma * z;
    }
    let u1 = uniform();
    while (u1 === 0) u1 = uniform();
    const u2 = uniform();
    const r = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    const z0 = r * Math.cos(theta);
    const z1 = r * Math.sin(theta);
    cachedNormal = z1;
    return mu + sigma * z0;
  }

  function pick(arr) {
    return arr[Math.floor(uniform() * arr.length)];
  }

  return { uniform, uniformInRange, int, normal, pick };
}
