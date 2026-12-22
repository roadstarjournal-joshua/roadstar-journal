// Daily Tier List (roadstarjournal.com/games/tier-list)
// The page side of the game. js/site.js shows the page and calls RSTier.render(host, route).
// Talks to /api/tier. The scoring rules below match api/_lib/tier-core.js: change both together.
(function(){
'use strict';

// ---------- scoring (same as api/_lib/tier-core.js) ----------
const TIERS = ['S', 'A', 'B', 'C', 'D', 'F'], NEVER = 'N';
const VAL = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0 };
const FLOOR = 0.6, STARTER = 20, FADE_AT = 200, EARLY_UNDER = 50, BIN_W = 0.04, BINS = 100;
const KNOTS = [[0, 0], [0.45, 1], [0.58, 10], [0.67, 25], [0.79, 50], [0.92, 75], [1.04, 90], [1.17, 97], [1.3, 99], [1.6, 100]];
const SPREAD = [0.05, 0.2, 0.5, 0.2, 0.05];
function crowd(cars, counts, prior, players, rs, minus) {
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
function rawScore(picks, cr) {
  let s = 0, n = 0;
  for (const id in cr) { const t = picks[id]; if (t && t !== NEVER && VAL[t] != null) { s += Math.abs(VAL[t] - cr[id].mean) / Math.max(cr[id].sd, FLOOR); n++; } }
  return n ? s / n : 0;
}
const binOf = r => Math.min(BINS - 1, Math.max(0, Math.floor(r / BIN_W)));
function fixedScale(r) {
  for (let i = 1; i < KNOTS.length; i++) if (r <= KNOTS[i][0]) { const [x0, y0] = KNOTS[i - 1], [x1, y1] = KNOTS[i]; return Math.round(y0 + (y1 - y0) * (r - x0) / (x1 - x0)); }
  return 100;
}
function nicheScore(r, hist, others, ownBin) {
  if (others < EARLY_UNDER) return { score: fixedScale(r), fixed: true };
  const b = binOf(r); let lo = 0, eq = 0, tot = 0;
  hist.forEach((n, i) => { const m = n - (i === ownBin ? 1 : 0); tot += m; if (i < b) lo += m; else if (i === b) eq += m; });
  return { score: tot ? Math.round(100 * (lo + eq / 2) / tot) : fixedScale(r), fixed: false };
}
const LABELS = [[20, 'Showroom Floor'], [40, 'Cars & Coffee'], [60, 'Weekend Wrench'], [80, 'Forum Regular'], [101, 'Barn Find']];
const labelOf = s => LABELS.find(([m]) => s < m)[1];

// ---------- small helpers ----------
const LIVE = !!window.RS_LIVE;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
function playerId() {
  let id = store.get('rs-tier-player');
  if (!id || !/^[a-z0-9-]{16,64}$/i.test(id)) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'p-' + Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('');
    store.set('rs-tier-player', id);
  }
  return id;
}
async function api(q, opts) {
  const r = await fetch('/api/tier' + (q || ''), Object.assign({ headers: { accept: 'application/json' } }, opts || {}));
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j.error || 'The tier list didn’t load. Try again in a minute.'); e.status = r.status; throw e; }
  return j;
}
const link = p => LIVE ? p : '#' + p.replace(/^\//, '').replace('/', '-');
const go = path => { path = link(path); const a = document.createElement('a'); a.href = path; document.body.appendChild(a); a.click(); a.remove(); };
const pct = (n, d) => d ? Math.round(100 * n / d) : 0;
const realTotal = c => TIERS.reduce((a, t) => a + (c[t] || 0), 0);
function msToMidnight() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return (86400 - (+p.hour * 3600 + +p.minute * 60 + +p.second)) * 1000;
}
const hhmmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':'); };
function shiftDate(d, k) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); }

// ---------- practice crowd (before launch, and in the test version) ----------
function simulate(set) {
  let seed = 20261221; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const P = 2431, dist = {};
  set.cars.forEach(c => {
    const ri = Math.max(0, TIERS.indexOf(set.rs[c.id]));
    const w = TIERS.map((t, i) => 0.25 + 3 * Math.exp(-((i - ri - (rnd() - 0.5)) ** 2) / (1 + rnd() * 2)));
    const s = w.reduce((a, b) => a + b, 0); dist[c.id] = { p: w.map(x => x / s), nv: rnd() < 0.15 ? 0.3 : 0.03 };
  });
  const lists = [];
  for (let k = 0; k < P; k++) {
    const pl = {};
    set.cars.forEach(c => { const d = dist[c.id]; if (rnd() < d.nv) { pl[c.id] = NEVER; return; } let r = rnd(), i = 0; while (i < 5 && r > d.p[i]) { r -= d.p[i]; i++; } pl[c.id] = TIERS[i]; });
    lists.push(pl);
  }
  const counts = {};
  lists.forEach(pl => { for (const id in pl) { const c = counts[id] = counts[id] || {}; c[pl[id]] = (c[pl[id]] || 0) + 1; } });
  const cr = crowd(set.cars, counts, {}, P, set.rs, null);
  const hist = new Array(BINS).fill(0); lists.forEach(pl => hist[binOf(rawScore(pl, cr))]++);
  return { counts, prior: {}, hist, players: P, final: false };
}
// test version only (no server): the practice set
const T_ = 'Tokumeigakarinoaoshima';
const CREDITS = { supra: ['User3204', 'CC BY 3.0'], rx7: [T_, 'CC0'], r34: [T_, 'CC0'], nsx: [T_, 'CC0'], vr4: ['Falcon Photography', 'CC BY-SA 2.0'], sti: [T_, 'CC BY-SA 4.0'], evo: ['MrWalkr', 'CC BY-SA 4.0'], itr: ['TTTNIS', 'public domain'], s15: [T_, 'CC0'], mr2: [T_, 'CC0'], mx5: ['Ondroeu', 'CC BY-SA 4.0'], az1: [T_, 'CC0'] };
const SAMPLE = { date: null, day: 0, theme: '90s JDM icons', hint: 'Hot hatches', cars: [
  ['toyota-supra-a80', 'Toyota Supra (A80)', 'Supra A80', '1993–2002', 'Twin-turbo 2JZ-GTE straight-six.', 'supra'],
  ['mazda-rx7-fd', 'Mazda RX-7 (FD)', 'RX-7 FD', '1992–2002', 'Sequential twin-turbo 13B rotary.', 'rx7'],
  ['nissan-skyline-gtr-r34', 'Nissan Skyline GT-R (R34)', 'Skyline GT-R R34', '1999–2002', 'RB26 twin-turbo six and ATTESA all-wheel drive.', 'r34'],
  ['honda-nsx-na1', 'Honda NSX (NA1)', 'NSX NA1', '1990–2005', 'An all-aluminum body, a first for a production car.', 'nsx'],
  ['mitsubishi-3000gt-vr4', 'Mitsubishi 3000GT VR-4', '3000GT VR-4', '1990–1999', 'All-wheel drive and all-wheel steering.', 'vr4'],
  ['subaru-impreza-sti-gc8', 'Subaru Impreza WRX STI (GC8)', 'Impreza STI GC8', '1994–2000', 'Turbo flat-four built for rally homologation.', 'sti'],
  ['mitsubishi-evo-vi', 'Mitsubishi Lancer Evolution VI', 'Lancer Evo VI', '1999–2000', 'The Tommi Mäkinen Edition marks his fourth WRC title.', 'evo'],
  ['honda-integra-type-r-dc2', 'Honda Integra Type R (DC2)', 'Integra Type R', '1995–2001', 'Hand-finished VTEC four that revs past 8,000 rpm.', 'itr'],
  ['nissan-silvia-s15', 'Nissan Silvia (S15)', 'Silvia S15', '1999–2002', 'The last Silvia ever made.', 's15'],
  ['toyota-mr2-sw20', 'Toyota MR2 (SW20)', 'MR2 SW20', '1989–1999', 'Mid-engine, with a turbo version in Japan and the US.', 'mr2'],
  ['mazda-mx5-na', 'Mazda MX-5 Miata (NA)', 'MX-5 NA', '1989–1997', 'Pop-up headlights and under 1,000 kg.', 'mx5'],
  ['autozam-az1', 'Autozam AZ-1', 'AZ-1', '1992–1994', 'A gullwing-door kei car. About 4,400 were built.', 'az1']
].map(([id, n, s, y, f, img]) => ({ id, n, s, y, f, img: '/photos/tier/' + img + '.jpg', by: CREDITS[img][0], lic: CREDITS[img][1] })),
  rs: { 'toyota-supra-a80': 'S', 'mazda-rx7-fd': 'S', 'nissan-skyline-gtr-r34': 'A', 'honda-nsx-na1': 'S', 'mitsubishi-3000gt-vr4': 'B', 'subaru-impreza-sti-gc8': 'A', 'mitsubishi-evo-vi': 'A', 'honda-integra-type-r-dc2': 'A', 'nissan-silvia-s15': 'B', 'toyota-mr2-sw20': 'B', 'mazda-mx5-na': 'A', 'autozam-az1': 'S' } };


// ---------- the 8-bit look: a moving race-track scene behind the game ----------
// One small canvas (a third of the screen size), scaled up with crisp pixels, about 30 frames a second.
// It stops when the page is hidden or the game isn't on screen, and draws one still frame for reduced motion.
const STILL = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const Scene = (() => {
  let cv = null, cx = null, run = false, last = 0, T = 0, W = 0, H = 0, L = {}, A = {};
  const C = { sky1: '#f8f9fa', sky2: '#f1f3f5', sky3: '#e9ecef', far: '#dde2e6', mid: '#ced4da', dark: '#868e96', line: '#495057', ink: '#343a40', red: '#AD0304', white: '#ffffff', asphalt: '#8f969d', grass: '#e6e9ec' };
  const SKIN = ['#f1c9a5', '#d9a47a', '#a8714a', '#7a4e30', '#f5d7bd'];
  const SHIRT = ['#AD0304', '#ffffff', '#495057', '#343a40', '#adb5bd', '#e9ecef', '#c92a2a'];
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function sprite(map, pal) { const c = mk(map[0].length, map.length), x = c.getContext('2d'); if (!x) return c; map.forEach((row, y) => [...row].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } })); return c; }
  const RACE = ['........kkk.........', '..k...kkwwwkkk......', 'kkkbbbbbbbbbbbbbkkk.', 'rbbbbxxxxxxbbbbbbbbl', 'kbtttbbbbbbbbbbtttbk', '..trt..........trt..', '...t............t...'];
  const cache = {};
  function car(col) { if (cache[col]) return cache[col]; const pal = { k: col === C.white ? C.line : C.ink, b: col, w: '#dbe4ee', t: '#212529', r: col === C.red ? '#ff8787' : C.red, l: '#ffe9a8', x: col === C.white ? C.red : C.white }; return cache[col] = sprite(RACE, pal); }
  function person(skin, shirt) { const pal = { h: skin, s: shirt, p: C.line }; return [sprite(['.h.', '.s.', 'sss', '.s.', '.p.', 'p.p', 'p.p'], pal), sprite(['.h.', '.s.', 'sss', '.s.', '.p.', '.p.', '.p.'], pal)]; }
  let CLOUDS = null;
  function build() {
    const S = innerWidth < 700 ? 2 : 3; W = Math.max(60, Math.ceil((cv.clientWidth || innerWidth) / S)); H = Math.max(60, Math.ceil(innerHeight / S));
    cv.width = W; cv.height = H; cx.imageSmoothingEnabled = false; L = {}; A = {};
    CLOUDS = CLOUDS || [sprite(['....wwww......', '..wwwwwwww....', '.wwwwwwwwwww..', 'wwwwwwwwwwwwww', '.gggggggggggg.'], { w: C.white, g: C.far }), sprite(['...www....', '.wwwwwww..', 'wwwwwwwwww', '.gggggggg.'], { w: C.white, g: C.far })];
    const r = rng(1222), gy0 = Math.round(H * .30), gy1 = Math.round(H * .58), ty0 = Math.round(H * .63), ty1 = Math.round(H * .80), fy = Math.round(H * .82);
    const gs = mk(W, H), g = gs.getContext('2d');
    g.fillStyle = C.far; for (let x = 0; x < W;) { const w = 30 + r() * 50, h = 6 + r() * 12; g.fillRect(x, gy0 - h - 8, w, h + 8); x += w; }
    g.fillStyle = C.mid; g.fillRect(0, gy0, W, gy1 - gy0);
    for (let y = gy0 + 3; y < gy1 - 6; y += 4) { g.fillStyle = C.far; g.fillRect(0, y + 3, W, 1); }
    g.fillStyle = C.red; g.fillRect(0, gy0 - 6, W, 3); g.fillStyle = C.white; g.fillRect(0, gy0 - 3, W, 2); g.fillStyle = C.line; g.fillRect(0, gy0 - 1, W, 1);
    for (let x = 10; x < W; x += 48) { g.fillStyle = C.dark; g.fillRect(x, gy0 - 3, 2, gy1 - gy0 + 3); }
    for (let x = 0, i = 0; x < W; x += 24, i++) { g.fillStyle = [C.red, C.white, C.line][i % 3]; g.fillRect(x, gy1 - 6, 24, 6); }
    g.fillStyle = C.ink; g.fillRect(0, gy1, W, 1);
    for (let x = 30; x < W; x += 96) { g.fillStyle = C.line; g.fillRect(x, gy0 - 14, 1, 8); }
    const ca = mk(W, H), cb = mk(W, H), a = ca.getContext('2d'), b = cb.getContext('2d');
    for (let y = gy0 + 2; y < gy1 - 9; y += 4) for (let x = 1 + (y % 8 ? 0 : 2); x < W - 3; x += 4) { if (r() < .12) continue;
      const sk = SKIN[Math.floor(r() * SKIN.length)], sh = SHIRT[Math.floor(r() * SHIRT.length)];
      a.fillStyle = sk; a.fillRect(x + 1, y, 1, 1); a.fillStyle = sh; a.fillRect(x, y + 1, 3, 2);
      b.fillStyle = sk; b.fillRect(x + 1, y - 1, 1, 1); b.fillRect(x, y - 2, 1, 1); b.fillRect(x + 2, y - 2, 1, 1); b.fillStyle = sh; b.fillRect(x, y, 3, 3); }
    const tr = mk(W, H), t = tr.getContext('2d');
    t.fillStyle = C.grass; t.fillRect(0, gy1 + 1, W, ty0 - gy1 - 1);
    t.fillStyle = C.asphalt; t.fillRect(0, ty0, W, ty1 - ty0);
    for (let i = 0; i < W * (ty1 - ty0) / 40; i++) { t.fillStyle = r() < .5 ? '#878e95' : '#979ea5'; t.fillRect(Math.floor(r() * W), ty0 + Math.floor(r() * (ty1 - ty0)), 1, 1); }
    for (let x = 0, i = 0; x < W; x += 4, i++) { t.fillStyle = i % 2 ? C.red : C.white; t.fillRect(x, ty0, 4, 2); t.fillRect(x, ty1 - 2, 4, 2); }
    const fx = Math.round(W * .72); for (let y = ty0 + 2; y < ty1 - 2; y += 2) { t.fillStyle = (y / 2) % 2 ? C.ink : C.white; t.fillRect(fx, y, 2, 2); t.fillStyle = (y / 2) % 2 ? C.white : C.ink; t.fillRect(fx + 2, y, 2, 2); }
    t.fillStyle = C.line; t.fillRect(fx - 14, ty0 - 16, 2, 16); t.fillRect(fx + 16, ty0 - 16, 2, 16); t.fillRect(fx - 14, ty0 - 18, 32, 3);
    t.fillStyle = C.white; t.fillRect(0, fy, W, 4); t.fillStyle = C.mid; t.fillRect(0, fy + 4, W, 1); t.fillStyle = C.ink; t.fillRect(0, fy - 1, W, 1);
    t.fillStyle = C.sky2; t.fillRect(0, fy + 5, W, H - fy - 5); t.fillStyle = C.far; t.fillRect(0, Math.round(H * .93), W, 1);
    for (let x = 4; x < W; x += 16) { t.fillStyle = C.dark; t.fillRect(x, fy - 12, 1, 12); } t.fillStyle = C.dark; t.fillRect(0, fy - 12, W, 1);
    Object.assign(L, { stand: gs, crowdA: ca, crowdB: cb, track: tr, fx, gy0, gy1, ty0, ty1, fy });
    const lanes = [0, 1, 2].map(i => Math.round(ty0 + 9 + i * (ty1 - ty0 - 12) / 3));
    A.cars = Array.from({ length: Math.max(6, Math.round(W / 45)) }, () => ({ x: r() * (W + 60) - 30, y: lanes[Math.floor(r() * 3)], v: 55 + r() * 40, col: [C.red, C.white, C.line, C.red, C.ink, C.mid][Math.floor(r() * 6)] })).sort((p, q) => p.y - q.y);
    A.people = Array.from({ length: Math.max(5, Math.round(W / 30)) }, () => ({ x: r() * W, y: Math.round(H * .87 + r() * (H * .13 - 9)), v: (r() < .5 ? -1 : 1) * (5 + r() * 7), ph: r() * 2, spr: person(SKIN[Math.floor(r() * SKIN.length)], SHIRT[Math.floor(r() * SHIRT.length)]) })).sort((p, q) => p.y - q.y);
    A.marshal = person(SKIN[1], '#ff922b')[0];
    A.clouds = Array.from({ length: Math.max(3, Math.round(W / 90)) }, () => ({ x: r() * W, y: Math.round(4 + r() * H * .2), v: 2 + r() * 4, s: CLOUDS[r() < .5 ? 0 : 1], k: r() < .5 ? 2 : 3 }));
  }
  function draw(dt) {
    T += dt;
    [C.sky1, C.sky2, C.sky3].forEach((c, i) => { cx.fillStyle = c; cx.fillRect(0, Math.floor(H * i * .22), W, Math.ceil(H * .22) + 1); }); cx.fillStyle = C.sky3; cx.fillRect(0, Math.floor(H * .66), W, H);
    A.clouds.forEach(c => { c.x -= c.v * dt; if (c.x < -50) c.x = W + Math.random() * 40; cx.drawImage(c.s, Math.round(c.x), c.y, c.s.width * c.k, c.s.height * c.k); });
    cx.drawImage(L.stand, 0, 0); cx.drawImage(L.crowdA, 0, 0);
    const bw = 28, bx = Math.floor((T * 45) % (W + bw * 2)) - bw, sx = Math.max(0, bx), sw = Math.min(W, bx + bw) - sx;
    if (sw > 0) { cx.fillStyle = C.mid; cx.fillRect(sx, L.gy0, sw, L.gy1 - L.gy0 - 6); cx.drawImage(L.crowdB, sx, 0, sw, H, sx, 0, sw, H); }
    for (let i = 0; i < 3; i++) if (Math.random() < .25) { cx.fillStyle = '#fff'; cx.fillRect(Math.floor(Math.random() * W), L.gy0 + Math.floor(Math.random() * (L.gy1 - L.gy0 - 8)), 1, 1); }
    for (let x = 30; x < W; x += 96) { const wv = Math.floor(T * 4 + x) % 2; cx.fillStyle = C.red; cx.fillRect(x + 1, L.gy0 - 14 + wv, 5, 3); cx.fillStyle = C.white; cx.fillRect(x + 1, L.gy0 - 13 + wv, 5, 1); }
    cx.drawImage(L.track, 0, 0);
    const ph = Math.floor(T / .6) % 8; for (let i = 0; i < 5; i++) { cx.fillStyle = ph < 5 ? (i <= ph ? C.red : C.ink) : (ph < 7 ? '#69db7c' : C.ink); cx.fillRect(L.fx - 10 + i * 5, L.ty0 - 17, 3, 1); }
    A.cars.forEach(c => { c.x += c.v * dt; if (c.x > W + 24) c.x = -24 - Math.random() * 60; const s = car(c.col); cx.drawImage(s, Math.round(c.x), c.y - s.height); });
    const mx = L.fx + 22, my = L.fy - 7, up = Math.floor(T * 5) % 2; cx.drawImage(A.marshal, mx, my);
    cx.fillStyle = C.line; cx.fillRect(mx + 2, my - 4 + up, 1, 4); for (let i = 0; i < 6; i++) { cx.fillStyle = i % 2 ? C.ink : C.white; cx.fillRect(mx + 3 + (i % 3), my - 5 + up + Math.floor(i / 3), 1, 1); }
    A.people.forEach(p => { p.x += p.v * dt; if (p.x > W + 5) p.x = -5; if (p.x < -5) p.x = W + 5; const s = p.spr[Math.floor(T * 6 + p.ph) % 2];
      if (p.v < 0) { cx.save(); cx.translate(Math.round(p.x) + 3, 0); cx.scale(-1, 1); cx.drawImage(s, 0, p.y); cx.restore(); } else cx.drawImage(s, Math.round(p.x), p.y); });
  }
  const onScreen = () => cv && cv.isConnected && cv.getClientRects().length > 0 && !document.hidden;
  function loop(now) { if (!onScreen()) { run = false; return; } requestAnimationFrame(loop); if (now - last < 33) return; const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; draw(dt); }
  function go() { if (STILL) { draw(0); return; } if (!run) { run = true; last = 0; requestAnimationFrame(loop); } }
  function start(el) { cv = el; try { cx = el && el.getContext ? el.getContext('2d') : null; } catch (e) { cx = null; } if (!cx) { cv = null; return; } build(); go(); }
  document.addEventListener('visibilitychange', () => { if (cx && onScreen()) go(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (cx && cv && cv.isConnected) { build(); if (STILL) draw(0); } }, 150); });
  return { start };
})();

// ---------- little game touches: quips, blips, confetti ----------
const QUIPS = { S: ['LEGEND!', 'GOAT!', 'HALL OF FAME'], A: ['GREAT!', 'STRONG!'], B: ['SOLID'], C: ['MEH'], D: ['ROUGH'], F: ['SCRAP!', 'JUNKYARD'], N: ['WHO?', 'NEVER HEARD'] };
let ac = null;
const soundOn = () => store.get('rs-tier-sound') === true;
function blip(f, d) { if (!soundOn()) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = .05; o.connect(g); g.connect(ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + (d || .07)); o.stop(ac.currentTime + (d || .07)); } catch (e) {} }
const tune = notes => notes.forEach((f, i) => setTimeout(() => blip(f, .09), i * 90));
function pop(t, x, y) { if (STILL) return; const q = QUIPS[t] || ['!'], p = document.createElement('div'); p.className = 'tl-pop'; p.textContent = q[Math.floor(Math.random() * q.length)]; p.style.left = Math.max(8, x - 40) + 'px'; p.style.top = Math.max(8, y - 20) + 'px'; document.body.appendChild(p); setTimeout(() => p.remove(), 900); }
function confetti() { if (STILL) return; const c = ['#AD0304', '#ffffff', '#adb5bd', '#FF7F7F', '#343a40']; for (let i = 0; i < 36; i++) { const d = document.createElement('i'); d.className = 'tl-confetti'; d.style.left = (20 + Math.random() * 60) + 'vw'; d.style.background = c[i % c.length]; d.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px'); d.style.animationDelay = (Math.random() * .4) + 's'; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); } }
const CAR_MAP = ['.......cccccccc.........', '.....ccwwwwwwwwcc.......', '....ccwwwwccwwwwwc......', '.cccccccccccccccccccc...', 'ccccccccccccccccccccccy.', 'cccccccccccccccccccccccc', 'cc...ccccccccccc...ccccc', '.c.ttt.ccccccc...ttt.cc.', '...trt...........trt....', '...ttt...........ttt....'];
const CAR_FILL = { c: '#AD0304', w: '#dbe4ee', t: '#212529', r: '#adb5bd', y: '#ffe9a8' };
const carSvg = cls => '<svg class="' + cls + '" viewBox="0 0 24 10" shape-rendering="crispEdges" aria-hidden="true">' + CAR_MAP.map((row, y) => [...row].map((ch, x) => CAR_FILL[ch] ? '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + CAR_FILL[ch] + '"/>' : '').join('')).join('') + '</svg>';
function fonts() { if (document.getElementById('tl-fonts')) return; const l = document.createElement('link'); l.id = 'tl-fonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&family=Silkscreen&display=swap'; document.head.appendChild(l); }

// ---------- state ----------
let host = null, view = null, S = null, timer = null;
// S = { mode: 'today'|'late'|'practice', set, today, tot, picks, sel, started, mine, view: 'play'|'results', next }

function render(el, h) {
  host = el; clearInterval(timer);
  const parts = String(h || '').replace(/^games-?/, '').split('/').filter(Boolean);
  // games-tier-list, games-tier-list/12, games-tier-list/12/reveal, games-tier-list/reveal
  const rest = parts[0] === 'tier-list' ? parts.slice(1) : parts.filter(p => p !== 'tier-list');
  const reveal = rest.includes('reveal');
  const day = rest.find(p => /^\d+$/.test(p));
  if (rest.includes('stats')) { view = host; document.title = 'Tier list stats · RoadStar'; host.innerHTML = '<div class="n-container tl"><h1 class="tl-h1">Tier list stats</h1><p>Tier list stats are in the staff desk now, under the Tier list tab.</p><p><a class="tl-btn tl-btn--red" href="' + (LIVE ? '/desk/tierlist' : '#desk-tierlist') + '">Open the staff desk</a></p></div>'; return; }
  const mineList = rest.includes('mine');
  if (reveal) { view = host; host.innerHTML = '<div class="n-container tl"><p class="tl-load">Loading the tier list…</p></div>'; }
  else {
    fonts();
    host.innerHTML = '<div class="tl-stage"><canvas class="tl-scene" aria-hidden="true"></canvas><div class="tl-view"><div class="n-container tl"><p class="tl-load">LOADING…</p></div></div></div>';
    view = host.querySelector('.tl-view'); Scene.start(host.querySelector('.tl-scene'));
  }
  document.title = (reveal ? 'Tier list reveal' : mineList ? 'My tier lists' : 'Daily Tier List') + ' · RoadStar';
  (reveal ? loadReveal(day) : mineList ? paintMine() : load(day)).then(() => reveal ? null : firstSync()).catch(e => fail(e));
}
let synced = false;
function firstSync() {
  if (synced || !LIVE || !inNow()) return; synced = true;
  syncNow().then(r => { if (host.querySelector('.tl-mylists')) return paintMine(); if (r === 'news' && S && S.mode === 'today' && S.view === 'play') render(host, 'games-tier-list'); else if (S && S.view === 'play' && S.screen === 'title') paint(); }).catch(() => {});
}
function fail(e) { view.innerHTML = '<div class="n-container tl"><div class="tl-msg"><h1 class="tl-h1">The tier list didn’t load</h1><p>' + esc(e && e.message || '') + '</p><a class="tl-btn" href="' + link('/games/tier-list') + '">Try again</a></div></div>'; }

async function load(day) {
  let j;
  if (!LIVE) j = { today: null, set: null, practice: SAMPLE };
  else j = day ? await api('?day=' + encodeURIComponent(day)) : await api('');
  if (day && j.set && j.today && j.set.date === j.today) j = await api('');
  if (j.set && j.set.date === j.today && !day) {
    const mine = store.get('rs-tier-' + j.set.date);
    S = { mode: 'today', set: j.set, today: j.today, picks: {}, sel: null, started: Date.now(), mine, view: mine ? 'results' : 'play', screen: 'title' };
    if (mine) { S.tot = await api('?date=' + j.set.date); S.set = S.tot.set; S.picks = mine.picks; }
    return paint();
  }
  if (j.set && day) {
    const mine = store.get('rs-tier-' + j.set.date);
    S = { mode: 'late', set: j.set, today: j.today, tot: j, picks: mine ? mine.picks : {}, sel: null, started: Date.now(), mine, view: mine ? 'results' : 'play', screen: 'title' };
    return paint();
  }
  // nothing today: the practice list
  const p = j.practice || SAMPLE;
  S = { mode: 'practice', set: p, today: j.today, tot: simulate(p), picks: {}, sel: null, started: Date.now(), mine: null, view: 'play', next: j.next || null, screen: 'title' };
  paint();
}

function paint() { if (S.view === 'results') paintResults(); else if (S.screen === 'title') paintTitle(); else if (S.screen === 'how') paintHow(); else paintPlay(); }

// ---------- title and how-to-play ----------
function dayTag() { return S.mode === 'practice' ? 'PRACTICE' : 'DAY #' + S.set.day + (S.mode === 'late' ? ' · PAST LIST' : ''); }
function paintTitle() {
  view.innerHTML = '<div class="n-container tl"><div class="tl-title tl-panel">' +
    '<img class="tl-logo" src="/brand/roadstar-logo-black.svg" alt="RoadStar">' +
    '<h1 class="tl-bigtitle">DAILY<br>TIER LIST</h1>' +
    '<p class="tl-sub">' + esc(dayTag()) + ' · ' + esc(S.set.theme) + ' · ' + S.set.cars.length + ' CARS</p>' +
    '<p class="tl-tag">Rank ' + (S.mode === 'today' ? 'today’s' : 'these') + ' cars. Find out how niche your taste is.</p>' +
    '<div class="tl-tbtns"><button type="button" class="tl-btn tl-btn--red" id="tl-start"><span class="tl-blink">▶</span> Press start</button><button type="button" class="tl-btn" id="tl-how">How to play</button></div>' +
    '<p class="tl-small tl-tnote">' + (S.mode === 'practice' ? (S.next ? 'Practice list. Day #1 starts ' + esc(fmtDay(S.next)) + '.' : 'Practice list. Daily lists are coming soon.') : S.mode === 'late' ? 'A past list: your picks won’t count toward the results.' : 'A new list every day at midnight Central.') + '</p>' +
    '<div class="tl-lastcard" id="tl-lastcard" hidden></div>' +
    profLine() +
    (playedDates().length ? '<p class="tl-small tl-tnote"><a href="' + link('/games/tier-list/mine') + '">My lists</a></p>' : '') +
  '</div></div>';
  lastCard();
  host.querySelector('#tl-start').onclick = () => { tune([523, 659, 784]); startPlay(); };
  host.querySelector('#tl-how').onclick = () => { blip(440); S.screen = 'how'; S.back = 'title'; paint(); };
  host.querySelector('#tl-start').focus({ preventScroll: true });
}
function startPlay() { if (S.screen === 'title') S.started = Date.now(); S.screen = 'play'; paint(); window.scrollTo(0, 0); }
function paintHow() {
  view.innerHTML = '<div class="n-container tl"><div class="tl-how tl-panel"><h2 class="tl-h2">How to play</h2><div class="tl-steps">' +
    '<div class="tl-step"><div class="n">1</div><p>Tap a car to pick it up.</p></div>' +
    '<div class="tl-step"><div class="n">2</div><p>Tap a tier to park it. S is the best, F the worst.</p><div class="tl-demo">' + TIERS.map(t => '<i class="tl-' + t + '">' + t + '</i>').join('') + '</div></div>' +
    '<div class="tl-step"><div class="n">3</div><p>Lock in to see your Niche Score.</p></div></div>' +
    '<p class="tl-note">Never heard of a car? Park it in ??? and it won’t count. The further your list is from everyone else’s, the higher your score. A new list comes every day at midnight Central.</p>' +
    '<div class="tl-actions"><button type="button" class="tl-btn tl-btn--red" id="tl-go">▶ ' + (S.back === 'play' ? 'Back to my list' : 'Start') + '</button>' + (S.back === 'play' ? '' : '<button type="button" class="tl-btn" id="tl-back">Back</button>') + '</div></div></div>';
  host.querySelector('#tl-go').onclick = () => { tune([523, 659, 784]); if (S.back === 'play') { S.screen = 'play'; paint(); } else startPlay(); };
  const b = host.querySelector('#tl-back'); if (b) b.onclick = () => { blip(330); S.screen = 'title'; paint(); };
}

// ---------- playing ----------
const pic = c => c.img ? '<img src="' + esc(c.img) + '" alt="" width="1280" height="720" draggable="false" loading="lazy" decoding="async">' : '<span class="tl-noimg"></span>';
const chip = c => '<button type="button" class="tl-chip' + (S.sel === c.id ? ' sel' : '') + (S.just === c.id ? ' tl-in' : '') + '" draggable="true" data-car="' + esc(c.id) + '" aria-pressed="' + (S.sel === c.id) + '" aria-label="' + esc(c.n) + '" title="' + esc(c.n + ' · ' + c.y) + '">' + pic(c) + '<b>' + esc(c.s || c.n) + '</b></button>';
const credit = c => c.by ? 'Photo: ' + esc(c.by) + (c.lic ? ', ' + esc(c.lic) : '') + ', via Wikimedia Commons' : '';
function pills(onTime) {
  if (S.mode === 'practice') return '<span class="tl-pill tl-pill--red">Practice</span><span class="tl-pill">' + S.set.cars.length + ' cars</span><span class="tl-pill">' + (S.next ? 'Day #1 starts ' + esc(fmtDay(S.next)) : 'Daily lists coming soon') + '</span>';
  return '<span class="tl-pill tl-pill--red">Day #' + S.set.day + '</span><span class="tl-pill">' + S.set.cars.length + ' cars</span><span class="tl-pill">' + (S.mode === 'late' ? (onTime ? 'Past list: final results' : 'Past list: your picks won’t count') : 'New list at midnight Central') + '</span>';
}
const fmtDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
function paintPlay() {
  const rows = [...TIERS, NEVER];
  // the board is on the left; the picked car, the cars still to place and Lock in sit beside it on the right
  const n = S.set.cars.length;
  view.innerHTML = '<div class="n-container tl tl--play" style="--r3:' + Math.ceil(n / 3) + ';--r2:' + Math.ceil(n / 2) + '">' +
    '<div class="tl-hud"><span class="tl-hc tl-hc--red">' + esc(dayTag()) + '</span><span class="tl-hc tl-hc--theme">' + esc(S.set.theme) + '</span><span class="tl-meter" aria-hidden="true"><i id="tl-meter"></i></span><span class="tl-hc" id="tl-count2"></span>' +
      '<button type="button" class="tl-hc tl-hbtn" id="tl-help" aria-label="How to play">?<span class="tl-long">&nbsp;How to play</span></button><button type="button" class="tl-hc tl-hbtn" id="tl-snd" aria-pressed="' + soundOn() + '">Sound: ' + (soundOn() ? 'on' : 'off') + '</button></div>' +
    '<div class="tl-play"><div class="tl-board" id="tl-board">' + rows.map(t => '<div class="tl-row' + (t === NEVER ? ' tl-row--never' : '') + '" data-tier="' + t + '" tabindex="0" role="button" aria-label="' + (t === NEVER ? 'Never heard of it' : 'Tier ' + t) + '"><div class="tl-lab tl-' + t + '">' + (t === NEVER ? '???<small>Never heard of it</small>' : t) + '</div><div class="tl-drop"></div></div>').join('') + '</div>' +
    '<div class="tl-side">' +
    '<div class="tl-hint tl-panel" id="tl-hint" aria-live="polite"></div>' +
    '<div class="tl-pool" id="tl-pool" aria-label="Cars still to place"></div>' +
    '<div class="tl-actions"><button type="button" class="tl-btn tl-btn--red" id="tl-lock" disabled>Lock in</button><span class="tl-left" id="tl-left"></span><span class="tl-error" id="tl-err" role="alert"></span></div></div></div>' +
    '<p class="tl-small tl-credits">' + S.set.cars.filter(c => c.by).map(c => esc(c.n) + ': ' + esc(c.by) + ', ' + esc(c.lic)).join(' · ') + (S.set.cars.some(c => c.by) ? '. Photos via Wikimedia Commons, cropped.' : '') + '</p>' +
    '</div>' +
    '<dialog class="tl-dialog" id="tl-confirm"><h2 class="tl-h2">Lock in your list?</h2><p>' + (S.mode === 'today' ? 'A locked list can’t change. You’ll see your Niche Score and how everyone else ranked these cars.' : 'This list won’t count toward the results, but you’ll see how you compare.') + '</p><div class="tl-actions"><button type="button" class="tl-btn tl-btn--red" id="tl-yes">Lock it in</button><button type="button" class="tl-btn" id="tl-no">Keep ranking</button></div></dialog>';
  drawBoard(); bindPlay();
}
function drawBoard() {
  host.querySelectorAll('.tl-row').forEach(r => { r.querySelector('.tl-drop').innerHTML = S.set.cars.filter(c => S.picks[c.id] === r.dataset.tier).map(chip).join(''); });
  host.querySelector('#tl-pool').innerHTML = S.set.cars.filter(c => !S.picks[c.id]).map(chip).join('');
  const left = S.set.cars.filter(c => !S.picks[c.id]).length;
  host.querySelector('#tl-lock').disabled = left > 0;
  host.querySelector('#tl-left').textContent = left ? left + ' to park' : 'Ready! Lock it in';
  const n = S.set.cars.length - left; host.querySelector('#tl-count2').textContent = n + '/' + S.set.cars.length; host.querySelector('#tl-meter').style.width = (100 * n / S.set.cars.length) + '%';
  S.just = null;
  const c = S.sel && S.set.cars.find(x => x.id === S.sel);
  host.querySelector('#tl-hint').innerHTML = c
    ? '<div class="tl-hl">' + (c.img ? '<img src="' + esc(c.img) + '" alt="">' : '') + '<div><b>' + esc(c.n) + '</b><span class="tl-y">' + esc(c.y) + '</span><span>' + esc(c.f) + '</span><span class="tl-cred">' + credit(c) + '</span><span class="tl-next">Now tap a tier, or drag it there</span></div></div>'
    : '<div><b>Pick a car</b><span>Tap a car, then tap a tier to park it.<span class="tl-long"> On a computer you can drag cars too. Cars can move until you lock in.</span></span></div>';
}
function place(t, ev) {
  if (!S.sel) return; const id = S.sel;
  if (t) { S.picks[id] = t; blip({ S: 880, A: 784, B: 659, C: 523, D: 440, F: 330, N: 262 }[t]); } else { delete S.picks[id]; blip(220); }
  S.sel = null; S.just = id; drawBoard();
  const row = t && host.querySelector('.tl-row[data-tier="' + t + '"]');
  if (row) { const r = row.getBoundingClientRect(); pop(t, ev && ev.clientX ? ev.clientX : r.left + 90, ev && ev.clientY ? ev.clientY : r.top + 30); row.classList.add('tl-flash'); setTimeout(() => row.classList.remove('tl-flash'), 320); }
}
let dragId = null;
function bindPlay() {
  const root = host.querySelector('.tl');
  root.addEventListener('click', e => {
    const ch = e.target.closest('.tl-chip');
    if (e.target.closest('.tl-hud')) return;
    if (ch) { e.stopPropagation(); S.sel = S.sel === ch.dataset.car ? null : ch.dataset.car; blip(S.sel ? 600 : 300, .04); drawBoard(); const again = S.sel && host.querySelector('.tl-chip[data-car="' + CSS.escape(S.sel) + '"]'); if (again) again.focus(); return; }
    const row = e.target.closest('.tl-row'); if (row) { place(row.dataset.tier, e); return; }
    if (e.target.closest('#tl-pool')) place(null);
  });
  root.addEventListener('keydown', e => { const row = e.target.closest('.tl-row'); if (row && e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); place(row.dataset.tier); } });
  root.addEventListener('dragstart', e => { const ch = e.target.closest('.tl-chip'); if (!ch) return; dragId = ch.dataset.car; e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; });
  root.addEventListener('dragover', e => { const z = e.target.closest('.tl-row,#tl-pool'); if (!z || !dragId) return; e.preventDefault(); root.querySelectorAll('.tl-target').forEach(x => x !== z && x.classList.remove('tl-target')); z.classList.add('tl-target'); });
  root.addEventListener('drop', e => { const z = e.target.closest('.tl-row,#tl-pool'); if (!z || !dragId) return; e.preventDefault(); S.sel = dragId; dragId = null; place(z.dataset.tier || null, e); });
  root.addEventListener('dragend', () => { dragId = null; root.querySelectorAll('.tl-target').forEach(x => x.classList.remove('tl-target')); });
  host.querySelector('#tl-help').onclick = () => { blip(440); S.screen = 'how'; S.back = 'play'; paint(); window.scrollTo(0, 0); };
  host.querySelector('#tl-snd').onclick = e => { store.set('rs-tier-sound', !soundOn()); e.currentTarget.textContent = 'Sound: ' + (soundOn() ? 'on' : 'off'); e.currentTarget.setAttribute('aria-pressed', soundOn()); tune([523, 784]); };
  const dlg = host.querySelector('#tl-confirm');
  host.querySelector('#tl-lock').onclick = () => { if (dlg.showModal) dlg.showModal(); else lockIn(); };
  host.querySelector('#tl-no').onclick = () => dlg.close();
  host.querySelector('#tl-yes').onclick = () => { dlg.close(); lockIn(); };
}
async function lockIn() {
  const err = host.querySelector('#tl-err'), btn = host.querySelector('#tl-lock');
  err.textContent = '';
  if (S.mode !== 'today') { S.mine = { picks: Object.assign({}, S.picks), counted: false, bin: -1, late: S.mode === 'late', place: S.mode === 'practice' ? S.tot.players + 1 : 0 }; if (S.mode === 'late') store.set('rs-tier-' + S.set.date, S.mine); S.view = 'results'; S.fresh = true; paint(); window.scrollTo(0, 0); return; }
  btn.disabled = true; btn.textContent = 'Locking in…';
  try {
    const j = await api('', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ date: S.set.date, player: playerId(), picks: S.picks, took: Date.now() - S.started }) });
    S.mine = { picks: j.picks, counted: j.counted, bin: j.bin, place: j.place || 0 };
    store.set('rs-tier-' + S.set.date, S.mine);
    const days = store.get('rs-tier-days') || []; if (!days.includes(S.set.date)) { days.push(S.set.date); store.set('rs-tier-days', days.slice(-400)); }
    S.picks = j.picks; S.set = j.set; S.tot = j; S.view = 'results'; S.fresh = true; paint(); window.scrollTo(0, 0);
  } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = 'Lock in'; }
}

// ---------- a player's own history (kept in this browser only) ----------
// rs-tier-<date> holds the locked list, plus: first (score when locked in), last (score when last looked at),
// final (score after the day closed), and the day's number and theme for My lists.
const keyOf = d => 'rs-tier-' + d;
function playedDates() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const m = /^rs-tier-(\d{4}-\d{2}-\d{2})$/.exec(localStorage.key(i) || ''); if (m) out.push(m[1]); } } catch (e) {}
  return out.sort().reverse();
}
const snap = (r, players) => ({ score: r.score, label: r.label, fixed: !!r.fixed, players, at: Date.now() });
function saveMine(date, patch) { const m = store.get(keyOf(date)); if (m && m.picks) { Object.assign(m, patch); store.set(keyOf(date), m); syncSoon(); } return m; }
// The final score for a past day: from this browser if it's saved, otherwise worked out once from the day's results.
async function finalFor(date) {
  const m = store.get(keyOf(date)); if (!m || !m.picks) return null;
  if (m.final && m.day) return m;
  const j = await api('?date=' + date);
  const got = { day: j.set.day, theme: j.set.theme };
  if (j.final) got.final = snap(scoreOf(j.set, j, m), j.players);
  return saveMine(date, got) || Object.assign(m, got);
}
const shortDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
// "Locked in at 62, now 71", under today's score
function thenNow(r, players, fresh) {
  const m = S.mine, now = snap(r, players);
  const prev = m.last || null, first = m.first || null;
  if (fresh) m.first = now;
  m.last = now; m.day = S.set.day; m.theme = S.set.theme;
  saveMine(S.set.date, { first: m.first, last: m.last, day: m.day, theme: m.theme });
  const again = '<button type="button" class="tl-btn" id="tl-recheck">Check again</button>';
  const wrap = (big, note) => '<section class="tl-blk tl-then" id="tl-then"><h2 class="tl-h2">Then and now</h2>' + big + '<p class="tl-small" aria-live="polite">' + note + '</p><div class="tl-actions">' + again + '<a class="tl-btn" href="' + link('/games/tier-list/mine') + '">My lists</a></div></section>';
  const base = first || prev;
  if (fresh || !base) return wrap('', 'You ' + (fresh ? 'locked in at' : 'are at') + ' <b>' + r.score + '</b>. Your score moves as more people play. Come back to this page today' + (inNow() ? '' : ', in this browser,') + ' to see where it goes. It’s final at midnight Central.');
  const d = r.score - base.score, more = Math.max(0, players - base.players);
  const cell = (k, v, l) => '<div><span class="k">' + k + '</span><b>' + v + '</b><span class="l">' + esc(l) + '</span></div>';
  const big = '<div class="tl-tn">' + cell(first ? 'Locked in at' : 'Last time', base.score, base.label) + '<i aria-hidden="true">▶</i>' + cell('Now', r.score, r.label) + '</div>';
  let note = (more ? '<b>' + more.toLocaleString() + '</b> more ' + (more === 1 ? 'person has' : 'people have') + ' played since. ' : 'Nobody else has played since. ')
    + (d > 0 ? 'You’re <b>' + d + '</b> nichier than you were.' : d < 0 ? 'You’re <b>' + -d + '</b> closer to the crowd than you were.' : 'Your score hasn’t moved.');
  if (d && base.fixed && !r.fixed) note += ' Your first score came before there were enough players to rank you, so a jump is normal.';
  if (first && prev && prev.score !== first.score && prev.score !== r.score) note += ' Last time you looked: ' + prev.score + '.';
  return wrap(big, note);
}
async function recheck() {
  const b = host.querySelector('#tl-recheck'); if (b) { b.disabled = true; b.textContent = 'Checking…'; }
  try {
    const j = await api('?date=' + S.set.date);
    if (j.today !== S.set.date) return go('/games/tier-list/' + S.set.day); // midnight has passed: show the final results
    S.tot = j; S.set = j.set; paint();
    const t = host.querySelector('#tl-then'); if (t) t.scrollIntoView({ block: 'center' });
  } catch (e) { if (b) { b.disabled = false; b.textContent = 'Try again'; } }
}
// The last list they played before today, on the title screen
async function lastCard() {
  const el = host.querySelector('#tl-lastcard'); if (!el || !S.today) return;
  const d = playedDates().find(x => x < S.today); if (!d) return;
  let m = null; try { m = await finalFor(d); } catch (e) {}
  if (!m || !m.final || !el.isConnected) return;
  const yest = d === shiftDate(S.today, -1);
  el.innerHTML = '<span class="k">' + (yest ? 'Yesterday’s final score' : 'Your last list') + ' · ' + esc(m.theme) + '</span><b>' + m.final.score + '</b><span class="l">' + esc(m.final.label) + '</span>' +
    (m.first && m.first.score !== m.final.score ? '<span class="s">You locked in at ' + m.first.score + '</span>' : '') +
    '<a href="' + link('/games/tier-list/' + m.day) + '">See the final results</a>';
  el.hidden = false;
}
// My lists: every day played in this browser
async function paintMine() {
  const dates = playedDates();
  view.innerHTML = '<div class="n-container tl"><div class="tl-blk tl-mylists"><h1 class="tl-h1">My lists</h1><div id="tl-mine"><p class="tl-small">Loading…</p></div>' +
    (inNow() ? '' : '<p class="tl-small">Your lists are saved in this browser only. Clearing it, or playing on another device, starts a new history.</p>') +
    '<div class="tl-actions"><a class="tl-btn tl-btn--red" href="' + link('/games/tier-list') + '">Today’s list</a></div></div>' + (LIVE ? profSettings() : '') + '</div>';
  const box = host.querySelector('#tl-mine');
  if (!dates.length) { box.innerHTML = '<p class="tl-small">You haven’t locked in a daily list yet. Once you do, it shows up here with your score.</p>'; return; }
  const today = (await api('')).today, rows = {};
  const need = dates.slice(0, 60);
  for (let i = 0; i < need.length; i += 4) await Promise.all(need.slice(i, i + 4).map(async d => { try { rows[d] = d < today ? await finalFor(d) : store.get(keyOf(d)); } catch (e) { rows[d] = store.get(keyOf(d)); } }));
  if (!box.isConnected) return;
  const all = need.map(d => ({ d, m: rows[d] || {} })), done = all.filter(x => x.m.final), top = done.length ? done.reduce((a, b) => b.m.final.score > a.m.final.score ? b : a) : null;
  const n = streak(today), stat = (k, v) => '<div class="tl-take"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>';
  box.innerHTML = '<div class="tl-statgrid">' + stat('Lists played', dates.length.toLocaleString()) + stat('Streak', n + ' day' + (n === 1 ? '' : 's')) +
      stat('Average final score', done.length ? Math.round(done.reduce((a, x) => a + x.m.final.score, 0) / done.length) : '—') + '</div>' +
    (top ? '<p class="tl-small">Your nichest day: <b>' + esc(top.m.theme) + '</b>, with ' + top.m.final.score + '.</p>' : '') +
    '<div class="tl-hist2">' + all.map(({ d, m }) => {
      const live = d >= today, sc = live ? m.last : m.final;
      const note = live ? 'Not final until midnight Central' : m.late ? 'Played late' : !sc ? 'Final score isn’t ready yet' : m.first && m.first.score !== sc.score ? 'Locked in at ' + m.first.score : '';
      return '<a href="' + link(live ? '/games/tier-list' : '/games/tier-list/' + (m.day || '')) + '"><span class="t"><b>' + esc(m.theme || 'Daily list') + '</b><small>' + (m.day ? 'Day #' + m.day + ' · ' : '') + esc(shortDay(d)) + (note ? ' · ' + note : '') + '</small></span><span class="n">' + (sc ? sc.score : '—') + '<small>' + (sc ? esc(sc.label) : '') + '</small></span></a>';
    }).join('') + '</div>';
}

// ---------- profiles: a username and an email, so lists outlive this browser ----------
// The server part is api/_lib/players.js. Sign-in is a 6-digit code by email; there is no password.
const PKEY = 'rs-tier-profile', ASKS = 3; // the pop-up stops after this many "Not now"s; the panel stays
const setP = p => { store.set(PKEY, p); document.dispatchEvent(new CustomEvent('rs-profile')); };
const prof = () => { const p = store.get(PKEY); return p && p.username ? p : null; };
const inNow = () => { const p = prof(); return p && !p.out ? p : null; };
const notSaved = 'Right now your lists are saved only in this browser. If it gets cleared, or you switch phones, they’ll be gone.';
async function acct(action, body) {
  const r = await fetch('/api/tier?account=' + action, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body || {}) });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j.error || 'That didn’t work. Try again in a minute.'); e.code = j.code; throw e; }
  return j;
}
function myNotes() {
  const out = {}; for (const d of playedDates().slice(0, 60)) { const m = store.get(keyOf(d)); if (m && m.picks && !m.late && (m.first || m.last || m.final)) out[d] = { first: m.first, last: m.last, final: m.final }; } return out;
}
function forgetLocal() { try { playedDates().forEach(d => localStorage.removeItem(keyOf(d))); ['rs-tier-days', 'rs-tier-player'].forEach(k => localStorage.removeItem(k)); } catch (e) {} }
const samePicks = (a, b) => a && b && Object.keys(b).every(k => a[k] === b[k]);
// Bring the profile's saved lists into this browser. True if today's list arrived from another device.
function takeIn(j) {
  if (j.otherPlayer) forgetLocal(); // this browser's old lists belong to a different profile
  const was = prof(), now = { username: j.profile.username, updates: j.profile.updates };
  if (!was || was.out || was.username !== now.username || was.updates !== now.updates) setP(now);
  const days = new Set(store.get('rs-tier-days') || []); let news = false;
  (j.lists || []).forEach(l => {
    const m = store.get(keyOf(l.date)), same = m && !m.late && samePicks(m.picks, l.picks);
    const n = { picks: l.picks, counted: l.counted, bin: l.bin, place: l.place, day: l.day || (same && m.day) || 0, theme: l.theme || (same && m.theme) || '' };
    ['first', 'last', 'final'].forEach(k => { const v = (k === 'last' && same && m.last) || l[k] || (same && m[k]); if (v) n[k] = v; });
    if (!same && S && l.date === S.today) news = true;
    store.set(keyOf(l.date), n); days.add(l.date);
  });
  store.set('rs-tier-days', [...days].sort().slice(-400));
  return news;
}
let syncT = null, sent = '';
async function syncNow() {
  if (!LIVE || !inNow()) return null;
  const j = await acct('sync', { player: playerId(), notes: myNotes() });
  if (!j.signedIn || j.needUsername) { if (prof()) setP(Object.assign(prof(), { out: true })); return null; }
  return takeIn(j) ? 'news' : 'ok';
}
function syncSoon() { if (!LIVE || !inNow()) return; clearTimeout(syncT); syncT = setTimeout(() => { const k = JSON.stringify(myNotes()); if (k === sent) return; sent = k; syncNow().catch(() => {}); }, 1500); }

// A line for the title screen and My lists
function profLine() {
  if (!LIVE) return '';
  const p = prof();
  if (p && !p.out) return '<p class="tl-small tl-who">Playing as <b>' + esc(p.username) + '</b>. Your lists are saved to your profile.</p>';
  return '<p class="tl-small tl-who">' + (p ? 'You’re signed out. ' : 'Have a profile? ') + '<button type="button" class="tl-linkbtn" data-prof="in">Sign in</button></p>';
}
// The panel under today's results and on My lists
function profPanel() {
  if (!LIVE || inNow()) return '';
  const back = prof();
  return '<section class="tl-blk tl-savep"><h2 class="tl-h2">' + (back ? 'You’re signed out' : 'Keep your history') + '</h2><p class="tl-small">' + (back ? 'Sign in to keep saving your lists to your profile, ' + esc(back.username) + '.' : notSaved + ' A free profile keeps every list, score and streak, plus reports you save from our car tools.') + '</p>' +
    '<div class="tl-actions">' + (back ? '' : '<button type="button" class="tl-btn tl-btn--red" data-prof="new">Make a profile</button>') + '<button type="button" class="tl-btn" data-prof="in">Sign in</button></div></section>';
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-prof]'); if (b && host && host.contains(b)) openProfile(b.dataset.prof); });
// After locking in: ask, but not over the score animation, and not for ever
function askLater() {
  if (!LIVE || inNow() || (store.get('rs-tier-asks') || 0) >= ASKS) return;
  const at = S; setTimeout(() => { if (S === at && S.view === 'results' && !document.querySelector('dialog[open]')) openProfile(prof() ? 'in' : 'new', true); }, STILL ? 600 : 3600);
}
const LEGAL = 'By making a profile you confirm you’re 13 or older and agree to RoadStar’s <a href="/terms" target="_blank" rel="noopener">Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a>.';
const UPD = 'Updates from RoadStar: news about the site, the company, and ways to get involved'; // the exact wording in api/_lib/consent.js
// opts: lead (why we're asking), then (what to do once they're signed in)
function openProfile(step, asked, opts) {
  opts = opts || {};
  const game = !!(host && host.isConnected && host.getClientRects().length), stage = game ? host.querySelector('.tl-stage') : null;
  const old = document.getElementById('tl-prof'); if (old) old.remove();
  const dlg = document.createElement('dialog'); dlg.id = 'tl-prof'; dlg.className = 'tl-dialog tl-prof' + (stage ? '' : ' tl-prof--site'); dlg.setAttribute('aria-labelledby', 'tl-proft');
  (stage || document.body).appendChild(dlg);
  const f = { username: '', email: '', updates: false }; let done = false;
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { if (asked && !done) store.set('rs-tier-asks', (store.get('rs-tier-asks') || 0) + 1); dlg.remove(); });
  const row = (label, input, hint) => '<label class="tl-field"><span>' + label + '</span>' + input + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const userIn = () => row('Username', '<input name="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="20" required value="' + esc(f.username) + '">', '3 to 20 letters, numbers or underscores');
  const mailIn = () => row('Email', '<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" required value="' + esc(f.email) + '">', 'We’ll send a 6-digit code. No password needed.');
  const updIn = () => '<label class="tl-check"><input type="checkbox" name="updates"' + (f.updates ? ' checked' : '') + '><span>Email me too. ' + UPD + '. Unsubscribe any time. <em>(Optional)</em></span></label>';
  function show(st, msg) {
    step = st;
    const V = {
      new: [opts.lead ? 'Make a free profile' : game ? 'Save your history?' : 'Make your RoadStar profile', (opts.lead ? '<p>' + opts.lead + '</p>' : game ? '<p>' + notSaved + '</p>' : '') + '<p>One free profile keeps your Daily Tier List history and streak, and reports you save from our car tools.</p>' + userIn() + mailIn() + updIn() + '<p class="tl-fine">' + LEGAL + '</p>', 'Email me a code', asked ? 'Not now' : 'Close', '<button type="button" class="tl-linkbtn" data-go="in">I already have a profile</button>'],
      in: ['Sign in', '<p>Use the email from your profile.</p>' + mailIn(), 'Email me a code', asked ? 'Not now' : 'Close', '<button type="button" class="tl-linkbtn" data-go="new">Make a new profile</button>'],
      code: ['Check your email', '<p>We sent a 6-digit code to <b>' + esc(f.email) + '</b>. It can take a minute. Check your spam folder too.</p>' + row('Code', '<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required>'), game ? 'Save my history' : 'Sign in', 'Close', '<button type="button" class="tl-linkbtn" data-go="resend">Send a new code</button> <button type="button" class="tl-linkbtn" data-go="back">Change email</button>'],
      name: ['Pick a username', '<p>You’re signed in. Choose the name for your profile.</p>' + userIn() + updIn() + '<p class="tl-fine">' + LEGAL + '</p>', 'Make my profile', 'Close', '']
    }[st];
    dlg.innerHTML = '<form novalidate><h2 class="tl-h2" id="tl-proft">' + V[0] + '</h2>' + V[1] + '<p class="tl-error" role="alert">' + esc(msg || '') + '</p><div class="tl-actions"><button type="submit" class="tl-btn tl-btn--red">' + V[2] + '</button><button type="button" class="tl-btn" data-go="close">' + V[3] + '</button></div><div class="tl-alt">' + V[4] + '</div></form>';
    const first = dlg.querySelector('input'); if (first) first.focus({ preventScroll: true });
    dlg.scrollTop = 0;
  }
  const flow = { made: true };
  function read() { const g = n => dlg.querySelector('[name=' + n + ']'); ['username', 'email'].forEach(n => { if (g(n)) f[n] = g(n).value.trim(); }); if (g('updates')) f.updates = g('updates').checked; }
  function finish(j) {
    done = true; const hadToday = takeIn(j), p = j.profile;
    if (window.RS_AUTH) window.RS_AUTH.refresh().catch(() => {});
    if (opts.then) { close(); opts.then(j); return; }
    dlg.innerHTML = '<div><h2 class="tl-h2" id="tl-proft">' + (j.made ? 'You’re in, ' : 'Welcome back, ') + esc(p.username) + '</h2><p>' + (j.lists.length ? j.lists.length + (j.lists.length === 1 ? ' tier list is' : ' tier lists are') + ' saved to your profile.' : 'Your profile is ready.') + ' Sign in with your email on any device to see everything you save.</p><div class="tl-actions"><button type="button" class="tl-btn tl-btn--red" data-go="close">Done</button></div></div>';
    dlg.addEventListener('close', () => { if (!game) return; if (rowsUp()) return; if (S && (S.view === 'results' || hadToday)) render(host, S.mode === 'late' ? 'games-tier-list/' + S.set.day : 'games-tier-list'); else if (S) paint(); }, { once: true });
    const b = dlg.querySelector('button'); b.focus({ preventScroll: true });
  }
  const rowsUp = () => { if (host && host.querySelector('.tl-mylists')) { paintMine().catch(() => {}); return true; } return false; };
  async function send() { await acct('code', flow.made ? { email: f.email, username: f.username } : { email: f.email }); show('code'); }
  dlg.addEventListener('click', async e => {
    const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go; read();
    if (g === 'close') return close();
    if (g === 'in' || g === 'new') return show(g);
    if (g === 'back') return show(flow.made ? 'new' : 'in');
    if (g === 'resend') { b.disabled = true; try { await send(); dlg.querySelector('.tl-error').textContent = 'New code sent.'; } catch (x) { b.disabled = false; dlg.querySelector('.tl-error').textContent = x.message; } }
  });
  dlg.addEventListener('submit', async e => {
    e.preventDefault(); read(); const err = dlg.querySelector('.tl-error'), btn = dlg.querySelector('[type=submit]'), was = btn.textContent, codeV = (dlg.querySelector('[name=code]') || {}).value;
    err.textContent = '';
    if ((step === 'new' || step === 'name') && !/^[A-Za-z0-9_]{3,20}$/.test(f.username)) { err.textContent = 'Usernames are 3 to 20 letters, numbers or underscores.'; return; }
    if ((step === 'new' || step === 'in') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) { err.textContent = 'Enter a valid email address.'; return; }
    btn.disabled = true; btn.textContent = 'One moment…';
    try {
      if (step === 'new' || step === 'in') { flow.made = step === 'new'; await send(); return; }
      const base = { player: playerId(), notes: myNotes() };
      const j = step === 'code' ? await acct('verify', Object.assign(base, { email: f.email, code: codeV }, flow.made ? { username: f.username, updates: f.updates } : {})) : await acct('profile', Object.assign(base, { username: f.username, updates: f.updates }));
      if (j.needUsername) return show('name', j.error);
      finish(j);
    } catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = was; }
  });
  show(step); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  // already signed in (staff, for example)? No code needed: pick a username, or carry on.
  const A = window.RS_AUTH && window.RS_AUTH.now && window.RS_AUTH.now();
  if (A && A.signedIn) acct('sync', { player: playerId(), notes: myNotes() }).then(j => { if (!dlg.isConnected) return; if (j.needUsername) show('name'); else if (j.signedIn) finish(j); }).catch(() => {});
}
// On My lists: a link to the profile page, or the offer to make one
function profSettings() {
  const p = inNow(); if (!p) return profPanel();
  return '<section class="tl-blk tl-pset"><h2 class="tl-h2">Your profile</h2><p class="tl-small">Playing as <b>' + esc(p.username) + '</b>. Your saved car reports and settings are on your profile page.</p><div class="tl-actions"><a class="tl-btn" href="/me">Open my profile</a></div></section>';
}
// What the rest of the site uses (js/profile.js)
const profileApi = {
  current: inNow, last: prof, call: acct, open: openProfile, sync: syncNow,
  async signOut() { await syncNow().catch(() => {}); await acct('signout'); forgetLocal(); S = null; setP(null); if (window.RS_AUTH) window.RS_AUTH.refresh().catch(() => {}); },
  async remove() { await acct('delete'); forgetLocal(); S = null; setP(null); if (window.RS_AUTH) window.RS_AUTH.refresh().catch(() => {}); },
  async updates(on) { const j = await acct('updates', { on }); setP(Object.assign(prof(), { updates: j.updates })); return j.updates; },
  signedOut() { if (prof()) setP(Object.assign(prof(), { out: true })); },
  // the player's lists as this browser knows them, newest first
  lists: () => playedDates().map(d => { const m = store.get(keyOf(d)) || {}, sc = m.final || m.last || m.first || null; return { date: d, day: m.day || 0, theme: m.theme || '', score: sc && sc.score, label: sc && sc.label, final: !!m.final, late: !!m.late }; }),
  streak: today => streak(today)
};

// ---------- results ----------
function scoreOf(set = S.set, tot = S.tot, mine = S.mine) {
  const counted = !!(mine && mine.counted);
  const minus = counted ? mine.picks : null;
  const others = Math.max(0, tot.players - (counted ? 1 : 0));
  const cr = crowd(set.cars, tot.counts, tot.prior || {}, others, set.rs || {}, minus);
  const raw = rawScore(mine.picks, cr);
  let ownBin = -1;
  if (counted) ownBin = tot.final ? binOf(rawScore(mine.picks, crowd(set.cars, tot.counts, tot.prior || {}, tot.players, set.rs || {}, null))) : mine.bin;
  const ns = nicheScore(raw, tot.hist, others, ownBin);
  return { cr, raw, others, score: ns.score, fixed: ns.fixed, label: labelOf(ns.score) };
}
function streak(on) {
  const days = (store.get('rs-tier-days') || []).slice().sort(); if (!days.length) return 0;
  let n = 0, d = on || (S && S.today) || days[days.length - 1];
  if (!days.includes(d)) d = shiftDate(d, -1);
  while (days.includes(d)) { n++; d = shiftDate(d, -1); }
  return n;
}
function paintResults() {
  const set = S.set, tot = S.tot, picks = S.mine.picks, r = scoreOf(), cr = r.cr;
  const ranked = set.cars.filter(c => picks[c.id] && picks[c.id] !== NEVER).map(c => ({ c, t: picks[c.id], d: Math.abs(VAL[picks[c.id]] - cr[c.id].mean) / Math.max(cr[c.id].sd, FLOOR) }));
  const share = (c, t) => { const cn = tot.counts[c.id] || {}; const m = S.mine.counted ? 1 : 0; const real = realTotal(cn) - m; return real > 0 ? pct(Math.max(0, (cn[t] || 0) - (S.mine.counted && picks[c.id] === t ? 1 : 0)), real) : null; };
  const hot = ranked.length ? ranked.reduce((a, b) => b.d > a.d ? b : a) : null;
  const cool = ranked.length ? ranked.reduce((a, b) => b.d < a.d ? b : a) : null;
  const fresh = !!S.fresh, onTime = S.mode === 'today' || (S.mode === 'late' && !S.mine.late), alone = r.others === 0;
  const status = S.mode === 'practice' ? 'Practice: scored against a made-up crowd'
    : !onTime ? (tot.final ? 'Played late: compared with the final results' : 'Played late: not counted')
    : tot.final ? 'Final score' : r.fixed ? 'Early score: it becomes a ranking against everyone once ' + EARLY_UNDER + ' other people have played' : 'Early score: settles as more people play, final at midnight Central';
  const players = S.mode === 'practice' ? tot.players : tot.players;
  // histogram
  const maxBin = Math.max(20, tot.hist.reduce((m, n, i) => n ? i : m, 0) + 2);
  const hb = tot.hist.slice(0, maxBin), top = Math.max(1, ...hb), myBin = binOf(r.raw);
  const listOf = (get, withNever) => [...TIERS, ...(withNever ? [NEVER] : [])].map(t => { const names = set.cars.filter(c => get(c) === t).map(c => esc(c.s || c.n)).join(', '); return '<div class="tl-mini"><div class="tl-lab tl-' + t + '">' + (t === NEVER ? 'Never' : t) + '</div><div>' + (names || '<span class="tl-small">—</span>') + '</div></div>'; }).join('');
  const hasN = set.cars.some(c => picks[c.id] === NEVER);
  const rsMine = set.rsMine !== false, seedName = rsMine ? 'RoadStar’s' : 'our starter';
  const both = set.cars.filter(c => picks[c.id] && picks[c.id] !== NEVER && set.rs && set.rs[c.id]);
  const agree = both.length ? Math.round(100 - both.reduce((a, c) => a + Math.abs(VAL[picks[c.id]] - VAL[set.rs[c.id]]), 0) / both.length / 5 * 100) : 0;
  const same = both.filter(c => picks[c.id] === set.rs[c.id]).length;
  const sq = { S: '🟥', A: '🟧', B: '🟨', C: '🟩', D: '🟦', F: '⬛', N: '⬜' };
  const title = S.mode === 'practice' ? 'RoadStar Daily Tier List · practice' : 'RoadStar Daily Tier List #' + set.day;
  const shareText = title + ' · ' + set.theme + '\nNiche Score ' + r.score + ' · ' + r.label + (S.mine.place && onTime && S.mode !== 'practice' ? ' · Player #' + S.mine.place.toLocaleString() : '') + '\n' + (hot ? 'Hottest take: ' + (hot.c.s || hot.c.n) + ' in ' + hot.t + '\n' : '') + set.cars.map(c => sq[picks[c.id]] || '⬜').join('') + '\nroadstarjournal.com/games/tier-list';
  const revealHref = link(S.mode === 'practice' ? '/games/tier-list/reveal' : '/games/tier-list/' + set.day + '/reveal');
  view.innerHTML = '<div class="n-container tl">' +
    '<div class="tl-hero tl-panel"><div>' +
      '<div class="tl-pills">' + pills(onTime) + '</div>' +
      (S.mine && S.mine.place ? '<p class="tl-place">You were player <b>#' + S.mine.place.toLocaleString() + '</b> ' + (S.mode === 'practice' ? 'on the practice list' : S.mode === 'today' ? 'today' : 'that day') + '</p>' : '') +
      '<p class="tl-kick">Your Niche Score</p>' +
      '<div class="tl-score"><span id="tl-num">' + r.score + '</span><small> / 100</small></div>' +
      '<div class="tl-label" id="tl-lbl">' + esc(r.label) + '</div>' +
      '<div class="tl-trip"><div class="tl-signs">' + LABELS.map(([m, l], i) => '<span class="' + (r.score >= i * 20 ? 'on' : '') + '" style="left:' + (i * 20 + 10) + '%">' + l + '<i></i></span>').join('') + '</div><div class="tl-lane"></div>' + carSvg('tl-tripcar') + '</div>' +
      '<p class="tl-small tl-status">' + esc(status) + '</p>' +
    '</div><div>' +
      '<p class="tl-small" style="margin:0">' + players.toLocaleString() + (players === 1 ? ' person has' : ' people have') + ' played' + (S.mode === 'practice' ? ' (made up)' : tot.final ? '' : ' so far') + '</p>' +
      (r.fixed ? '' : '<div class="tl-hist" aria-hidden="true">' + hb.map((n, i) => '<div class="' + (i === myBin ? 'me' : '') + '" style="height:' + Math.max(2, n / top * 100) + '%"></div>').join('') + '</div><div class="tl-axis"><span>In step with the crowd</span><span>Further from the crowd</span></div>') +
      '<p class="tl-small" style="margin-top:12px">' + (r.fixed ? (alone ? 'Nobody else has played yet, so your score shows how far you are from ' + (rsMine ? 'RoadStar’s own list.' : 'our starter list.') : tot.final ? 'Fewer than ' + EARLY_UNDER + ' other people played, so your score is based on how far you are from them, not a ranking.' : 'Not enough people have played to rank you yet, so your score shows how far you are from ' + seedName + ' list and the first players.') : r.score >= 50 ? 'Your picks are further from the crowd than ' + r.score + '% of players.' : 'Your picks are closer to the crowd than ' + (100 - r.score) + '% of players.') + '</p>' +
    '</div></div>' +
    (S.mode === 'today' ? thenNow(r, players, fresh) + profPanel() : '') +
    (S.mode === 'late' && onTime && tot.final ? '<section class="tl-blk tl-then"><h2 class="tl-h2">Final score</h2><p class="tl-small">' + (S.mine.first ? 'You locked in at <b>' + S.mine.first.score + '</b> and finished at <b>' + r.score + '</b>.' : 'You finished at <b>' + r.score + '</b>.') + '</p><div class="tl-actions"><a class="tl-btn" href="' + link('/games/tier-list/mine') + '">My lists</a></div></section>' : '') +
    '<div class="tl-takes">' + (hot ? '<div class="tl-take"><div class="k">Your hottest take</div><div class="v">' + esc(hot.c.n) + ' in ' + hot.t + '</div><p class="tl-small">' + (share(hot.c, hot.t) != null ? share(hot.c, hot.t) + '% put it there. ' : '') + '' + (alone ? (rsMine ? 'RoadStar' : 'Our starter list') : 'The crowd') + ' has it ' + (alone ? 'in ' : 'around ') + cr[hot.c.id].tier + '.</p></div>' +
      '<div class="tl-take"><div class="k">Where you’re most in step</div><div class="v">' + esc(cool.c.n) + ' in ' + cool.t + '</div><p class="tl-small">' + (share(cool.c, cool.t) != null ? share(cool.c, cool.t) + '% agree with you.' : (alone ? (rsMine ? 'Close to RoadStar’s pick.' : 'Close to our starter list.') : 'Close to the crowd’s pick.')) + '</p></div>'
      : '<div class="tl-take"><div class="k">No score</div><div class="v">You hadn’t heard of any of these</div></div>') + '</div>' +
    '<section class="tl-blk"><h2 class="tl-h2">Your list and everyone’s</h2><p class="tl-small">' + (alone ? 'Nobody else has played yet, so for now this is ' + seedName + ' list.' : 'The community’s list puts each car in the tier closest to its average.') + '</p><div class="tl-lists"><div><h3>Your list</h3>' + listOf(c => picks[c.id], hasN) + '</div><div><h3>Everyone’s list</h3>' + listOf(c => cr[c.id].tier, false) + '</div></div></section>' +
    '<section class="tl-blk"><h2 class="tl-h2">How everyone split on each car</h2><p class="tl-small">Your pick has the black outline. Cars in “Never heard of it” don’t count toward your score.</p><div class="tl-split">' +
      set.cars.map(c => { const cn = tot.counts[c.id] || {}, real = realTotal(cn), t = picks[c.id], nv = cn.N || 0;
        return '<div class="tl-nm">' + (c.img ? '<img src="' + esc(c.img) + '" alt="">' : '') + '<div><b>' + esc(c.n) + '</b><small>You: ' + (t === NEVER ? 'never heard of it' : t) + ' · ' + pct(nv, real + nv) + '% never heard of it</small></div></div>' +
          '<div class="tl-bar">' + (real ? TIERS.map(x => { const w = 100 * (cn[x] || 0) / real; return '<span class="tl-' + x + (x === t ? ' me' : '') + '" style="width:' + w + '%">' + (w >= 8 ? x + ' ' + Math.round(w) + '%' : '') + '</span>'; }).join('') : '<em>No votes yet</em>') + '</div>'; }).join('') +
    '</div></section>' +
    (set.rs && rsMine ? '<section class="tl-blk"><div class="tl-rs"><div><h2 class="tl-h2">RoadStar’s list</h2><p class="tl-small">How close you are to the channel’s own picks</p><div class="tl-big">' + agree + '%</div><p class="tl-small">You put ' + same + ' of ' + both.length + ' cars in the same tier.</p></div><div>' + listOf(c => set.rs[c.id], false) + '</div></div></section>' : '') +
    '<section class="tl-blk"><h2 class="tl-h2">Share your score</h2><div class="tl-share"><div class="tl-card"><div class="t">' + esc(title.replace('RoadStar ', '')) + ' · ' + esc(set.theme) + '</div><div class="n">' + r.score + '</div><div class="l">' + esc(r.label) + '</div>' + (hot ? '<div class="t">Hottest take: ' + esc(hot.c.s || hot.c.n) + ' in ' + hot.t + '</div>' : '') +
      '<div class="sq">' + set.cars.map(c => '<span class="tl-' + (picks[c.id] || NEVER) + (hot && c.id === hot.c.id ? ' hot' : '') + '">' + (picks[c.id] === NEVER ? '?' : picks[c.id]) + '</span>').join('') + '</div><div class="u">roadstarjournal.com/games</div></div>' +
      '<div><pre class="tl-pre" id="tl-sharetext">' + esc(shareText) + '</pre><div class="tl-actions"><button type="button" class="tl-btn tl-btn--dark" id="tl-share">Share</button><button type="button" class="tl-btn" id="tl-copy">Copy</button><span class="tl-small" id="tl-copied" aria-live="polite"></span></div></div></div></section>' +
    '<section class="tl-blk tl-come">' +
      (S.mode === 'today' ? '<div><p class="tl-small">Next list in</p><div class="tl-count" id="tl-count">--:--:--</div></div>' : '') +
      (set.hint && S.mode !== 'late' ? '<div><p class="tl-small">Tomorrow’s theme hint</p><div class="tl-label tl-label--sm">' + esc(set.hint) + '</div></div>' : '') +
      (S.mode === 'today' ? '<div><p class="tl-small">Streak</p><div class="tl-label tl-label--sm">' + streak() + ' day' + (streak() === 1 ? '' : 's') + '</div></div>' : '') +
      '<div class="tl-actions">' + (S.mode === 'practice' ? '<button type="button" class="tl-btn" id="tl-again">Play the practice list again</button>' : '') + (S.mode !== 'today' ? '<a class="tl-btn" href="' + link('/games/tier-list') + '">Today’s list</a>' : '') + '<a class="tl-btn" href="' + revealHref + '">Watch the reveal</a></div>' +
    '</section></div>';
  if (S.mode === 'late' && tot.final) saveMine(set.date, { final: snap(r, tot.players), day: set.day, theme: set.theme });
  if (fresh && S.mode === 'today') askLater();
  const rc = host.querySelector('#tl-recheck'); if (rc) rc.onclick = recheck;
  const copy = () => { const t = host.querySelector('#tl-sharetext').textContent, ok = () => host.querySelector('#tl-copied').textContent = 'Copied.';
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, sel); else sel();
    function sel() { const rg = document.createRange(); rg.selectNodeContents(host.querySelector('#tl-sharetext')); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); host.querySelector('#tl-copied').textContent = 'Selected. Copy it from here.'; } };
  host.querySelector('#tl-copy').onclick = copy;
  host.querySelector('#tl-share').onclick = () => { if (navigator.share) navigator.share({ text: shareText }).catch(() => {}); else copy(); };
  const ag = host.querySelector('#tl-again'); if (ag) ag.onclick = () => { S.picks = {}; S.mine = null; S.view = 'play'; S.screen = 'play'; S.started = Date.now(); paint(); window.scrollTo(0, 0); };
  // the score counts up and the little car drives to it, only right after locking in
  const car = host.querySelector('.tl-tripcar'), num = host.querySelector('#tl-num'), lbl = host.querySelector('#tl-lbl'), dest = Math.min(r.score, 100) * .85 + '%';
  if (S.fresh && !STILL) {
    S.fresh = false; tune([392, 523, 659, 784, 1047]);
    car.style.left = '0'; num.textContent = '0'; lbl.style.visibility = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => { car.classList.add('go'); car.style.left = dest; }));
    let v = 0; const iv = setInterval(() => { v = Math.min(r.score, v + Math.max(1, Math.ceil(r.score / 30))); num.textContent = v; blip(300 + v * 6, .02); if (v >= r.score) { clearInterval(iv); lbl.style.visibility = ''; confetti(); } }, 45);
  } else { S.fresh = false; car.style.left = dest; }
  if (S.mode === 'today') { const tick = () => { const el = host.querySelector('#tl-count'); if (!el) return clearInterval(timer); el.textContent = hhmmss(msToMidnight()); }; tick(); timer = setInterval(tick, 1000); }
}

// ---------- owner stats (shown in the staff desk's "Tier list" tab) ----------
// statsNode(getData) returns the stats section. getData resolves to the /api/tier?stats=1 answer;
// on the live site it is fetched with the staff sign-in cookie, in the test version it is made up.
function statsNode(getData, note) {
  const fmtT = v => v ? new Date(v).toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }) : '—';
  const fmtD = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const box = document.createElement('section'); box.className = 'tl tl-stats tl-stats--desk';
  box.innerHTML = '<h2 class="h3">Daily Tier List</h2><p class="muted">How many people lock in a list each day. Each player is one browser, counted once per day.' + (note ? ' ' + esc(note) : '') + '</p>' +
    '<p class="tl-error" role="alert"></p><div class="tl-sout"></div>';
  const out = box.querySelector('.tl-sout'), err = box.querySelector('.tl-error');
  async function load() {
    err.textContent = ''; out.innerHTML = '<p class="n-empty">Loading tier list stats…</p>';
    let j; try { j = await getData(); } catch (e) { out.innerHTML = ''; err.textContent = 'Tier list stats couldn’t be loaded: ' + (e.message || e); return; }
    const td = j.days.find(d => d.date === j.today);
    out.innerHTML = '<div class="tl-statgrid">' +
      '<div class="tl-take"><div class="k">Players today</div><div class="v">' + (td ? td.lists : 0).toLocaleString() + '</div></div>' +
      '<div class="tl-take"><div class="k">Different players, last ' + j.keepDays + ' days</div><div class="v">' + j.uniquePlayers.toLocaleString() + '</div></div>' +
      '<div class="tl-take"><div class="k">Played on more than one day</div><div class="v">' + j.returningPlayers.toLocaleString() + '</div></div></div>' +
      '<div class="tl-stablewrap"><table class="tl-stable"><thead><tr><th>Day</th><th>Theme</th><th>Players</th><th>Counted</th><th>Set aside</th><th>Connections</th><th>First</th><th>Latest</th><th>Avg time</th></tr></thead><tbody>' +
      (j.days.length ? j.days.map(d => '<tr><td>' + esc(fmtD(d.date)) + (d.day ? ' · #' + d.day : '') + '</td><td>' + esc(d.theme || '') + '</td><td><b>' + d.lists.toLocaleString() + '</b></td><td>' + (d.counted || 0).toLocaleString() + '</td><td>' + (d.kept ? (d.flagged || 0) : '—') + '</td><td>' + (d.kept ? d.connections : '—') + '</td><td>' + (d.kept ? fmtT(d.first) : '—') + '</td><td>' + (d.kept ? fmtT(d.last) : '—') + '</td><td>' + (d.kept && d.avgSecs != null ? d.avgSecs + 's' : '—') + '</td></tr>').join('') : '<tr><td colspan="9">No lists yet.</td></tr>') +
      '</tbody></table></div><p class="tl-small">Times are Central. "Set aside" lists came from a connection that had already sent 25 that day, so they don’t count toward the results. Detail columns go blank after ' + j.keepDays + ' days, when single lists are deleted.</p>' +
      '<div class="tl-actions"><button class="rs-btn rs-btn--sm rs-btn--outline" type="button">Refresh</button></div>';
    out.querySelector('.tl-actions button').onclick = load;
  }
  load();
  if (note === undefined) { box.prepend(picksNode()); box.appendChild(playersNode()); }
  return box;
}
// RoadStar's list: the owner taps a tier for each car, for today and the days ahead
function picksNode() {
  const box = document.createElement('div'); box.className = 'tl-mypicks';
  box.innerHTML = '<h2 class="h3">Your picks</h2><p class="muted">Your own list for each day, shown to players as RoadStar’s list after they lock in. Do tomorrow’s, or several days at once.</p><div class="tl-pk"><p class="n-empty">Loading your lists…</p></div>';
  const out = box.querySelector('.tl-pk');
  const D = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  let J = null, cur = null; const draft = {};
  const same = (a, b) => !!a && !!b && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);
  const day = () => J.days.find(d => d.date === cur), when = d => d.date === J.today ? 'Today' : d.date === shiftDate(J.today, 1) ? 'Tomorrow' : D(d.date);
  async function call(body) {
    const r = await fetch('/api/tier?picks=1', { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', headers: Object.assign({ accept: 'application/json' }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    let j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok) throw new Error(j.error || 'the server answered ' + r.status); return j;
  }
  function use(d) { cur = d.date; if (!draft[cur]) draft[cur] = Object.assign({}, d.picks || {}); }
  function draw(msg, bad) {
    if (!J.days.length) { out.innerHTML = '<p class="tl-error">No lists are scheduled for today or later. Players see the practice list until more are added.</p>'; return; }
    const d = day(), p = draft[cur], left = d.cars.filter(c => !p[c.id]).length, dirty = !same(p, d.picks), last = J.days[J.days.length - 1].date;
    const gap = (() => { let x = J.today; while (J.days.some(q => q.date === x)) x = shiftDate(x, 1); return x; })();
    const next = J.days.find(q => q.date !== cur && !q.picks);
    out.innerHTML = '<div class="tl-pkdays" role="group" aria-label="Day">' + J.days.map(q => '<button type="button" data-day="' + q.date + '" aria-pressed="' + (q.date === cur) + '" class="' + (q.picks ? 'done' : 'todo') + '"><b>' + esc(when(q)) + '</b><span>' + esc(q.theme) + '</span><em>' + (q.picks ? '✓ Your picks are in' : 'Needs your picks') + '</em></button>').join('') + '</div>' +
      '<h3 class="tl-pkh">' + esc(when(d)) + ' · Day #' + d.day + ' · ' + esc(d.theme) + '</h3>' +
      (cur === J.today && J.playersToday ? '<p class="tl-small">' + J.playersToday.toLocaleString() + (J.playersToday === 1 ? ' person has' : ' people have') + ' played today. If you change your picks now, early scores can shift a little.</p>' : '') +
      '<div class="tl-pkcars">' + d.cars.map(c => '<div class="tl-pkcar">' + (c.img ? '<img src="' + esc(c.img) + '" alt="" loading="lazy">' : '') + '<div class="n"><b>' + esc(c.n) + '</b><small>' + esc(c.y || '') + '</small></div><div class="t" role="group" aria-label="Tier for ' + esc(c.n) + '">' + TIERS.map(t => '<button type="button" data-car="' + esc(c.id) + '" data-t="' + t + '" aria-pressed="' + (p[c.id] === t) + '" class="k-' + t + '">' + t + '</button>').join('') + '</div></div>').join('') + '</div>' +
      '<div class="tl-actions"><button type="button" class="rs-btn rs-btn--solid" data-save' + (left || !dirty ? ' disabled' : '') + '>' + (d.picks ? 'Save changes' : 'Save my picks') + '</button>' + (next && !dirty && d.picks ? '<button type="button" class="rs-btn rs-btn--outline" data-day="' + next.date + '">Do ' + esc(when(next)) + ' next</button>' : '') + '<span class="tl-small" role="status">' + (msg ? '<span' + (bad ? ' class="tl-error"' : '') + '>' + esc(msg) + '</span>' : left ? left + ' of ' + d.cars.length + ' cars left' : dirty ? 'Not saved yet' : '') + '</span></div>' +
      '<p class="tl-small">' + (gap <= last ? 'Heads up: nothing is scheduled for ' + esc(D(gap)) + '. ' : '') + 'Lists are scheduled through <b>' + esc(D(last)) + '</b>. If you skip a day, players don’t see a RoadStar list, and the built-in starter picks are used only to get early scores going.</p>';
  }
  out.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.day) { use(J.days.find(q => q.date === b.dataset.day)); draw(); return; }
    if (b.dataset.t) { draft[cur][b.dataset.car] = b.dataset.t; const sel = '[data-car="' + CSS.escape(b.dataset.car) + '"][data-t="' + b.dataset.t + '"]'; draw(); const f = out.querySelector(sel); if (f) f.focus({ preventScroll: true }); return; }
    if ('save' in b.dataset) { b.disabled = true; b.textContent = 'Saving…'; const was = cur; try { J = await call({ date: cur, rs: draft[cur] }); if (!day()) cur = J.days[0] && J.days[0].date; draw('Saved for ' + D(was) + '.'); } catch (x) { draw('Not saved: ' + (x.message || x), true); } }
  });
  window.addEventListener('beforeunload', e => { if (box.isConnected && J && J.days.some(q => draft[q.date] && Object.keys(draft[q.date]).length && !same(draft[q.date], q.picks))) e.preventDefault(); });
  call().then(j => { J = j; if (j.days.length) use(j.days.find(d => !d.picks) || j.days[0]); draw(); }).catch(x => { out.innerHTML = '<p class="tl-error" role="alert">Your lists couldn’t be loaded: ' + esc(x.message || x) + '</p>'; });
  return box;
}
// Who has a profile: usernames, emails and streaks, for the owner
function playersNode() {
  const box = document.createElement('div'); box.className = 'tl-players';
  box.innerHTML = '<h2 class="h3">Player profiles</h2><p class="muted">People with a RoadStar profile. You see how many reports each has saved, not what’s in them. Only email news to the ones marked Yes under Updates; they’re also in your Sign-ups tab.</p><div class="tl-pout"><p class="n-empty">Loading players…</p></div>';
  const out = box.querySelector('.tl-pout');
  (async () => {
    try {
      const r = await fetch('/api/tier?players=1', { credentials: 'same-origin', headers: { accept: 'application/json' }, cache: 'no-store' }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'the server answered ' + r.status);
      const D = d => new Date(d.length > 10 ? d : d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: d.length > 10 ? 'America/Chicago' : 'UTC' });
      out.innerHTML = !j.total ? '<p class="n-empty">No profiles yet.</p>' : '<p class="tl-small"><b>' + j.total.toLocaleString() + '</b> profile' + (j.total === 1 ? '' : 's') + ', <b>' + j.updates.toLocaleString() + '</b> signed up for updates.</p><div class="tl-stablewrap"><table class="tl-stable"><thead><tr><th>Username</th><th>Email</th><th>Updates</th><th>Joined</th><th>Days played</th><th>Streak</th><th>Best</th><th>Last list</th><th>Reports</th></tr></thead><tbody>' +
        j.players.map(p => '<tr><td><b>' + esc(p.username) + '</b></td><td>' + esc(p.email) + '</td><td>' + (p.updates ? 'Yes' : 'No') + '</td><td>' + esc(D(p.joined)) + '</td><td>' + p.played + '</td><td>' + p.streak + '</td><td>' + p.best + '</td><td>' + (p.last ? esc(D(p.last)) : '—') + '</td><td>' + (p.reports || 0) + '</td></tr>').join('') + '</tbody></table></div>' +
        (j.total > j.players.length ? '<p class="tl-small">Showing the newest ' + j.players.length + '. The download has everyone.</p>' : '') + '<div class="tl-actions"><a class="rs-btn rs-btn--sm rs-btn--outline" href="/api/tier?players=1&format=csv" download>Download as a spreadsheet (CSV)</a></div>';
    } catch (e) { out.innerHTML = '<p class="tl-error" role="alert">Players couldn’t be loaded: ' + esc(e.message || e) + '</p>'; }
  })();
  return box;
}
// The live desk's loader: the staff sign-in cookie goes with the request.
async function liveStats() {
  const r = await fetch('/api/tier?stats=1', { credentials: 'same-origin', headers: { accept: 'application/json' }, cache: 'no-store' });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error(j.error || 'the server answered ' + r.status);
  return j;
}
// The test version's loader: made-up numbers so the tab can be seen.
function sampleStats() {
  const t = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }), days = [];
  for (let i = 0; i < 6; i++) { const d = new Date(Date.parse(t + 'T12:00:00Z') - i * 864e5).toISOString().slice(0, 10); const n = Math.round(1500 / (1 + i * .35)); const at = Date.parse(d + 'T06:05:00Z'); days.push({ date: d, day: 6 - i, theme: SAMPLE.theme, lists: n, counted: n - 12, flagged: 12, connections: Math.round(n * .93), first: at, last: at + 16 * 36e5, avgSecs: 74, kept: true }); }
  return Promise.resolve({ today: t, keepDays: 90, uniquePlayers: 4321, returningPlayers: 1777, days });
}

// ---------- the reveal (for the daily video) ----------
// A 9:16 animation of a day's results to screen-record for TikTok and Shorts.
async function loadReveal(day) {
  let set, tot;
  if (!LIVE) { set = SAMPLE; tot = simulate(set); }
  else if (day) { const j = await api('?day=' + encodeURIComponent(day)); set = j.set; tot = j; }
  else { const t = await api(''); if (t.set) { const j = await api('?date=' + t.set.date); set = j.set; tot = j; } else { set = t.practice; tot = simulate(set); } }
  paintReveal(set, tot);
}
function paintReveal(set, tot) {
  const cr = crowd(set.cars, tot.counts, tot.prior || {}, tot.players, set.rs || {}, null);
  const order = set.cars.slice().sort((a, b) => cr[a.id].mean - cr[b.id].mean); // F first, S last
  const real = c => realTotal(tot.counts[c.id] || {});
  const topShare = c => { const cn = tot.counts[c.id] || {}, t = cr[c.id].tier; return pct(cn[t] || 0, real(c)); };
  const divisive = set.cars.filter(c => real(c) > 0).sort((a, b) => cr[b.id].sd - cr[a.id].sd)[0] || set.cars[0];
  const mineRs = set.rs && set.rsMine !== false; // only show "my pick" when the owner made the picks
  const rsSame = set.rs ? set.cars.filter(c => set.rs[c.id] === cr[c.id].tier).length : 0;
  const dayLabel = set.day ? 'Daily Tier List #' + set.day : 'Daily Tier List';
  host.innerHTML = '<div class="tlr-wrap"><div class="tlr-controls" id="tlr-controls"><button type="button" class="tl-btn tl-btn--red" id="tlr-play">Play</button><button type="button" class="tl-btn" id="tlr-rec">Record mode</button><span class="tl-small">Record mode hides these buttons, counts down 3 seconds, then plays. Press Esc to bring them back.</span></div>' +
    '<div class="tlr-stage" id="tlr-stage">' +
      '<div class="tlr-scene on" data-s="title"><p class="tlr-kicker">' + esc(dayLabel) + '</p><h1>' + esc(set.theme) + '</h1><p class="tlr-big">' + tot.players.toLocaleString() + '</p><p class="tlr-sub">' + (tot.players === 1 ? 'person' : 'people') + ' ranked these ' + set.cars.length + ' cars.<br>Here’s where the crowd put them.</p></div>' +
      '<div class="tlr-scene" data-s="board"><p class="tlr-kicker">' + esc(dayLabel) + ' · ' + esc(set.theme) + '</p><div class="tlr-board">' + TIERS.map(t => '<div class="tlr-row"><div class="tl-lab tl-' + t + '">' + t + '</div><div class="tlr-drop" data-t="' + t + '"></div></div>').join('') + '</div><div class="tlr-cap" id="tlr-cap"></div></div>' +
      '<div class="tlr-scene" data-s="div"><p class="tlr-kicker">Most divisive car</p><h2>' + esc(divisive.n) + '</h2>' + (divisive.img ? '<img class="tlr-hero" src="' + esc(divisive.img) + '" alt="">' : '') + '<div class="tlr-bars">' + TIERS.map(t => { const p = pct((tot.counts[divisive.id] || {})[t] || 0, real(divisive)); return '<div class="tlr-brow"><span class="tl-lab tl-' + t + '">' + t + '</span><span class="tlr-btrack"><span class="tlr-bfill tl-' + t + '" style="--w:' + p + '%"></span></span><b>' + p + '%</b></div>'; }).join('') + '</div><p class="tlr-sub">Nobody could agree on this one.</p></div>' +
      (mineRs ? '<div class="tlr-scene" data-s="rs"><p class="tlr-kicker">RoadStar vs everyone</p><p class="tlr-big">' + rsSame + '<small>/' + set.cars.length + '</small></p><p class="tlr-sub">cars where my pick matched the crowd’s tier.</p><div class="tlr-vs">' + set.cars.filter(c => set.rs[c.id] !== cr[c.id].tier).slice(0, 4).map(c => '<div><b>' + esc(c.s || c.n) + '</b><span>Me: <i class="tl-' + set.rs[c.id] + '">' + set.rs[c.id] + '</i> You all: <i class="tl-' + cr[c.id].tier + '">' + cr[c.id].tier + '</i></span></div>').join('') + '</div></div>' : '') +
      '<div class="tlr-scene" data-s="end"><img class="tlr-logo" src="/brand/roadstar-logo-white.png" alt="RoadStar"><h2>How niche is your taste?</h2><p class="tlr-sub">Rank today’s list and get your Niche Score.</p><p class="tlr-url">roadstarjournal.com/games</p></div>' +
      '<div class="tlr-count" id="tlr-count" hidden></div>' +
    '</div></div>';
  const stage = host.querySelector('#tlr-stage'), cap = host.querySelector('#tlr-cap');
  let timers = [];
  const at = (ms, f) => timers.push(setTimeout(f, ms));
  const scene = s => stage.querySelectorAll('.tlr-scene').forEach(x => x.classList.toggle('on', x.dataset.s === s));
  function play() {
    timers.forEach(clearTimeout); timers = [];
    stage.querySelectorAll('.tlr-drop').forEach(d => d.innerHTML = ''); cap.innerHTML = '';
    scene('title'); let t = 2800;
    at(t, () => scene('board'));
    order.forEach((c, i) => at(t + 400 + i * 1500, () => {
      const d = stage.querySelector('.tlr-drop[data-t="' + cr[c.id].tier + '"]');
      d.insertAdjacentHTML('beforeend', '<span class="tlr-car">' + (c.img ? '<img src="' + esc(c.img) + '" alt="">' : '') + '<b>' + esc(c.s || c.n) + '</b></span>');
      cap.innerHTML = '<b>' + esc(c.n) + '</b><span>' + topShare(c) + '% put it in ' + cr[c.id].tier + '</span>';
    }));
    t += 400 + order.length * 1500 + 1500;
    at(t, () => { cap.innerHTML = ''; scene('div'); }); t += 3800;
    if (mineRs) { at(t, () => scene('rs')); t += 3600; }
    at(t, () => scene('end'));
  }
  host.querySelector('#tlr-play').onclick = play;
  host.querySelector('#tlr-rec').onclick = () => {
    const ctl = host.querySelector('#tlr-controls'), cnt = host.querySelector('#tlr-count');
    ctl.hidden = true; document.body.classList.add('tlr-recording'); cnt.hidden = false;
    let n = 3; cnt.textContent = n;
    const iv = setInterval(() => { n--; if (n > 0) cnt.textContent = n; else { clearInterval(iv); cnt.hidden = true; play(); } }, 1000);
    const back = e => { if (e.key === 'Escape') { ctl.hidden = false; document.body.classList.remove('tlr-recording'); document.removeEventListener('keydown', back); } };
    document.addEventListener('keydown', back);
  };
}

window.RSTier = { render, profile: profileApi, statsNode: (live) => live ? statsNode(liveStats) : statsNode(sampleStats, 'Test version: these numbers are made up.') };
})();
