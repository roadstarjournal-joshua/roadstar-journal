(function(){
'use strict';
const $ = id => document.getElementById(id);
const SECTIONS = { news: 'News', reviews: 'Reviews', opinion: 'Opinion', features: 'Features' };
const SECTION_DESC = { news: 'Reporting from the car world.', reviews: 'Buyer’s guides, drives and verdicts.', opinion: 'Columns and arguments from our writers.', features: 'Longer stories about the cars and people that matter.' };
// Weekly polls are off for now (30 Nov 2026). build5.py sets this from POLLS and leaves the poll code out while it's false.
const POLLS_ON = false;
// Articles are off for now (21 Dec 2026). The front page shows videos, the live stream and the tools instead.
// Story, section, author and tag pages send readers to the front page. The stories stay saved, and signed-in staff can still open them.
const ARTICLES_ON = false;
const BASE_PAGES = ['pg-front', 'pg-section', 'pg-story', 'pg-desk', 'pg-write', 'pg-info', 'pg-safe-pricing', 'pg-car-budget', 'pg-loan', 'pg-pay', 'pg-videos', 'pg-live', 'pg-tier', 'pg-me'].concat(POLLS_ON ? ['pg-polls'] : []);
const ROLE_NAME = { writer: 'Writer', editor: 'Editor', owner: 'Owner', reader: 'Reader' };
let db = null, user = null, assets = null;
let posts = null, staff = {}, staffLoaded = false, loadNote = '';
const me = { id: null, name: '', role: 'reader', maybeWriter: false };
const isEditor = () => me.role === 'editor' || me.role === 'owner';
const isStaff = () => isEditor() || me.role === 'writer';

// ---------- helpers ----------
function el(tag, cls, text){ const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function link(href, cls, text){ const a = el('a', cls, text); a.href = pathHref(href); return a; }
// ---------- addresses ----------
// The live site (window.RS_LIVE) uses real page addresses such as /story/<slug>; the prototype and test file keep #story-<slug>.
const LIVE_URLS = !!window.RS_LIVE;
const PATH_PREFIXES = ['edit-post', 'story', 'author', 'tag', 'desk', 'new', 'edit', 'profile', 'poll', 'tools', 'games'];
function routeToPath(h){
  h = String(h || '').replace(/^#/, '');
  if (!h || h === 'home') return '/';
  for (const p of PATH_PREFIXES) if (h.indexOf(p + '-') === 0) return '/' + p + '/' + h.slice(p.length + 1).split('/').map(encodeURIComponent).join('/');
  return '/' + h;
}
function pathToRoute(path){
  const segs = String(path || '/').split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
  if (!segs.length) return 'home';
  if (segs.length > 1 && PATH_PREFIXES.includes(segs[0])) return segs[0] + '-' + segs.slice(1).join('/');
  return segs.join('-');
}
function pathHref(href){ return LIVE_URLS && typeof href === 'string' && href[0] === '#' ? routeToPath(href) : href; }
function currentRoute(){ return LIVE_URLS ? pathToRoute(location.pathname) : (location.hash || '#home').slice(1); }
function navTo(h, replace){
  if (!LIVE_URLS) { if (replace) location.replace(h); else location.hash = h; return; }
  const p = routeToPath(h);
  if (replace) history.replaceState(null, '', p); else if (p !== location.pathname) history.pushState(null, '', p);
  route();
}
function fmtDate(ms){ return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function fmtWhen(ms){ return new Date(ms).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
function ago(ms){ const m = Math.round((Date.now() - ms) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' hr ago'; return fmtDate(ms); }
function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function slugify(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }
function rand4(){ return Math.random().toString(36).slice(2, 6); }
function initials(name){ return String(name || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?'; }
function inline(s){
  s = esc(s || '');
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+|#[a-z0-9-]+)\)/g, (m, t, u) =>
    u[0] === '#' ? '<a href="' + pathHref(u) + '">' + t + '</a>'
    : u.indexOf('mailto:') === 0 ? '<a href="' + u + '">' + t + '</a>'
    : '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return s;
}
function plain(s){ return String(s || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*/g, ''); }

// ---------- story blocks ----------
// Old posts keep a markdown-lite body; new posts store blocks. Both render through blockNode.
function mdToBlocks(text){
  const out = [];
  String(text || '').replace(/\r/g, '').split(/\n\s*\n/).forEach(chunk => {
    const b = chunk.trim(); if (!b) return;
    if (b.startsWith('### ')) out.push({ t: 'h3', x: b.slice(4) });
    else if (b.startsWith('## ')) out.push({ t: 'h2', x: b.slice(3) });
    else if (b.startsWith('> ')) out.push({ t: 'quote', x: b.replace(/^>\s?/gm, '').replace(/\n/g, ' ') });
    else if (/^- /.test(b)) out.push({ t: 'ul', items: b.split('\n').filter(l => /^- /.test(l)).map(l => l.slice(2)) });
    else out.push({ t: 'p', x: b.replace(/\n/g, ' ') });
  });
  return out;
}
function blocksOf(p){ return Array.isArray(p.blocks) ? p.blocks : mdToBlocks(p.body); }
function blockText(b){
  if (b.x != null) return plain(b.x);
  if (b.items) return b.items.map(plain).join(' ');
  if (b.t === 'verdict') return [b.line].concat(b.pros || [], b.cons || []).join(' ');
  if (b.t === 'note') return b.x || '';
  return '';
}
function wordCount(p){ return blocksOf(p).map(blockText).join(' ').split(/\s+/).filter(Boolean).length; }
function readTime(p){ return Math.max(1, Math.round(wordCount(p) / 230)) + ' min read'; }
function creditNode(cr, lead){
  const s = el('span', 'b-credit'); if (!cr || !(cr.a || cr.l)) return s;
  s.appendChild(document.createTextNode((lead || 'Photo') + ': '));
  if (cr.u) { const a = link(cr.u, '', cr.a || 'source'); a.target = '_blank'; a.rel = 'noopener'; s.appendChild(a); } else s.appendChild(document.createTextNode(cr.a || ''));
  if (cr.l) s.appendChild(document.createTextNode((cr.a || cr.u ? ', ' : '') + cr.l));
  return s;
}
function imgEl(src, alt){ const i = el('img'); i.src = src; i.alt = alt || ''; i.loading = 'lazy'; return i; }
const LAY = { left: 'lay-left', right: 'lay-right', wide: 'lay-wide', full: 'lay-full' };
function blockNode(b, bare){
  const lay = !bare && b.lay && LAY[b.lay] ? ' ' + LAY[b.lay] : '';
  let n;
  switch (b.t) {
    case 'h2': case 'h3': n = el(b.t); n.innerHTML = inline(b.x); return n;
    case 'quote': n = el('blockquote'); n.innerHTML = inline(b.x); return n;
    case 'ul': case 'ol': n = el(b.t); (b.items || []).forEach(x => { const li = el('li'); li.innerHTML = inline(x); n.appendChild(li); }); return n;
    case 'hr': return el('hr');
    case 'img': {
      n = el('figure', 'fig' + lay);
      if (b.src) n.appendChild(imgEl(b.src, b.alt)); else n.appendChild(el('div', 'fig-empty', 'No photo chosen'));
      const fc = el('figcaption', 'caption muted'); if (b.cap) fc.appendChild(el('span', 'cap', b.cap + ' '));
      fc.appendChild(creditNode(b.credit)); if (fc.textContent.trim()) n.appendChild(fc); return n;
    }
    case 'gallery': {
      n = el('figure', 'gal-wrap'); const imgs = b.imgs || [];
      const g = el('div', 'gal gal--' + Math.min(imgs.length || 1, 4)); imgs.forEach(x => g.appendChild(imgEl(x.src, x.alt)));
      if (!imgs.length) g.appendChild(el('div', 'fig-empty', 'No photos in this gallery yet'));
      n.appendChild(g);
      const fc = el('figcaption', 'caption muted'); if (b.cap) fc.appendChild(el('span', 'cap', b.cap + ' '));
      const names = imgs.filter(x => x.credit && (x.credit.a || x.credit.l)).map(x => [x.credit.a, x.credit.l].filter(Boolean).join(', '));
      if (names.length) fc.appendChild(el('span', 'b-credit', 'Photos: ' + [...new Set(names)].join('; ')));
      if (fc.textContent.trim()) n.appendChild(fc); return n;
    }
    case 'specs': {
      n = el('aside', 'b-specs' + (!bare && b.lay === 'right' ? ' lay-right' : ''));
      n.appendChild(el('h4', 'label', b.title || 'Specifications'));
      const dl = el('dl'); (b.rows || []).forEach(r => { if (!r[0] && !r[1]) return; const w = el('div'); w.appendChild(el('dt', '', r[0] || '')); w.appendChild(el('dd', '', r[1] || '—')); dl.appendChild(w); });
      n.appendChild(dl); return n;
    }
    case 'verdict': {
      n = el('section', 'b-verdict');
      const sc = el('div', 'v-score'); if (b.score) { sc.appendChild(el('b', '', String(b.score))); sc.appendChild(el('span', '', 'out of 10')); } else sc.appendChild(el('span', '', 'Verdict'));
      n.appendChild(sc);
      const t = el('div', 'v-body'); t.appendChild(el('h4', 'label', 'The verdict')); t.appendChild(el('p', 'v-line', b.line || ''));
      const pc = el('div', 'v-pc');
      [['What we like', b.pros, 'pro'], ['What we don’t', b.cons, 'con']].forEach(([h, list, k]) => { if (!list || !list.filter(Boolean).length) return; const d = el('div'); d.appendChild(el('h5', '', h)); const ul = el('ul', k); list.filter(Boolean).forEach(x => ul.appendChild(el('li', '', x))); d.appendChild(ul); pc.appendChild(d); });
      if (pc.childNodes.length) t.appendChild(pc);
      n.appendChild(t); return n;
    }
    case 'note': {
      n = el('aside', 'upnote'); n.appendChild(el('b', '', (b.kind || 'Update') + ', ' + fmtDate(b.date || Date.now()) + ': ')); n.appendChild(document.createTextNode(b.x || '')); return n;
    }
    default: n = el('p'); n.innerHTML = inline(b.x); return n;
  }
}
function renderBlocks(blocks, into){
  (blocks || []).forEach(b => { if ((b.t === 'p' || b.t === 'h2' || b.t === 'h3' || b.t === 'quote') && !String(b.x || '').trim()) return; if ((b.t === 'ul' || b.t === 'ol') && !(b.items || []).some(x => x.trim())) return; into.appendChild(blockNode(b)); });
  return into;
}

// ---------- people ----------
function authorName(p){ const s = p.authorId && staff[p.authorId]; return (s && s.byline) || p.author || 'RoadStar staff'; }
function avatar(uid, name, size){
  const s = uid && staff[uid]; const d = el('span', 'avatar'); if (size) { d.style.width = d.style.height = size + 'px'; d.style.fontSize = Math.round(size / 2.6) + 'px'; }
  if (s && s.photo && s.photo.src) d.appendChild(imgEl(s.photo.src, '')); else d.textContent = initials(name || (s && s.byline));
  return d;
}

// ---------- reader furniture ----------
function imgSrc(p){ return p && p.image && p.image.src ? p.image.src : ''; }
function thumb(p, cls){ const d = el('div', 'thumb' + (cls ? ' ' + cls : '')); if (imgSrc(p)) d.appendChild(imgEl(p.image.src, p.image.alt)); else { d.classList.add('thumb--brand'); const i = el('img'); i.src = 'brand/roadstar-logo-white.png'; i.alt = ''; d.appendChild(i); } return d; }
function kicker(p){
  const k = el('div', 'kicker'); k.appendChild(el('span', 'label', SECTIONS[p.section] || 'Story'));
  if (p.rating) k.appendChild(el('span', 'rs-pill rs-pill--active', p.rating + '/10'));
  return k;
}
function byline(p, long){
  const b = el('div', 'byline'); const a = el('span'); a.appendChild(document.createTextNode('By '));
  if (long && p.authorId) a.appendChild(link('#author-' + p.authorId, 'byname', authorName(p))); else a.appendChild(el('b', '', authorName(p)));
  b.appendChild(a);
  b.appendChild(el('span', '', long ? fmtDate(p.published) : ago(p.published)));
  if (long) b.appendChild(el('span', '', readTime(p)));
  return b;
}
function storyLink(p){ return link('#story-' + p.id, 'storylink'); }

// ---------- data ----------
// Scheduled stories are stored with a future publish time and stay hidden from readers until then.
function live(){ const now = Date.now(); return (posts || []).filter(p => !p.published || p.published <= now).sort((a, b) => (b.published || 0) - (a.published || 0)); }
let dueTimer = null;
function armDue(){
  clearTimeout(dueTimer); const now = Date.now();
  const next = (posts || []).map(p => p.published).filter(t => t > now).sort((a, b) => a - b)[0];
  if (next && next - now < 2e9) dueTimer = setTimeout(() => { rerender(); armDue(); }, next - now + 500);
}
(async function boot(){
  try {
    if (!window.claude || !window.claude.use) { loadNote = 'unavailable'; rerender(); return; }
    const r = await Promise.all([window.claude.use('db'), window.claude.use('user')]); db = r[0]; user = r[1];
    if (!db) { loadNote = 'unavailable'; rerender(); return; }
    const timer = setTimeout(() => { if (!posts) { loadNote = 'slow'; rerender(); } }, 10000);
    db.collection('posts').orderBy('published', 'desc').limit(400).onSnapshot(snap => {
      clearTimeout(timer); loadNote = ''; posts = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); armDue(); rerender();
    }, () => { clearTimeout(timer); loadNote = 'error'; rerender(); });
    db.collection('staff').limit(300).onSnapshot(snap => {
      staff = {}; snap.docs.forEach(d => { staff[d.id] = d.data(); }); staffLoaded = true; rerender(); if (window.CMS) window.CMS.staffChanged();
    }, () => {});
    if (user) {
      const safe = fn => Promise.resolve().then(fn).catch(() => null);
      const [owner, edit, can, id, prof] = await Promise.all([safe(() => user.isOwner()), safe(() => user.canEdit()), safe(() => user.can('data.write')), safe(() => user.id()), safe(() => user.me())]);
      me.id = id; me.name = (prof && prof.name) || '';
      me.role = owner ? 'owner' : edit ? 'editor' : can === true ? 'writer' : 'reader';
      me.maybeWriter = me.role === 'reader' && can == null;
    }
  } catch (e) { loadNote = 'error'; rerender(); }
})().then(() => { if (window.CMS) window.CMS.start(); });
function loadingBlock(){
  const d = el('div', 'n-empty');
  d.textContent = loadNote === 'unavailable' ? (LIVE_URLS ? 'Stories can’t be loaded right now. Try again in a minute.' : 'Stories can’t be loaded in this view. Open the page on claude.ai while signed in.') :
    loadNote === 'slow' ? 'Stories are taking longer than usual to load. They’ll appear here as soon as they arrive.' :
    loadNote === 'error' ? 'Stories couldn’t be loaded right now. Try again in a minute.' : 'Loading stories…';
  return d;
}

// ---------- front page ----------
function rowHead(title, href){ const h = el('div', 'n-rowhead'); h.appendChild(el('h2', 'h2', title)); if (href) h.appendChild(link(href, '', 'See all')); return h; }
function card(p){ const a = storyLink(p); const c = el('article', 'n-card'); c.appendChild(thumb(p)); c.appendChild(kicker(p)); c.appendChild(el('h3', 'hl', p.title)); if (p.dek) c.appendChild(el('p', 'dek', p.dek)); c.appendChild(byline(p)); a.appendChild(c); return a; }
function reviewCard(p){ const a = storyLink(p); const c = el('article', 'n-review n-card'); c.appendChild(thumb(p)); const pad = el('div', 'pad'); pad.appendChild(kicker(p)); pad.appendChild(el('h3', 'hl', p.title)); if (p.dek) pad.appendChild(el('p', 'dek', p.dek)); pad.appendChild(byline(p)); c.appendChild(pad); a.appendChild(c); return a; }
function opinionItem(p){ const a = storyLink(p); a.appendChild(kicker(p)); a.appendChild(el('h3', 'hl', p.title)); if (p.dek) a.appendChild(el('p', 'dek', p.dek)); a.appendChild(byline(p)); return a; }
function listItem(p){ const a = storyLink(p); const t = el('div'); t.appendChild(kicker(p)); t.appendChild(el('h3', 'hl', p.title)); if (p.dek) t.appendChild(el('p', 'dek', p.dek)); t.appendChild(byline(p)); a.appendChild(t); if (imgSrc(p)) a.appendChild(thumb(p)); return a; }
function renderFront(){ if (ARTICLES_ON) renderNewsFront(); else renderHome(); }
function renderNewsFront(){
  const pg = $('pg-front'); pg.textContent = ''; document.title = 'RoadStar';
  const c = el('div', 'n-container'); pg.appendChild(c);
  const dl = el('div', 'n-dateline'); dl.appendChild(el('span', 'label muted', new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })));
  c.appendChild(dl);
  if (!posts) { c.appendChild(loadingBlock()); return; }
  const all = live();
  if (!all.length) { const e = el('div', 'n-empty'); e.appendChild(el('h2', 'h2', 'No stories yet')); e.appendChild(el('p', '', isStaff() ? 'Head to the Pit Wall to write the first one.' : 'Check back soon.')); if (isStaff()) e.appendChild(link('#write', 'rs-btn rs-btn--solid', 'Write a story')); c.appendChild(e); c.appendChild(keptSignup('front-page')); return; }
  const lead = all.find(p => p.featured) || all[0];
  const rest = all.filter(p => p !== lead);
  const top = el('section', 'n-lead');
  const l = storyLink(lead); const la = el('article'); la.appendChild(thumb(lead)); la.appendChild(kicker(lead)); la.appendChild(el('h1', 'd-l hl', lead.title)); if (lead.dek) la.appendChild(el('p', 'dek body-l', lead.dek)); la.appendChild(byline(lead)); l.appendChild(la); top.appendChild(l);
  const latest = el('aside', 'n-latest'); latest.appendChild(el('h2', 'label', 'Latest')); const ol = el('ol');
  rest.slice(0, 5).forEach(p => { const li = el('li'); const a = storyLink(p); a.appendChild(el('span', 'label muted', (SECTIONS[p.section] || '') + '  ·  ' + ago(p.published))); a.appendChild(el('p', 'hl', p.title)); li.appendChild(a); ol.appendChild(li); });
  latest.appendChild(ol);
  // With only one story there's nothing for "Latest" yet, so the lead story stands alone.
  if (rest.length) top.appendChild(latest); else top.classList.add('n-lead--solo');
  c.appendChild(top);
  const used = new Set([lead.id]);
  const take = (sec, n) => rest.filter(p => p.section === sec && !used.has(p.id)).slice(0, n).map(p => { used.add(p.id); return p; });
  const feats = take('features', 3);
  if (feats.length) { const r = el('section', 'n-row'); r.appendChild(rowHead('Features', '#features')); const g = el('div', 'n-grid3'); feats.forEach(p => g.appendChild(card(p))); r.appendChild(g); c.appendChild(r); }
  const ops = take('opinion', 4);
  if (ops.length) { const r = el('section', 'n-row'); r.appendChild(rowHead('Opinion', '#opinion')); const g = el('div', 'n-opinion'); ops.forEach(p => g.appendChild(opinionItem(p))); r.appendChild(g); c.appendChild(r); }
  if (POLLS_ON) { const pb = pollBand(); if (pb) c.appendChild(pb); }
  const revs = take('reviews', 3);
  if (revs.length) { const r = el('section', 'n-row'); r.appendChild(rowHead('Reviews', '#reviews')); const g = el('div', 'n-grid3'); revs.forEach(p => g.appendChild(reviewCard(p))); r.appendChild(g); c.appendChild(r); }
  const more = rest.filter(p => !used.has(p.id)).slice(0, 8);
  if (more.length) { const r = el('section', 'n-row n-list'); r.appendChild(rowHead('More stories', '#news')); more.forEach(p => r.appendChild(listItem(p))); c.appendChild(r); }
  c.appendChild(keptSignup('front-page'));
}

// ---------- videos and live (21 Dec 2026) ----------
// The Shorts and stream replays come from js/videos.js, which is updated once a week.
// Videos play in a player on the page (YouTube's privacy-enhanced player, loaded only when a video is opened).
const VID = window.RS_VIDEOS || {};
const V_SHORTS = Array.isArray(VID.shorts) ? VID.shorts : [];
const V_STREAMS = Array.isArray(VID.streams) ? VID.streams : [];
const V_SERIES = VID.series || {};
const V_LINKS = {
  channel: VID.channel || 'https://www.youtube.com/@roadstarjournal',
  channelLive: VID.channelLive || 'https://www.youtube.com/@roadstarjournal/live',
  tiktok: VID.tiktok || 'https://www.tiktok.com/@roadstarjournal',
  tiktokLive: VID.tiktokLive || 'https://www.tiktok.com/@roadstarjournal/live',
  discord: VID.discord || ''
};
const V_ICON = {
  play: 'M8 5.5v13l10.5-6.5z',
  close: 'M6 6l12 12M18 6 6 18',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  gauge: 'M3.5 17a9 9 0 1 1 17 0M12 14l4-4',
  wallet: 'M3 6h18v13H3zM3 10h18M16 14.5h2',
  loan: 'M19 5 5 19M7 4.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5M17 14.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5',
  paycheck: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h4'
};
function vSvg(name, cls){
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls);
  p.setAttribute('d', V_ICON[name]); s.appendChild(p); return s;
}
function vDate(d, year){
  const t = new Date(String(d || '') + 'T12:00:00');
  return isNaN(t) ? '' : t.toLocaleDateString('en-US', year ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
}
function vOut(href, cls, text){ const a = el('a', cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
function vWatchUrl(v, kind){ return kind === 'short' ? 'https://www.youtube.com/shorts/' + encodeURIComponent(v.id) : 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id); }
function vSeries(v){ return (v && V_SERIES[v.series]) || null; }

// A picture for a video: YouTube's own thumbnail (hq720, the cover chosen on YouTube), with the smaller
// hqdefault as a backup; if neither loads, a dark tile with the play mark stands in. For a Short the cover
// sits in the middle of the wide picture, and the tall card crops to exactly that middle part.
// (Not oar2.jpg: that's a frame YouTube picks from the video, not the chosen cover.)
function vThumb(v, kind){
  const f = el('span', 'v-thumb v-thumb--' + kind);
  const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
  const base = 'https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/';
  img.onload = () => { if (img.naturalWidth < 200 && !img.dataset.backup) { img.dataset.backup = '1'; img.src = base + 'hqdefault.jpg'; } };
  img.onerror = () => { if (!img.dataset.backup) { img.dataset.backup = '1'; img.src = base + 'hqdefault.jpg'; } else f.classList.add('is-noimg'); };
  img.src = base + 'hq720.jpg';
  f.appendChild(img);
  const pb = el('span', 'v-play'); pb.appendChild(vSvg('play')); f.appendChild(pb);
  if (v.length) f.appendChild(el('span', 'v-len', v.length));
  return f;
}
function vCard(v, i, list, kind){
  const b = el('button', 'v-card v-card--' + kind); b.type = 'button';
  b.setAttribute('aria-label', 'Play ' + (v.car ? v.car + ': ' : '') + v.title + ', ' + vDate(v.date, true));
  b.appendChild(vThumb(v, kind));
  const m = el('span', 'v-meta');
  m.appendChild(el('span', 'v-title', v.car || v.title));
  m.appendChild(el('span', 'v-date', vDate(v.date) + (kind === 'wide' && v.length ? ', ' + v.length : '')));
  b.appendChild(m);
  b.onclick = () => openPlayer(list, i, kind, b);
  return b;
}
function vEmpty(text){
  const d = el('div', 'v-empty'); d.appendChild(el('p', '', text));
  d.appendChild(vOut(V_LINKS.channel, 'rs-btn rs-btn--outline', 'Open our YouTube channel'));
  return d;
}

// ---------- the player ----------
let player = null;
function openPlayer(list, i, kind, from){
  closePlayer(true);
  const ov = el('div', 'v-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  const box = el('div', 'v-box v-box--' + kind);
  const frame = el('div', 'v-frame'), info = el('div', 'v-info');
  const close = el('button', 'v-close'); close.type = 'button'; close.setAttribute('aria-label', 'Close video'); close.appendChild(vSvg('close'));
  box.append(frame, info); ov.append(box, close);
  ov.addEventListener('click', e => { if (e.target === ov || e.target === box) closePlayer(); });
  close.onclick = () => closePlayer();
  document.body.appendChild(ov); document.body.classList.add('v-lock');
  player = { ov, frame, info, list, i, kind, from };
  showVideo();
  close.focus();
}
function showVideo(){
  const P = player, v = P.list[P.i], ser = vSeries(v);
  P.ov.setAttribute('aria-label', v.title);
  P.frame.textContent = '';
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&playsinline=1&rel=0';
  f.title = v.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  P.frame.appendChild(f);
  const I = P.info; I.textContent = '';
  I.appendChild(el('p', 'v-info-k', P.kind === 'short' ? (ser ? ser.name : 'Short') : 'Dream Car LIVE replay'));
  I.appendChild(el('h2', 'h2', v.car || v.title));
  if (v.car) I.appendChild(el('p', 'v-info-t', v.title));
  I.appendChild(el('p', 'v-info-d', vDate(v.date, true) + (v.length ? ', ' + v.length : '')));
  const acts = el('div', 'v-info-acts');
  if (P.kind === 'short' && ser && ser.tool) acts.appendChild(link(ser.tool.href, 'rs-btn rs-btn--solid', ser.tool.label));
  const yt = vOut(vWatchUrl(v, P.kind), 'rs-btn rs-btn--outline', 'Watch on YouTube'); yt.appendChild(vSvg('out', 'v-out')); acts.appendChild(yt);
  I.appendChild(acts);
  if (P.list.length > 1) {
    const nav = el('div', 'v-info-nav');
    const pv = el('button', 'v-step'); pv.type = 'button'; pv.setAttribute('aria-label', 'Previous video'); pv.appendChild(vSvg('prev')); pv.disabled = P.i === 0; pv.onclick = () => stepVideo(-1);
    const nx = el('button', 'v-step'); nx.type = 'button'; nx.setAttribute('aria-label', 'Next video'); nx.appendChild(vSvg('next')); nx.disabled = P.i === P.list.length - 1; nx.onclick = () => stepVideo(1);
    nav.append(pv, el('span', 'v-count', (P.i + 1) + ' of ' + P.list.length), nx);
    I.appendChild(nav);
  }
}
function stepVideo(d){
  if (!player) return;
  const n = player.i + d; if (n < 0 || n >= player.list.length) return;
  player.i = n; showVideo();
  const b = player.info.querySelector('.v-step:not(:disabled)'); if (document.activeElement && document.activeElement.disabled && b) b.focus();
}
function closePlayer(silent){
  if (!player) return;
  const P = player; player = null;
  P.ov.remove(); document.body.classList.remove('v-lock');
  if (!silent && P.from && document.body.contains(P.from)) P.from.focus();
}
document.addEventListener('keydown', e => {
  if (!player) return;
  if (e.key === 'Escape') { e.preventDefault(); closePlayer(); return; }
  if (e.key === 'ArrowLeft' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { stepVideo(-1); return; }
  if (e.key === 'ArrowRight' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { stepVideo(1); return; }
  if (e.key === 'Tab') {
    const f = [...player.ov.querySelectorAll('button:not(:disabled), a[href], iframe')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!player.ov.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  }
});

// ---------- pieces shared by the pages ----------
function vHead(title, sub, href, hrefText, tag){
  const h = el('div', 'v-head'); const t = el('div');
  t.appendChild(el(tag || 'h2', 'h1', title)); if (sub) t.appendChild(el('p', 'v-sub', sub));
  h.appendChild(t); if (href) h.appendChild(link(href, 'v-all', hrefText));
  return h;
}
// ---------- live right now? (21 Dec 2026) ----------
// /api/live asks TikTok and YouTube whether RoadStar is live; Vercel caches the answer for a minute.
// While either one is live, the home page and the Live page show a "Live now" bar with buttons, the
// status lines say so, and the Videos & Live menu gets a red dot. The page asks again every minute.
// The test version can't reach /api/live, so its home page has buttons to preview the live look.
const LIVE_NOW = { live: false, tiktok: false, youtube: false, title: '', ytUrl: '' };
function liveWhere(){ return LIVE_NOW.tiktok && LIVE_NOW.youtube ? 'TikTok and YouTube' : LIVE_NOW.tiktok ? 'TikTok' : 'YouTube'; }
function liveUrl(which){ return which === 'yt' ? (LIVE_NOW.ytUrl || V_LINKS.channelLive) : V_LINKS.tiktokLive; }
function setLiveNow(j){
  LIVE_NOW.tiktok = !!(j && j.tiktok && j.tiktok.live === true);
  LIVE_NOW.youtube = !!(j && j.youtube && j.youtube.live === true);
  LIVE_NOW.live = LIVE_NOW.tiktok || LIVE_NOW.youtube;
  LIVE_NOW.title = (LIVE_NOW.tiktok && j.tiktok.title) ? String(j.tiktok.title).slice(0, 120) : '';
  LIVE_NOW.ytUrl = (LIVE_NOW.youtube && /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(j.youtube.url || '')) ? j.youtube.url : '';
  paintLive();
}
function liveNowBar(){
  const b = el('div', 'v-now'); b.setAttribute('role', 'status');
  const t = el('div', 'v-now-t');
  const k = el('p', 'v-now-k'); k.appendChild(el('span', 'v-dot v-dot--pulse')); k.appendChild(document.createTextNode('Live now on ' + liveWhere())); t.appendChild(k);
  t.appendChild(el('p', 'v-now-title', LIVE_NOW.title || 'Dream Car LIVE: tell us your dream car'));
  b.appendChild(t);
  const a = el('div', 'v-now-acts');
  if (LIVE_NOW.tiktok) a.appendChild(vOut(liveUrl('tt'), 'rs-btn rs-btn--lg v-btn-light', 'Watch on TikTok'));
  if (LIVE_NOW.youtube) a.appendChild(vOut(liveUrl('yt'), 'rs-btn rs-btn--lg ' + (LIVE_NOW.tiktok ? 'v-btn-line' : 'v-btn-light'), 'Watch on YouTube'));
  b.appendChild(a);
  return b;
}
function liveStatus(dark){
  const s = el('div', 'v-status-wrap' + (dark ? ' is-dark' : ''));
  if (LIVE_NOW.live) {
    const p = el('p', 'v-status is-live'); p.appendChild(el('span', 'v-dot v-dot--pulse')); p.appendChild(document.createTextNode('Live now on ' + liveWhere())); s.appendChild(p);
    s.appendChild(vOut(liveUrl(LIVE_NOW.tiktok ? 'tt' : 'yt'), 'rs-btn rs-btn--accent', 'Watch live'));
  } else s.appendChild(el('p', 'v-status', 'Not live right now. We go live most nights.'));
  return s;
}
function paintLive(){
  document.querySelectorAll('.n-live-dot').forEach(d => { d.hidden = !LIVE_NOW.live; });
  const sr = document.getElementById('nav-live-sr'); if (sr) sr.textContent = LIVE_NOW.live ? ', live now' : '';
  const sub = document.getElementById('dd-live-sub'); if (sub) sub.textContent = LIVE_NOW.live ? 'Live now on ' + liveWhere() : 'Tell us your dream car and we look it up live';
  document.querySelectorAll('[data-live-slot]').forEach(slot => {
    slot.textContent = '';
    if (slot.dataset.liveSlot === 'bar') { if (LIVE_NOW.live) slot.appendChild(liveNowBar()); }
    else slot.appendChild(liveStatus(slot.dataset.liveSlot === 'status-dark'));
  });
}
function liveSlot(kind){ const s = el('div', 'v-slot'); s.dataset.liveSlot = kind; return s; }
let liveTimer = 0;
async function checkLive(){
  try { const r = await fetch('/api/live', { cache: 'no-store' }); if (r.ok) setLiveNow(await r.json()); } catch (e) { /* stay as we were */ }
}
if (LIVE_URLS) {
  checkLive();
  liveTimer = setInterval(() => { if (!document.hidden) checkLive(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkLive(); });
}
function livePreview(){
  const d = el('div', 'v-preview');
  d.appendChild(el('p', '', 'Test version only: preview how the site looks while you’re live.'));
  const g = el('div', 'v-preview-btns');
  [['Not live', {}], ['Live on TikTok', { tiktok: { live: true, title: 'Name your favorite car and brand' } }], ['Live on YouTube', { youtube: { live: true } }], ['Live on both', { tiktok: { live: true, title: 'Name your favorite car and brand' }, youtube: { live: true } }]]
    .forEach(([t, j]) => { const b = el('button', 'rs-btn rs-btn--sm rs-btn--outline', t); b.type = 'button'; b.onclick = () => setLiveNow(j); g.appendChild(b); });
  d.appendChild(g);
  return d;
}

function liveBand(onPage){
  const s = el('section', 'v-live' + (onPage ? ' v-live--page' : '')); s.setAttribute('aria-label', 'Dream Car LIVE');
  const t = el('div', 'v-live-text');
  const k = el('p', 'v-kicker'); k.appendChild(el('span', 'v-dot')); k.appendChild(document.createTextNode('Dream Car LIVE')); t.appendChild(k);
  t.appendChild(el(onPage ? 'h1' : 'h2', onPage ? 'd-l' : 'h1', 'Tell us your dream car. We’ll look it up live.'));
  t.appendChild(el('p', 'v-live-p', 'Most nights we go live on TikTok and YouTube. Drop your dream car in the chat and it goes up on screen for the whole stream to see and talk about.'));
  t.appendChild(liveSlot('status-dark'));
  const a = el('div', 'v-live-acts');
  a.appendChild(vOut(V_LINKS.tiktokLive, 'rs-btn rs-btn--lg v-btn-light', 'Watch on TikTok'));
  a.appendChild(vOut(V_LINKS.channelLive, 'rs-btn rs-btn--lg v-btn-line', 'Watch on YouTube'));
  t.appendChild(a);
  if (onPage) t.appendChild(el('p', 'v-live-note', 'Not live right now? Follow RoadStar on either one to get a notification when we start.'));
  else t.appendChild(link('#live', 'v-live-more', 'How the stream works'));
  s.appendChild(t);
  const r = V_STREAMS[0];
  if (r && !onPage) { const w = el('div', 'v-live-replay'); w.appendChild(el('p', 'v-live-k', 'Latest replay')); w.appendChild(vCard(r, 0, V_STREAMS, 'wide')); s.appendChild(w); }
  return s;
}

// ---------- front page (while articles are off) ----------
// 1. Live now bar (only while live)  2. The four tools  3. Latest Shorts  4. Dream Car LIVE  5. Sign up
// TikTok, YouTube and Discord links sit in the footer on every page (Follow RoadStar).
const HOME_TOOLS = [
  ['#tools-safe-pricing', 'gauge', 'Automotive Safe Pricing Tool', 'Start with a car’s price', 'See the monthly payment, insurance, gas and upkeep, and the pay it takes to own it comfortably.', 'Price a car'],
  ['#tools-car-budget', 'wallet', 'Car Budget Planner', 'Start with your monthly budget', 'Work back from what you can spend each month to the most car it buys, with searches to help you find it.', 'Plan a budget'],
  ['#tools-loan-calculator', 'loan', 'Loan Calculator', 'Start with a loan', 'Payments, interest and payoff, with charts that change as you type. Compare loans, or see what paying extra saves.', 'Open the calculator'],
  ['#tools-paycheck-planner', 'paycheck', 'Paycheck Planner', 'Start with your paycheck', 'Your take-home pay after taxes, then a budget for everything else, with your car in it. See what’s left each month.', 'Plan your paycheck', 'New']
];
function homeTools(){
  const s = el('section', 'v-hero');
  const t = el('div', 'v-hero-t');
  t.appendChild(el('h1', 'd-l', 'Run the numbers before you buy.'));
  t.appendChild(el('p', 'v-hero-p', 'Free tools from the RoadStar videos. Start with a car, a budget, a loan or your paycheck, and see what it really costs. They run in your browser, and nothing is sent to us unless you save a report to your profile.'));
  s.appendChild(t);
  const g = el('div', 'v-toolcards');
  HOME_TOOLS.forEach(([href, ic, name, start, desc, go, tag]) => {
    const a = link(href, 'v-tc');
    const top = el('span', 'v-tc-top'); top.appendChild(vSvg(ic, 'v-tc-ic')); if (tag) top.appendChild(el('span', 'v-tc-tag', tag)); a.appendChild(top);
    a.appendChild(el('span', 'v-tc-start', start));
    a.appendChild(el('span', 'v-tc-name', name));
    a.appendChild(el('span', 'v-tc-desc', desc));
    a.appendChild(el('span', 'v-tc-go', go));
    g.appendChild(a);
  });
  s.appendChild(g);
  return s;
}
// ---------- Home page: the Daily Tier List callout (22 Dec 2026) ----------
// A thin strip under the tools. It names today's list (from /api/tier), and once
// this browser has ranked it, points to the score instead.
let HOME_GAME = null;   // { j, at }: today's list, kept for 10 minutes of the visit
function homeGameFont(){
  if (document.getElementById('v-game-font') || document.getElementById('tl-fonts')) return;
  const l = document.createElement('link'); l.id = 'v-game-font'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap'; document.head.appendChild(l);
}
function homeGamePlayed(date){
  if (!date) return false;
  try { const m = JSON.parse(localStorage.getItem('rs-tier-' + date) || 'null'); return !!(m && m.picks); } catch (e) { return false; }
}
function paintHomeGame(a, j){
  const set = j && j.set && j.today && j.set.date === j.today ? j.set : null;
  const prac = !set && j && j.practice ? j.practice : null;
  const day = a.querySelector('.v-game-day'), p = a.querySelector('.v-game-p'), go = a.querySelector('.v-game-go span');
  const n = l => (l && l.cars && l.cars.length) || 0;
  if (set && homeGamePlayed(set.date)) {
    day.textContent = 'Day #' + set.day; day.hidden = false;
    p.textContent = 'You’ve ranked today’s list, ' + set.theme + '. Your Niche Score moves as more people play, and it’s final at midnight Central.';
    go.textContent = 'See your score';
  } else if (set) {
    day.textContent = 'Day #' + set.day; day.hidden = false;
    p.textContent = 'Today: ' + set.theme + '. Rank ' + (n(set) || 'the') + ' cars from S to F and see how niche your taste is.';
    go.textContent = 'Play today’s list';
  } else if (prac) {
    day.textContent = 'Practice'; day.hidden = false;
    p.textContent = 'Practice list: ' + prac.theme + '. Rank ' + (n(prac) || 'the') + ' cars from S to F and see how niche your taste is.';
    go.textContent = 'Play the practice list';
  }
}
function homeGame(){
  homeGameFont();
  const s = el('section', 'v-gamesec'); s.setAttribute('aria-label', 'Daily Tier List');
  const a = link('#games-tier-list', 'v-game');
  const tiers = el('span', 'v-game-tiers'); tiers.setAttribute('aria-hidden', 'true');
  ['S', 'A', 'B', 'C', 'D', 'F'].forEach(t => tiers.appendChild(el('i', '', t)));
  const t = el('span', 'v-game-t');
  const name = el('span', 'v-game-name', 'Daily Tier List');
  const day = el('span', 'v-game-day'); day.hidden = true; name.appendChild(day);
  t.appendChild(name);
  t.appendChild(el('span', 'v-game-p', 'A new car list every day. Rank the cars from S to F and see how niche your taste is.'));
  const go = el('span', 'v-game-go'); go.appendChild(el('span', '', 'Play today’s list'));
  const arw = el('i', 'tl-arw'); arw.setAttribute('aria-hidden', 'true'); go.appendChild(arw);
  a.append(tiers, t, go); s.appendChild(a);
  if (!LIVE_URLS) {
    const core = window.RSTier && window.RSTier.core;
    if (core && core.SAMPLE) paintHomeGame(a, { today: null, set: null, practice: core.SAMPLE });
  } else if (HOME_GAME && Date.now() - HOME_GAME.at < 600000) paintHomeGame(a, HOME_GAME.j);
  else {
    fetch('/api/tier', { headers: { accept: 'application/json' } })
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (!j) return; HOME_GAME = { j, at: Date.now() }; paintHomeGame(a, j); })
      .catch(() => {});
  }
  return s;
}
function renderHome(){
  const pg = $('pg-front'); pg.textContent = ''; document.title = 'RoadStar';
  const c = el('div', 'n-container'); pg.appendChild(c);
  c.appendChild(liveSlot('bar'));
  if (!LIVE_URLS) c.appendChild(livePreview());
  c.appendChild(homeTools());
  c.appendChild(homeGame());
  const vs = el('section', 'v-sec');
  vs.appendChild(vHead('Latest videos', 'New Shorts every week from our YouTube channel. Tap one to watch it here.', '#videos', 'See all videos'));
  if (V_SHORTS.length) { const g = el('div', 'v-shelf'); V_SHORTS.slice(0, 6).forEach((v, i) => g.appendChild(vCard(v, i, V_SHORTS, 'short'))); vs.appendChild(g); }
  else vs.appendChild(vEmpty('Our newest videos are on YouTube.'));
  c.appendChild(vs);
  c.appendChild(liveBand(false));
  c.appendChild(keptSignup('front-page'));
  paintLive();
}

// ---------- Videos page ----------
function renderVideos(){
  const pg = $('pg-videos'); pg.textContent = ''; document.title = 'Videos · RoadStar';
  setDesc('Shorts and Dream Car LIVE replays from RoadStar, with new videos every week.');
  const c = el('div', 'n-container'); pg.appendChild(c);
  const h = el('div', 'n-section-head v-pagehead');
  h.appendChild(el('h1', 'd-l', 'Videos'));
  h.appendChild(el('p', 'body-l', 'Shorts from the RoadStar YouTube channel, newest first. New ones go up here every week.'));
  const a = el('div', 'v-pageacts');
  a.appendChild(vOut(V_LINKS.channel, 'rs-btn rs-btn--solid', 'Subscribe on YouTube'));
  a.appendChild(vOut(V_LINKS.tiktok, 'rs-btn rs-btn--outline', 'Follow on TikTok'));
  if (VID.updated) a.appendChild(el('span', 'v-updated', 'Updated ' + vDate(VID.updated, true)));
  h.appendChild(a); c.appendChild(h);
  if (!V_SHORTS.length) c.appendChild(vEmpty('Videos will show up here soon. Until then, they’re all on YouTube.'));
  // one row per series, in the order each series first appears (newest first)
  const order = [];
  V_SHORTS.forEach(v => { const k = v.series || ''; if (!order.includes(k)) order.push(k); });
  order.forEach(k => {
    const list = V_SHORTS.filter(v => (v.series || '') === k), ser = V_SERIES[k];
    const s = el('section', 'v-sec');
    s.appendChild(vHead(ser ? ser.name : 'More Shorts', ser ? ser.about : '', ser && ser.tool ? ser.tool.href : null, ser && ser.tool ? ser.tool.label : ''));
    const g = el('div', 'v-grid'); list.forEach((v, i) => g.appendChild(vCard(v, i, list, 'short'))); s.appendChild(g);
    c.appendChild(s);
  });
  if (V_STREAMS.length) {
    const s = el('section', 'v-sec');
    s.appendChild(vHead('Dream Car LIVE replays', 'Catch up on the streams you missed.', '#live', 'About the stream'));
    const g = el('div', 'v-grid v-grid--wide'); V_STREAMS.forEach((v, i) => g.appendChild(vCard(v, i, V_STREAMS, 'wide'))); s.appendChild(g);
    c.appendChild(s);
  }
  c.appendChild(keptSignup('front-page'));
}

// ---------- Live page ----------
function renderLive(){
  const pg = $('pg-live'); pg.textContent = ''; document.title = 'Dream Car LIVE · RoadStar';
  setDesc('Dream Car LIVE: tell us your dream car and we’ll look it up live on TikTok and YouTube, most nights.');
  const c = el('div', 'n-container'); pg.appendChild(c);
  c.appendChild(liveSlot('bar'));
  c.appendChild(liveBand(true));
  const how = el('section', 'v-sec');
  how.appendChild(vHead('How it works'));
  const ol = el('ol', 'v-steps');
  [['Join the stream', 'Open TikTok or YouTube while we’re live. Follow RoadStar and you’ll get a notification when we start.'],
   ['Drop your dream car in the chat', 'Any car from any era, from the one you plan to buy to the one you’ll only ever see in pictures.'],
   ['We look it up together', 'Your car goes up on screen for everyone on the stream to see and talk about.']]
    .forEach(([t, d]) => { const li = el('li'); li.appendChild(el('span', 'v-step-t', t)); li.appendChild(el('span', 'v-step-d', d)); ol.appendChild(li); });
  how.appendChild(ol); c.appendChild(how);
  if (V_STREAMS.length) {
    const s = el('section', 'v-sec');
    s.appendChild(vHead('Replays', 'Missed a stream? Watch it here.', '#videos', 'See all videos'));
    const g = el('div', 'v-grid v-grid--wide'); V_STREAMS.forEach((v, i) => g.appendChild(vCard(v, i, V_STREAMS, 'wide'))); s.appendChild(g);
    c.appendChild(s);
  }
  if (V_LINKS.discord) {
    const d = el('section', 'v-discord');
    const t = el('div'); t.appendChild(el('h2', 'h2', 'Keep talking cars between streams')); t.appendChild(el('p', '', 'Join the RoadStar Discord to share your cars and keep the conversation going.'));
    d.append(t, vOut(V_LINKS.discord, 'rs-btn rs-btn--solid rs-btn--lg', 'Join the Discord'));
    c.appendChild(d);
  }
  c.appendChild(keptSignup('front-page'));
  paintLive();
}

// The Videos menu's "Newest" column: the two newest Shorts, which open straight in the player.
(function fillMenuNewest(){
  const box = $('dd-videos-new'); if (!box) return;
  if (!V_SHORTS.length) { box.closest('.n-mega-col').hidden = true; return; }
  V_SHORTS.slice(0, 2).forEach((v, i) => {
    const b = el('button', 'n-mega-item v-mini'); b.type = 'button';
    b.appendChild(vThumb(v, 'short'));
    const t = el('span'); t.appendChild(document.createTextNode(v.car || v.title)); t.appendChild(el('small', '', vDate(v.date, true))); b.appendChild(t);
    b.onclick = () => { closeMenus(); openPlayer(V_SHORTS, i, 'short', document.querySelector('[aria-controls="dd-videos"]')); };
    box.appendChild(b);
  });
})();

// ---------- section, author and tag pages ----------
function listPage(head, list, empty){
  const pg = $('pg-section'); pg.textContent = '';
  const c = el('div', 'n-container'); pg.appendChild(c); c.appendChild(head);
  if (!posts) { c.appendChild(loadingBlock()); return; }
  if (!list.length) { c.appendChild(el('p', 'n-empty', empty)); return; }
  const r = el('div', 'n-list'); list.forEach(p => r.appendChild(listItem(p))); c.appendChild(r);
}
function renderSection(sec){
  document.title = SECTIONS[sec] + ' · RoadStar';
  const h = el('div', 'n-section-head'); h.appendChild(el('h1', 'd-l', SECTIONS[sec])); h.appendChild(el('p', 'body-l', SECTION_DESC[sec]));
  listPage(h, live().filter(p => p.section === sec), 'No ' + SECTIONS[sec].toLowerCase() + ' stories yet.');
}
function renderAuthor(uid){
  const s = staff[uid] || {}; const name = s.byline || 'RoadStar writer'; document.title = name + ' · RoadStar';
  const h = el('div', 'n-section-head n-author'); h.appendChild(avatar(uid, name, 96));
  const t = el('div'); t.appendChild(el('h1', 'd-l', name)); if (s.title) t.appendChild(el('p', 'label muted', s.title)); if (s.bio) t.appendChild(el('p', 'body-l', s.bio)); h.appendChild(t);
  listPage(h, live().filter(p => p.authorId === uid), 'No published stories yet.');
}
function renderTag(slug){
  const list = live().filter(p => (p.tags || []).some(t => slugify(t) === slug));
  const name = (list[0] && (list[0].tags || []).find(t => slugify(t) === slug)) || slug.replace(/-/g, ' ');
  document.title = name + ' · RoadStar';
  const h = el('div', 'n-section-head'); h.appendChild(el('span', 'label muted', 'Tagged')); h.appendChild(el('h1', 'd-l', name)); h.appendChild(el('p', 'body-l', list.length + (list.length === 1 ? ' story' : ' stories')));
  listPage(h, list, 'No stories with this tag yet.');
}

// ---------- article ----------
function articleNode(p){
  const art = el('article', 'n-article' + (p.section === 'opinion' ? ' is-opinion' : ''));
  art.appendChild(kicker(p)); art.appendChild(el('h1', 'd-l', p.title || 'Untitled'));
  if (p.dek) art.appendChild(el('p', 'dek body-l', p.dek));
  const bl = byline(Object.assign({ published: Date.now() }, p), true);
  if (p.authorId) { const row = el('div', 'byrow'); row.appendChild(avatar(p.authorId, authorName(p), 44)); const t = el('div'); t.appendChild(bl); const s = staff[p.authorId]; if (s && s.title) t.appendChild(el('div', 'caption muted', s.title)); row.appendChild(t); art.appendChild(row); }
  else art.appendChild(bl);
  if (imgSrc(p)) { const f = el('figure', 'n-hero'); f.appendChild(thumb(p)); const fc = el('figcaption', 'caption muted'); fc.appendChild(creditNode(p.image.credit)); if (fc.textContent) f.appendChild(fc); art.appendChild(f); }
  const body = el('div', 'n-body'); renderBlocks(blocksOf(p), body); art.appendChild(body);
  if ((p.tags || []).length) { const t = el('div', 'n-tags'); t.appendChild(el('span', 'label muted', 'Tags')); p.tags.forEach(x => t.appendChild(link('#tag-' + slugify(x), 'rs-pill rs-pill--outline', x))); art.appendChild(t); }
  return art;
}
function renderStory(id){
  const pg = $('pg-story'); pg.textContent = '';
  const c = el('div', 'n-container'); pg.appendChild(c);
  if (!posts) { c.appendChild(loadingBlock()); return; }
  const p = posts.find(x => x.id === id);
  const early = p && p.published > Date.now();
  if (!p || (early && !isEditor())) { const e = el('div', 'n-empty'); e.appendChild(el('h1', 'h1', 'Story not found')); e.appendChild(el('p', '', 'It may have been moved or unpublished.')); e.appendChild(link('#home', 'rs-btn rs-btn--solid', 'Go to the front page')); c.appendChild(e); return; }
  document.title = ((p.seo && p.seo.title) || p.title) + ' · RoadStar';
  if (early) { const b = el('div', 'n-article ed-banner'); b.textContent = 'Scheduled for ' + fmtWhen(p.published) + '. Only editors can see it until then.'; c.appendChild(b); }
  c.appendChild(articleNode(p));
  if (isStaff() && window.CMS) { const e = window.CMS.storyTools(p); if (e) c.appendChild(e); }
  const all = live();
  const more = all.filter(x => x.id !== p.id && x.section === p.section).slice(0, 3);
  const others = more.length ? more : all.filter(x => x.id !== p.id).slice(0, 3);
  if (others.length) { const r = el('section', 'n-row n-more'); r.appendChild(rowHead(more.length ? 'More ' + (SECTIONS[p.section] || 'stories').toLowerCase() : 'More stories', more.length ? '#' + p.section : '#home')); const g = el('div', 'n-grid3'); others.forEach(x => g.appendChild(card(x))); r.appendChild(g); c.appendChild(r); }
  c.appendChild(keptSignup('story-page'));
}

// ---------- optional sections (see modules/) ----------
// Each module adds { pages, group, kind, route(hash) } here; the build only includes modules switched on in build5.py.
const MODULES = [];


// ---------- info pages: About, Contact, Terms, Privacy, Photo credits ----------
// Each one is a real page at its own address (/about, /contact, /terms, /privacy, /credits).
// Text uses the same simple format as stories: ## heading, ### subheading, "- " list items,
// **bold**, [text](https://link), [text](mailto:address) and [text](#page).
const CONTACT_EMAIL = 'roadstarjournal@gmail.com';
const MAILTO = '[' + CONTACT_EMAIL + '](mailto:' + CONTACT_EMAIL + ')';
const INFO = {
  about: { title: 'About RoadStar', md: `
RoadStar is made by RoadStar Media for people who love to drive.

We make short videos about cars, with new ones on our [Videos](#videos) page every week. Most nights we go live for [Dream Car LIVE](#live) on TikTok and YouTube, where you tell us your dream car and we look it up together on screen.

We also make free tools for drivers: the [Automotive Safe Pricing Tool](#tools-safe-pricing), which shows what a car really costs each month and the pay it takes to afford it, the [Car Budget Planner](#tools-car-budget), which starts with what you can spend each month and shows the most car it buys, the [Loan Calculator](#tools-loan-calculator), which shows the payment, interest and payoff for any loan, and the [Paycheck Planner](#tools-paycheck-planner), which works out your take-home pay and helps you budget around it, car included.

RoadStar Media is building more for drivers, and this is where it starts. To hear what’s next, [sign up for updates](#sign-up).

Got a car we should cover, a correction or a question? [Get in touch](#contact).` },

  contact: { title: 'Contact', dek: 'Story tips, corrections, press and advertising.', md: `
The best way to reach RoadStar is by email: ${MAILTO}

We read everything that comes in. To help us get to your message quickly, start the subject line with one of these:

- **Tip:** a story we should cover. Links and photos help.
- **Correction:** the story’s title and what we got wrong.
- **Press:** press releases, launch invitations and review-car loans.
- **Advertising:** advertising and partnerships.
- **Photo:** if a photo on RoadStar is yours and it’s credited wrongly or used without your permission, tell us which story and we’ll fix it or take it down.
- **Privacy:** requests about information we hold about you. Our [privacy policy](#privacy) explains what that is.

Writers who’d like to contribute are welcome to email too, with a few links to your work.` },

  terms: { title: 'Terms of use', updated: 'December 21, 2026', md: `
These terms cover your use of RoadStar Journal at roadstarjournal.com (“RoadStar”, “we”, “us”), published by RoadStar Media. By using the site you agree to them. If you don’t agree, please don’t use the site.

## Our content

Stories, reviews, opinion columns, our tools, our own photos and the design of the site belong to RoadStar Media or the people who created them, and are protected by copyright.

You’re welcome to read, share links to our stories, and quote short passages with credit to RoadStar and a link back. Please don’t copy whole stories, republish our content elsewhere or use it commercially without our written permission.

Some photos are by other photographers and used under free licences such as Creative Commons. The photographer and licence are shown with each photo and on our [Photo credits](#credits) page, and those licences govern how you can reuse those photos.

## Information, not advice

Our stories, reviews and buyer’s guides are for information and entertainment. Prices, specifications, recalls and availability change, so check with the manufacturer, a dealer or a qualified mechanic before you buy, repair or modify a vehicle. Opinion columns are the writer’s own views.

Nothing on RoadStar encourages unsafe or illegal driving. Obey the law, and save flat-out driving for the track.

## Car names and trademarks

Car makes, model names and logos are trademarks of their owners. We use them only to identify the vehicles we write about. RoadStar isn’t affiliated with or endorsed by any manufacturer unless a story says so.

## Tools

Our tools (the Automotive Safe Pricing Tool, the Car Budget Planner, the Loan Calculator and the Paycheck Planner) give estimates, not financial or tax advice. Your real rate, taxes, insurance and running costs depend on your credit, the car and where you live, so check the numbers with your lender and dealer before you buy.

The Paycheck Planner's taxes are estimates for wages from one job, using 2026 federal and state rates. Your pay stub, your employer or a tax professional has the final word.

The Car Budget Planner's searches and AI prompt are starting points. We don't control what Google or any AI assistant shows you, so check prices, listings and advice for yourself.

## Using the site responsibly

Please don’t:

- try to get into staff areas or accounts that aren’t yours
- interfere with the site’s security or how it runs, including by overloading it
- copy content in bulk with automated tools (normal search-engine indexing is fine)
- use the site for anything unlawful

## RoadStar profiles

You need to be 13 or older to make a RoadStar profile. Saved reports are estimates for your own planning, not financial advice. Choose a username that isn’t offensive and doesn’t pretend to be someone else, and keep your sign-in codes to yourself. We can change a username or remove a profile that breaks these terms. You can delete your profile at any time on your profile page.

## Staff accounts

Staff accounts are by invitation from RoadStar. If you have one, keep your password to yourself and tell us right away if you think someone else has used your account. We can change or remove access at any time.

## Ads and links to other sites

RoadStar shows ads served by Google and other advertisers, and our stories link to other websites. We don’t control those ads or sites and aren’t responsible for their content, products or privacy practices. An ad on RoadStar isn’t an endorsement.

## Corrections

We work to get things right. If you spot a mistake, [tell us](#contact) and we’ll look into it.

## No guarantees

The site and everything on it are provided “as is” and “as available”. As far as the law allows, we make no promise that the site will always be available, error-free or secure, or that its content is complete or up to date.

## Limits on our liability

As far as the law allows, RoadStar Media isn’t liable for any indirect, incidental or consequential loss arising from your use of the site, or from decisions you make based on its content. Some places don’t allow these limits, so they may not apply to you.

## Changes to these terms

We may update these terms from time to time. The date at the top of this page shows the latest version, and using the site after a change means you accept the updated terms.

## Governing law

These terms are governed by the laws of the State of Texas, United States.

## Contact

Questions about these terms: ${MAILTO}` },

  privacy: { title: 'Privacy policy', updated: 'December 22, 2026', md: `
RoadStar Journal (roadstarjournal.com) is published by RoadStar Media. This policy explains what the site collects, why, who else receives it and the choices you have. If you have a question, email ${MAILTO}.

## The short version

- You don’t need an account to read RoadStar or play its games, and we don’t ask readers for their real name.
- If you sign up for updates, we keep your email address to send you RoadStar updates, and we get an alert with your address when you sign up.
- Our car tools (the Automotive Safe Pricing Tool, the Car Budget Planner, the Loan Calculator and the Paycheck Planner) work entirely in your browser. The Paycheck Planner also keeps your pay and budget in your browser’s storage on your device, so they’re there when you come back; we never receive them, and Start over clears them. What you type into them isn’t sent to us or saved, unless you choose Save to my profile. If you use Copy link, your numbers go into that link, so anyone you share it with can see them (the Car Budget Planner leaves out your ZIP code). If you use a Search Google button in the Car Budget Planner, your browser opens Google with those search words, which can include the ZIP code you entered.
- The Daily Tier List doesn’t need an account. If you choose to make a RoadStar profile, we keep your username, your email address, the lists you play and any tool reports you save. Without one, your browser keeps a random game ID and your past lists. We store each list you lock in with that ID and a scrambled version of your internet address, and we only ever show everyone’s combined totals.
- Our videos come from YouTube. Their pictures load from YouTube’s servers, and a video loads from YouTube only when you open it. YouTube’s privacy policy covers what it collects then.
- We show ads from Google. Google and its partners use cookies to choose and measure those ads, including ads based on your visits to this and other websites. You can turn personalized ads off, as explained under Advertising below.

## What we collect

### When you read the site

- **Technical information.** Like every website, our servers receive your IP address, your browser and device type, the address of the page you asked for and the time. Our hosting provider keeps this in server logs for a limited time, to run the site and protect it from abuse.
- **Visit counts.** We use Vercel Web Analytics to count page views and see which pages people visit and where they came from. It doesn’t use cookies. It tells visits apart with a code made from each request that resets every day, so it can’t follow you from day to day or across other websites. We don’t set tracking cookies of our own; the advertising cookies described below are set by Google and other ad companies.

### When you watch a video

Videos on RoadStar are hosted on YouTube. The pictures for each video load from YouTube’s servers, so YouTube receives technical information such as your IP address. When you open a video, it plays in YouTube’s privacy-enhanced player, and YouTube receives information about your viewing, which it handles under [Google’s privacy policy](https://policies.google.com/privacy). Links to TikTok, YouTube and Discord take you to those sites, where their own policies apply.

To show a “Live now” button, the site checks every minute whether RoadStar is live on TikTok or YouTube. Our server asks TikTok and YouTube about our own accounts; nothing about you is sent in that check.

### When you play the Daily Tier List

- **On your device.** Your browser stores a random game ID, the lists you’ve made and your scores, so you can see your results and streak again. You can clear them by clearing this site’s data in your browser.
- **On our server.** When you lock in a list, we store your tiers, the game ID, how long you took, and a scrambled (hashed) version of your internet address. We use the scrambled address only to limit how many lists one connection can add to the day’s totals, and it can’t be turned back into your address.
- **What others see.** Pages and videos show only combined totals for each car, such as how many players put it in S. Your own list and score are shown only to you, unless you share them.
- **Kept for:** your single list for 90 days. After that only the combined totals stay, unless you have a RoadStar profile (below).

### If you make a RoadStar profile

A profile is optional. It keeps your Daily Tier List history and the car reports you save, so they aren’t lost with your browser.

- **What we keep:** the username you choose, your email address, the lists you lock in, your scores, when you made the profile and when you last used it. From these we work out things like streaks. When you make a profile, lists you played in that browser in the last 90 days are added to it.
- **Saved tool reports:** a report is saved only when you press Save. It holds the numbers in the tool at that moment, such as a car’s price, your loan rate and your monthly budget, and the name you give it. The Car Budget Planner’s ZIP code isn’t saved. We use reports only to show them back to you, and we don’t use them for ads or share them. Our staff pages show how many reports a profile has, not what’s in them.
- **How you sign in:** we email you a 6-digit code. There’s no password. To stop abuse, we keep a scrambled version of your email and internet address for about a day after you ask for a code.
- **Who sees it:** you and RoadStar’s owner. Your username, email and reports aren’t shown to other people.
- **Emails:** we email you sign-in codes when you ask for them. We send RoadStar updates only if you tick the box for them, and you can turn them off on your profile page.
- **Deleting it:** choose Delete my profile on your profile page, or email us. That removes your username, email, saved lists, saved reports and sign-in, and stops update emails.

### When you email us

We receive your email address and whatever you include in your message. We use it to reply and to act on your request, such as a correction or a photo credit.

### If you sign up for updates

The Sign up for updates form, on its own page, on the front page and at the end of stories, asks for your email address and your agreement to get updates from RoadStar: news about the site, the company, and ways to get involved. We store your address and a record of your consent (when and where you signed up and the wording you agreed to), so we can show what you asked for.

When you sign up, we send ourselves an alert with your address, by email through Resend and, if we use it, in a private RoadStar channel on Discord, so we know who has joined. We use your address only to send RoadStar updates. You can unsubscribe at any time, and every email will include a way to do it.

### If you’re on the RoadStar staff

Writers and editors have accounts, which RoadStar creates by invitation. For these we keep your name, email address and password (stored only in scrambled, hashed form by our sign-in provider), the profile details you add (title, short bio and photo), the stories you write and edit, and a sign-in cookie that keeps you signed in. Your name, title, bio, photo and published stories appear publicly on the site. The Pit Wall also keeps a backup of an unsaved draft in your browser, so you don’t lose work.

## Cookies and similar technologies

- **Sign-in cookie:** set only when you sign in to a RoadStar profile or a staff account. It keeps you signed in.
- **Browser storage:** used for staff draft backups and for your Daily Tier List game ID, lists and scores. It stays on your device.
- **Video player:** when you open a video, YouTube’s player may store information in your browser.
- **Advertising cookies:** set by Google and other ad companies to show and measure ads. See the next section.

You can block or delete cookies in your browser settings. The site still works for reading if you do, but you won’t be able to sign in.

## Advertising

RoadStar uses Google AdSense to show ads.

- Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites.
- Google’s use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the internet.
- You can opt out of personalized advertising by visiting Google’s [Ads Settings](https://www.google.com/settings/ads).
- Other companies may also serve ads on RoadStar through Google. You can opt out of many third-party vendors’ use of cookies for personalized advertising at [www.aboutads.info/choices](https://www.aboutads.info/choices/), or, in Europe, at [www.youronlinechoices.eu](https://www.youronlinechoices.eu/).
- Google explains how it uses information from websites that show its ads in [How Google uses information from sites or apps that use our services](https://policies.google.com/technologies/partner-sites).

If you opt out, you’ll still see ads, but they won’t be based on your browsing. Ads that aren’t personalized can still use cookies for things like limiting how often you see the same ad and preventing fraud.

If you visit from the European Economic Area, the United Kingdom or Switzerland, you’ll be asked whether you agree to cookies being used for personalized ads, and you can change your choice later.

An ad on RoadStar isn’t an endorsement of the product or company it promotes.

## Who else receives information

We use these companies to run the site. They handle information only to provide their service to us:

- **Vercel** hosts the site, stores its photos and counts page visits.
- **Neon** runs our database and sign-in, emails sign-in codes, and stores Daily Tier List results, RoadStar profiles and saved reports.
- **Google** serves ads, as described above, and provides our email. Its **YouTube** service hosts and plays our videos.
- **Wikimedia Commons** hosts some of the car photos in the Daily Tier List. Your browser loads those straight from Wikimedia, which sees your visit the way any website would.
- **Resend** sends us an email alert when someone signs up for updates, and **Discord** may carry the same alert to a private RoadStar channel.
- **An email service** such as Mailchimp will hold our email list and send updates on our behalf once we start sending them.

We may also share information if the law requires it, or if it’s needed to protect RoadStar, our staff or our readers. We don’t sell the details our staff or the people who email us give us.

## How long we keep information

- **Server logs:** for a limited time, set by our hosting provider.
- **Emails:** as long as we need them to deal with your message.
- **Email sign-ups:** until you unsubscribe or ask us to delete your address. If you unsubscribe, we keep a note of that so we don’t email you again, unless you ask us to delete it too.
- **Staff accounts:** while the account is active. When someone leaves, we remove their access, and delete their account if they ask.
- **Sign-up alerts:** in our email inbox or Discord channel until we delete them.
- **Daily Tier List:** each list for 90 days, then only the combined totals for each day.
- **RoadStar profiles and saved reports:** until you delete yours or ask us to. If you had signed up for update emails, we keep a note that you unsubscribed so we don’t email you again, unless you ask us to delete that too.

## Your choices and rights

Depending on where you live, including the European Economic Area, the United Kingdom and some US states, you may have the right to ask what personal information we hold about you, to get a copy, to have it corrected or deleted, or to object to how it’s used. Email ${MAILTO} and we’ll respond within the time the law allows. We may need to confirm your identity first.

Most of what we hold is RoadStar profiles and saved reports, staff account details, email sign-ups and emails people send us.

## Children

RoadStar is for a general audience and isn’t directed at children under 13. We don’t knowingly collect personal information from children under 13. If you believe a child has sent us personal information, email us and we’ll delete it.

## Security

The whole site uses encrypted connections (HTTPS). Staff passwords are stored only in hashed form, and the Pit Wall, RoadStar’s staff area, checks each person’s role before showing or changing anything. No website can promise perfect security, but we work to protect what we hold.

## Changes to this policy

When we change this policy, we’ll update the date at the top of this page.

## Contact

Questions or requests about privacy: ${MAILTO}` },

  credits: { title: 'Photo credits', md: `
Some photos on RoadStar come from Wikimedia Commons under free licences (CC BY, CC BY-SA, CC0 or public domain). Photos supplied by car makers for news coverage are credited to them. Each photographer or source and licence are shown with the photo.

We cropped some photos and blurred number plates and lettering. Edited share-alike photos are shared under the same licence.

If a photo is yours and the credit is wrong, [let us know](#contact).` }
};
// ---------- Sign up for updates ----------
// A reader shares an email address and says yes to RoadStar updates. The live site saves it with a record
// of their consent and alerts the owner (api/subscribe.js). The wording must match api/_lib/consent.js.
const JOIN_LISTS = { newsletter: 'Updates from RoadStar: news about the site, the company, and ways to get involved' };
const JOIN_STATEMENT = 'RoadStar Media will email you only the updates you agreed to. You can unsubscribe at any time, and every email will include a way to do it.';
let joinN = 0;
// source: 'signup-page' (the Sign up for updates page), 'front-page' or 'story-page' (the box at the end of those pages)
function joinForm(source){
  const f = el('form', 'n-join'); f.noValidate = true;
  const id = 'join-' + (++joinN);
  const lab = el('label', 'n-join-lab', 'Email address'); lab.htmlFor = id;
  const row = el('div', 'n-join-row');
  const inp = el('input'); inp.type = 'email'; inp.id = id; inp.autocomplete = 'email'; inp.placeholder = 'you@example.com'; inp.maxLength = 254;
  const btn = el('button', 'rs-btn rs-btn--solid', 'Sign me up'); btn.type = 'submit';
  row.append(inp, btn);
  const ck = el('label', 'n-join-check'); const box = el('input'); box.type = 'checkbox'; box.name = 'newsletter'; box.checked = false;
  ck.append(box, el('span', '', 'Yes, send me updates from RoadStar: news about the site, the company, and ways to get involved.'));
  const hp = el('div', 'n-hp'); hp.setAttribute('aria-hidden', 'true');
  const hpi = el('input'); hpi.type = 'text'; hpi.name = 'website'; hpi.tabIndex = -1; hpi.autocomplete = 'off'; hp.appendChild(hpi);
  const err = el('p', 'n-join-err'); err.setAttribute('role', 'alert'); err.hidden = true;
  const note = el('p', 'n-join-note');
  note.append(JOIN_STATEMENT + ' ');
  const pl = el('a', '', 'Privacy policy'); pl.href = pathHref('#privacy'); note.appendChild(pl);
  f.append(lab, row, ck, hp, err, note);
  const fail = msg => { err.textContent = msg; err.hidden = false; };
  f.onsubmit = async e => {
    e.preventDefault(); err.hidden = true;
    const email = inp.value.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fail('Enter a valid email address.'); inp.focus(); return; }
    if (!box.checked) { fail('Tick the box to say yes to RoadStar updates.'); box.focus(); return; }
    btn.disabled = true; btn.textContent = 'Signing you up…';
    try {
      const payload = { email, lists: { newsletter: true }, source, page: location.pathname + location.hash, website: hpi.value };
      if (window.RS_SUBSCRIBE) await window.RS_SUBSCRIBE(payload);
      else { try { const k = 'roadstar-test.signups'; const all = JSON.parse(localStorage.getItem(k) || '[]'); all.push(Object.assign({ at: Date.now() }, payload)); localStorage.setItem(k, JSON.stringify(all)); } catch (x) {} }
      const done = el('div', 'n-join-done'); done.setAttribute('role', 'status');
      done.appendChild(el('p', 'n-join-done-h', 'You’re signed up.'));
      done.appendChild(el('p', '', 'We’ll send RoadStar updates to ' + email + '.'));
      done.appendChild(el('p', 'n-join-note', window.RS_SUBSCRIBE ? 'Changed your mind? Email ' + CONTACT_EMAIL + ' and we’ll remove you.' : 'Test version: saved in this browser only.'));
      f.replaceWith(done);
    } catch (x) {
      btn.disabled = false; btn.textContent = 'Sign me up';
      fail((x && x.message) || 'That didn’t go through. Try again in a moment.');
    }
  };
  return f;
}
// The box at the end of the front page and of each story.
function signupBand(source){
  const s = el('section', 'n-signup'); s.setAttribute('aria-label', 'Sign up for updates');
  const t = el('div');
  t.appendChild(el('span', 'label muted', 'Sign up for updates'));
  t.appendChild(el('h2', 'h1', 'Be first to hear what’s next at RoadStar'));
  t.appendChild(el('p', '', 'New videos, tools and ways to get involved, sent to your inbox.'));
  s.append(t, joinForm(source));
  return s;
}
// The front page and stories redraw when new data arrives; reusing the same box keeps whatever a
// reader has typed (or the "You’re signed up" message) instead of wiping it.
const signupKept = {};
function keptSignup(source){ return signupKept[source] || (signupKept[source] = signupBand(source)); }
function renderSignup(){
  const pg = $('pg-info'); pg.textContent = ''; document.title = 'Sign up for updates · RoadStar';
  const c = el('div', 'n-container'); pg.appendChild(c);
  const art = el('article', 'n-article n-info');
  art.appendChild(el('h1', 'd-l', 'Sign up for updates'));
  art.appendChild(el('p', 'dek body-l', 'RoadStar is just getting started. Share your email and we’ll keep you posted as it grows: new videos, new tools and features, and ways to get involved.'));
  art.appendChild(joinForm('signup-page'));
  c.appendChild(art);
}
function renderInfo(key){
  const info = INFO[key], pg = $('pg-info'); pg.textContent = '';
  document.title = info.title + ' · RoadStar';
  const c = el('div', 'n-container'); pg.appendChild(c);
  const art = el('article', 'n-article n-info');
  art.appendChild(el('h1', 'd-l', info.title));
  if (info.dek) art.appendChild(el('p', 'dek body-l', info.dek));
  if (info.updated) art.appendChild(el('p', 'caption muted n-updated', 'Last updated ' + info.updated));
  const body = el('div', 'n-body'); renderBlocks(mdToBlocks(info.md), body); art.appendChild(body);
  c.appendChild(art);
}



// ---------- tools ----------
// The Automotive Safe Pricing Tool (/tools/safe-pricing): a car affordability calculator that runs
// entirely in the reader's browser. Its own files, js/safe-pricing.js and css/safe-pricing.css,
// are kept exactly as handed over (source: v5/vendor/safe-pricing/). This part only gives it a page
// in the site: the address, the Tools menu, the page title and description, and the footer label.
const TOOL_TITLE = 'Automotive Safe Pricing Tool | RoadStar Journal';
const TOOL_DESC = 'Name a car’s price and your real costs. See the monthly payment, the interest, the full cost to own, and the income it takes to keep the car at 10% of what you make.';
let siteDesc = null;
// Each page can have its own search description; every other page goes back to the site's.
function setDesc(d){
  const m = document.querySelector('meta[name="description"]'); if (!m) return;
  if (siteDesc === null) siteDesc = m.getAttribute('content') || '';
  m.setAttribute('content', d == null ? siteDesc : d);
}
function renderSafePricing(){
  document.title = TOOL_TITLE; setDesc(TOOL_DESC);
  const host = $('stb-host');
  if (window.RSSafePricing) {
    // Safe to call on every visit: the first call builds the tool, later calls reuse it.
    try { const old = host.querySelector('.n-empty'); if (old) old.remove(); window.RSSafePricing.mount(host); } catch (e) { console.error(e); }
    // tools_viz.js: the interest figures move into "The Loan"; then Every Loan, Every Budget.
    try { toolLoanInterest(); } catch (e) { console.error(e); }
    try { waysMount(); } catch (e) { console.error(e); }
    if (window.RSProfile) window.RSProfile.tool('safe-pricing', host);
    if (host.querySelector('.stb')) return;
  }
  if (host.querySelector('.n-empty') || host.querySelector('.stb')) return;
  const d = el('div', 'n-empty');
  d.appendChild(el('h2', 'h2', 'The pricing tool didn’t load'));
  d.appendChild(el('p', '', 'Reload the page to try again. If it still doesn’t show, clear this site’s cached files and reload.'));
  host.appendChild(d);
}

// The Car Budget Planner (/tools/car-budget): budget-first tool, built in the site (budget.js).
const BP_TITLE = 'Car Budget Planner | RoadStar Journal';
const BP_DESC = 'Start with what you can spend on a car each month. See what’s left for the payment after gas, insurance and upkeep, the most car it buys, and searches to find it.';
function renderCarBudget(){
  document.title = BP_TITLE; setDesc(BP_DESC);
  try { bpMount($('bp-host')); } catch (e) { console.error(e); }
  if (window.RSProfile) window.RSProfile.tool('car-budget', $('bp-host'));
}

// The Loan Calculator (/tools/loan-calculator, 21 Dec 2026): its own file, js/loan.js (window.RSLoan).
const LN_TITLE = 'Loan Calculator | RoadStar Journal';
const LN_DESC = 'Free car loan calculator: monthly payment, total interest and payoff date. Compare loans, see what you can borrow, and what extra payments save, with charts that change as you type.';
function renderLoan(){
  document.title = LN_TITLE; setDesc(LN_DESC);
  const host = $('ln-host');
  if (window.RSLoan) { try { window.RSLoan.mount(host); if (window.RSProfile) window.RSProfile.tool('loan-calculator', host); return; } catch (e) { console.error(e); } }
  if (host.querySelector('.n-empty, .ln')) return;
  const d = el('div', 'n-empty'); d.appendChild(el('h2', 'h2', 'The Loan Calculator didn’t load')); d.appendChild(el('p', '', 'Reload the page to try again.')); host.appendChild(d);
}

// The Paycheck Planner (/tools/paycheck-planner, 22 Dec 2026): its own file, js/paycheck.js (window.RSPay).
const PP_TITLE = 'Paycheck Planner | RoadStar Journal';
const PP_DESC = 'Free paycheck and budget planner: your 2026 take-home pay after federal, state, Social Security and Medicare taxes, then a monthly budget with your car costs in it.';
function renderPay(){
  document.title = PP_TITLE; setDesc(PP_DESC);
  const host = $('pp-host');
  if (window.RSPay) { try { window.RSPay.mount(host); return; } catch (e) { console.error(e); } }
  if (host.querySelector('.n-empty, .pp')) return;
  const d = el('div', 'n-empty'); d.appendChild(el('h2', 'h2', 'The Paycheck Planner didn’t load')); d.appendChild(el('p', '', 'Reload the page to try again.')); host.appendChild(d);
}

// ---------- tools: "Every Loan, Every Budget" ----------
// A section the site adds to the pricing tool, under "Interest Over the Life of the Loan". It uses the
// tool's own math (RSSafePricing.instance.read / calc), so its numbers always match the results panel,
// and shows the car across every loan length (up and down) and share of income (left and right), four
// ways: a grid, a compass, yearly bars and an income curve. Tapping any option sets the tool to it.
// It lives in the site rather than in safe-pricing.js, so a new copy of the tool doesn't remove it.
const WAYS_TERMS = [36, 48, 60, 72, 84];
const WAYS_VIEWS = [['grid', 'Grid'], ['compass', 'Compass'], ['bars', 'Bars'], ['curve', 'Curve']];
// Only the grid is shown for now (owner's choice, 1 Dec 2026). Add 'compass', 'bars' or 'curve' here to bring
// them back; with more than one, tabs appear above the view.
const WAYS_ON = ['grid'];
const WAYS_COLS = [5, 8, 10, 12, 15, 20];
const WAYS_STEP = 2;  // the compass moves 2 points of income share at a time (10% → 12%)
const WY = { black: '#000000', steel: '#6B6E73', chrome: '#C9CBD0', grid: '#E2E3E6', smoke: '#F2F2F4', red: '#AD0304', white: '#FFFFFF', rampLo: [242, 242, 244], rampHi: [171, 174, 180] };
let waysView = 'grid', waysRaf = 0, waysHooked = false;
const waysShown = () => WAYS_VIEWS.filter(x => WAYS_ON.indexOf(x[0]) >= 0);
try { const s = localStorage.getItem('rs-ways-view'); if (waysShown().some(x => x[0] === s)) waysView = s; } catch (e) {}
if (WAYS_ON.indexOf(waysView) < 0) waysView = WAYS_ON[0];

function wyEl(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function wySvg(tag, attrs) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
const wyMoney = n => '$' + Math.round(n).toLocaleString('en-US');
function wyK(n) {
  n = Math.round(n);
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (n >= 1e4) return '$' + Math.round(n / 1000) + 'K';
  if (n >= 1e3) return '$' + (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return '$' + n;
}
// A money amount written out in full, with a shorter form that phones show instead.
function wyAmt(n, suffixFull, suffixShort) {
  const s = wyEl('span', 'wy-amt');
  s.appendChild(wyEl('span', 'wy-full', wyMoney(n) + (suffixFull || '')));
  s.appendChild(wyEl('span', 'wy-short', wyK(n) + (suffixShort == null ? (suffixFull || '') : suffixShort)));
  return s;
}
const wyMonths = n => n + ' months';
const wyYears = n => (n % 12 ? (n / 12).toFixed(1) : n / 12) + ' years';

function waysData() {
  const api = window.RSSafePricing && window.RSSafePricing.instance;
  if (!api || !api.read || !api.calc) return null;
  const v = api.read();
  const memo = {};
  const at = (term, pct) => { const k = term + ':' + pct; return memo[k] || (memo[k] = api.calc(Object.assign({}, v, { term: term, pct: pct }))); };
  const base = at(v.term, v.pct);
  const payOnly = v.basis === 'payment';
  return { v: v, at: at, base: base, salary: v.income > 0 ? v.income : 0, payOnly: payOnly, costWord: payOnly ? 'in payments' : 'to own' };
}
// The grid centers on your pick and moves with it (owner's request, 5 Dec 2026): five loan lengths 12 months
// apart (up and down) and five shares of income 2 points apart (left and right), your pick in the middle.
// Near the limits (6–120 months, 1–100%) the window slides over so it still shows five, with your pick in it.
const WAYS_N = 5, WAYS_TERM_STEP = 12, WAYS_PCT_STEP = 2;
function wyWindow(pick, step, min, max) {
  const room = (a, b) => Math.floor((b - a) / step + 1e-9);
  let below = Math.min(Math.floor(WAYS_N / 2), room(min, pick));
  const above = Math.min(WAYS_N - 1 - below, room(pick, max));
  below = Math.min(WAYS_N - 1 - above, room(min, pick));
  const out = [];
  for (let i = -below; i <= above; i++) out.push(Math.round((pick + i * step) * 10) / 10);
  return out;
}
function waysCols(pct) { return wyWindow(pct, WAYS_PCT_STEP, 1, 100); }
function waysRows(term) { return wyWindow(term, WAYS_TERM_STEP, 6, 120); }
// Is the tool's "Check your own salary" box on the page? (switched off 5 Dec 2026)
function wySalaryBox() { const b = document.getElementById('stb-r-check'); return !!b && !b.hidden; }
const wyShareTag = p => p === 10 ? 'safe' : p === 15 ? 'stretch' : '';

// Point the tool at a loan length and/or share; the tool re-renders and so does this section.
function waysSet(term, pct) {
  if (pct != null) {
    const r = document.getElementById('stb-pct');
    if (r && +r.value !== pct) { r.value = pct; r.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  if (term != null) {
    const b = document.querySelector('#stb-term button[data-v="' + term + '"]');
    if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
  }
  waysSchedule();
}
function waysSchedule() { if (!waysRaf) waysRaf = requestAnimationFrame(waysRender); }

function waysMount() {
  const root = document.getElementById('stb');
  if (!root || !window.RSSafePricing || !window.RSSafePricing.instance) return;
  let sec = document.getElementById('stb-sec-ways');
  if (!sec) {
    // after the interest section, or after "The Income You Need" when phones show it there (toolOrder)
    const after = document.getElementById('stb-sec-earn') || document.getElementById('stb-sec-interest'); if (!after) return;
    sec = wyEl('section', 'stb-sec wy'); sec.id = 'stb-sec-ways'; sec.setAttribute('aria-labelledby', 'stb-g-ways');
    const wrap = wyEl('div', 'stb-wrap'); sec.appendChild(wrap);
    const h = wyEl('h2', 'stb-h2 num'); h.id = 'stb-g-ways'; h.appendChild(wyEl('span')); h.appendChild(document.createTextNode('Every Loan, Every Budget')); wrap.appendChild(h);
    wrap.appendChild(wyEl('p', 'stb-sec-intro', 'Your car at the loan lengths and shares of income around your pick, with the interest each loan length costs. Up and down changes the loan by 12 months. Left and right changes the share of your income by 2%.'));
    const tabs = wyEl('div', 'stb-seg stb-seg--small wy-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Ways to see it');
    if (waysShown().length < 2) tabs.hidden = true;
    waysShown().forEach(([k, label]) => {
      const b = wyEl('button', '', label); b.type = 'button'; b.id = 'wy-tab-' + k; b.dataset.view = k;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'wy-panel');
      b.addEventListener('click', () => { waysView = k; try { localStorage.setItem('rs-ways-view', k); } catch (e) {} waysSchedule(); });
      tabs.appendChild(b);
    });
    tabs.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const vs = waysShown(), i = vs.findIndex(x => x[0] === waysView), n = vs.length;
      waysView = vs[(i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n][0];
      try { localStorage.setItem('rs-ways-view', waysView); } catch (err) {}
      waysRender(); const t = document.getElementById('wy-tab-' + waysView); if (t) t.focus();
    });
    wrap.appendChild(tabs);
    const panel = wyEl('div', 'wy-panel'); panel.id = 'wy-panel'; if (waysShown().length > 1) panel.setAttribute('role', 'tabpanel'); wrap.appendChild(panel);
    after.after(sec);
  }
  if (!waysHooked) {
    waysHooked = true;
    // The tool re-renders on these; ours follows a frame later so it reads the new values.
    ['input', 'change', 'click', 'focusout'].forEach(t => root.addEventListener(t, waysSchedule));
    window.addEventListener('resize', waysSchedule);
  }
  waysRender();
}

function waysRender() {
  waysRaf = 0;
  toolMeterLabels();
  toolCostMix();
  const sec = document.getElementById('stb-sec-ways');
  if (!sec || sec.offsetParent === null) return;
  const panel = document.getElementById('wy-panel');
  const a = document.activeElement, fk = a && panel.contains(a) ? a.getAttribute('data-k') : null;
  sec.querySelectorAll('.wy-tabs button').forEach(b => { const on = b.dataset.view === waysView; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
  if (waysShown().length > 1) panel.setAttribute('aria-labelledby', 'wy-tab-' + waysView);
  panel.textContent = '';
  const d = waysData();
  if (!d || !(d.base.counted > 0)) { panel.appendChild(wyEl('p', 'wy-empty', 'Enter the car’s price above to compare every way to pay for it.')); return; }
  ({ grid: waysGrid, compass: waysCompass, bars: waysBars, curve: waysCurve })[waysView](panel, d);
  if (fk) {
    // keep the keyboard where it was; in the compass, fall back to the compass itself so the arrow keys keep working
    const n = panel.querySelector('[data-k="' + fk + '"]') || (fk.indexOf('c-') === 0 ? panel.querySelector('.wy-compass') : null);
    if (n) n.focus({ preventScroll: true });
  }
}

// Tooltip inside the panel. Values lead; every value is also on the page (the grid holds them all).
function wyTip(panel, x, y, head, rows, yBelow) {
  let t = panel.querySelector('.wy-tip');
  if (!t) { t = wyEl('div', 'wy-tip'); t.setAttribute('aria-hidden', 'true'); panel.appendChild(t); }
  t.textContent = '';
  if (head) t.appendChild(wyEl('div', 'wy-tip-h', head));
  rows.forEach(r => {
    const row = wyEl('div', 'wy-tip-r' + (r.on ? ' is-on' : ''));
    if (r.key) { const k = wyEl('i', 'wy-tip-key'); k.style.background = r.key; row.appendChild(k); }
    row.appendChild(wyEl('b', '', r.v)); if (r.k) row.appendChild(wyEl('span', '', r.k));
    t.appendChild(row);
  });
  t.hidden = false;
  const pw = panel.clientWidth, tw = t.offsetWidth, th = t.offsetHeight;
  let left = Math.max(0, Math.min(pw - tw, x - tw / 2)), top = y - th - 12;
  // no room above (near the top of the page): show it under the mark instead
  if (top < -40 || (panel.getBoundingClientRect().top + top < 80)) top = (yBelow != null ? yBelow : y) + 12;
  t.style.left = left + 'px'; t.style.top = top + 'px';
}
function wyKeyFocus(el) { try { return el.matches(':focus-visible'); } catch (e) { return true; } }
function wyHideTip(panel) { const t = panel.querySelector('.wy-tip'); if (t) t.hidden = true; }
function wyRel(panel, el) { const p = panel.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - p.left + r.width / 2, y: r.top - p.top, b: r.bottom - p.top, r: r }; }
function wyVerdict(d, need) {
  if (!d.salary) return '';
  return need <= d.salary ? 'Your salary covers it' : wyMoney(need - d.salary) + ' more than your salary';
}
function wyLegend(items) {
  const l = wyEl('div', 'wy-legend');
  items.forEach(it => { if (!it) return; const s = wyEl('span', 'wy-li'); if (it.node) s.appendChild(it.node); s.appendChild(document.createTextNode(it.text)); l.appendChild(s); });
  return l;
}
function wyKey(color, line) { const k = wyEl('i', 'wy-key' + (line ? ' wy-key--line' : '')); k.style.background = color; return k; }
function wyRamp(t) { return 'rgb(' + WY.rampLo.map((lo, i) => Math.round(lo + (WY.rampHi[i] - lo) * t)).join(',') + ')'; }

/* The tool's salary meter labels its 10% tick and your limit's tick. When the limit is 11–13% the two
   labels run into each other, so the 10% one is hidden until they're apart again. */
function toolMeterLabels() {
  document.querySelectorAll('#stb .stb-meter').forEach(m => {
    const labels = [...m.querySelectorAll('.stb-meter-tick:not([hidden]) span')];
    labels.forEach(l => { l.style.visibility = ''; });
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
      const a = labels[i].getBoundingClientRect(), b = labels[j].getBoundingClientRect();
      if (a.width && b.width && a.left < b.right + 4 && b.left < a.right + 4) (/limit/i.test(labels[i].textContent) ? labels[j] : labels[i]).style.visibility = 'hidden';
    }
  });
}

/* Monthly costs: the tool draws a small bar beside each cost. The site hides those (css) and draws one 100%
   bar under the four costs, above "Total cost to own", showing each one's share of the total. Each cost's
   name gets a swatch in its color, so the rows above work as the bar's legend. */
const TOOL_MIX = [['pay', 'Car payment', '#000000', '#FFFFFF'], ['gas', 'Gas', '#6B6E73', '#FFFFFF'], ['ins', 'Insurance', '#A1A4AA', '#000000'], ['maint', 'Maintenance', '#D3D5D9', '#000000']];
function toolCostMix() {
  const api = window.RSSafePricing && window.RSSafePricing.instance;
  const total = document.querySelector('#stb-results .stb-row--total');
  if (!api || !api.read || !total) return;
  const dl = total.parentElement;
  let row = dl.querySelector('.wy-mix-row');
  if (!row) {
    row = wyEl('div', 'stb-row wy-mix-row');
    row.appendChild(wyEl('dt', 'wy-mix-k', 'Share of the total'));
    const dd = wyEl('dd', 'wy-mix'); dd.setAttribute('role', 'img'); row.appendChild(dd);
    dl.insertBefore(row, total);
    TOOL_MIX.forEach(([k, , color]) => {
      const v = document.getElementById('stb-r-row-' + k), dt = v && v.parentElement.querySelector('dt');
      if (dt && !dt.querySelector('.wy-sw')) { const sw = wyEl('i', 'wy-sw'); sw.style.background = color; sw.setAttribute('aria-hidden', 'true'); dt.insertBefore(sw, dt.firstChild); }
    });
  }
  const v = api.read(), c = api.calc(v);
  const parts = [c.pay, c.gas, v.ins, v.maint].map(x => Math.max(0, +x || 0)), sum = parts.reduce((a, b) => a + b, 0);
  const bar = row.querySelector('.wy-mix'); bar.textContent = '';
  if (!(sum > 0)) { row.hidden = true; return; }
  row.hidden = false;
  // whole percentages that add up to 100
  const raw = parts.map(x => x / sum * 100), pct = raw.map(Math.floor);
  let left = 100 - pct.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - pct[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0 && parts[i] > 0) { pct[i]++; left--; } });
  TOOL_MIX.forEach(([, name, color, ink], i) => {
    if (!(parts[i] > 0)) return;
    const s = wyEl('span', 'wy-mix-part'); s.style.flexGrow = parts[i]; s.style.background = color; s.style.color = ink;
    s.appendChild(wyEl('b', '', pct[i] + '%')); bar.appendChild(s);
  });
  bar.setAttribute('aria-label', 'Share of the total cost to own: ' + TOOL_MIX.map(([, name], i) => name + ' ' + pct[i] + '%').join(', '));
  // a share too narrow for its number shows none (the numbers are in the rows above)
  bar.querySelectorAll('.wy-mix-part').forEach(s => { const b = s.firstChild; b.style.visibility = b.offsetWidth + 10 > s.clientWidth ? 'hidden' : ''; });
}

/* ---------- Interest inside "The Loan" ----------
   The interest figures used to be their own section under the calculator. They now sit in "The Loan",
   right under the rate and loan length that drive them (owner's request, 1 Dec 2026): total interest, the
   borrowed-vs-interest bar, then three dropdowns (more interest figures, compare loan lengths, year by year).
   These are the tool's own elements, moved; the tool finds them by id, so they keep updating, and the
   printed report is built from the numbers, not the page, so it still has all of it. */
function toolLoanInterest() {
  const sec = document.getElementById('stb-sec-interest');
  const fields = document.querySelector('#stb [aria-labelledby="stb-g2"] .stb-fields');
  if (!sec || !fields) return;
  if (document.getElementById('wy-loan-interest')) { sec.hidden = true; return; }
  const left = sec.querySelector('.stb-int > div:first-child'), right = sec.querySelector('.stb-int > div:nth-child(2)');
  const compare = document.getElementById('stb-i-compare'), years = document.getElementById('stb-i-years');
  if (!left || !right || !compare || !years) return;
  const box = wyEl('div', 'stb-field stb-field--full wy-loanint'); box.id = 'wy-loan-interest';
  ['.stb-k-row', '#stb-i-total', '#stb-i-sub', '#stb-m-interest'].forEach(sel => { const n = left.querySelector(':scope > ' + sel); if (n) box.appendChild(n); });
  const dd = (title, nodes) => { const d = wyEl('details', 'wy-dd'); d.appendChild(wyEl('summary', '', title)); nodes.forEach(n => { if (n) d.appendChild(n); }); box.appendChild(d); };
  // The borrowed-vs-interest bar opens and closes like the figures under it (owner's choice, 1 Dec 2026)
  dd('See borrowed vs. interest', [left.querySelector(':scope > .stb-split'), left.querySelector(':scope > .stb-split-key')]);
  dd('More interest figures', [left.querySelector(':scope > .stb-rows')]);
  dd('Compare loan lengths', [compare, right.querySelector(':scope > .stb-hint')]);
  dd('See it year by year', [years]);
  fields.appendChild(box);
  sec.hidden = true;
}

/* ---------- Order on phones and tablets (switched off) ----------
   Not used since the interest moved into "The Loan" (1 Dec 2026): on phones it now comes before the
   results anyway. Kept in case the interest goes back to its own section; call toolOrder() to use it. 
   Where the results panel sits under the inputs (1000px and narrower, the tool's own breakpoint), the
   income figures move below the interest breakdown, into their own "The Income You Need" section, so you
   pick the loan and see its interest first. On desktop they stay in the side panel, in view while you
   change the numbers. The tool finds its parts by id, so moving them doesn't change how it works. */
const TOOL_STACKED = '(max-width:1000px)';
const TOOL_EARN_PARTS = ['stb-share', 'stb-earn', 'stb-check'];
let toolOrderMq = null;
function toolOrder() {
  const aside = document.getElementById('stb-results'), interest = document.getElementById('stb-sec-interest');
  if (!aside || !interest || !window.matchMedia) return;
  let sec = document.getElementById('stb-sec-earn');
  if (!sec) {
    sec = wyEl('section', 'stb-sec wy-earn-sec'); sec.id = 'stb-sec-earn'; sec.hidden = true;
    sec.setAttribute('data-show', 'earn'); sec.setAttribute('aria-labelledby', 'stb-g-earn');
    const wrap = wyEl('div', 'stb-wrap'); sec.appendChild(wrap);
    const h = wyEl('h2', 'stb-h2 num'); h.id = 'stb-g-earn'; h.appendChild(wyEl('span')); h.appendChild(document.createTextNode('The Income You Need')); wrap.appendChild(h);
    const panel = wyEl('div', 'stb-results wy-earn-panel'); panel.id = 'stb-results-earn'; panel.setAttribute('aria-label', 'The income you need'); wrap.appendChild(panel);
    interest.after(sec);
  }
  if (!toolOrderMq) { toolOrderMq = window.matchMedia(TOOL_STACKED); const f = () => { toolOrder(); waysSchedule(); }; if (toolOrderMq.addEventListener) toolOrderMq.addEventListener('change', f); else toolOrderMq.addListener(f); }
  const panel = document.getElementById('stb-results-earn');
  if (toolOrderMq.matches) {
    TOOL_EARN_PARTS.forEach(c => { const n = aside.querySelector(':scope > .' + c); if (n) panel.appendChild(n); });
    sec.hidden = false;
  } else {
    const anchor = aside.querySelector(':scope > .stb-meta');
    TOOL_EARN_PARTS.forEach(c => { const n = panel.querySelector(':scope > .' + c); if (n) aside.insertBefore(n, anchor); });
    sec.hidden = true;
  }
}

/* ---------- Grid: loan length down the side, share of income across the top ---------- */
function waysGrid(panel, d) {
  // Read-only (owner's choice, 1 Dec 2026): the grid only shows the figures. Your pick follows the loan
  // length and share chosen above; nothing in the grid can be clicked.
  const cols = waysCols(d.v.pct), rows = waysRows(d.v.term);
  const cell = (n, p) => d.at(n, p), pick = d.base.needYearly;
  let lo = Infinity, hi = 0;
  rows.forEach(n => cols.forEach(p => { const x = cell(n, p).needYearly; lo = Math.min(lo, x); hi = Math.max(hi, x); }));
  const covered = (n, p) => d.salary > 0 && cell(n, p).needYearly <= d.salary;
  const g = wyEl('div', 'wy-grid'); g.style.setProperty('--cols', cols.length); g.setAttribute('aria-hidden', 'true');
  // Titles sit with the figures they describe: "Share of your income" above the percentages, "Loan length"
  // beside the loan lengths (on phones, where there's no room beside them, above them instead).
  g.appendChild(wyEl('div', 'wy-gutter')); g.appendChild(wyEl('div', 'wy-gap'));
  g.appendChild(wyEl('div', 'wy-st', 'Share of your income'));
  g.appendChild(wyEl('div', 'wy-gutter'));
  const corner = wyEl('div', 'wy-corner'); corner.appendChild(wyEl('span', 'wy-ll', 'Loan length')); g.appendChild(corner);
  const side = wyEl('div', 'wy-lt'); side.appendChild(wyEl('span', '', 'Loan length')); side.style.gridRow = '3 / span ' + rows.length; g.appendChild(side);
  cols.forEach(p => {
    const h = wyEl('div', 'wy-ch' + (p === d.v.pct ? ' is-on' : ''), p + '%');
    const tag = wyShareTag(p); if (tag) h.appendChild(wyEl('small', '', tag));
    g.appendChild(h);
  });
  // the same figures as a plain table for screen readers
  // (wrapped in a div: browsers don't clip a table itself, so the hiding goes on the wrapper)
  const srBox = wyEl('div', 'stb-sr'); const tbl = wyEl('table'); srBox.appendChild(tbl);
  tbl.appendChild(wyEl('caption', '', 'Yearly income it takes, by loan length and share of income. Your pick is ' + wyMonths(d.v.term) + ' at ' + d.v.pct + '%.'));
  const thr = wyEl('tr'); thr.appendChild(wyEl('th', '', 'Loan length')); cols.forEach(p => { const th = wyEl('th', '', p + '%'); th.scope = 'col'; thr.appendChild(th); });
  const thead = wyEl('thead'); thead.appendChild(thr); tbl.appendChild(thead); const tbody = wyEl('tbody'); tbl.appendChild(tbody);
  rows.forEach((n, ri) => {
    const rc = cell(n, d.v.pct), rh = wyEl('div', 'wy-rh' + (n === d.v.term ? ' is-on' : ''));
    const b = wyEl('b'); b.appendChild(wyEl('span', 'wy-full', wyMonths(n))); b.appendChild(wyEl('span', 'wy-short', n + ' mo')); rh.appendChild(b);
    const sm = wyEl('small'); sm.appendChild(wyAmt(rc.counted * 12, ' a year', '/yr')); rh.appendChild(sm);
    // interest over the life of the loan (owner's request, 5 Dec 2026); it depends on the loan length, not the share
    const si = wyEl('small', 'wy-int'); si.appendChild(wyAmt(rc.interest, ' interest', ' int.')); rh.appendChild(si);
    g.appendChild(rh);
    const tr = wyEl('tr'); const rth = wyEl('th', '', wyMonths(n) + ', ' + wyMoney(rc.counted * 12) + ' a year ' + d.costWord + ', ' + wyMoney(rc.interest) + ' interest over the loan'); rth.scope = 'row'; tr.appendChild(rth);
    cols.forEach((p, ci) => {
      const c = cell(n, p), sel = n === d.v.term && p === d.v.pct, diff = c.needYearly - pick;
      const box = wyEl('div', 'wy-cell' + (sel ? ' is-sel' : ''));
      if (!sel) box.style.background = wyRamp(hi > lo ? (c.needYearly - lo) / (hi - lo) : 0);
      const v = wyEl('span', 'wy-v'); v.appendChild(wyAmt(c.needYearly)); box.appendChild(v);
      // how much more or less income than your pick
      const dl = wyEl('span', 'wy-d');
      if (sel) { dl.appendChild(wyEl('span', 'wy-full', 'Your pick')); dl.appendChild(wyEl('span', 'wy-short', 'Yours')); }
      else { const sign = diff > 0 ? '+' : diff < 0 ? '−' : '±'; dl.appendChild(wyEl('span', 'wy-full', sign + wyMoney(Math.abs(diff)))); dl.appendChild(wyEl('span', 'wy-short', sign + wyK(Math.abs(diff)))); }
      box.appendChild(dl);
      // the red line: drawn on the edges where your salary stops covering it
      if (covered(n, p)) {
        const sh = [];
        if (ri > 0 && !covered(rows[ri - 1], p)) sh.push('inset 0 3px 0 ' + WY.red);
        if (ci > 0 && !covered(n, cols[ci - 1])) sh.push('inset 3px 0 0 ' + WY.red);
        if (ri < rows.length - 1 && !covered(rows[ri + 1], p)) sh.push('inset 0 -3px 0 ' + WY.red);
        if (ci < cols.length - 1 && !covered(n, cols[ci + 1])) sh.push('inset -3px 0 0 ' + WY.red);
        if (sh.length) box.style.boxShadow = sh.join(',');
      }
      g.appendChild(box);
      const verdict = wyVerdict(d, c.needYearly);
      tr.appendChild(wyEl('td', '', wyMoney(c.needYearly) + (sel ? ' (your pick)' : ' (' + (diff >= 0 ? wyMoney(diff) + ' more' : wyMoney(-diff) + ' less') + ' than your pick)') + (verdict ? '. ' + verdict : '')));
    });
    tbody.appendChild(tr);
  });
  panel.appendChild(g); panel.appendChild(srBox);
  const allIn = rows.every(n => cols.every(p => covered(n, p))), noneIn = rows.every(n => cols.every(p => !covered(n, p)));
  const ramp = wyEl('i', 'wy-ramp');
  panel.appendChild(wyLegend([
    { node: wyKey(WY.black), text: 'Your pick' },
    { node: ramp, text: 'Darker squares need more income' },
    d.salary && !allIn && !noneIn ? { node: wyKey(WY.red, true), text: 'Inside the red line, your ' + wyMoney(d.salary) + ' salary covers it' } : null
  ]));
  let note = 'Each square is the yearly income, before taxes, it takes to keep the car at that share, and under it how much more (+) or less (−) that is than your pick. Under each loan length is what the car costs you a year ' + d.costWord + ' and the interest you’d pay over the life of that loan. Your pick stays in the middle, and the grid moves with it when you change the loan length or share above.';
  if (d.salary && allIn) note += ' Your ' + wyMoney(d.salary) + ' salary covers every square.';
  else if (d.salary && noneIn) note += ' Your ' + wyMoney(d.salary) + ' salary doesn’t cover any of these. A lower price or a bigger down payment would help.';
  else if (!d.salary && wySalaryBox()) note += ' Add your salary under “Check your own salary” to see which ones it covers.';
  panel.appendChild(wyEl('p', 'wy-note', note));
}

/* ---------- Compass: one step in each direction from your pick ---------- */
function waysCompass(panel, d) {
  const n = d.v.term, p = d.v.pct, i = WAYS_TERMS.indexOf(n);
  const left = Math.max(5, p - WAYS_STEP), right = Math.min(20, p + WAYS_STEP);
  const moves = {
    up: i > 0 ? { n: WAYS_TERMS[i - 1], p: p, dir: '↑ Shorter loan' } : null,
    down: i < WAYS_TERMS.length - 1 ? { n: WAYS_TERMS[i + 1], p: p, dir: '↓ Longer loan' } : null,
    left: left < p ? { n: n, p: left, dir: '← Less of your income' } : null,
    right: right > p ? { n: n, p: right, dir: 'More of your income →' } : null
  };
  const off = { up: 'This is the shortest loan', down: 'This is the longest loan', left: '5% is the lowest share', right: '20% is the highest share' };
  const box = wyEl('div', 'wy-compass'); box.tabIndex = -1; box.dataset.k = 'c-box';
  box.setAttribute('aria-label', 'Your pick and one step in each direction. Use the arrow keys to move.');
  const base = d.base;
  ['up', 'left', 'mid', 'right', 'down'].forEach(k => {
    if (k === 'mid') {
      const m = wyEl('div', 'wy-c wy-c--mid'); m.style.gridArea = 'mid';
      m.appendChild(wyEl('span', 'wy-c-dir', 'Your pick'));
      m.appendChild(wyEl('span', 'wy-c-what', wyMonths(n) + ' · ' + p + '%'));
      const val = wyEl('span', 'wy-c-val'); val.appendChild(wyAmt(base.needYearly)); m.appendChild(val);
      m.appendChild(wyEl('span', 'wy-c-unit', 'a year to earn'));
      const cost = wyEl('span', 'wy-c-note'); cost.appendChild(wyAmt(base.counted * 12, ' a year ' + d.costWord, '/yr ' + d.costWord)); m.appendChild(cost);
      const vd = wyVerdict(d, base.needYearly); if (vd) m.appendChild(wyEl('span', 'wy-c-verdict' + (base.needYearly <= d.salary ? '' : ' is-over'), vd));
      box.appendChild(m); return;
    }
    const mv = moves[k];
    if (!mv) { const o = wyEl('div', 'wy-c wy-c--off', off[k]); o.style.gridArea = k; box.appendChild(o); return; }
    const c = d.at(mv.n, mv.p), diff = c.needYearly - base.needYearly;
    const b = wyEl('button', 'wy-c'); b.type = 'button'; b.dataset.k = 'c-' + k; b.style.gridArea = k;
    b.appendChild(wyEl('span', 'wy-c-dir', mv.dir));
    b.appendChild(wyEl('span', 'wy-c-what', wyMonths(mv.n) + ' · ' + mv.p + '%'));
    const val = wyEl('span', 'wy-c-val'); val.appendChild(wyAmt(c.needYearly)); b.appendChild(val);
    const dl = wyEl('span', 'wy-c-delta'); dl.appendChild(wyAmt(Math.abs(diff), diff >= 0 ? ' more' : ' less')); b.appendChild(dl);
    let extra;
    if (k === 'up' || k === 'down') {
      const di = c.interest - base.interest;
      extra = wyMoney(c.counted) + ' a month ' + d.costWord + ' · ' + (di <= 0 ? wyMoney(-di) + ' less interest' : wyMoney(di) + ' more interest');
    } else extra = 'Same ' + wyMonths(n) + ', ' + mv.p + '% of your income';
    b.appendChild(wyEl('span', 'wy-c-note', extra));
    const vd = wyVerdict(d, c.needYearly); if (vd) b.appendChild(wyEl('span', 'wy-c-verdict' + (c.needYearly <= d.salary ? '' : ' is-over'), vd));
    b.setAttribute('aria-label', mv.dir.replace(/[↑↓←→]/g, '').trim() + ': ' + wyMonths(mv.n) + ' at ' + mv.p + '% needs ' + wyMoney(c.needYearly) + ' a year, ' + wyMoney(Math.abs(diff)) + (diff >= 0 ? ' more' : ' less') + ' than your pick. ' + extra + '.' + (vd ? ' ' + vd + '.' : ''));
    b.addEventListener('click', () => waysSet(mv.n, mv.p));
    box.appendChild(b);
  });
  box.addEventListener('keydown', e => {
    const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (!k) return;
    e.preventDefault();
    const mv = moves[k]; if (!mv) return;
    waysSet(mv.n, mv.p);
    // keep the keyboard on the same direction so repeated presses keep moving
    requestAnimationFrame(() => requestAnimationFrame(() => { const t = panel.querySelector('[data-k="c-' + k + '"]') || panel.querySelector('.wy-c[data-k]'); if (t) t.focus({ preventScroll: true }); }));
  });
  panel.appendChild(box);
  panel.appendChild(wyEl('p', 'wy-note', 'The big number is the yearly income, before taxes, each option takes. Up and down changes the loan length. Left and right changes the share of your income by ' + WAYS_STEP + ' points. Tap a card, or use the arrow keys, to move there.'));
}

/* ---------- Bars: what the car costs you each year, by loan length ---------- */
function waysBars(panel, d) {
  const rows = WAYS_TERMS.map(n => {
    const c = d.at(n, d.v.pct), yrs = n / 12;
    const interest = c.interest / yrs, toward = Math.max(0, c.pay * 12 - interest), running = d.payOnly ? 0 : c.running * 12;
    return { n: n, c: c, toward: toward, interest: interest, running: running, total: c.counted * 12 };
  });
  const budget = d.salary ? d.salary * d.v.pct / 100 : 0;
  const scale = Math.max(budget, ...rows.map(r => r.total)) * 1.06;
  const pct = x => (x / scale * 100).toFixed(3) + '%';
  const wrap = wyEl('div', 'wy-bars');
  if (budget) {
    // a row of space above the bars for the budget line's label
    const head = wyEl('div', 'wy-brow wy-brow--head'); head.setAttribute('aria-hidden', 'true');
    head.appendChild(wyEl('span')); head.appendChild(wyEl('div', 'wy-track wy-track--head')); head.appendChild(wyEl('span')); wrap.appendChild(head);
  }
  rows.forEach(r => {
    const sel = r.n === d.v.term;
    const b = wyEl('button', 'wy-brow' + (sel ? ' is-sel' : '')); b.type = 'button'; b.dataset.k = 'b-' + r.n;
    const l = wyEl('span', 'wy-bl');
    const lb = wyEl('b', '', wyMonths(r.n)); if (sel) lb.appendChild(wyEl('em', 'wy-yours', 'Yours')); l.appendChild(lb);
    l.appendChild(wyEl('small', '', wyYears(r.n) + ' · ' + wyMoney(r.c.interest) + ' interest'));
    b.appendChild(l);
    const tr = wyEl('span', 'wy-track');
    [['wy-seg-p', r.toward], ['wy-seg-i', r.interest], ['wy-seg-r', r.running]].forEach(([cls, val]) => { if (val > 0) { const s = wyEl('i', cls); s.style.width = pct(val); tr.appendChild(s); } });
    b.appendChild(tr);
    const val = wyEl('span', 'wy-bv'); val.appendChild(wyAmt(r.total, '', '')); val.appendChild(wyEl('small', '', 'a year ' + d.costWord)); b.appendChild(val);
    const over = budget && r.total > budget ? wyMoney(r.total - budget) + ' over your budget' : budget ? 'Within your budget' : '';
    b.setAttribute('aria-label', wyMonths(r.n) + ': ' + wyMoney(r.total) + ' a year ' + d.costWord + ' for ' + wyYears(r.n) + ', ' + wyMoney(r.c.interest) + ' interest in all.' + (over ? ' ' + over + '.' : '') + (sel ? ' Your pick.' : ''));
    b.addEventListener('click', () => waysSet(r.n, null));
    const tip = () => { const q = wyRel(panel, tr); wyTip(panel, q.x, q.y, wyMonths(r.n) + ', each year', [{ key: WY.black, v: wyMoney(r.toward), k: 'toward the car' }, { key: WY.red, v: wyMoney(r.interest), k: 'interest' }].concat(r.running ? [{ key: WY.chrome, v: wyMoney(r.running), k: 'gas, insurance, upkeep' }] : []).concat([{ v: wyMoney(r.total), k: 'a year in all' }]).concat(over ? [{ v: over }] : []), q.b); };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tip(); }); b.addEventListener('focus', () => { if (wyKeyFocus(b)) tip(); });
    b.addEventListener('pointerleave', () => wyHideTip(panel)); b.addEventListener('blur', () => wyHideTip(panel));
    wrap.appendChild(b);
  });
  panel.appendChild(wrap);
  if (budget) {
    // one budget line down through every bar, placed once the rows are laid out
    const tracks = wrap.querySelectorAll('.wy-brow:not(.wy-brow--head) .wy-track'), first = tracks[0], last = tracks[tracks.length - 1];
    const wr = wrap.getBoundingClientRect(), fr = first.getBoundingClientRect(), lr = last.getBoundingClientRect();
    const head = wrap.querySelector('.wy-track--head').getBoundingClientRect();
    const xp = fr.left - wr.left + fr.width * budget / scale, frac = budget / scale * 100;
    const mark = (top, h) => { const line = wyEl('i', 'wy-budget'); line.setAttribute('aria-hidden', 'true'); line.style.left = xp + 'px'; line.style.top = top + 'px'; line.style.height = h + 'px'; wrap.appendChild(line); };
    if (fr.left - wr.left > 4) mark(head.bottom - wr.top, lr.bottom - head.bottom + 8);
    // on phones each bar sits under its label, so the line is drawn through the bars only
    else tracks.forEach(t => { const r = t.getBoundingClientRect(); mark(r.top - wr.top - 5, r.height + 10); });
    const tag = wyEl('span', 'wy-budget-tag', 'Your budget at ' + d.v.pct + '%'); tag.setAttribute('aria-hidden', 'true');
    tag.style.left = xp + 'px'; tag.style.top = (head.top - wr.top) + 'px';
    tag.style.transform = frac > 78 ? 'translateX(-100%)' : frac < 22 ? 'none' : 'translateX(-50%)';
    wrap.appendChild(tag);
  }
  panel.appendChild(wyLegend([
    { node: wyKey(WY.black), text: 'Toward the car' },
    { node: wyKey(WY.red), text: 'Interest' },
    d.payOnly ? null : { node: wyKey(WY.chrome), text: 'Gas, insurance, upkeep' },
    budget ? { node: wyKey(WY.red, true), text: 'Your budget: ' + d.v.pct + '% of ' + wyMoney(d.salary) + ' is ' + wyMoney(budget) + ' a year' } : null
  ]));
  panel.appendChild(wyEl('p', 'wy-note', 'Shorter loans cost more each year but less in all, because you pay less interest. Tap a row to switch.' + (budget ? '' : ' Add your salary under “Check your own salary” to see your budget line.')));
}

/* ---------- Curve: the income it takes as the share of income changes ---------- */
function waysCurve(panel, d) {
  const W = Math.max(280, panel.clientWidth), phone = W < 560, H = phone ? 270 : 360;
  const m = { l: phone ? 46 : 64, r: phone ? 10 : 16, t: 18, b: 46 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const yearly = {}; WAYS_TERMS.forEach(n => { yearly[n] = d.at(n, d.v.pct).counted * 12; });
  const need = (n, p) => d.at(n, p).needYearly;
  let top = Math.max(...WAYS_TERMS.map(n => need(n, 5)), d.salary * 1.08);
  const steps = [10e3, 20e3, 25e3, 50e3, 100e3, 200e3, 250e3, 500e3, 1e6, 2e6, 5e6];
  const step = steps.find(s => top / s <= 5) || steps[steps.length - 1];
  const yMax = Math.ceil(top / step) * step;
  const x = p => m.l + (p - 5) / 15 * pw, y = val => m.t + (1 - val / yMax) * ph;
  const svg = wySvg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', class: 'wy-svg' });
  svg.setAttribute('aria-label', 'The yearly income it takes for each loan length as the share of your income goes from 5% to 20%. At your pick, ' + wyMonths(d.v.term) + ' and ' + d.v.pct + '%, it’s ' + wyMoney(d.base.needYearly) + ' a year. The grid shows every number.');
  for (let t = 0; t <= yMax + 1; t += step) {
    svg.appendChild(wySvg('line', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? WY.steel : WY.grid, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }));
    const lab = wySvg('text', { x: m.l - 8, y: y(t) + 4, 'text-anchor': 'end', class: 'wy-ax' }); lab.textContent = wyK(t); svg.appendChild(lab);
  }
  [5, 10, 15, 20].forEach(p => {
    const lab = wySvg('text', { x: x(p), y: H - m.b + 18, 'text-anchor': p === 5 ? 'start' : p === 20 ? 'end' : 'middle', class: 'wy-ax' + (p === d.v.pct ? ' is-on' : '') }); lab.textContent = p + '%'; svg.appendChild(lab);
    const tag = wyShareTag(p); if (tag) { const s = wySvg('text', { x: x(p), y: H - m.b + 33, 'text-anchor': 'middle', class: 'wy-ax wy-ax--sm' }); s.textContent = tag; svg.appendChild(s); }
  });
  if ([5, 10, 15, 20].indexOf(d.v.pct) < 0) {
    const lab = wySvg('text', { x: x(d.v.pct), y: H - m.b + 18, 'text-anchor': 'middle', class: 'wy-ax is-on' }); lab.textContent = d.v.pct + '%'; svg.appendChild(lab);
  }
  // salary line
  if (d.salary && d.salary <= yMax) {
    svg.appendChild(wySvg('line', { x1: m.l, x2: W - m.r, y1: y(d.salary), y2: y(d.salary), stroke: WY.red, 'stroke-width': 2 }));
  }
  const path = n => { let s = ''; for (let p = 5; p <= 20.0001; p += 0.25) { const v = yearly[n] * 100 / p; s += (s ? 'L' : 'M') + x(p).toFixed(1) + ' ' + y(v).toFixed(1); } return s; };
  WAYS_TERMS.filter(n => n !== d.v.term).forEach(n => svg.appendChild(wySvg('path', { d: path(n), fill: 'none', stroke: WY.chrome, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })));
  svg.appendChild(wySvg('path', { d: path(d.v.term), fill: 'none', stroke: WY.black, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  // label the line you picked at its left end
  const y5 = y(yearly[d.v.term] * 100 / 5);
  const ll = wySvg('text', { x: x(5) + 10, y: Math.max(m.t + 10, y5 - 8), class: 'wy-lab' }); ll.textContent = wyMonths(d.v.term); svg.appendChild(ll);
  // your pick
  const px = x(d.v.pct), py = y(d.base.needYearly);
  const cross = wySvg('line', { x1: px, x2: px, y1: m.t, y2: H - m.b, stroke: WY.steel, 'stroke-width': 1, 'shape-rendering': 'crispEdges', visibility: 'hidden' }); svg.appendChild(cross);
  const hov = wySvg('circle', { r: 5, fill: WY.white, stroke: WY.black, 'stroke-width': 2, visibility: 'hidden' }); svg.appendChild(hov);
  svg.appendChild(wySvg('circle', { cx: px, cy: py, r: 6, fill: WY.black, stroke: WY.white, 'stroke-width': 2 }));
  const pl = wySvg('text', { x: px + (px > W - 150 ? -12 : 12), y: py - 12, 'text-anchor': px > W - 150 ? 'end' : 'start', class: 'wy-lab wy-lab--big' });
  pl.textContent = (phone ? wyK(d.base.needYearly) : wyMoney(d.base.needYearly)) + ' a year'; svg.appendChild(pl);
  // hover: snap to the nearest whole percent; the tooltip lists every loan length there
  const hit = wySvg('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent', class: 'wy-hit' }); svg.appendChild(hit);
  const at = e => {
    const r = svg.getBoundingClientRect(), sx = (e.clientX - r.left) * W / r.width, sy = (e.clientY - r.top) * H / r.height;
    const p = Math.max(5, Math.min(20, Math.round(5 + (sx - m.l) / pw * 15)));
    let best = d.v.term, bd = Infinity;
    WAYS_TERMS.forEach(n => { const dd = Math.abs(y(yearly[n] * 100 / p) - sy); if (dd < bd) { bd = dd; best = n; } });
    return { p: p, n: best };
  };
  hit.addEventListener('pointermove', e => {
    const h = at(e); cross.setAttribute('x1', x(h.p)); cross.setAttribute('x2', x(h.p)); cross.setAttribute('visibility', 'visible');
    hov.setAttribute('cx', x(h.p)); hov.setAttribute('cy', y(yearly[h.n] * 100 / h.p)); hov.setAttribute('visibility', 'visible');
    const r = svg.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    wyTip(panel, x(h.p) * r.width / W + r.left - pr.left, m.t * r.height / H + r.top - pr.top + 4, 'At ' + h.p + '% of your income',
      WAYS_TERMS.map(n => ({ key: n === d.v.term ? WY.white : WY.steel, v: wyMoney(d.at(n, h.p).needYearly), k: wyMonths(n) + (n === d.v.term ? ' (yours)' : ''), on: n === h.n })).concat(d.salary ? [{ key: WY.red, v: wyMoney(d.salary), k: 'your salary' }] : []));
  });
  hit.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); hov.setAttribute('visibility', 'hidden'); wyHideTip(panel); });
  hit.addEventListener('click', e => { const h = at(e); waysSet(h.n, h.p); });
  const box = wyEl('div', 'wy-curve'); box.appendChild(svg); panel.appendChild(box);
  const others = WAYS_TERMS.filter(n => n !== d.v.term).join(', ');
  panel.appendChild(wyLegend([
    { node: wyKey(WY.black, true), text: 'Your ' + d.v.term + '-month loan' },
    { node: wyKey(WY.chrome, true), text: others.replace(/, (\d+)$/, ' and $1') + ' months' },
    d.salary ? { node: wyKey(WY.red, true), text: 'Your salary, ' + wyMoney(d.salary) } : null
  ]));
  panel.appendChild(wyEl('p', 'wy-note', 'Moving right, a bigger share of your income, lowers the income it takes. Lower lines are longer loans. ' + (phone ? 'Tap the chart to pick a loan length and share there.' : 'Point at the chart to see every loan length at that share, and click to pick it.') + (d.salary ? ' Where a line drops under the red line, your salary covers it.' : '')));
}

// ---------- tools: Car Budget Planner (/tools/car-budget) ----------
// Starts with what someone can spend on a car each month and works backwards: what gas, insurance and
// upkeep take out of it, what's left for the car payment, the interest, and the most car that buys. Then it
// writes five Google searches and a prompt to paste into an AI assistant, built from those numbers.
// Built in the site (not a handed-over file). It reuses the pricing tool's look: its markup uses the .stb-*
// classes from css/safe-pricing.css (and the .wy-* grid and dropdown styles), with its own ids (bp-*).
// State tax rates are copied from the pricing tool (checked Nov 2026); keep the two in step.
// Future: bpCriteria() is the one object a RoadStar AI could take to find cars live. Nothing is sent anywhere now.
const BP_STATES = [
  ["AL", "Alabama", 2, "Counties and cities add their own rate."],
  ["AK", "Alaska", 0, "No state tax. Some cities and boroughs add one."],
  ["AZ", "Arizona", 5.6, "Cities and counties add their own rate."],
  ["AR", "Arkansas", 6.5, "Plus local rates. Lower rate on some cheaper used cars."],
  ["CA", "California", 7.25, "Includes the statewide base. Many areas add more."],
  ["CO", "Colorado", 2.9, "Cities, counties and districts add their own rate."],
  ["CT", "Connecticut", 6.35, "7.75% on cars over $50,000.", "ct"],
  ["DE", "Delaware", 5.25, "No sales tax. This is Delaware's document fee."],
  ["DC", "District of Columbia", 6, "DC's excise tax varies by weight and fuel economy."],
  ["FL", "Florida", 6, "Counties add a surtax on part of the price."],
  ["GA", "Georgia", 7, "Title Ad Valorem Tax, charged on the car's value."],
  ["HI", "Hawaii", 4, "General excise tax. Some counties add a surcharge."],
  ["ID", "Idaho", 6, ""],
  ["IL", "Illinois", 6.25, "Plus local rates in many areas."],
  ["IN", "Indiana", 7, ""],
  ["IA", "Iowa", 5, "Iowa's one-time registration fee."],
  ["KS", "Kansas", 6.5, "Plus local rates."],
  ["KY", "Kentucky", 6, "Motor vehicle usage tax."],
  ["LA", "Louisiana", 5, "Parishes add their own rate."],
  ["ME", "Maine", 5.5, ""],
  ["MD", "Maryland", 6.5, "Excise tax, paid when you title the car."],
  ["MA", "Massachusetts", 6.25, ""],
  ["MI", "Michigan", 6, ""],
  ["MN", "Minnesota", 6.875, "Motor vehicle sales tax."],
  ["MS", "Mississippi", 5, "Plus local rates in some areas."],
  ["MO", "Missouri", 4.225, "Plus local rates."],
  ["MT", "Montana", 0, "No sales tax."],
  ["NE", "Nebraska", 5.5, "Plus local rates."],
  ["NV", "Nevada", 6.85, "Counties add more, up to about 8.4%."],
  ["NH", "New Hampshire", 0, "No sales tax."],
  ["NJ", "New Jersey", 6.625, ""],
  ["NM", "New Mexico", 4, "Motor vehicle excise tax."],
  ["NY", "New York", 4, "Plus your county rate."],
  ["NC", "North Carolina", 3, "Highway use tax."],
  ["ND", "North Dakota", 5, "Motor vehicle excise tax."],
  ["OH", "Ohio", 5.75, "Plus your county rate."],
  ["OK", "Oklahoma", 4.5, "3.25% excise plus 1.25% sales tax on new cars."],
  ["OR", "Oregon", 0.5, "No sales tax. 0.5% privilege tax on new cars only."],
  ["PA", "Pennsylvania", 6, "Allegheny County adds 1%, Philadelphia 2%."],
  ["RI", "Rhode Island", 7, ""],
  ["SC", "South Carolina", 5, "Capped at $500 in total.", "sc"],
  ["SD", "South Dakota", 4, "Motor vehicle excise tax."],
  ["TN", "Tennessee", 7, "Plus a local tax on part of the price."],
  ["TX", "Texas", 6.25, "No local tax on car purchases."],
  ["UT", "Utah", 4.85, "Plus statewide and local add-ons."],
  ["VT", "Vermont", 6, "Purchase and use tax."],
  ["VA", "Virginia", 4.15, "Sales and use tax ($75 minimum)."],
  ["WA", "Washington", 6.8, "6.5% plus 0.3% on vehicles, plus local rates. Extra tax on cars over $100,000."],
  ["WV", "West Virginia", 6, ""],
  ["WI", "Wisconsin", 5, "Plus county rate in most counties."],
  ["WY", "Wyoming", 4, "Plus local rates."]
];
const BP_STATE = {}; BP_STATES.forEach(s => { BP_STATE[s[0]] = { code: s[0], name: s[1], rate: s[2], note: s[3], rule: s[4] || null }; });
const BP_TERMS = [36, 48, 60, 72, 84];
const BP_DEFAULTS = { budget: 750, cGas: true, cIns: true, cMaint: true, cond: 'used', type: 'any', seats: 'any', must: [], zip: '',
  down: 3000, trade: 0, state: 'TX', stateRate: 6.25, localRate: 0, fees: 1000, roll: true, apr: 6.5, term: 60,
  miles: 12000, mpg: 28, gas: 3.75, ins: 180, maint: 100 };
const BP_CONDS = [['new', 'New'], ['used', 'Used'], ['either', 'Either']];
const BP_TYPES = [['any', 'Any'], ['sedan', 'Sedan'], ['suv', 'SUV'], ['minivan', 'Minivan'], ['truck', 'Truck']];
const BP_SEATS = [['any', 'Any'], ['5', '5'], ['7', '7 or more']];
const BP_MUST = [['awd', 'All-wheel drive'], ['mpg', 'Good on gas'], ['safety', 'Top safety ratings'], ['lowmiles', 'Low miles'], ['carseats', 'Room for car seats']];
const BP_COLORS = { pay: '#000000', gas: '#6B6E73', ins: '#A1A4AA', maint: '#D3D5D9' };
// short keys for shared links (the ZIP code is never put in a link)
const BP_KEYS = { budget: 'b', cGas: 'cg', cIns: 'ci', cMaint: 'cm', cond: 'nu', type: 'ty', seats: 'se', must: 'mh', down: 'd', trade: 'tr',
  state: 'st', stateRate: 'sr', localRate: 'lr', fees: 'f', roll: 'roll', apr: 'apr', term: 'n', miles: 'mi', mpg: 'mpg', gas: 'gas', ins: 'ins', maint: 'mnt' };
let bpRoot = null, bpRaf = 0, bpRateEdited = false, bpState = null;

const bp$ = id => document.getElementById('bp-' + id);
const bpNum = s => { const n = parseFloat(String(s == null ? '' : s).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const bpMoney = n => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
const bpCents = n => '$' + (Math.round(n * 100) / 100).toFixed(2);
const bpK = n => { n = Math.round(n); const a = Math.abs(n), s = n < 0 ? '−' : ''; if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; if (a >= 1e4) return s + '$' + (a / 1000).toFixed(1).replace(/\.0$/, '') + 'K'; if (a >= 1e3) return s + '$' + (a / 1000).toFixed(1).replace(/\.0$/, '') + 'K'; return s + '$' + a; };
const bpRate = r => (Math.round(r * 1000) / 1000) + '%';
const bpInt = n => Math.round(n).toLocaleString('en-US');
const bpYears = n => (n % 12 ? (n / 12).toFixed(1) : n / 12) + ' years';
const bpList = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : (a[0] || '');
const bpCapFirst = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const bpEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- the math ---------- */
function bpTax(v, price) {
  const st = BP_STATE[v.state];
  let rate = v.stateRate;
  if (st && st.rule === 'ct' && !bpRateEdited) rate = price > 50000 ? 7.75 : 6.35;
  let s = price * rate / 100;
  if (st && st.rule === 'sc' && s > 500) s = 500;
  return Math.max(0, s + price * v.localRate / 100);
}
function bpPay(principal, apr, n) {
  if (principal <= 0 || n <= 0) return 0;
  const r = apr / 100 / 12;
  return r === 0 ? principal / n : principal * r / (1 - Math.pow(1 + r, -n));
}
const bpCash = v => Math.max(0, v.down) + Math.max(0, v.trade);
function bpFinanced(v, price) {
  const cash = bpCash(v), tax = bpTax(v, price);
  return v.roll ? Math.max(0, price + tax + v.fees - cash) : Math.max(0, price - cash);
}
// The highest price (to the $100 below) whose payment fits what's left for the payment.
function bpMaxPrice(v, payBudget, term) {
  const fits = p => bpPay(bpFinanced(v, p), v.apr, term) <= payBudget + 0.005;
  if (!fits(0)) return 0;
  let lo = 0, hi = 3e6;
  if (fits(hi)) return hi;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  return Math.floor(lo / 100) * 100;
}
function bpCalc(v0, over) {
  const v = Object.assign({}, v0, over || {});
  const gas = v.mpg > 0 ? v.miles / 12 / v.mpg * v.gas : 0;
  const cost = { gas: gas, ins: v.ins, maint: v.maint };
  const inb = { gas: v.cGas ? gas : 0, ins: v.cIns ? v.ins : 0, maint: v.cMaint ? v.maint : 0 };
  const running = inb.gas + inb.ins + inb.maint;
  const left = Math.max(0, v.budget - running), short = Math.max(0, running - v.budget);
  const price = v.budget > 0 ? bpMaxPrice(v, left, v.term) : 0;
  const tax = bpTax(v, price), financed = bpFinanced(v, price), pay = bpPay(financed, v.apr, v.term);
  const totalPaid = pay * v.term, interest = Math.max(0, totalPaid - financed);
  const cash = bpCash(v), owed = v.roll ? price + tax + v.fees : price;
  const used = Math.min(cash, owed), upfront = v.roll ? used : used + tax + v.fees;
  const outside = (v.cGas ? 0 : gas) + (v.cIns ? 0 : v.ins) + (v.cMaint ? 0 : v.maint);
  const otd = price + tax + v.fees;
  return { v: v, gas: gas, cost: cost, inb: inb, running: running, left: left, short: short, price: price, tax: tax, financed: financed,
    pay: pay, totalPaid: totalPaid, interest: interest, cash: cash, upfront: upfront, outside: outside, otd: otd, allIn: otd + interest };
}
function bpYearsTable(financed, apr, n, pay) {
  const r = apr / 100 / 12, out = []; let bal = financed, y = null;
  for (let m = 1; m <= n && financed > 0; m++) {
    const intr = bal * r, prin = m === n ? bal : Math.min(bal, pay - intr);
    bal = Math.max(0, bal - prin);
    if ((m - 1) % 12 === 0) { y = { year: out.length + 1, paid: 0, interest: 0, principal: 0, balance: 0 }; out.push(y); }
    y.paid += intr + prin; y.interest += intr; y.principal += prin; y.balance = bal;
  }
  return out;
}
const bpDownRule = cond => cond === 'new' ? [20] : cond === 'used' ? [10] : [10, 20];

/* ---------- what they're looking for, as one object (for searches now, a RoadStar AI later) ---------- */
function bpCriteria(v, c) {
  const st = BP_STATE[v.state];
  return {
    monthlyBudget: Math.round(v.budget),
    budgetCovers: ['car payment'].concat(v.cGas ? ['gas'] : [], v.cIns ? ['insurance'] : [], v.cMaint ? ['maintenance'] : []),
    paidAnotherWay: [].concat(v.cGas ? [] : ['gas'], v.cIns ? [] : ['insurance'], v.cMaint ? [] : ['maintenance']),
    leftForPayment: Math.round(c.left), maxPrice: c.price, outTheDoor: Math.round(c.otd),
    condition: v.cond, type: v.type, seats: v.seats, mustHaves: v.must.slice(), zip: v.zip || null,
    state: st ? st.name : v.state, milesPerYear: Math.round(v.miles), mpgAssumed: v.mpg, gasPrice: v.gas,
    insurancePerMonth: Math.round(v.ins), maintenancePerMonth: Math.round(v.maint),
    downPayment: Math.round(v.down), tradeIn: Math.round(v.trade), apr: v.apr, termMonths: v.term
  };
}
const bpTypeWords = (v, plural) => {
  const seats7 = v.seats === '7';
  const base = { any: plural ? 'cars' : 'car', sedan: plural ? 'sedans' : 'sedan', suv: plural ? 'SUVs' : 'SUV', minivan: plural ? 'minivans' : 'minivan', truck: plural ? 'trucks' : 'truck' }[v.type] || 'car';
  if (seats7 && (v.type === 'suv' || v.type === 'any')) return (v.type === 'any' ? '7-seat ' + (plural ? 'vehicles' : 'vehicle') : '3-row ' + base);
  return base;
};
const bpCondWord = v => v.cond === 'either' ? '' : v.cond;
const bpCap = price => price >= 10000 ? Math.floor(price / 1000) * 1000 : Math.floor(price / 500) * 500;
function bpSearches(v, c) {
  const cap = '$' + bpInt(bpCap(c.price)), near = v.zip ? ' near ' + v.zip : '', st = BP_STATE[v.state], yr = new Date().getFullYear();
  const cond = bpCondWord(v), what = bpTypeWords(v, false), whats = bpTypeWords(v, true);
  const must = v.must.map(k => ({ awd: 'AWD', mpg: 'good gas mileage', safety: 'top safety rating', lowmiles: 'low miles', carseats: 'room for car seats' }[k])).filter(Boolean);
  const j = a => a.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  const gasHeavy = v.cGas && c.gas / Math.max(1, v.budget) >= 0.2;
  const list = [];
  list.push({ why: 'Cars for sale near you in your price range', q: j([cond, v.must.indexOf('awd') >= 0 ? 'AWD' : '', what, 'for sale under', cap]) + near });
  list.push({ why: 'Which models to look at', q: j(['best', cond, whats, 'under', cap, must.length ? 'with ' + must.join(' and ') : '', String(yr)]) });
  list.push({ why: 'What insurance costs on these', q: j(['cheapest', whats, 'to insure', st ? 'in ' + st.name : '', String(yr)]) });
  list.push({ why: gasHeavy || v.must.indexOf('mpg') >= 0 ? 'Gas is a big part of your budget' : 'Spend less on gas', q: j(['most fuel efficient', cond, whats, 'under', cap]) });
  if (v.cond === 'new') list.push({ why: 'Deals this month', q: j(['new', what, 'incentives and lease deals', st ? st.name : '', new Date().toLocaleString('en-US', { month: 'long' }), String(yr)]) });
  else list.push({ why: 'Used cars with a warranty', q: j(['certified pre-owned', what, 'under', cap]) + near });
  return list.map(s => Object.assign(s, { url: 'https://www.google.com/search?q=' + encodeURIComponent(s.q) }));
}
function bpPrompt(v, c) {
  const k = bpCriteria(v, c), st = BP_STATE[v.state];
  const covers = k.budgetCovers.length > 1 ? k.budgetCovers.slice(0, -1).join(', ') + ' and ' + k.budgetCovers.slice(-1) : k.budgetCovers[0];
  const lines = [];
  lines.push('I\'m shopping for a car and can spend up to ' + bpMoney(v.budget) + ' a month in total. That has to cover the ' + covers + '.' + (k.paidAnotherWay.length ? ' I pay for ' + k.paidAnotherWay.join(' and ') + ' separately.' : ''));
  lines.push('I drive about ' + bpInt(v.miles) + ' miles a year' + (v.cGas ? ' and I\'m planning on ' + v.mpg + ' mpg and ' + bpCents(v.gas) + ' a gallon (' + bpMoney(c.gas) + ' a month for gas)' : '') + '. I\'m planning on ' + bpMoney(v.ins) + ' a month for insurance and ' + bpMoney(v.maint) + ' for maintenance.');
  const wants = [v.cond === 'either' ? 'new or used' : v.cond, bpTypeWords(v, false)].join(' ');
  lines.push('I\'m looking for a ' + wants + (v.seats === '5' ? ' with seats for 5' : v.seats === '7' ? ' with seats for 7 or more' : '') + (v.must.length ? ', and it must have: ' + v.must.map(m => BP_MUST.find(x => x[0] === m)[1].toLowerCase()).join(', ') : '') + '.');
  lines.push('With ' + bpMoney(c.cash) + ' down' + (v.trade > 0 ? ' (including a ' + bpMoney(v.trade) + ' trade-in)' : '') + ' and a ' + v.term + '-month loan at about ' + bpRate(v.apr) + ' APR, ' + (c.price > 0 ? 'the most I should spend is about ' + bpMoney(c.price) + ' (about ' + bpMoney(c.otd) + ' out the door with tax and fees)' : 'my running costs use up my whole budget') + '. I live in ' + (st ? st.name : v.state) + (v.zip ? ', near ZIP code ' + v.zip : '') + '.');
  lines.push('');
  lines.push('Please suggest 5 specific cars (year range, make, model and trim) that fit this budget. For each one, tell me:');
  lines.push('1. The typical price for one in my area.');
  lines.push('2. Real-world mpg, and what gas would cost me a month at ' + bpInt(v.miles) + ' miles a year.');
  lines.push('3. A typical insurance cost compared with my ' + bpMoney(v.ins) + ' a month.');
  lines.push('4. Reliability, and common problems to check for.');
  lines.push('5. A search I can use to find one for sale' + (v.zip ? ' near ' + v.zip : '') + '.');
  lines.push('Then point out anything in my numbers I should double-check before I buy.');
  return lines.join('\n');
}

/* ---------- the checks ---------- */
function bpChecks(v, c) {
  const out = [], add = (kind, title, text) => out.push({ kind: kind, title: title, text: text });
  if (c.short > 0 || c.left <= 0) add('over', 'Nothing left for the payment', bpCapFirst(bpList([].concat(v.cGas ? ['gas'] : [], v.cIns ? ['insurance'] : [], v.cMaint ? ['upkeep'] : []))) + ' come to ' + bpMoney(c.running) + ' a month, ' + (c.short > 0 ? bpMoney(c.short) + ' more than' : 'all of') + ' your ' + bpMoney(v.budget) + '. Raise the budget, plan on fewer miles, or pay for one of them another way.');
  else add(c.left / v.budget >= 0.4 ? 'good' : 'watch', 'Left for the car payment', bpMoney(c.left) + ' of your ' + bpMoney(v.budget) + ' (' + Math.round(c.left / v.budget * 100) + '%) is left for the payment' + (c.running > 0 ? ' once ' + bpList([].concat(v.cGas ? ['gas'] : [], v.cIns ? ['insurance'] : [], v.cMaint ? ['upkeep'] : [])) + ' come' + (([v.cGas, v.cIns, v.cMaint].filter(Boolean).length === 1) ? 's' : '') + ' out' : '') + '.');
  if (v.cGas) {
    const share = v.budget > 0 ? c.gas / v.budget : 0, better = bpCalc(v, { mpg: v.mpg + 5 });
    add(share >= 0.25 || v.miles >= 15000 ? 'watch' : 'good', 'Gas', 'At ' + bpInt(v.miles) + ' miles a year and ' + v.mpg + ' mpg, gas is about ' + bpMoney(c.gas) + ' a month (' + Math.round(share * 100) + '% of your budget). A car that gets ' + (v.mpg + 5) + ' mpg would save about ' + bpMoney(c.gas - better.gas) + ' a month and let you spend about ' + bpMoney(better.price - c.price) + ' more on the car.');
  } else add('watch', 'Gas isn\'t in your budget', 'At ' + bpInt(v.miles) + ' miles a year and ' + v.mpg + ' mpg, gas is about ' + bpMoney(c.gas) + ' a month. Make sure it\'s covered somewhere else.');
  if (v.cIns) add('good', 'Insurance', 'You\'ve set aside ' + bpMoney(v.ins) + ' a month. Get a real quote for the car you pick before you buy: rates change a lot by model, driver and ZIP code.');
  else add('watch', 'Insurance isn\'t in your budget', 'Plan on about ' + bpMoney(v.ins) + ' a month on top, so the car really costs you about ' + bpMoney(v.budget + c.outside) + ' a month' + (v.cGas && v.cMaint ? '' : ' with everything else not in your budget') + '.');
  if (!v.cMaint) add('watch', 'Maintenance isn\'t in your budget', 'Set aside about ' + bpMoney(v.maint) + ' a month somewhere for oil, tires, brakes and repairs.');
  else if (v.cond !== 'new' && v.maint < 100) add('watch', 'Maintenance', 'Used cars often need more upkeep. ' + bpMoney(v.maint) + ' a month may be low; $100 or more is safer.');
  if (c.price > 0) {
    const rules = bpDownRule(v.cond), need = rules.map(r => c.price * r / 100), lo = Math.min.apply(null, need);
    const ruleText = rules.length > 1 ? '10% down on a used car (' + bpMoney(need[0]) + ') or 20% on a new one (' + bpMoney(need[1]) + ')' : rules[0] + '% down on a ' + (v.cond === 'new' ? 'new' : 'used') + ' car: ' + bpMoney(need[0]) + ' on a ' + bpMoney(c.price) + ' car';
    add(c.cash >= lo ? 'good' : 'watch', 'Down payment', 'The rule of thumb is ' + ruleText + '. You have ' + bpMoney(c.cash) + (v.trade > 0 ? ' with your trade-in' : '') + (c.cash >= lo ? ', which covers it.' : ', ' + bpMoney(lo - c.cash) + ' short. A bigger down payment keeps you from owing more than the car is worth.'));
  }
  if (c.price > 0) {
    if (v.term > 60) { const s = bpCalc(v, { term: 60 }); add('watch', 'Loan length', 'A ' + v.term + '-month loan lets you spend about ' + bpMoney(c.price - s.price) + ' more than 60 months, but you\'d pay about ' + bpMoney(c.interest - s.interest) + ' more in interest and owe more than the car is worth for longer.'); }
    else add('good', 'Loan length', v.term + ' months or less keeps the interest down and pays the car off sooner.');
    const lower = v.apr >= 1 ? bpCalc(v, { apr: v.apr - 1 }) : null;
    add(c.financed > 0 && c.interest / c.financed > 0.2 ? 'watch' : 'good', 'Interest', 'You\'d pay about ' + bpMoney(c.interest) + ' in interest on ' + bpMoney(c.financed) + ' borrowed.' + (lower ? ' A rate 1 point lower would let you spend about ' + bpMoney(lower.price - c.price) + ' more on the car, so compare a bank or credit union quote with the dealer\'s.' : ''));
    if (!v.roll) add('watch', 'Cash at signing', 'With taxes and fees paid up front, you\'d need about ' + bpMoney(c.upfront) + ' at signing: your down payment plus ' + bpMoney(c.tax + v.fees) + ' in tax and fees.');
  }
  return out;
}

/* ---------- markup ---------- */
function bpSeg(id, opts, label) { return '<div class="stb-seg stb-seg--small" id="bp-' + id + '" role="group" aria-label="' + label + '">' + opts.map(o => '<button type="button" data-v="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>').join('') + '</div>'; }
function bpBox(id, pre, val, suf, fmt, big, extra) {
  return '<div class="stb-box' + (big ? ' stb-box--big' : '') + '">' + (pre ? '<span class="stb-pre">' + pre + '</span>' : '') + '<input id="bp-' + id + '" data-fmt="' + fmt + '" inputmode="decimal" value="' + val + '"' + (extra || '') + '>' + (suf ? '<span class="stb-suf">' + suf + '</span>' : '') + '</div>';
}
function bpToggle(id, title, small, checked) {
  return '<label class="stb-toggle bp-toggle"><input type="checkbox" id="bp-' + id + '"' + (checked ? ' checked' : '') + '><span class="stb-switch" aria-hidden="true"></span><span class="stb-toggle-text">' + title + '<small>' + small + '</small></span></label>';
}
function bpMarkup() {
  const states = BP_STATES.map(s => '<option value="' + s[0] + '">' + s[1] + '</option>').join('');
  return `
<div class="stb is-embed bp" id="bp-root" data-mode="earn">
 <main class="stb-wrap">
  <section class="stb-hero">
   <h1 class="stb-h1">Car Budget Planner</h1>
   <p class="stb-lede">Start with what you can spend on a car each month. We'll take out gas, insurance and upkeep, work in the loan and its interest, and show the most car your budget buys, plus searches to help you find it.</p>
  </section>
  <div class="stb-toolbar">
   <label class="stb-toggle"><input type="checkbox" id="bp-showMath"><span class="stb-switch" aria-hidden="true"></span><span class="stb-toggle-text">Show the math<small>See how each number is worked out.</small></span></label>
   <div class="stb-toolbar-actions">
    <button type="button" class="stb-link" id="bp-reset">Reset</button>
    <button type="button" class="stb-btn stb-btn--ghost" id="bp-copy">Copy link</button>
    <button type="button" class="stb-btn" id="bp-print" title="Opens your print window. Choose Save as PDF to keep a copy.">Download report</button>
   </div>
  </div>
  <div class="stb-grid">
   <form class="stb-inputs" id="bp-form" autocomplete="off" novalidate onsubmit="return false">
    <section class="stb-group" aria-labelledby="bp-g1">
     <h2 class="stb-h2 num" id="bp-g1"><span></span>Your Budget</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full">
       <label class="stb-label" for="bp-budget">What you can spend on a car each month</label>
       ${bpBox('budget', '$', '750', 'a month', 'money', true)}
       <p class="stb-hint">Count everything the car costs you, not just the payment.</p>
      </div>
      <div class="stb-field stb-field--full">
       <span class="stb-label">Your budget has to cover</span>
       <div class="bp-covers">
        <div class="bp-always"><i aria-hidden="true"></i>The car payment<small>Always</small></div>
        ${bpToggle('cGas', 'Gas', 'Turn off if gas comes out of another part of your budget.', true)}
        ${bpToggle('cIns', 'Insurance', 'Turn off if you pay for insurance another way.', true)}
        ${bpToggle('cMaint', 'Maintenance', 'Oil, tires, brakes and repairs.', true)}
       </div>
      </div>
     </div>
    </section>
    <section class="stb-group" aria-labelledby="bp-g2">
     <h2 class="stb-h2 num" id="bp-g2"><span></span>The Car You Want</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full"><span class="stb-label" id="bp-cond-l">New or used</span>${bpSeg('cond', BP_CONDS, 'New or used')}<p class="stb-hint" id="bp-cond-hint">&nbsp;</p></div>
      <div class="stb-field stb-field--full"><span class="stb-label">Type</span>${bpSeg('type', BP_TYPES, 'Type')}</div>
      <div class="stb-field stb-field--full"><span class="stb-label">Seats</span>${bpSeg('seats', BP_SEATS, 'Seats')}</div>
      <div class="stb-field stb-field--full"><span class="stb-label">Must-haves (optional)</span><div class="bp-chips" id="bp-must" role="group" aria-label="Must-haves">${BP_MUST.map(m => '<button type="button" data-v="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>').join('')}</div></div>
      <div class="stb-field">
       <label class="stb-label" for="bp-zip">ZIP code (optional)</label>
       <div class="stb-box"><input id="bp-zip" inputmode="numeric" maxlength="5" placeholder="ZIP code" autocomplete="postal-code"></div>
       <p class="stb-hint">Only used in the searches below. It isn't saved or put in shared links.</p>
      </div>
     </div>
    </section>
    <section class="stb-group" aria-labelledby="bp-g3">
     <h2 class="stb-h2 num" id="bp-g3"><span></span>The Loan</h2>
     <div class="stb-fields">
      <div class="stb-field"><label class="stb-label" for="bp-down">Down payment</label>${bpBox('down', '$', '3,000', '', 'money')}<p class="stb-hint">Cash you'll put down</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-trade">Trade-in value</label>${bpBox('trade', '$', '0', '', 'money')}<p class="stb-hint">After paying off any loan on it</p></div>
      <div class="stb-field stb-field--full"><label class="stb-label" for="bp-state">State</label><div class="stb-box stb-box--select"><select id="bp-state">${states}</select></div></div>
      <div class="stb-field"><label class="stb-label" for="bp-stateRate">State tax</label>${bpBox('stateRate', '', '6.25', '%', 'rate')}<p class="stb-hint" id="bp-state-note">&nbsp;</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-localRate">Local tax</label>${bpBox('localRate', '', '0', '%', 'rate')}<p class="stb-hint">City or county rate, if your state adds one</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-fees">Fees</label>${bpBox('fees', '$', '1,000', '', 'money')}<p class="stb-hint">Dealer doc fee, title and registration</p></div>
      <div class="stb-field stb-field--full">${bpToggle('roll', 'Roll taxes and fees into the loan', 'Off means you pay them up front, on top of your down payment.', true)}</div>
      <div class="stb-field"><label class="stb-label" for="bp-apr">Interest rate (APR)</label>${bpBox('apr', '', '6.5', '%', 'rate')}<p class="stb-hint">Use the rate your bank or dealer quotes you</p></div>
      <div class="stb-field"><span class="stb-label" id="bp-term-l">Loan length (months)</span>${bpSeg('term', BP_TERMS.map(n => [String(n), String(n)]), 'Loan length in months').replace('stb-seg stb-seg--small', 'stb-seg')}<p class="stb-hint" id="bp-term-hint">5 years</p></div>
      <div class="stb-field stb-field--full stb-math" id="bp-m-loan"></div>
      <div class="stb-field stb-field--full wy-loanint" id="bp-int">
       <div class="stb-k-row"><span class="stb-k">Interest you'd pay</span></div>
       <b class="stb-int-big" id="bp-i-total">$0</b>
       <p class="stb-sub" id="bp-i-sub">&nbsp;</p>
       <div class="stb-split" aria-hidden="true"><span class="stb-split-p" id="bp-i-bar-p"></span><span class="stb-split-i" id="bp-i-bar-i"></span></div>
       <div class="stb-split-key"><span><i style="background:#6B6E73"></i>Borrowed<b id="bp-i-principal">$0</b></span><span><i style="background:#AD0304"></i>Interest<b id="bp-i-interest">$0</b></span></div>
       <details class="wy-dd"><summary>More interest figures</summary><dl class="stb-rows" id="bp-i-more"></dl></details>
       <details class="wy-dd"><summary>Compare loan lengths</summary><table class="stb-table" id="bp-i-compare"></table><p class="stb-hint">Longer loans buy more car for the same payment, but cost more in interest.</p></details>
       <details class="wy-dd"><summary>See it year by year</summary><table class="stb-table" id="bp-i-years"></table></details>
      </div>
     </div>
    </section>
    <section class="stb-group" aria-labelledby="bp-g4">
     <h2 class="stb-h2 num" id="bp-g4"><span></span>Running Costs</h2>
     <div class="stb-fields">
      <div class="stb-field"><label class="stb-label" for="bp-miles">Miles you drive</label>${bpBox('miles', '', '12,000', 'a year', 'int')}<p class="stb-hint" id="bp-miles-hint">&nbsp;</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-mpg">Fuel economy</label>${bpBox('mpg', '', '28', 'mpg', 'dec')}<p class="stb-hint">Combined rating for the kind of car you want</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-gas">Gas price</label>${bpBox('gas', '$', '3.75', 'a gallon', 'cents')}<p class="stb-hint" id="bp-gas-hint">&nbsp;</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-ins">Insurance</label>${bpBox('ins', '$', '180', 'a month', 'money')}<p class="stb-hint" id="bp-ins-hint">&nbsp;</p></div>
      <div class="stb-field"><label class="stb-label" for="bp-maint">Maintenance</label>${bpBox('maint', '$', '100', 'a month', 'money')}<p class="stb-hint" id="bp-maint-hint">&nbsp;</p></div>
      <div class="stb-field stb-field--full stb-math" id="bp-m-gas"></div>
      <div class="stb-field stb-field--full bp-dds">
       <details class="wy-dd"><summary>Compare miles a year</summary><table class="stb-table" id="bp-miles-compare"></table><p class="stb-hint" id="bp-miles-compare-hint">&nbsp;</p></details>
      </div>
     </div>
    </section>
   </form>
   <aside class="stb-results" id="bp-results" aria-label="Your results">
    <div class="stb-k-row"><span class="stb-k">Your monthly budget</span></div>
    <div class="stb-pay"><b id="bp-r-budget">$0</b><span>/mo</span></div>
    <p class="stb-sub" id="bp-r-covers">&nbsp;</p>
    <dl class="stb-rows" id="bp-r-rows"></dl>
    <div class="stb-math" id="bp-m-left"></div>
    <div class="bp-outside" id="bp-r-outside" hidden></div>
    <div class="stb-earn">
     <div class="stb-k-row"><span class="stb-k">Shop for cars up to</span></div>
     <p class="stb-earn-y" id="bp-r-price">$0</p>
     <p class="stb-sub" id="bp-r-price-sub">&nbsp;</p>
     <div class="stb-math" id="bp-m-price"></div>
    </div>
    <div class="stb-meta" id="bp-r-meta"></div>
   </aside>
  </div>
 </main>
 <section class="stb-sec" id="bp-sec-checks" aria-labelledby="bp-g5">
  <div class="stb-wrap">
   <h2 class="stb-h2 num" id="bp-g5"><span></span>Things to Check</h2>
   <p class="stb-sec-intro">Quick checks on your numbers. They change as you do.</p>
   <ul class="bp-checks" id="bp-checks"></ul>
  </div>
 </section>
 <section class="stb-sec" id="bp-sec-grid" aria-labelledby="bp-g6">
  <div class="stb-wrap">
   <h2 class="stb-h2 num" id="bp-g6"><span></span>Every Loan, Every Budget</h2>
   <p class="stb-sec-intro">The most car you could buy at each loan length and monthly budget. Up and down changes the loan. Left and right changes what you spend a month.</p>
   <div class="wy-panel" id="bp-grid"></div>
  </div>
 </section>
 <section class="stb-sec" id="bp-sec-find" aria-labelledby="bp-g7">
  <div class="stb-wrap">
   <h2 class="stb-h2 num" id="bp-g7"><span></span>Find Cars That Fit</h2>
   <p class="stb-sec-intro">Searches built from your numbers, so you don't have to type them in. Nothing is sent anywhere until you choose to search.</p>
   <div class="bp-find">
    <div>
     <h3 class="bp-h3">Five searches to start with</h3>
     <ul class="bp-searches" id="bp-searches"></ul>
     <p class="stb-hint">Search opens Google in a new tab with those words, including your ZIP code if you added one.</p>
    </div>
    <div>
     <h3 class="bp-h3">Ask an AI assistant</h3>
     <p class="bp-p">Copy this and paste it into the AI chat you use. It asks for 5 specific cars that fit your numbers.</p>
     <pre class="bp-prompt" id="bp-prompt"></pre>
     <button type="button" class="stb-btn" id="bp-copy-prompt">Copy prompt</button>
    </div>
   </div>
  </div>
 </section>
 <section class="stb-how">
  <div class="stb-wrap">
   <h2 class="stb-h2">How We Figure It</h2>
   <div class="stb-how-grid">
    <div><span class="stb-how-n">01</span><h3>What's Left for the Payment</h3><p>Your monthly budget, minus the gas, insurance and maintenance it has to cover. Gas is miles ÷ 12 ÷ mpg × gas price.</p></div>
    <div><span class="stb-how-n">02</span><h3>The Most You Can Borrow</h3><p>A standard car-loan formula turns that payment, your rate and the loan length into the most you can borrow.</p></div>
    <div><span class="stb-how-n">03</span><h3>The Most Car</h3><p>Add your down payment and trade-in, take off tax and fees (if they go in the loan), and you get the highest price that keeps the payment in your budget.</p></div>
    <div><span class="stb-how-n">04</span><h3>The Checks and Searches</h3><p>Rules of thumb flag anything worth a second look: 20% down on a new car, 10% on a used one, and 60 months or less. The searches use your price, car and ZIP code.</p></div>
   </div>
  </div>
 </section>
 <footer class="stb-foot"><div class="stb-wrap">
  <p>Estimates only, not financial advice. Your real rate, taxes, insurance and running costs depend on your credit, the car and where you live.</p>
  <p>State tax rates are each state's base rate on a vehicle purchase (checked November 2026); some states add local taxes or tax cars differently, so check with your DMV. Search links go to Google; RoadStar doesn't see or save them.</p>
 </div></footer>
 <button type="button" class="stb-bar" id="bp-bar" aria-label="Jump to your results">
  <span class="stb-bar-item"><small>Car payment</small><b id="bp-bar-v1">$0</b></span>
  <span class="stb-bar-item"><small>Shop up to</small><b id="bp-bar-v2">$0</b></span>
  <span class="stb-bar-go">Results ↓</span>
 </button>
</div>`;
}

/* ---------- reading and writing the inputs ---------- */
function bpFmt(el) {
  const f = el.getAttribute('data-fmt'), n = bpNum(el.value);
  if (el.value.trim() === '') return;
  el.value = f === 'money' || f === 'int' ? bpInt(n) : f === 'cents' ? n.toFixed(2) : String(Math.round(n * 1000) / 1000);
}
function bpSegVal(id) { const b = bpRoot.querySelector('#bp-' + id + ' [aria-pressed="true"]'); return b ? b.getAttribute('data-v') : null; }
function bpSetSeg(id, val) { bpRoot.querySelectorAll('#bp-' + id + ' button').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-v') === String(val) ? 'true' : 'false')); }
function bpRead() {
  const n = id => Math.max(0, bpNum(bp$(id).value));
  return {
    budget: n('budget'), cGas: bp$('cGas').checked, cIns: bp$('cIns').checked, cMaint: bp$('cMaint').checked,
    cond: bpSegVal('cond') || 'used', type: bpSegVal('type') || 'any', seats: bpSegVal('seats') || 'any',
    must: [...bpRoot.querySelectorAll('#bp-must [aria-pressed="true"]')].map(b => b.getAttribute('data-v')),
    zip: (bp$('zip').value.match(/\d{5}/) || [''])[0],
    down: n('down'), trade: n('trade'), state: bp$('state').value, stateRate: n('stateRate'), localRate: n('localRate'), fees: n('fees'),
    roll: bp$('roll').checked, apr: n('apr'), term: +(bpSegVal('term') || 60),
    miles: n('miles'), mpg: n('mpg'), gas: n('gas'), ins: n('ins'), maint: n('maint')
  };
}
function bpLoad(v) {
  const set = (id, val) => { const el = bp$(id); el.value = val; bpFmt(el); };
  ['budget', 'down', 'trade', 'stateRate', 'localRate', 'fees', 'apr', 'miles', 'mpg', 'gas', 'ins', 'maint'].forEach(k => set(k, v[k]));
  bp$('cGas').checked = !!v.cGas; bp$('cIns').checked = !!v.cIns; bp$('cMaint').checked = !!v.cMaint; bp$('roll').checked = !!v.roll;
  bp$('state').value = BP_STATE[v.state] ? v.state : 'TX';
  bpSetSeg('cond', v.cond); bpSetSeg('type', v.type); bpSetSeg('seats', v.seats); bpSetSeg('term', v.term);
  bpRoot.querySelectorAll('#bp-must button').forEach(b => b.setAttribute('aria-pressed', v.must.indexOf(b.getAttribute('data-v')) >= 0 ? 'true' : 'false'));
  const st = BP_STATE[v.state]; bpRateEdited = !!st && Math.abs(v.stateRate - st.rate) > 1e-9 && st.rule !== 'ct';
}
function bpFromQuery() {
  const q = new URLSearchParams(location.search); if (!q.has('b')) return null;
  const v = Object.assign({}, BP_DEFAULTS, { must: [] });
  Object.keys(BP_KEYS).forEach(k => {
    const key = BP_KEYS[k]; if (!q.has(key)) return; const raw = q.get(key);
    if (typeof BP_DEFAULTS[k] === 'boolean') v[k] = raw === '1';
    else if (typeof BP_DEFAULTS[k] === 'number') v[k] = Math.max(0, bpNum(raw));
    else if (k === 'must') v.must = raw.split(',').filter(x => BP_MUST.some(m => m[0] === x));
    else v[k] = raw;
  });
  if (!BP_CONDS.some(x => x[0] === v.cond)) v.cond = BP_DEFAULTS.cond;
  if (!BP_TYPES.some(x => x[0] === v.type)) v.type = BP_DEFAULTS.type;
  if (!BP_SEATS.some(x => x[0] === v.seats)) v.seats = BP_DEFAULTS.seats;
  if (BP_TERMS.indexOf(v.term) < 0) v.term = BP_DEFAULTS.term;
  if (!BP_STATE[v.state]) v.state = BP_DEFAULTS.state;
  return v;
}
function bpLink(v) {
  const q = new URLSearchParams();
  Object.keys(BP_KEYS).forEach(k => { const val = v[k]; q.set(BP_KEYS[k], typeof val === 'boolean' ? (val ? '1' : '0') : Array.isArray(val) ? val.join(',') : String(val)); });
  return location.origin + location.pathname + '?' + q.toString() + location.hash;
}

// What a saved report needs (js/profile.js). The ZIP code is never part of it.
window.RSBudget = { report() {
  const v = bpRead(), c = bpCalc(v);
  return { query: new URL(bpLink(v)).search.slice(1), title: bpMoney(v.budget) + ' a month budget', figs: [['Shop up to', bpMoney(c.price)], ['Car payment', bpMoney(c.pay) + '/mo'], ['Interest', bpMoney(c.interest)]] };
} };

/* ---------- rendering ---------- */
function bpSchedule() { if (!bpRaf) bpRaf = requestAnimationFrame(bpRender); }
function bpSetHTML(id, html) { const el = bp$(id); if (el && el.innerHTML !== html) el.innerHTML = html; }
function bpRender() {
  bpRaf = 0;
  if (!bpRoot || !bpRoot.isConnected) return;
  const v = bpRead(), c = bpCalc(v); bpState = { v: v, c: c };
  const st = BP_STATE[v.state];
  // hints
  bp$('cond-hint').textContent = v.cond === 'new' ? 'New: plan on 20% down.' : v.cond === 'used' ? 'Used: plan on 10% down, and a bit more for upkeep.' : 'Either: plan on 10% down for used, 20% for new.';
  bp$('term-hint').textContent = bpYears(v.term);
  bp$('state-note').textContent = st && st.note ? st.note : ' ';
  bp$('miles-hint').textContent = 'About ' + bpInt(v.miles / 12) + ' miles a month';
  bp$('gas-hint').textContent = v.cGas ? 'About ' + (v.mpg > 0 ? bpInt(v.miles / 12 / v.mpg) : 0) + ' gallons a month' : 'Not in your budget: paid another way';
  bp$('ins-hint').textContent = v.cIns ? 'Get a quote for the kind of car you want' : 'Not in your budget: paid another way';
  bp$('maint-hint').textContent = v.cMaint ? 'Oil, tires, brakes and repairs, averaged' : 'Not in your budget: paid another way';
  // results panel
  bp$('r-budget').textContent = bpMoney(v.budget);
  const covers = ['the car payment'].concat(v.cGas ? ['gas'] : [], v.cIns ? ['insurance'] : [], v.cMaint ? ['maintenance'] : []);
  bp$('r-covers').textContent = 'Covers ' + (covers.length > 1 ? covers.slice(0, -1).join(', ') + ' and ' + covers.slice(-1) : covers[0]) + '.';
  const rows = [['gas', 'Gas', c.inb.gas, v.cGas], ['ins', 'Insurance', c.inb.ins, v.cIns], ['maint', 'Maintenance', c.inb.maint, v.cMaint]].filter(r => r[3]);
  const parts = [['pay', 'Car payment', c.left]].concat(rows.map(r => [r[0], r[1], r[2]])), sum = parts.reduce((a, p) => a + p[2], 0);
  const pct = (() => { const raw = parts.map(p => sum > 0 ? p[2] / sum * 100 : 0), fl = raw.map(Math.floor); let left = 100 - fl.reduce((a, b) => a + b, 0); raw.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0 && parts[i][2] > 0) { fl[i]++; left--; } }); return fl; })();
  const sw = k => '<i class="wy-sw" style="background:' + BP_COLORS[k] + '" aria-hidden="true"></i>';
  let rowsHtml = rows.map(r => '<div class="stb-row"><dt>' + sw(r[0]) + r[1] + '</dt><dd>' + bpMoney(r[2]) + '</dd></div>').join('');
  if (sum > 0) rowsHtml += '<div class="stb-row wy-mix-row"><dt class="wy-mix-k">How your budget splits</dt><dd class="wy-mix" role="img" aria-label="' + parts.map((p, i) => p[1] + ' ' + pct[i] + '%').join(', ') + '">' +
    parts.map((p, i) => p[2] > 0 ? '<span class="wy-mix-part" style="flex-grow:' + p[2] + ';background:' + BP_COLORS[p[0]] + ';color:' + (p[0] === 'pay' || p[0] === 'gas' ? '#fff' : '#000') + '"><b>' + pct[i] + '%</b></span>' : '').join('') + '</dd></div>';
  rowsHtml += '<div class="stb-row stb-row--total"><dt>' + sw('pay') + 'Left for the car payment</dt><dd>' + bpMoney(c.left) + '/mo</dd></div>';
  bpSetHTML('r-rows', rowsHtml);
  bpRoot.querySelectorAll('#bp-r-rows .wy-mix-part').forEach(s => { const b = s.firstChild; b.style.visibility = b.offsetWidth + 10 > s.clientWidth ? 'hidden' : ''; });
  const outs = [['gas', 'Gas', c.gas, v.cGas], ['ins', 'Insurance', v.ins, v.cIns], ['maint', 'Maintenance', v.maint, v.cMaint]].filter(r => !r[3]);
  const out = bp$('r-outside');
  out.hidden = !outs.length;
  if (outs.length) bpSetHTML('r-outside', '<span class="stb-k">Not in your budget</span><dl class="stb-rows">' + outs.map(r => '<div class="stb-row"><dt>' + r[1] + '</dt><dd>' + bpMoney(r[2]) + '</dd></div>').join('') + '</dl><p class="stb-sub">All in, the car costs you about <b>' + bpMoney(v.budget + c.outside) + '</b> a month.</p>');
  bp$('r-price').textContent = bpMoney(c.price);
  bp$('r-price-sub').innerHTML = c.price > 0
    ? 'About <b>' + bpMoney(c.otd) + '</b> out the door with tax and fees. That\'s ' + bpMoney(c.financed) + ' borrowed over ' + v.term + ' months at ' + bpRate(v.apr) + ', a ' + bpMoney(c.pay) + ' payment.'
    : (v.budget > 0 && c.left <= 0 ? 'What your budget has to cover uses up all of it.' : 'Add a budget above to see the most car it buys.');
  bpSetHTML('r-meta', [['Car payment', bpMoney(c.pay) + '/mo'], ['Due at signing', bpMoney(c.upfront)], ['Interest paid', bpMoney(c.interest)], ["Car's total cost", bpMoney(c.allIn)]].map(m => '<div><span class="stb-k">' + m[0] + '</span><b>' + m[1] + '</b></div>').join(''));
  // the math
  bpSetHTML('m-left', '<span class="stb-math-k">What\'s left for the payment</span>' + bpMoney(v.budget) + (rows.map(r => ' − ' + bpMoney(r[2]) + ' ' + r[1].toLowerCase()).join('')) + ' = <b>' + bpMoney(c.left) + '</b>');
  const r = v.apr / 100 / 12, maxLoan = r === 0 ? c.left * v.term : c.left * (1 - Math.pow(1 + r, -v.term)) / r;
  bpSetHTML('m-price', '<span class="stb-math-k">The most car</span>Most you can borrow = ' + bpMoney(c.left) + ' × (1 − (1 + ' + (r * 100).toFixed(4) + '%)<sup>−' + v.term + '</sup>) ÷ ' + (r * 100).toFixed(4) + '% = ' + bpMoney(maxLoan) + '<br>Price' + (v.roll ? ' + ' + bpMoney(c.tax) + ' tax + ' + bpMoney(v.fees) + ' fees' : '') + ' − ' + bpMoney(c.cash) + ' down' + (v.trade > 0 ? ' and trade-in' : '') + ' = ' + bpMoney(c.financed) + ' borrowed → <b>' + bpMoney(c.price) + '</b> (rounded down to the $100)');
  bpSetHTML('m-loan', '<span class="stb-math-k">The payment</span>Monthly rate r = ' + bpRate(v.apr) + ' ÷ 12 = ' + (r * 100).toFixed(4) + '%. Payment = ' + bpMoney(c.financed) + ' × r ÷ (1 − (1 + r)<sup>−' + v.term + '</sup>) = <b>' + bpCents(c.pay) + '</b>');
  bpSetHTML('m-gas', '<span class="stb-math-k">Gas</span>' + bpInt(v.miles) + ' miles ÷ 12 months ÷ ' + v.mpg + ' mpg × ' + bpCents(v.gas) + ' a gallon = <b>' + bpCents(c.gas) + '</b> a month');
  // interest block
  bp$('i-total').textContent = bpMoney(c.interest);
  bp$('i-sub').textContent = c.financed > 0 ? 'On ' + bpMoney(c.financed) + ' borrowed at ' + bpRate(v.apr) + ' APR over ' + v.term + ' months (' + bpYears(v.term) + ').' : 'Nothing borrowed.';
  const whole = c.financed + c.interest, pp = whole > 0 ? c.financed / whole * 100 : 0;
  bp$('i-bar-p').style.width = pp + '%'; bp$('i-bar-i').style.width = (whole > 0 ? 100 - pp : 0) + '%';
  bp$('i-principal').textContent = bpMoney(c.financed); bp$('i-interest').textContent = bpMoney(c.interest);
  const lower = v.apr >= 1 ? bpCalc(v, { apr: v.apr - 1 }) : null, more = bpCalc(v, { down: v.down + 1000 });
  bpSetHTML('i-more', [['Total of all payments', bpMoney(c.totalPaid)], ['Paid back for every $1 borrowed', c.financed > 0 ? bpCents(c.totalPaid / c.financed) : '$0.00'],
    ['A rate 1 point lower adds', lower ? bpMoney(lower.price - c.price) + ' to the most car' : '—'], ['Each extra $1,000 down adds', bpMoney(more.price - c.price) + ' to the most car']]
    .map(x => '<div class="stb-row"><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join(''));
  bpSetHTML('i-compare', '<thead><tr><th scope="col">Length</th><th scope="col">Most car</th><th scope="col">Payment</th><th scope="col">Interest</th></tr></thead><tbody>' +
    BP_TERMS.map(n => { const x = n === v.term ? c : bpCalc(v, { term: n }), sel = n === v.term; return '<tr' + (sel ? ' class="is-sel"' : '') + '><td>' + n + ' mo' + (sel ? '<span class="stb-tag">Yours</span>' : '') + '</td><td>' + bpMoney(x.price) + '</td><td>' + bpMoney(x.pay) + '/mo</td><td>' + bpMoney(x.interest) + '</td></tr>'; }).join('') + '</tbody>');
  const yrs = bpYearsTable(c.financed, v.apr, v.term, c.pay);
  bpSetHTML('i-years', '<thead><tr><th scope="col">Year</th><th scope="col">Paid</th><th scope="col">Interest</th><th scope="col">Toward the car</th><th scope="col">Still owed</th></tr></thead><tbody>' +
    (yrs.length ? yrs.map(y => '<tr><td>' + y.year + '</td><td>' + bpMoney(y.paid) + '</td><td>' + bpMoney(y.interest) + '</td><td>' + bpMoney(y.principal) + '</td><td>' + bpMoney(y.balance) + '</td></tr>').join('') : '<tr><td colspan="5">Nothing borrowed.</td></tr>') + '</tbody>');
  // miles compare
  const miles = [6000, 10000, 12000, 15000, 18000, 24000]; if (miles.indexOf(Math.round(v.miles)) < 0 && v.miles > 0) { miles.push(Math.round(v.miles)); miles.sort((a, b) => a - b); }
  bpSetHTML('miles-compare', '<thead><tr><th scope="col">Miles a year</th><th scope="col">Gas a month</th><th scope="col">Most car</th></tr></thead><tbody>' +
    miles.map(m => { const x = bpCalc(v, { miles: m }), sel = Math.round(m) === Math.round(v.miles); return '<tr' + (sel ? ' class="is-sel"' : '') + '><td>' + bpInt(m) + (sel ? '<span class="stb-tag">Yours</span>' : '') + '</td><td>' + bpMoney(x.gas) + '</td><td>' + bpMoney(x.price) + '</td></tr>'; }).join('') + '</tbody>');
  bp$('miles-compare-hint').textContent = v.cGas ? 'More miles means more gas, which leaves less of your budget for the car.' : 'Gas isn\'t in your budget, so miles don\'t change the most car here.';
  // checks
  const pill = { good: ['stb-pill--active', 'Good'], watch: ['stb-pill--outline', 'Check'], over: ['stb-pill--accent', 'Over'] };
  bpSetHTML('checks', bpChecks(v, c).map(k => '<li class="bp-check"><span class="stb-pill ' + pill[k.kind][0] + '">' + pill[k.kind][1] + '</span><div><b>' + bpEsc(k.title) + '</b><p>' + bpEsc(k.text) + '</p></div></li>').join(''));
  // grid
  bpGrid(v, c);
  // searches and prompt
  const ss = bpSearches(v, c);
  bpSetHTML('searches', c.price > 0 ? ss.map((s, i) => '<li class="bp-search"><span class="bp-why">' + bpEsc(s.why) + '</span><span class="bp-q">' + bpEsc(s.q) + '</span><span class="bp-acts"><button type="button" class="stb-link" data-copy="' + i + '">Copy</button><a class="stb-btn stb-btn--ghost" href="' + bpEsc(s.url) + '" target="_blank" rel="noopener noreferrer">Search Google</a></span></li>').join('') : '<li class="bp-empty">Searches appear once your budget leaves something for the car.</li>');
  bp$('prompt').textContent = bpPrompt(v, c);
  // phone bar
  bp$('bar-v1').textContent = bpMoney(c.pay) + '/mo'; bp$('bar-v2').textContent = bpK(c.price);
}

/* Every Loan, Every Budget: the most car at each loan length (down) and monthly budget (across). Read-only. */
function bpGrid(v, c) {
  const panel = bp$('grid'); panel.textContent = '';
  const step = v.budget >= 1500 ? 100 : 50;
  const cols = [-3, -2, -1, 0, 1, 2].map(k => Math.round(v.budget + k * step)).filter(b => b > 0);
  const cell = (n, b) => (n === v.term && b === v.budget) ? c : bpCalc(v, { term: n, budget: b });
  let lo = Infinity, hi = 0;
  BP_TERMS.forEach(n => cols.forEach(b => { const x = cell(n, b).price; lo = Math.min(lo, x); hi = Math.max(hi, x); }));
  const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const g = el('div', 'wy-grid'); g.style.setProperty('--cols', cols.length); g.setAttribute('aria-hidden', 'true');
  g.appendChild(el('div', 'wy-gutter')); g.appendChild(el('div', 'wy-gap')); g.appendChild(el('div', 'wy-st', 'Monthly budget'));
  g.appendChild(el('div', 'wy-gutter'));
  const corner = el('div', 'wy-corner'); corner.appendChild(el('span', 'wy-ll', 'Loan length')); g.appendChild(corner);
  const side = el('div', 'wy-lt'); side.appendChild(el('span', '', 'Loan length')); side.style.gridRow = '3 / span ' + BP_TERMS.length; g.appendChild(side);
  cols.forEach(b => { const h = el('div', 'wy-ch' + (b === v.budget ? ' is-on' : ''), bpMoney(b)); if (b === v.budget) h.appendChild(el('small', '', 'yours')); g.appendChild(h); });
  const two = (full, short) => { const s = el('span'); s.appendChild(el('span', 'wy-full', full)); s.appendChild(el('span', 'wy-short', short)); return s; };
  const sr = el('table'); const srBox = el('div', 'stb-sr'); srBox.appendChild(sr);
  sr.appendChild(el('caption', '', 'Most car you could buy, by loan length and monthly budget. Your pick is ' + v.term + ' months at ' + bpMoney(v.budget) + ' a month.'));
  const tb = el('tbody'); sr.appendChild(tb);
  BP_TERMS.forEach(n => {
    const rh = el('div', 'wy-rh' + (n === v.term ? ' is-on' : '')); const b = el('b'); b.appendChild(two(n + ' months', n + ' mo')); rh.appendChild(b);
    rh.appendChild(el('small', '', bpYears(n))); g.appendChild(rh);
    const tr = el('tr'); const th = el('th', '', n + ' months'); th.scope = 'row'; tr.appendChild(th);
    cols.forEach(bud => {
      const x = cell(n, bud), sel = n === v.term && bud === v.budget, diff = x.price - c.price;
      const box = el('div', 'wy-cell' + (sel ? ' is-sel' : ''));
      if (!sel) { const t = hi > lo ? (x.price - lo) / (hi - lo) : 0; box.style.background = 'rgb(' + [242, 242, 244].map((a, i) => Math.round(a + ([171, 174, 180][i] - a) * t)).join(',') + ')'; }
      const val = el('span', 'wy-v'); val.appendChild(two(bpMoney(x.price), bpK(x.price))); box.appendChild(val);
      const d = el('span', 'wy-d');
      if (sel) d.appendChild(two('Your pick', 'Yours'));
      else { const sg = diff > 0 ? '+' : diff < 0 ? '−' : '±'; d.appendChild(two(sg + bpMoney(Math.abs(diff)).replace('−', ''), sg + bpK(Math.abs(diff)))); }
      box.appendChild(d); g.appendChild(box);
      tr.appendChild(el('td', '', bpMoney(bud) + ' a month: ' + bpMoney(x.price) + (sel ? ' (your pick)' : ' (' + (diff >= 0 ? bpMoney(diff) + ' more' : bpMoney(-diff) + ' less') + ' than your pick)')));
    });
    tb.appendChild(tr);
  });
  panel.appendChild(g); panel.appendChild(srBox);
  const leg = el('div', 'wy-legend');
  const k1 = el('span', 'wy-li'); const s1 = el('i', 'wy-key'); s1.style.background = '#000'; k1.appendChild(s1); k1.appendChild(document.createTextNode('Your pick')); leg.appendChild(k1);
  const k2 = el('span', 'wy-li'); k2.appendChild(el('i', 'wy-ramp')); k2.appendChild(document.createTextNode('Darker squares buy more car')); leg.appendChild(k2);
  panel.appendChild(leg);
  const outs = [].concat(v.cGas ? ['gas'] : [], v.cIns ? ['insurance'] : [], v.cMaint ? ['upkeep'] : []);
  panel.appendChild(el('p', 'wy-note', 'Each square is the most car you could buy, and under it how much more (+) or less (−) that is than your pick.' + (outs.length ? ' The same ' + bpList(outs) + ' come' + (outs.length === 1 ? 's' : '') + ' out of every budget.' : '') + ' Your pick follows the budget and loan length you choose above.'));
}

/* ---------- the printed report (uses the pricing tool's report styles) ---------- */
function bpReport() {
  if (!bpState) return '';
  const v = bpState.v, c = bpState.c, st = BP_STATE[v.state];
  const logo = document.querySelector('.n-logo img');
  const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const head = '<div class="rp-head">' + (logo ? '<img src="' + bpEsc(logo.src) + '" alt="RoadStar" style="height:19pt;width:auto">' : '<b>RoadStar</b>') + '<div class="rp-head-r"><b>Car Budget report</b>' + date + ' · roadstarjournal.com</div></div>';
  const kv = rows => '<table class="rp-kv"><tbody>' + rows.map(r => '<tr' + (r[2] ? ' class="' + r[2] + '"' : '') + '><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</tbody></table>';
  const kpi = (l, val, sub, cls) => '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + l + '</span><b>' + val + '</b><em>' + sub + '</em></div>';
  const condType = [v.cond === 'either' ? 'New or used' : v.cond === 'new' ? 'New' : 'Used', bpTypeWords(v, false)].join(' ');
  const yours = kv([
    ['Monthly budget', bpMoney(v.budget)], ['It covers', ['car payment'].concat(v.cGas ? ['gas'] : [], v.cIns ? ['insurance'] : [], v.cMaint ? ['maintenance'] : []).join(', ')],
    ['Looking for', bpEsc(condType + (v.seats === '7' ? ', 7+ seats' : v.seats === '5' ? ', 5 seats' : '') + (v.must.length ? ', ' + v.must.map(m => BP_MUST.find(x => x[0] === m)[1].toLowerCase()).join(', ') : ''))],
    ['Down payment', bpMoney(v.down)], ['Trade-in', bpMoney(v.trade)], ['State', (st ? st.name : v.state) + ', ' + bpRate(v.stateRate) + (v.localRate ? ' + ' + bpRate(v.localRate) + ' local' : '')],
    ['Fees', bpMoney(v.fees)], ['Taxes and fees', v.roll ? 'Rolled into the loan' : 'Paid up front'], ['Interest rate (APR)', bpRate(v.apr)], ['Loan length', v.term + ' months'],
    ['Miles a year', bpInt(v.miles)], ['Fuel economy', v.mpg + ' mpg'], ['Gas price', bpCents(v.gas) + ' a gallon'], ['Insurance', bpMoney(v.ins) + ' a month'], ['Maintenance', bpMoney(v.maint) + ' a month']]);
  const split = [];
  if (v.cGas) split.push(['Gas', bpMoney(c.gas)]); if (v.cIns) split.push(['Insurance', bpMoney(v.ins)]); if (v.cMaint) split.push(['Maintenance', bpMoney(v.maint)]);
  split.push(['Left for the car payment', bpMoney(c.left) + ' a month', 'rp-total']);
  const outs = [].concat(v.cGas ? [] : [['Gas (not in budget)', bpMoney(c.gas)]], v.cIns ? [] : [['Insurance (not in budget)', bpMoney(v.ins)]], v.cMaint ? [] : [['Maintenance (not in budget)', bpMoney(v.maint)]]);
  const checks = bpChecks(v, c).map(k => '<tr><td><b>' + bpEsc(k.title) + '</b></td><td style="text-align:left;font-weight:500">' + bpEsc(k.text) + '</td></tr>').join('');
  const cmp = '<table class="rp-tbl"><thead><tr><th>Length</th><th>Most car</th><th>Payment</th><th>Interest</th></tr></thead><tbody>' + BP_TERMS.map(n => { const x = bpCalc(v, { term: n }); return '<tr' + (n === v.term ? ' class="is-sel"' : '') + '><td>' + n + ' months</td><td>' + bpMoney(x.price) + '</td><td>' + bpMoney(x.pay) + '</td><td>' + bpMoney(x.interest) + '</td></tr>'; }).join('') + '</tbody></table>';
  const step = v.budget >= 1500 ? 100 : 50, cols = [-3, -2, -1, 0, 1, 2].map(k => Math.round(v.budget + k * step)).filter(b => b > 0);
  const grid = '<table class="rp-tbl"><thead><tr><th>Loan</th>' + cols.map(b => '<th>' + bpMoney(b) + '</th>').join('') + '</tr></thead><tbody>' + BP_TERMS.map(n => '<tr><td>' + n + ' mo</td>' + cols.map(b => { const x = bpCalc(v, { term: n, budget: b }); return '<td' + (n === v.term && b === v.budget ? ' style="background:#000;color:#fff;font-weight:800"' : '') + '>' + bpMoney(x.price) + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table>';
  const searches = '<ol style="margin:0;padding-left:12pt;font-size:8.3pt;line-height:1.5">' + bpSearches(v, c).map(s => '<li>' + bpEsc(s.q) + '</li>').join('') + '</ol>';
  const foot = '<div class="rp-foot"><p>Estimates only, not financial advice; your real rate, taxes, insurance and running costs depend on your credit, the car and where you live. Rules of thumb: 20% down on a new car, 10% on a used one; 60 months or less. State tax rates are base vehicle rates checked November 2026; local taxes may apply.</p></div>';
  const page1 = '<div class="rp-page">' + head + '<h1 class="rp-h1">What ' + bpMoney(v.budget) + ' a month buys</h1>' +
    '<p class="rp-sub">' + bpEsc(condType) + ' · ' + (st ? st.name : v.state) + ' · ' + bpMoney(c.cash) + ' down · ' + v.term + '-month loan at ' + bpRate(v.apr) + ' APR · taxes and fees ' + (v.roll ? 'rolled into the loan' : 'paid up front') + '</p>' +
    '<div class="rp-kpis">' + kpi('Shop for cars up to', bpMoney(c.price), 'about ' + bpMoney(c.otd) + ' out the door', 'rp-hi') + kpi('Left for the car payment', bpMoney(c.left), 'a month') + kpi('Interest over the loan', bpMoney(c.interest), 'on ' + bpMoney(c.financed) + ' borrowed') + kpi('Due at signing', bpMoney(c.upfront), v.roll ? 'down payment' : 'down, tax and fees') + '</div>' +
    '<div class="rp-cols"><section><h2 class="rp-h2">Your Numbers</h2>' + yours + '</section><section><h2 class="rp-h2">Your Monthly Budget</h2>' + kv(split) + (outs.length ? '<h2 class="rp-h2">Not in Your Budget</h2>' + kv(outs.concat([['All in, a month', bpMoney(v.budget + c.outside), 'rp-total']])) : '') +
    '<h2 class="rp-h2">Compare Loan Lengths</h2>' + cmp + '</section></div>' +
    '<section class="rp-sec"><h2 class="rp-h2">Things to Check</h2><table class="rp-kv"><tbody>' + checks + '</tbody></table></section></div>';
  const page2 = '<div class="rp-page">' + head + '<section class="rp-sec" style="margin-top:0"><h2 class="rp-h2">Every Loan, Every Budget: the Most Car</h2>' + grid + '</section>' +
    '<div class="rp-cols" style="margin-top:11pt"><section><h2 class="rp-h2">Five Searches to Start With</h2>' + searches + '</section><section><h2 class="rp-h2">Ask an AI Assistant</h2><p style="margin:0;font-size:7.6pt;line-height:1.45;white-space:pre-wrap">' + bpEsc(bpPrompt(v, c)) + '</p></section></div>' + foot + '</div>';
  return page1 + page2;
}

/* ---------- mount ---------- */
function bpMount(host) {
  if (bpRoot && bpRoot.isConnected) { bpSchedule(); return; }
  host.innerHTML = bpMarkup();
  bpRoot = document.getElementById('bp-root');
  let report = document.getElementById('bp-report');
  if (!report) { report = document.createElement('div'); report.className = 'stb stb-report'; report.id = 'bp-report'; report.setAttribute('aria-hidden', 'true'); document.body.appendChild(report); }
  bpLoad(bpFromQuery() || Object.assign({}, BP_DEFAULTS, { must: [] }));
  // inputs
  bpRoot.querySelectorAll('input[data-fmt]').forEach(el => {
    el.addEventListener('input', bpSchedule);
    el.addEventListener('blur', () => { bpFmt(el); bpSchedule(); });
    el.addEventListener('focus', () => setTimeout(() => { try { el.select(); } catch (e) {} }, 0));
  });
  bp$('stateRate').addEventListener('input', () => { bpRateEdited = true; });
  bp$('state').addEventListener('change', () => { const st = BP_STATE[bp$('state').value]; if (st) { bp$('stateRate').value = st.rate; bpFmt(bp$('stateRate')); bpRateEdited = false; } bpSchedule(); });
  ['cGas', 'cIns', 'cMaint', 'roll'].forEach(id => bp$(id).addEventListener('change', bpSchedule));
  bp$('zip').addEventListener('input', () => { bp$('zip').value = bp$('zip').value.replace(/\D/g, '').slice(0, 5); bpSchedule(); });
  ['cond', 'type', 'seats', 'term'].forEach(id => bp$(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; bpSetSeg(id, b.getAttribute('data-v')); bpSchedule(); }));
  bp$('must').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); bpSchedule(); });
  bp$('showMath').addEventListener('change', () => bpRoot.classList.toggle('show-math', bp$('showMath').checked));
  bp$('reset').addEventListener('click', () => {
    if (history.replaceState) history.replaceState(history.state, '', location.href.split(/[?#]/)[0] + location.hash);
    bp$('zip').value = ''; bpLoad(Object.assign({}, BP_DEFAULTS, { must: [] })); bpSchedule();
  });
  const flash = (btn, text) => { const old = btn.textContent; btn.textContent = text; setTimeout(() => { btn.textContent = old; }, 1800); };
  const copy = (text, btn, done) => {
    const ok = () => flash(btn, done), fail = () => flash(btn, 'Press Ctrl+C to copy');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fail); else fail();
  };
  bp$('copy').addEventListener('click', () => { const url = bpLink(bpRead()); if (history.replaceState) history.replaceState(history.state, '', url); copy(url, bp$('copy'), 'Link copied'); });
  bp$('copy-prompt').addEventListener('click', () => copy(bp$('prompt').textContent, bp$('copy-prompt'), 'Prompt copied'));
  bp$('searches').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (!b || !bpState) return; const s = bpSearches(bpState.v, bpState.c)[+b.getAttribute('data-copy')]; if (s) copy(s.q, b, 'Copied'); });
  // printing: swap the page for the report while this tool is on screen
  const html = document.documentElement, visible = () => bpRoot && bpRoot.offsetParent !== null;
  const prep = () => { bpRender(); report.innerHTML = bpReport(); html.classList.add('bp-printing'); };
  bp$('print').addEventListener('click', () => { prep(); window.print(); });
  window.addEventListener('beforeprint', () => { if (visible()) prep(); });
  window.addEventListener('afterprint', () => html.classList.remove('bp-printing'));
  // phone summary bar
  const bar = bp$('bar');
  bar.addEventListener('click', () => bp$('results').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  const updateBar = () => { if (!visible()) { bar.classList.remove('is-on'); return; } const r = bp$('results').getBoundingClientRect(); bar.classList.toggle('is-on', window.scrollY > 120 && r.top > window.innerHeight - 40); };
  window.addEventListener('scroll', updateBar, { passive: true }); window.addEventListener('resize', () => { updateBar(); bpSchedule(); });
  bpRender();
}


// ---------- writer's desk: roles, profiles, templates, editor, review workflow ----------
// Roles come from how RoadStar is shared: Contributor = writer, Editor = editor, owner = owner.
// Stories live at desk/<writer id>/stories/<story id>; writers can only reach their own folder.
// Published copies live at posts/<slug>, which only editors can write.
const TEMPLATES = {
  news: { name: 'News brief', section: 'news', desc: 'Short and fast: the facts, one photo, links to your sources, and update notes when the story moves.',
    blocks: [{ t: 'p', x: '', ph: 'Lead with what happened, who it affects and when. Link to your sources.' }] },
  review: { name: 'Review or buyer’s guide', section: 'reviews', desc: 'A spec box, how it drives, what to check before buying, and a scored verdict.',
    blocks: [{ t: 'specs', title: 'Specifications', lay: 'right', rows: [['Price as tested', ''], ['Engine', ''], ['Power', ''], ['Torque', ''], ['Gearbox', ''], ['0–60 mph', ''], ['Top speed', ''], ['Weight', ''], ['Fuel economy', '']] },
      { t: 'p', x: '', ph: 'Set the scene: what the car is, who it’s for, and the one thing that matters most.' },
      { t: 'h2', x: 'Behind the wheel' }, { t: 'p', x: '', ph: 'How it drives: engine, steering, ride and brakes.' },
      { t: 'h2', x: 'What to check before you buy' }, { t: 'p', x: '', ph: 'The checks a buyer should make. Use the list button for a checklist.' },
      { t: 'verdict', score: null, line: '', pros: [], cons: [] }] },
  opinion: { name: 'Opinion column', section: 'opinion', desc: 'Your argument in your own voice, with your photo and bio beside the byline. A main photo is optional.',
    blocks: [{ t: 'p', x: '', ph: 'Make your argument in the first two sentences.' }] },
  feature: { name: 'Feature or car show report', section: 'features', desc: 'A long read or a show report, with photo galleries and captions.',
    blocks: [{ t: 'p', x: '', ph: 'Open with a scene: a place, a person or a moment.' }, { t: 'gallery', imgs: [], cap: '' }, { t: 'h2', x: '', ph: 'Heading for the next part' }, { t: 'p', x: '', ph: 'Keep going.' }] }
};
const TPL_BY_SECTION = { news: 'news', reviews: 'review', opinion: 'opinion', features: 'feature' };
const STATUS = { draft: 'Draft', review: 'In review', changes: 'Changes requested', scheduled: 'Scheduled', published: 'Published' };
const ROLE_ABOUT = {
  writer: 'Writes and edits their own stories, submits them for review and reads editors’ notes. Can’t publish.',
  editor: 'Reviews, edits and publishes any story, schedules publishing and sends stories back with notes.',
  owner: 'Everything an editor can do, plus running the team: profiles, titles and who appears in bylines.'
};
const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ''; } })();
const TAG_SUGGEST = (() => { const out = []; try { String(BANK_SRC).trim().split('\n').forEach(l => { const parts = l.split('|'); const mk = (parts[0] || '').trim(); if (!mk) return; out.push(mk); (parts[2] || '').split(',').forEach(m => { m = m.trim(); if (m) out.push(mk + ' ' + m); }); }); } catch (e) {} return out; })();
let bootDone = false, ensured = false, deskTab = null, deskTabPicked = false;
const DEMO = !!window.RS_DEMO;
const LIVE = !!window.RS_AUTH; // live site: real accounts through Neon Auth
const desk = {}; const deskSubs = new Set(); const deskLoaded = new Set();
let ed = null;
const clone = o => JSON.parse(JSON.stringify(o));
const storyPath = (uid, sid) => 'desk/' + uid + '/stories/' + sid;
const newSid = () => 's' + Date.now().toString(36) + rand4();
const myName = () => (staff[me.id] && staff[me.id].byline) || me.name || 'You';
const personName = uid => (uid && staff[uid] && staff[uid].byline) || (uid === me.id ? myName() : 'Someone');
function bylineOf(s){ return (s.authorId && staff[s.authorId] && staff[s.authorId].byline) || s.author || 'RoadStar staff'; }
function contentOf(s){ return { template: s.template, section: s.section, title: s.title || '', dek: s.dek || '', blocks: clone(s.blocks || []), image: s.image ? clone(s.image) : null, tags: (s.tags || []).slice(), seo: Object.assign({}, s.seo || {}), featured: !!s.featured, sample: !!s.sample }; }
function cleanBlocks(blocks){
  return (blocks || []).filter(b => {
    if (['p', 'h2', 'h3', 'quote'].includes(b.t)) return !!String(b.x || '').trim();
    if (b.t === 'ul' || b.t === 'ol') return (b.items || []).some(x => x.trim());
    if (b.t === 'img') return !!b.src;
    if (b.t === 'gallery') return (b.imgs || []).length > 0;
    return true;
  }).map(b => { const c = clone(b); delete c.ph; if (c.items) c.items = c.items.filter(x => x.trim()); return c; });
}
function deskReady(){ return deskLoaded.has(me.id); }
function toast(text, href, linkText){
  const old = document.querySelector('.ed-toast'); if (old) old.remove();
  const t = el('div', 'ed-toast'); t.setAttribute('role', 'status'); t.appendChild(el('span', '', text)); if (href) t.appendChild(link(href, '', linkText || 'View'));
  document.body.appendChild(t); setTimeout(() => t.remove(), 5000);
}
function msgPage(text, cta){ const c = el('div', 'n-container n-desk'); c.appendChild(el('h1', 'h1', 'Pit Wall')); c.appendChild(el('p', 'body-l', text)); if (cta) c.appendChild(cta); return c; }
function gateMsg(){
  if (!bootDone) return msgPage('Checking your access…');
  if (!db) return msgPage('The Pit Wall needs you to be signed in. Open RoadStar on claude.ai while signed in to Claude.');
  if (!isStaff()) return msgPage(DEMO ? 'The Pit Wall is for RoadStar writers and editors. In this test version, switch to Writer or Editor with the Test version menu at the bottom left.' : 'The Pit Wall is for RoadStar writers and editors.', link('#staff', 'rs-btn rs-btn--solid', 'Go to staff sign-in'));
  return null;
}
function field(label, input, hint, cls){ const f = el('div', 'field' + (cls ? ' ' + cls : '')); const l = el('label', '', label); if (!input.id) input.id = 'f' + rand4() + rand4(); l.htmlFor = input.id; f.appendChild(l); f.appendChild(input); if (hint) f.appendChild(el('span', 'hint', hint)); return f; }
function inp(val, ph, type){ const i = el('input'); i.type = type || 'text'; i.value = val || ''; if (ph) i.placeholder = ph; return i; }
function ta(val, ph, rows){ const t = el('textarea'); t.value = val || ''; if (ph) t.placeholder = ph; t.rows = rows || 3; return t; }
function sel(opts, val){ const s = el('select'); opts.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; if (String(v) === String(val)) o.selected = true; s.appendChild(o); }); return s; }
function btn(text, cls, fn){ const b = el('button', cls == null ? 'rs-btn rs-btn--sm rs-btn--outline' : cls, text); b.type = 'button'; if (fn) b.onclick = fn; return b; }
function statusPill(st){ return el('span', 'rs-pill st st-' + st, STATUS[st] || st); }

// ---------- start-up ----------
async function ensureStaff(){
  if (!isStaff() || !me.id || !staffLoaded) return false;
  if (ensured) return true;
  const s = staff[me.id]; const now = Date.now();
  try {
    if (!s) await db.doc('staff/' + me.id).set({ role: me.role, byline: '', title: '', bio: '', photo: null, active: true, joined: now, seen: now });
    else if (s.role !== me.role || !s.seen || now - s.seen > 6 * 3600e3) await db.doc('staff/' + me.id).update({ role: me.role, seen: now });
    ensured = true; return true;
  } catch (e) { return false; }
}
function subscribeDesk(uid){
  if (!uid || !db || deskSubs.has(uid)) return; deskSubs.add(uid);
  db.collection('desk/' + uid + '/stories').limit(500).onSnapshot(snap => {
    Object.keys(desk).forEach(k => { if (desk[k]._uid === uid) delete desk[k]; });
    snap.docs.forEach(d => { desk[d.id] = Object.assign({ id: d.id, _uid: uid }, d.data()); });
    deskLoaded.add(uid); cmsRerender(current);
  }, () => { deskLoaded.add(uid); cmsRerender(current); });
}
// The header's account menu (js/profile.js) and the game read window.RS_STAFF, so a signed-in staff member
// sees their name and photo there instead of "Sign in". Sent again when their byline or photo changes.
function shareStaff(){
  const s = staff[me.id] || {}, raw = String(s.byline || me.name || '').trim();
  const next = isStaff() && me.id ? { id: me.id, name: raw && raw.indexOf('@') < 0 ? raw : ROLE_NAME[me.role], role: me.role, roleName: ROLE_NAME[me.role], photo: s.photo && s.photo.src || '' } : null;
  const k = JSON.stringify(next); if (k === shareStaff.k) return; shareStaff.k = k;
  window.RS_STAFF = next; document.dispatchEvent(new CustomEvent('rs-staff'));
}
function startStaff(){
  $('deskLink').hidden = false; $('deskLink2').hidden = false; shareStaff();
  subscribeDesk(me.id); if (isEditor()) Object.keys(staff).forEach(subscribeDesk);
  ensureStaff();
  if (!assets) window.claude.use('assets').then(a => { assets = a; }).catch(() => {});
}
function start(){ bootDone = true; if (db && isStaff()) startStaff(); rerender(); }
function staffChanged(){ if (!bootDone || !isStaff()) return; if (isEditor()) Object.keys(staff).forEach(subscribeDesk); ensureStaff(); shareStaff(); }

// ---------- routing ----------
function cmsRoute(h){
  if (h === 'staff') { current = 'staff'; show('pg-desk'); renderStaff(); return true; }
  if (h === 'desk' || h.indexOf('desk-') === 0) { current = 'desk'; if (POLLS_ON) pdEl = null; signupsEl = null; pwCache = {}; if (h !== 'desk') { deskTab = h.slice(5); deskTabPicked = true; } else deskTabPicked = false; show('pg-desk'); renderDesk(); return true; }
  if (h === 'write') { current = 'write'; show('pg-write'); renderChooser(); return true; }
  if (h.indexOf('new-') === 0) { current = 'new:' + h.slice(4); show('pg-write'); createStory(h.slice(4)); return true; }
  if (h.indexOf('edit-post-') === 0) { current = 'editpost:' + h.slice(10); show('pg-write'); openFromPost(h.slice(10)); return true; }
  if (h.indexOf('edit-') === 0) { current = 'edit:' + h.slice(5); show('pg-write'); renderEditor(h.slice(5)); return true; }
  if (h === 'profile' || h.indexOf('profile-') === 0) { current = 'profile:' + (h.slice(8) || ''); show('pg-desk'); renderProfile(h.slice(8) || me.id); return true; }
  return false;
}
function cmsRerender(cur){
  if (LIVE) { const a = document.activeElement; if (a && a.closest && a.closest('.n-signin, .n-access')) return; }
  if (cur === 'staff') renderStaff();
  else if (cur === 'desk') renderDesk();
  else if (cur === 'write') renderChooser();
  else if (cur.indexOf('new:') === 0) { if (newWait && !creating) { const t = newWait; newWait = null; createStory(t); } }
  else if (cur.indexOf('edit:') === 0) { if (ed && ed.sid === cur.slice(5)) ed.refresh(); else renderEditor(cur.slice(5)); }
  else if (cur.indexOf('editpost:') === 0) openFromPost(cur.slice(9));
  else if (cur.indexOf('profile:') === 0) renderProfile(cur.slice(8) || me.id, true);
}
function leaving(){ if (ed) { ed.flush(); ed.destroy(); ed = null; } }
window.addEventListener('beforeunload', e => { if (ed && ed.unsaved()) { ed.flush(); e.preventDefault(); e.returnValue = ''; } });

// ---------- staff sign-in ----------
// ---------- live sign-in (Neon Auth) ----------
const authUI = { mode: 'in', email: '', note: '' };
let lastAuthBox = null, accessEl = null, signupsEl = null;
const authKey = () => authUI.mode + '|' + authUI.note;
const authBoxKept = () => (lastAuthBox && lastAuthBox.dataset.key === authKey() ? lastAuthBox : authBox());
function authError(e){
  const m = String((e && e.message) || '');
  if (/invalid email or password|invalid password|user not found|credential/i.test(m)) return 'That email and password don’t match an account.';
  if (/sign ?up is not enabled|disabled/i.test(m)) return 'New accounts are switched off. Ask the RoadStar owner to create your account.';
  if (/already exists|already registered/i.test(m)) return 'There’s already an account with that email. Sign in instead.';
  if (/password.*(short|length|at least)/i.test(m)) return 'Use a password of at least 8 characters.';
  if (/invalid otp|otp|code/i.test(m) && /invalid|expired|incorrect/i.test(m)) return 'That code didn’t work. Check it, or send a new one.';
  if (/too many|rate/i.test(m)) return 'Too many tries. Wait a minute, then try again.';
  return m || 'Something went wrong. Try again.';
}
async function afterSignIn(){
  let s = null; try { s = await fetch('/api/me', { credentials: 'same-origin', headers: { accept: 'application/json' } }).then(r => r.json()); } catch (e) {}
  location.href = s && ['writer', 'editor', 'owner'].includes(s.role) ? '/desk' : '/staff';
}
function authBox(){
  const A = window.RS_AUTH; const m = authUI.mode;
  const box = el('form', 'n-signin'); box.noValidate = true; box.dataset.key = authKey(); lastAuthBox = box;
  const err = el('p', 'err'); err.setAttribute('role', 'alert');
  const go = mode => { authUI.mode = mode; authUI.note = ''; renderStaff(); };
  const email = inp(authUI.email, 'you@example.com', 'email'); email.autocomplete = 'email'; email.required = true;
  const pass = inp('', '', 'password'); pass.required = true;
  const name = inp('', 'Your name'); name.autocomplete = 'name';
  const code = inp('', '6-digit code'); code.inputMode = 'numeric'; code.autocomplete = 'one-time-code';
  const primary = el('button', 'rs-btn rs-btn--lg rs-btn--solid'); primary.type = 'submit';
  const alt = el('div', 'alt');
  const altBtn = (text, fn) => { const b = el('button', '', text); b.type = 'button'; b.onclick = fn; alt.appendChild(b); return b; };
  let submit = null;
  const head = (t, p) => { box.appendChild(el('h2', 'h3', t)); if (p) box.appendChild(el('p', 'muted', p)); };
  if (authUI.note) box.appendChild(el('p', 'ok', authUI.note));
  box.appendChild(err);
  if (m === 'in') {
    const open = !!(A.now() && A.now().signupOpen);
    head('Sign in', open ? 'For RoadStar writers, editors and the owner.' : 'For RoadStar writers, editors and the owner. New writers get their account from the owner.');
    pass.autocomplete = 'current-password';
    box.appendChild(field('Email', email)); box.appendChild(field('Password', pass));
    primary.textContent = 'Sign in';
    submit = async () => {
      authUI.email = email.value.trim();
      try { await A.signIn(authUI.email, pass.value); await afterSignIn(); }
      catch (e) {
        if (e.status === 403 || /not verified/i.test(e.message)) { try { await A.sendCode(authUI.email, 'email-verification'); } catch (x) {} authUI.mode = 'verify'; authUI.note = 'Confirm your email first. We sent a code to ' + authUI.email + '.'; renderStaff(); return; }
        throw e;
      }
    };
    altBtn('Forgot your password?', () => { authUI.email = email.value.trim(); go('forgot'); });
    if (open) altBtn('New to the team? Create your account', () => { authUI.email = email.value.trim(); go('up'); });
  } else if (m === 'up' && !(A.now() && A.now().signupOpen)) {
    head('New accounts are switched off', 'Ask the RoadStar owner to create your account. You’ll get a code by email to confirm it the first time you sign in.');
    altBtn('Back to sign in', () => go('in'));
    primary.hidden = true;
  } else if (m === 'up') {
    head('Create your account', 'Use the email the RoadStar owner knows you by. The owner then gives your account a role.');
    pass.autocomplete = 'new-password'; pass.minLength = 8;
    box.appendChild(field('Name', name)); box.appendChild(field('Email', email)); box.appendChild(field('Password', pass, 'At least 8 characters.'));
    primary.textContent = 'Create account';
    submit = async () => {
      authUI.email = email.value.trim();
      if (pass.value.length < 8) throw new Error('Use a password of at least 8 characters.');
      const r = await A.signUp(name.value.trim() || authUI.email.split('@')[0], authUI.email, pass.value);
      const u = r && r.user;
      if (u && u.emailVerified) { await afterSignIn(); return; }
      try { await A.sendCode(authUI.email, 'email-verification'); } catch (x) {}
      authUI.mode = 'verify'; authUI.note = 'Account created. We sent a code to ' + authUI.email + ' to confirm it’s yours.'; renderStaff();
    };
    altBtn('Already have an account? Sign in', () => go('in'));
  } else if (m === 'verify') {
    head('Confirm your email', 'Enter the 6-digit code we emailed to ' + (authUI.email || 'you') + '. It may take a minute to arrive.');
    if (!authUI.email) box.appendChild(field('Email', email));
    box.appendChild(field('Code', code));
    primary.textContent = 'Confirm email';
    submit = async () => {
      const em = authUI.email || email.value.trim(); authUI.email = em;
      await A.verify(em, code.value.trim());
      const s = await A.refresh();
      if (s && s.signedIn) { await afterSignIn(); return; }
      authUI.mode = 'in'; authUI.note = 'Email confirmed. Sign in to continue.'; renderStaff();
    };
    altBtn('Send a new code', async () => { try { await A.sendCode(authUI.email || email.value.trim(), 'email-verification'); err.textContent = ''; authUI.note = 'New code sent.'; renderStaff(); } catch (e) { err.textContent = authError(e); } });
    altBtn('Back to sign in', () => go('in'));
  } else if (m === 'forgot') {
    head('Reset your password', 'We’ll email you a code to set a new password.');
    box.appendChild(field('Email', email));
    primary.textContent = 'Send code';
    submit = async () => { authUI.email = email.value.trim(); await A.sendCode(authUI.email, 'forget-password'); authUI.mode = 'reset'; authUI.note = 'Code sent to ' + authUI.email + '.'; renderStaff(); };
    altBtn('Back to sign in', () => go('in'));
  } else if (m === 'reset') {
    head('Set a new password', 'Enter the code we emailed to ' + authUI.email + ' and your new password.');
    pass.autocomplete = 'new-password';
    box.appendChild(field('Code', code)); box.appendChild(field('New password', pass, 'At least 8 characters.'));
    primary.textContent = 'Set new password';
    submit = async () => {
      if (pass.value.length < 8) throw new Error('Use a password of at least 8 characters.');
      await A.resetPassword(authUI.email, code.value.trim(), pass.value);
      authUI.mode = 'in'; authUI.note = 'Password changed. Sign in with your new password.'; renderStaff();
    };
    altBtn('Send a new code', async () => { try { await A.sendCode(authUI.email, 'forget-password'); authUI.note = 'New code sent.'; renderStaff(); } catch (e) { err.textContent = authError(e); } });
    altBtn('Back to sign in', () => go('in'));
  }
  box.appendChild(primary); box.appendChild(alt);
  box.onsubmit = async ev => {
    ev.preventDefault(); err.textContent = ''; primary.disabled = true;
    try { await submit(); } catch (e) { err.textContent = authError(e); }
    primary.disabled = false;
  };
  setTimeout(() => { const f = box.querySelector('input'); if (f && !f.value) f.focus(); }, 0);
  return box;
}
function signOutBtn(){
  return btn('Sign out', 'rs-btn rs-btn--lg rs-btn--ghost', async e => { e.target.disabled = true; try { await window.RS_AUTH.signOut(); } catch (x) {} location.href = '/staff'; });
}
function liveStaffHero(top){
  const S = window.RS_AUTH.now() || { signedIn: false };
  const label = S.user ? (S.user.name || S.user.email) : '';
  if (!S.signedIn) { top.appendChild(el('p', 'body-l', 'Writers, editors and the owner sign in here to reach the Pit Wall.')); top.appendChild(authBoxKept()); return; }
  if (S.user && !S.user.emailVerified) {
    if (authUI.mode !== 'verify') { authUI.mode = 'verify'; authUI.email = S.user.email; }
    top.appendChild(el('p', 'body-l', 'You’re signed in as ' + label + ', but your email isn’t confirmed yet.'));
    top.appendChild(authBoxKept()); top.appendChild(signOutBtn()); return;
  }
  if (isStaff()) {
    const who = el('div', 'who who--lg'); who.appendChild(avatar(me.id, myName(), 56)); const t = el('div');
    t.appendChild(el('b', '', 'Signed in as ' + myName())); t.appendChild(el('span', 'rs-pill rs-pill--active', ROLE_NAME[me.role])); who.appendChild(t); top.appendChild(who);
    const acts = el('div', 'n-acts'); acts.appendChild(link('#desk', 'rs-btn rs-btn--lg rs-btn--solid', 'Open the Pit Wall')); acts.appendChild(link('#profile', 'rs-btn rs-btn--lg rs-btn--outline', 'Edit your profile')); acts.appendChild(signOutBtn()); top.appendChild(acts);
    return;
  }
  top.appendChild(el('p', 'body-l', 'You’re signed in as ' + label + '. This account can’t write for RoadStar yet: the owner gives it a role in the Pit Wall, under Team.'));
  if (S.ownerExists === false) {
    const n = el('div', 'card-note card-note--col');
    n.appendChild(el('b', '', 'Setting up RoadStar?'));
    n.appendChild(el('p', '', 'To make this the owner account, open the Neon Console, then Better Auth, then Users. Choose Make admin next to ' + (S.user.email || 'your email') + ', then sign out and sign in again.'));
    top.appendChild(n);
  }
  top.appendChild(signOutBtn());
}
// owner's Staff access panel: every account that can sign in, and its role
function liveAccessNode(){
  const A = window.RS_AUTH; const box = el('section', 'n-access');
  box.appendChild(el('h2', 'h3', 'Staff access'));
  box.appendChild(el('p', 'muted', 'Everyone who has an account. Give someone a role to let them into the Pit Wall; set No access to take it away. Changes apply the next time they load a page.'));
  const holder = el('div'); box.appendChild(holder);
  const load = () => {
    holder.textContent = ''; holder.appendChild(el('p', 'n-empty', 'Loading accounts…'));
    A.team.list().then(j => {
      holder.textContent = '';
      const users = (j && j.users) || [];
      if (!users.length) { holder.appendChild(el('p', 'n-empty', 'No accounts yet.')); return; }
      const rows = users.map(u => {
        const tr = el('tr'); const td = el('td'); const who = el('div', 'who'); who.appendChild(avatar(u.id, u.name || u.email, 32)); const st = el('div', 'stack'); st.appendChild(el('b', '', u.name || u.email)); st.appendChild(el('span', 'caption muted', u.email)); who.appendChild(st); td.appendChild(who); tr.appendChild(td);
        tr.appendChild(el('td', '', u.emailVerified ? 'Confirmed' : 'Not yet'));
        const rc = el('td');
        if (u.owner) rc.appendChild(el('b', '', 'Owner'));
        else {
          const s = sel([['none', 'No access'], ['writer', 'Writer'], ['editor', 'Editor']], u.role || 'none');
          s.setAttribute('aria-label', 'Role for ' + (u.name || u.email));
          s.onchange = async () => { s.disabled = true; try { await A.team.setRole(u.id, s.value); toast(s.value === 'none' ? 'Access removed.' : 'Role updated to ' + ROLE_NAME[s.value] + '.'); } catch (e) { toast('That didn’t save: ' + authError(e)); load(); } s.disabled = false; };
          rc.appendChild(s);
        }
        tr.appendChild(rc); return tr;
      });
      holder.appendChild(table(['Account', 'Email', 'Role'], rows));
    }).catch(e => { holder.textContent = ''; holder.appendChild(el('p', 'n-empty', 'Accounts couldn’t be loaded: ' + authError(e))); });
  };
  load();
  const f = el('form', 'n-signin n-addstaff'); f.noValidate = true;
  f.appendChild(el('h3', 'h3', 'Add a staff account'));
  f.appendChild(el('p', 'muted', 'Creates the account with a temporary password. Send it to them; they sign in at roadstarjournal.com/staff, confirm their email with a code, and can change the password with Forgot your password.'));
  const err = el('p', 'err'); err.setAttribute('role', 'alert'); f.appendChild(err);
  const nm = inp('', 'Their name'); const em = inp('', 'name@example.com', 'email'); const pw = inp('', 'At least 8 characters'); const rl = sel([['writer', 'Writer'], ['editor', 'Editor']], 'writer');
  f.appendChild(field('Name', nm)); f.appendChild(field('Email', em)); f.appendChild(field('Temporary password', pw)); f.appendChild(field('Role', rl));
  const b = el('button', 'rs-btn rs-btn--lg rs-btn--solid', 'Create account'); b.type = 'submit'; f.appendChild(b);
  f.onsubmit = async ev => {
    ev.preventDefault(); err.textContent = '';
    if (!nm.value.trim() || !em.value.trim() || pw.value.length < 8) { err.textContent = 'Add a name, an email and a temporary password of at least 8 characters.'; return; }
    b.disabled = true;
    try { await A.team.create({ name: nm.value.trim(), email: em.value.trim(), password: pw.value, role: rl.value }); toast('Account created for ' + em.value.trim() + '.'); nm.value = ''; em.value = ''; pw.value = ''; load(); }
    catch (e) { err.textContent = authError(e); }
    b.disabled = false;
  };
  box.appendChild(f);
  return box;
}
function renderStaff(){
  const pg = $('pg-desk'); pg.textContent = ''; document.title = 'Staff sign-in · RoadStar';
  const c = el('div', 'n-container'); pg.appendChild(c);
  const top = el('div', 'n-staff-hero'); top.appendChild(el('h1', 'd-l', 'Staff sign-in')); c.appendChild(top);
  if (!bootDone) top.appendChild(el('p', 'body-l', 'Checking who you are…'));
  else if (LIVE) liveStaffHero(top);
  else if (!db) top.appendChild(el('p', 'body-l', 'Sign in to Claude with the account RoadStar was shared with, then open this page again.'));
  else if (isStaff()) {
    const who = el('div', 'who who--lg'); who.appendChild(avatar(me.id, myName(), 56)); const t = el('div');
    t.appendChild(el('b', '', 'Signed in as ' + myName())); t.appendChild(el('span', 'rs-pill rs-pill--active', ROLE_NAME[me.role])); who.appendChild(t); top.appendChild(who);
    const acts = el('div', 'n-acts'); acts.appendChild(link('#desk', 'rs-btn rs-btn--lg rs-btn--solid', 'Open the Pit Wall')); acts.appendChild(link('#profile', 'rs-btn rs-btn--lg rs-btn--outline', 'Edit your profile')); top.appendChild(acts);
  } else if (me.maybeWriter) {
    top.appendChild(el('p', 'body-l', 'You’re signed in' + (me.name ? ' as ' + me.name : '') + '. If RoadStar was shared with you as a writer, open the desk to get started.'));
    const note = el('p', 'ed-msg'); const b = btn('Open the Pit Wall', 'rs-btn rs-btn--lg rs-btn--solid', async () => {
      b.disabled = true; me.role = 'writer'; ensured = false;
      if (await ensureStaff()) { startStaff(); navTo('#desk'); } else { me.role = 'reader'; b.disabled = false; note.textContent = 'This account can read RoadStar but can’t write for it. Ask the owner to share RoadStar with you as a Contributor.'; }
    }); top.appendChild(b); top.appendChild(note);
  } else {
    top.appendChild(el('p', 'body-l', DEMO ? 'You’re browsing as a reader. To try the Pit Wall, open the Test version menu at the bottom left of the page and switch to Writer or Editor.' : 'You’re signed in' + (me.name ? ' as ' + me.name : '') + '. This account can read RoadStar but can’t write for it. Ask the RoadStar owner to add you as a writer or an editor.'));
  }
  const r = el('section', 'n-row'); r.style.borderBottom = '0'; r.appendChild(rowHead('Who can do what'));
  const g = el('div', 'n-roles'); ['writer', 'editor', 'owner'].forEach(k => { const d = el('div', me.role === k ? 'on' : ''); d.appendChild(el('h3', 'h3', ROLE_NAME[k])); d.appendChild(el('p', '', ROLE_ABOUT[k])); g.appendChild(d); });
  r.appendChild(g);
  r.appendChild(el('p', 'muted body-s n-fine', LIVE ? 'Staff sign in with their email and password. The owner gives each account a role in the Pit Wall, under Team, and can take it away there too.' : DEMO ? 'In this test version, the Test version menu at the bottom left switches between roles, and everything you write stays in this browser. At launch, staff sign in with their RoadStar account.' : 'In this preview, sign-in runs through the Claude account RoadStar is shared with: share it as a Contributor to add a writer, or as an Editor to add an editor. At launch, staff sign in with their RoadStar account and keep the same roles.'));
  c.appendChild(r);
}

// ---------- desk ----------
function storyRow(s){
  const tr = el('tr'); const td = el('td'); td.appendChild(el('div', 'hl', s.title || 'Untitled story'));
  const sub = el('div', 'caption muted', (TEMPLATES[s.template] || {}).name || ''); if (s.sample) sub.appendChild(el('span', 'rs-pill sample', 'Sample post')); td.appendChild(sub); tr.appendChild(td);
  tr.appendChild(el('td', '', bylineOf(s)));
  const st = el('td'); st.appendChild(statusPill(s.status)); if (s.status === 'scheduled' && s.publishAt) st.appendChild(el('div', 'caption muted', fmtWhen(s.publishAt))); tr.appendChild(st);
  tr.appendChild(el('td', '', ago(s.updated || s.created || Date.now())));
  const a = el('td', 'acts'); a.appendChild(link('#edit-' + s.id, 'rs-btn rs-btn--sm rs-btn--outline', 'Open')); tr.appendChild(a);
  return tr;
}
function postRow(p){
  const tr = el('tr'); const td = el('td'); td.appendChild(el('div', 'hl', p.title)); const sub = el('div', 'caption muted', SECTIONS[p.section] || ''); if (p.sample) sub.appendChild(el('span', 'rs-pill sample', 'Sample post')); td.appendChild(sub); tr.appendChild(td);
  tr.appendChild(el('td', '', authorName(p)));
  const st = el('td'); st.appendChild(statusPill(p.published > Date.now() ? 'scheduled' : 'published')); tr.appendChild(st);
  tr.appendChild(el('td', '', p.published > Date.now() ? fmtWhen(p.published) : fmtDate(p.published)));
  const a = el('td', 'acts'); a.appendChild(link('#edit-post-' + p.id, 'rs-btn rs-btn--sm rs-btn--outline', 'Edit')); a.appendChild(link('#story-' + p.id, 'rs-btn rs-btn--sm rs-btn--ghost', 'View')); tr.appendChild(a);
  return tr;
}
function table(heads, rows){ const t = el('table'); const hr = el('tr'); heads.forEach(h => hr.appendChild(el('th', '', h))); t.appendChild(hr); rows.forEach(r => t.appendChild(r)); const w = el('div', 'tbl'); w.appendChild(t); return w; }
// ---------- Pit Wall: the staff back office (it used to be called the writer's desk) ----------
// A side menu of sections, a top bar, and the section's page. The owner's Daily Tier List pages come from js/pitwall.js.
// Addresses stay /desk and /desk/<section>, so old links and bookmarks keep working.
const PW_ICON = {
  overview: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  results: '<path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7M3 20h18"/>',
  trends: '<path d="M3 17l5-5 4 3 8-8M15 7h5v5"/>',
  picks: '<path d="M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10"/>',
  players: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3.3 3-5 5.5-5s4.7 1.7 5.5 5M16 5.5a3 3 0 010 5.6M17.5 14.3c1.6.6 2.6 2.2 3 4.7"/>',
  mail: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>',
  review: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  drafts: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  scheduled: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  published: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/>',
  team: '<path d="M12 3l8 3v6c0 4.5-3.3 7.8-8 9-4.7-1.2-8-4.5-8-9V6z"/>',
  person: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.1-4 4-6.2 7.5-6.2s6.4 2.2 7.5 6.2"/>',
  polls: '<path d="M5 20V12M10 20V6M15 20v-9M20 20v-5"/>',
  game: '<path d="M7 9v4M5 11h4M15.5 10.5h.01M18 12.5h.01M3.5 8.5C4 7 5.2 6 7 6h10c1.8 0 3 1 3.5 2.5l1 6.5c.3 2-1.6 3.4-3.3 2.4L15 15H9l-3.2 2.4C4.1 18.4 2.2 17 2.5 15z"/>',
  site: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'
};
function pwIcon(k){ const s = el('span', 'pw-ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter">' + (PW_ICON[k] || '') + '</svg>'; return s; }
let pwCache = {};
function deskSections(){
  const all = deskReady() ? Object.values(desk).sort((a, b) => (b.updated || 0) - (a.updated || 0)) : null;
  const now = Date.now(), S = [], owner = me.role === 'owner' && !!window.RSPit;
  const add = (key, label, group, icon, opt) => S.push(Object.assign({ key, label, group, icon }, opt || {}));
  if (owner) {
    add('overview', 'Overview', '', 'overview');
    add('results', 'Day report', 'Daily Tier List', 'results');
    add('trends', 'Trends', 'Daily Tier List', 'trends');
    add('picks', 'Your picks', 'Daily Tier List', 'picks', { badge: 'picks' });
    add('players', 'Players', 'Daily Tier List', 'players');
    add('signups', 'Sign-ups', 'Audience', 'mail');
  }
  if (POLLS_ON && isEditor()) add('polls', 'Polls', 'Audience', 'polls');
  if (isEditor()) {
    const ps = (posts || []).slice().sort((a, b) => (b.published || 0) - (a.published || 0));
    add('review', 'Needs review', 'Stories', 'review', { list: all && all.filter(s => s.status === 'review'), empty: 'Nothing is waiting for review.' });
    add('drafts', 'Drafts', 'Stories', 'drafts', { list: all && all.filter(s => s.status === 'draft' || s.status === 'changes'), empty: 'No drafts. Start a new story.' });
    add('scheduled', 'Scheduled', 'Stories', 'scheduled', { list: ps.filter(p => p.published > now), posts: true, empty: 'Nothing is scheduled.' });
    add('published', 'Published', 'Stories', 'published', { list: ps.filter(p => !(p.published > now)), posts: true, empty: 'Nothing published yet.' });
    add('team', 'Team', 'Settings', 'team');
  } else {
    const mine = all && all.filter(s => s._uid === me.id);
    add('mine', 'My stories', 'Stories', 'drafts', { list: mine && mine.filter(s => s.status !== 'published' && s.status !== 'scheduled'), empty: 'You haven’t started a story yet.' });
    add('published', 'Published', 'Stories', 'published', { list: mine && mine.filter(s => s.status === 'published' || s.status === 'scheduled'), empty: 'None of your stories are published yet.' });
  }
  add('profile', 'Your profile', 'Settings', 'person', { to: '#profile' });
  return S;
}
function renderDesk(){
  const pg = $('pg-desk'); pg.textContent = ''; document.title = 'Pit Wall · RoadStar';
  const gm = gateMsg(); if (gm) { pg.appendChild(gm); return; }
  const secs = deskSections(), pages = secs.filter(s => !s.to);
  if (deskTab === 'tierlist') deskTab = 'trends';
  if (!deskTabPicked || !pages.some(s => s.key === deskTab)) {
    const rv = secs.find(s => s.key === 'review');
    deskTab = pages.some(s => s.key === 'overview') ? 'overview' : isEditor() ? (!rv.list || rv.list.length ? 'review' : 'drafts') : 'mine';
  }
  const sec = pages.find(s => s.key === deskTab);
  document.title = sec.label + ' · Pit Wall · RoadStar';
  const wrap = el('div', 'pw'); pg.appendChild(wrap);
  // side menu
  const side = el('aside', 'pw-side'); side.setAttribute('aria-label', 'Pit Wall');
  const brand = el('div', 'pw-brand'); brand.appendChild(el('b', '', 'Pit Wall')); brand.appendChild(el('span', '', 'RoadStar back office')); side.appendChild(brand);
  const who = el('div', 'pw-me'); who.appendChild(avatar(me.id, myName(), 36)); const wt = el('div'); wt.appendChild(el('b', '', myName())); wt.appendChild(el('span', '', ROLE_NAME[me.role])); who.appendChild(wt); side.appendChild(who);
  const tog = el('button', 'pw-menu'); tog.type = 'button'; tog.setAttribute('aria-expanded', 'false'); tog.setAttribute('aria-controls', 'pwNav');
  tog.appendChild(pwIcon(sec.icon)); tog.appendChild(el('span', '', sec.label)); tog.appendChild(el('i', '', 'Menu'));
  tog.onclick = () => { const o = !side.classList.contains('pw-open'); side.classList.toggle('pw-open', o); tog.setAttribute('aria-expanded', String(o)); };
  side.appendChild(tog);
  const nav = el('nav', 'pw-nav'); nav.id = 'pwNav'; nav.setAttribute('aria-label', 'Pit Wall sections');
  let grp = null;
  secs.forEach(s => {
    if (s.group !== grp) { grp = s.group; if (grp) nav.appendChild(el('p', 'pw-group', grp)); }
    const a = link(s.to || ('#desk-' + s.key), 'pw-item'); a.appendChild(pwIcon(s.icon)); a.appendChild(el('span', 'pw-lbl', s.label));
    if (s.key === deskTab) a.setAttribute('aria-current', 'page');
    if (s.list && s.list.length && (s.key === 'review' || s.key === 'drafts' || s.key === 'mine')) a.appendChild(el('span', 'pw-count', String(s.list.length)));
    if (s.badge && window.RSPit) { const b = el('span', 'pw-badge'); b.hidden = true; a.appendChild(b); window.RSPit.badge(b); }
    nav.appendChild(a);
  });
  nav.appendChild(el('p', 'pw-group', 'Shortcuts'));
  [['/games/tier-list', 'Open the game', 'game'], ['/', 'View the site', 'site']].forEach(([h, t, i]) => { const a = el('a', 'pw-item pw-item--out'); a.href = LIVE_URLS ? h : (h === '/' ? '#home' : '#games-tier-list'); a.appendChild(pwIcon(i)); a.appendChild(el('span', 'pw-lbl', t)); nav.appendChild(a); });
  side.appendChild(nav);
  wrap.appendChild(side);
  // the page
  const main = el('div', 'pw-main n-desk'); wrap.appendChild(main);
  const top = el('header', 'pw-top'); const tl = el('div');
  tl.appendChild(el('p', 'pw-crumbs', 'Pit Wall' + (sec.group ? ' / ' + sec.group : '')));
  tl.appendChild(el('h1', 'pw-h1', sec.label)); top.appendChild(tl);
  const acts = el('div', 'pw-topacts');
  if (sec.group === 'Stories' || sec.key === 'overview' && isEditor() && !window.RSPit) acts.appendChild(link('#write', 'rs-btn rs-btn--solid', 'New story'));
  top.appendChild(acts); main.appendChild(top);
  const bodyEl = el('div', 'pw-body'); main.appendChild(bodyEl);
  if (sec.group === 'Stories' && staffLoaded && !(staff[me.id] && staff[me.id].byline)) { const n = el('div', 'card-note'); n.appendChild(el('p', '', 'Set up your byline. Readers see your name, photo and bio on every story you write.')); n.appendChild(link('#profile', 'rs-btn rs-btn--sm rs-btn--solid', 'Set up your profile')); bodyEl.appendChild(n); }
  const k = deskTab;
  // pages that load their own data are kept while the stories list refreshes underneath
  if (window.RSPit && window.RSPit.pages.includes(k)) { const rv = secs.find(s => s.key === 'review'); if (!pwCache[k]) pwCache[k] = window.RSPit.page(k, { review: rv && rv.list ? rv.list.length : 0 }); bodyEl.appendChild(pwCache[k]); return; }
  const boxed = n => { const c = el('section', 'pw-card pw-card--pad'); c.appendChild(n); return c; };
  if (k === 'team') { bodyEl.appendChild(boxed(teamNode())); return; }
  if (POLLS_ON && k === 'polls') { if (!pdEl) pdEl = pollsDeskNode(); bodyEl.appendChild(boxed(pdEl)); return; }
  if (k === 'signups') { if (!signupsEl) signupsEl = LIVE ? liveSignupsNode() : testSignupsNode(); bodyEl.appendChild(boxed(signupsEl)); return; }
  if (!sec.list) { bodyEl.appendChild(el('p', 'n-empty', 'Loading stories…')); return; }
  if (!sec.list.length) { const e = el('div', 'n-empty pw-card pw-card--pad'); e.appendChild(el('p', '', sec.empty)); if (k === 'mine' || k === 'drafts') e.appendChild(link('#write', 'rs-btn rs-btn--solid', 'New story')); bodyEl.appendChild(e); return; }
  bodyEl.appendChild(boxed(table(['Story', 'Writer', 'Status', sec.posts ? 'Date' : 'Last change', ''], sec.list.map(x => sec.posts ? postRow(x) : storyRow(x)))));
}
// The owner's list of readers who signed up for emails, with a CSV download for Mailchimp.
// The owner's list of people who signed up for updates (api/subscribers.js), and the new-sign-up alerts.
function liveSignupsNode(){
  const S = window.RS_AUTH.signups; const box = el('section', 'n-access n-signups');
  box.appendChild(el('h2', 'h3', 'Sign-ups for updates'));
  box.appendChild(el('p', 'muted', 'People who signed up for RoadStar updates on the site, newest first. The CSV includes only people still subscribed, with their consent details, ready to import into Mailchimp or another email service.'));
  const alerts = el('div', 'n-signups-alerts'); box.appendChild(alerts);
  const holder = el('div'); box.appendChild(holder);
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const paintAlerts = a => {
    alerts.textContent = '';
    a = a || {};
    const on = [a.email ? 'an email to ' + a.emailTo : '', a.discord ? 'a message in your Discord channel' : ''].filter(Boolean);
    alerts.appendChild(el('p', '', on.length ? 'New sign-up alerts: on. Each new sign-up sends ' + on.join(' and ') + '.' : 'New sign-up alerts: off. Sign-ups are still saved here. To get an alert each time, add RESEND_API_KEY or SIGNUP_DISCORD_WEBHOOK in Vercel (the README explains both), then redeploy.'));
    if (on.length) {
      const note = el('span', 'n-signups-note'); note.setAttribute('role', 'status');
      const t = el('button', 'rs-btn rs-btn--sm rs-btn--outline', 'Send a test alert'); t.type = 'button';
      t.onclick = async () => {
        t.disabled = true; note.textContent = 'Sending…';
        try {
          const r = await S.testAlert(); const sent = r.sent || {};
          note.textContent = Object.keys(sent).map(k => (k === 'email' ? 'Email: ' : 'Discord: ') + sent[k]).join('. ') + '.';
        } catch (e) { note.textContent = 'That didn’t send: ' + (e.message || e); }
        t.disabled = false;
      };
      const row = el('div', 'n-signups-top'); row.append(t, note); alerts.appendChild(row);
    }
  };
  const load = () => {
    holder.textContent = ''; holder.appendChild(el('p', 'n-empty', 'Loading sign-ups…'));
    S.list().then(j => {
      holder.textContent = ''; paintAlerts(j.alerts);
      const top = el('div', 'n-signups-top');
      top.appendChild(el('p', '', plural(j.total, 'person', 'people') + ' signed up.' + (j.unsubscribed ? ' ' + j.unsubscribed + ' unsubscribed.' : '')));
      const dl = el('a', 'rs-btn rs-btn--sm rs-btn--outline', 'Download CSV'); dl.href = S.csvUrl; dl.setAttribute('download', '');
      top.appendChild(dl); holder.appendChild(top);
      const people = j.people || [];
      if (!people.length) { holder.appendChild(el('p', 'n-empty', 'No sign-ups yet.')); return; }
      const rows = people.map(p => {
        const tr = el('tr');
        tr.appendChild(el('td', '', p.email));
        tr.appendChild(el('td', '', p.status !== 'subscribed' ? 'Unsubscribed' : [p.newsletter ? 'RoadStar updates' : '', p.accounts ? 'Account news' : '', p.games ? 'Games and stories' : ''].filter(Boolean).join(', ')));
        tr.appendChild(el('td', '', p.first ? fmtWhen(new Date(p.first).getTime()) : ''));
        const acts = el('td', 'acts');
        if (p.status === 'subscribed') {
          const u = el('button', 'rs-btn rs-btn--sm rs-btn--outline', 'Unsubscribe'); u.type = 'button';
          u.onclick = async () => { u.disabled = true; try { await S.unsubscribe(p.email); toast(p.email + ' won’t be emailed.'); load(); } catch (e) { u.disabled = false; toast('That didn’t save: ' + (e.message || e)); } };
          acts.appendChild(u);
        }
        const d = el('button', 'rs-btn rs-btn--sm rs-btn--outline', 'Delete'); d.type = 'button';
        d.onclick = () => confirmModal('Delete this email address', p.email + ' and its sign-up record will be removed for good. Use this when someone asks you to delete their data.', 'Delete for good', async () => {
          try { await S.remove(p.email); toast('Deleted.'); load(); } catch (e) { toast('That didn’t delete: ' + (e.message || e)); }
        });
        acts.appendChild(d); tr.appendChild(acts); return tr;
      });
      holder.appendChild(table(['Email', 'Signed up for', 'Signed up', ''], rows));
    }).catch(e => { holder.textContent = ''; holder.appendChild(el('p', 'n-empty', 'Sign-ups couldn’t be loaded: ' + (e.message || e))); });
  };
  load();
  return box;
}
// Test version: the sign-ups made in this browser.
function testSignupsNode(){
  const box = el('section', 'n-access n-signups');
  box.appendChild(el('h2', 'h3', 'Sign-ups for updates'));
  box.appendChild(el('p', 'muted', 'Test version: these are the sign-ups made in this browser. On the live site this tab lists everyone who signed up, lets you download them as a CSV, and shows whether new sign-up alerts are on.'));
  let all = []; try { all = JSON.parse(localStorage.getItem('roadstar-test.signups') || '[]'); } catch (e) {}
  if (!all.length) { box.appendChild(el('p', 'n-empty', 'No sign-ups yet. Try the form at the end of the front page.')); return box; }
  box.appendChild(table(['Email', 'Where', 'Signed up'], all.slice().reverse().map(x => { const tr = el('tr'); tr.appendChild(el('td', '', x.email)); tr.appendChild(el('td', '', { 'signup-page': 'Sign up page', 'front-page': 'Front page', 'story-page': 'End of a story' }[x.source] || 'Elsewhere')); tr.appendChild(el('td', '', fmtWhen(x.at))); return tr; })));
  return box;
}
function teamNode(){
  const w = el('div');
  if (me.role === 'owner' && LIVE) { if (!accessEl) accessEl = liveAccessNode(); w.appendChild(accessEl); }
  if (LIVE && me.role === 'owner') w.appendChild(el('h2', 'h3', 'Profiles and bylines'));
  if (me.role === 'owner' && !LIVE) {
    const n = el('div', 'card-note card-note--col');
    n.appendChild(el('p', '', DEMO ? 'In this test version, everyone who opens the Pit Wall in this browser appears here. At launch, the owner adds writers and editors by giving their RoadStar accounts a staff role.' : 'To add someone, share RoadStar with them from Claude. Choose Contributor for a writer or Editor for an editor. They appear here the first time they open the Pit Wall.'));
    if (!DEMO) n.appendChild(el('p', 'muted', 'To remove someone, change their access in Claude, then switch off “Show on the team” in their profile.'));
    w.appendChild(n);
  }
  const order = { owner: 0, editor: 1, writer: 2 };
  const ids = Object.keys(staff).filter(id => me.role === 'owner' || staff[id].active !== false).sort((a, b) => (order[staff[a].role] ?? 3) - (order[staff[b].role] ?? 3) || String(staff[a].byline).localeCompare(String(staff[b].byline)));
  if (!ids.length) { w.appendChild(el('p', 'n-empty', 'No one has opened the Pit Wall yet.')); return w; }
  const rows = ids.map(id => {
    const s = staff[id]; const tr = el('tr'); if (s.active === false) tr.className = 'off';
    const td = el('td'); const p = el('div', 'who'); p.appendChild(avatar(id, s.byline, 32)); const t = el('div', 'stack'); t.appendChild(el('b', '', s.byline || 'No byline yet')); if (s.title) t.appendChild(el('span', 'caption muted', s.title)); if (s.active === false) t.appendChild(el('span', 'caption muted', 'Hidden from the team')); p.appendChild(t); td.appendChild(p); tr.appendChild(td);
    tr.appendChild(el('td', '', ROLE_NAME[s.role] || 'Writer'));
    tr.appendChild(el('td', '', String((posts || []).filter(x => x.authorId === id).length)));
    tr.appendChild(el('td', '', s.seen ? ago(s.seen) : ''));
    const a = el('td', 'acts'); if (me.role === 'owner' || id === me.id) a.appendChild(link('#profile-' + id, 'rs-btn rs-btn--sm rs-btn--outline', 'Edit profile')); a.appendChild(link('#author-' + id, 'rs-btn rs-btn--sm rs-btn--ghost', 'Author page')); tr.appendChild(a);
    return tr;
  });
  w.appendChild(table(['Person', 'Role', 'Stories', 'Last seen', ''], rows));
  return w;
}

// ---------- profile ----------
let profState = null;
function renderProfile(uid, soft){
  const pg = $('pg-desk');
  if (soft && profState && profState.uid === uid && profState.dirty) return;
  pg.textContent = ''; document.title = 'Profile · RoadStar';
  const gm = gateMsg(); if (gm) { pg.appendChild(gm); return; }
  if (!staffLoaded) { pg.appendChild(msgPage('Loading…')); return; }
  const self = uid === me.id; if (!self && me.role !== 'owner') { pg.appendChild(msgPage('Only the owner can edit other people’s profiles.')); return; }
  const s = staff[uid] || {}; const st = profState = { uid, dirty: false, photo: s.photo || null };
  const c = el('div', 'n-container n-desk'); pg.appendChild(c);
  const head = el('div', 'n-rowhead'); head.appendChild(el('h1', 'h1', self ? 'Your profile' : 'Edit profile')); head.appendChild(link('#desk', '', 'Back to the desk')); c.appendChild(head);
  const grid = el('div', 'n-form'); c.appendChild(grid);
  const main = el('div'); const side = el('aside', 'n-side'); grid.appendChild(main); grid.appendChild(side);
  const fBy = inp(s.byline || (self ? me.name : ''), 'Name as it appears on stories'); const fTi = inp(s.title, 'For example: Senior writer, Columnist, Road test editor'); const fBio = ta(s.bio, 'A sentence or two about you and the cars you love', 3); fBio.maxLength = 280;
  main.appendChild(field('Byline', fBy, 'Required. This is the name readers see.')); main.appendChild(field('Title', fTi)); main.appendChild(field('Short bio', fBio, 'Up to 280 characters. Shown on your author page and under opinion columns.', 'short'));
  const pf = el('div', 'field'); pf.appendChild(el('label', '', 'Photo')); const prow = el('div', 'who'); const pav = el('span'); prow.appendChild(pav); pf.appendChild(prow);
  const up = inp('', '', 'file'); up.accept = 'image/*'; up.setAttribute('aria-label', 'Upload a profile photo'); const upMsg = el('span', 'hint');
  const rm = btn('Remove photo', 'rs-btn rs-btn--sm rs-btn--ghost', () => { st.photo = null; st.dirty = true; paint(); });
  prow.appendChild(up); prow.appendChild(rm); pf.appendChild(upMsg); main.appendChild(pf);
  up.onchange = async () => { const f = up.files && up.files[0]; if (!f) return; upMsg.textContent = 'Uploading…'; try { st.photo = { src: await uploadFile(f) }; st.dirty = true; upMsg.textContent = 'Uploaded. Save your profile to keep it.'; paint(); } catch (e) { upMsg.textContent = e.message || 'The upload didn’t work. Try a smaller image.'; } };
  let fAct = null; if (!self) { const l = el('label', 'check'); fAct = el('input'); fAct.type = 'checkbox'; fAct.checked = s.active !== false; l.appendChild(fAct); l.appendChild(document.createTextNode('Show on the team')); main.appendChild(l); }
  const msg = el('p', 'status'); msg.setAttribute('aria-live', 'polite');
  const save = btn('Save profile', 'rs-btn rs-btn--solid', async () => {
    const by = fBy.value.trim(); if (!by) { msg.textContent = 'Add a byline before saving.'; fBy.focus(); return; }
    const d = { byline: by, title: fTi.value.trim(), bio: fBio.value.trim().slice(0, 280), photo: st.photo };
    if (fAct) d.active = fAct.checked;
    save.disabled = true;
    try { if (staff[uid]) await db.doc('staff/' + uid).update(d); else await db.doc('staff/' + uid).set(Object.assign({ role: me.role, active: true, joined: Date.now(), seen: Date.now() }, d)); st.dirty = false; msg.textContent = 'Profile saved.'; toast('Profile saved', '#author-' + uid, 'View author page'); }
    catch (e) { msg.textContent = 'That didn’t save. Check your connection and try again.'; }
    save.disabled = false;
  });
  main.appendChild(save); main.appendChild(msg);
  side.appendChild(el('h3', 'h3', 'How bylines look'));
  const prev = el('div'); side.appendChild(prev);
  function paint(){
    pav.textContent = ''; const a = el('span', 'avatar'); a.style.width = a.style.height = '56px'; a.style.fontSize = '20px'; if (st.photo && st.photo.src) a.appendChild(imgEl(st.photo.src, '')); else a.textContent = initials(fBy.value); pav.appendChild(a); rm.hidden = !st.photo;
    prev.textContent = ''; const row = el('div', 'byrow'); const a2 = a.cloneNode(true); a2.style.width = a2.style.height = '44px'; a2.style.fontSize = '16px'; row.appendChild(a2); const t = el('div'); const b = el('div', 'byline'); const sp = el('span'); sp.appendChild(document.createTextNode('By ')); sp.appendChild(el('b', '', fBy.value || 'Your name')); b.appendChild(sp); b.appendChild(el('span', '', fmtDate(Date.now()))); t.appendChild(b); if (fTi.value) t.appendChild(el('div', 'caption muted', fTi.value)); row.appendChild(t); prev.appendChild(row);
    if (fBio.value) prev.appendChild(el('p', 'body-s muted', fBio.value));
  }
  [fBy, fTi, fBio].forEach(i => i.addEventListener('input', () => { st.dirty = true; paint(); }));
  if (fAct) fAct.onchange = () => { st.dirty = true; };
  paint();
}
async function uploadFile(f){
  if (!assets) throw new Error('Photo uploads aren’t available for your account in this preview.');
  if (f.size > 20e6) throw new Error('That photo is over 20 MB. Try a smaller one.');
  const r = await assets.upload(f); return r.url;
}

// ---------- new story ----------
function renderChooser(){
  const pg = $('pg-write'); pg.textContent = ''; document.title = 'New story · RoadStar';
  const gm = gateMsg(); if (gm) { pg.appendChild(gm); return; }
  const c = el('div', 'n-container n-desk'); pg.appendChild(c);
  const head = el('div', 'n-rowhead'); head.appendChild(el('h1', 'h1', 'New story')); head.appendChild(link('#desk', '', 'Back to the desk')); c.appendChild(head);
  c.appendChild(el('p', 'body-l muted', 'Pick a format. Each one starts with the parts that kind of story needs, and you can add or remove anything.'));
  const g = el('div', 'chooser');
  Object.entries(TEMPLATES).forEach(([k, T]) => { const b = link('#new-' + k, 'chooser-card'); b.appendChild(el('span', 'label muted', SECTIONS[T.section])); b.appendChild(el('h2', 'h2', T.name)); b.appendChild(el('p', '', T.desc)); g.appendChild(b); });
  c.appendChild(g);
}
let creating = false, newWait = null; // newWait: a new story asked for before sign-in finished loading
async function createStory(tpl){
  const pg = $('pg-write'); pg.textContent = '';
  const gm = gateMsg(); if (gm) { pg.appendChild(gm); if (!bootDone) newWait = tpl; return; }
  const T = TEMPLATES[tpl]; if (!T) { navTo('#write', true); return; }
  if (creating) return; creating = true; pg.appendChild(msgPage('Setting up your story…'));
  const sid = newSid(); const now = Date.now();
  const data = { template: tpl, section: T.section, title: '', dek: '', blocks: clone(T.blocks), image: null, tags: [], seo: {}, featured: false, sample: false,
    authorId: me.id, status: 'draft', statusAt: now, notes: [], created: now, updated: now, updatedBy: me.id, postId: null, publishAt: null, lastVersionAt: 0 };
  try { await db.doc(storyPath(me.id, sid)).set(data); desk[sid] = Object.assign({ id: sid, _uid: me.id }, data); creating = false; navTo('#edit-' + sid, true); }
  catch (e) { creating = false; pg.textContent = ''; pg.appendChild(msgPage('The story couldn’t be created. Check your connection and try again.', link('#write', 'rs-btn rs-btn--solid', 'Try again'))); }
}
const importing = new Set();
async function openFromPost(pid){
  const pg = $('pg-write');
  const gm = gateMsg(); if (gm) { pg.textContent = ''; pg.appendChild(gm); return; }
  if (!posts || !deskReady()) { pg.textContent = ''; pg.appendChild(msgPage('Loading the story…')); return; }
  const ex = Object.values(desk).find(s => s.postId === pid);
  if (ex) { navTo('#edit-' + ex.id, true); return; }
  if (!isEditor()) { pg.textContent = ''; pg.appendChild(msgPage('Only editors can change a published story.')); return; }
  const p = posts.find(x => x.id === pid); if (!p) { pg.textContent = ''; pg.appendChild(msgPage('That story wasn’t found.')); return; }
  if (importing.has(pid)) return; importing.add(pid);
  pg.textContent = ''; pg.appendChild(msgPage('Opening the story…'));
  const sid = newSid(); const now = Date.now();
  const data = { template: TPL_BY_SECTION[p.section] || 'news', section: p.section, title: p.title || '', dek: p.dek || '', blocks: clone(blocksOf(p)), image: p.image ? clone(p.image) : null, tags: (p.tags || []).slice(), seo: Object.assign({}, p.seo || {}), featured: !!p.featured, sample: !!p.sample,
    authorId: p.authorId || null, author: p.author || 'RoadStar staff', status: p.published > now ? 'scheduled' : 'published', statusAt: now, postId: pid, publishAt: p.published, notes: [], created: now, updated: now, updatedBy: me.id, lastVersionAt: now };
  try {
    await db.doc(storyPath(me.id, sid)).set(data); desk[sid] = Object.assign({ id: sid, _uid: me.id }, data);
    db.doc(storyPath(me.id, sid) + '/versions/v' + now.toString(36) + rand4()).set({ at: now, by: me.id, label: 'Copied from the live story', content: contentOf(data) }).catch(() => {});
    navTo('#edit-' + sid, true);
  } catch (e) { importing.delete(pid); pg.textContent = ''; pg.appendChild(msgPage('The story couldn’t be opened for editing. Check your connection and try again.')); }
}
function storyTools(p){
  const w = el('div', 'n-article ed-storytools');
  if (isEditor()) { w.appendChild(link('#edit-post-' + p.id, 'rs-btn rs-btn--sm rs-btn--outline', 'Edit this story')); return w; }
  const s = Object.values(desk).find(x => x.postId === p.id && x._uid === me.id); if (!s) return null;
  w.appendChild(link('#edit-' + s.id, 'rs-btn rs-btn--sm rs-btn--outline', 'Open in the Pit Wall')); return w;
}

// ---------- modal ----------
function modal(title, wide){
  const ov = el('div', 'ed-modal'); const dlg = el('div', 'ed-dialog' + (wide ? ' ed-dialog--wide' : '')); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', title);
  const head = el('div', 'ed-mhead'); head.appendChild(el('h2', 'h3', title)); const x = btn('Close', 'rs-btn rs-btn--sm rs-btn--ghost'); head.appendChild(x);
  const body = el('div', 'ed-mbody'); const foot = el('div', 'ed-mfoot'); const msg = el('p', 'ed-msg'); msg.setAttribute('aria-live', 'polite');
  dlg.appendChild(head); dlg.appendChild(body); dlg.appendChild(msg); dlg.appendChild(foot); ov.appendChild(dlg); document.body.appendChild(ov);
  const prev = document.activeElement;
  function onKey(e){ if (e.key === 'Escape') { e.stopPropagation(); close(); } }
  function close(){ ov.remove(); document.removeEventListener('keydown', onKey, true); try { if (prev && prev.focus && document.contains(prev)) prev.focus({ preventScroll: true }); } catch (e) {} }
  document.addEventListener('keydown', onKey, true);
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  x.onclick = close;
  setTimeout(() => { const f = body.querySelector('input:not([type=file]),textarea,select'); if (f) f.focus(); }, 0);
  return { body, foot, msg, close };
}
function photoPicker(onPick, current){
  const w = el('div', 'pick');
  const lib = el('div', 'lib'); NEWS_LIB.forEach(x => { const b = btn('', ''); b.dataset.src = x.src; b.setAttribute('aria-label', 'Use photo: ' + x.alt); b.appendChild(imgEl(x.src, '')); b.onclick = () => { onPick({ src: x.src, alt: x.alt, credit: Object.assign({}, x.credit) }); mark(x.src); }; lib.appendChild(b); });
  function mark(src){ [...lib.children].forEach(b => b.classList.toggle('on', b.dataset.src === src)); }
  w.appendChild(el('p', 'hint muted body-s', 'Pick from the photo library or upload your own.')); w.appendChild(lib);
  if (assets) {
    const up = inp('', '', 'file'); up.accept = 'image/*'; up.multiple = true; const um = el('span', 'hint');
    up.onchange = async () => { const fs = [...(up.files || [])]; for (const f of fs) { um.textContent = 'Uploading ' + f.name + '…'; try { onPick({ src: await uploadFile(f), alt: '', credit: { a: '', l: '', u: '' } }); um.textContent = 'Uploaded. Add alt text and a credit.'; } catch (e) { um.textContent = e.message; } } up.value = ''; };
    w.appendChild(field('Upload', up)); w.appendChild(um);
  }
  if (current) mark(current);
  return w;
}
function creditFields(cr){
  cr = cr || {}; const a = inp(cr.a, 'Photographer or source'), l = inp(cr.l, 'For example: CC BY-SA 4.0, or Courtesy of Porsche'), u = inp(cr.u, 'https://…', 'url');
  const g = el('div', 'grid2'); g.appendChild(field('Photo credit', a, '', 'compact')); g.appendChild(field('Licence or rights', l, '', 'compact')); const gu = field('Source link', u, '', 'compact'); gu.classList.add('span2'); g.appendChild(gu);
  return { node: g, get: () => ({ a: a.value.trim(), l: l.value.trim(), u: /^https?:\/\//.test(u.value.trim()) ? u.value.trim() : '' }), set: c => { a.value = c.a || ''; l.value = c.l || ''; u.value = c.u || ''; } };
}
function photoModal(b, hero, onSave){
  const m = modal(hero ? 'Main photo' : (b.src ? 'Edit photo' : 'Add a photo'));
  const cur = clone(b);
  const pv = el('div', 'thumb pick-prev'); function showPrev(){ pv.textContent = ''; if (cur.src) pv.appendChild(imgEl(cur.src, '')); else pv.appendChild(el('div', 'fig-empty', 'No photo chosen yet')); }
  m.body.appendChild(pv);
  const fAlt = inp(cur.alt, 'Describe what’s in the photo'); const cf = creditFields(cur.credit);
  m.body.appendChild(photoPicker(p => { cur.src = p.src; fAlt.value = p.alt || ''; cf.set(p.credit || {}); showPrev(); }, cur.src));
  m.body.appendChild(field('Alt text', fAlt, 'Required. Read aloud to people who can’t see the photo.'));
  let fCap = null, fLay = null;
  if (!hero) { fCap = inp(cur.cap, 'Optional caption shown under the photo'); m.body.appendChild(field('Caption', fCap)); }
  m.body.appendChild(cf.node);
  if (!hero) { fLay = sel([['wide', 'Column width'], ['left', 'Wrap text, photo on the left'], ['right', 'Wrap text, photo on the right'], ['full', 'Full width']], cur.lay || 'wide'); m.body.appendChild(field('Layout', fLay, 'Wrapped photos sit beside the text on large screens and go full width on phones.')); }
  showPrev();
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn(b.src ? 'Save photo' : 'Add photo', 'rs-btn rs-btn--solid', () => {
    if (!cur.src) { m.msg.textContent = 'Choose a photo first.'; return; }
    if (!fAlt.value.trim()) { m.msg.textContent = 'Add alt text: a short description of the photo.'; fAlt.focus(); return; }
    const out = { src: cur.src, alt: fAlt.value.trim(), credit: cf.get() };
    if (!hero) Object.assign(out, { t: 'img', cap: fCap.value.trim(), lay: fLay.value });
    onSave(out); m.close();
  }));
}
function galleryModal(b, onSave){
  const m = modal('Photo gallery', true); const imgs = clone(b.imgs || []);
  const list = el('div', 'glist'); m.body.appendChild(list);
  const fCap = inp(b.cap, 'Optional caption for the whole gallery');
  function paint(){
    list.textContent = '';
    if (!imgs.length) list.appendChild(el('p', 'muted', 'No photos yet. Add some below.'));
    imgs.forEach((x, i) => {
      const r = el('div', 'grow'); r.appendChild(imgEl(x.src, ''));
      const f = el('div'); const alt = inp(x.alt, 'Alt text (required)'); alt.setAttribute('aria-label', 'Alt text for photo ' + (i + 1)); alt.oninput = () => { x.alt = alt.value; };
      const ca = inp(x.credit && x.credit.a, 'Photo credit'); ca.setAttribute('aria-label', 'Credit for photo ' + (i + 1)); ca.oninput = () => { x.credit = Object.assign({}, x.credit, { a: ca.value }); };
      const cl = inp(x.credit && x.credit.l, 'Licence'); cl.setAttribute('aria-label', 'Licence for photo ' + (i + 1)); cl.oninput = () => { x.credit = Object.assign({}, x.credit, { l: cl.value }); };
      const row = el('div', 'grid2'); row.appendChild(ca); row.appendChild(cl); f.appendChild(alt); f.appendChild(row);
      const acts = el('div', 'gacts');
      acts.appendChild(btn('Up', 'rs-btn rs-btn--sm rs-btn--ghost', () => { if (i) { imgs.splice(i - 1, 0, imgs.splice(i, 1)[0]); paint(); } }));
      acts.appendChild(btn('Remove', 'rs-btn rs-btn--sm rs-btn--ghost', () => { imgs.splice(i, 1); paint(); }));
      f.appendChild(acts); r.appendChild(f); list.appendChild(r);
    });
  }
  paint();
  m.body.appendChild(el('h3', 'h3 ed-sub', 'Add photos'));
  m.body.appendChild(photoPicker(p => { imgs.push(p); paint(); }));
  m.body.appendChild(field('Caption', fCap));
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn('Save gallery', 'rs-btn rs-btn--solid', () => {
    if (imgs.some(x => !String(x.alt || '').trim())) { m.msg.textContent = 'Every photo needs alt text.'; return; }
    onSave({ t: 'gallery', imgs: imgs.map(x => ({ src: x.src, alt: x.alt.trim(), credit: { a: (x.credit && x.credit.a || '').trim(), l: (x.credit && x.credit.l || '').trim(), u: (x.credit && x.credit.u) || '' } })), cap: fCap.value.trim() }); m.close();
  }));
}
function specsModal(b, onSave){
  const m = modal('Spec box'); const rows = clone(b.rows || []);
  const fT = inp(b.title || 'Specifications', 'Title'); m.body.appendChild(field('Title', fT, 'For example: 2026 Porsche 911 GT3 specifications'));
  const list = el('div'); m.body.appendChild(list);
  function paint(){ list.textContent = ''; rows.forEach((r, i) => { const w = el('div', 'srow'); const k = inp(r[0], 'Label'); k.setAttribute('aria-label', 'Row ' + (i + 1) + ' label'); k.oninput = () => { r[0] = k.value; }; const v = inp(r[1], 'Value'); v.setAttribute('aria-label', 'Row ' + (i + 1) + ' value'); v.oninput = () => { r[1] = v.value; }; w.appendChild(k); w.appendChild(v); w.appendChild(btn('Remove', 'rs-btn rs-btn--sm rs-btn--ghost', () => { rows.splice(i, 1); paint(); })); list.appendChild(w); }); }
  paint();
  m.body.appendChild(btn('Add a row', 'rs-btn rs-btn--sm rs-btn--outline', () => { rows.push(['', '']); paint(); const ins = list.querySelectorAll('input'); if (ins.length) ins[ins.length - 2].focus(); }));
  const fLay = sel([['right', 'Beside the text'], ['wide', 'Across the column']], b.lay || 'right'); m.body.appendChild(field('Layout', fLay));
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn('Save spec box', 'rs-btn rs-btn--solid', () => { onSave({ t: 'specs', title: fT.value.trim(), lay: fLay.value, rows: rows.map(r => [r[0].trim(), r[1].trim()]).filter(r => r[0] || r[1]) }); m.close(); }));
}
function verdictModal(b, onSave){
  const m = modal('Verdict');
  const fS = sel([['', 'No score']].concat([10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(n => [n, n + ' out of 10'])), b.score || ''); m.body.appendChild(field('Score', fS, 'Scores show on review cards across the site.'));
  const fL = inp(b.line, 'One sentence that sums it up'); m.body.appendChild(field('Verdict', fL));
  const g = el('div', 'grid2'); const fP = ta((b.pros || []).join('\n'), 'One per line', 4), fC = ta((b.cons || []).join('\n'), 'One per line', 4);
  g.appendChild(field('What we like', fP)); g.appendChild(field('What we don’t', fC)); m.body.appendChild(g);
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn('Save verdict', 'rs-btn rs-btn--solid', () => { const lines = t => t.value.split('\n').map(x => x.trim()).filter(Boolean); onSave({ t: 'verdict', score: fS.value ? Number(fS.value) : null, line: fL.value.trim(), pros: lines(fP), cons: lines(fC) }); m.close(); }));
}
function noteModal(b, onSave){
  const m = modal('Update note');
  const fK = sel([['Update', 'Update'], ['Correction', 'Correction'], ['Editor’s note', 'Editor’s note']], b.kind || 'Update'); m.body.appendChild(field('Type', fK));
  const fX = ta(b.x, 'What changed, in a sentence or two', 3); m.body.appendChild(field('Note', fX, 'Dated automatically. Put it where readers will see it, usually at the top.'));
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn('Save note', 'rs-btn rs-btn--solid', () => { if (!fX.value.trim()) { m.msg.textContent = 'Write the note first.'; return; } onSave({ t: 'note', kind: fK.value, x: fX.value.trim(), date: b.date || Date.now() }); m.close(); }));
}
function confirmModal(title, text, label, onYes, needNote){
  const m = modal(title); m.body.appendChild(el('p', '', text)); let fN = null;
  if (needNote) { fN = ta('', needNote, 4); m.body.appendChild(field('Note to the writer', fN)); }
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn(label, 'rs-btn rs-btn--solid', () => { if (fN && !fN.value.trim()) { m.msg.textContent = 'Add a note so the writer knows what to change.'; return; } m.close(); onYes(fN ? fN.value.trim() : ''); }));
}
function scheduleModal(cur, onYes){
  const m = modal('Schedule this story');
  const d = new Date(cur || Date.now() + 864e5); if (!cur) d.setHours(8, 0, 0, 0);
  const pad = n => String(n).padStart(2, '0'); const v = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  const f = inp(v, '', 'datetime-local'); m.body.appendChild(field('Publish at', f, TZ ? 'Your time zone: ' + TZ.replace(/_/g, ' ') + '.' : ''));
  m.body.appendChild(el('p', 'muted body-s', 'The story stays hidden from readers until then and appears on the front page at that time.'));
  m.foot.appendChild(btn('Cancel', 'rs-btn rs-btn--ghost', m.close));
  m.foot.appendChild(btn('Schedule', 'rs-btn rs-btn--solid', () => { const t = new Date(f.value).getTime(); if (!t || t < Date.now() + 60000) { m.msg.textContent = 'Pick a time at least a minute from now.'; return; } m.close(); onYes(t); }));
}

// ---------- editor ----------
function renderEditor(sid){
  const pg = $('pg-write');
  const gm = gateMsg(); if (gm) { if (ed) { ed.destroy(); ed = null; } pg.textContent = ''; pg.appendChild(gm); return; }
  const s = desk[sid];
  if (!s) { if (ed) { ed.destroy(); ed = null; } pg.textContent = ''; pg.appendChild(msgPage(deskReady() && (!isEditor() || Object.keys(staff).every(u => deskLoaded.has(u))) ? 'That story wasn’t found. It may have been deleted.' : 'Loading the story…', deskReady() ? link('#desk', 'rs-btn rs-btn--solid', 'Back to the desk') : null)); return; }
  if (ed && ed.sid === sid) return;
  if (ed) { ed.destroy(); ed = null; }
  pg.textContent = ''; document.title = (s.title || 'Untitled story') + ' · Pit Wall';
  ed = makeEditor(pg, s);
}
function makeEditor(pg, s0){
  const E = { sid: s0.id, uid: s0._uid, story: s0, dirty: false, saving: false, pending: false, timer: null, bTimer: null, lastSaved: s0.updated || 0, lastVersionAt: s0.lastVersionAt || 0, range: null, preview: false };
  const path = storyPath(E.uid, E.sid);
  const T = TEMPLATES[s0.template] || TEMPLATES.news;
  const PH = new WeakMap();
  const canEditStory = () => isEditor() ? true : (E.uid === me.id && E.story.status !== 'published' && E.story.status !== 'scheduled');
  let readOnly = !canEditStory();
  let image = s0.image ? clone(s0.image) : null; let tags = (s0.tags || []).slice();

  const c = el('div', 'n-container'); pg.appendChild(c);
  // top bar
  const top = el('div', 'ed-top'); c.appendChild(top);
  top.appendChild(link('#desk', 'back', 'Pit Wall'));
  const pillBox = el('span'); top.appendChild(pillBox);
  const saveEl = el('span', 'ed-save'); saveEl.setAttribute('aria-live', 'polite'); top.appendChild(saveEl);
  const acts = el('div', 'ed-acts'); top.appendChild(acts);
  const banners = el('div', 'ed-banners'); c.appendChild(banners);
  const grid = el('div', 'ed-grid'); c.appendChild(grid);
  const main = el('div', 'ed-main'); const side = el('aside', 'ed-side'); grid.appendChild(main); grid.appendChild(side);

  main.appendChild(el('p', 'label muted', T.name));
  const fTitle = ta(s0.title, 'Headline', 1); fTitle.className = 'ed-title'; fTitle.setAttribute('aria-label', 'Headline'); main.appendChild(fTitle);
  const fDek = ta(s0.dek, 'Standfirst: one or two sentences that sell the story', 1); fDek.className = 'ed-dek'; fDek.setAttribute('aria-label', 'Standfirst'); main.appendChild(fDek);
  const dekCount = el('div', 'caption muted ed-count'); main.appendChild(dekCount);
  const heroBox = el('div', 'ed-hero'); main.appendChild(heroBox);
  const tools = el('div', 'ed-tools'); tools.setAttribute('role', 'toolbar'); tools.setAttribute('aria-label', 'Formatting'); main.appendChild(tools);
  const canvas = el('div', 'ed-canvas n-body'); canvas.setAttribute('role', 'textbox'); canvas.setAttribute('aria-multiline', 'true'); canvas.setAttribute('aria-label', 'Story'); main.appendChild(canvas);
  const prevBox = el('div', 'ed-previewbox'); prevBox.hidden = true; main.appendChild(prevBox);

  function autosize(t){ t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  [fTitle, fDek].forEach(t => { t.addEventListener('input', () => { autosize(t); if (t === fDek) countDek(); changed(); }); t.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (t === fTitle) fDek.focus(); else canvas.focus(); } }); });
  function countDek(){ const n = fDek.value.length; dekCount.textContent = n ? n + ' of 200 characters' : ''; dekCount.classList.toggle('over', n > 200); }

  // main photo
  function paintHero(){
    heroBox.textContent = '';
    if (image && image.src) {
      const th = el('div', 'thumb'); th.appendChild(imgEl(image.src, image.alt)); heroBox.appendChild(th);
      const row = el('div', 'row'); const cap = el('span', 'caption muted'); cap.appendChild(creditNode(image.credit)); if (!image.alt) cap.appendChild(document.createTextNode(' Needs alt text.')); row.appendChild(cap);
      if (!readOnly) { row.appendChild(btn('Change photo', 'rs-btn rs-btn--sm rs-btn--outline', () => photoModal(image, true, v => { image = v; paintHero(); changed(); }))); row.appendChild(btn('Remove', 'rs-btn rs-btn--sm rs-btn--ghost', () => { image = null; paintHero(); changed(); })); }
      heroBox.appendChild(row);
    } else if (!readOnly) {
      const b = btn('', 'ed-addhero', () => photoModal({ src: '', alt: '', credit: {} }, true, v => { image = v; paintHero(); changed(); }));
      b.appendChild(el('b', '', 'Add a main photo')); b.appendChild(el('span', '', s0.template === 'opinion' ? 'Optional for opinion columns' : 'Shown at the top of the story and on cards'));
      heroBox.appendChild(b);
    }
  }

  // canvas content
  const TEXT_TAGS = ['P', 'H2', 'H3', 'BLOCKQUOTE'];
  function editNode(b){
    if (['p', 'h2', 'h3', 'quote', 'ul', 'ol'].includes(b.t)) {
      const n = blockNode(b, true);
      if (['p', 'h2', 'h3', 'quote'].includes(b.t) && !String(b.x || '').trim()) { n.textContent = ''; n.appendChild(el('br')); }
      if (b.ph) PH.set(n, b.ph);
      return n;
    }
    return atomNode(b);
  }
  function atomNode(b){ const w = el('div', 'ed-atom'); w.contentEditable = 'false'; w.dataset.b = JSON.stringify(b); paintAtom(w); return w; }
  function paintAtom(w){
    const b = JSON.parse(w.dataset.b); w.textContent = '';
    const lay = b.t === 'img' ? b.lay : b.t === 'specs' ? (b.lay === 'right' ? 'right' : '') : '';
    w.className = 'ed-atom ed-' + b.t + (lay && LAY[lay] ? ' ' + LAY[lay] : '');
    if (!readOnly) {
      const ctl = el('div', 'ed-ctl'); ctl.addEventListener('mousedown', e => { if (e.target.tagName !== 'SELECT') e.preventDefault(); });
      const name = { img: 'Photo', gallery: 'Gallery', specs: 'Spec box', verdict: 'Verdict', note: 'Update note', hr: 'Divider' }[b.t] || 'Block';
      if (b.t === 'img' || b.t === 'specs') {
        const opts = b.t === 'img' ? [['wide', 'Column'], ['left', 'Wrap left'], ['right', 'Wrap right'], ['full', 'Full width']] : [['right', 'Beside text'], ['wide', 'Column']];
        const s = sel(opts, b.lay || opts[0][0]); s.setAttribute('aria-label', name + ' layout'); s.onchange = () => { b.lay = s.value; w.dataset.b = JSON.stringify(b); paintAtom(w); changed(); }; ctl.appendChild(s);
      }
      if (b.t !== 'hr') { const eb = btn('Edit', ''); eb.setAttribute('aria-label', 'Edit ' + name.toLowerCase()); eb.onclick = () => editAtom(w); ctl.appendChild(eb); }
      const up = btn('Up', ''); up.setAttribute('aria-label', 'Move ' + name.toLowerCase() + ' up'); up.onclick = () => { const p = w.previousElementSibling; if (p) { canvas.insertBefore(w, p); changed(); } }; ctl.appendChild(up);
      const dn = btn('Down', ''); dn.setAttribute('aria-label', 'Move ' + name.toLowerCase() + ' down'); dn.onclick = () => { const n = w.nextElementSibling; if (n) { canvas.insertBefore(n, w); changed(); } }; ctl.appendChild(dn);
      const rm = btn('Remove', ''); rm.setAttribute('aria-label', 'Remove ' + name.toLowerCase()); rm.onclick = () => { const n = w.nextElementSibling || w.previousElementSibling; w.remove(); ensureTail(); if (n && !n.classList.contains('ed-atom')) caretTo(n); changed(); }; ctl.appendChild(rm);
      w.appendChild(ctl);
    }
    const inner = blockNode(b, true);
    if (b.t === 'verdict' && !b.line && !b.score) inner.appendChild(el('p', 'ed-hint', 'Add a score, a one-line verdict, and what you like and don’t. Click Edit.'));
    if (b.t === 'specs' && (b.rows || []).some(r => r[0] && !r[1])) inner.appendChild(el('p', 'ed-hint', 'Fill in the specs with Edit. Empty rows show as a dash.'));
    w.appendChild(inner);
    if (!readOnly && b.t !== 'hr') inner.addEventListener('dblclick', () => editAtom(w));
  }
  function editAtom(w){
    const b = JSON.parse(w.dataset.b);
    const done = nb => { w.dataset.b = JSON.stringify(Object.assign(b.t === 'img' ? {} : {}, nb)); paintAtom(w); changed(); };
    if (b.t === 'img') photoModal(b, false, done);
    else if (b.t === 'gallery') galleryModal(b, done);
    else if (b.t === 'specs') specsModal(b, done);
    else if (b.t === 'verdict') verdictModal(b, done);
    else if (b.t === 'note') noteModal(b, done);
  }
  function fillCanvas(blocks){
    canvas.textContent = '';
    (blocks && blocks.length ? blocks : [{ t: 'p', x: '', ph: 'Start writing.' }]).forEach(b => canvas.appendChild(editNode(b)));
    ensureTail(); refreshPh();
  }
  function ensureTail(){ const l = canvas.lastElementChild; if (!l || l.classList.contains('ed-atom') || l.tagName === 'UL' || l.tagName === 'OL') { const p = el('p'); p.appendChild(el('br')); canvas.appendChild(p); } }
  function refreshPh(){
    [...canvas.children].forEach(n => {
      if (!TEXT_TAGS.includes(n.tagName)) return;
      const empty = !n.textContent.trim() && !n.querySelector('img');
      n.classList.toggle('is-empty', empty);
      const ph = PH.get(n) || (n.tagName === 'H2' ? 'Heading' : n.tagName === 'H3' ? 'Subheading' : n.tagName === 'BLOCKQUOTE' ? 'Pull quote' : (canvas.children.length === 1 ? 'Start writing.' : ''));
      if (empty && ph) n.dataset.ph = ph; else delete n.dataset.ph;
      if (!n.className) n.removeAttribute('class');
    });
  }
  // DOM -> blocks
  function mdOf(n){
    let s = '';
    n.childNodes.forEach(ch => {
      if (ch.nodeType === 3) { s += ch.textContent.replace(/ /g, ' ').replace(/\n/g, ' '); return; }
      if (ch.nodeType !== 1) return;
      const t = ch.tagName, inner = mdOf(ch), st = ch.getAttribute('style') || '';
      const wrapM = m => { const x = inner.trim(); if (!x) return inner; return inner.match(/^\s*/)[0] + m + x + m + inner.match(/\s*$/)[0]; };
      if (t === 'BR') s += ' ';
      else if (t === 'P' || t === 'DIV' || t === 'LI') s += inner + ' ';
      else if (t === 'B' || t === 'STRONG' || /font-weight:\s*(bold|[6-9]00)/.test(st)) s += wrapM('**');
      else if (t === 'I' || t === 'EM' || /font-style:\s*italic/.test(st)) s += wrapM('*');
      else if (t === 'A' && /^https?:\/\//.test(ch.getAttribute('href') || '')) { const x = inner.replace(/[\[\]]/g, '').trim(); s += x ? '[' + x + '](' + ch.getAttribute('href').replace(/[\s()]/g, encodeURIComponent) + ')' : ''; }
      else s += inner;
    });
    return s;
  }
  const BLOCKY = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'UL', 'OL', 'HR', 'FIGURE']);
  function ser(n, out){
    if (n.nodeType === 3) { const x = n.textContent.replace(/ /g, ' ').trim(); if (x) out.push({ t: 'p', x }); return; }
    if (n.nodeType !== 1) return;
    if (n.classList.contains('ed-atom')) { try { out.push(JSON.parse(n.dataset.b)); } catch (e) {} return; }
    const t = n.tagName;
    if ((t === 'DIV' || t === 'P' || t === 'BLOCKQUOTE') && [...n.children].some(ch => BLOCKY.has(ch.tagName) && ch.tagName !== 'P') ) { [...n.childNodes].forEach(ch => ser(ch, out)); return; }
    if (t === 'UL' || t === 'OL') { out.push({ t: t.toLowerCase(), items: [...n.querySelectorAll('li')].map(li => mdOf(li).replace(/\s+/g, ' ').trim()).filter(Boolean) }); return; }
    if (t === 'HR') { out.push({ t: 'hr' }); return; }
    const kind = t === 'H1' || t === 'H2' ? 'h2' : /^H[3-6]$/.test(t) ? 'h3' : t === 'BLOCKQUOTE' ? 'quote' : 'p';
    const x = mdOf(n).replace(/\s+/g, ' ').trim(); const ph = PH.get(n);
    if (x) out.push({ t: kind, x }); else if (ph) out.push({ t: kind, x: '', ph });
  }
  function serialize(){ const out = []; [...canvas.childNodes].forEach(n => ser(n, out)); return out; }

  // toolbar
  let blockSel = null; const toggles = {};
  function tool(label, title, fn, cls, into){ const b = btn(label, 'tb' + (cls ? ' ' + cls : '')); b.title = title; b.setAttribute('aria-label', title); b.addEventListener('mousedown', e => e.preventDefault()); b.onclick = fn; (into || tools).appendChild(b); return b; }
  function sep(){ tools.appendChild(el('span', 'sep')); }
  let menu = null, insBtn = null;
  function closeMenu(back){ if (!menu || menu.hidden) return; menu.hidden = true; insBtn.setAttribute('aria-expanded', 'false'); if (back) restoreRange(); }
  function onDocDown(e){ if (menu && !menu.hidden && !e.target.closest('.ed-insert')) closeMenu(); }
  document.addEventListener('mousedown', onDocDown);
  function buildTools(){
    tools.textContent = '';
    blockSel = sel([['p', 'Paragraph'], ['h2', 'Heading'], ['h3', 'Subheading'], ['blockquote', 'Pull quote']], 'p'); blockSel.setAttribute('aria-label', 'Text style'); blockSel.onchange = () => setBlock(blockSel.value); tools.appendChild(blockSel);
    toggles.bold = tool('B', 'Bold (Ctrl+B)', () => exec('bold'), 'tb-b');
    toggles.italic = tool('I', 'Italic (Ctrl+I)', () => exec('italic'), 'tb-i');
    tool('Link', 'Add a link (Ctrl+K)', linkPop);
    toggles.ul = tool('• List', 'Bulleted list', () => exec('insertUnorderedList'));
    toggles.ol = tool('1. List', 'Numbered list', () => exec('insertOrderedList'));
    sep();
    const wrap = el('div', 'ed-insert'); tools.appendChild(wrap);
    insBtn = tool('Insert', 'Insert a photo, gallery, spec box, verdict, note or divider', () => { const open = menu.hidden; menu.hidden = !open; insBtn.setAttribute('aria-expanded', String(open)); if (open) menu.querySelector('button').focus({ preventScroll: true }); }, 'tb-ins', wrap);
    insBtn.setAttribute('aria-haspopup', 'menu'); insBtn.setAttribute('aria-expanded', 'false');
    menu = el('div', 'ed-menu'); menu.setAttribute('role', 'menu'); menu.hidden = true; wrap.appendChild(menu);
    [['Photo', 'In the column, full width, or wrapped beside the text', () => photoModal({ src: '', alt: '', credit: {}, lay: 'wide' }, false, insertAtom)],
     ['Gallery', 'Several photos in a grid, for features and show reports', () => galleryModal({ imgs: [], cap: '' }, insertAtom)],
     ['Spec box', 'Price, engine and performance figures', () => specsModal({ title: 'Specifications', lay: 'right', rows: [['Price as tested', ''], ['Engine', ''], ['Power', '']] }, insertAtom)],
     ['Verdict', 'A score out of 10 with what you like and don’t', () => verdictModal({}, insertAtom)],
     ['Update note', 'A dated update or correction', () => noteModal({}, insertAtom)],
     ['Divider', 'A short rule between sections', () => insertAtom({ t: 'hr' })]].forEach(([t, d, fn]) => {
      const it = btn('', 'ed-mi'); it.setAttribute('role', 'menuitem'); it.appendChild(el('b', '', t)); it.appendChild(el('span', '', d));
      it.addEventListener('mousedown', e => e.preventDefault()); it.onclick = () => { closeMenu(); fn(); }; menu.appendChild(it);
    });
    menu.addEventListener('keydown', e => {
      const items = [...menu.querySelectorAll('button')]; const i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    sep();
    tool('Undo', 'Undo (Ctrl+Z)', () => exec('undo'));
    tool('Redo', 'Redo (Ctrl+Shift+Z)', () => exec('redo'));
  }
  function inCanvas(node){ return node && (node === canvas || canvas.contains(node)); }
  function restoreRange(){ const s = getSelection(); if (E.range && inCanvas(E.range.startContainer)) { canvas.focus({ preventScroll: true }); s.removeAllRanges(); s.addRange(E.range); return true; } canvas.focus({ preventScroll: true }); return false; }
  function topBlock(){ const s = getSelection(); let n = s.rangeCount ? s.getRangeAt(0).startContainer : null; if (!inCanvas(n)) return null; while (n && n.parentNode !== canvas) n = n.parentNode; return n; }
  function caretTo(n, end){ const r = document.createRange(); r.selectNodeContents(n); r.collapse(!end ? true : false); if (end) r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); E.range = r.cloneRange(); }
  function exec(cmd, val){ restoreRange(); document.execCommand(cmd, false, val); changed(); onSel(); }
  function setBlock(tag){
    restoreRange(); const tb = topBlock(); if (!tb || (tb.classList && tb.classList.contains('ed-atom'))) return;
    if (tb.tagName === 'UL' || tb.tagName === 'OL') document.execCommand(tb.tagName === 'UL' ? 'insertUnorderedList' : 'insertOrderedList');
    const cur = topBlock(); if (!cur || cur.nodeType !== 1) { document.execCommand('formatBlock', false, tag); changed(); return; }
    // swap the element itself so headings, quotes and paragraphs convert cleanly in every browser
    const n = document.createElement(tag); while (cur.firstChild) n.appendChild(cur.firstChild); if (!n.firstChild) n.appendChild(el('br'));
    if (PH.has(cur)) PH.set(n, PH.get(cur)); cur.replaceWith(n); caretTo(n, true); changed(); onSel();
  }
  function insertAtom(b){
    const had = restoreRange(); const tb = had ? topBlock() : null; const w = atomNode(b);
    if (tb && TEXT_TAGS.includes(tb.tagName) && !tb.textContent.trim()) { canvas.insertBefore(w, tb); caretTo(tb); }
    else if (tb) { tb.after(w); let nx = w.nextElementSibling; if (!nx || !TEXT_TAGS.includes(nx.tagName)) { nx = el('p'); nx.appendChild(el('br')); w.after(nx); } caretTo(nx); }
    else { const l = canvas.lastElementChild; if (l && TEXT_TAGS.includes(l.tagName) && !l.textContent.trim()) canvas.insertBefore(w, l); else canvas.appendChild(w); ensureTail(); }
    changed();
  }
  // link popover
  function linkPop(){
    if (readOnly) return; restoreRange(); const r = E.range ? E.range.cloneRange() : null; if (!r) return;
    const old = tools.querySelector('.ed-pop'); if (old) old.remove();
    let a = r.startContainer; while (a && a !== canvas && a.tagName !== 'A') a = a.parentNode; if (a === canvas) a = null;
    const pop = el('div', 'ed-pop'); const u = inp(a ? a.getAttribute('href') : '', 'https://', 'url'); u.setAttribute('aria-label', 'Link address'); pop.appendChild(u);
    const close = () => { pop.remove(); };
    const apply = () => {
      let url = u.value.trim(); if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(url)) { u.focus(); u.setCustomValidity('Enter a full web address'); u.reportValidity(); return; }
      const s = getSelection(); canvas.focus({ preventScroll: true }); s.removeAllRanges(); s.addRange(r);
      if (a) { a.setAttribute('href', url); } else if (r.collapsed) document.execCommand('insertHTML', false, '<a href="' + esc(url) + '">' + esc(url.replace(/^https?:\/\//, '')) + '</a>'); else document.execCommand('createLink', false, url);
      close(); changed();
    };
    pop.appendChild(btn('Add link', 'rs-btn rs-btn--sm rs-btn--solid', apply));
    if (a) pop.appendChild(btn('Remove link', 'rs-btn rs-btn--sm rs-btn--ghost', () => { const s = getSelection(); const rr = document.createRange(); rr.selectNodeContents(a); s.removeAllRanges(); s.addRange(rr); document.execCommand('unlink'); close(); changed(); }));
    pop.appendChild(btn('Cancel', 'rs-btn rs-btn--sm rs-btn--ghost', () => { close(); restoreRange(); }));
    u.addEventListener('input', () => u.setCustomValidity(''));
    u.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); restoreRange(); } });
    tools.appendChild(pop); u.focus();
  }
  function onSel(){
    const s = getSelection(); if (!s.rangeCount || !inCanvas(s.anchorNode)) return;
    E.range = s.getRangeAt(0).cloneRange();
    const tb = topBlock(); if (blockSel && tb && tb.nodeType === 1) { const t = tb.tagName.toLowerCase(); blockSel.value = ['h2', 'h3', 'blockquote'].includes(t) ? t : 'p'; }
    try { ['bold', 'italic'].forEach(k => toggles[k] && toggles[k].setAttribute('aria-pressed', String(document.queryCommandState(k)))); toggles.ul.setAttribute('aria-pressed', String(!!tb && tb.tagName === 'UL')); toggles.ol.setAttribute('aria-pressed', String(!!tb && tb.tagName === 'OL')); } catch (e) {}
  }
  document.addEventListener('selectionchange', onSel);
  canvas.addEventListener('input', () => { if (!canvas.firstChild) { const p = el('p'); p.appendChild(el('br')); canvas.appendChild(p); caretTo(p); } changed(); });
  canvas.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); linkPop(); }
  });
  canvas.addEventListener('paste', e => {
    e.preventDefault(); if (readOnly) return;
    const t = (e.clipboardData || window.clipboardData).getData('text/plain'); if (!t) return;
    const paras = t.replace(/\r/g, '').split(/\n+/).map(x => x.trim()).filter(Boolean);
    if (paras.length <= 1) document.execCommand('insertText', false, paras[0] || '');
    else document.execCommand('insertHTML', false, paras.map(p => '<p>' + esc(p) + '</p>').join(''));
    changed();
  });
  canvas.addEventListener('drop', e => {
    e.preventDefault(); if (readOnly) return;
    const f = e.dataTransfer && [...e.dataTransfer.files].find(x => /^image\//.test(x.type));
    if (f) { uploadFile(f).then(src => photoModal({ src, alt: '', cap: '', credit: {}, lay: 'wide' }, false, insertAtom)).catch(err => toast(err.message)); return; }
    const t = e.dataTransfer && e.dataTransfer.getData('text/plain'); if (t) { document.execCommand('insertText', false, t); changed(); }
  });

  // side panel
  const setCard = el('section', 'ed-card'); setCard.appendChild(el('h3', '', 'Story settings')); side.appendChild(setCard);
  const fSec = sel(Object.entries(SECTIONS), s0.section); setCard.appendChild(field('Section', fSec)); fSec.onchange = changed;
  const byl = el('p', 'body-s'); setCard.appendChild(byl);
  const tagWrap = el('div', 'field'); tagWrap.appendChild(el('label', '', 'Tags')); const chips = el('div', 'ed-chips'); tagWrap.appendChild(chips);
  const fTag = inp('', 'Add a make or model'); fTag.setAttribute('aria-label', 'Add a tag'); fTag.setAttribute('list', 'rs-tags'); tagWrap.appendChild(fTag); tagWrap.appendChild(el('span', 'hint', 'Press Enter to add. Tags link stories about the same cars. Up to 8.')); setCard.appendChild(tagWrap);
  if (!$('rs-tags')) { const dl = el('datalist'); dl.id = 'rs-tags'; TAG_SUGGEST.forEach(t => { const o = el('option'); o.value = t; dl.appendChild(o); }); document.body.appendChild(dl); }
  function paintTags(){ chips.textContent = ''; tags.forEach((t, i) => { const b = btn(t + '  ×', 'rs-pill rs-pill--outline', () => { if (readOnly) return; tags.splice(i, 1); paintTags(); changed(); }); b.setAttribute('aria-label', 'Remove tag ' + t); chips.appendChild(b); }); fTag.hidden = readOnly || tags.length >= 8; }
  function addTag(){ const v = fTag.value.replace(/,/g, ' ').replace(/\s+/g, ' ').trim(); if (!v) return; if (!tags.some(t => t.toLowerCase() === v.toLowerCase()) && tags.length < 8) tags.push(v); fTag.value = ''; paintTags(); changed(); }
  fTag.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } });
  fTag.addEventListener('change', () => { if (TAG_SUGGEST.includes(fTag.value)) addTag(); });
  let fFeat = null, fSample = null;
  if (isEditor()) {
    const l = el('label', 'check'); fFeat = el('input'); fFeat.type = 'checkbox'; fFeat.checked = !!s0.featured; fFeat.onchange = changed; l.appendChild(fFeat); l.appendChild(document.createTextNode('Lead story on the front page')); setCard.appendChild(l);
    if (s0.sample) { const l2 = el('label', 'check'); fSample = el('input'); fSample.type = 'checkbox'; fSample.checked = true; fSample.onchange = changed; l2.appendChild(fSample); l2.appendChild(document.createTextNode('Marked as a sample post')); setCard.appendChild(l2); }
  }
  const seoD = el('details', 'ed-seo'); seoD.appendChild(el('summary', '', 'Search and sharing'));
  const fSlug = inp((s0.seo && s0.seo.slug) || '', 'made-from-the-headline'); const fSeoT = inp((s0.seo && s0.seo.title) || '', 'Defaults to the headline'); const fSeoD = ta((s0.seo && s0.seo.desc) || '', 'Defaults to the standfirst', 2);
  const slugField = field('Web address', fSlug, 'Set once, when the story is first published.'); seoD.appendChild(slugField); seoD.appendChild(field('Search title', fSeoT, 'Up to about 60 characters.')); seoD.appendChild(field('Search description', fSeoD, 'Up to about 155 characters.'));
  [fSlug, fSeoT, fSeoD].forEach(i => i.addEventListener('input', changed)); setCard.appendChild(seoD);
  const chkCard = el('section', 'ed-card'); chkCard.appendChild(el('h3', '', 'Before you publish')); const chkList = el('ul', 'checks'); chkCard.appendChild(chkList); side.appendChild(chkCard);
  const notesCard = el('section', 'ed-card'); notesCard.appendChild(el('h3', '', 'Notes')); const notesList = el('div', 'notes'); notesCard.appendChild(notesList);
  const fNote = ta('', 'Leave a note for the writer or editors', 2); fNote.setAttribute('aria-label', 'New note'); notesCard.appendChild(fNote);
  const noteBtn = btn('Add note', 'rs-btn rs-btn--sm rs-btn--outline', async () => { const t = fNote.value.trim(); if (!t) return; noteBtn.disabled = true; try { await db.doc(path).update({ notes: (E.story.notes || []).concat({ by: me.id, at: Date.now(), text: t }) }); fNote.value = ''; } catch (e) { toast('The note didn’t save. Try again.'); } noteBtn.disabled = false; });
  notesCard.appendChild(noteBtn); side.appendChild(notesCard);
  function paintNotes(){ notesList.textContent = ''; const ns = E.story.notes || []; if (!ns.length) notesList.appendChild(el('p', 'body-s muted', 'No notes yet.')); ns.forEach(n => { const d = el('div', 'ed-note'); const h = el('div'); h.appendChild(el('b', '', personName(n.by))); h.appendChild(el('small', '', ago(n.at))); d.appendChild(h); d.appendChild(el('p', '', n.text)); notesList.appendChild(d); }); }

  // content in and out
  function collect(){
    return { template: s0.template, section: fSec.value, title: fTitle.value.trim(), dek: fDek.value.trim(), blocks: serialize(), image: image ? clone(image) : null, tags: tags.slice(),
      seo: { slug: slugify(fSlug.value), title: fSeoT.value.trim(), desc: fSeoD.value.trim() }, featured: fFeat ? fFeat.checked : !!E.story.featured, sample: fSample ? fSample.checked : !!E.story.sample };
  }
  function applyContent(c){
    fTitle.value = c.title || ''; fDek.value = c.dek || ''; autosize(fTitle); autosize(fDek); countDek();
    image = c.image ? clone(c.image) : null; tags = (c.tags || []).slice(); fSec.value = c.section || s0.section;
    fSlug.value = (c.seo && c.seo.slug) || ''; fSeoT.value = (c.seo && c.seo.title) || ''; fSeoD.value = (c.seo && c.seo.desc) || '';
    if (fFeat) fFeat.checked = !!c.featured;
    paintHero(); paintTags(); fillCanvas(c.blocks);
  }
  function checks(c){
    const blocks = c.blocks; const texts = blocks.filter(b => b.t === 'p' && plain(b.x).trim());
    const photos = blocks.filter(b => b.t === 'img' && b.src).concat(...blocks.filter(b => b.t === 'gallery').map(b => b.imgs || [])).concat(c.image ? [c.image] : []);
    const v = blocks.find(b => b.t === 'verdict'); const sp = blocks.find(b => b.t === 'specs');
    return [
      { label: 'Headline', ok: !!c.title, req: true },
      { label: 'Standfirst, 200 characters or fewer', ok: !!c.dek && c.dek.length <= 200, req: true },
      { label: 'Story text', ok: texts.length > 0, req: true },
      c.template !== 'opinion' ? { label: 'Main photo', ok: !!(c.image && c.image.src), req: true } : null,
      { label: 'Alt text and a credit on every photo', ok: photos.every(x => x.alt && x.credit && (x.credit.a || x.credit.l)), req: true },
      c.template === 'review' ? { label: 'Verdict with a score', ok: !!(v && v.score && v.line), req: true } : null,
      c.template === 'review' ? { label: 'Spec box filled in', ok: !!sp && (sp.rows || []).every(r => !r[0] || r[1]), req: false } : null,
      c.template === 'news' ? { label: 'A link to at least one source', ok: blocks.some(b => /\]\(https?:/.test(b.x || '') || (b.items || []).some(x => /\]\(https?:/.test(x))), req: false } : null,
      c.template === 'feature' ? { label: 'A gallery or at least two photos', ok: photos.length >= 3 || blocks.some(b => b.t === 'gallery' && (b.imgs || []).length >= 2), req: false } : null,
      { label: 'At least one tag', ok: c.tags.length > 0, req: false }
    ].filter(Boolean);
  }
  function paintChecks(){
    const list = checks(collect()); chkList.textContent = '';
    list.forEach(k => { const li = el('li', (k.ok ? 'ok' : 'todo') + (k.req ? '' : ' ck-opt')); li.appendChild(el('span', 'ic', k.ok ? '✓' : '')); li.appendChild(el('span', '', k.label + (k.req ? '' : ' (recommended)'))); chkList.appendChild(li); });
    return list;
  }
  function blocking(){ return paintChecks().filter(k => k.req && !k.ok).map(k => k.label); }

  // saving
  let chkTimer = null;
  function setSave(t){ saveEl.textContent = t; }
  function changed(){
    if (readOnly) return;
    refreshPh(); E.dirty = true; setSave('Unsaved changes');
    clearTimeout(E.timer); E.timer = setTimeout(save, 2000);
    clearTimeout(E.bTimer); E.bTimer = setTimeout(backup, 800);
    clearTimeout(chkTimer); chkTimer = setTimeout(paintChecks, 400);
  }
  function backup(){ try { localStorage.setItem('rs-ed-' + E.sid, JSON.stringify({ at: Date.now(), c: collect() })); } catch (e) {} }
  function clearBackup(){ try { localStorage.removeItem('rs-ed-' + E.sid); } catch (e) {} }
  const tstamp = ms => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  async function addVersion(label, c){ const now = Date.now(); E.lastVersionAt = now; await db.doc(path + '/versions/v' + now.toString(36) + rand4()).set({ at: now, by: me.id, label, content: c || collect() }); }
  async function save(){
    if (readOnly || !E.dirty) return; if (E.saving) { E.pending = true; return; }
    E.saving = true; E.dirty = false; setSave('Saving…'); clearTimeout(E.timer);
    const c = collect(); const now = Date.now(); const upd = Object.assign({}, c, { updated: now, updatedBy: me.id });
    const checkpoint = now - (E.lastVersionAt || 0) > 15 * 60000; if (checkpoint) upd.lastVersionAt = now;
    try {
      await db.doc(path).update(upd); E.lastSaved = now;
      if (!E.dirty) clearBackup();
      setSave('Saved at ' + tstamp(now));
      if (checkpoint) addVersion('Autosave checkpoint', c).catch(() => {});
    } catch (e) { E.dirty = true; setSave('Not saved yet. Your work is kept on this page; trying again…'); clearTimeout(E.timer); E.timer = setTimeout(save, 5000); }
    E.saving = false; if (E.pending) { E.pending = false; save(); }
  }

  // workflow
  async function act(fn){
    [...acts.querySelectorAll('button')].forEach(b => b.disabled = true);
    try { await fn(); } catch (e) { setSave('That didn’t go through. Check your connection and try again.'); }
    [...acts.querySelectorAll('button')].forEach(b => b.disabled = false);
  }
  function ready(){ const miss = blocking(); if (miss.length) { setSave('Before this can go out, add: ' + miss.join(', ') + '.'); chkCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); chkCard.classList.add('flash'); setTimeout(() => chkCard.classList.remove('flash'), 1200); return false; } return true; }
  async function writeStory(extra, withContent){
    clearTimeout(E.timer); const now = Date.now(); const c = withContent ? collect() : null;
    const upd = Object.assign({}, c || {}, c ? { updated: now, updatedBy: me.id } : {}, extra, { statusAt: now });
    await db.doc(path).update(upd); if (c) { E.dirty = false; E.lastSaved = now; clearBackup(); }
    Object.assign(E.story, upd); return c;
  }
  function buildPost(c, when){
    const blocks = cleanBlocks(c.blocks); const v = blocks.find(b => b.t === 'verdict');
    const post = { template: c.template, section: c.section, title: c.title, dek: c.dek, blocks, image: c.image, tags: c.tags, seo: c.seo, featured: !!c.featured, sample: !!c.sample,
      authorId: E.story.authorId || null, author: bylineOf(E.story), published: when, updated: Date.now(), rating: v && v.score ? v.score : null };
    post.words = wordCount(post); return post;
  }
  function postId(c){ return E.story.postId || ((slugify(c.seo.slug || c.title) || 'story') + '-' + rand4()); }
  const doSubmit = () => act(async () => { if (!ready()) return; const c = await writeStory({ status: 'review', submittedAt: Date.now() }, true); await addVersion('Submitted for review', c); toast('Submitted for review. Editors can see it now.'); refresh(); });
  const doWithdraw = () => act(async () => { await writeStory({ status: 'draft' }); toast('Withdrawn. It’s back in your drafts.'); refresh(); });
  const doSendBack = () => confirmModal('Send back to the writer', 'The story goes back to ' + bylineOf(E.story) + ' with your note, marked “Changes requested”.', 'Send back', note => act(async () => {
    await writeStory({ status: 'changes', notes: (E.story.notes || []).concat({ by: me.id, at: Date.now(), text: note }) }, true); await addVersion('Sent back for changes'); toast('Sent back with your note.'); refresh();
  }), 'What needs to change?');
  const doPublish = when => act(async () => {
    if (!ready()) return; const c = collect(); const pid = postId(c); const t = when || Date.now(); const update = E.story.status === 'published';
    const keep = update ? ((posts || []).find(p => p.id === pid) || {}).published || E.story.publishAt || t : t;
    await db.doc('posts/' + pid).set(buildPost(c, keep));
    await writeStory({ status: keep > Date.now() + 1000 ? 'scheduled' : 'published', postId: pid, publishAt: keep, publishedBy: me.id }, true);
    await addVersion(update ? 'Updated the live story' : when ? 'Scheduled for ' + fmtWhen(t) : 'Published', c);
    if (update) { toast('Story updated.', '#story-' + pid); refresh(); }
    else if (when) { toast('Scheduled for ' + fmtWhen(t) + '.'); refresh(); }
    else { toast('Published.'); navTo('#story-' + pid); }
  });
  const doSchedule = () => { if (!ready()) return; scheduleModal(E.story.status === 'scheduled' ? E.story.publishAt : null, t => doPublish(t)); };
  const doPublishNow = () => act(async () => { if (!ready()) return; const c = collect(); const pid = postId(c); await db.doc('posts/' + pid).set(buildPost(c, Date.now())); await writeStory({ status: 'published', postId: pid, publishAt: Date.now(), publishedBy: me.id }, true); await addVersion('Published', c); toast('Published.'); navTo('#story-' + pid); });
  const doUnpublish = label => confirmModal(label === 'unschedule' ? 'Unschedule this story' : 'Unpublish this story', label === 'unschedule' ? 'It won’t go live. It goes back to drafts, where you can schedule it again.' : 'Readers won’t be able to see it any more. It goes back to drafts with everything kept.', label === 'unschedule' ? 'Unschedule' : 'Unpublish', () => act(async () => {
    if (E.story.postId) await db.doc('posts/' + E.story.postId).delete(); await writeStory({ status: 'draft', publishAt: null }, true); toast(label === 'unschedule' ? 'Unscheduled.' : 'Unpublished. It’s back in drafts.'); refresh();
  }));
  const doDelete = () => confirmModal('Delete this story', 'This deletes the story and its saved versions for good. It can’t be undone.', 'Delete for good', () => act(async () => {
    try { const vs = await db.collection(path + '/versions').limit(200).get(); for (const d of vs.docs) await db.doc(path + '/versions/' + d.id).delete(); } catch (e) {}
    await db.doc(path).delete(); clearBackup(); E.dirty = false; toast('Story deleted.'); navTo('#desk');
  }));
  function versionsModal(){
    const m = modal('Version history', true); const list = el('div'); m.body.appendChild(list); list.appendChild(el('p', 'muted', 'Loading versions…'));
    if (!readOnly) m.foot.appendChild(btn('Save a version now', 'rs-btn rs-btn--outline', async () => { await save(); await addVersion('Saved by ' + myName()); m.close(); toast('Version saved.'); }));
    db.collection(path + '/versions').limit(200).get().then(snap => {
      const vs = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => b.at - a.at); list.textContent = '';
      if (!vs.length) { list.appendChild(el('p', 'muted', 'No saved versions yet. Versions are saved when a story is submitted, published or scheduled, every 15 minutes while you write, and when you save one here.')); return; }
      const ul = el('ul', 'vlist'); vs.forEach(v => {
        const li = el('li'); const t = el('div'); t.appendChild(el('b', '', v.label)); t.appendChild(el('div', 'caption muted', fmtWhen(v.at) + ', ' + personName(v.by))); li.appendChild(t);
        const a = el('div', 'acts');
        a.appendChild(btn('Preview', 'rs-btn rs-btn--sm rs-btn--ghost', () => { list.textContent = ''; const back = btn('Back to versions', 'rs-btn rs-btn--sm rs-btn--outline', () => { m.close(); versionsModal(); }); list.appendChild(back); const pv = el('div', 'ed-vprev'); pv.appendChild(articleNode(Object.assign({ published: v.at, authorId: E.story.authorId, author: E.story.author }, v.content, { blocks: cleanBlocks(v.content.blocks) }))); list.appendChild(pv); }));
        if (!readOnly) a.appendChild(btn('Restore', 'rs-btn rs-btn--sm rs-btn--outline', async () => { await save(); await addVersion('Before restoring an earlier version'); applyContent(v.content); m.close(); changed(); toast('Restored the version from ' + fmtWhen(v.at) + '.'); }));
        li.appendChild(a); ul.appendChild(li);
      }); list.appendChild(ul);
    }).catch(() => { list.textContent = ''; list.appendChild(el('p', 'ed-msg', 'Versions couldn’t be loaded. Try again in a minute.')); });
  }
  function togglePreview(){
    E.preview = !E.preview; prevBox.textContent = '';
    [fTitle, fDek, dekCount, heroBox, tools, canvas].forEach(n => n.hidden = E.preview); main.firstChild.hidden = E.preview;
    prevBox.hidden = !E.preview;
    if (E.preview) { const c = collect(); prevBox.appendChild(articleNode(Object.assign({ published: E.story.publishAt || Date.now(), authorId: E.story.authorId, author: E.story.author }, c, { blocks: cleanBlocks(c.blocks), rating: ((c.blocks.find(b => b.t === 'verdict') || {}).score) || null }))); }
    paintActs();
  }
  function paintActs(){
    acts.textContent = ''; const st = E.story.status;
    acts.appendChild(btn(E.preview ? 'Back to editing' : 'Preview', 'rs-btn rs-btn--sm rs-btn--ghost', togglePreview));
    acts.appendChild(btn('Versions', 'rs-btn rs-btn--sm rs-btn--ghost', versionsModal));
    if (E.story.postId && (st === 'published' || st === 'scheduled')) acts.appendChild(link('#story-' + E.story.postId, 'rs-btn rs-btn--sm rs-btn--ghost', 'View story'));
    if (readOnly) return;
    if (isEditor()) {
      if (st === 'published') { acts.appendChild(btn('Unpublish', 'rs-btn rs-btn--sm rs-btn--ghost', () => doUnpublish('unpublish'))); acts.appendChild(btn('Update story', 'rs-btn rs-btn--sm rs-btn--solid', () => doPublish())); }
      else if (st === 'scheduled') { acts.appendChild(btn('Unschedule', 'rs-btn rs-btn--sm rs-btn--ghost', () => doUnpublish('unschedule'))); acts.appendChild(btn('Change time', 'rs-btn rs-btn--sm rs-btn--outline', doSchedule)); acts.appendChild(btn('Publish now', 'rs-btn rs-btn--sm rs-btn--solid', doPublishNow)); }
      else { acts.appendChild(btn('Delete', 'rs-btn rs-btn--sm rs-btn--ghost', doDelete)); if (st === 'review' && E.story.authorId !== me.id) acts.appendChild(btn('Send back', 'rs-btn rs-btn--sm rs-btn--outline', doSendBack)); acts.appendChild(btn('Schedule', 'rs-btn rs-btn--sm rs-btn--outline', doSchedule)); acts.appendChild(btn('Publish', 'rs-btn rs-btn--sm rs-btn--solid', () => doPublish())); }
    } else {
      if (st === 'review') acts.appendChild(btn('Withdraw', 'rs-btn rs-btn--sm rs-btn--outline', doWithdraw));
      else { acts.appendChild(btn('Delete', 'rs-btn rs-btn--sm rs-btn--ghost', doDelete)); acts.appendChild(btn('Submit for review', 'rs-btn rs-btn--sm rs-btn--solid', doSubmit)); }
    }
  }
  function paintBanners(){
    banners.textContent = ''; const st = E.story.status; const add = (t, kids) => { const b = el('div', 'ed-banner'); b.appendChild(el('span', '', t)); (kids || []).forEach(k => b.appendChild(k)); banners.appendChild(b); return b; };
    if (readOnly) add(st === 'published' || st === 'scheduled' ? 'This story is ' + (st === 'scheduled' ? 'scheduled' : 'published') + '. Ask an editor if it needs changes; you can still leave a note.' : 'You can read this story but not change it.');
    else if (st === 'review' && !isEditor()) add('With the editors. You can keep making changes; they see the latest version.');
    else if (st === 'review' && isEditor() && E.story.authorId !== me.id) add(bylineOf(E.story) + ' submitted this ' + ago(E.story.submittedAt || E.story.statusAt || Date.now()) + '. Edit it directly, send it back with a note, or publish it.');
    if (st === 'changes') { const n = (E.story.notes || []).slice().reverse().find(x => x.by !== E.story.authorId); add('Changes requested' + (n ? ' by ' + personName(n.by) + ': “' + n.text + '”' : '.')); }
    if (st === 'scheduled' && E.story.publishAt) add('Goes live ' + fmtWhen(E.story.publishAt) + '.');
    const s = E.story; if (!readOnly && s.updatedBy && s.updatedBy !== me.id && (s.updated || 0) > E.lastSaved + 1000) {
      add(personName(s.updatedBy) + ' saved changes ' + ago(s.updated) + '.', [btn('Load their version', 'rs-btn rs-btn--sm rs-btn--outline', () => { applyContent(contentOf(s)); E.lastSaved = s.updated; E.dirty = false; setSave('Loaded the latest version.'); paintBanners(); })]);
    }
    if (E.backup) add('This device has changes from ' + tstamp(E.backup.at) + ' that weren’t saved.', [btn('Restore them', 'rs-btn rs-btn--sm rs-btn--solid', () => { const b = E.backup; E.backup = null; applyContent(b.c); changed(); paintBanners(); }), btn('Discard', 'rs-btn rs-btn--sm rs-btn--ghost', () => { E.backup = null; clearBackup(); paintBanners(); })]);
  }
  function paintMeta(){
    pillBox.textContent = ''; pillBox.appendChild(statusPill(E.story.status));
    byl.textContent = ''; byl.appendChild(document.createTextNode('Byline: ')); byl.appendChild(el('b', '', bylineOf(E.story)));
    slugField.querySelector('.hint').textContent = E.story.postId ? 'Live at #story-' + E.story.postId + '. The address stays the same once a story is published.' : 'Set once, when the story is first published.';
    fSlug.disabled = !!E.story.postId || readOnly;
    paintNotes(); paintActs(); paintBanners();
  }
  function setReadOnly(){
    canvas.contentEditable = String(!readOnly); tools.hidden = readOnly || E.preview;
    [fTitle, fDek, fSec, fTag, fSeoT, fSeoD].forEach(i => { i.disabled = readOnly; }); if (fFeat) fFeat.disabled = readOnly;
  }
  function refresh(){
    const latest = desk[E.sid]; if (!latest) return; E.story = latest;
    const ro = !canEditStory(); if (ro !== readOnly) { readOnly = ro; setReadOnly(); paintHero(); fillCanvas(serialize()); paintTags(); }
    paintMeta();
  }

  // first paint
  buildTools(); applyContent(contentOf(s0)); setReadOnly(); paintMeta(); paintChecks();
  try { const b = JSON.parse(localStorage.getItem('rs-ed-' + E.sid) || 'null'); if (b && b.at > (s0.updated || 0) + 1000 && !readOnly) { E.backup = b; paintBanners(); } } catch (e) {}
  setSave(s0.updated ? 'Saved ' + ago(s0.updated) : '');
  requestAnimationFrame(() => { autosize(fTitle); autosize(fDek); if (!readOnly && !s0.title) fTitle.focus(); });

  return {
    sid: E.sid, refresh,
    unsaved: () => E.dirty || E.saving,
    flush: () => { clearTimeout(E.timer); if (E.dirty) { backup(); save(); } },
    destroy: () => { document.removeEventListener('selectionchange', onSel); document.removeEventListener('mousedown', onDocDown); clearTimeout(E.timer); clearTimeout(E.bTimer); clearTimeout(chkTimer); }
  };
}

window.CMS = { start, route: cmsRoute, rerender: cmsRerender, leaving, staffChanged, storyTools };


// ---------- navigation ----------
function closeMenus(except){ document.querySelectorAll('.n-dd>button').forEach(b => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); $(b.getAttribute('aria-controls')).hidden = true; } }); }
document.querySelectorAll('.n-dd>button').forEach(b => b.onclick = e => { e.stopPropagation(); const open = b.getAttribute('aria-expanded') === 'true'; closeMenus(b); b.setAttribute('aria-expanded', String(!open)); $(b.getAttribute('aria-controls')).hidden = open; });
document.addEventListener('click', e => { if (!e.target.closest('.n-dd')) closeMenus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenus(); $('sheet').hidden = true; $('burger').setAttribute('aria-expanded', 'false'); } });
$('burger').onclick = () => { const s = $('sheet'); s.hidden = !s.hidden; $('burger').setAttribute('aria-expanded', String(!s.hidden)); };

let current = 'front';
function show(id, kind, groupOverride){
  const pages = BASE_PAGES.concat(...MODULES.map(m => m.pages));
  pages.forEach(p => { if ($(p)) $(p).hidden = p !== id; });
  $('ftKind').textContent = kind || 'publication';
  const mod = MODULES.find(m => m.pages.includes(id));
  const group = groupOverride || (mod ? mod.group : ARTICLES_ON && ['pg-front', 'pg-section', 'pg-story'].includes(id) ? 'news' : '');
  document.querySelectorAll('.n-dd>button, .n-tab').forEach(b => b.classList.toggle('on', !!group && b.dataset.group === group));
}
let modResult = null;
function route(){
  closeMenus(); $('sheet').hidden = true; $('burger').setAttribute('aria-expanded', 'false');
  if (window.CMS) window.CMS.leaving();
  closePlayer(true);
  const h = currentRoute() || 'home';
  setDesc(null);
  if (h === '' || h === 'home') { current = 'front'; show('pg-front'); renderFront(); }
  else if (!ARTICLES_ON && !isStaff() && (SECTIONS[h] || /^(story|author|tag)-/.test(h))) { navTo('#home', true); return; }
  else if (h === 'videos' || h === 'shorts') { current = 'videos'; show('pg-videos', null, 'videos'); renderVideos(); }
  else if (h === 'live' || h === 'dream-car-live') { current = 'live'; show('pg-live', null, 'live'); renderLive(); }
  else if (SECTIONS[h]) { current = 'section:' + h; show('pg-section'); renderSection(h); }
  else if (h.indexOf('story-') === 0) { current = 'story:' + h.slice(6); show('pg-story'); renderStory(h.slice(6)); }
  else if (h.indexOf('author-') === 0) { current = 'author:' + h.slice(7); show('pg-section'); renderAuthor(h.slice(7)); }
  else if (h.indexOf('tag-') === 0) { current = 'tag:' + h.slice(4); show('pg-section'); renderTag(h.slice(4)); }
  // Ten Tenth’s and the crossword are gone, and the Newsletter page became Sign up for updates: old links go to the nearest page.
  else if (h.indexOf('ten-tenths') === 0 || h === 'crossword') { navTo('#home', true); return; }
  else if (h === 'newsletter' || h === 'newsletter-builder') { navTo('#sign-up', true); return; }
  else if (h === 'sign-up') { current = 'info:sign-up'; show('pg-info', null, 'signup'); renderSignup(); }
  else if (!POLLS_ON && (h === 'polls' || h.indexOf('poll-') === 0)) { navTo('#home', true); return; }
  else if (h === 'polls') { current = 'polls'; show('pg-polls', null, 'polls'); renderPolls(null); }
  else if (h === 'tools-car-budget' || h === 'car-budget') { current = 'tools-budget'; show('pg-car-budget', 'tool', 'tools'); renderCarBudget(); }
  else if (h === 'tools-loan-calculator' || h === 'loan-calculator' || h === 'tools-loan') { current = 'tools-loan'; show('pg-loan', 'tool', 'tools'); renderLoan(); }
  else if (h === 'tools-paycheck-planner' || h === 'paycheck-planner' || h === 'tools-paycheck') { current = 'tools-pay'; show('pg-pay', 'tool', 'tools'); renderPay(); }
  else if (h === 'tools-safe-pricing' || h === 'safe-pricing' || h === 'tools') { current = 'tools'; show('pg-safe-pricing', 'tool', 'tools'); renderSafePricing(); }
  else if (h === 'me') { current = 'me'; show('pg-me', null, 'account'); if (window.RSProfile) window.RSProfile.page($('pg-me')); }
  else if (h === 'games' || h.indexOf('games-') === 0) { current = 'games'; show('pg-tier', 'game', 'games'); if (window.RSTier) window.RSTier.render($('pg-tier'), h === 'games' ? 'games-tier-list' : h); }
  else if (h.indexOf('poll-') === 0) { current = 'poll:' + h.slice(5); show('pg-polls', null, 'polls'); renderPolls(h.slice(5)); }
  else if (Object.prototype.hasOwnProperty.call(INFO, h)) { current = 'info:' + h; show('pg-info', null, ''); renderInfo(h); }
  else if (window.CMS && window.CMS.route(h)) { /* staff pages */ }
  else if (MODULES.some(m => (modResult = m.route(h)))) { if (modResult === 'stay') return; }
  else { current = 'front'; show('pg-front'); renderFront(); }
  window.scrollTo(0, 0);
}
function rerender(){
  if (current === 'front') { if (ARTICLES_ON) renderFront(); }
  else if (current === 'videos' || current === 'live') { /* fixed lists from js/videos.js */ }
  else if (current.indexOf('section:') === 0) renderSection(current.slice(8));
  else if (current.indexOf('story:') === 0) renderStory(current.slice(6));
  else if (current.indexOf('author:') === 0) renderAuthor(current.slice(7));
  else if (current.indexOf('tag:') === 0) renderTag(current.slice(4));
  else if (current.indexOf('info:') === 0) { /* fixed text, nothing to refresh */ }
  else if (current === 'polls' || current.indexOf('poll:') === 0) { /* loads its own data; redrawing would lose a half-made vote */ }
  else if (current === 'tools' || current === 'tools-budget' || current === 'tools-loan' || current === 'tools-pay') { /* the tools keep their own state */ }
  else if (current === 'me') { /* js/profile.js keeps this page up to date */ }
  else if (current === 'games') { /* the tier list keeps its own state; redrawing would lose a half-made list */ }
  else if (window.CMS) window.CMS.rerender(current);
}
if (LIVE_URLS) {
  // old #links (bookmarks, shared links) move to their real address
  if (location.hash.length > 1 && /^#[a-z]/.test(location.hash)) history.replaceState(null, '', routeToPath(location.hash));
  document.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute('href', routeToPath(a.getAttribute('href'))));
  window.addEventListener('popstate', route);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const raw = a.getAttribute('href') || ''; let h = null;
    if (raw[0] === '#') h = raw.slice(1);
    else {
      let u; try { u = new URL(a.href); } catch (err) { return; }
      if (u.origin !== location.origin || u.pathname.indexOf('/api/') === 0 || /\.[a-z0-9]{2,5}$/i.test(u.pathname)) return;
      h = pathToRoute(u.pathname);
    }
    if (!h) return;
    e.preventDefault(); navTo('#' + h);
  });
} else window.addEventListener('hashchange', route);
route();
})();
