#!/usr/bin/env node
// qa.mjs — Growth Capital Allocator QA harness.
// Phase 0.2: benchmarks + RNG. More checks added each step.

import {
  GAMES, CHANNELS, GEOS, SEGMENTS, OS_LIST,
  GEO_TIER, CHANNEL_MATURITY,
  CPI_RANGES, RETENTION_RANGES, ARPDAU_PAYING_RANGE,
  ROAS_RANGES, PAYBACK_RANGE_DAYS, WHALE_SHARE_RANGE,
  TARGET_PAYBACK, LTV_CI_TARGET_REL,
  IS_TIER1, IS_SATURATED,
  BENCHMARKS,
} from './src/data/benchmarks.js';
import { createRng, RNG_SEED } from './src/lib/seededRng.js';

let failed = 0;
function check(label, ok, detail = '') {
  const tag = ok ? 'PASS' : 'FAIL';
  console.log(`  [${tag}] ${label}${detail ? '  — ' + detail : ''}`);
  if (!ok) failed++;
}

console.log('=== Growth Capital Allocator QA ===');

// ── RNG determinism ─────────────────────────────────────────────────────────
console.log('\n[RNG] seed =', RNG_SEED);
const r1 = createRng(RNG_SEED);
const uniforms = [r1.uniform(), r1.uniform(), r1.uniform(), r1.uniform(), r1.uniform()];
const r2 = createRng(RNG_SEED);
const normals = [r2.normal(), r2.normal(), r2.normal()];
console.log('  uniforms[0..4] =', uniforms);
console.log('  normals[0..2]  =', normals);

const EXPECTED_UNIFORMS = [
  0.11170893721282482, 0.3251244626007974, 0.6743355146609247,
  0.7108073798008263, 0.44229361158795655,
];
const EXPECTED_NORMALS = [
  -0.9519934038589688, 1.86478569533033, -0.21640344019951385,
];
check('uniforms match captured literals',
  uniforms.every((v, i) => v === EXPECTED_UNIFORMS[i]));
check('normals match captured literals',
  normals.every((v, i) => v === EXPECTED_NORMALS[i]));

// uniformInRange / int / pick smoke
const r3 = createRng(RNG_SEED);
const ur = r3.uniformInRange(10, 20);
check('uniformInRange in [10,20)', ur >= 10 && ur < 20, `got ${ur}`);
const ii = r3.int(0, 9);
check('int in [0,9]', Number.isInteger(ii) && ii >= 0 && ii <= 9, `got ${ii}`);
const pk = r3.pick(['a', 'b', 'c']);
check('pick returns element', ['a', 'b', 'c'].includes(pk), `got ${pk}`);

// ── Catalog counts ──────────────────────────────────────────────────────────
console.log('\n[Catalog]');
console.log('  GAMES =', GAMES.length, GAMES);
console.log('  CHANNELS =', CHANNELS.length);
console.log('  GEOS =', GEOS.length);
console.log('  SEGMENTS =', SEGMENTS.length);
console.log('  OS_LIST =', OS_LIST.length);
check('5 games',    GAMES.length === 5);
check('9 channels', CHANNELS.length === 9);
check('9 geos',     GEOS.length === 9);
check('5 segments', SEGMENTS.length === 5);
check('2 OS',       OS_LIST.length === 2);

// ── Frozen exports ──────────────────────────────────────────────────────────
console.log('\n[Freeze]');
const frozenTargets = {
  GAMES, CHANNELS, GEOS, SEGMENTS, OS_LIST,
  GEO_TIER, CHANNEL_MATURITY,
  CPI_RANGES, RETENTION_RANGES, ARPDAU_PAYING_RANGE,
  ROAS_RANGES, PAYBACK_RANGE_DAYS, WHALE_SHARE_RANGE,
  TARGET_PAYBACK, LTV_CI_TARGET_REL, BENCHMARKS,
};
for (const [name, obj] of Object.entries(frozenTargets)) {
  check(`${name} frozen`, Object.isFrozen(obj));
}
// deep-freeze spot checks
check('CPI_RANGES.ios frozen', Object.isFrozen(CPI_RANGES.ios));
check('CPI_RANGES.ios.tier1 frozen', Object.isFrozen(CPI_RANGES.ios.tier1));
check('TARGET_PAYBACK.tier1.saturated frozen',
  Object.isFrozen(TARGET_PAYBACK.tier1.saturated));

// ── Range structure ─────────────────────────────────────────────────────────
console.log('\n[Range structure]');
function isRange(r) {
  return Array.isArray(r) && r.length === 2 && r[0] < r[1] && Number.isFinite(r[0]) && Number.isFinite(r[1]);
}
check('CPI ios.tier1',     isRange(CPI_RANGES.ios.tier1));
check('CPI ios.tier2',     isRange(CPI_RANGES.ios.tier2));
check('CPI android.tier1', isRange(CPI_RANGES.android.tier1));
check('CPI android.tier2', isRange(CPI_RANGES.android.tier2));
check('RET d1',  isRange(RETENTION_RANGES.d1));
check('RET d7',  isRange(RETENTION_RANGES.d7));
check('RET d30', isRange(RETENTION_RANGES.d30));
check('ARPDAU paying',   isRange(ARPDAU_PAYING_RANGE));
check('ROAS d7',  isRange(ROAS_RANGES.d7));
check('ROAS d30', isRange(ROAS_RANGES.d30));
check('ROAS d90', isRange(ROAS_RANGES.d90));
check('PAYBACK days',  isRange(PAYBACK_RANGE_DAYS));
check('WHALE share',   isRange(WHALE_SHARE_RANGE));
check('LTV_CI target', isRange(LTV_CI_TARGET_REL));

// retention ordering: d1 > d7 > d30 (per casual-game decay)
check('retention decays d1 > d7',  RETENTION_RANGES.d1[1] > RETENTION_RANGES.d7[0]);
check('retention decays d7 > d30', RETENTION_RANGES.d7[1] > RETENTION_RANGES.d30[0]);

// ROAS ordering: d7 < d30 < d90
check('ROAS d7 < d30', ROAS_RANGES.d7[1]  <= ROAS_RANGES.d30[0]);
check('ROAS d30 < d90', ROAS_RANGES.d30[1] <= ROAS_RANGES.d90[0]);

// TARGET_PAYBACK windows must each fit inside PAYBACK_RANGE_DAYS
const [pbLo, pbHi] = PAYBACK_RANGE_DAYS;
for (const tier of ['tier1', 'tier2']) {
  for (const mat of ['saturated', 'growth']) {
    const w = TARGET_PAYBACK[tier][mat];
    check(`TARGET_PAYBACK.${tier}.${mat} ⊂ [${pbLo},${pbHi}]`,
      isRange(w) && w[0] >= pbLo && w[1] <= pbHi, `got [${w[0]},${w[1]}]`);
  }
}

// ── Mapping coverage ────────────────────────────────────────────────────────
console.log('\n[Mappings]');
for (const ch of CHANNELS) {
  check(`maturity has ${ch}`, ch in CHANNEL_MATURITY, CHANNEL_MATURITY[ch] || 'MISSING');
}
for (const g of GEOS) {
  check(`tier has ${g}`, g in GEO_TIER, `tier ${GEO_TIER[g] ?? 'MISSING'}`);
}

// helper accessors
console.log('\n[Helpers]');
check('IS_TIER1(US)',  IS_TIER1('US'));
check('IS_TIER1(BR)=false', !IS_TIER1('BR'));
check('IS_SATURATED(Google UAC)',  IS_SATURATED('Google UAC'));
check('IS_SATURATED(TikTok)=false', !IS_SATURATED('TikTok'));
check('IS_SATURATED(Moloco)=false', !IS_SATURATED('Moloco'));

// channel maturity counts
const satCount = CHANNELS.filter(IS_SATURATED).length;
const growCount = CHANNELS.length - satCount;
console.log(`  saturated=${satCount}, growth=${growCount}`);
check('7 saturated channels', satCount === 7);
check('2 growth channels',    growCount === 2);

// tier counts
const t1Count = GEOS.filter(IS_TIER1).length;
console.log(`  tier1=${t1Count}, tier2=${GEOS.length - t1Count}`);
check('8 tier-1 geos', t1Count === 8);
check('1 tier-2 geo', GEOS.length - t1Count === 1);

// ── Done ────────────────────────────────────────────────────────────────────
console.log(`\n${failed === 0 ? 'qa harness OK' : 'qa harness FAILED'} — ${failed} failure(s)`);
process.exit(failed === 0 ? 0 : 1);
