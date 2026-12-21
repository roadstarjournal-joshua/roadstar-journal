// Daily Tier List: the scoring rules. js/tier.js has the same rules for the browser;
// change both together.
export const TIERS = ['S', 'A', 'B', 'C', 'D', 'F'];
export const NEVER = 'N';               // "Never heard of it": not scored
export const VAL = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0 };
export const FLOOR = 0.6;               // smallest spread a car can have, so one unanimous car can't dominate
export const STARTER = 20;              // the starter crowd counts as this many players...
export const FADE_AT = 200;             // ...fading to nothing by this many real players
export const EARLY_UNDER = 50;          // below this many other players, use the fixed scale
export const BIN_W = 0.04, BINS = 100;  // histogram of raw scores: 0 to 4 in steps of 0.04
// fixed scale for early scores: raw distance -> 0..100, fitted to a simulated full day
const KNOTS = [[0, 0], [0.45, 1], [0.58, 10], [0.67, 25], [0.79, 50], [0.92, 75], [1.04, 90], [1.17, 97], [1.3, 99], [1.6, 100]];
const SPREAD = [0.05, 0.2, 0.5, 0.2, 0.05]; // RoadStar's pick, softened onto the tiers either side

// counts: { carId: { S: n, ..., F: n, N: n } }, prior: same shape from earlier days (or {}),
// players: real lists so far, rs: RoadStar's list, minus: a list to leave out (the player's own)
export function crowd(cars, counts, prior, players, rs, minus) {
  const w0 = STARTER * Math.max(0, 1 - players / FADE_AT);
  const out = {};
  for (const c of cars) {
    const id = c.id, cn = counts[id] || {}, pr = prior[id] || {};
    const starter = TIERS.map(() => 0);
    const ri = TIERS.indexOf(rs[id]);
    if (ri >= 0) SPREAD.forEach((s, k) => { const j = ri + k - 2; if (j >= 0 && j < 6) starter[j] += s; });
    const pt = TIERS.reduce((a, t) => a + (pr[t] || 0), 0);
    const sum0 = starter.reduce((a, b) => a + b, 0) || 1;
    const share = TIERS.map((t, i) => pt ? 0.5 * starter[i] / sum0 + 0.5 * (pr[t] || 0) / pt : starter[i] / sum0);
    const w = TIERS.map((t, i) => Math.max(0, (cn[t] || 0) - (minus && minus[id] === t ? 1 : 0)) + w0 * share[i]);
    const tot = w.reduce((a, b) => a + b, 0);
    let mean = 2.5, sd = 1;
    if (tot > 0) {
      mean = w.reduce((a, x, i) => a + x * (5 - i), 0) / tot;
      sd = Math.sqrt(w.reduce((a, x, i) => a + x * ((5 - i - mean) ** 2), 0) / tot);
    }
    const real = TIERS.reduce((a, t) => a + Math.max(0, (cn[t] || 0) - (minus && minus[id] === t ? 1 : 0)), 0);
    const never = Math.max(0, (cn.N || 0) - (minus && minus[id] === NEVER ? 1 : 0));
    out[id] = { mean, sd, tier: TIERS[Math.min(5, Math.max(0, Math.round(5 - mean)))], real, never };
  }
  return out;
}
export function rawScore(picks, cr) {
  let s = 0, n = 0;
  for (const id in cr) { const t = picks[id]; if (t && t !== NEVER && VAL[t] != null) { s += Math.abs(VAL[t] - cr[id].mean) / Math.max(cr[id].sd, FLOOR); n++; } }
  return n ? s / n : 0;
}
export const binOf = r => Math.min(BINS - 1, Math.max(0, Math.floor(r / BIN_W)));
export function fixedScale(r) {
  for (let i = 1; i < KNOTS.length; i++) if (r <= KNOTS[i][0]) { const [x0, y0] = KNOTS[i - 1], [x1, y1] = KNOTS[i]; return Math.round(y0 + (y1 - y0) * (r - x0) / (x1 - x0)); }
  return 100;
}
// hist: array of BINS counts (may include the player's own bin; pass ownBin to leave it out)
export function nicheScore(r, hist, others, ownBin) {
  if (others < EARLY_UNDER) return { score: fixedScale(r), early: true };
  const b = binOf(r); let lo = 0, eq = 0, tot = 0;
  hist.forEach((n, i) => { const m = n - (i === ownBin ? 1 : 0); tot += m; if (i < b) lo += m; else if (i === b) eq += m; });
  return { score: tot ? Math.round(100 * (lo + eq / 2) / tot) : fixedScale(r), early: false };
}
