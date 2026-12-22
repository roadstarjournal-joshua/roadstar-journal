// RoadStar profiles across the site: the account menu, the profile page (/me) and "Save to my profile" on the tools.
// Sign-in, the sign-up box and the tier list history live in js/tier.js (window.RSTier.profile).
// The server side is api/_lib/players.js, reached through /api/tier?account=...
(function () {
'use strict';
const P = window.RSTier && window.RSTier.profile, LIVE = !!window.RS_LIVE;
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const TOOLS = {
  'safe-pricing': { name: 'Safe Pricing Tool', path: '/tools/safe-pricing', report: () => {
    const a = window.RSSafePricing.instance, v = a.read(), c = a.calc(v), m = n => '$' + Math.round(n).toLocaleString('en-US');
    return { query: new URL(a.shareUrl()).search.slice(1), title: m(v.price) + ' car, ' + v.term + ' months', ready: v.price > 0 || 'Enter a car price first.', figs: [['Car price', m(v.price)], ['Car payment', m(c.pay) + '/mo'], ['Total to own', m(c.total) + '/mo'], ['Pay it takes', m(c.needYearly) + '/yr']] };
  } },
  'car-budget': { name: 'Car Budget Planner', path: '/tools/car-budget', report: () => window.RSBudget.report() },
  'loan-calculator': { name: 'Loan Calculator', path: '/tools/loan-calculator', report: () => window.RSLoan.report() }
};
const day = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const dateOnly = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const chicagoToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });

// ---------- which saved report is open in a tool (this tab only) ----------
const OKEY = 'rs-open-report';
const opened = tool => { try { const o = JSON.parse(sessionStorage.getItem(OKEY) || 'null'); return o && o.tool === tool ? o : null; } catch (e) { return null; } };
const setOpened = o => { try { if (o) sessionStorage.setItem(OKEY, JSON.stringify(o)); else sessionStorage.removeItem(OKEY); } catch (e) {} };

// ---------- the account menu ----------
// Staff signed in through the staff page (window.RS_STAFF, set by js/site.js) see their name and photo here.
// A player profile is separate; if they have one too, its pages are in the same menu.
const AV0 = $('acctAv') ? $('acctAv').innerHTML : '';
const go = p => LIVE ? p : '#' + p.slice(1).replace('/', '-');
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
function face(st) {
  const a = $('acctAv'); if (!a) return;
  a.classList.toggle('n-acct-av--me', !!st);
  if (!st) { if (a.dataset.who) { a.innerHTML = AV0; delete a.dataset.who; } return; }
  const who = st.photo || initials(st.name); if (a.dataset.who === who) return; a.dataset.who = who;
  a.textContent = '';
  if (st.photo) { const i = document.createElement('img'); i.src = st.photo; i.alt = ''; i.onerror = () => { a.textContent = initials(st.name); }; a.appendChild(i); }
  else a.textContent = initials(st.name);
}
function staffMenu(st, p, box, label, sheet) {
  const first = st.name.split(/\s+/)[0];
  if (label) label.textContent = first;
  const b = document.querySelector('#acct>button'); if (b) b.setAttribute('aria-label', 'Your account, ' + st.name);
  if (sheet) { sheet.textContent = st.name + ' (' + st.roleName + ')'; sheet.setAttribute('href', go('/profile')); }
  face(st);
  box.innerHTML = '<div class="rsp-staff"><span class="avatar">' + (st.photo ? '<img src="' + esc(st.photo) + '" alt="">' : esc(initials(st.name))) + '</span><div><p class="h3">' + esc(st.name) + '</p><p class="n-acct-sub">' + esc(st.roleName) + ', signed in with staff access</p></div></div>' +
    '<nav class="rsp-menu" aria-label="Your account"><a href="' + go('/desk') + '">Pit Wall</a><a href="' + go('/profile') + '">Edit your staff profile</a>' + (p ? '<a href="/me">Player profile (' + esc(p.username) + ')</a><a href="/games/tier-list/mine">My tier lists</a>' : '') + '</nav>' +
    (LIVE ? '<p class="rsp-menu-out"><button type="button" class="rsp-link" data-rsp="staff-out">Sign out</button></p>' : '<p class="n-acct-sub">Test version: switch roles with the Test version menu at the bottom left.</p>');
}
function menu() {
  const box = $('acctBody'), label = document.querySelector('#acct .n-acct-label'), sheet = $('sheetMe'); if (!box || !P) return;
  const p = P.current(), was = P.last(), st = window.RS_STAFF;
  if (st) return staffMenu(st, p, box, label, sheet);
  face(null); if (sheet) sheet.setAttribute('href', go('/me'));
  if (label) label.textContent = p ? p.username : 'Sign in';
  const b = document.querySelector('#acct>button'); if (b) b.setAttribute('aria-label', p ? 'Your profile, ' + p.username : 'Sign in');
  if (sheet) sheet.textContent = p ? 'Your profile (' + p.username + ')' : 'Sign in or make a profile';
  box.innerHTML = p
    ? '<p class="h3">' + esc(p.username) + '</p><nav class="rsp-menu" aria-label="Your profile"><a href="/me">Profile and settings</a><a href="/me" data-rsp="reports">Saved reports</a><a href="/games/tier-list/mine">My tier lists</a></nav><p class="rsp-menu-out"><button type="button" class="rsp-link" data-rsp="out">Sign out</button></p>'
    : '<p class="h3">' + (was ? 'You’re signed out' : 'Your RoadStar profile') + '</p><p class="n-acct-sub">' + (was ? 'Sign in to see your saved reports and tier lists.' : 'One free profile for the whole site:') + '</p>' + (was ? '' : '<ul class="n-acct-list"><li>Save reports from the car tools</li><li>Keep your Daily Tier List history and streak</li><li>Open them on any device</li></ul>') +
      '<div class="rsp-acts">' + (was ? '' : '<button type="button" class="rs-btn rs-btn--solid" data-rsp="new">Make a profile</button>') + '<button type="button" class="rs-btn ' + (was ? 'rs-btn--solid' : 'rs-btn--outline') + '" data-rsp="in">Sign in</button></div>';
}
const closeMenu = () => { const b = document.querySelector('#acct>button'), m = $('dd-acct'); if (b) b.setAttribute('aria-expanded', 'false'); if (m) m.hidden = true; };
document.addEventListener('click', async e => {
  if (e.target.closest && e.target.closest('#acctBody a')) closeMenu();
  const b = e.target.closest && e.target.closest('[data-rsp]'); if (!b || !P) return; const a = b.dataset.rsp;
  if (a === 'staff-out') { if (!confirm('Sign out of RoadStar?')) return; b.disabled = true; try { if (window.RS_AUTH) await window.RS_AUTH.signOut(); } catch (x) {} try { if (P.current()) await P.signOut(); } catch (x) {} location.href = '/'; return; }
  if (a === 'new' || a === 'in') { closeMenu(); P.open(a); }
  if (a === 'reports') toReports = true;
  if (a === 'out') { if (!confirm('Sign out? Your lists and reports stay in your profile.')) return; b.disabled = true; try { await P.signOut(); setOpened(null); closeMenu(); } catch (x) { b.disabled = false; alert(x.message); } }
});
document.addEventListener('rs-profile', () => { cache = null; menu(); if (pageHost && !pageHost.hidden) draw(); });
document.addEventListener('rs-staff', menu);

// ---------- the profile page ----------
let pageHost = null, cache = null, toReports = false, note = '';
function page(host) {
  pageHost = host; document.title = 'Your profile | RoadStar';
  let m = document.querySelector('meta[name="robots"]'); if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); m.dataset.rsp = '1'; } m.content = 'noindex';
  draw();
  if (P && P.current()) P.sync().then(() => { if (!pageHost.hidden && !pageHost.querySelector('input:focus')) draw(); }).catch(() => {});
}
// other pages can be found by search engines again
new MutationObserver(() => { if (pageHost && pageHost.hidden) { const m = document.querySelector('meta[name="robots"][data-rsp]'); if (m) m.remove(); } }).observe(document.querySelector('main') || document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
function draw() {
  const h = pageHost, p = P && P.current(); if (!h) return;
  if (!LIVE || !P) { h.innerHTML = '<div class="n-container rsp"><h1 class="h1">Your profile</h1><p>Profiles work on the live site.</p></div>'; return; }
  if (!p) {
    const was = P.last();
    h.innerHTML = '<div class="n-container rsp"><h1 class="h1">' + (was ? 'You’re signed out' : 'One profile for all of RoadStar') + '</h1><p class="rsp-lede">' + (was ? 'Sign in to see your saved reports and tier lists.' : 'Save the numbers from our car tools, keep your Daily Tier List history and streak, and pick up on any device. It’s free, and there’s no password.') + '</p><div class="rsp-acts">' + (was ? '' : '<button type="button" class="rs-btn rs-btn--lg rs-btn--solid" data-rsp="new">Make a profile</button>') + '<button type="button" class="rs-btn rs-btn--lg ' + (was ? 'rs-btn--solid' : 'rs-btn--outline') + '" data-rsp="in">Sign in</button></div></div>';
    return;
  }
  const L = P.lists(), on = L.filter(x => !x.late), done = L.filter(x => x.final && x.score != null), st = P.streak(chicagoToday());
  const avg = done.length ? Math.round(done.reduce((a, x) => a + x.score, 0) / done.length) : null;
  const stat = (k, v) => '<div><span>' + k + '</span><b>' + v + '</b></div>';
  h.innerHTML = '<div class="n-container rsp"><p class="rsp-kick">Your profile</p><h1 class="h1">' + esc(p.username) + '</h1>' +
    '<div class="rsp-stats">' + stat('Saved reports', '<i id="rsp-n">' + (cache ? cache.length : '–') + '</i>') + stat('Tier lists played', on.length) + stat('Streak', st + (st === 1 ? ' day' : ' days')) + stat('Average Niche Score', avg == null ? '–' : avg) + '</div>' +
    '<section id="rsp-reports" aria-labelledby="rsp-h1"><h2 class="h2" id="rsp-h1">Saved reports</h2><div id="rsp-list"><p class="muted">Loading your reports…</p></div></section>' +
    '<section aria-labelledby="rsp-h2"><h2 class="h2" id="rsp-h2">Daily Tier List</h2>' + (L.length ? '<ul class="rsp-rows">' + L.slice(0, 5).map(x => { const today = x.date >= chicagoToday(); return '<li><a href="' + (today ? '/games/tier-list' : x.day ? '/games/tier-list/' + x.day : '/games/tier-list/mine') + '"><span><b>' + esc(x.theme || 'Daily list') + '</b><small>' + esc(dateOnly(x.date)) + (x.late ? ' · played late' : today ? ' · not final yet' : '') + '</small></span><span class="n">' + (x.score == null ? '–' : x.score) + '<small>' + esc(x.label || '') + '</small></span></a></li>'; }).join('') + '</ul><p><a href="/games/tier-list/mine">See all my lists</a></p>' : '<p>You haven’t played yet. There’s a new list every day.</p><p><a class="rs-btn rs-btn--outline" href="/games/tier-list">Play today’s list</a></p>') + '</section>' +
    '<section aria-labelledby="rsp-h3"><h2 class="h2" id="rsp-h3">Settings</h2><label class="rsp-check"><input type="checkbox" id="rsp-upd"' + (p.updates ? ' checked' : '') + '><span>Updates from RoadStar: news about the site, the company, and ways to get involved, by email.</span></label><p class="rsp-err" role="alert" id="rsp-err"></p><div class="rsp-acts"><button type="button" class="rs-btn rs-btn--outline" data-rsp="out">Sign out</button><button type="button" class="rsp-link" id="rsp-del">Delete my profile</button></div></section></div>';
  $('rsp-upd').onchange = async e => { const c = e.target, err = $('rsp-err'); c.disabled = true; err.textContent = ''; try { await P.updates(c.checked); } catch (x) { c.checked = !c.checked; c.disabled = false; lost(x) || (err.textContent = x.message); } };
  $('rsp-del').onclick = async () => { if (!confirm('Delete your profile? This removes your username, email, saved reports and tier lists, and stops RoadStar update emails. It can’t be undone.')) return; try { await P.remove(); setOpened(null); } catch (x) { lost(x) || ($('rsp-err').textContent = x.message); } };
  reports();
}
const lost = x => { if (x.code === 'signed-out') { P.signedOut(); return true; } return false; };
async function reports() {
  const box = $('rsp-list'); if (!box) return;
  if (!cache) { try { cache = (await P.call('reports')).reports; } catch (x) { if (lost(x)) return; if ($('rsp-list')) $('rsp-list').innerHTML = '<p class="rsp-err" role="alert">' + esc(x.message) + '</p>'; return; } }
  cards(); if (toReports) { toReports = false; const s = $('rsp-reports'); if (s) s.scrollIntoView({ block: 'start' }); }
}
function cards() {
  const box = $('rsp-list'); if (!box || !cache) return; $('rsp-n').textContent = cache.length;
  if (!cache.length) { box.innerHTML = '<p>Nothing saved yet. Open a tool, enter your numbers and choose <b>Save to my profile</b>.</p><div class="rsp-acts">' + Object.keys(TOOLS).map(k => '<a class="rs-btn rs-btn--outline" href="' + TOOLS[k].path + '">' + TOOLS[k].name + '</a>').join('') + '</div>'; return; }
  box.innerHTML = '<p class="rsp-said" role="status">' + esc(note) + '</p><div class="rsp-cards">' + cache.map(r => '<article data-id="' + esc(r.id) + '"><p class="rsp-tool">' + esc((TOOLS[r.tool] || { name: 'Report' }).name) + '</p><h3>' + esc(r.title) + '</h3><dl>' + r.figs.map(f => '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('') + '</dl><p class="rsp-date">Saved ' + esc(day(r.updated)) + '</p><div class="rsp-acts"><button type="button" class="rs-btn rs-btn--sm rs-btn--solid" data-do="open">Open</button><button type="button" class="rsp-link" data-do="rename">Rename</button><button type="button" class="rsp-link" data-do="drop">Delete</button></div></article>').join('') + '</div>'; note = '';
}
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('.rsp-cards [data-do]'); if (!b) return;
  const r = cache && cache.find(x => x.id === b.closest('article').dataset.id); if (!r) return;
  try {
    if (b.dataset.do === 'open') { setOpened({ id: r.id, tool: r.tool, title: r.title, open: true }); location.assign(TOOLS[r.tool].path + '?' + r.query); return; }
    if (b.dataset.do === 'rename') { const t = (prompt('Name this report', r.title) || '').trim(); if (!t || t === r.title) return; r.title = (await P.call('renamereport', { id: r.id, title: t })).title; const o = opened(r.tool); if (o && o.id === r.id) setOpened(Object.assign(o, { title: r.title })); note = 'Renamed.'; }
    if (b.dataset.do === 'drop') { if (!confirm('Delete “' + r.title + '”? This can’t be undone.')) return; await P.call('dropreport', { id: r.id }); cache = cache.filter(x => x !== r); const o = opened(r.tool); if (o && o.id === r.id) setOpened(null); note = 'Deleted.'; }
    cards();
  } catch (x) { if (!lost(x)) alert(x.message); }
});

// ---------- "Save to my profile" on a tool ----------
function tool(key, root) {
  if (!LIVE || !P || !root || root.querySelector('.rsp-save')) return;
  const bar = root.querySelector('.stb-toolbar-actions'); if (!bar) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'stb-btn stb-btn--ghost rsp-save'; b.textContent = 'Save to my profile';
  b.onclick = () => start(key); bar.insertBefore(b, bar.children[1] || null);
}
function start(key) {
  let r; try { r = TOOLS[key].report(); } catch (e) { console.error(e); alert('This report couldn’t be read. Reload the page and try again.'); return; }
  if (r.ready !== undefined && r.ready !== true) { alert(r.ready); return; }
  if (P.current()) saveBox(key, r); else P.open(P.last() ? 'in' : 'new', false, { lead: 'You need a profile to save this report. Your numbers will stay right here.', then: () => saveBox(key, r) });
}
function saveBox(key, r) {
  const old = $('rsp-box'); if (old) old.remove();
  let o = opened(key); const d = document.createElement('dialog'); d.id = 'rsp-box'; d.className = 'rsp-box'; d.setAttribute('aria-labelledby', 'rsp-bt');
  const form = () => { d.innerHTML = '<form novalidate><h2 class="h2" id="rsp-bt">Save this report</h2><dl>' + r.figs.map(f => '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('') + '</dl><label class="rsp-field"><span>Name</span><input name="t" maxlength="80" autocomplete="off" value="' + esc(o && o.open ? o.title : r.title) + '"></label><p class="rsp-fine">Only you can see it. It saves the numbers in the tool right now, and you can delete it any time.</p><p class="rsp-err" role="alert"></p><div class="rsp-acts"><button type="submit" class="rs-btn rs-btn--solid">' + (o && o.open ? 'Update saved report' : o ? 'Save as new' : 'Save') + '</button>' + (o ? '<button type="button" class="rs-btn rs-btn--outline" data-b="' + (o.open ? 'fresh">Save as new' : 'over">Replace “' + esc(o.title) + '”') + '</button>' : '') + '<button type="button" class="rs-btn rs-btn--outline" data-b="close">Cancel</button></div></form>'; };
  const save = async (id, name) => {
    const err = d.querySelector('.rsp-err'), t = name || d.querySelector('[name=t]').value.trim(), bs = d.querySelectorAll('button'); err.textContent = ''; if (!t) { err.textContent = 'Give the report a name.'; return; }
    bs.forEach(x => { x.disabled = true; });
    try {
      const j = await P.call('savereport', { id: id || undefined, tool: key, title: t, query: r.query, figs: r.figs }); cache = null; setOpened({ id: j.id, tool: key, title: j.title, open: !!(o && o.open && id) });
      d.innerHTML = '<h2 class="h2" id="rsp-bt">' + (id ? 'Updated' : 'Saved') + '</h2><p>“' + esc(j.title) + '” is in your profile. Open it from there on any device.</p><div class="rsp-acts"><a class="rs-btn rs-btn--solid" href="/me" data-b="go">See my reports</a><button type="button" class="rs-btn rs-btn--outline" data-b="close">Keep going</button></div>'; d.querySelector('[data-b=close]').focus();
    } catch (x) {
      if (x.code === 'signed-out') { P.signedOut(); d.close(); P.open('in', false, { then: () => saveBox(key, r) }); return; }
      bs.forEach(q => { q.disabled = false; }); err.textContent = x.message; if (x.code === 'gone') { setOpened(null); o = null; form(); d.querySelector('.rsp-err').textContent = x.message; }
    }
  };
  d.addEventListener('submit', e => { e.preventDefault(); save(o && o.open ? o.id : null); });
  d.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; if (b.dataset.b === 'fresh') return save(null); if (b.dataset.b === 'over') return save(o.id, o.title); if (b.dataset.b === 'go') toReports = true; d.close(); });
  d.addEventListener('close', () => d.remove());
  form(); document.body.appendChild(d); d.showModal(); d.querySelector('[name=t]').select();
}

window.RSProfile = { page, tool };
menu();
})();
