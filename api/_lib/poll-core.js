// Weekly polls: the rules shared by the server (api/polls.js) and the preview's stand-in data layer.
// A poll is a question with a list of choices. Each voter picks exactly `pick` of them, and can add
// their own choices ("write-ins") when the poll allows it. Write-ins stay private until an editor
// approves them in the writer's desk. Results compare each voter with everyone who voted.
//
// Poll document (rs_docs, path polls/<id>):
//   { title, dek, kind: 'songs' | 'general', pick, options: [{ id, title, artist }], writeins: bool,
//     opens, closes (ms), status: 'draft' | 'ready', playlistUrl, created, updated }

export const MAX_PICK = 5;
export const MAX_OPTIONS = 40;
export const MAX_TEXT = 80;

export function pollError(status, message, code) {
  const e = new Error(message); e.status = status; if (code) e.code = code; return e;
}

export function clean(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || MAX_TEXT);
}

// "The Killers" and "killers", "Ridin' (feat. Krayzie Bone)" and "Ridin" count as the same.
export function normText(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the /, '');
}
const noParens = s => String(s || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
const firstArtist = s => String(s || '').split(/\s+(?:feat\.?|ft\.?|featuring|with|x|&|and)\s+|,/i)[0];

// The key a write-in is counted under. Songs match on title and lead artist.
export function keyFor(kind, title, artist) {
  if (kind === 'songs') return 'w:' + normText(noParens(title)) + '|' + normText(noParens(firstArtist(artist)));
  return 'w:' + normText(title);
}

export function pollState(p, now) {
  now = now == null ? Date.now() : now;
  if (!p || p.status === 'draft') return 'draft';
  if (now < p.opens) return 'scheduled';
  if (now >= p.closes) return 'closed';
  return 'open';
}

// What readers see of a poll (no draft notes, no write-in moderation).
export function publicPoll(id, p) {
  return {
    id, title: p.title, dek: p.dek || '', kind: p.kind, pick: p.pick, writeins: !!p.writeins,
    options: (p.options || []).map(o => ({ id: o.id, title: o.title, artist: o.artist || '' })),
    opens: p.opens, closes: p.closes, playlistUrl: p.playlistUrl || '', state: pollState(p),
  };
}

const SPOTIFY = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?playlist\/[A-Za-z0-9]+(?:\?[\w=&.-]*)?$/;
const rid = () => 'o' + Math.random().toString(36).slice(2, 9);

// Checks a poll an editor saved. Returns the clean poll or throws a 400 with a message to show.
export function sanitizePoll(b, prev) {
  b = b || {};
  const kind = b.kind === 'songs' ? 'songs' : 'general';
  const pick = Math.max(1, Math.min(MAX_PICK, parseInt(b.pick, 10) || 3));
  const title = clean(b.title, 140);
  if (!title) throw pollError(400, 'Add the poll question.', 'no-title');
  const options = []; const ids = new Set(); const keys = new Set();
  for (const o of (Array.isArray(b.options) ? b.options : [])) {
    const t = clean(o && o.title); if (!t) continue;
    const artist = kind === 'songs' ? clean(o.artist) : '';
    const k = keyFor(kind, t, artist);
    if (keys.has(k)) throw pollError(400, '“' + t + '” is on the list twice.', 'duplicate');
    keys.add(k);
    let id = typeof o.id === 'string' && o.id.trim() && o.id.length <= 200 ? o.id : rid();
    while (ids.has(id)) id = rid();
    ids.add(id);
    options.push({ id, title: t, artist });
  }
  if (options.length > MAX_OPTIONS) throw pollError(400, 'A poll can have up to ' + MAX_OPTIONS + ' choices.', 'too-many');
  if (options.length < pick + 1) throw pollError(400, 'Add at least ' + (pick + 1) + ' choices, so voters have something to choose between.', 'too-few');
  const opens = Number(b.opens);
  const closes = Number(b.closes);
  if (!opens || !closes) throw pollError(400, 'Set when the poll opens and closes.', 'no-dates');
  if (closes <= opens) throw pollError(400, 'The poll has to close after it opens.', 'bad-dates');
  const url = clean(b.playlistUrl, 300);
  if (url && !SPOTIFY.test(url)) throw pollError(400, 'The playlist link should be a Spotify playlist link, starting with https://open.spotify.com/playlist/', 'bad-playlist');
  return {
    title, dek: clean(b.dek, 300), kind, pick, options, writeins: b.writeins !== false,
    opens, closes, status: b.status === 'draft' ? 'draft' : 'ready', playlistUrl: kind === 'songs' ? url : '',
    created: (prev && prev.created) || Date.now(), updated: Date.now(),
  };
}

// Turns a submitted vote into the keys it counts under, plus any new write-ins to store.
//   body: { picks: [option ids], writeins: [{ title, artist }] }
//   known: { [key]: { status, into } } write-ins already stored for this poll
export function planVote(poll, body, known) {
  known = known || {};
  const optIds = new Set(poll.options.map(o => o.id));
  const optByKey = {}; poll.options.forEach(o => { optByKey[keyFor(poll.kind, o.title, o.artist)] = o.id; });
  const keys = []; const add = [];
  for (const id of (Array.isArray(body.picks) ? body.picks : [])) {
    if (typeof id !== 'string' || !optIds.has(id)) throw pollError(400, 'One of your picks isn’t in this poll any more. Reload the page and try again.', 'bad-pick');
    keys.push(id);
  }
  const wi = Array.isArray(body.writeins) ? body.writeins : [];
  if (wi.length && !poll.writeins) throw pollError(400, 'This poll doesn’t take suggestions.', 'no-writeins');
  for (const w of wi) {
    const title = clean(w && w.title); const artist = poll.kind === 'songs' ? clean(w && w.artist) : '';
    if (!title) throw pollError(400, 'Each suggestion needs a title.', 'bad-writein');
    if (poll.kind === 'songs' && !artist) throw pollError(400, 'Add the artist for “' + title + '”.', 'bad-writein');
    const k = keyFor(poll.kind, title, artist);
    if (k === 'w:' || /^w:\|/.test(k) || /\|$/.test(k)) throw pollError(400, 'Use letters or numbers in your suggestion.', 'bad-writein');
    if (optByKey[k]) { keys.push(optByKey[k]); continue; }
    keys.push(k);
    if (!known[k] && !add.some(a => a.key === k)) add.push({ key: k, title, artist });
  }
  const uniq = [...new Set(keys)];
  if (uniq.length !== keys.length) throw pollError(400, 'You picked the same choice twice.', 'duplicate');
  if (uniq.length !== poll.pick) throw pollError(400, 'Pick exactly ' + poll.pick + '.', 'wrong-count');
  return { keys: uniq.sort(), add };
}

// Counts the votes and, for one voter, how their picks compare with everyone else's.
//   votes: [{ picks: [keys], at }]   writeins: [{ key, title, artist, status, into }]
//   opts: { mine: [keys] | null, mineAt, full: true for the writer's desk }
// status of a write-in: pending (only its voters see it), approved, hidden, merged (into another
// choice), promoted (added to the poll's list, where its id is its key).
export function tally(poll, votes, writeins, opts) {
  opts = opts || {};
  const W = {}; (writeins || []).forEach(w => { W[w.key] = w; });
  const opt = {}; poll.options.forEach(o => { opt[o.id] = o; });
  const resolve = k => { let n = 0; while (W[k] && W[k].status === 'merged' && W[k].into && W[k].into !== k && n++ < 6) k = W[k].into; return k; };
  const counts = {}; const raw = {}; const combos = {}; const sets = [];
  for (const v of votes) {
    (v.picks || []).forEach(k => { raw[k] = (raw[k] || 0) + 1; });
    const s = [...new Set((v.picks || []).map(resolve))].sort();
    sets.push(s);
    s.forEach(k => { counts[k] = (counts[k] || 0) + 1; });
    const ck = s.join('\n'); combos[ck] = (combos[ck] || 0) + 1;
  }
  const N = votes.length;
  const share = c => (N ? Math.round(1000 * c / N) / 10 : 0);
  const shown = k => !!opt[k] || (W[k] && W[k].status === 'approved');
  const label = k => opt[k] ? { title: opt[k].title, artist: opt[k].artist || '' } : W[k] ? { title: W[k].title, artist: W[k].artist || '' } : { title: 'Removed choice', artist: '' };
  const status = k => opt[k] ? 'list' : W[k] ? W[k].status : 'removed';

  const keysOut = new Set(poll.options.map(o => o.id));
  Object.keys(counts).forEach(k => { if (shown(k) || opts.full) keysOut.add(k); });
  const mineSet = new Set((opts.mine || []).map(resolve));
  const standings = [...keysOut].map(k => Object.assign({ key: k, count: counts[k] || 0, pct: share(counts[k] || 0), writein: !opt[k], status: status(k), mine: mineSet.has(k) }, label(k)))
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  let rank = 0, last = -1;
  standings.forEach((r, i) => { if (r.count !== last) { rank = i + 1; last = r.count; } r.rank = rank; });
  const waiting = Object.keys(counts).filter(k => !opt[k] && W[k] && W[k].status === 'pending').length;

  // How mainstream each voter's picks were: the average share of their picks.
  const scores = sets.map(s => (s.length ? s.reduce((t, k) => t + counts[k] / N, 0) / s.length : 0));
  const B = 24; let lo = Infinity, hi = -Infinity;
  scores.forEach(x => { if (x < lo) lo = x; if (x > hi) hi = x; });
  const binOf = x => (hi - lo < 1e-9 ? Math.floor(B / 2) : Math.min(B - 1, Math.floor((x - lo) / (hi - lo) * B)));
  const bins = new Array(B).fill(0); scores.forEach(x => { bins[binOf(x)]++; });

  let me = null;
  if (opts.mine && opts.mine.length) {
    const s = [...mineSet].sort();
    const same = combos[s.join('\n')] || 0;
    const score = s.length && N ? s.reduce((t, k) => t + (counts[k] || 0) / N, 0) / s.length : 0;
    let below = 0, equal = 0; scores.forEach(x => { if (x < score - 1e-12) below++; else if (Math.abs(x - score) <= 1e-12) equal++; });
    const percentile = N > 1 ? Math.round(100 * (below + Math.max(0, equal - 1) / 2) / (N - 1)) : 50;
    const voterNo = opts.mineAt ? votes.filter(v => v.at <= opts.mineAt).length : N;
    me = {
      picks: s.map(k => Object.assign({ key: k, count: counts[k] || 0, pct: share(counts[k] || 0), status: status(k) }, label(k))),
      same, samePct: share(same), percentile, bin: binOf(score), voterNo,
    };
  }
  const out = { total: N, standings, waiting, hist: N ? bins : [], me };
  if (opts.full) out.writeins = (writeins || []).map(w => Object.assign({}, w, { count: raw[w.key] || 0 })).sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  return out;
}

// Songs ranked for the Spotify playlist: the poll's list plus approved write-ins, most votes first.
export function playlistRows(poll, t) {
  return t.standings.filter(r => r.count > 0 && (r.status === 'list' || r.status === 'approved' || r.status === 'promoted'))
    .map(r => ({ rank: r.rank, title: r.title, artist: r.artist, count: r.count, pct: r.pct, writein: r.writein,
      spotify: 'https://open.spotify.com/search/' + encodeURIComponent((r.title + ' ' + (r.artist || '')).trim()) }));
}
