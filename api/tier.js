// Daily Tier List: one server function for the game (replaces api/polls.js, which can be deleted).
//
//   GET  /api/tier                 today's set (no RoadStar list), or the practice set before launch
//   GET  /api/tier?date=YYYY-MM-DD  that day's set plus everyone's results (public totals only)
//   GET  /api/tier?day=N           the same, by day number (#1 is launch day)
//   POST /api/tier                 lock in a list: { date, player, picks, order, took } (order: { S: [ids best first], ... })
//   POST /api/tier?account=...     player profiles (see _lib/players.js); GET ?players=1 is the owner's list of them
//   GET  /api/tier?picks=1         the owner's own picks for today and the days ahead; POST { date, rs } saves a day
//   GET  /api/tier?stats=1         owner stats (players per day) for the staff desk; needs the owner signed in
//
// Storage (Neon Postgres, tables made on first use):
//   rs_tier_lists   one row per list: date, scrambled player ID, picks, scrambled connection, raw score, time taken
//   rs_tier_counts  running totals: how many put each car in each tier that day, plus the sum (and sum of squares)
//                   of their order-inside-the-tier offsets (see ORDER_W in _lib/tier-core.js)
//   rs_tier_hist    running totals: how many raw scores fell in each band (for the percentile)
//   rs_tier_picks   RoadStar's own list for a day, saved by the owner in the staff desk
//   rs_tier_days    a day's final results, written once after midnight Central
// Nothing that identifies a person is stored or returned: player and connection IDs are one-way scrambled.
import './_lib/env.js'; // finds the database setting under its Vercel name (RSJ_DATABASE_URL); must stay first
import { createHash } from 'node:crypto';
import { SETS } from './_lib/tier-sets.js';
import { TIERS, NEVER, BINS, crowd, rawScore, binOf, offsetsOf, orderCounts } from './_lib/tier-core.js';
const profiles = () => import('./_lib/players.js'); // loaded only when needed, so a problem there can't stop the game

const MIN_MS = 15000;        // a list that took under 15 seconds is refused
const PER_CONN = 25;         // lists per connection per day; more are kept but set aside
const TZ = 'America/Chicago';

// ---------- database ----------
const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || '';
let sqlFn = null;
async function getSql() {
  if (sqlFn) return sqlFn;
  if (globalThis.__TIER_SQL) return (sqlFn = globalThis.__TIER_SQL); // test hook
  if (!DB_URL) throw new Error('no database address set');
  try {
    const { neon } = await import('@neondatabase/serverless');
    const q = neon(DB_URL);
    sqlFn = (text, params = []) => q.query ? q.query(text, params) : q(text, params);
  } catch (e) {
    // no driver installed: talk to Neon's HTTP endpoint directly
    const host = new URL(DB_URL).hostname;
    sqlFn = async (text, params = []) => {
      const r = await fetch('https://' + host + '/sql', { method: 'POST', headers: { 'Neon-Connection-String': DB_URL, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: text, params }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || 'database error');
      return j.rows;
    };
  }
  return sqlFn;
}
let ready = null;
function setup(sql) {
  return ready || (ready = (async () => {
    await sql(`CREATE TABLE IF NOT EXISTS rs_tier_lists (set_date date NOT NULL, player text NOT NULL, picks jsonb NOT NULL, conn text, raw real, took_ms int, at timestamptz NOT NULL DEFAULT now(), flagged boolean NOT NULL DEFAULT false, PRIMARY KEY (set_date, player))`);
    await sql(`CREATE INDEX IF NOT EXISTS rs_tier_lists_conn ON rs_tier_lists (set_date, conn)`);
    await sql(`CREATE INDEX IF NOT EXISTS rs_tier_lists_at ON rs_tier_lists (set_date, at)`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_tier_counts (set_date date NOT NULL, car text NOT NULL, tier text NOT NULL, n int NOT NULL DEFAULT 0, PRIMARY KEY (set_date, car, tier))`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_tier_hist (set_date date NOT NULL, bin int NOT NULL, n int NOT NULL DEFAULT 0, PRIMARY KEY (set_date, bin))`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_tier_picks (set_date date PRIMARY KEY, rs jsonb NOT NULL, at timestamptz NOT NULL DEFAULT now())`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_tier_days (set_date date PRIMARY KEY, players int, closed_at timestamptz NOT NULL DEFAULT now())`);
    // order inside tiers (24 Dec 2026): each list's offsets, and running sums per car and tier
    await sql(`ALTER TABLE rs_tier_lists ADD COLUMN IF NOT EXISTS ord_off jsonb`);
    await sql(`ALTER TABLE rs_tier_counts ADD COLUMN IF NOT EXISTS ord_sum double precision NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS ord_sq double precision NOT NULL DEFAULT 0`);
  })().catch(e => { ready = null; throw e; }));
}

// ---------- days and sets ----------
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dated = () => SETS.filter(s => s.date).sort((a, b) => a.date < b.date ? -1 : 1);
const setFor = d => dated().find(s => s.date === d) || null;
const dayNo = d => dated().findIndex(s => s.date === d) + 1;
const practice = () => SETS.find(s => !s.date) || null;
function nextSet(d) { return dated().find(s => s.date > d) || null; }
function publicSet(s, withRs) {
  if (!s) return null;
  const o = { date: s.date || null, day: s.date ? dayNo(s.date) : 0, theme: s.theme, hint: s.hint || '', cars: s.cars.map(c => ({ id: c.id, n: c.n, s: c.s, y: c.y, f: c.f, img: c.img, by: c.by, lic: c.lic })) };
  if (withRs) { o.rs = s.rs; o.rsMine = !!s.rsMine; } // rsMine: the owner made these picks; if not, they only seed early scores
  return o;
}

// The day's set with the owner's saved picks in place of the starter ones in tier-sets.js.
const goodRs = (s, rs) => !!rs && typeof rs === 'object' && Object.keys(rs).length === s.cars.length && s.cars.every(c => TIERS.includes(rs[c.id]));
async function withPicks(sql, s) {
  if (!s || !s.date) return s;
  try {
    const r = await sql(`SELECT rs FROM rs_tier_picks WHERE set_date = $1`, [s.date]);
    const rs = r[0] && (typeof r[0].rs === 'string' ? JSON.parse(r[0].rs) : r[0].rs);
    if (goodRs(s, rs)) return Object.assign({}, s, { rs, rsMine: true });
  } catch (e) { console.error('picks', e); }
  return s;
}

// ---------- helpers ----------
const SALT = process.env.TIER_SALT || process.env.CRON_SECRET || 'roadstar-tier';
const scramble = (...parts) => createHash('sha256').update(parts.join('|') + '|' + SALT).digest('hex').slice(0, 32);
function json(body, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });
}
const PUBLIC_CACHE = 'public, max-age=0, s-maxage=60, stale-while-revalidate=60';

async function totals(sql, s) {
  const ids = s.cars.map(c => c.id);
  const [cnt, hist, prior, day] = await Promise.all([
    sql(`SELECT car, tier, n, ord_sum, ord_sq FROM rs_tier_counts WHERE set_date = $1`, [s.date]),
    sql(`SELECT bin, n FROM rs_tier_hist WHERE set_date = $1`, [s.date]),
    sql(`SELECT car, tier, sum(n)::int AS n FROM rs_tier_counts WHERE set_date < $1 AND car = ANY($2) GROUP BY car, tier`, [s.date, ids]),
    sql(`SELECT players FROM rs_tier_days WHERE set_date = $1`, [s.date])
  ]);
  const counts = {}, pri = {}, pos = {};
  cnt.forEach(r => { (counts[r.car] = counts[r.car] || {})[r.tier] = r.n; if (r.ord_sum || r.ord_sq) (pos[r.car] = pos[r.car] || {})[r.tier] = [Number(r.ord_sum) || 0, Number(r.ord_sq) || 0]; });
  prior.forEach(r => { (pri[r.car] = pri[r.car] || {})[r.tier] = r.n; });
  const h = new Array(BINS).fill(0); hist.forEach(r => { if (r.bin >= 0 && r.bin < BINS) h[r.bin] = r.n; });
  const players = h.reduce((a, b) => a + b, 0);
  return { counts, prior: pri, pos, hist: h, players, final: day.length > 0 };
}

// After midnight Central, close any earlier day that hasn't been closed: score every list
// against that day's final crowd and rebuild its histogram, so final scores are fair to early players.
const KEEP_DAYS = 90;
let closedThrough = '';
async function closeOldDays(sql) {
  const t = today();
  const open = await sql(`SELECT DISTINCT set_date::text AS d FROM rs_tier_lists WHERE set_date < $1 AND set_date NOT IN (SELECT set_date FROM rs_tier_days) LIMIT 3`, [t]);
  for (const { d } of open) {
    const claim = await sql(`INSERT INTO rs_tier_days (set_date) VALUES ($1) ON CONFLICT DO NOTHING RETURNING set_date`, [d]);
    if (!claim.length) continue; // another request is closing it
    const s = await withPicks(sql, setFor(d)); if (!s) continue;
    const tt = await totals(sql, s);
    const cr = crowd(s.cars, tt.counts, tt.prior, tt.players, s.rs || {}, null, tt.pos);
    const rows = await sql(`SELECT player, picks, ord_off FROM rs_tier_lists WHERE set_date = $1 AND NOT flagged`, [d]);
    const h = new Array(BINS).fill(0), obj = v => typeof v === 'string' ? JSON.parse(v) : v || {};
    rows.forEach(r => { h[binOf(rawScore(obj(r.picks), cr, obj(r.ord_off)))]++; });
    await sql(`DELETE FROM rs_tier_hist WHERE set_date = $1`, [d]);
    const bins = [], ns = [];
    h.forEach((n, i) => { if (n) { bins.push(i); ns.push(n); } });
    if (bins.length) await sql(`INSERT INTO rs_tier_hist (set_date, bin, n) SELECT $1, b, n FROM unnest($2::int[], $3::int[]) AS x(b, n)`, [d, bins, ns]);
    await sql(`UPDATE rs_tier_days SET players = $2 WHERE set_date = $1`, [d, rows.length]);
  }
  // Single lists are only needed to close a day. After KEEP_DAYS only the totals stay.
  if (open.length) await sql(`DELETE FROM rs_tier_lists WHERE set_date < $1 AND set_date IN (SELECT set_date FROM rs_tier_days)`, [shiftDay(t, -KEEP_DAYS)]);
}
function shiftDay(d, k) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); }

// ---------- handlers ----------
async function getToday() {
  const t = today(), s = setFor(t);
  if (s) return json({ today: t, set: publicSet(s, false) }, 200, PUBLIC_CACHE);
  const nx = nextSet(t), p = practice();
  return json({ today: t, set: null, next: nx ? nx.date : null, practice: publicSet(p, true) }, 200, PUBLIC_CACHE);
}
async function getDay(d) {
  const t = today(); let s = setFor(d);
  if (!s || d > t) return json({ error: 'No list for that day.' }, 404, PUBLIC_CACHE);
  const sql = await getSql(); await setup(sql);
  s = await withPicks(sql, s);
  if (d < t) await closeOldDays(sql).catch(() => {});
  const tt = await totals(sql, s);
  return json({ today: t, set: publicSet(s, true), counts: tt.counts, prior: tt.prior, pos: tt.pos, hist: tt.hist, players: tt.players, final: tt.final }, 200, PUBLIC_CACHE);
}
async function lockIn(req) {
  let b; try { b = await req.json(); } catch (e) { return json({ error: 'That list could not be read.' }, 400); }
  const t = today(); let s = setFor(t);
  if (!s || b.date !== t) return json({ error: 'That list is no longer open. A new one starts at midnight Central.' }, 409);
  const player = String(b.player || '');
  if (!/^[a-z0-9-]{16,64}$/i.test(player)) return json({ error: 'Your browser’s game ID is missing. Reload and try again.' }, 400);
  const picks = {};
  for (const c of s.cars) { const v = b.picks && b.picks[c.id]; if (!TIERS.includes(v) && v !== NEVER) return json({ error: 'Every car needs a tier.' }, 400); picks[c.id] = v; }
  if (Object.keys(b.picks || {}).length !== s.cars.length) return json({ error: 'That list doesn’t match today’s cars.' }, 400);
  // order inside each tier: offsets of up to a quarter tier (lists before ORDER_FROM are scored by tier alone)
  const off = orderCounts(t) ? offsetsOf(s.cars, picks, b.order && typeof b.order === 'object' ? b.order : {}) : {};
  const took = Math.max(0, Math.min(36e5, Number(b.took) || 0));
  if (took < MIN_MS) return json({ error: 'That was quick. Take a little longer with your list and try again.' }, 400);

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  const conn = scramble('c', t, ip); let pid = scramble('p', player);
  const sql = await getSql(); await setup(sql);
  if (closedThrough !== t) { closedThrough = t; await closeOldDays(sql).catch(() => {}); } // once a day per server instance
  // Signed in? One profile gets one list a day, whichever device it's on. A profile problem never stops a lock-in.
  const who = await (/session/i.test(req.headers.get('cookie') || '') ? profiles().then(p => p.samePerson(req, sql, t)) : Promise.resolve(null)).catch(e => { console.error('profile check', e); return null; });
  if (who && who.player) pid = who.player;
  const [{ n: fromConn }] = await sql(`SELECT count(*)::int AS n FROM rs_tier_lists WHERE set_date = $1 AND conn = $2`, [t, conn]);
  const flagged = fromConn >= PER_CONN;

  s = await withPicks(sql, s);
  // score against everyone so far (the player's list isn't in yet)
  const tt = await totals(sql, s);
  const cr = crowd(s.cars, tt.counts, tt.prior, tt.players, s.rs || {}, null, tt.pos);
  const raw = rawScore(picks, cr, off), bin = binOf(raw);

  // one statement: save the list, and add it to the running totals only if it's new and not flagged
  const res = await sql(`
    WITH ins AS (
      INSERT INTO rs_tier_lists (set_date, player, picks, conn, raw, took_ms, flagged, ord_off)
      VALUES ($1, $2, $3::jsonb, $4, $5, $6, $7, $9::jsonb) ON CONFLICT (set_date, player) DO NOTHING
      RETURNING picks, flagged, ord_off),
    c AS (
      INSERT INTO rs_tier_counts (set_date, car, tier, n, ord_sum, ord_sq)
      SELECT $1, e.key, e.value, 1, coalesce((ins.ord_off->>e.key)::double precision, 0), coalesce((ins.ord_off->>e.key)::double precision, 0) ^ 2
      FROM ins, jsonb_each_text(ins.picks) AS e WHERE NOT ins.flagged
      ON CONFLICT (set_date, car, tier) DO UPDATE SET n = rs_tier_counts.n + 1, ord_sum = rs_tier_counts.ord_sum + excluded.ord_sum, ord_sq = rs_tier_counts.ord_sq + excluded.ord_sq RETURNING 1),
    h AS (
      INSERT INTO rs_tier_hist (set_date, bin, n) SELECT $1, $8, 1 FROM ins WHERE NOT ins.flagged
      ON CONFLICT (set_date, bin) DO UPDATE SET n = rs_tier_hist.n + 1 RETURNING 1)
    SELECT (SELECT count(*) FROM ins)::int AS saved`, [t, pid, JSON.stringify(picks), conn, raw, took, flagged, bin, JSON.stringify(off)]);
  const saved = res[0] && res[0].saved > 0;
  let already = false, ownBin = bin, ownPicks = picks, ownOff = off;
  if (!saved) {
    already = true;
    const prev = await sql(`SELECT picks, raw, flagged, ord_off FROM rs_tier_lists WHERE set_date = $1 AND player = $2`, [t, pid]);
    if (prev[0]) { const obj = v => typeof v === 'string' ? JSON.parse(v) : v || {}; ownPicks = obj(prev[0].picks); ownOff = obj(prev[0].ord_off); ownBin = prev[0].flagged ? -1 : binOf(prev[0].raw || 0); }
  }
  // place in line: this browser's list was the Nth locked in today (every list counts, in the order they arrived)
  const pl = await sql(`SELECT count(*)::int AS n FROM rs_tier_lists l, (SELECT at FROM rs_tier_lists WHERE set_date = $1 AND player = $2) me
    WHERE l.set_date = $1 AND (l.at < me.at OR (l.at = me.at AND l.player <= $2))`, [t, pid]);
  const place = pl[0] ? pl[0].n : 0;
  if (who) await profiles().then(p => p.keep(sql, who.uid, pid)).catch(e => console.error('profile save', e));
  const after = await totals(sql, s);
  return json({ ok: true, already, place, picks: ownPicks, off: ownOff, bin: already ? ownBin : flagged ? -1 : ownBin, counted: already ? ownBin >= 0 : !flagged,
    set: publicSet(s, true), counts: after.counts, prior: after.prior, pos: after.pos, hist: after.hist, players: after.players, final: false });
}

// ---------- owner stats ----------
// Shown in the staff desk (the © in the footer). The site's own /api/me says who is signed in,
// using the same staff sign-in cookie, so this function needs no login code or key of its own.
async function staffRole(req) {
  const cookie = req.headers.get('cookie') || '';
  if (!cookie) return '';
  try {
    const r = await fetch(new URL('/api/me', req.url), { headers: { cookie, accept: 'application/json' }, cache: 'no-store' });
    if (!r.ok) return '';
    const j = await r.json();
    return (j && j.role) || '';
  } catch (e) { return ''; }
}
async function getStats(req) {
  const role = await staffRole(req);
  if (role !== 'owner') return json({ error: role ? 'Only the owner can see tier list stats.' : 'Sign in to the staff desk to see tier list stats.' }, role ? 403 : 401);
  const sql = await getSql(); await setup(sql);
  const t = today();
  const [days, closed, all, back] = await Promise.all([
    sql(`SELECT set_date::text AS d, count(*)::int AS lists, count(*) FILTER (WHERE NOT flagged)::int AS counted,
           count(*) FILTER (WHERE flagged)::int AS flagged, count(DISTINCT conn)::int AS conns,
           min(at) AS first, max(at) AS last, round(avg(took_ms) / 1000)::int AS avg_secs
         FROM rs_tier_lists GROUP BY set_date ORDER BY set_date DESC LIMIT 120`),
    sql(`SELECT set_date::text AS d, players FROM rs_tier_days ORDER BY set_date DESC LIMIT 120`),
    sql(`SELECT count(DISTINCT player)::int AS players FROM rs_tier_lists`),
    sql(`SELECT count(*)::int AS n FROM (SELECT player FROM rs_tier_lists GROUP BY player HAVING count(*) > 1) x`)
  ]);
  const byDay = {};
  closed.forEach(r => { byDay[r.d] = { date: r.d, lists: r.players || 0, counted: r.players || 0, kept: false }; });
  days.forEach(r => { byDay[r.d] = Object.assign(byDay[r.d] || {}, { date: r.d, lists: r.lists, counted: r.counted, flagged: r.flagged, connections: r.conns, first: r.first, last: r.last, avgSecs: r.avg_secs, kept: true }); });
  const list = Object.values(byDay).sort((a, b) => a.date < b.date ? 1 : -1).map(x => { const s = setFor(x.date); return Object.assign(x, { day: s ? dayNo(x.date) : null, theme: s ? s.theme : '' }); });
  return json({ today: t, keepDays: KEEP_DAYS, uniquePlayers: all[0] ? all[0].players : 0, returningPlayers: back[0] ? back[0].n : 0, days: list });
}

// ---------- the owner's own picks (staff desk, Tier list tab) ----------
async function ownerPicks(req) {
  const role = await staffRole(req);
  if (role !== 'owner') return json({ error: role ? 'Only the owner can make RoadStar’s picks.' : 'Sign in to the staff desk to make your picks.' }, role ? 403 : 401);
  const sql = await getSql(); await setup(sql);
  const t = today();
  if (req.method === 'POST') {
    const o = req.headers.get('origin'); let h = ''; try { h = o ? new URL(o).host : ''; } catch (e) { h = '?'; }
    if ((o && ![new URL(req.url).host, req.headers.get('host'), req.headers.get('x-forwarded-host')].includes(h)) || !/json/i.test(req.headers.get('content-type') || '')) return json({ error: 'Not allowed.' }, 403);
    const b = await req.json().catch(() => null) || {}, s = setFor(String(b.date || ''));
    if (!s) return json({ error: 'There’s no list for that day.' }, 404);
    if (s.date < t) return json({ error: 'That day is over, so its picks can’t change.' }, 409);
    if (!goodRs(s, b.rs)) return json({ error: 'Every car needs a tier.' }, 400);
    await sql(`INSERT INTO rs_tier_picks (set_date, rs) VALUES ($1, $2::jsonb) ON CONFLICT (set_date) DO UPDATE SET rs = excluded.rs, at = now()`, [s.date, JSON.stringify(b.rs)]);
  }
  const saved = {}; (await sql(`SELECT set_date::text AS d, rs FROM rs_tier_picks WHERE set_date >= $1`, [t])).forEach(r => { saved[r.d] = typeof r.rs === 'string' ? JSON.parse(r.rs) : r.rs; });
  const n = (await sql(`SELECT count(*)::int AS n FROM rs_tier_lists WHERE set_date = $1`, [t]))[0].n;
  return json({ today: t, playersToday: n, days: dated().filter(s => s.date >= t).map(s => Object.assign(publicSet(s, false), { picks: goodRs(s, saved[s.date]) ? saved[s.date] : null })) });
}

const DEPS = { getSql, setup, json, scramble, setFor, dayNo, today, shiftDay, binOf };

export default {
  async fetch(req) {
    try {
      const u = new URL(req.url);
      const act = u.searchParams.get('account');
      if (act) return await (await profiles()).account(req, act, DEPS);
      if (u.searchParams.get('picks')) return await ownerPicks(req);
      if (req.method === 'POST') return await lockIn(req);
      if (req.method !== 'GET') return json({ error: 'Not allowed.' }, 405);
      if (u.searchParams.get('stats')) return await getStats(req);
      if (u.searchParams.get('players')) {
        const role = await staffRole(req);
        if (role !== 'owner') return json({ error: 'Only the owner can see players.' }, role ? 403 : 401);
        return await (await profiles()).players(req, DEPS);
      }
      const n = u.searchParams.get('day');
      if (n) { const s = dated()[Number(n) - 1]; if (!s) return json({ error: 'No list for that day.' }, 404, PUBLIC_CACHE); return await getDay(s.date); }
      const d = u.searchParams.get('date');
      if (d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: 'Bad date.' }, 400); return await getDay(d); }
      return await getToday();
    } catch (e) {
      console.error('tier', e);
      return json({ error: 'The tier list is having trouble right now. Try again in a minute.' }, 500);
    }
  }
};
