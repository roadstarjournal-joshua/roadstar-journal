// Pit Wall: RoadStar's staff back office at roadstarjournal.com/desk (it used to be called the writer's desk).
// js/site.js builds the frame (the side menu, the top bar and the story pages) and asks this file for the
// Daily Tier List pages: Overview, Day report, Trends, Your picks and Players.
// Numbers come from /api/tier. The owner-only parts (stats, picks, players) need the staff sign-in cookie;
// each day's results are public. The test version makes up believable numbers instead.
// Loads after js/tier.js (it uses the game's scoring, so what you see here matches what players see).
(function(){
'use strict';
const G = window.RSTier && window.RSTier.core;
if (!G) return;
const { TIERS, NEVER, FADE_AT, BINS, BIN_W, shiftDate, simulate, SAMPLE, esc } = G;
const LIVE = !!window.RS_LIVE;
const ALL = [...TIERS, NEVER];

// ---------- small helpers ----------
const TZ = 'America/Chicago';
const todayCT = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const D = (d, o) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', Object.assign({ month: 'short', day: 'numeric', timeZone: 'UTC' }, o || {}));
const Dw = d => D(d, { weekday: 'short' });
const N = n => n == null || !isFinite(n) ? '—' : Math.round(n).toLocaleString('en-US');
const P = (x, dp) => x == null || !isFinite(x) ? '—' : (100 * x).toFixed(dp || 0) + '%';
const sum = a => a.reduce((x, y) => x + (y || 0), 0);
const mk = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, one, many) => N(n) + ' ' + (n === 1 ? one : (many || one + 's'));
const href = p => LIVE ? p : '#' + p.replace(/^\//, '').replace('/', '-');
const when = (d, t) => d === t ? 'Today' : d === shiftDate(t, 1) ? 'Tomorrow' : d === shiftDate(t, -1) ? 'Yesterday' : Dw(d);
// one day's votes for a car (S..F) -> the players' own average, spread and tier (RoadStar's list left out)
// ps: per tier [sum of order-inside-the-tier offsets, sum of their squares] (from 24 Dec 2026; none before)
function stat(votes, ps) {
  const n = sum(votes); if (!n) return null; ps = ps || [];
  const so = i => (ps[i] && ps[i][0]) || 0, so2 = i => (ps[i] && ps[i][1]) || 0;
  const m = (sum(votes.map((v, i) => v * (5 - i))) + sum(votes.map((v, i) => so(i)))) / n;
  const sd = Math.sqrt(Math.max(0, sum(votes.map((v, i) => v * (5 - i - m) ** 2 + 2 * (5 - i - m) * so(i) + so2(i)))) / n);
  return { n, m, sd, tier: TIERS[Math.min(5, Math.max(0, Math.round(5 - m)))] };
}

// ---------- where the numbers come from ----------
async function get(url, init) {
  const r = await fetch(url, Object.assign({ credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }, init || {}));
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j.error || 'The server answered ' + r.status + '.'); e.status = r.status; throw e; }
  return j;
}
const LIVE_SRC = {
  stats: () => get('/api/tier?stats=1'),
  picks: body => get('/api/tier?picks=1', body ? { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined),
  players: () => get('/api/tier?players=1'),
  day: d => get('/api/tier?date=' + encodeURIComponent(d), { cache: 'default' })
};
// The test version: three weeks of made-up days on the practice cars, growing the way a new game does.
const FAKE = (() => {
  let W = null;
  const THEMES = ['Hot hatches', '90s JDM icons', 'Wagons with attitude', 'Le Mans legends', 'Cheap and fast', 'Mid-engine for the masses', 'Rally specials', 'Muscle car revival', '2000s supercars', 'Kei cars', 'Trucks that tow', 'Air-cooled classics', 'Electric and quick', 'Sleepers'];
  const NAMES = ['apexhunter', 'boostbob', 'redline_rae', 'turbo_tess', 'hachiroku86', 'wagonwally', 'gt_gabe', 'clutchkick', 'miata_mo', 'rotary_rita', 'sti_sam', 'k20kyle', 'v8vic', 'lsx_lou', 'heeltoe_hank', 'drift_dani', 'coupe_cole', 'pistonpat', 'gearhead_gia', 'oversteer_otto', 'camber_kim', 'dyno_dee', 'shifty_sid', 'trackday_tom', 'b18_bri', 'sleeper_sue', 'rallyray', 'nitro_nat', 'carbtune_cal', 'zeroto60_zoe'];
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function world() {
    if (W) return W;
    const t = todayCT(), r = rng(77), days = [], sets = {}, LEN = 24;
    for (let i = 0; i < LEN; i++) {
      const date = shiftDate(t, i - LEN + 1), wd = new Date(date + 'T12:00:00Z').getUTCDay();
      let lists = Math.round(140 * Math.pow(1.12, i) * (wd === 0 || wd === 6 ? 1.22 : 1) * (0.9 + r() * 0.2));
      if (date === t) lists = Math.round(lists * 0.46);
      const flagged = Math.round(lists * (0.003 + r() * 0.01)), at = Date.parse(date + 'T06:02:00Z');
      days.push({ date, day: i + 1, theme: THEMES[i % THEMES.length], lists, counted: lists - flagged, flagged, connections: Math.round(lists * 0.94), first: at + Math.round(r() * 6e5), last: date === t ? Date.now() - 4e5 : at + 23.4 * 36e5, avgSecs: Math.round(58 + r() * 34), kept: true });
      const rs = {}; SAMPLE.cars.forEach(c => { const k = TIERS.indexOf(SAMPLE.rs[c.id]) + (r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0); rs[c.id] = TIERS[Math.min(5, Math.max(0, k))]; });
      sets[date] = { date, day: i + 1, theme: THEMES[i % THEMES.length], hint: THEMES[(i + 1) % THEMES.length], cars: SAMPLE.cars, rs };
    }
    const ahead = [];
    for (let k = 1; k <= 6; k++) { const date = shiftDate(t, k), i = LEN - 1 + k; ahead.push(date); sets[date] = { date, day: i + 1, theme: THEMES[i % THEMES.length], hint: '', cars: SAMPLE.cars, rs: k === 1 ? Object.assign({}, SAMPLE.rs) : null }; }
    const players = [];
    for (let i = 0; i < 64; i++) {
      const age = Math.floor(Math.pow(r(), 1.6) * (LEN - 1)), joined = new Date(Date.parse(shiftDate(t, -age) + 'T15:00:00Z') + Math.round(r() * 8 * 36e5)).toISOString();
      const played = 1 + Math.floor(r() * (age + 1)), streak = r() < 0.35 ? 0 : 1 + Math.floor(r() * Math.min(played, 9)), best = Math.max(streak, Math.floor(r() * played) + 1);
      const name = NAMES[i % NAMES.length] + (i >= NAMES.length ? Math.floor(i / NAMES.length) + 1 : '');
      players.push({ username: name, email: name.replace(/[^a-z0-9]/g, '') + '@example.com', updates: r() < 0.58, joined, played, streak, best, last: streak ? t : shiftDate(t, -1 - Math.floor(r() * 5)), reports: r() < 0.3 ? 1 + Math.floor(r() * 3) : 0 });
    }
    players.sort((a, b) => a.joined < b.joined ? 1 : -1);
    W = { t, days, sets, ahead, players };
    return W;
  }
  const later = v => new Promise(res => setTimeout(() => res(v), 120));
  return {
    stats: () => { const w = world(); return later({ today: w.t, keepDays: 90, uniquePlayers: Math.round(sum(w.days.map(d => d.counted)) * 0.31), returningPlayers: Math.round(sum(w.days.map(d => d.counted)) * 0.12), days: w.days.slice().reverse() }); },
    picks: body => {
      const w = world();
      if (body) { if (!w.sets[body.date]) return Promise.reject(new Error('No list for that day.')); w.sets[body.date].rs = Object.assign({}, body.rs); }
      const td = w.days[w.days.length - 1];
      return later({ today: w.t, playersToday: td.counted, days: [w.t, ...w.ahead].map(d => ({ date: d, day: w.sets[d].day, theme: w.sets[d].theme, cars: w.sets[d].cars, picks: w.sets[d].rs })) });
    },
    players: () => { const w = world(); return later({ total: w.players.length, updates: w.players.filter(p => p.updates).length, players: w.players }); },
    day: d => {
      const w = world(), s = w.sets[d], st = w.days.find(x => x.date === d);
      if (!s || !st) return Promise.reject(Object.assign(new Error('No list for that day.'), { status: 404 }));
      const tot = simulate(s, +d.replace(/-/g, ''), st.counted);
      return later({ today: w.t, set: s, counts: tot.counts, prior: {}, hist: tot.hist, players: tot.players, final: d < w.t });
    }
  };
})();
const SRC = LIVE ? LIVE_SRC : FAKE;

// Answers are kept while you move around the Pit Wall; Refresh asks the server again.
const memo = new Map();
function cached(k, f) { if (!memo.has(k)) memo.set(k, f().catch(e => { memo.delete(k); throw e; })); return memo.get(k); }
const data = {
  stats: () => cached('stats', SRC.stats),
  picks: () => cached('picks', () => SRC.picks()),
  players: () => cached('players', SRC.players),
  day: d => cached('day:' + d, () => SRC.day(d)).then(summarize)
};
// past days that are already final don't change, so they stay
function refresh() { const keep = shiftDate(todayCT(), -1); for (const k of [...memo.keys()]) if (!(k.startsWith('day:') && k.slice(4) < keep)) memo.delete(k); }
// run jobs a few at a time
async function pool(items, n, f) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; try { out[k] = await f(items[k]); } catch (e) { out[k] = null; } } })); return out; }

// One day's results, boiled down. "Players' tier" leaves RoadStar's list out, so you can compare your picks fairly;
// the game itself also counts your list as 20 players until 200 have played, so early in-game scores lean toward it.
function summarize(j) {
  const set = j.set, rs = set.rs || {}, counts = j.counts || {};
  const rows = set.cars.map(c => {
    const cn = counts[c.id] || {}, ps = (j.pos || {})[c.id] || {}, votes = TIERS.map(t => cn[t] || 0), never = cn[NEVER] || 0, s = stat(votes, TIERS.map(t => ps[t]));
    return { c, votes, never, real: sum(votes), seen: sum(votes) + never, s, rs: rs[c.id] || null };
  }).sort((a, b) => (b.s ? b.s.m : -1) - (a.s ? a.s.m : -1));
  rows.forEach((r, i) => { r.rank = r.s ? i + 1 : null; }); // the community's 1-to-15 order (averages include order inside tiers)
  const real = sum(rows.map(r => r.real)), never = sum(rows.map(r => r.never)), rated = rows.filter(r => r.s), mine = rated.filter(r => r.rs);
  return {
    date: set.date, day: set.day, theme: set.theme, set, rows, players: j.players || 0, final: !!j.final, hist: j.hist || [],
    neverShare: real + never ? never / (real + never) : null,
    spread: rated.length ? sum(rated.map(r => r.s.sd)) / rated.length : null,
    matched: mine.filter(r => r.rs === r.s.tier).length, compared: mine.length,
    tierTotals: ALL.map(t => t === NEVER ? never : sum(rows.map(r => r.votes[TIERS.indexOf(t)])))
  };
}

// ---------- charts ----------
// Plain SVG that redraws when its card changes width. Hover, or focus it and use the arrow keys, to read the numbers.
// Every chart card also has a Table view. Brand grays carry the data; Taillight Red marks only the one thing to look at.
const INK = '#000000', STEEL = '#6B6E73', CHROME = '#C9CBD0', SMOKE = '#F2F2F4', RED = '#AD0304', GRID = '#E4E5E8';
let measureCx = null;
function textW(s, size) { try { measureCx = measureCx || document.createElement('canvas').getContext('2d'); measureCx.font = '500 ' + size + 'px Montserrat, Arial, sans-serif'; return measureCx.measureText(String(s)).width; } catch (e) { return String(s).length * size * 0.6; } }
function ticks(max, n) {
  if (!(max > 0)) return [0, 1];
  const raw = max / (n || 4), mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw - 1e-12);
  const out = []; for (let v = 0; v <= max + step * 0.999; v += step) out.push(+v.toPrecision(12));
  return out;
}
// o: { kind: 'bar'|'line', label, labels, series: [{ name, values, color, dash }], stack, fmt, axisFmt, hi, height, title: i => text, xLabel: i => text, xEnds: [left, right] }
function chart(o) {
  const box = document.createElement('div'); box.className = 'pw-chart'; box.tabIndex = 0;
  box.setAttribute('role', 'img'); box.setAttribute('aria-label', o.label + '. Use the left and right arrow keys to read each value.');
  const n = o.labels.length, H = o.height || 240, fmt = o.fmt || N, axisFmt = o.axisFmt || fmt;
  let W = 0, idx = -1, G = null;
  const tip = document.createElement('div'); tip.className = 'pw-tip'; tip.hidden = true;
  const stackOf = i => sum(o.series.map(s => s.values[i]));
  function draw() {
    const vals = o.stack ? o.labels.map((_, i) => stackOf(i)) : o.series.flatMap(s => s.values.filter(v => v != null));
    const tk = ticks(Math.max(0, ...vals, o.min || 0), H < 200 ? 3 : 4), top = tk[tk.length - 1] || 1;
    const L = Math.ceil(Math.max(...tk.map(v => textW(axisFmt(v), 12)))) + 12, R = 10, T = 12, B = o.xEnds ? 34 : 30, pw = Math.max(40, W - L - R), ph = H - T - B;
    const band = pw / Math.max(1, n), x = i => L + band * (i + 0.5), y = v => T + ph - (v / top) * ph;
    let s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false">';
    s += '<g class="pw-hov"></g>';
    tk.forEach(v => { s += '<line x1="' + L + '" x2="' + (L + pw) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="' + (v === 0 ? CHROME : GRID) + '" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end" class="pw-ax">' + esc(axisFmt(v)) + '</text>'; });
    if (o.kind === 'bar') {
      const bw = Math.max(2, Math.min(band * 0.68, 56));
      o.labels.forEach((_, i) => {
        let base = 0;
        o.series.forEach((se, k) => {
          const v = se.values[i] || 0; if (!v) return;
          const y0 = y(base), y1 = y(base + v), gap = k > 0 && base > 0 ? 2 : 0, hgt = Math.max(0, y0 - y1 - gap);
          const fill = k === 0 && o.hi === i ? RED : se.color || INK;
          if (hgt > 0) s += '<rect x="' + (x(i) - bw / 2).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hgt.toFixed(1) + '" fill="' + fill + '"/>';
          base += o.stack ? v : 0;
        });
      });
    } else {
      o.series.forEach(se => {
        const pts = se.values.map((v, i) => v == null ? null : [x(i), y(v)]);
        let d = '', pen = false; pts.forEach(p => { if (!p) { pen = false; return; } d += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); pen = true; });
        s += '<path d="' + d + '" fill="none" stroke="' + (se.color || INK) + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (se.dash ? ' stroke-dasharray="' + se.dash + '"' : '') + '/>';
        // a lone point, or the newest one, gets a dot so it can be seen
        pts.forEach((p, i) => { const lone = p && !pts[i - 1] && !pts[i + 1]; if (p && (lone || i === pts.length - 1)) s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + (se.color || INK) + '" stroke="#fff" stroke-width="2"/>'; });
      });
    }
    // date labels: as many as fit without touching, always the newest
    const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / 64))));
    o.labels.forEach((lb, i) => {
      if ((n - 1 - i) % every) return;
      const t = o.xLabel ? o.xLabel(i) : lb, w = textW(t, 12), cx = Math.min(Math.max(x(i), L + w / 2), L + pw - w / 2);
      s += '<text x="' + cx.toFixed(1) + '" y="' + (T + ph + 18) + '" text-anchor="middle" class="pw-ax">' + esc(t) + '</text>';
    });
    if (o.xEnds) { s += '<text x="' + L + '" y="' + (H - 2) + '" class="pw-ax pw-ax--end">' + esc(o.xEnds[0]) + '</text><text x="' + (L + pw) + '" y="' + (H - 2) + '" text-anchor="end" class="pw-ax pw-ax--end">' + esc(o.xEnds[1]) + '</text>'; }
    s += '</svg>';
    box.innerHTML = s; box.appendChild(tip);
    G = { L, pw, band, x, y, T, ph, bw: Math.max(2, Math.min(band * 0.68, 56)) };
  }
  function show(i) {
    if (!G || i < 0 || i >= n) return; idx = i;
    const hov = box.querySelector('.pw-hov'); let g = '';
    if (o.kind === 'bar') g = '<rect x="' + (G.x(i) - G.band / 2 + 1).toFixed(1) + '" y="' + G.T + '" width="' + Math.max(1, G.band - 2).toFixed(1) + '" height="' + G.ph + '" fill="' + SMOKE + '"/>';
    else {
      g = '<line x1="' + G.x(i).toFixed(1) + '" x2="' + G.x(i).toFixed(1) + '" y1="' + G.T + '" y2="' + (G.T + G.ph) + '" stroke="' + STEEL + '" stroke-width="1"/>';
      // dots go on top of the lines, so they're added after the chart (and removed on the next hover)
    }
    hov.innerHTML = g;
    box.querySelectorAll('.pw-dot').forEach(e => e.remove());
    if (o.kind !== 'bar') o.series.forEach(se => { const v = se.values[i]; if (v == null) return; const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('class', 'pw-dot'); c.setAttribute('cx', G.x(i)); c.setAttribute('cy', G.y(v)); c.setAttribute('r', 5); c.setAttribute('fill', se.color || INK); c.setAttribute('stroke', '#fff'); c.setAttribute('stroke-width', 2); box.querySelector('svg').appendChild(c); });
    const rows = o.series.map((se, k) => { const v = se.values[i]; return '<div class="pw-tiprow"><i class="pw-sw' + (o.kind === 'line' ? ' pw-sw--line' : '') + (se.dash ? ' pw-sw--dash' : '') + '" style="--c:' + (k === 0 && o.hi === i && o.kind === 'bar' ? RED : se.color || INK) + '"></i><span>' + esc(se.name) + '</span><b>' + (v == null ? '—' : esc(fmt(v))) + '</b></div>'; }).join('');
    tip.innerHTML = '<div class="pw-tipt">' + esc(o.title ? o.title(i) : o.labels[i]) + '</div>' + rows + (o.stack && o.series.length > 1 ? '<div class="pw-tiprow pw-tiprow--tot"><span>Total</span><b>' + esc(fmt(stackOf(i))) + '</b></div>' : '');
    tip.hidden = false;
    const tw = tip.offsetWidth, left = Math.min(Math.max(G.x(i) + 14, 4), W - tw - 4), flip = G.x(i) + 14 + tw > W - 4;
    tip.style.left = (flip ? Math.max(4, G.x(i) - tw - 14) : left) + 'px'; tip.style.top = '6px';
  }
  function hide() { idx = -1; tip.hidden = true; const hov = box.querySelector('.pw-hov'); if (hov) hov.innerHTML = ''; box.querySelectorAll('.pw-dot').forEach(e => e.remove()); }
  const at = cx => { const r = box.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.floor((cx - r.left - G.L) / G.band))); };
  box.addEventListener('pointermove', e => { if (!G) return; const i = at(e.clientX); if (i !== idx) show(i); });
  box.addEventListener('pointerleave', hide);
  box.addEventListener('blur', hide);
  if (o.onPick) {
    box.classList.add('pw-chart--pick');
    box.setAttribute('aria-label', o.label + '. Use the left and right arrow keys to read each value, and Enter to open that day.');
    box.addEventListener('click', e => { if (G) o.onPick(at(e.clientX)); });
    box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && idx >= 0) { e.preventDefault(); o.onPick(idx); } });
  }
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(idx < 0 ? n - 1 : Math.max(0, Math.min(n - 1, idx + (e.key === 'ArrowRight' ? 1 : -1)))); }
    else if (e.key === 'Escape') hide();
  });
  const ro = window.ResizeObserver ? new ResizeObserver(() => { const w = Math.floor(box.clientWidth); if (w && w !== W) { W = w; draw(); if (idx >= 0) show(idx); } }) : null;
  if (ro) ro.observe(box); else requestAnimationFrame(() => { W = box.clientWidth || 600; draw(); });
  return box;
}
function legend(series, kind) {
  if (series.length < 2) return '';
  return '<div class="pw-legend">' + series.map(se => '<span><i class="pw-sw' + (kind === 'line' ? ' pw-sw--line' : '') + (se.dash ? ' pw-sw--dash' : '') + '" style="--c:' + (se.color || INK) + '"></i>' + esc(se.name) + '</span>').join('') + '</div>';
}

// ---------- page pieces ----------
function card(title, sub, opt) {
  opt = opt || {};
  const c = mk('<section class="pw-card' + (opt.size ? ' pw-card--' + opt.size : '') + '"><div class="pw-ch"><div><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="pw-cacts"></div></div><div class="pw-cb"></div></section>');
  return c;
}
const body = c => c.querySelector('.pw-cb');
const loading = (el, what) => { el.innerHTML = '<p class="pw-load">Loading ' + esc(what) + '…</p>'; };
const failed = (el, what, e) => { el.innerHTML = '<p class="pw-err" role="alert">' + esc(what) + ' couldn’t be loaded: ' + esc(e && e.message || e) + '</p>'; };
// a chart card with a Chart / Table switch
function chartCard(title, sub, o, opt) {
  const c = card(title, sub, opt), b = body(c);
  const sw = mk('<div class="pw-seg pw-seg--sm" role="group" aria-label="Show as"><button type="button" aria-pressed="true">Chart</button><button type="button" aria-pressed="false">Table</button></div>');
  c.querySelector('.pw-cacts').appendChild(sw);
  const ch = chart(o), lg = legend(o.series, o.kind);
  const tbl = mk('<div class="pw-tblwrap" hidden><table class="pw-tbl"><thead><tr><th>' + esc(o.colName || 'Day') + '</th>' + o.series.map(se => '<th class="num">' + esc(se.name) + '</th>').join('') + '</tr></thead><tbody>' +
    o.labels.map((lb, i) => '<tr><td>' + esc(o.title ? o.title(i) : lb) + '</td>' + o.series.map(se => '<td class="num">' + (se.values[i] == null ? '—' : esc((o.fmt || N)(se.values[i]))) + '</td>').join('') + '</tr>').slice().reverse().join('') + '</tbody></table></div>');
  if (lg) b.appendChild(mk(lg));
  b.appendChild(ch); b.appendChild(tbl);
  sw.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const table = t.textContent === 'Table'; sw.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === t))); ch.hidden = table; tbl.hidden = !table; const l = b.querySelector('.pw-legend'); if (l) l.hidden = table; });
  return c;
}
function kpis(list) {
  return mk('<div class="pw-kpis">' + list.map(k => '<div class="pw-kpi"><div class="k">' + esc(k[0]) + '</div><div class="v">' + esc(k[1]) + '</div>' + (k[2] ? '<div class="f">' + k[2] + '</div>' : '') + '</div>').join('') + '</div>');
}
function toolbar(left, onRefresh) {
  const t = mk('<div class="pw-filters"><div class="pw-fl"></div><button type="button" class="rs-btn rs-btn--sm rs-btn--outline pw-refresh">Refresh</button></div>');
  if (left) t.querySelector('.pw-fl').appendChild(left);
  t.querySelector('.pw-refresh').onclick = () => { refresh(); onRefresh(); };
  return t;
}
const tierBadge = (t, solid) => t ? '<b class="pw-tier' + (solid ? ' pw-tier--solid' : '') + '">' + t + '</b>' : '<b class="pw-tier pw-tier--none">–</b>';
// votes for one car, one column per tier: the players' tier is black; a red tick sits under your pick
function dist(r) {
  const tot = r.seen || 1, cols = ALL.map((t, k) => ({ t, v: k < 6 ? r.votes[k] : r.never })), max = Math.max(1, ...cols.map(x => x.v));
  const words = cols.map(x => (x.t === NEVER ? 'never heard of it' : x.t) + ' ' + P(x.v / tot)).join(', ');
  return '<div class="pw-dist" role="img" aria-label="Votes: ' + esc(words) + '">' + cols.map(x => '<span class="' + (x.t === NEVER ? 'nv' : r.s && x.t === r.s.tier ? 'top' : '') + (r.rs === x.t ? ' rs' : '') + '"><i style="height:' + Math.max(x.v ? 6 : 0, Math.round(100 * x.v / max)) + '%"></i></span>').join('') + '</div>';
}
const distHead = '<div class="pw-dist pw-dist--head" aria-hidden="true">' + ALL.map(t => '<span>' + (t === NEVER ? '?' : t) + '</span>').join('') + '</div>';
function compare(r) {
  if (!r.rs) return '<span class="pw-mute">No pick</span>';
  if (!r.s) return tierBadge(r.rs);
  const d = TIERS.indexOf(r.rs) - TIERS.indexOf(r.s.tier);
  return tierBadge(r.rs) + '<span class="pw-cmp">' + (d === 0 ? 'Same as players' : d < 0 ? 'You rated it ' + plural(-d, 'tier') + ' higher' : 'You rated it ' + plural(d, 'tier') + ' lower') + '</span>';
}

// ---------- Overview ----------
function overview(ctx) {
  const root = mk('<div class="pw-page"></div>');
  const draw = () => {
    root.textContent = '';
    root.appendChild(toolbar(null, draw));
    const top = mk('<div class="pw-kpis"><p class="pw-load">Loading today’s numbers…</p></div>'); root.appendChild(top);
    const grid = mk('<div class="pw-grid"></div>'); root.appendChild(grid);
    const perDay = card('Players per day', 'Lists locked in each day, last 30 days. Today is in red and still counting.', { size: 'wide' });
    const todo = card('To do', null, { size: 'narrow' });
    const crowd = card('Today’s results so far', null, { size: 'half' });
    const heads = card('What stands out today', null, { size: 'half' });
    [perDay, todo, crowd, heads].forEach(c => { grid.appendChild(c); loading(body(c), 'this'); });
    data.stats().then(st => {
      const days = st.days.slice().sort((a, b) => a.date < b.date ? -1 : 1), t = st.today;
      const td = days.find(d => d.date === t), yd = days.find(d => d.date === shiftDate(t, -1));
      const last7 = sum(days.filter(d => d.date > shiftDate(t, -7)).map(d => d.lists)), prev7 = sum(days.filter(d => d.date <= shiftDate(t, -7) && d.date > shiftDate(t, -14)).map(d => d.lists));
      const change = prev7 ? (last7 - prev7) / prev7 : null;
      top.replaceWith(kpis([
        ['Players today', N(td ? td.lists : 0), yd ? 'Yesterday: ' + N(yd.lists) : 'First day'],
        ['Last 7 days', N(last7), change == null ? 'Lists locked in' : (change >= 0 ? 'Up ' : 'Down ') + P(Math.abs(change)) + ' on the 7 days before'],
        ['Different players', N(st.uniquePlayers), 'Last ' + st.keepDays + ' days, one per browser'],
        ['Came back', N(st.returningPlayers), st.uniquePlayers ? P(st.returningPlayers / st.uniquePlayers) + ' played on more than one day' : '']
      ]));
      const d30 = days.filter(d => d.date > shiftDate(t, -30));
      const b = body(perDay); b.textContent = '';
      if (!d30.length) b.innerHTML = '<p class="pw-empty">No lists yet. Players show up here as soon as the first one is locked in.</p>';
      else b.appendChild(chart({ kind: 'bar', label: 'Players per day, last 30 days', labels: d30.map(d => d.date), series: [{ name: 'Players', values: d30.map(d => d.lists) }], hi: d30.findIndex(d => d.date === t), xLabel: i => D(d30[i].date), title: i => Dw(d30[i].date) + (d30[i].day ? ' · Day #' + d30[i].day : '') + (d30[i].theme ? ' · ' + d30[i].theme : ''), height: 250 }));
    }).catch(e => { top.replaceWith(mk('<p class="pw-err" role="alert">Tier list stats couldn’t be loaded: ' + esc(e.message || e) + '</p>')); failed(body(perDay), 'Players per day', e); });
    // to do: days that need your picks, lists running out, stories waiting
    data.picks().then(pk => {
      const items = [], t = pk.today, need = pk.days.filter(d => !picksDone(d)), last = pk.days.length ? pk.days[pk.days.length - 1].date : null;
      need.slice(0, 4).forEach(d => items.push(['Set your picks for ' + when(d.date, t), 'Day #' + d.day + ' · ' + esc(d.theme), 'picks', true]));
      if (need.length > 4) items.push([plural(need.length - 4, 'more day') + (need.length - 4 === 1 ? ' needs' : ' need') + ' your picks', '', 'picks', true]);
      if (!last || last < shiftDate(t, 3)) items.push(['Lists run out ' + (last ? 'after ' + Dw(last) : 'today'), 'Players see the practice list when there’s no list for the day. Ask for the next week of lists to be added.', null, true]);
      if (ctx && ctx.review) items.push([plural(ctx.review, 'story', 'stories') + ' waiting for review', '', 'review', false]);
      const b = body(todo);
      b.innerHTML = items.length ? '<ul class="pw-todo">' + items.map(x => '<li class="' + (x[3] ? 'hot' : '') + '"><div><b>' + x[0] + '</b>' + (x[1] ? '<span>' + x[1] + '</span>' : '') + '</div>' + (x[2] ? '<a class="rs-btn rs-btn--sm rs-btn--outline" href="' + href('/desk/' + x[2]) + '">' + (x[2] === 'picks' ? 'Do it' : 'Open') + '</a>' : '') + '</li>').join('') + '</ul>'
        : '<p class="pw-done">You’re all caught up. Your picks are in through ' + esc(last ? Dw(last) : 'today') + '.</p>';
    }).catch(e => failed(body(todo), 'Your to-do list', e));
    // today's crowd
    data.stats().then(st => data.day(st.today)).then(R => {
      body(crowd).innerHTML = (R.players ? '<p class="pw-sub">' + plural(R.players, 'player') + ' so far on Day #' + R.day + ', ' + esc(R.theme) + '.</p>' : '<p class="pw-sub">Day #' + R.day + ', ' + esc(R.theme) + '. No one has locked in a list yet.</p>') +
        '<ol class="pw-rank">' + R.rows.slice(0, 5).map(r => '<li><img src="' + esc(r.c.img || '') + '" alt="" loading="lazy"><span><b>' + esc(r.c.n) + '</b><small>' + (r.s ? 'Players: ' + r.s.tier + ' · ' + plural(r.real, 'vote') : 'No votes yet') + '</small></span>' + tierBadge(r.s && r.s.tier, true) + '</li>').join('') + '</ol>' +
        '<p class="pw-more"><a href="' + href('/desk/results') + '">See all ' + R.rows.length + ' cars</a></p>';
      const rated = R.rows.filter(r => r.s && r.real >= 3);
      if (!rated.length) { body(heads).innerHTML = '<p class="pw-empty">This fills in once a few players have locked in.</p>'; return; }
      const love = rated[0], split = rated.slice().sort((a, b) => b.s.sd - a.s.sd)[0], unknown = R.rows.slice().sort((a, b) => b.never / (b.seen || 1) - a.never / (a.seen || 1))[0];
      body(heads).innerHTML = '<dl class="pw-heads">' +
        '<div><dt>Top rated</dt><dd><b>' + esc(love.c.n) + '</b><span>Average ' + love.s.m.toFixed(1) + ' out of 5 (' + love.s.tier + ')</span></dd></div>' +
        '<div><dt>Most split</dt><dd><b>' + esc(split.c.n) + '</b><span>Votes spread ' + split.s.sd.toFixed(1) + ' tiers either way</span></dd></div>' +
        (unknown.never ? '<div><dt>Least known</dt><dd><b>' + esc(unknown.c.n) + '</b><span>' + P(unknown.never / (unknown.seen || 1)) + ' had never heard of it</span></dd></div>' : '') +
        (R.compared ? '<div><dt>You and the players</dt><dd><b>Same tier on ' + R.matched + ' of ' + R.compared + ' cars</b><span>Your picks against the players’ own votes</span></dd></div>' : '<div><dt>You and the players</dt><dd><b>No picks for today</b><span><a href="' + href('/desk/picks') + '">Set them</a> to compare</span></dd></div>') +
        '</dl>';
    }).catch(e => { if (e && e.status === 404) { body(crowd).innerHTML = '<p class="pw-empty">There’s no list today, so players see the practice list.</p>'; body(heads).innerHTML = '<p class="pw-empty">Nothing to show until a daily list is running.</p>'; return; } failed(body(crowd), 'Today’s results', e); body(heads).innerHTML = ''; });
  };
  draw();
  return root;
}

// ---------- Day report (one day; the day picker drives every card) ----------
// Laid out like the results players see after they lock in: the day's numbers, what stands out, everyone's list
// beside yours, then each car's split. The callouts are written to paste straight into a post.
// Tiers in charts run dark to light (S black, F light gray) with the letter printed on them; the game's pastel
// colors are too close together to read as data.
const RAMP = { S: '#000000', A: '#2A2B2F', B: '#55575C', C: '#86888D', D: '#B5B7BB', F: '#E9EAEC' };
const tierChip = t => t ? '<b class="pw-t pw-t--' + t + '">' + t + '</b>' : '<b class="pw-t pw-t--none">–</b>';
const short = c => c.s || c.n;
const thumb = (c, cls) => c.img ? '<img class="' + (cls || 'pw-thumb') + '" src="' + esc(c.img) + '" alt="" loading="lazy">' : '<span class="' + (cls || 'pw-thumb') + ' pw-thumb--none"></span>';
function cmpChip(r) {
  if (!r.rs) return '<span class="pw-mute">No pick</span>';
  if (!r.s) return tierChip(r.rs);
  const d = TIERS.indexOf(r.rs) - TIERS.indexOf(r.mode);
  return tierChip(r.rs) + '<span class="pw-cmp">' + (d === 0 ? 'Same as most players' : d < 0 ? plural(-d, 'tier') + ' higher' : plural(d, 'tier') + ' lower') + '</span>';
}
const pc = x => x == null || !isFinite(x) ? '—' : Math.round(100 * x) + '%';
function toMidnightCT() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const g = k => Number((p.find(x => x.type === k) || {}).value || 0);
  return Math.max(0, (24 * 3600 - g('hour') * 3600 - g('minute') * 60 - g('second')) * 1000);
}
const hm = ms => { const m = Math.ceil(ms / 60000), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : (m % 60) + 'm'; };

// one floating tooltip for the report's HTML bars (anything with data-tip)
function tips(root) {
  const tip = document.createElement('div'); tip.className = 'pw-tip pw-tip--float'; tip.hidden = true; document.body.appendChild(tip);
  const place = (x, y) => { const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(6, Math.min(x + 14, innerWidth - w - 6)) + 'px'; tip.style.top = Math.max(6, (y + 16 + h > innerHeight ? y - h - 12 : y + 16)) + 'px'; };
  const show = (el, x, y) => { tip.innerHTML = el.getAttribute('data-tip'); tip.hidden = false; place(x, y); };
  root.addEventListener('pointermove', e => { const el = e.target.closest('[data-tip]'); if (!el || !root.contains(el)) { tip.hidden = true; return; } show(el, e.clientX, e.clientY); });
  root.addEventListener('pointerleave', () => { tip.hidden = true; });
  root.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (!el) return; const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.bottom); });
  root.addEventListener('focusout', () => { tip.hidden = true; });
  const gone = new MutationObserver(() => { if (!root.isConnected) { tip.remove(); gone.disconnect(); } });
  gone.observe(document.body, { childList: true, subtree: true });
}
function copyText(text, btn) {
  const done = msg => { const o = btn.textContent; btn.textContent = msg; setTimeout(() => { btn.textContent = o; }, 1600); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done('Copied'), () => done('Copy failed'));
  else done('Copy failed');
}

// What a day's numbers say, worked out once and shared by every card
function readDay(R, P, row, prevRow, t) {
  const rows = R.rows.map(r => {
    const share = TIERS.map((_, i) => r.real ? r.votes[i] / r.real : 0);
    const mi = share.indexOf(Math.max(...share));
    return Object.assign({}, r, { share, nv: r.seen ? r.never / r.seen : 0, hi: share[0] + share[1], lo: share[4] + share[5], top: r.s ? share[TIERS.indexOf(r.s.tier)] : 0, mode: TIERS[mi], modeShare: r.real ? share[mi] : 0 });
  });
  const ok = rows.filter(r => r.s && r.real >= 3);
  const by = (f, dir) => ok.length ? ok.slice().sort((a, b) => dir * (f(b) - f(a)))[0] : null;
  const fav = ok[0] || null, last = ok.length > 1 ? ok[ok.length - 1] : null;
  const div = by(r => r.s.sd, 1), agree = ok.length > 1 ? by(r => r.s.sd, -1) : null;
  const unknown = rows.slice().sort((a, b) => b.nv - a.nv)[0];
  const gem = ok.filter(r => r.nv >= 0.15 && r.hi >= 0.5 && r !== unknown).sort((a, b) => b.hi - a.hi)[0] || null;
  const mine = ok.filter(r => r.rs);
  const gap = r => Math.abs(TIERS.indexOf(r.rs) - TIERS.indexOf(r.mode)); // against the tier most players picked
  const clash = mine.filter(r => gap(r) > 0).sort((a, b) => gap(b) - gap(a) || b.real - a.real)[0] || null;
  const agreeAvg = ok.length ? sum(ok.map(r => r.modeShare)) / ok.length : null;
  const prevAgree = P ? (() => { const o = P.rows.filter(r => r.s && r.real >= 3); return o.length ? sum(o.map(r => Math.max(...r.votes) / r.real)) / o.length : null; })() : null;
  const isToday = R.date === t;
  const whenWord = isToday ? 'today' : R.date === shiftDate(t, -1) ? 'yesterday' : 'on ' + D(R.date, { weekday: 'long' });
  return { R, P, row, prevRow, t, rows, ok, fav, last, div, agree, unknown: unknown && unknown.nv >= 0.05 ? unknown : null, gem, mine, clash, agreeAvg, prevAgree, isToday, whenWord,
    players: R.players, prevPlayers: P ? P.players : prevRow ? (prevRow.counted != null ? prevRow.counted : prevRow.lists) : null };
}
const change = (a, b) => a != null && b ? (a - b) / b : null;
function delta(a, b, fmt, word) {
  if (a == null || b == null) return '';
  if (Math.round(a * 1000) === Math.round(b * 1000)) return 'Same as ' + word;
  return (a > b ? 'Up from ' : 'Down from ') + fmt(b) + ' ' + word;
}

// The callouts: one fact each, written to paste into a post
function callouts(X) {
  const R = X.R, out = [], live = X.isToday && !R.final, tw = X.isToday ? ' today' : '';
  if (X.players) {
    const ch = change(X.players, X.prevPlayers);
    out.push({ k: 'Turnout', h: N(X.players) + (X.players === 1 ? ' player' : ' players'),
      line: N(X.players) + ' of you ' + (X.isToday && !R.final ? 'have ranked ' : 'ranked ') + R.theme + ' ' + (X.isToday && !R.final ? 'so far today' : X.whenWord) + (!live && ch != null && Math.abs(ch) >= 0.01 ? ', ' + (ch > 0 ? 'up ' : 'down ') + pc(Math.abs(ch)) + ' on the day before' : '') + '.',
      foot: X.row && X.row.avgSecs ? 'Average time to lock in: ' + Math.round(X.row.avgSecs) + ' seconds' : '' });
  }
  if (X.fav) out.push({ k: 'Top of the list', r: X.fav, h: short(X.fav.c),
    line: 'The ' + X.fav.c.n + ' tops ' + (X.isToday ? 'today’s' : 'the') + ' list: ' + pc(X.fav.modeShare) + ' of you put it in ' + X.fav.mode + '.',
    foot: 'Players’ tier ' + X.fav.s.tier + ', average ' + X.fav.s.m.toFixed(1) + ' out of 5 from ' + plural(X.fav.real, 'vote') });
  if (X.div && X.div.hi >= 0.15 && X.div.lo >= 0.15) out.push({ k: 'Most divisive', r: X.div, h: short(X.div.c), hot: true,
    line: 'Nobody could agree on the ' + X.div.c.n + ': ' + pc(X.div.hi) + ' put it in S or A, ' + pc(X.div.lo) + ' in D or F.',
    foot: 'Votes spread ' + X.div.s.sd.toFixed(1) + ' tiers either way, the most of any car' });
  else if (X.div) out.push({ k: 'Most divisive', r: X.div, h: short(X.div.c), hot: true,
    line: 'The ' + X.div.c.n + ' split you the most' + tw + ', with votes spread across ' + TIERS.filter((_, i) => X.div.share[i] >= 0.1).join(', ') + '.',
    foot: 'Votes spread ' + X.div.s.sd.toFixed(1) + ' tiers either way' });
  if (X.agree && X.agree !== X.fav) out.push({ k: 'Most agreed on', r: X.agree, h: short(X.agree.c),
    line: (X.agree.modeShare >= 0.5 ? 'Almost everyone agreed on the ' : 'You agreed most on the ') + X.agree.c.n + ': ' + pc(X.agree.modeShare) + ' put it in ' + X.agree.mode + '.',
    foot: 'Votes spread ' + X.agree.s.sd.toFixed(1) + ' tiers either way, the least of any car' });
  if (X.last) out.push({ k: 'Bottom of the list', r: X.last, h: short(X.last.c),
    line: X.last.lo >= 0.3 ? 'The ' + X.last.c.n + ' came last: ' + pc(X.last.lo) + ' of you put it in D or F.' : 'The ' + X.last.c.n + ' came last, in ' + X.last.s.tier + ' with an average of ' + X.last.s.m.toFixed(1) + ' out of 5.',
    foot: 'Average ' + X.last.s.m.toFixed(1) + ' out of 5' });
  if (X.unknown) {
    const u = X.unknown, knew = u.s && u.real >= 3 && u.hi >= 0.5;
    out.push({ k: 'Least known', r: u, h: short(u.c),
      line: pc(u.nv) + ' of you had never heard of the ' + u.c.n + (knew ? ', but ' + pc(u.hi) + ' of those who had put it in S or A.' : '.'),
      foot: plural(u.never, 'player') + ' picked Never heard of it' });
  }
  if (X.gem) out.push({ k: 'Hidden gem', r: X.gem, h: short(X.gem.c),
    line: 'Those who knew the ' + X.gem.c.n + ' loved it: ' + pc(X.gem.hi) + ' put it in S or A, though ' + pc(X.gem.nv) + ' had never heard of it.',
    foot: 'Average ' + X.gem.s.m.toFixed(1) + ' out of 5 from the players who knew it' });
  if (X.mine.length) {
    const m = X.mine.filter(r => r.rs === r.mode).length, c = X.clash;
    out.push({ k: 'Me vs you', h: m + ' of ' + X.mine.length + ' matched',
      line: 'My picks matched yours on ' + m + ' of ' + X.mine.length + ' cars.' + (c ? ' The big one: I put the ' + c.c.n + ' in ' + c.rs + '. Most of you put it in ' + c.mode + '.' : ''),
      foot: 'Your list against the players’ own votes' });
  }
  return out;
}
function caption(X, list) {
  const R = X.R, get = k => list.find(x => x.k === k);
  const L = ['Daily Tier List #' + R.day + ' · ' + R.theme];
  if (X.players) L.push(N(X.players) + ' of you ranked ' + R.rows.length + ' cars ' + (X.isToday && !R.final ? 'today (so far)' : X.whenWord) + '.');
  L.push('');
  if (X.fav) L.push('Top of the list: ' + X.fav.c.n + ' (' + pc(X.fav.modeShare) + ' in ' + X.fav.mode + ')');
  if (X.div) L.push('Most divisive: ' + X.div.c.n + (X.div.hi >= 0.15 && X.div.lo >= 0.15 ? ' (' + pc(X.div.hi) + ' S or A, ' + pc(X.div.lo) + ' D or F)' : ''));
  if (X.last && X.unknown === X.last) L.push('Bottom of the list, and the least known: ' + X.last.c.n + ' (' + pc(X.last.nv) + ' never heard of it)');
  else {
    if (X.unknown) L.push('Least known: ' + X.unknown.c.n + ' (' + pc(X.unknown.nv) + ' never heard of it)');
    if (X.last) L.push('Bottom of the list: ' + X.last.c.n);
  }
  if (get('Me vs you')) L.push('Me vs you: my picks matched yours on ' + X.mine.filter(r => r.rs === r.mode).length + ' of ' + X.mine.length + '.');
  L.push('');
  if (X.isToday && R.set.hint) L.push('Tomorrow’s hint: ' + R.set.hint);
  L.push('Play the next list at roadstarjournal.com/games');
  return L.join('\n');
}

// a car's votes as one 100% bar, S to F; your pick gets a red outline
function splitBar(r, opt) {
  opt = opt || {};
  if (!r.real) return '<div class="pw-split pw-split--empty">No votes yet</div>';
  return '<div class="pw-split' + (opt.sm ? ' pw-split--sm' : '') + '" role="img" aria-label="' + esc(short(r.c) + ': ' + TIERS.map((t, i) => t + ' ' + pc(r.share[i])).join(', ')) + '">' +
    TIERS.map((t, i) => { const w = r.share[i]; if (!w) return ''; return '<span class="pw-ts-' + t + (r.rs === t ? ' rs' : '') + '" style="flex:' + w + ' 1 0" data-tip="' + esc('<div class="pw-tipt">' + esc(r.c.n) + '</div><div class="pw-tiprow"><span>Tier ' + t + '</span><b>' + pc(w) + '</b></div><div class="pw-tiprow"><span>Votes</span><b>' + N(r.votes[i]) + '</b></div>' + (r.rs === t ? '<div class="pw-tiprow"><span>Your pick</span><b>' + t + '</b></div>' : '')) + '">' + (!opt.sm && w >= 0.1 ? '<i>' + t + ' ' + pc(w) + '</i>' : !opt.sm && w >= 0.05 ? '<i>' + t + '</i>' : '') + '</span>'; }).join('') + '</div>';
}
function board(X, get, mark) {
  return '<div class="pw-board">' + TIERS.map(t => {
    const cars = X.rows.filter(r => get(r) === t);
    return '<div class="pw-brow"><div class="pw-blab">' + tierChip(t) + '</div><div class="pw-bcars">' + (cars.length ? cars.map(r => { const m = mark && mark(r); return '<span class="pw-bcar' + (m ? ' diff' : '') + '"' + (m ? ' tabindex="0" data-tip="' + esc('<div class="pw-tipt">' + esc(r.c.n) + '</div>' + m) + '"' : '') + '>' + thumb(r.c, 'pw-bimg') + '<span>' + esc(short(r.c)) + '</span></span>'; }).join('') : '<span class="pw-bnone">—</span>') + '</div></div>';
  }).join('') + '</div>';
}
// average tier (left to right, F to S) against how split the votes were
function scatter(X, hiCar) {
  const pts = X.ok.map(r => ({ r, x: r.s.m, y: r.s.sd }));
  const box = document.createElement('div'); box.className = 'pw-chart pw-scatter'; box.tabIndex = 0;
  box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Each car by its average tier and how split the votes were. Use the arrow keys to read each car.');
  const tip = document.createElement('div'); tip.className = 'pw-tip'; tip.hidden = true;
  let W = 0, G = null, idx = -1;
  const H = 300, ymax = Math.max(1.5, ...pts.map(p => p.y)) * 1.12;
  function draw() {
    const L = 40, R = 16, T = 22, B = 46, pw = Math.max(80, W - L - R), ph = H - T - B;
    const x = v => L + (v / 5) * pw, y = v => T + ph - (v / ymax) * ph;
    let s = '<svg width="' + W + '" height="' + H + '" aria-hidden="true" focusable="false">';
    ticks(ymax, 4).filter(v => v <= ymax).forEach(v => { s += '<line x1="' + L + '" x2="' + (L + pw) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="' + (v === 0 ? CHROME : GRID) + '"/><text x="' + (L - 8) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end" class="pw-ax">' + v.toFixed(1) + '</text>'; });
    ['F', 'D', 'C', 'B', 'A', 'S'].forEach((t, i) => { s += '<line x1="' + x(i).toFixed(1) + '" x2="' + x(i).toFixed(1) + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="' + GRID + '"/><text x="' + x(i).toFixed(1) + '" y="' + (T + ph + 18) + '" text-anchor="middle" class="pw-ax pw-ax--end">' + t + '</text>'; });
    s += '<text x="' + L + '" y="' + (H - 4) + '" class="pw-ax">Ranked lower</text><text x="' + (L + pw) + '" y="' + (H - 4) + '" text-anchor="end" class="pw-ax">Ranked higher</text>';
    s += '<text x="' + (L + 6) + '" y="' + (T - 8) + '" class="pw-ax">More split ↑</text>';
    s += '<g class="pw-hov"></g>';
    const placed = [];
    const hit = b => placed.some(p => b.x < p.x + p.w && b.x + b.w > p.x && b.y < p.y + p.h && b.y + b.h > p.y);
    pts.forEach(p => placed.push({ x: x(p.x) - 6, y: y(p.y) - 6, w: 12, h: 12 }));
    // the highlighted car is labeled first so it always gets its label
    pts.slice().sort((a, b) => (b.r === hiCar) - (a.r === hiCar)).forEach(p => {
      const t = short(p.r.c), w = textW(t, 12) + 4, cx = x(p.x), cy = y(p.y);
      const tries = [{ x: cx + 9, y: cy - 8, a: 'start' }, { x: cx - 9 - w, y: cy - 8, a: 'end' }, { x: cx - w / 2, y: cy - 24, a: 'middle' }, { x: cx - w / 2, y: cy + 8, a: 'middle' }];
      const ok = tries.find(b => b.x >= L - 30 && b.x + w <= L + pw + 14 && !hit({ x: b.x, y: b.y, w, h: 16 }));
      if (!ok) return;
      placed.push({ x: ok.x, y: ok.y, w, h: 16 });
      const tx = ok.a === 'start' ? ok.x : ok.a === 'end' ? ok.x + w : ok.x + w / 2;
      s += '<text x="' + tx.toFixed(1) + '" y="' + (ok.y + 12).toFixed(1) + '" text-anchor="' + ok.a + '" class="pw-ptl' + (p.r === hiCar ? ' hi' : '') + '">' + esc(t) + '</text>';
    });
    pts.forEach(p => { s += '<circle cx="' + x(p.x).toFixed(1) + '" cy="' + y(p.y).toFixed(1) + '" r="' + (p.r === hiCar ? 7 : 6) + '" fill="' + (p.r === hiCar ? RED : INK) + '" stroke="#fff" stroke-width="2"/>'; });
    s += '</svg>';
    box.innerHTML = s; box.appendChild(tip);
    G = { x, y };
  }
  function show(i) {
    if (!G || i < 0 || i >= pts.length) return; idx = i; const p = pts[i];
    box.querySelector('.pw-hov').innerHTML = '<circle cx="' + G.x(p.x) + '" cy="' + G.y(p.y) + '" r="11" fill="none" stroke="' + STEEL + '" stroke-width="1.5"/>';
    tip.innerHTML = '<div class="pw-tipt">' + esc(p.r.c.n) + '</div><div class="pw-tiprow"><span>Most picked</span><b>' + p.r.mode + ' (' + pc(p.r.modeShare) + ')</b></div><div class="pw-tiprow"><span>Average</span><b>' + p.r.s.m.toFixed(1) + ' of 5</b></div><div class="pw-tiprow"><span>Spread</span><b>' + p.r.s.sd.toFixed(2) + ' tiers</b></div><div class="pw-tiprow"><span>In its tier</span><b>' + pc(p.r.top) + '</b></div>';
    tip.hidden = false;
    const tw = tip.offsetWidth, px = G.x(p.x), left = px + 16 + tw > W ? px - tw - 16 : px + 16;
    tip.style.left = Math.max(4, left) + 'px'; tip.style.top = Math.max(4, G.y(p.y) - 20) + 'px';
  }
  function hide() { idx = -1; tip.hidden = true; const h = box.querySelector('.pw-hov'); if (h) h.innerHTML = ''; }
  box.addEventListener('pointermove', e => {
    if (!G) return; const b = box.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
    let best = -1, bd = 30 * 30; pts.forEach((p, i) => { const d = (G.x(p.x) - mx) ** 2 + (G.y(p.y) - my) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best < 0) hide(); else if (best !== idx) show(best);
  });
  box.addEventListener('pointerleave', hide); box.addEventListener('blur', hide);
  const order = () => pts.map((p, i) => i).sort((a, b) => pts[a].x - pts[b].x);
  box.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') { if (e.key === 'Escape') hide(); return; }
    e.preventDefault(); const o = order(), k = o.indexOf(idx);
    show(o[k < 0 ? (e.key === 'ArrowRight' ? 0 : o.length - 1) : Math.max(0, Math.min(o.length - 1, k + (e.key === 'ArrowRight' ? 1 : -1)))]);
  });
  const ro = window.ResizeObserver ? new ResizeObserver(() => { const w = Math.floor(box.clientWidth); if (w && w !== W) { W = w; draw(); if (idx >= 0) show(idx); } }) : null;
  if (ro) ro.observe(box); else requestAnimationFrame(() => { W = box.clientWidth || 600; draw(); });
  return box;
}

let resDay = null;
function report() {
  const root = mk('<div class="pw-page pw-report"></div>');
  const pick = mk('<div class="pw-daypick"><button type="button" class="pw-iconbtn" data-k="-1" aria-label="Day before">‹</button><label><span class="pw-vh">Day</span><select></select></label><button type="button" class="pw-iconbtn" data-k="1" aria-label="Day after">›</button><span class="pw-state" aria-live="polite"></span></div>');
  root.appendChild(toolbar(pick, () => load(true)));
  const out = mk('<div class="pw-rep"><p class="pw-load">Loading the day…</p></div>'); root.appendChild(out);
  tips(root);
  let days = [], st = null, t = todayCT(), clock = null, seq = 0;
  async function load(again) {
    try {
      st = await data.stats().catch(() => null); const pk = await data.picks().catch(() => null);
      t = (st && st.today) || (pk && pk.today) || todayCT();
      const m = new Map();
      (st ? st.days : []).forEach(d => m.set(d.date, d));
      (pk ? pk.days : []).filter(d => d.date <= t && !m.has(d.date)).forEach(d => m.set(d.date, { date: d.date, day: d.day, theme: d.theme }));
      days = [...m.values()].sort((a, b) => a.date < b.date ? 1 : -1);
      if (!days.length) { out.innerHTML = '<p class="pw-empty">No days yet. The report fills in once Day #1 starts.</p>'; return; }
      if (!resDay || !m.has(resDay)) resDay = days[0].date;
      show(resDay);
    } catch (e) { failed(out, 'The day report', e); }
  }
  function setPicker() {
    const sel = pick.querySelector('select');
    sel.innerHTML = days.map(d => '<option value="' + d.date + '"' + (d.date === resDay ? ' selected' : '') + '>' + esc(when(d.date, t) + (d.day ? ' · Day #' + d.day : '') + ' · ' + d.theme) + '</option>').join('');
    sel.onchange = () => show(sel.value);
    const pos = days.findIndex(d => d.date === resDay);
    pick.querySelectorAll('.pw-iconbtn').forEach(b => { const j = pos - Number(b.dataset.k); b.disabled = j < 0 || j >= days.length; b.onclick = () => show(days[j].date); });
  }
  async function show(d) {
    resDay = d; const my = ++seq; setPicker();
    const st8 = pick.querySelector('.pw-state'); st8.innerHTML = '<span class="pw-note">Loading…</span>';
    if (out.firstElementChild) { out.style.minHeight = out.offsetHeight + 'px'; out.classList.add('is-busy'); }
    const pos = days.findIndex(x => x.date === d), prev = days[pos + 1] || null, next = days[pos - 1] || null;
    try {
      const [R, P] = await Promise.all([data.day(d), prev ? data.day(prev.date).catch(() => null) : null]);
      if (my !== seq) return;
      const X = readDay(R, P, days[pos] && days[pos].lists != null ? days[pos] : null, prev && prev.lists != null ? prev : null, t);
      out.textContent = ''; out.appendChild(reportBody(X, days, show)); out.style.minHeight = ''; out.classList.remove('is-busy');
      paintState(R);
      if (next) data.day(next.date).catch(() => {}); // so the next click is instant
    } catch (e) {
      if (my !== seq) return;
      out.style.minHeight = ''; out.classList.remove('is-busy'); st8.textContent = '';
      if (e && e.status === 404) out.innerHTML = '<p class="pw-empty">There’s no list for this day, so players saw the practice list.</p>';
      else failed(out, 'This day', e);
    }
  }
  function paintState(R) {
    clearInterval(clock);
    const s = pick.querySelector('.pw-state');
    if (R.final) { s.innerHTML = '<span class="pw-pill">Final</span>'; return; }
    const tick = () => { if (!root.isConnected) return clearInterval(clock); s.innerHTML = '<span class="pw-pill pw-pill--live">Live</span><span class="pw-note">Final at midnight Central, in ' + hm(toMidnightCT()) + '. Refresh for the latest.</span>'; };
    tick(); clock = setInterval(tick, 30000);
  }
  load();
  return root;
}
function reportBody(X, days, go) {
  const R = X.R, root = mk('<div class="pw-grid pw-rgrid"></div>');
  const list = callouts(X);
  // 1. the day, and every day around it (click a bar to jump)
  const hero = mk('<section class="pw-card pw-card--narrow pw-hero"><div class="pw-cb">' +
    '<p class="pw-kick">Day #' + R.day + ' · ' + esc(Dw(R.date)) + '</p><h2 class="pw-theme">' + esc(R.theme) + '</h2>' +
    '<div class="pw-big">' + N(X.players) + '</div><p class="pw-bigl">' + (X.players === 1 ? 'player' : 'players') + (R.final ? '' : ' so far') + '</p>' +
    '<ul class="pw-facts">' +
      (X.prevPlayers != null ? '<li>' + (() => { const c = change(X.players, X.prevPlayers); return c == null || (X.isToday && !R.final) ? 'Day before: ' + N(X.prevPlayers) + ' in all' : (c >= 0 ? 'Up ' : 'Down ') + pc(Math.abs(c)) + ' on the day before (' + N(X.prevPlayers) + ')'; })() + '</li>' : '<li>The first day of the game</li>') +
      (X.row && X.row.flagged ? '<li>' + plural(X.row.flagged, 'list') + ' set aside (one connection over 25)</li>' : '') +
      '<li>' + plural(R.rows.length, 'car') + (R.set.hint ? ' · Next hint: ' + esc(R.set.hint) : '') + '</li>' +
    '</ul></div></section>');
  root.appendChild(hero);
  const sorted = days.filter(d => d.lists != null).slice().sort((a, b) => a.date < b.date ? -1 : 1);
  const win = sorted.slice(Math.max(0, Math.min(sorted.findIndex(d => d.date === R.date) - 20, sorted.length - 30)), Math.max(sorted.findIndex(d => d.date === R.date) + 1, Math.min(sorted.length, 30)));
  if (win.length) {
    const c = chartCard('Players per day', 'Click a day to open it. The day you’re looking at is red.', { kind: 'bar', label: 'Players per day', labels: win.map(d => d.date), series: [{ name: 'Players', values: win.map(d => d.counted != null ? d.counted : d.lists) }], hi: win.findIndex(d => d.date === R.date), xLabel: i => D(win[i].date), title: i => Dw(win[i].date) + (win[i].day ? ' · Day #' + win[i].day : '') + ' · ' + win[i].theme, height: 230, onPick: i => go(win[i].date) }, { size: 'wide' });
    root.appendChild(c);
  }
  // 2. numbers in a row
  const k = mk('<div class="pw-kpis pw-span12"></div>');
  const agreeF = v => pc(v);
  k.innerHTML = [
    ['Time to lock in', X.row && X.row.avgSecs ? Math.round(X.row.avgSecs) + 's' : '—', X.prevRow && X.prevRow.avgSecs && X.row && X.row.avgSecs ? delta(X.row.avgSecs, X.prevRow.avgSecs, v => Math.round(v) + 's', 'the day before') : 'Average, start screen to Lock in'],
    ['Never heard of it', pc(R.neverShare), X.P ? delta(R.neverShare, X.P.neverShare, pc, 'the day before') : 'Share of all votes'],
    ['Agreement', agreeF(X.agreeAvg), 'Average share of votes in each car’s most-picked tier' + (X.prevAgree != null ? '. Day before: ' + pc(X.prevAgree) : '')],
    ['Your picks matched', X.mine.length ? X.mine.filter(r => r.rs === r.mode).length + ' of ' + X.mine.length : '—', X.mine.length ? 'Cars where your pick is the tier most players chose' : 'No picks for this day']
  ].map(x => '<div class="pw-kpi"><div class="k">' + esc(x[0]) + '</div><div class="v">' + esc(x[1]) + '</div><div class="f">' + esc(x[2]) + '</div></div>').join('');
  root.appendChild(k);
  // 3. callouts and the caption
  const cc = card('For your post', R.final ? 'Final numbers. Copy one line, or the whole caption.' : 'Still changing until midnight Central. Check again before you post.');
  const cb = body(cc); cb.classList.add('pw-callbody');
  if (!list.length) cb.innerHTML = '<p class="pw-empty">Callouts show up once a few players have locked in.</p>';
  else {
    const grid = mk('<div class="pw-calls">' + list.map((x, i) => '<article class="pw-call' + (x.hot ? ' hot' : '') + '">' +
      '<div class="pw-callh"><span class="pw-callk">' + esc(x.k) + '</span><button type="button" class="pw-copy" data-i="' + i + '">Copy</button></div>' +
      (x.r ? '<div class="pw-callcar">' + thumb(x.r.c) + '<div><b>' + esc(x.h) + '</b>' + splitBar(x.r, { sm: true }) + '</div></div>' : '<div class="pw-callcar"><div><b class="pw-callbig">' + esc(x.h) + '</b></div></div>') +
      '<p class="pw-line">' + esc(x.line) + '</p>' + (x.foot ? '<p class="pw-callf">' + esc(x.foot) + '</p>' : '') + '</article>').join('') + '</div>');
    grid.addEventListener('click', e => { const b = e.target.closest('.pw-copy'); if (b) copyText(list[+b.dataset.i].line, b); });
    cb.appendChild(grid);
    const cap = caption(X, list);
    const cw = mk('<div class="pw-capt"><div class="pw-captt"><h3>Caption draft</h3><p>Edit it here, then copy. It resets when you change days.</p></div><textarea class="pw-capta" rows="' + Math.min(14, cap.split('\n').length + 1) + '" aria-label="Caption draft"></textarea><div class="pw-actions"><button type="button" class="rs-btn rs-btn--sm rs-btn--solid pw-copycap">Copy caption</button><button type="button" class="rs-btn rs-btn--sm rs-btn--outline pw-resetcap">Reset</button><a class="rs-btn rs-btn--sm rs-btn--outline" href="' + href('/games/tier-list/' + R.day + '/reveal') + '">Open the reveal video</a></div></div>');
    const ta = cw.querySelector('textarea'); ta.value = cap;
    const fit = () => { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; };
    ta.addEventListener('input', fit); requestAnimationFrame(fit);
    cw.querySelector('.pw-copycap').onclick = e => copyText(ta.value, e.currentTarget);
    cw.querySelector('.pw-resetcap').onclick = () => { ta.value = cap; fit(); };
    cb.appendChild(cw);
  }
  root.appendChild(cc);
  // 4. everyone's list and yours
  const lc = card('Everyone’s list and yours', 'Everyone’s list puts each car in the tier most players picked, the same as players see after they lock in. Cars with a red outline are where your pick differs; hover one to see both.');
  body(lc).innerHTML = '<div class="pw-boards"><div><h3>Everyone’s list</h3>' + board(X, r => r.real ? r.mode : null) + '</div><div><h3>Your list</h3>' +
    (X.rows.some(r => r.rs) ? board(X, r => r.rs, r => r.real && r.rs && r.rs !== r.mode ? '<div class="pw-tiprow"><span>Your pick</span><b>' + r.rs + '</b></div><div class="pw-tiprow"><span>Most players</span><b>' + r.mode + ' (' + pc(r.modeShare) + ')</b></div>' : '') : '<p class="pw-empty">No picks for this day. <a href="' + href('/desk/picks') + '">Set your picks</a> to compare.</p>') + '</div></div>';
  root.appendChild(lc);
  // 5. each car's split
  const sc = card('How everyone split on each car', 'The community’s order, best to worst: each car’s average, counting where players put it inside its tier (from 24 Dec). Each bar is 100% of that car’s votes; the red outline is your pick.');
  const sw = mk('<div class="pw-seg pw-seg--sm" role="group" aria-label="Show as"><button type="button" aria-pressed="true">Bars</button><button type="button" aria-pressed="false">Table</button></div>');
  sc.querySelector('.pw-cacts').appendChild(sw);
  const bars = mk('<div><div class="pw-legend pw-legend--tiers">' + TIERS.map(t => '<span>' + tierChip(t) + '</span>').join('') + '<span><i class="pw-sw pw-sw--nv"></i>Never heard of it</span><span><i class="pw-sw pw-sw--rs"></i>Your pick</span></div>' +
    '<div class="pw-splits">' + X.rows.map(r => '<div class="pw-srow"><div class="pw-car">' + thumb(r.c) + '<span><b>' + esc(r.c.n) + '</b><small>' + (r.s ? '#' + r.rank + ' overall · most picked: ' + r.mode + ' (' + pc(r.modeShare) + ') · average ' + r.s.m.toFixed(2) + ' of 5' : 'No votes yet') + (r.rs ? ' · You: ' + r.rs : '') + '</small></span></div>' + splitBar(r) + '<div class="pw-snv" data-tip="' + esc('<div class="pw-tipt">' + esc(r.c.n) + '</div><div class="pw-tiprow"><span>Never heard of it</span><b>' + pc(r.nv) + '</b></div><div class="pw-tiprow"><span>Players</span><b>' + N(r.never) + '</b></div>') + '"><i style="width:' + Math.round(100 * r.nv) + '%"></i><span>' + pc(r.nv) + '</span></div></div>').join('') + '</div></div>');
  const tbl = mk('<div class="pw-tblwrap" hidden><table class="pw-tbl pw-tbl--cars"><thead><tr><th>Car</th><th>Most picked</th><th>Your pick</th>' + TIERS.map(t => '<th class="num">' + t + '</th>').join('') + '<th class="num">Never heard</th><th class="num pw-hide-s">Spread</th><th class="num pw-hide-s">Votes</th></tr></thead><tbody>' +
    X.rows.map(r => '<tr><td><div class="pw-car">' + thumb(r.c) + '<span><b>' + esc(r.c.n) + '</b><small>' + esc(r.c.y || '') + '</small></span></div></td><td data-l="Most picked">' + tierChip(r.real ? r.mode : null) + (r.s ? '<span class="pw-cmp">' + pc(r.modeShare) + ' · average ' + r.s.m.toFixed(1) + '</span>' : '') + '</td><td data-l="Your pick">' + cmpChip(r) + '</td>' + TIERS.map((t, i) => '<td class="num" data-l="' + t + '">' + pc(r.share[i]) + '</td>').join('') + '<td class="num" data-l="Never heard">' + pc(r.nv) + '</td><td class="num pw-hide-s">' + (r.s ? r.s.sd.toFixed(2) : '—') + '</td><td class="num pw-hide-s">' + N(r.seen) + '</td></tr>').join('') + '</tbody></table></div>');
  body(sc).append(bars, tbl);
  sw.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const table = b.textContent === 'Table'; sw.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); bars.hidden = table; tbl.hidden = !table; });
  root.appendChild(sc);
  // 6. charts
  const sp = card('Loved, hated or split', 'Each car by where players ranked it and how much they disagreed. Higher up means more split. The most divisive car is red.', { size: 'half' });
  if (X.ok.length >= 2) { const lg = mk('<div class="pw-legend"><span><i class="pw-sw" style="--c:' + INK + '"></i>A car</span><span><i class="pw-sw" style="--c:' + RED + '"></i>Most divisive</span></div>'); body(sp).append(lg, scatter(X, X.div)); }
  else body(sp).innerHTML = '<p class="pw-empty">Shows up once a few players have locked in.</p>';
  root.appendChild(sp);
  const h = R.hist, nz = h.map((v, i) => v ? i : -1).filter(i => i >= 0);
  if (nz.length) {
    const lo = nz[0], hi = nz[nz.length - 1], step = Math.max(1, Math.ceil((hi - lo + 1) / 24)), bins = [];
    for (let i = lo; i <= hi; i += step) bins.push({ n: sum(h.slice(i, i + step)) });
    const tot = sum(bins.map(b => b.n)); let below = 0;
    bins.forEach(b => { b.score = tot ? Math.round(100 * (below + b.n / 2) / tot) : 0; below += b.n; });
    root.appendChild(chartCard('How niche players were', 'Players by how far their list was from everyone else’s: what the Niche Score ranks.', { kind: 'bar', label: 'Players by distance from the crowd', colName: 'Niche Score', labels: bins.map(b => String(b.score)), series: [{ name: 'Players', values: bins.map(b => b.n) }], xLabel: () => '', title: i => 'Niche Score about ' + bins[i].score, xEnds: ['Mainstream', 'Niche'], height: 280 }, { size: 'half' }));
  } else { const c = card('How niche players were', null, { size: 'half' }); body(c).innerHTML = '<p class="pw-empty">Shows up once players have locked in.</p>'; root.appendChild(c); }
  const nvRows = X.rows.filter(r => r.nv > 0).sort((a, b) => b.nv - a.nv);
  const nc = card('Never heard of it', 'Share of players who picked Never heard of it, by car.', { size: 'half' });
  body(nc).innerHTML = nvRows.length ? '<div class="pw-hbars">' + nvRows.map(r => '<div class="pw-hbar" data-tip="' + esc('<div class="pw-tipt">' + esc(r.c.n) + '</div><div class="pw-tiprow"><span>Never heard of it</span><b>' + pc(r.nv) + '</b></div><div class="pw-tiprow"><span>Players</span><b>' + N(r.never) + '</b></div>') + '"><span class="n">' + esc(short(r.c)) + '</span><span class="t"><i style="width:' + (100 * r.nv / nvRows[0].nv).toFixed(1) + '%"></i></span><b>' + pc(r.nv) + '</b></div>').join('') + '</div>' : '<p class="pw-empty">Everyone knew every car.</p>';
  root.appendChild(nc);
  const tt = R.tierTotals.slice(0, 6), ts = sum(tt);
  const vc = card('Harsh or generous?', 'Every vote cast, by tier. A day heavy on S and A was a generous one.', { size: 'half' });
  body(vc).innerHTML = ts ? '<div class="pw-hbars">' + TIERS.map((t, i) => '<div class="pw-hbar pw-hbar--tier" data-tip="' + esc('<div class="pw-tipt">Tier ' + t + '</div><div class="pw-tiprow"><span>Share of votes</span><b>' + pc(tt[i] / ts) + '</b></div><div class="pw-tiprow"><span>Votes</span><b>' + N(tt[i]) + '</b></div>') + '"><span class="n">' + tierChip(t) + '</span><span class="t"><i class="pw-ts-' + t + '" style="width:' + (100 * tt[i] / Math.max(...tt)).toFixed(1) + '%"></i></span><b>' + pc(tt[i] / ts) + '</b></div>').join('') + '</div>' : '<p class="pw-empty">No votes yet.</p>';
  root.appendChild(vc);
  return root;
}

// ---------- Trends (many days) ----------
let range = 30;
function trends() {
  const root = mk('<div class="pw-page"></div>');
  async function draw() {
    root.textContent = '';
    const seg = mk('<div class="pw-seg" role="group" aria-label="Time range">' + [[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All']].map(([v, l]) => '<button type="button" data-v="' + v + '" aria-pressed="' + (range === v) + '">' + l + '</button>').join('') + '</div>');
    seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; range = Number(b.dataset.v); draw(); };
    root.appendChild(toolbar(seg, draw));
    const out = mk('<div><p class="pw-load">Loading trends…</p></div>'); root.appendChild(out);
    try {
      const st = await data.stats(), t = st.today;
      const days = st.days.slice().sort((a, b) => a.date < b.date ? -1 : 1).filter(d => !range || d.date > shiftDate(t, -range));
      if (!days.length) { out.innerHTML = '<p class="pw-empty">No days in this range yet.</p>'; return; }
      out.querySelector('.pw-load').textContent = 'Loading ' + plural(days.length, 'day') + ' of results…';
      const res = await pool(days.map(d => d.date), 4, d => data.day(d));
      out.replaceWith(trendsBody(st, days, res));
    } catch (e) { failed(out, 'Trends', e); }
  }
  draw();
  return root;
}
function trendsBody(st, days, res) {
  const root = mk('<div></div>'), t = st.today, labels = days.map(d => d.date), xl = i => D(days[i].date), tt = i => Dw(days[i].date) + (days[i].day ? ' · Day #' + days[i].day : '') + (days[i].theme ? ' · ' + days[i].theme : '');
  const done = days.filter(d => d.date !== t), best = days.slice().sort((a, b) => b.lists - a.lists)[0];
  const timed = days.filter(d => d.kept && d.avgSecs != null);
  root.appendChild(kpis([
    ['Lists locked in', N(sum(days.map(d => d.lists))), plural(days.length, 'day')],
    ['Average per day', N(done.length ? sum(done.map(d => d.lists)) / done.length : days[0].lists), done.length ? 'Full days only, today left out' : 'Today so far'],
    ['Best day', N(best.lists), esc(Dw(best.date) + (best.theme ? ' · ' + best.theme : ''))],
    ['Time to lock in', timed.length ? Math.round(sum(timed.map(d => d.avgSecs * d.lists)) / sum(timed.map(d => d.lists))) + 's' : '—', 'Average across these days']
  ]));
  if (days.length < 2) root.appendChild(mk('<p class="pw-note pw-note--box">Trends need at least two days. Each line fills in as days go by.</p>'));
  const grid = mk('<div class="pw-grid"></div>'); root.appendChild(grid);
  grid.appendChild(chartCard('Players per day', '“Set aside” lists came from one connection sending more than 25 in a day, so they don’t count toward the results', { kind: 'bar', label: 'Players per day', labels, series: [{ name: 'Counted', values: days.map(d => d.counted != null ? d.counted : d.lists) }, { name: 'Set aside', values: days.map(d => d.flagged || 0), color: CHROME }], stack: true, hi: days.findIndex(d => d.date === t), xLabel: xl, title: tt, height: 260 }));
  const R = res;
  grid.appendChild(chartCard('Time to lock in', 'Average seconds from the start screen to Lock in', { kind: 'line', label: 'Average time to lock in', labels, series: [{ name: 'Seconds', values: days.map(d => d.kept ? d.avgSecs : null) }], fmt: v => Math.round(v) + 's', xLabel: xl, title: tt, height: 220 }, { size: 'half' }));
  grid.appendChild(chartCard('Never heard of it', 'Share of votes that went to ???. High means the list was obscure', { kind: 'line', label: 'Never heard of it, share of votes', labels, series: [{ name: 'Never heard', values: R.map(r => r ? r.neverShare : null) }], fmt: v => P(v, 1), axisFmt: v => P(v), xLabel: xl, title: tt, height: 220 }, { size: 'half' }));
  grid.appendChild(chartCard('How split players were', 'Average spread of votes, in tiers. Lower means players agreed more', { kind: 'line', label: 'Average spread of votes in tiers', labels, series: [{ name: 'Spread', values: R.map(r => r ? r.spread : null) }], fmt: v => v.toFixed(2), axisFmt: v => v.toFixed(1), xLabel: xl, title: tt, height: 220 }, { size: 'half' }));
  grid.appendChild(chartCard('Your picks vs the players', 'Share of cars where your tier matched the players’ own tier', { kind: 'line', label: 'Share of cars where your pick matched the players', labels, series: [{ name: 'Matched', values: R.map(r => r && r.compared ? r.matched / r.compared : null) }], fmt: v => P(v), axisFmt: v => P(v), min: 1, xLabel: xl, title: tt, height: 220 }, { size: 'half' }));
  // cars across the range
  const cars = new Map();
  R.forEach(r => { if (!r) return; r.rows.forEach(x => { const k = x.c.id, a = cars.get(k) || { c: x.c, votes: [0, 0, 0, 0, 0, 0], never: 0, days: 0 }; x.votes.forEach((v, i) => a.votes[i] += v); a.never += x.never; a.days++; cars.set(k, a); }); });
  const all = [...cars.values()].map(a => Object.assign(a, { s: stat(a.votes), seen: sum(a.votes) + a.never })).filter(a => a.s && a.s.n >= 3);
  const list = (title, sub, rows, val) => { const c = card(title, sub, { size: 'third' }); body(c).innerHTML = rows.length ? '<ol class="pw-rank pw-rank--sm">' + rows.map(a => '<li><img src="' + esc(a.c.img || '') + '" alt="" loading="lazy"><span><b>' + esc(a.c.n) + '</b><small>' + val(a) + '</small></span></li>').join('') + '</ol>' : '<p class="pw-empty">Not enough votes yet.</p>'; return c; };
  grid.appendChild(list('Top rated cars', 'Highest players’ average in this range', all.slice().sort((a, b) => b.s.m - a.s.m).slice(0, 5), a => a.s.m.toFixed(2) + ' of 5 · tier ' + a.s.tier + ' · ' + plural(a.s.n, 'vote')));
  grid.appendChild(list('Most split', 'Where players disagreed the most', all.slice().sort((a, b) => b.s.sd - a.s.sd).slice(0, 5), a => 'Spread ' + a.s.sd.toFixed(2) + ' tiers · ' + plural(a.s.n, 'vote')));
  grid.appendChild(list('Least known', 'Most “never heard of it” votes', all.slice().sort((a, b) => b.never / b.seen - a.never / a.seen).slice(0, 5), a => P(a.never / a.seen) + ' never heard of it'));
  // the daily log, newest first
  const log = card('Daily log', 'Times are Central. Detail columns go blank after ' + st.keepDays + ' days, when single lists are deleted.');
  const fmtT = v => v ? new Date(v).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) : '—';
  body(log).innerHTML = '<div class="pw-tblwrap"><table class="pw-tbl"><thead><tr><th>Day</th><th>Theme</th><th class="num">Players</th><th class="num">Counted</th><th class="num">Set aside</th><th class="num">Connections</th><th class="num">First</th><th class="num">Latest</th><th class="num">Avg time</th></tr></thead><tbody>' +
    days.slice().reverse().map(d => '<tr><td>' + esc(Dw(d.date)) + (d.day ? ' · #' + d.day : '') + '</td><td>' + esc(d.theme || '') + '</td><td class="num"><b>' + N(d.lists) + '</b></td><td class="num">' + N(d.counted || 0) + '</td><td class="num">' + (d.kept ? N(d.flagged || 0) : '—') + '</td><td class="num">' + (d.kept ? N(d.connections) : '—') + '</td><td class="num">' + (d.kept ? fmtT(d.first) : '—') + '</td><td class="num">' + (d.kept ? fmtT(d.last) : '—') + '</td><td class="num">' + (d.kept && d.avgSecs != null ? d.avgSecs + 's' : '—') + '</td></tr>').join('') + '</tbody></table></div>';
  grid.appendChild(log);
  return root;
}

// ---------- Your picks: RoadStar's list for each day ----------
// A day's picks are done only when every car has one (lists grew to 15 cars on 24 Dec 2026).
const picksDone = d => !!(d.picks && (d.cars || []).every(c => d.picks[c.id]));
function picks() {
  const root = mk('<div class="pw-page"></div>');
  const c = card('Your picks', 'Your own list for each day, shown to players as RoadStar’s list after they lock in. Do tomorrow’s, or several days at once.');
  root.appendChild(c);
  const out = body(c); loading(out, 'your lists');
  let J = null, cur = null; const draft = {};
  const same = (a, b) => !!a && !!b && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);
  const day = () => J.days.find(d => d.date === cur);
  function use(d) { cur = d.date; if (!draft[cur]) draft[cur] = Object.assign({}, d.picks || {}); }
  function render(msg, bad) {
    if (!J.days.length) { out.innerHTML = '<p class="pw-err">No lists are scheduled for today or later. Players see the practice list until more are added.</p>'; return; }
    const d = day(), p = draft[cur], left = d.cars.filter(x => !p[x.id]).length, dirty = !same(p, d.picks), last = J.days[J.days.length - 1].date;
    const gap = (() => { let x = J.today; while (J.days.some(q => q.date === x)) x = shiftDate(x, 1); return x; })();
    const next = J.days.find(q => q.date !== cur && !picksDone(q));
    out.innerHTML = '<div class="pw-pkdays" role="group" aria-label="Day">' + J.days.map(q => '<button type="button" data-day="' + q.date + '" aria-pressed="' + (q.date === cur) + '" class="' + (picksDone(q) ? 'done' : 'todo') + '"><b>' + esc(when(q.date, J.today)) + '</b><span>' + esc(q.theme) + '</span><em>' + (picksDone(q) ? 'Picks are in' : q.picks ? 'New cars need picks' : 'Needs your picks') + '</em></button>').join('') + '</div>' +
      '<h3 class="pw-pkh">' + esc(when(d.date, J.today)) + ' · Day #' + d.day + ' · ' + esc(d.theme) + '</h3>' +
      (cur === J.today && J.playersToday ? '<p class="pw-note">' + plural(J.playersToday, 'person has', 'people have') + ' played today. If you change your picks now, early scores can shift a little.</p>' : '') +
      '<div class="pw-pkcars">' + d.cars.map(x => '<div class="pw-pkcar">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '<span></span>') + '<div class="n"><b>' + esc(x.n) + '</b><small>' + esc(x.y || '') + '</small></div><div class="t" role="group" aria-label="Tier for ' + esc(x.n) + '">' + TIERS.map(t => '<button type="button" data-car="' + esc(x.id) + '" data-t="' + t + '" aria-pressed="' + (p[x.id] === t) + '">' + t + '</button>').join('') + '</div></div>').join('') + '</div>' +
      '<div class="pw-actions"><button type="button" class="rs-btn rs-btn--solid" data-save' + (left || !dirty ? ' disabled' : '') + '>' + (d.picks ? 'Save changes' : 'Save my picks') + '</button>' + (next && !dirty && d.picks ? '<button type="button" class="rs-btn rs-btn--outline" data-day="' + next.date + '">Do ' + esc(when(next.date, J.today)) + ' next</button>' : '') + '<span class="pw-note" role="status">' + (msg ? '<span' + (bad ? ' class="pw-err"' : '') + '>' + esc(msg) + '</span>' : left ? left + ' of ' + d.cars.length + ' cars left' : dirty ? 'Not saved yet' : '') + '</span></div>' +
      '<p class="pw-note">' + (gap <= last ? 'Heads up: nothing is scheduled for ' + esc(Dw(gap)) + '. ' : '') + 'Lists are scheduled through <b>' + esc(Dw(last)) + '</b>. If you skip a day, players don’t see a RoadStar list, and the built-in starter picks are used only to get early scores going.</p>';
  }
  out.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !J) return;
    if (b.dataset.day) { use(J.days.find(q => q.date === b.dataset.day)); render(); return; }
    if (b.dataset.t) { draft[cur][b.dataset.car] = b.dataset.t; const sel = '[data-car="' + CSS.escape(b.dataset.car) + '"][data-t="' + b.dataset.t + '"]'; render(); const f = out.querySelector(sel); if (f) f.focus({ preventScroll: true }); return; }
    if ('save' in b.dataset) {
      b.disabled = true; b.textContent = 'Saving…'; const was = cur;
      try { J = await SRC.picks({ date: cur, rs: draft[cur] }); memo.set('picks', Promise.resolve(J)); memo.delete('day:' + was); if (!day()) cur = J.days[0] && J.days[0].date; render('Saved for ' + Dw(was) + '.'); badge(); }
      catch (x) { render('Not saved: ' + (x.message || x), true); }
    }
  });
  window.addEventListener('beforeunload', e => { if (root.isConnected && J && J.days.some(q => draft[q.date] && Object.keys(draft[q.date]).length && !same(draft[q.date], q.picks))) e.preventDefault(); });
  data.picks().then(j => { J = j; if (j.days.length) use(j.days.find(d => !picksDone(d)) || j.days[0]); render(); }).catch(x => failed(out, 'Your lists', x));
  return root;
}

// ---------- Players: profiles ----------
function players() {
  const root = mk('<div class="pw-page"></div>');
  const draw = () => {
    root.textContent = '';
    root.appendChild(toolbar(null, draw));
    const out = mk('<div><p class="pw-load">Loading players…</p></div>'); root.appendChild(out);
    data.players().then(j => {
      const t = todayCT(), ps = j.players || [], el = mk('<div></div>');
      const wk = ps.filter(p => (p.joined || '').slice(0, 10) > shiftDate(t, -7)).length, long = ps.reduce((a, p) => Math.max(a, p.best || 0), 0);
      el.appendChild(kpis([
        ['Profiles', N(j.total), j.total ? P(j.updates / j.total) + ' signed up for updates' : ''],
        ['Joined in the last 7 days', N(wk), j.total > ps.length ? 'Among the newest ' + N(ps.length) : ''],
        ['On a streak now', N(ps.filter(p => p.streak > 0).length), 'Played yesterday or today'],
        ['Longest streak', long ? plural(long, 'day') : '—', 'Best run by any profile']
      ]));
      const grid = mk('<div class="pw-grid"></div>'); el.appendChild(grid);
      if (ps.length) {
        // profiles over time: everyone older than the oldest listed one is counted from the start
        const first = ps.reduce((a, p) => p.joined && p.joined.slice(0, 10) < a ? p.joined.slice(0, 10) : a, t), base = (j.total || ps.length) - ps.length, dates = [];
        for (let d = first; d <= t; d = shiftDate(d, 1)) dates.push(d);
        const byDay = dates.map(d => ps.filter(p => (p.joined || '').slice(0, 10) === d).length);
        let run = base; const cum = byDay.map(v => (run += v));
        grid.appendChild(chartCard('Profiles over time', 'Total profiles at the end of each day', { kind: 'line', label: 'Total profiles over time', labels: dates, series: [{ name: 'Profiles', values: cum }], xLabel: i => D(dates[i]), title: i => Dw(dates[i]) + ' · ' + plural(byDay[i], 'new profile'), height: 220 }, { size: 'half' }));
        const B = [['0', p => !p.streak], ['1', p => p.streak === 1], ['2', p => p.streak === 2], ['3–6', p => p.streak >= 3 && p.streak <= 6], ['7–13', p => p.streak >= 7 && p.streak <= 13], ['14+', p => p.streak >= 14]];
        grid.appendChild(chartCard('Current streaks', 'Profiles by how many days in a row they’ve played', { kind: 'bar', label: 'Profiles by current streak', colName: 'Streak', labels: B.map(b => b[0]), series: [{ name: 'Profiles', values: B.map(b => ps.filter(b[1]).length) }], title: i => B[i][0] === '0' ? 'No current streak' : B[i][0] + (B[i][0] === '1' ? ' day' : ' days'), xLabel: i => B[i][0] + (i ? 'd' : ''), height: 220 }, { size: 'half' }));
      }
      const D2 = d => new Date(d.length > 10 ? d : d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: d.length > 10 ? TZ : 'UTC' });
      const tb = card('Player profiles', 'People with a RoadStar profile. You see how many reports each has saved, not what’s in them. Only email news to the ones marked Yes under Updates; they’re also under Sign-ups.');
      body(tb).innerHTML = !j.total ? '<p class="pw-empty">No profiles yet.</p>' : '<div class="pw-tblwrap"><table class="pw-tbl"><thead><tr><th>Username</th><th>Email</th><th>Updates</th><th>Joined</th><th class="num">Days played</th><th class="num">Streak</th><th class="num">Best</th><th>Last list</th><th class="num">Reports</th></tr></thead><tbody>' +
        ps.map(p => '<tr><td><b>' + esc(p.username) + '</b></td><td>' + esc(p.email) + '</td><td>' + (p.updates ? 'Yes' : 'No') + '</td><td>' + esc(D2(p.joined)) + '</td><td class="num">' + p.played + '</td><td class="num">' + p.streak + '</td><td class="num">' + p.best + '</td><td>' + (p.last ? esc(D2(p.last)) : '—') + '</td><td class="num">' + (p.reports || 0) + '</td></tr>').join('') + '</tbody></table></div>' +
        (j.total > ps.length ? '<p class="pw-note">Showing the newest ' + N(ps.length) + '. The download has everyone.</p>' : '') +
        '<div class="pw-actions">' + (LIVE ? '<a class="rs-btn rs-btn--sm rs-btn--outline" href="/api/tier?players=1&format=csv" download>Download as a spreadsheet (CSV)</a>' : '<span class="pw-note">Test version: these players are made up.</span>') + '</div>';
      grid.appendChild(tb);
      out.replaceWith(el);
    }).catch(e => failed(out, 'Players', e));
  };
  draw();
  return root;
}

// ---------- the side-menu badge on Your picks ----------
let badgeEl = null;
function badge(el) {
  if (el) badgeEl = el; if (!badgeEl) return;
  data.picks().then(pk => { const n = pk.days.filter(d => !picksDone(d)).length; badgeEl.textContent = n ? String(n) : ''; badgeEl.hidden = !n; badgeEl.setAttribute('aria-label', n ? plural(n, 'day needs', 'days need') + ' your picks' : ''); }).catch(() => { badgeEl.hidden = true; });
}

const PAGES = { overview, results: report, trends, picks, players };
window.RSPit = {
  pages: Object.keys(PAGES),
  page(key, ctx) { const f = PAGES[key]; const n = f ? f(ctx || {}) : mk('<p class="pw-err">That page doesn’t exist.</p>'); if (!LIVE) n.prepend(mk('<p class="pw-note pw-note--box">Test version: these numbers are made up so you can see the pages.</p>')); return n; },
  badge,
  refresh
};
})();
