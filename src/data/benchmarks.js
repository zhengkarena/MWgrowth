// benchmarks.js — single source of truth for every numeric range in this project.
//
// All ranges are casual-card-game, US-tier-1-default unless explicitly tier-2.
// Sources: Liftoff/Adjust/AppsFlyer State-of-Mobile-class industry reports;
// values are typical-band anchors, not point estimates.
//
// Modeling caveat: of the 9 selected geos (US/CA/UK/DE/FR/JP/KR/BR/AU) only BR
// is tier-2 in standard UA convention. Portfolio-wide distributions will be
// tier-1-dominated (8/9 geos). Acknowledged here so any reader of this file
// (including the Methodology page) sees the choice.
//
// Channel-maturity assignment is a modeling choice, defensible per typical
// casual-game UA convention but not a measured fact:
//   saturated (7): Google UAC, Meta, ASA, Unity, AppLovin, ironSource, Liftoff
//   growth    (2): TikTok, Moloco
//
// LTV calibration (in 0.3) anchors on TARGET_PAYBACK per cell-class and back-
// solves LTV_∞ from cumulative_LTV(target_payback) = CPI. Ranges in this file
// must NEVER be widened to make calibration pass — tighten target_payback
// per-cell instead.

import { RNG_SEED } from '../lib/seededRng.js';
export { RNG_SEED };

function deepFreeze(obj) {
  Object.values(obj).forEach((v) => {
    if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  });
  return Object.freeze(obj);
}

// ── Catalog ─────────────────────────────────────────────────────────────────
export const GAMES = Object.freeze([
  'Solitaire',
  'Spider Solitaire',
  'TriPeaks',
  'FreeCell',
  'Bubble Shooter Pop',
]);

export const CHANNELS = Object.freeze([
  'Google UAC',
  'ASA',
  'Meta',
  'AppLovin',
  'Unity',
  'Moloco',
  'ironSource',
  'TikTok',
  'Liftoff',
]);

export const GEOS = Object.freeze([
  'US', 'CA', 'UK', 'DE', 'FR', 'JP', 'KR', 'BR', 'AU',
]);

export const SEGMENTS = Object.freeze([
  'Whales',
  'Engaged Non-Payers',
  'At-Risk',
  'Dormant High-Value',
  'New Cohort',
]);

export const OS_LIST = Object.freeze(['iOS', 'Android']);

// ── Classifications ─────────────────────────────────────────────────────────
export const GEO_TIER = Object.freeze({
  US: 1, CA: 1, UK: 1, DE: 1, FR: 1, JP: 1, KR: 1, AU: 1,
  BR: 2,
});

export const CHANNEL_MATURITY = Object.freeze({
  'Google UAC': 'saturated',
  Meta: 'saturated',
  ASA: 'saturated',
  Unity: 'saturated',
  AppLovin: 'saturated',
  ironSource: 'saturated',
  Liftoff: 'saturated',
  TikTok: 'growth',
  Moloco: 'growth',
});

// ── Range tables ────────────────────────────────────────────────────────────
// CPI ranges in USD. Android tier-2 derived as ~0.6× iOS tier-2, mirroring the
// iOS↔Android tier-1 ratio. Documented modeling choice (spec gives only iOS t2).
export const CPI_RANGES = deepFreeze({
  ios:     { tier1: [4.00, 7.50], tier2: [1.00, 2.50] },
  android: { tier1: [2.50, 5.00], tier2: [0.60, 1.80] },
});

export const RETENTION_RANGES = deepFreeze({
  d1:  [0.35, 0.48],
  d7:  [0.18, 0.26],
  d30: [0.08, 0.14],
});

export const ARPDAU_PAYING_RANGE = Object.freeze([0.20, 0.45]);

export const ROAS_RANGES = deepFreeze({
  d7:  [0.06, 0.14],
  d30: [0.18, 0.32],
  d90: [0.45, 0.75],
});

export const PAYBACK_RANGE_DAYS = Object.freeze([60, 120]);
export const WHALE_SHARE_RANGE  = Object.freeze([0.40, 0.60]);

// ── 0.3 calibration inputs ──────────────────────────────────────────────────
// Per-cell target payback windows used by mockData.js to back-solve LTV_∞.
// All four windows fit inside PAYBACK_RANGE_DAYS = [60,120]. Saturated
// channels carry longer paybacks (CPI pressure); tier-2 geos shorter
// (cheaper installs).
export const TARGET_PAYBACK = deepFreeze({
  tier1: { saturated: [95, 120], growth: [70, 95] },
  tier2: { saturated: [70, 100], growth: [60, 85] },
});

// Stop-gate target for median LTV CI relative width at t=365 (Phase 0 spec).
export const LTV_CI_TARGET_REL = Object.freeze([0.25, 0.35]);

// ── Helper accessors ────────────────────────────────────────────────────────
// Single read path for tier/maturity. Downstream code must use these and never
// re-derive from the mapping objects directly.
export function IS_TIER1(geo) {
  return GEO_TIER[geo] === 1;
}

export function IS_SATURATED(channel) {
  return CHANNEL_MATURITY[channel] === 'saturated';
}

// ── Convenience aggregate ───────────────────────────────────────────────────
export const BENCHMARKS = deepFreeze({
  GAMES, CHANNELS, GEOS, SEGMENTS, OS_LIST,
  GEO_TIER, CHANNEL_MATURITY,
  CPI_RANGES, RETENTION_RANGES, ARPDAU_PAYING_RANGE,
  ROAS_RANGES, PAYBACK_RANGE_DAYS, WHALE_SHARE_RANGE,
  TARGET_PAYBACK, LTV_CI_TARGET_REL,
  RNG_SEED,
});
