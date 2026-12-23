// RoadStar profiles: one username and email for the Daily Tier List and saved tool reports. Called by api/tier.js (this is shared code, not a server function).
//
//   POST /api/tier?account=code     { email, username? }                    email a 6-digit sign-in code
//   POST /api/tier?account=verify   { email, code, username?, updates, player }  sign in, make the profile, save lists
//   POST /api/tier?account=profile  { username, updates, player }            make a profile when already signed in
//   POST /api/tier?account=sync     { player, notes }                        save this browser's lists, get all saved ones
//   POST /api/tier?account=updates  { on }                                   turn RoadStar update emails on or off
//   POST /api/tier?account=reports                                           this person's saved tool reports
//   POST /api/tier?account=savereport { id?, tool, title, query, figs }      save a report, or update one
//   POST /api/tier?account=renamereport { id, title } | dropreport { id }
//   POST /api/tier?account=signout | delete
//   GET  /api/tier?players=1[&format=csv]                                    the owner's list of players
//
// Sign-in is the site's own Neon Auth (see _lib/auth.js). A profile is a "reader" account: it gives no staff access.
// Lists are copied from rs_tier_lists, never taken from the browser, so streaks and badges can be trusted.
import { authBase, forwardHeaders, getSession, verifiedOf } from './auth.js';
import { ensureSchema } from './db.js';
import { CONSENT_VERSION, LISTS, CONSENT_STATEMENT } from './consent.js';
import { sendAlert, signupAlert } from './alerts.js';
import { randomUUID } from 'node:crypto';

const EMAIL = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-z]{2,}$/i;
const NAME = /^[A-Za-z0-9_]{3,20}$/;
const RESERVED = /^(road_?star.*|admin.*|owner|staff|official|moderator|mod|support|help|system|everyone|anonymous|null|undefined|joshua_?menhennett)$/i;
const CODES_PER_EMAIL = 5, CODES_PER_CONN = 15; // per hour

class Stop extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }

let ready = null;
function setup(sql) {
  return ready || (ready = (async () => {
    await ensureSchema(); // the email list lives there; the list itself says who is subscribed
    await sql(`CREATE TABLE IF NOT EXISTS rs_players (uid text PRIMARY KEY, username text NOT NULL, username_key text NOT NULL UNIQUE, email text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), seen_at timestamptz NOT NULL DEFAULT now())`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_player_ids (player text PRIMARY KEY, uid text NOT NULL)`);
    await sql(`CREATE INDEX IF NOT EXISTS rs_player_ids_uid ON rs_player_ids (uid)`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_player_lists (uid text NOT NULL, set_date date NOT NULL, player text NOT NULL, picks jsonb NOT NULL, place int, raw real, counted boolean NOT NULL DEFAULT true, at timestamptz NOT NULL, notes jsonb NOT NULL DEFAULT '{}'::jsonb, PRIMARY KEY (uid, set_date))`);
    await sql(`ALTER TABLE rs_player_lists ADD COLUMN IF NOT EXISTS ord_off jsonb`); // order inside tiers (24 Dec 2026)
    await sql(`CREATE TABLE IF NOT EXISTS rs_reports (id text PRIMARY KEY, uid text NOT NULL, tool text NOT NULL, title text NOT NULL, query text NOT NULL, figs jsonb NOT NULL DEFAULT '[]'::jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
    await sql(`CREATE INDEX IF NOT EXISTS rs_reports_uid ON rs_reports (uid, updated_at)`);
    await sql(`CREATE TABLE IF NOT EXISTS rs_player_codes (key text NOT NULL, at timestamptz NOT NULL DEFAULT now())`);
    await sql(`CREATE INDEX IF NOT EXISTS rs_player_codes_key ON rs_player_codes (key, at)`);
  })().catch(e => { ready = null; throw e; }));
}

// The signed-in person, or null. Costs nothing for players without a sign-in cookie.
async function person(req) {
  const s = await getSession(req);
  return s && s.user && verifiedOf(s.user) ? s.user : null;
}
const profileOf = async (sql, uid) => (await sql(`SELECT p.uid, p.username, p.email, EXISTS (SELECT 1 FROM rs_subscribers s WHERE s.email = p.email AND s.status = 'subscribed' AND s.newsletter) AS updates FROM rs_players p WHERE p.uid = $1`, [uid]))[0] || null;

// ---------- used by the game when a list is locked in ----------
// If this person already locked in today on another device, returns that list's player ID, so one account = one list a day.
export async function samePerson(req, sql, date) {
  const u = await person(req); if (!u) return null;
  await setup(sql);
  if (!(await profileOf(sql, u.id))) return null;
  const r = await sql(`SELECT player FROM rs_player_lists WHERE uid = $1 AND set_date = $2`, [u.id, date]);
  return { uid: u.id, player: r[0] ? r[0].player : null };
}
// Tie a browser's game ID to a profile and copy its lists in. False if that ID belongs to someone else's profile.
export async function keep(sql, uid, pid) {
  await sql(`INSERT INTO rs_player_ids (player, uid) VALUES ($1, $2) ON CONFLICT (player) DO NOTHING`, [pid, uid]);
  const own = await sql(`SELECT uid FROM rs_player_ids WHERE player = $1`, [pid]);
  if (!own[0] || own[0].uid !== uid) return false;
  await sql(`INSERT INTO rs_player_lists (uid, set_date, player, picks, ord_off, place, raw, counted, at)
    SELECT $1::text, l.set_date, l.player, l.picks, l.ord_off,
      (SELECT count(*)::int FROM rs_tier_lists x WHERE x.set_date = l.set_date AND (x.at < l.at OR (x.at = l.at AND x.player <= l.player))),
      l.raw, NOT l.flagged, l.at
    FROM rs_tier_lists l WHERE l.player = $2 ON CONFLICT (uid, set_date) DO NOTHING`, [uid, pid]);
  return true;
}

// ---------- the account requests ----------
export async function account(req, action, d) {
  try {
    if (req.method !== 'POST') throw new Stop(405, 'Not allowed.');
    if (!/json/i.test(req.headers.get('content-type') || '')) throw new Stop(415, 'Not allowed.');
    const o = req.headers.get('origin');
    if (o) { let h = ''; try { h = new URL(o).host; } catch (e) {} const mine = [new URL(req.url).host, req.headers.get('host'), req.headers.get('x-forwarded-host')]; if (!mine.includes(h)) throw new Stop(403, 'Not allowed.'); }
    const b = await req.json().catch(() => ({})) || {};
    const sql = await d.getSql(); await d.setup(sql); await setup(sql);
    const run = { code, verify, profile, sync, updates, signout, delete: remove, reports, savereport, renamereport, dropreport }[action];
    if (!run) throw new Stop(404, 'Not found.');
    return await run(req, b, sql, d);
  } catch (e) {
    if (e instanceof Stop) return d.json({ error: e.message, code: e.code }, e.status);
    console.error('players', action, e);
    return d.json({ error: 'Profiles are having trouble right now. Your list is still saved in this browser. Try again in a minute.' }, 500);
  }
}

const cleanEmail = v => { const e = String(v || '').trim().toLowerCase(); if (!e || e.length > 254 || !EMAIL.test(e)) throw new Stop(400, 'Enter a valid email address.', 'bad-email'); return e; };
function cleanName(v) {
  const n = String(v || '').trim();
  if (!NAME.test(n)) throw new Stop(400, 'Usernames are 3 to 20 letters, numbers or underscores.', 'bad-username');
  if (RESERVED.test(n)) throw new Stop(400, 'That username is reserved. Pick another one.', 'bad-username');
  return n;
}
const taken = async (sql, n) => (await sql(`SELECT 1 AS ok FROM rs_players WHERE username_key = $1`, [n.toLowerCase()])).length > 0;
const TAKEN = () => new Stop(409, 'That username is taken. Pick another one.', 'taken');

async function neon(req, path, body) {
  const base = authBase();
  if (!base) throw new Stop(503, 'Profiles aren’t switched on yet. Your list is still saved in this browser.', 'off');
  let r; try { r = await fetch(base + '/' + path, { method: 'POST', headers: forwardHeaders(req, { 'content-type': 'application/json' }), body: JSON.stringify(body) }); }
  catch (e) { console.error('neon auth', path, e); throw new Stop(502, 'The sign-in service can’t be reached right now. Try again in a minute.'); }
  const j = await r.json().catch(() => null);
  return { r, j, why: ((j && (j.code || '')) + ' ' + (j && (j.message || j.error) || '')).trim() };
}
const cookiesOf = r => typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? [r.headers.get('set-cookie')] : []);
// Same as api/auth.js: make Neon Auth's cookie belong to this site.
const ownCookie = c => c.split(';').map(s => s.trim()).filter(s => s && !/^domain=/i.test(s)).map(s => (/^path=/i.test(s) ? 'Path=/' : s)).join('; ');
function withCookies(res, r) { for (const c of cookiesOf(r)) res.headers.append('set-cookie', ownCookie(c)); return res; }

async function code(req, b, sql, d) {
  const email = cleanEmail(b.email);
  if (b.username != null) { const n = cleanName(b.username); if (await taken(sql, n)) throw TAKEN(); }
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  const keys = [[d.scramble('ce', email), CODES_PER_EMAIL], [d.scramble('cc', ip), CODES_PER_CONN]];
  await sql(`DELETE FROM rs_player_codes WHERE at < now() - interval '1 day'`);
  for (const [k, max] of keys) {
    const n = (await sql(`SELECT count(*)::int AS n FROM rs_player_codes WHERE key = $1 AND at > now() - interval '1 hour'`, [k]))[0].n;
    if (n >= max) throw new Stop(429, 'That’s a lot of codes. Wait an hour, then try again.', 'too-many');
  }
  for (const [k] of keys) await sql(`INSERT INTO rs_player_codes (key) VALUES ($1)`, [k]);
  const { r, why } = await neon(req, 'email-otp/send-verification-otp', { email, type: 'sign-in' });
  if (!r.ok) {
    console.error('sign-in code not sent', r.status, why);
    if (r.status === 429) throw new Stop(429, 'Too many codes have been sent. Wait a few minutes, then try again.', 'too-many');
    throw new Stop(503, 'We couldn’t send a code. Your list is still saved in this browser. Try again later.', 'not-sent');
  }
  return d.json({ ok: true });
}

async function verify(req, b, sql, d) {
  const email = cleanEmail(b.email), otp = String(b.code || '').replace(/\D/g, '');
  if (otp.length !== 6) throw new Stop(400, 'Enter the 6-digit code from the email.', 'bad-code');
  const body = { email, otp }; if (b.username && NAME.test(String(b.username))) body.name = String(b.username);
  const { r, j, why } = await neon(req, 'sign-in/email-otp', body);
  if (!r.ok) {
    if (/too.?many/i.test(why) || r.status === 429) throw new Stop(429, 'Too many tries with that code. Send a new one.', 'bad-code');
    if (/otp|invalid|expired/i.test(why)) throw new Stop(400, 'That code didn’t work. Check it, or send a new one.', 'bad-code');
    console.error('sign-in with code failed', r.status, why);
    throw new Stop(503, 'We couldn’t sign you in. Your list is still saved in this browser. Try again later.', 'off');
  }
  const user = j && j.user; if (!user || !user.id) throw new Error('no user came back from sign-in');
  let p = await profileOf(sql, user.id), made = false, again = null;
  if (!p && b.username != null) {
    try { p = await create(req, sql, { id: user.id, email }, b); made = true; }
    catch (e) { if (!(e instanceof Stop)) throw e; again = e.message; }
  }
  if (!p) return withCookies(d.json({ signedIn: true, needUsername: true, error: again || undefined }), r);
  return withCookies(d.json(Object.assign({ made }, await state(sql, d, p, b))), r);
}

async function create(req, sql, user, b) {
  const n = cleanName(b.username);
  try { await sql(`INSERT INTO rs_players (uid, username, username_key, email) VALUES ($1, $2, $3, $4)`, [user.id, n, n.toLowerCase(), String(user.email || '').toLowerCase()]); }
  catch (e) { if (/duplicate|unique/i.test(e.message || '')) { const had = await profileOf(sql, user.id); if (had) return had; throw TAKEN(); } throw e; }
  if (b.updates === true) await setUpdates(req, sql, user.id, true).catch(e => console.error('updates', e));
  return profileOf(sql, user.id);
}

async function signedIn(req, sql) { const u = await person(req); return u ? { u, p: await profileOf(sql, u.id) } : null; }
async function need(req, sql) { const s = await signedIn(req, sql); if (!s || !s.p) throw new Stop(401, 'You’re signed out. Sign in again.', 'signed-out'); return s; }

async function profile(req, b, sql, d) {
  const s = await signedIn(req, sql); if (!s) throw new Stop(401, 'You’re signed out. Sign in again.', 'signed-out');
  const p = s.p || await create(req, sql, s.u, b);
  return d.json(Object.assign({ made: !s.p }, await state(sql, d, p, b)));
}
async function sync(req, b, sql, d) {
  const s = await signedIn(req, sql);
  if (!s) return d.json({ signedIn: false });
  if (!s.p) return d.json({ signedIn: true, needUsername: true });
  return d.json(await state(sql, d, s.p, b));
}

// What the browser remembers about its scores (for "Locked in at 57"). Display only: scores can be worked out again from the picks.
const snap = s => s && Number.isFinite(s.score) && s.score >= 0 && s.score <= 100 ? { score: Math.round(s.score), label: String(s.label || '').slice(0, 30), fixed: !!s.fixed, players: Math.max(0, Math.round(Number(s.players) || 0)), at: Math.round(Number(s.at) || 0) } : null;
async function state(sql, d, p, b) {
  let other = false;
  if (/^[a-z0-9-]{16,64}$/i.test(String(b.player || ''))) other = !(await keep(sql, p.uid, d.scramble('p', String(b.player))));
  if (!other && b.notes && typeof b.notes === 'object') for (const [date, v] of Object.entries(b.notes).slice(0, 60)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !v) continue;
    const n = {}; for (const k of ['first', 'last', 'final']) { const x = snap(v[k]); if (x) n[k] = x; }
    if (!Object.keys(n).length) continue;
    // the first score is kept once saved; the others follow the latest look
    await sql(`UPDATE rs_player_lists SET notes = notes || $3::jsonb || (CASE WHEN notes ? 'first' THEN jsonb_build_object('first', notes->'first') ELSE '{}'::jsonb END) WHERE uid = $1 AND set_date = $2`, [p.uid, date, JSON.stringify(n)]);
  }
  await sql(`UPDATE rs_players SET seen_at = now() WHERE uid = $1`, [p.uid]);
  const rows = await sql(`SELECT set_date::text AS date, picks, ord_off, place, raw, counted, notes FROM rs_player_lists WHERE uid = $1 ORDER BY set_date DESC LIMIT 400`, [p.uid]);
  const obj = v => typeof v === 'string' ? JSON.parse(v) : v || {};
  return { signedIn: true, otherPlayer: other, profile: { username: p.username, updates: !!p.updates },
    lists: rows.map(r => { const s = d.setFor(r.date), n = obj(r.notes); return { date: r.date, day: s ? d.dayNo(r.date) : 0, theme: s ? s.theme : '', picks: obj(r.picks), off: obj(r.ord_off), place: r.place || 0, counted: r.counted, bin: r.counted ? d.binOf(r.raw || 0) : -1, first: n.first, last: n.last, final: n.final }; }) };
}

// RoadStar updates use the site's one email list (writer's desk, Sign-ups), with the same consent record as the sign-up form.
async function setUpdates(req, sql, uid, on) {
  const p = await profileOf(sql, uid); if (!p) return;
  const now = new Date().toISOString();
  if (on) {
    const rec = { at: now, source: 'tier-list', page: '/games/tier-list', version: CONSENT_VERSION, agreed: [LISTS.newsletter], statement: CONSENT_STATEMENT };
    const before = (await sql(`SELECT status FROM rs_subscribers WHERE email = $1`, [p.email]))[0];
    await sql(`INSERT INTO rs_subscribers (email, newsletter, status, consents) VALUES ($1, true, 'subscribed', $2::jsonb)
      ON CONFLICT (email) DO UPDATE SET newsletter = true, status = 'subscribed', updated_at = now(), consents = rs_subscribers.consents || excluded.consents`, [p.email, JSON.stringify([rec])]);
    if (!before || before.status !== 'subscribed') {
      const total = (await sql(`SELECT count(*)::int AS n FROM rs_subscribers WHERE status = 'subscribed'`))[0].n;
      await sendAlert(signupAlert({ email: p.email, source: 'tier-list', page: '/games/tier-list', total, origin: new URL(req.url).origin })).catch(() => {});
    }
  } else {
    await sql(`UPDATE rs_subscribers SET status = 'unsubscribed', newsletter = false, accounts = false, games = false, updated_at = now(), consents = consents || $2::jsonb WHERE email = $1`, [p.email, JSON.stringify([{ at: now, unsubscribed: true, by: 'player' }])]);
  }
}
async function updates(req, b, sql, d) { const s = await need(req, sql); await setUpdates(req, sql, s.u.id, b.on === true); return d.json({ ok: true, updates: b.on === true }); }

// ---------- saved tool reports ----------
// A report is the tool's own numbers, in the same form as its Copy link address, plus a few headline figures
// for the card on the profile page. Only the person who saved it can read or change it.
const TOOLS = ['safe-pricing', 'car-budget', 'loan-calculator'], MAX_REPORTS = 100;
const line = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
async function reportList(sql, uid) {
  const rows = await sql(`SELECT id, tool, title, query, figs, created_at, updated_at FROM rs_reports WHERE uid = $1 ORDER BY updated_at DESC LIMIT ${MAX_REPORTS}`, [uid]);
  return rows.map(r => ({ id: r.id, tool: r.tool, title: r.title, query: r.query, figs: typeof r.figs === 'string' ? JSON.parse(r.figs) : r.figs || [], created: new Date(r.created_at).toISOString(), updated: new Date(r.updated_at).toISOString() }));
}
async function reports(req, b, sql, d) { const s = await need(req, sql); return d.json({ reports: await reportList(sql, s.u.id) }); }
async function savereport(req, b, sql, d) {
  const s = await need(req, sql), uid = s.u.id;
  const title = line(b.title, 80), query = String(b.query || '');
  if (!TOOLS.includes(b.tool)) throw new Stop(400, 'That tool’s reports can’t be saved.');
  if (!title) throw new Stop(400, 'Give the report a name.', 'no-title');
  if (!query || query.length > 2000 || !/^[A-Za-z0-9*\-._+%&=]+$/.test(query)) throw new Stop(400, 'Those numbers couldn’t be saved. Reload the page and try again.');
  const figs = (Array.isArray(b.figs) ? b.figs : []).slice(0, 4).map(f => Array.isArray(f) ? [line(f[0], 40), line(f[1], 40)] : null).filter(f => f && f[0] && f[1]);
  let id = String(b.id || '');
  if (id) {
    const r = await sql(`UPDATE rs_reports SET title = $3, query = $4, figs = $5::jsonb, updated_at = now() WHERE id = $1 AND uid = $2 AND tool = $6 RETURNING id`, [id, uid, title, query, JSON.stringify(figs), b.tool]);
    if (!r.length) throw new Stop(404, 'That report was deleted. Save it as a new one.', 'gone');
  } else {
    const n = (await sql(`SELECT count(*)::int AS n FROM rs_reports WHERE uid = $1`, [uid]))[0].n;
    if (n >= MAX_REPORTS) throw new Stop(409, 'You have ' + MAX_REPORTS + ' saved reports, which is the most a profile holds. Delete one first.', 'full');
    id = randomUUID();
    await sql(`INSERT INTO rs_reports (id, uid, tool, title, query, figs) VALUES ($1, $2, $3, $4, $5, $6::jsonb)`, [id, uid, b.tool, title, query, JSON.stringify(figs)]);
  }
  return d.json({ ok: true, id, title });
}
async function renamereport(req, b, sql, d) {
  const s = await need(req, sql), title = line(b.title, 80); if (!title) throw new Stop(400, 'Give the report a name.', 'no-title');
  const r = await sql(`UPDATE rs_reports SET title = $3 WHERE id = $1 AND uid = $2 RETURNING id`, [String(b.id || ''), s.u.id, title]);
  if (!r.length) throw new Stop(404, 'That report was already deleted.', 'gone');
  return d.json({ ok: true, title });
}
async function dropreport(req, b, sql, d) { const s = await need(req, sql); await sql(`DELETE FROM rs_reports WHERE id = $1 AND uid = $2`, [String(b.id || ''), s.u.id]); return d.json({ ok: true }); }

async function signout(req, b, sql, d) { const { r } = await neon(req, 'sign-out', {}); if (!r.ok) throw new Stop(502, 'We couldn’t sign you out. Try again.'); return withCookies(d.json({ ok: true }), r); }

async function remove(req, b, sql, d) {
  const s = await need(req, sql), uid = s.u.id;
  await setUpdates(req, sql, uid, false).catch(e => console.error('updates', e));
  await sql(`DELETE FROM rs_player_lists WHERE uid = $1`, [uid]);
  await sql(`DELETE FROM rs_reports WHERE uid = $1`, [uid]);
  await sql(`DELETE FROM rs_player_ids WHERE uid = $1`, [uid]);
  await sql(`DELETE FROM rs_players WHERE uid = $1`, [uid]);
  const res = d.json({ ok: true });
  const out = await neon(req, 'sign-out', {}).catch(() => null); if (out) withCookies(res, out.r);
  // Remove the sign-in too, unless it's a staff account (those are managed in the desk).
  try {
    const staff = /admin/i.test(String(s.u.role || '')) || String(process.env.OWNER_EMAIL || '').trim().toLowerCase() === String(s.u.email || '').toLowerCase()
      || (await sql(`SELECT 1 AS ok FROM rs_roles WHERE user_id = $1`, [uid])).length > 0;
    if (!staff) await sql(`DELETE FROM neon_auth."user" WHERE id::text = $1`, [uid]);
  } catch (e) { console.error('sign-in not removed for a deleted profile', uid, e.message); }
  return res;
}

// ---------- the owner's list of players ----------
export async function players(req, d) {
  const sql = await d.getSql(); await d.setup(sql); await setup(sql);
  const rows = await sql(`SELECT p.username, p.email, EXISTS (SELECT 1 FROM rs_subscribers s WHERE s.email = p.email AND s.status = 'subscribed' AND s.newsletter) AS updates, p.created_at, p.seen_at, coalesce(l.dates, '') AS dates, (SELECT count(*)::int FROM rs_reports r WHERE r.uid = p.uid) AS reports
    FROM rs_players p LEFT JOIN (SELECT uid, string_agg(set_date::text, ',' ORDER BY set_date DESC) AS dates FROM rs_player_lists GROUP BY uid) l ON l.uid = p.uid ORDER BY p.created_at DESC`);
  const t = d.today(), iso = v => new Date(v).toISOString();
  const list = rows.map(r => { const ds = r.dates ? r.dates.split(',') : []; return { username: r.username, email: r.email, updates: r.updates, joined: iso(r.created_at), seen: iso(r.seen_at), reports: r.reports, played: ds.length, last: ds[0] || '', ...streaks(ds, t, d.shiftDay) }; });
  if (new URL(req.url).searchParams.get('format') === 'csv') {
    const cell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const head = ['Username', 'Email', 'Agreed to RoadStar updates', 'Joined (UTC)', 'Days played', 'Current streak', 'Best streak', 'Last list', 'Saved reports'];
    const out = [head, ...list.map(p => [p.username, p.email, p.updates ? 'Yes' : 'No', p.joined.slice(0, 16).replace('T', ' '), p.played, p.streak, p.best, p.last, p.reports])];
    return new Response('\ufeff' + out.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n', { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': 'attachment; filename="roadstar-players-' + t + '.csv"' } });
  }
  return d.json({ total: list.length, updates: list.filter(p => p.updates).length, players: list.slice(0, 500) });
}
// Days in a row, from dates sorted newest first. Today doesn't break a streak until it's over.
export function streaks(ds, today, shiftDay) {
  let best = 0, run = 0, prev = null, streak = 0;
  for (const x of ds) { run = prev && shiftDay(prev, -1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  if (ds[0] === today || ds[0] === shiftDay(today, -1)) { streak = 1; while (ds[streak] && ds[streak] === shiftDay(ds[streak - 1], -1)) streak++; }
  return { streak, best };
}
