// Weekly polls (the Polls page, /polls and /poll/<id>).
//   GET  /api/polls?op=current          this week's poll, or the most recent closed one
//   GET  /api/polls?op=get&id=<id>      one poll
//   GET  /api/polls?op=list             open and past polls, for the archive
//   POST /api/polls { op: 'vote', id, picks, writeins }
// Readers don't sign in. Each browser keeps a random voting ID (sent as x-rs-voter) and gets one
// vote per poll. The server stores only a scrambled form of that ID, so votes can't be traced back.
// Results (your exact-match share, where you land, the standings) come back once you've voted,
// or to everyone once the poll has closed.
// Editors and the owner, in the writer's desk:
//   GET  ?op=admin                      every poll, with vote counts
//   GET  ?op=admin&id=<id>              one poll with full counts and every reader suggestion
//   GET  ?op=export&id=<id>             the results as a CSV, with Spotify search links
//   POST { op: 'save', id?, poll }      create or change a poll
//   POST { op: 'delete', id }           delete a poll and its votes
//   POST { op: 'writein', id, key, action, into }   approve, hide, pending, merge or promote a suggestion
import { createHash, randomBytes } from 'node:crypto';
import { sql, ensureSchema, json, fail, httpError } from './_lib/db.js';
import { context } from './_lib/auth.js';
import { level } from './_lib/rules.js';
import { pollState, publicPoll, sanitizePoll, planVote, tally, playlistRows, MAX_OPTIONS } from './_lib/poll-core.js';
import { POLLS_ON } from './_lib/features.js';

const ID = /^[a-z0-9-]{1,80}$/;
const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;
const PER_IP_HOUR = 40; // votes per poll from one connection in an hour (households and offices share one)
const EDGE = { 'cache-control': 'public, max-age=0, must-revalidate', 'vercel-cdn-cache-control': 'max-age=30, stale-while-revalidate=300' };

const sha = s => createHash('sha256').update(s).digest('hex');
const salt = () => process.env.POLL_SALT || process.env.DATABASE_URL || 'roadstar';
function voterOf(req, id) {
  const t = String(req.headers.get('x-rs-voter') || '');
  return TOKEN.test(t) ? sha('rs-poll:' + id + ':' + t) : null;
}
function ipOf(req, id) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  return sha(salt() + ':' + id + ':' + ip).slice(0, 32);
}
function idOf(v) { const id = String(v || ''); if (!ID.test(id)) throw httpError(400, 'That poll address isn’t valid.', 'bad-id'); return id; }

async function loadPoll(id) {
  const r = await sql()`select data from rs_docs where path = ${'polls/' + id}`;
  return r[0] ? r[0].data : null;
}
async function allPolls() {
  const r = await sql()`select path, data from rs_docs where parent = 'polls'`;
  return r.map(x => ({ id: String(x.path).slice(6), p: x.data }));
}
async function loadVotes(id) {
  const r = await sql()`select picks, (extract(epoch from at) * 1000)::float8 as at from rs_poll_votes where poll_id = ${id} order by at, voter`;
  return r.map(x => ({ picks: x.picks || [], at: Number(x.at) }));
}
async function loadWriteins(id) {
  const r = await sql()`select key, title, artist, status, merged_into, (extract(epoch from first_at) * 1000)::float8 as first from rs_poll_writeins where poll_id = ${id}`;
  return r.map(x => ({ key: x.key, title: x.title, artist: x.artist || '', status: x.status, into: x.merged_into || null, first: Number(x.first) }));
}
async function totals() {
  const r = await sql()`select poll_id, count(*)::int as n from rs_poll_votes group by poll_id`;
  const m = {}; r.forEach(x => { m[x.poll_id] = x.n; }); return m;
}

// What one reader sees: the poll, the number of votes, and results once they've voted (or it's closed).
async function view(id, p, voter) {
  const q = sql(); const state = pollState(p);
  const mine = voter ? (await q`select picks, (extract(epoch from at) * 1000)::float8 as at from rs_poll_votes where poll_id = ${id} and voter = ${voter}`)[0] : null;
  if (!mine && state !== 'closed') {
    const c = await q`select count(*)::int as n from rs_poll_votes where poll_id = ${id}`;
    return { poll: publicPoll(id, p), voted: false, total: c[0].n, results: null };
  }
  const [votes, wis] = await Promise.all([loadVotes(id), loadWriteins(id)]);
  const t = tally(p, votes, wis, { mine: mine ? mine.picks : null, mineAt: mine ? Number(mine.at) : 0 });
  return { poll: publicPoll(id, p), voted: !!mine, total: t.total, results: t };
}

async function nextOpens(list) {
  const later = list.filter(x => pollState(x.p) === 'scheduled').map(x => x.p.opens).sort((a, b) => a - b);
  return later[0] || null;
}

async function archive() {
  const list = (await allPolls()).filter(x => ['open', 'closed'].includes(pollState(x.p))).sort((a, b) => b.p.opens - a.p.opens);
  const n = await totals();
  const counts = await sql()`select v.poll_id, k.key, count(*)::int as n from rs_poll_votes v, jsonb_array_elements_text(v.picks) as k(key) group by v.poll_id, k.key`;
  const wis = await sql()`select poll_id, key, title, artist, status, merged_into from rs_poll_writeins`;
  return list.map(({ id, p }) => {
    const out = { id, title: p.title, dek: p.dek || '', kind: p.kind, pick: p.pick, opens: p.opens, closes: p.closes, state: pollState(p), total: n[id] || 0, playlistUrl: p.playlistUrl || '', top: [] };
    if (out.state !== 'closed' || !out.total) return out;
    const W = {}; wis.filter(w => w.poll_id === id).forEach(w => { W[w.key] = w; });
    const opt = {}; p.options.forEach(o => { opt[o.id] = o; });
    const c = {};
    counts.filter(r => r.poll_id === id).forEach(r => {
      let k = r.key, hop = 0; while (W[k] && W[k].status === 'merged' && W[k].merged_into && hop++ < 6) k = W[k].merged_into;
      c[k] = (c[k] || 0) + r.n;
    });
    out.top = Object.keys(c).filter(k => opt[k] || (W[k] && W[k].status === 'approved'))
      .map(k => ({ title: (opt[k] || W[k]).title, artist: (opt[k] || W[k]).artist || '', pct: Math.round(1000 * c[k] / out.total) / 10, count: c[k] }))
      .sort((a, b) => b.count - a.count).slice(0, 3);
    return out;
  });
}

async function adminView(id) {
  const p = await loadPoll(id); if (!p) throw httpError(404, 'That poll wasn’t found.', 'not-found');
  const [votes, wis] = await Promise.all([loadVotes(id), loadWriteins(id)]);
  const t = tally(p, votes, wis, { full: true });
  return { id, poll: p, state: pollState(p), results: t, playlist: playlistRows(p, t) };
}

const csvCell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const STATUS_NAME = { list: 'On the list', approved: 'Reader suggestion (approved)', pending: 'Reader suggestion (not checked yet)', hidden: 'Reader suggestion (hidden)', merged: 'Merged', promoted: 'On the list', removed: 'Removed from the list' };

async function staff(req) {
  const ctx = await context(req);
  if (level(ctx) < 3) throw httpError(ctx.uid ? 403 : 401, 'Only editors and the owner can manage polls.', 'permission-denied');
  return ctx;
}

export default {
  async fetch(req) {
    // Polls are switched off for now (see _lib/features.js).
    if (!POLLS_ON) return json({ error: 'Polls are off for now.', code: 'polls-off' }, 404);
    try {
      await ensureSchema();
      const u = new URL(req.url);
      const q = sql();
      if (req.method === 'GET') {
        const op = u.searchParams.get('op') || 'current';
        if (op === 'list') return json({ polls: await archive() }, 200, EDGE);
        if (op === 'current') {
          const list = await allPolls();
          const live = list.filter(x => ['open', 'closed'].includes(pollState(x.p)));
          const open = live.filter(x => pollState(x.p) === 'open').sort((a, b) => b.p.opens - a.p.opens)[0];
          const pick = open || live.filter(x => pollState(x.p) === 'closed').sort((a, b) => b.p.closes - a.p.closes)[0];
          const next = await nextOpens(list);
          if (!pick) return json({ poll: null, nextOpens: next });
          return json(Object.assign(await view(pick.id, pick.p, voterOf(req, pick.id)), { nextOpens: next }));
        }
        if (op === 'get') {
          const id = idOf(u.searchParams.get('id'));
          const p = await loadPoll(id);
          if (!p || !['open', 'closed'].includes(pollState(p))) throw httpError(404, 'That poll wasn’t found.', 'not-found');
          return json(await view(id, p, voterOf(req, id)));
        }
        if (op === 'admin') {
          await staff(req);
          const id = u.searchParams.get('id');
          if (id) return json(await adminView(idOf(id)));
          const n = await totals();
          const polls = (await allPolls()).map(({ id, p }) => ({ id, poll: p, state: pollState(p), total: n[id] || 0 })).sort((a, b) => b.poll.opens - a.poll.opens);
          return json({ polls });
        }
        if (op === 'export') {
          await staff(req);
          const id = idOf(u.searchParams.get('id'));
          const a = await adminView(id); const songs = a.poll.kind === 'songs';
          const head = ['Rank', songs ? 'Song' : 'Choice'].concat(songs ? ['Artist'] : [], ['Votes', 'Share of voters (%)', 'Source'], songs ? ['Spotify search'] : []);
          const rows = a.results.standings.map(r => [r.rank, r.title].concat(songs ? [r.artist] : [], [r.count, r.pct, STATUS_NAME[r.status] || r.status],
            songs ? ['https://open.spotify.com/search/' + encodeURIComponent((r.title + ' ' + r.artist).trim())] : []));
          const csv = '﻿' + [head].concat(rows).map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
          return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': 'attachment; filename="roadstar-poll-' + id + '.csv"' } });
        }
        throw httpError(400, 'Unknown request.', 'bad-op');
      }

      if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
      const b = await req.json().catch(() => ({}));

      if (b.op === 'vote') {
        if (b.website) return json({ ok: true }); // a hidden field only bots fill in
        const id = idOf(b.id);
        const p = await loadPoll(id);
        if (!p || !['open', 'closed'].includes(pollState(p))) throw httpError(404, 'That poll wasn’t found.', 'not-found');
        const voter = voterOf(req, id);
        if (!voter) throw httpError(400, 'Your browser didn’t send a voting ID. Allow this site to store data, then try again.', 'no-voter');
        if (pollState(p) !== 'open') return json(Object.assign(await view(id, p, voter), { closedNow: true }), 409);
        const had = await q`select 1 as ok from rs_poll_votes where poll_id = ${id} and voter = ${voter}`;
        if (had.length) return json(Object.assign(await view(id, p, voter), { already: true }));
        const ip = ipOf(req, id);
        const recent = await q`select count(*)::int as n from rs_poll_votes where poll_id = ${id} and ip = ${ip} and at > now() - interval '1 hour'`;
        if (recent[0].n >= PER_IP_HOUR) throw httpError(429, 'A lot of votes have come from this connection in the last hour. Try again later.', 'too-many');
        const known = {}; (await loadWriteins(id)).forEach(w => { known[w.key] = w; });
        const plan = planVote(p, b, known);
        for (const w of plan.add) {
          await q`insert into rs_poll_writeins (poll_id, key, title, artist) values (${id}, ${w.key}, ${w.title}, ${w.artist}) on conflict (poll_id, key) do nothing`;
        }
        await q`insert into rs_poll_votes (poll_id, voter, picks, ip) values (${id}, ${voter}, ${JSON.stringify(plan.keys)}::jsonb, ${ip}) on conflict (poll_id, voter) do nothing`;
        return json(Object.assign(await view(id, p, voter), { justVoted: true }));
      }

      await staff(req);
      if (b.op === 'save') {
        let id = b.id ? idOf(b.id) : null;
        const prev = id ? await loadPoll(id) : null;
        if (id && !prev) throw httpError(404, 'That poll wasn’t found. It may have been deleted.', 'not-found');
        const poll = sanitizePoll(b.poll, prev);
        if (prev) {
          const n = (await q`select count(*)::int as n from rs_poll_votes where poll_id = ${id}`)[0].n;
          if (n && (prev.pick !== poll.pick || prev.kind !== poll.kind)) throw httpError(409, 'This poll already has ' + n + (n === 1 ? ' vote' : ' votes') + ', so its type and number of picks can’t change. Make a new poll instead.', 'has-votes');
        }
        if (!id) {
          const base = poll.title.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'poll';
          id = base + '-' + randomBytes(3).toString('hex').slice(0, 4);
        }
        await q`insert into rs_docs (path, parent, data) values (${'polls/' + id}, 'polls', ${JSON.stringify(poll)}::jsonb)
                on conflict (path) do update set data = excluded.data, updated_at = now()`;
        return json({ ok: true, id, poll });
      }
      if (b.op === 'delete') {
        const id = idOf(b.id);
        await q`delete from rs_poll_votes where poll_id = ${id}`;
        await q`delete from rs_poll_writeins where poll_id = ${id}`;
        await q`delete from rs_docs where path = ${'polls/' + id}`;
        return json({ ok: true });
      }
      if (b.op === 'writein') {
        const id = idOf(b.id);
        const p = await loadPoll(id); if (!p) throw httpError(404, 'That poll wasn’t found.', 'not-found');
        const key = String(b.key || '');
        const row = (await q`select key, title, artist, status, merged_into from rs_poll_writeins where poll_id = ${id} and key = ${key}`)[0];
        if (!row) throw httpError(404, 'That suggestion wasn’t found.', 'not-found');
        const action = String(b.action || '');
        if (action === 'approve' || action === 'hide' || action === 'pending') {
          const st = { approve: 'approved', hide: 'hidden', pending: 'pending' }[action];
          await q`update rs_poll_writeins set status = ${st}, merged_into = null where poll_id = ${id} and key = ${key}`;
        } else if (action === 'merge') {
          const into = String(b.into || '');
          const isOpt = p.options.some(o => o.id === into);
          const other = isOpt ? null : (await q`select status, merged_into from rs_poll_writeins where poll_id = ${id} and key = ${into}`)[0];
          if (!into || into === key || (!isOpt && !other)) throw httpError(400, 'Choose what to merge this suggestion into.', 'bad-merge');
          if (other && other.status === 'merged') throw httpError(400, 'That suggestion is already merged into another one. Merge into that one instead.', 'bad-merge');
          await q`update rs_poll_writeins set status = 'merged', merged_into = ${into} where poll_id = ${id} and key = ${key}`;
          await q`update rs_poll_writeins set merged_into = ${into} where poll_id = ${id} and status = 'merged' and merged_into = ${key}`;
        } else if (action === 'promote') {
          if (!p.options.some(o => o.id === key)) {
            if (p.options.length >= MAX_OPTIONS) throw httpError(400, 'This poll already has ' + MAX_OPTIONS + ' choices, the most it can have.', 'too-many');
            p.options.push({ id: key, title: row.title, artist: p.kind === 'songs' ? row.artist : '' });
            p.updated = Date.now();
            await q`update rs_docs set data = ${JSON.stringify(p)}::jsonb, updated_at = now() where path = ${'polls/' + id}`;
          }
          await q`update rs_poll_writeins set status = 'promoted', merged_into = null where poll_id = ${id} and key = ${key}`;
        } else throw httpError(400, 'Unknown action.', 'bad-action');
        return json(await adminView(id));
      }
      throw httpError(400, 'Unknown request.', 'bad-op');
    } catch (e) {
      return fail(e);
    }
  },
};
