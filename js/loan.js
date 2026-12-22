/* RoadStar Loan Calculator (21 Dec 2026). Lives at /tools/loan-calculator; js/site.js calls
   window.RSLoan.mount(host) when the page opens.

   Four calculators, picked with the tabs at the top:
     payment  Monthly payment: what a loan costs each month and in interest
     compare  Compare loans: up to three loans side by side
     borrow   What can I borrow?: start from a monthly payment, work back to a loan and a car price
     payoff   Pay it off faster: extra payments, and the time and interest they save

   The charts are SVG drawn here and redraw on every change. Nothing is saved unless someone saves a report
   to their profile (js/profile.js, which uses report() below):
   Copy link puts the numbers in the page address, and that's all.
   Colors follow the brand: black and grays for loans and balances, Taillight Red only for interest. */
(function () {
'use strict';

// ---------- defaults and fields ----------
const DEF = {
  m: 'payment',
  amt: 30000, apr: 6.5, n: 60, fp: 0, price: 35000, down: 5000, trade: 0, tax: 6.25, fees: 1000, roll: 1,
  same: 1, third: 1, a1: 30000, r1: 6.5, n1: 60, a2: 30000, r2: 7.2, n2: 72, a3: 30000, r3: 5.9, n3: 48,
  pay: 550, bapr: 6.5, bn: 60, bdown: 5000, btrade: 0, btax: 6.25, bfees: 1000, broll: 1,
  bal: 24000, papr: 6.5, left: 48, extra: 100, lump: 0, lumpAt: 12
};
// fmt: money (whole dollars), rate (percent, decimals), int (whole number). Limits keep the math sane.
const F = {
  amt: ['money', 0, 2000000], price: ['money', 0, 2000000], down: ['money', 0, 2000000], trade: ['money', 0, 2000000], fees: ['money', 0, 100000],
  apr: ['rate', 0, 40], tax: ['rate', 0, 20], n: ['int', 1, 120],
  a1: ['money', 0, 2000000], a2: ['money', 0, 2000000], a3: ['money', 0, 2000000],
  r1: ['rate', 0, 40], r2: ['rate', 0, 40], r3: ['rate', 0, 40], n1: ['int', 1, 120], n2: ['int', 1, 120], n3: ['int', 1, 120],
  pay: ['money', 0, 100000], bapr: ['rate', 0, 40], bn: ['int', 1, 120], bdown: ['money', 0, 2000000], btrade: ['money', 0, 2000000], btax: ['rate', 0, 20], bfees: ['money', 0, 100000],
  bal: ['money', 0, 2000000], papr: ['rate', 0, 40], left: ['int', 1, 120], extra: ['money', 0, 100000], lump: ['money', 0, 2000000], lumpAt: ['int', 1, 120]
};
const TOGGLES = ['fp', 'roll', 'same', 'third', 'broll'];
const TERMS = [36, 48, 60, 72, 84];
const MODES = [
  ['payment', 'Monthly payment', 'What a loan costs'],
  ['compare', 'Compare loans', 'Up to three, side by side'],
  ['borrow', 'What can I borrow?', 'Start from a payment'],
  ['payoff', 'Pay it off faster', 'Extra payments']
];
const C = { ink: '#000000', steel: '#6B6E73', red: '#AD0304', grid: '#E3E4E7', mid: '#8E9196' };

// ---------- small helpers ----------
let root = null, S = null, timer = 0;
const $ = id => root.querySelector('#ln-' + id);
const num = s => { const n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const money = n => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US');
const pct = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%';
const yrs = n => { const y = Math.floor(n / 12), m = n % 12; return (y ? y + (y === 1 ? ' year' : ' years') : '') + (y && m ? ', ' : '') + (m || !y ? m + (m === 1 ? ' month' : ' months') : ''); };
const when = k => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + k); return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function fmtVal(k, v) { const f = F[k][0]; return f === 'money' ? Math.round(v).toLocaleString('en-US') : f === 'int' ? String(Math.round(v)) : String(Math.round(v * 1000) / 1000); }

// ---------- loan math ----------
function payment(L, apr, n) { if (n <= 0 || L <= 0) return 0; const r = apr / 1200; return r ? L * r / (1 - Math.pow(1 + r, -n)) : L / n; }
function principalFor(P, apr, n) { if (n <= 0 || P <= 0) return 0; const r = apr / 1200; return r ? P * (1 - Math.pow(1 + r, -n)) / r : P * n; }
// Month by month: interest on the balance, the rest of the payment (plus any extra) comes off the balance.
function schedule(L, apr, n, pmt, extra, lump, lumpAt) {
  const r = apr / 1200, rows = []; let bal = L, ti = 0, tp = 0;
  for (let m = 1; m <= 1200 && bal > 0.005; m++) {
    const i = bal * r;
    let p = pmt - i + (extra || 0) + (lump && m === lumpAt ? lump : 0);
    if (p <= 0) break; // the payment doesn't cover the interest
    p = Math.min(bal, p);
    bal -= p; ti += i; tp += p;
    rows.push({ m, i, p, bal: Math.max(0, bal), ti, tp });
  }
  return rows;
}
function byYear(rows) {
  const out = [];
  rows.forEach(r => { const y = Math.ceil(r.m / 12); const o = out[y - 1] || (out[y - 1] = { y, i: 0, p: 0, bal: 0 }); o.i += r.i; o.p += r.p; o.bal = r.bal; });
  return out;
}
function financed(price, down, trade, tax, fees, roll) {
  const t = Math.max(0, price - trade) * tax / 100;
  return { tax: t, fees, amt: Math.max(0, price - down - trade + (roll ? t + fees : 0)), upfront: down + (roll ? 0 : t + fees) };
}
// The highest car price a loan amount covers, after money down, trade-in, sales tax and fees.
function priceFor(loan, down, trade, tax, fees, roll) {
  const t = tax / 100;
  if (!roll) return Math.max(0, loan + down + trade);
  const p = (loan + down - fees + trade * (1 + t)) / (1 + t);
  return Math.max(0, p < trade ? loan + down - fees + trade : p);
}

// ---------- state ----------
function read() {
  const v = Object.assign({}, S, { m: root.dataset.mode || S.m });
  Object.keys(F).forEach(k => { const el = $(k); if (!el) return; const lim = F[k]; let x = num(el.value); if (el.value.trim() === '') x = 0; v[k] = Math.min(lim[2], Math.max(lim[1], x)); });
  TOGGLES.forEach(k => { const el = $(k); if (el) v[k] = el.checked ? 1 : 0; });
  return v;
}
function load(v) {
  S = Object.assign({}, DEF, v || {});
  Object.keys(F).forEach(k => { const el = $(k); if (el) el.value = fmtVal(k, S[k]); });
  TOGGLES.forEach(k => { const el = $(k); if (el) el.checked = !!S[k]; });
  setMode(S.m, true);
  syncAll();
}
function fromQuery() {
  const q = new URLSearchParams(location.search); if (!q.has('m') && !q.has('amt') && !q.has('pay') && !q.has('bal')) return null;
  const v = {};
  q.forEach((val, k) => { if (k === 'm') { if (MODES.some(x => x[0] === val)) v.m = val; } else if (F[k]) v[k] = num(val); else if (TOGGLES.includes(k)) v[k] = val === '1' ? 1 : 0; });
  return v;
}
const KEYS = { payment: ['amt', 'apr', 'n', 'fp', 'price', 'down', 'trade', 'tax', 'fees', 'roll'], compare: ['same', 'third', 'a1', 'r1', 'n1', 'a2', 'r2', 'n2', 'a3', 'r3', 'n3'],
  borrow: ['pay', 'bapr', 'bn', 'bdown', 'btrade', 'btax', 'bfees', 'broll'], payoff: ['bal', 'papr', 'left', 'extra', 'lump', 'lumpAt'] };
function link(v) {
  const q = new URLSearchParams(); q.set('m', v.m); KEYS[v.m].forEach(k => q.set(k, v[k]));
  return location.href.split(/[?#]/)[0] + '?' + q.toString() + location.hash;
}

// ---------- markup ----------
function box(k, pre, suf, big, label) {
  return '<div class="stb-box' + (big ? ' stb-box--big' : '') + '">' + (pre ? '<span class="stb-pre">' + pre + '</span>' : '') +
    '<input id="ln-' + k + '" inputmode="decimal" autocomplete="off"' + (label ? ' aria-label="' + label + '"' : '') + '>' + (suf ? '<span class="stb-suf">' + suf + '</span>' : '') + '</div>';
}
function field(k, label, pre, suf, hint, full, big) {
  return '<div class="stb-field' + (full ? ' stb-field--full' : '') + '"><label class="stb-label" for="ln-' + k + '">' + label + '</label>' + box(k, pre, suf, big) +
    (hint ? '<p class="stb-hint" id="ln-' + k + '-hint">' + hint + '</p>' : '') + '</div>';
}
function range(k, min, max, step, label) { return '<input type="range" class="stb-range" id="ln-' + k + '-r" data-for="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" aria-label="' + label + '">'; }
function toggle(k, title, small) {
  return '<label class="stb-toggle"><input type="checkbox" id="ln-' + k + '"><span class="stb-switch" aria-hidden="true"></span><span class="stb-toggle-text">' + title + '<small>' + small + '</small></span></label>';
}
function terms(k, label) {
  return '<div class="stb-seg stb-seg--small ln-terms" data-for="' + k + '" role="group" aria-label="' + label + ' quick picks">' + TERMS.map(t => '<button type="button" data-v="' + t + '" aria-pressed="false">' + t + '</button>').join('') + '</div>';
}
function termField(k, hintId) {
  return '<div class="stb-field stb-field--full"><label class="stb-label" for="ln-' + k + '">Loan length</label>' + box(k, '', 'months') + terms(k, 'Loan length') +
    '<p class="stb-hint" id="ln-' + (hintId || k) + '-hint">&nbsp;</p></div>';
}
function rateField(k) {
  return '<div class="stb-field stb-field--full"><label class="stb-label" for="ln-' + k + '">Interest rate (APR)</label>' + box(k, '', '%') + range(k, 0, 25, 0.1, 'Interest rate slider') +
    '<p class="stb-hint">Use the rate your bank, credit union or dealer quotes you.</p></div>';
}
function markup() {
  const loanCol = i => '<div class="ln-col"><p class="ln-col-h"><i class="ln-sw ln-sw--' + i + '" aria-hidden="true"></i>Loan ' + 'ABC'[i - 1] + '</p>' +
    '<label class="stb-label" for="ln-a' + i + '">Amount</label>' + box('a' + i, '$', '') +
    '<label class="stb-label" for="ln-r' + i + '">APR</label>' + box('r' + i, '', '%') +
    '<label class="stb-label" for="ln-n' + i + '">Length</label>' + box('n' + i, '', 'months') + '</div>';
  return `
<div class="stb is-embed ln" id="ln-root" data-mode="payment">
 <main class="stb-wrap">
  <section class="stb-hero">
   <h1 class="stb-h1">Loan Calculator</h1>
   <p class="stb-lede">See what a car loan really costs: the monthly payment, the interest, and how the balance comes down over time. Pick a calculator below, and the charts change as you type.</p>
  </section>
  <div class="ln-modes" id="ln-modes" role="group" aria-label="Pick a calculator">
   ${MODES.map(m => '<button type="button" data-m="' + m[0] + '" aria-pressed="false"><b>' + m[1] + '</b><small>' + m[2] + '</small></button>').join('')}
  </div>
  <div class="stb-toolbar">
   <p class="ln-note">Free. Nothing you type is saved unless you save a report to your profile.</p>
   <div class="stb-toolbar-actions">
    <button type="button" class="stb-link" id="ln-reset">Reset</button>
    <button type="button" class="stb-btn" id="ln-copy">Copy link</button>
   </div>
  </div>
  <div class="stb-grid">
   <form class="stb-inputs" id="ln-form" autocomplete="off" novalidate onsubmit="return false">

    <section class="stb-group" data-for="payment">
     <h2 class="stb-h2 num"><span></span>The Loan</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full">${toggle('fp', 'Work it out from a car price', 'Takes off your money down and trade-in, and adds sales tax and fees.')}</div>
      <div class="stb-field stb-field--full" data-if="!fp"><label class="stb-label" for="ln-amt">How much you’re borrowing</label>${box('amt', '$', '', true)}${range('amt', 1000, 150000, 500, 'Loan amount slider')}</div>
      <div class="stb-field" data-if="fp"><label class="stb-label" for="ln-price">Car price</label>${box('price', '$', '')}</div>
      <div class="stb-field" data-if="fp"><label class="stb-label" for="ln-down">Money down</label>${box('down', '$', '')}</div>
      <div class="stb-field" data-if="fp"><label class="stb-label" for="ln-trade">Trade-in value</label>${box('trade', '$', '')}</div>
      <div class="stb-field" data-if="fp"><label class="stb-label" for="ln-tax">Sales tax</label>${box('tax', '', '%')}</div>
      <div class="stb-field" data-if="fp"><label class="stb-label" for="ln-fees">Fees</label>${box('fees', '$', '')}<p class="stb-hint">Doc fee, title and registration</p></div>
      <div class="stb-field" data-if="fp">${toggle('roll', 'Roll tax and fees into the loan', 'Off means you pay them up front.')}</div>
      <div class="stb-field stb-field--full ln-financed" data-if="fp" id="ln-financed"></div>
      ${rateField('apr')}
      ${termField('n')}
     </div>
    </section>

    <section class="stb-group" data-for="compare">
     <h2 class="stb-h2 num"><span></span>The Loans</h2>
     <div class="stb-fields">
      <div class="stb-field">${toggle('same', 'Same amount for every loan', 'Type it once, in Loan A.')}</div>
      <div class="stb-field">${toggle('third', 'Compare a third loan', 'Adds Loan C.')}</div>
      <div class="stb-field stb-field--full"><div class="ln-cols" id="ln-cols">${loanCol(1)}${loanCol(2)}${loanCol(3)}</div>
       <p class="stb-hint">Try the same car at different loan lengths, or the rate from your bank against the dealer’s.</p></div>
     </div>
    </section>

    <section class="stb-group" data-for="borrow">
     <h2 class="stb-h2 num"><span></span>Your Payment</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full"><label class="stb-label" for="ln-pay">The monthly payment you want</label>${box('pay', '$', 'a month', true)}${range('pay', 100, 2000, 25, 'Monthly payment slider')}
       <p class="stb-hint">Just the loan payment. Insurance, gas and upkeep come on top; the <a href="#tools-car-budget">Car Budget Planner</a> counts those too.</p></div>
      ${rateField('bapr')}
      ${termField('bn')}
     </div>
    </section>
    <section class="stb-group" data-for="borrow">
     <h2 class="stb-h2 num"><span></span>What You Bring</h2>
     <div class="stb-fields">
      ${field('bdown', 'Money down', '$', '')}
      ${field('btrade', 'Trade-in value', '$', '')}
      ${field('btax', 'Sales tax', '', '%')}
      ${field('bfees', 'Fees', '$', '', 'Doc fee, title and registration')}
      <div class="stb-field stb-field--full">${toggle('broll', 'Roll tax and fees into the loan', 'Off means you pay them up front, on top of your money down.')}</div>
     </div>
    </section>

    <section class="stb-group" data-for="payoff">
     <h2 class="stb-h2 num"><span></span>Your Loan Now</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full"><label class="stb-label" for="ln-bal">What you still owe</label>${box('bal', '$', '', true)}<p class="stb-hint">Your payoff balance, from your lender’s app or statement.</p></div>
      ${rateField('papr')}
      ${field('left', 'Payments left', '', 'months', '&nbsp;', true)}
     </div>
    </section>
    <section class="stb-group" data-for="payoff">
     <h2 class="stb-h2 num"><span></span>Extra Payments</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full"><label class="stb-label" for="ln-extra">Extra each month</label>${box('extra', '$', 'a month')}${range('extra', 0, 1000, 25, 'Extra payment slider')}
       <p class="stb-hint">Ask your lender to put extra payments toward the principal, not next month’s payment.</p></div>
      ${field('lump', 'One-time payment', '$', '', 'A bonus or tax refund. Leave at 0 to skip.')}
      ${field('lumpAt', 'Paid after', '', 'months', 'How many months from now.')}
     </div>
    </section>
   </form>
   <aside class="stb-results ln-results" id="ln-results" aria-label="Your results" aria-live="polite"></aside>
  </div>
 </main>
 <div id="ln-charts"></div>
 <section class="stb-sec ln-how">
  <div class="stb-wrap">
   <h2 class="stb-h2">How It’s Worked Out</h2>
   <p class="stb-sec-intro">Payments use the standard formula for a fixed-rate loan paid monthly: each month, interest is charged on what you still owe, and the rest of your payment comes off the balance. That’s why early payments are mostly interest and later ones are mostly principal. Real loans can round differently or add fees, so your lender’s numbers may be a few dollars off from these.</p>
   <p class="stb-sec-intro">Want the full cost of owning the car, with insurance, gas and upkeep? Try the <a href="#tools-safe-pricing">Automotive Safe Pricing Tool</a> or the <a href="#tools-car-budget">Car Budget Planner</a>.</p>
  </div>
 </section>
</div>`;
}

// ---------- inputs ----------
function syncRange(k) {
  const r = $(k + '-r'); if (!r) return;
  const v = num($(k).value), min = +r.min, max = +r.max;
  r.value = Math.min(max, Math.max(min, v));
  r.style.setProperty('--fill', ((r.value - min) / (max - min) * 100) + '%');
}
function syncTerms(k) {
  const g = root.querySelector('.ln-terms[data-for="' + k + '"]'); if (!g) return;
  const v = Math.round(num($(k).value));
  g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v ? 'true' : 'false'));
}
function syncAll() {
  ['amt', 'apr', 'pay', 'bapr', 'papr', 'extra'].forEach(syncRange);
  ['n', 'bn'].forEach(syncTerms);
}
function setMode(m, quiet) {
  if (!MODES.some(x => x[0] === m)) m = 'payment';
  root.dataset.mode = m; if (S) S.m = m;
  root.querySelectorAll('#ln-modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'));
  root.querySelectorAll('.stb-group[data-for]').forEach(g => { g.hidden = g.dataset.for !== m; });
  if (!quiet) render();
}
function schedule_() { clearTimeout(timer); timer = setTimeout(render, 60); }

// ---------- results and charts per calculator ----------
function rows(list) { return '<dl class="stb-rows">' + list.map(r => '<div class="stb-row' + (r[2] ? ' stb-row--total' : '') + '"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>'; }
function split(a, b, aName, bName) {
  const t = a + b || 1, pa = Math.round(a / t * 100);
  return '<div class="ln-split" role="img" aria-label="' + aName + ' ' + money(a) + ', ' + bName + ' ' + money(b) + '"><span class="ln-split-p" style="width:' + (a / t * 100) + '%">' + (pa >= 14 ? pa + '%' : '') + '</span><span class="ln-split-i" style="width:' + (b / t * 100) + '%">' + (100 - pa >= 14 ? (100 - pa) + '%' : '') + '</span></div>' +
    '<div class="stb-split-key"><span><i style="background:' + C.steel + '"></i>' + aName + '<b>' + money(a) + '</b></span><span><i style="background:' + C.red + '"></i>' + bName + '<b>' + money(b) + '</b></span></div>';
}
function sec(id, title, intro) {
  return '<section class="stb-sec ln-sec"><div class="stb-wrap"><h2 class="stb-h2 num"><span></span>' + title + '</h2>' + (intro ? '<p class="stb-sec-intro">' + intro + '</p>' : '') + '<div class="ln-chart" id="ln-c-' + id + '"></div></div></section>';
}
function table(head, body, cls) {
  return '<table class="stb-table ' + (cls || '') + '"><thead><tr>' + head.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
    body.map(r => '<tr' + (r.sel ? ' class="is-sel"' : '') + '>' + r.cells.map((c, i) => i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>').join('') + '</tr>').join('') + '</tbody></table>';
}
function details(summary, html) { return '<details class="wy-dd ln-dd"><summary>' + summary + '</summary>' + html + '</details>'; }

let lastMode = '';
function render() {
  if (!root) return;
  const v = read(); S = v;
  // hide fields that depend on a switch, and Loan C when it's off
  root.querySelectorAll('[data-if]').forEach(e => { const k = e.dataset.if, neg = k[0] === '!'; e.hidden = neg ? !!v[k.slice(1)] : !v[k]; });
  root.querySelector('#ln-cols').classList.toggle('is-two', !v.third);
  root.querySelectorAll('.ln-col')[2].hidden = !v.third;
  ['a2', 'a3'].forEach(k => { const el = $(k); el.disabled = !!v.same; if (v.same) el.value = fmtVal(k, v.a1); });
  if (v.same) { v.a2 = v.a1; v.a3 = v.a1; }
  syncAll();
  const charts = $('charts');
  const fresh = lastMode !== v.m; lastMode = v.m;
  ({ payment: rPayment, compare: rCompare, borrow: rBorrow, payoff: rPayoff })[v.m](v, charts, fresh);
}

// Monthly payment
function rPayment(v, charts, fresh) {
  let L = v.amt, f = null;
  if (v.fp) { f = financed(v.price, v.down, v.trade, v.tax, v.fees, v.roll); L = f.amt; }
  const pm = payment(L, v.apr, v.n), sch = schedule(L, v.apr, v.n, pm), ti = pm * v.n - L;
  $('n-hint').textContent = yrs(v.n);
  if (v.fp) $('financed').innerHTML = '<p class="ln-fin"><span>You’d borrow</span><b>' + money(L) + '</b></p><p class="stb-hint">' + money(v.price) + ' car' + (v.down ? ', less ' + money(v.down) + ' down' : '') + (v.trade ? ', less ' + money(v.trade) + ' trade-in' : '') + (v.roll ? ', plus ' + money(f.tax) + ' tax and ' + money(v.fees) + ' fees' : '. Tax and fees of ' + money(f.tax + v.fees) + ' are paid up front') + '.</p>';
  const R = $('results');
  R.innerHTML = '<div class="stb-k-row"><span class="stb-k">Your monthly payment</span></div>' +
    '<div class="stb-pay"><b>' + money(pm) + '</b><span>/mo</span></div>' +
    '<p class="stb-sub">' + yrs(v.n) + ' at ' + pct(v.apr) + ' APR, paid off ' + when(v.n) + '.</p>' +
    split(L, Math.max(0, ti), 'Borrowed', 'Interest') +
    rows([['Amount borrowed', money(L)], ['Interest over the loan', money(ti)], ['Total of payments', money(pm * v.n), 1]].concat(f ? [['Due up front', money(f.upfront)]] : [])) +
    '<div class="stb-earn"><div class="stb-k-row"><span class="stb-k">Interest adds</span></div><p class="stb-earn-y">' + (L ? Math.round(ti / L * 100) : 0) + '%<small>on top of what you borrow</small></p>' +
    '<p class="stb-sub">Every ' + money(100) + ' borrowed costs about ' + money(L ? 100 + ti / L * 100 : 100) + ' by the end.</p></div>';
  if (fresh) charts.innerHTML =
    sec('bal', 'How the Balance Comes Down', 'What you still owe each month, and the interest you’ve paid so far. Move along the chart to see any month.') +
    sec('years', 'Each Year of the Loan', 'What each year’s payments go to. Early on, more of every payment is interest.') +
    sec('grid', 'Test Other Rates and Loan Lengths', 'The monthly payment for the same amount at nearby rates and loan lengths, with the total interest under it. Your loan is in black.');
  const yr = byYear(sch);
  lineChart($('c-bal'), {
    label: 'Balance and interest paid by month', n: sch.length + 1,
    series: [{ name: 'Balance', color: C.ink, values: [L].concat(sch.map(r => r.bal)), area: true }, { name: 'Interest paid so far', color: C.red, values: [0].concat(sch.map(r => r.ti)) }],
    xTicks: yearTicks(sch.length), xTitle: i => i ? 'Payment ' + i + ', ' + when(i) : 'Today'
  });
  colChart($('c-years'), {
    label: 'Principal and interest paid each year', cats: yr.map(o => 'Year ' + o.y), short: yr.map(o => 'Yr ' + o.y),
    stacks: [{ name: 'Principal', color: C.steel, values: yr.map(o => o.p) }, { name: 'Interest', color: C.red, values: yr.map(o => o.i) }],
    after: details('See it as a table', table(['Year', 'Paid', 'Principal', 'Interest', 'Still owed'], yr.map(o => ({ cells: ['Year ' + o.y, money(o.p + o.i), money(o.p), money(o.i), money(o.bal)] }))))
  });
  // the grid: rates across, lengths down
  const aprs = [-2, -1, 0, 1, 2].map(d => Math.max(0, Math.round((v.apr + d) * 10) / 10)).filter((x, i, a) => a.indexOf(x) === i);
  const lens = TERMS.includes(v.n) ? TERMS : TERMS.concat(v.n).sort((a, b) => a - b);
  const g = '<div class="ln-gridwrap"><table class="ln-grid"><thead><tr><th scope="col"><span class="v-sr">Loan length</span></th>' + aprs.map(a => '<th scope="col">' + pct(a) + '</th>').join('') + '</tr></thead><tbody>' +
    lens.map(n => '<tr><th scope="row">' + n + ' mo</th>' + aprs.map(a => { const p = payment(L, a, n); return '<td' + (n === v.n && a === Math.round(v.apr * 10) / 10 ? ' class="is-sel"' : '') + '><b>' + money(p) + '</b><small>' + money(p * n - L) + ' interest</small></td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>';
  $('c-grid').innerHTML = g;
}

// Compare loans
function rCompare(v, charts, fresh) {
  const loans = [1, 2, 3].filter(i => i < 3 || v.third).map(i => {
    const L = v['a' + i], apr = v['r' + i], n = v['n' + i], pm = payment(L, apr, n);
    return { i, name: 'Loan ' + 'ABC'[i - 1], L, apr, n, pm, ti: pm * n - L, total: pm * n, color: [C.ink, C.steel, C.mid][i - 1], dash: i === 3 ? '6 4' : '' };
  });
  const cheap = loans.reduce((a, b) => b.total < a.total ? b : a), dear = loans.reduce((a, b) => b.total > a.total ? b : a);
  const low = loans.reduce((a, b) => b.pm < a.pm ? b : a);
  const R = $('results');
  R.innerHTML = '<div class="stb-k-row"><span class="stb-k">Costs the least overall</span></div>' +
    '<div class="stb-pay"><b>' + cheap.name + '</b></div>' +
    '<p class="stb-sub">' + (cheap === dear ? 'These loans cost the same.' : 'It saves ' + money(dear.total - cheap.total) + ' against ' + dear.name + ' over the life of the loan.') + (low !== cheap ? ' ' + low.name + ' has the lowest monthly payment, but costs more in the end.' : '') + '</p>' +
    '<table class="stb-table ln-cmp"><thead><tr><th scope="col"></th>' + loans.map(l => '<th scope="col"><i class="ln-sw ln-sw--' + l.i + '" aria-hidden="true"></i>' + l.name + '</th>').join('') + '</tr></thead><tbody>' +
    [['Monthly', l => money(l.pm)], ['Interest', l => money(l.ti)], ['Total', l => money(l.total)], ['Paid off', l => when(l.n)]]
      .map(r => '<tr><th scope="row">' + r[0] + '</th>' + loans.map(l => '<td' + (r[0] === 'Total' && l === cheap ? ' class="is-best"' : '') + '>' + r[1](l) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  if (fresh) charts.innerHTML =
    sec('cmp-bars', 'Payment and Interest, Side by Side', 'A lower monthly payment often means more interest in the end. Here’s the trade for each loan.') +
    sec('cmp-bal', 'How Each Balance Comes Down', 'What you’d still owe on each loan, month by month. Move along the chart to compare any month.');
  const host = $('c-cmp-bars'); host.innerHTML = '<div class="ln-pair"><div class="ln-chart" id="ln-c-cmp-pay"></div><div class="ln-chart" id="ln-c-cmp-int"></div></div>';
  barChart($('c-cmp-pay'), { title: 'Monthly payment', label: 'Monthly payment by loan', rows: loans.map(l => ({ label: l.name, value: l.pm, color: C.ink, note: 'a month for ' + l.n + ' months' })), fmt: money });
  barChart($('c-cmp-int'), { title: 'Interest over the loan', label: 'Total interest by loan', rows: loans.map(l => ({ label: l.name, value: l.ti, color: C.red, note: 'in interest at ' + pct(l.apr) })), fmt: money });
  const N = Math.max.apply(null, loans.map(l => l.n));
  lineChart($('c-cmp-bal'), {
    label: 'Balance by month for each loan', n: N + 1,
    series: loans.map(l => { const s = schedule(l.L, l.apr, l.n, l.pm); return { name: l.name, color: l.color, dash: l.dash, values: [l.L].concat(s.map(r => r.bal)) }; }),
    xTicks: yearTicks(N), xTitle: i => i ? 'Payment ' + i + ', ' + when(i) : 'Today'
  });
}

// What can I borrow?
function rBorrow(v, charts, fresh) {
  $('bn-hint').textContent = yrs(v.bn);
  const L = principalFor(v.pay, v.bapr, v.bn), price = priceFor(L, v.bdown, v.btrade, v.btax, v.bfees, v.broll);
  const f = financed(price, v.bdown, v.btrade, v.btax, v.bfees, v.broll), ti = v.pay * v.bn - L;
  const R = $('results');
  R.innerHTML = '<div class="stb-k-row"><span class="stb-k">You could borrow up to</span></div>' +
    '<div class="stb-pay"><b>' + money(L) + '</b></div>' +
    '<p class="stb-sub">With ' + money(v.pay) + ' a month for ' + yrs(v.bn) + ' at ' + pct(v.bapr) + ' APR.</p>' +
    split(L, Math.max(0, ti), 'Borrowed', 'Interest') +
    rows([['Loan', money(L)], ['Money down', money(v.bdown)]].concat(v.btrade ? [['Trade-in', money(v.btrade)]] : []).concat([[v.broll ? 'Tax and fees (in the loan)' : 'Tax and fees (up front)', money(f.tax + v.bfees)], ['Cash you need up front', money(f.upfront), 1]])) +
    '<div class="stb-earn"><div class="stb-k-row"><span class="stb-k">Shop for cars up to</span></div><p class="stb-earn-y">' + money(price) + '</p>' +
    '<p class="stb-sub">The sticker price this payment covers, after tax and fees.</p></div>';
  if (fresh) charts.innerHTML =
    sec('b-terms', 'What Your Payment Buys at Each Loan Length', 'The same monthly payment stretched over more months buys more car, but the extra months are mostly interest.') +
    sec('b-rate', 'How Much the Rate Matters', 'The most car your payment buys at every interest rate, for a ' + v.bn + '-month loan. The dot is your rate.');
  const lens = TERMS.includes(v.bn) ? TERMS : TERMS.concat(v.bn).sort((a, b) => a - b);
  const data = lens.map(n => { const l = principalFor(v.pay, v.bapr, n); return { n, l, p: priceFor(l, v.bdown, v.btrade, v.btax, v.bfees, v.broll), ti: v.pay * n - l }; });
  colChart($('c-b-terms'), {
    label: 'Car price by loan length', cats: data.map(d => d.n + ' months'), short: data.map(d => d.n + ' mo'), sel: data.findIndex(d => d.n === v.bn), labels: true,
    stacks: [{ name: 'Car price', color: C.steel, values: data.map(d => d.p) }],
    tip: i => [['Car price', money(data[i].p), C.ink], ['Loan', money(data[i].l)], ['Interest', money(data[i].ti), C.red]],
    after: details('See it as a table', table(['Loan length', 'Car price', 'Loan', 'Interest'], data.map(d => ({ sel: d.n === v.bn, cells: [d.n + ' months', money(d.p), money(d.l), money(d.ti)] }))))
  });
  $('c-b-rate').previousElementSibling.textContent = 'The most car your payment buys at every interest rate, for a ' + v.bn + '-month loan. The dot is your rate.';
  const top = Math.max(15, Math.ceil(v.bapr + 5)), pts = [];
  for (let a = 0; a <= top + 1e-9; a += 0.5) pts.push(Math.round(a * 10) / 10);
  const vals = pts.map(a => priceFor(principalFor(v.pay, a, v.bn), v.bdown, v.btrade, v.btax, v.bfees, v.broll));
  let mi = 0; pts.forEach((a, i) => { if (Math.abs(a - v.bapr) < Math.abs(pts[mi] - v.bapr)) mi = i; });
  lineChart($('c-b-rate'), {
    label: 'Car price by interest rate', n: pts.length, yFrom: 'auto',
    series: [{ name: 'Car price', color: C.ink, values: vals }],
    xTicks: pts.map((a, i) => i).filter(i => pts[i] % 5 === 0).map(i => [i, pts[i] + '%']), xTitle: i => pts[i] + '% APR',
    marks: [{ s: 0, i: mi, value: priceFor(L, v.bdown, v.btrade, v.btax, v.bfees, v.broll), label: 'Your rate, ' + pct(v.bapr) }]
  });
}

// Pay it off faster
function rPayoff(v, charts, fresh) {
  $('left-hint').textContent = yrs(v.left);
  const pm = payment(v.bal, v.papr, v.left);
  const base = schedule(v.bal, v.papr, v.left, pm), fast = schedule(v.bal, v.papr, v.left, pm, v.extra, v.lump, v.lumpAt);
  const bi = base.length ? base[base.length - 1].ti : 0, fi = fast.length ? fast[fast.length - 1].ti : 0;
  const saved = Math.max(0, base.length - fast.length), sav = Math.max(0, bi - fi), any = v.extra > 0 || v.lump > 0;
  const R = $('results');
  R.innerHTML = '<div class="stb-k-row"><span class="stb-k">' + (any ? 'Paid off sooner by' : 'Your payment') + '</span></div>' +
    (any ? '<div class="stb-pay"><b>' + saved + '</b><span>' + (saved === 1 ? 'month' : 'months') + '</span></div><p class="stb-sub">Done ' + when(fast.length) + ' instead of ' + when(base.length) + (saved >= 12 ? ', ' + yrs(saved) + ' early' : '') + '.</p>'
      : '<div class="stb-pay"><b>' + money(pm) + '</b><span>/mo</span></div><p class="stb-sub">Add an extra payment to see what it saves.</p>') +
    split(base.length ? v.bal : 0, Math.max(0, fi), 'Still owed', 'Interest left to pay') +
    rows([['Your payment now', money(pm) + '/mo'], ['With your extra', money(pm + v.extra) + '/mo'], ['Interest as planned', money(bi)], ['Interest with extra', money(fi)], ['Extra you’ll put in', money(v.extra * fast.length + (v.lump && v.lumpAt <= fast.length ? v.lump : 0)), 1]]) +
    '<div class="stb-earn"><div class="stb-k-row"><span class="stb-k">Interest you save</span></div><p class="stb-earn-y">' + money(sav) + '</p>' +
    '<p class="stb-sub">' + (any ? 'Money that stays with you instead of going to the lender.' : 'Nothing yet: try an extra $50 or $100 a month.') + '</p></div>';
  if (fresh) charts.innerHTML =
    sec('p-bal', 'Your Balance, With and Without Extra', 'The dashed line is your loan as planned. The solid line is with your extra payments. Move along the chart to see any month.') +
    sec('p-int', 'Interest You’ll Pay', 'Every extra dollar goes straight to the balance, so there’s less left to charge interest on.');
  const N = base.length;
  lineChart($('c-p-bal'), {
    label: 'Balance by month, as planned and with extra payments', n: N + 1,
    series: [{ name: 'As planned', color: C.steel, dash: '6 4', values: [v.bal].concat(base.map(r => r.bal)) }, { name: 'With extra', color: C.ink, values: [v.bal].concat(fast.map(r => r.bal)).concat(new Array(Math.max(0, N - fast.length)).fill(null)) }],
    xTicks: yearTicks(N), xTitle: i => i ? 'Payment ' + i + ', ' + when(i) : 'Today'
  });
  barChart($('c-p-int'), {
    label: 'Interest as planned and with extra payments', fmt: money,
    rows: [{ label: 'As planned', value: bi, color: C.steel, note: 'in interest over ' + base.length + ' months' }, { label: 'With extra', value: fi, color: C.red, note: 'in interest over ' + fast.length + ' months' }]
  });
}

function yearTicks(n) {
  const step = n > 96 ? 24 : 12, out = [[0, 'Now']];
  for (let m = step; m <= n; m += step) out.push([m, (m / 12) + ' yr']);
  return out;
}

// ---------- charts ----------
const NS = 'http://www.w3.org/2000/svg';
function sv(tag, a, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
function yScale(min, max, count) {
  if (max <= min) max = min + 1;
  const step = niceStep((max - min) / (count || 4)), lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, t = [];
  for (let x = lo; x <= hi + step / 2; x += step) t.push(Math.round(x * 100) / 100);
  return { lo, hi, t };
}
const axisMoney = v => Math.abs(v) >= 10000 ? '$' + (v / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'K' : '$' + Math.round(v).toLocaleString('en-US');
function legend(host, series, kind) {
  if (series.length < 2) return;
  const l = document.createElement('div'); l.className = 'ln-legend';
  series.forEach(s => { const k = document.createElement('span'); const i = document.createElement('i'); i.className = kind === 'bar' ? 'is-box' : (s.dash ? 'is-dash' : ''); i.style.setProperty('--c', s.color); k.appendChild(i); k.appendChild(document.createTextNode(s.name)); l.appendChild(k); });
  host.appendChild(l);
}
function tipBox(host) { const t = document.createElement('div'); t.className = 'ln-tip'; t.hidden = true; host.appendChild(t); return t; }
function fillTip(t, title, list) {
  t.textContent = ''; const h = document.createElement('p'); h.className = 'ln-tip-h'; h.textContent = title; t.appendChild(h);
  list.forEach(r => { const p = document.createElement('p'); if (r[2]) { const k = document.createElement('i'); k.style.setProperty('--c', r[2]); if (r[3]) k.className = 'is-dash'; p.appendChild(k); } const b = document.createElement('b'); b.textContent = r[1]; p.appendChild(b); p.appendChild(document.createTextNode(' ' + r[0])); t.appendChild(p); });
}
function placeTip(t, host, x, y) {
  t.hidden = false; const w = t.offsetWidth, H = host.clientWidth;
  let left = x + 14; if (left + w > H - 4) left = x - w - 14; if (left < 4) left = 4;
  t.style.left = left + 'px'; t.style.top = Math.max(0, y - 10) + 'px';
}
function dims(host, tall) {
  const W = Math.max(280, Math.floor(host.clientWidth || 600));
  return { W, H: tall || (W < 560 ? 230 : 300), small: W < 560 };
}

// Lines with a crosshair: one readout lists every series at the month you're on.
function lineChart(host, o) {
  host.textContent = '';
  if (!host.clientWidth && host.offsetParent === null) return;
  legend(host, o.series, 'line');
  const { W, H, small } = dims(host);
  const ends = !small && o.series.length > 1;
  const pad = { l: 58, r: ends ? 150 : 20, t: 14, b: 32 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, N = o.n;
  const all = []; o.series.forEach(s => s.values.forEach(x => { if (x != null) all.push(x); }));
  const mx = Math.max.apply(null, all.concat(1)), mn = o.yFrom === 'auto' ? Math.min.apply(null, all) * 0.85 : 0;
  const ys = yScale(mn, mx, small ? 3 : 4);
  const X = i => pad.l + (N <= 1 ? 0 : i / (N - 1) * iw), Y = v => pad.t + ih - (v - ys.lo) / (ys.hi - ys.lo) * ih;
  const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'ln-svg', role: 'img', 'aria-label': o.label });
  ys.t.forEach(v => { sv('line', { x1: pad.l, x2: W - pad.r, y1: Y(v), y2: Y(v), class: 'ln-gridline' }, svg); const t = sv('text', { x: pad.l - 8, y: Y(v) + 4, class: 'ln-axis', 'text-anchor': 'end' }, svg); t.textContent = axisMoney(v); });
  (o.xTicks || []).forEach(tk => { const i = tk[0]; if (i > N - 1) return; const t = sv('text', { x: X(i), y: H - 8, class: 'ln-axis', 'text-anchor': i === 0 ? 'start' : 'middle' }, svg); t.textContent = tk[1]; });
  o.series.forEach(s => {
    let d = '', started = false, last = 0;
    s.values.forEach((v, i) => { if (v == null) return; d += (started ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); started = true; last = i; });
    if (s.area && started) sv('path', { d: d + 'L' + X(last) + ',' + Y(ys.lo) + 'L' + X(0) + ',' + Y(ys.lo) + 'Z', fill: s.color, 'fill-opacity': 0.08, stroke: 'none' }, svg);
    sv('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': s.dash || 'none' }, svg);
    s._last = last;
  });
  // names at the line ends, unless they'd collide (the legend carries them then)
  if (ends) {
    const lab = o.series.map(s => ({ s, y: Y(s.values[s._last]), x: X(s._last) }));
    const clash = lab.some((a, i) => lab.some((b, j) => j > i && Math.abs(a.y - b.y) < 16));
    if (!clash) lab.forEach(a => { const t = sv('text', { x: Math.min(a.x + 8, W - pad.r + 8), y: a.y + 4, class: 'ln-end' }, svg); t.textContent = a.s.name; });
  }
  (o.marks || []).forEach(m => { const s = o.series[m.s]; const cx = X(m.i), cy = Y(s.values[m.i]); sv('circle', { cx, cy, r: 6, fill: s.color, stroke: '#fff', 'stroke-width': 2 }, svg); if (m.label) { const right = cx < pad.l + iw * 0.6; const t = sv('text', { x: cx + (right ? 12 : -12), y: cy - 12, class: 'ln-end', 'text-anchor': right ? 'start' : 'end' }, svg); t.textContent = m.label; } });
  // crosshair
  const cross = sv('g', { class: 'ln-cross', visibility: 'hidden' }, svg);
  const vl = sv('line', { y1: pad.t, y2: pad.t + ih, class: 'ln-crossline' }, cross);
  const dots = o.series.map(s => sv('circle', { r: 5, fill: s.color, stroke: '#fff', 'stroke-width': 2 }, cross));
  const hit = sv('rect', { x: pad.l, y: pad.t, width: Math.max(1, iw), height: ih, fill: 'transparent', class: 'ln-hit' }, svg);
  const wrap = document.createElement('div'); wrap.className = 'ln-plot'; wrap.tabIndex = 0; wrap.setAttribute('aria-label', o.label + '. Use the left and right arrow keys to move through it.');
  wrap.appendChild(svg); host.appendChild(wrap);
  const tip = tipBox(wrap); let cur = -1;
  const show = i => {
    i = Math.max(0, Math.min(N - 1, i)); cur = i;
    cross.setAttribute('visibility', 'visible'); vl.setAttribute('x1', X(i)); vl.setAttribute('x2', X(i));
    const list = [];
    o.series.forEach((s, k) => { const v = s.values[i]; if (v == null) { dots[k].setAttribute('visibility', 'hidden'); list.push([s.name, 'Paid off', s.color, s.dash]); return; } dots[k].setAttribute('visibility', 'visible'); dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(v)); list.push([s.name, money(v), s.color, s.dash]); });
    fillTip(tip, o.xTitle ? o.xTitle(i) : String(i), list);
    placeTip(tip, wrap, X(i), pad.t);
  };
  const hide = () => { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; cur = -1; };
  const at = e => { const r = svg.getBoundingClientRect(); return Math.round(((e.clientX - r.left) * (W / r.width) - pad.l) / iw * (N - 1)); };
  hit.addEventListener('pointermove', e => show(at(e)));
  hit.addEventListener('pointerdown', e => show(at(e)));
  wrap.addEventListener('pointerleave', hide);
  wrap.addEventListener('blur', hide);
  wrap.addEventListener('keydown', e => {
    const step = e.shiftKey ? 12 : 1;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(cur < 0 ? 0 : cur + step); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur < 0 ? N - 1 : cur - step); }
    else if (e.key === 'Home') { e.preventDefault(); show(0); } else if (e.key === 'End') { e.preventDefault(); show(N - 1); }
    else if (e.key === 'Escape') hide();
  });
}

// Columns: one or two stacked parts, the whole column is the hover target.
function colChart(host, o) {
  host.textContent = '';
  if (!host.clientWidth && host.offsetParent === null) return;
  legend(host, o.stacks, 'bar');
  const { W, H, small } = dims(host);
  const pad = { l: 58, r: 12, t: o.labels ? 26 : 14, b: 32 }, iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, n = o.cats.length;
  const totals = o.cats.map((c, i) => o.stacks.reduce((a, s) => a + s.values[i], 0));
  const ys = yScale(0, Math.max.apply(null, totals.concat(1)), small ? 3 : 4);
  const Y = v => pad.t + ih - (v - ys.lo) / (ys.hi - ys.lo) * ih;
  const band = iw / n, bw = Math.min(small ? 28 : 40, band * 0.6);
  const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'ln-svg', role: 'img', 'aria-label': o.label });
  ys.t.forEach(v => { sv('line', { x1: pad.l, x2: W - pad.r, y1: Y(v), y2: Y(v), class: 'ln-gridline' }, svg); const t = sv('text', { x: pad.l - 8, y: Y(v) + 4, class: 'ln-axis', 'text-anchor': 'end' }, svg); t.textContent = axisMoney(v); });
  const wrap = document.createElement('div'); wrap.className = 'ln-plot'; wrap.appendChild(svg); host.appendChild(wrap);
  const tip = tipBox(wrap);
  const every = Math.max(1, Math.ceil(n / Math.floor(iw / 44)));
  o.cats.forEach((c, i) => {
    const cx = pad.l + band * i + band / 2, x = cx - bw / 2; let base = 0;
    const g = sv('g', { class: 'ln-col' + (o.sel === i ? ' is-sel' : ''), tabindex: 0, role: 'img', 'aria-label': c + ': ' + o.stacks.map(s => s.name + ' ' + money(s.values[i])).join(', ') }, svg);
    o.stacks.forEach((s, k) => {
      const v = s.values[i]; if (v <= 0) return;
      const y0 = Y(base), y1 = Y(base + v), gap = k ? 2 : 0;
      const col = o.sel != null && o.sel !== -1 ? (o.sel === i ? C.ink : s.color) : s.color;
      sv('rect', { x, y: y1, width: bw, height: Math.max(0, y0 - y1 - gap), fill: col }, g);
      base += v;
    });
    if (o.labels) { const t = sv('text', { x: cx, y: Y(totals[i]) - 8, class: 'ln-val' + (o.sel === i ? ' is-sel' : ''), 'text-anchor': 'middle' }, svg); t.textContent = axisMoney(totals[i]); }
    if (i % every === 0 || o.sel === i) { const t = sv('text', { x: cx, y: H - 8, class: 'ln-axis' + (o.sel === i ? ' is-sel' : ''), 'text-anchor': 'middle' }, svg); t.textContent = (small ? o.short : o.cats)[i]; }
    const hitr = sv('rect', { x: pad.l + band * i, y: pad.t, width: band, height: ih, fill: 'transparent' }, g);
    const showTip = () => { fillTip(tip, c, o.tip ? o.tip(i) : o.stacks.map(s => [s.name, money(s.values[i]), s.color]).concat(o.stacks.length > 1 ? [['Total', money(totals[i])]] : [])); g.classList.add('is-hover'); placeTip(tip, wrap, cx, pad.t); };
    const hideTip = () => { tip.hidden = true; g.classList.remove('is-hover'); };
    hitr.addEventListener('pointerenter', showTip); hitr.addEventListener('pointerleave', hideTip);
    g.addEventListener('focus', showTip); g.addEventListener('blur', hideTip);
  });
  if (o.after) host.insertAdjacentHTML('beforeend', o.after);
}

// Horizontal bars, one number at the tip of each.
function barChart(host, o) {
  host.textContent = '';
  if (!host.clientWidth && host.offsetParent === null) return;
  if (o.title) { const h = document.createElement('p'); h.className = 'ln-chart-h'; h.textContent = o.title; host.appendChild(h); }
  const W = Math.max(260, Math.floor(host.clientWidth)), rowH = 44, H = o.rows.length * rowH + 8;
  const pad = { l: 96, r: 92 }, iw = W - pad.l - pad.r, mx = Math.max.apply(null, o.rows.map(r => r.value).concat(1));
  const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'ln-svg', role: 'img', 'aria-label': o.label });
  sv('line', { x1: pad.l, x2: pad.l, y1: 0, y2: H, class: 'ln-gridline' }, svg);
  const wrap = document.createElement('div'); wrap.className = 'ln-plot'; wrap.appendChild(svg); host.appendChild(wrap);
  const tip = tipBox(wrap);
  o.rows.forEach((r, i) => {
    const y = i * rowH + 12, w = Math.max(0, r.value / mx * iw);
    const g = sv('g', { class: 'ln-bar', tabindex: 0, role: 'img', 'aria-label': r.label + ': ' + o.fmt(r.value) + (r.note ? ' ' + r.note : '') }, svg);
    const t = sv('text', { x: pad.l - 10, y: y + 15, class: 'ln-axis ln-axis--row', 'text-anchor': 'end' }, g); t.textContent = r.label;
    sv('rect', { x: pad.l, y, width: w, height: 22, fill: r.color }, g);
    const vt = sv('text', { x: pad.l + w + 8, y: y + 16, class: 'ln-val' }, g); vt.textContent = o.fmt(r.value);
    const hitr = sv('rect', { x: 0, y: i * rowH, width: W, height: rowH, fill: 'transparent' }, g);
    const showTip = () => { fillTip(tip, r.label, [[r.note || '', o.fmt(r.value), r.color]]); g.classList.add('is-hover'); placeTip(tip, wrap, Math.min(pad.l + w, W - 120), y - 6); };
    const hideTip = () => { tip.hidden = true; g.classList.remove('is-hover'); };
    hitr.addEventListener('pointerenter', showTip); hitr.addEventListener('pointerleave', hideTip);
    g.addEventListener('focus', showTip); g.addEventListener('blur', hideTip);
  });
}

// ---------- mount ----------
function wire() {
  root.querySelectorAll('#ln-form input').forEach(el => {
    if (el.type === 'checkbox') { el.addEventListener('change', render); return; }
    if (el.type === 'range') {
      el.addEventListener('input', () => { const k = el.dataset.for, box = $(k); box.value = fmtVal(k, +el.value); el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); schedule_(); });
      return;
    }
    const k = el.id.slice(3);
    el.addEventListener('input', () => { syncRange(k); syncTerms(k); schedule_(); });
    el.addEventListener('blur', () => { if (el.value.trim() === '') return; const lim = F[k]; el.value = fmtVal(k, Math.min(lim[2], Math.max(lim[1], num(el.value)))); syncRange(k); syncTerms(k); schedule_(); });
    el.addEventListener('focus', () => setTimeout(() => { try { el.select(); } catch (e) {} }, 0));
  });
  root.querySelectorAll('.ln-terms').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = g.dataset.for; $(k).value = b.dataset.v; syncTerms(k); render(); }));
  root.querySelector('#ln-modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); });
  $('reset').addEventListener('click', () => { const m = root.dataset.mode; if (history.replaceState) history.replaceState(history.state, '', location.href.split(/[?#]/)[0] + location.hash); lastMode = ''; load(Object.assign({}, DEF, { m })); render(); });
  $('copy').addEventListener('click', () => {
    const url = link(read()), btn = $('copy'), old = btn.textContent;
    const done = ok => { btn.textContent = ok ? 'Link copied' : 'Press Ctrl+C to copy'; setTimeout(() => { btn.textContent = old; }, 1800); };
    if (history.replaceState) { try { history.replaceState(history.state, '', url); } catch (e) {} }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => done(true), () => done(false)); else done(false);
  });
  let rt = 0, lastW = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!root || !root.isConnected || root.offsetParent === null) return; const w = root.clientWidth; if (w !== lastW) { lastW = w; render(); } }, 150); });
}
function mount(host) {
  if (root && root.isConnected) { render(); return; }
  host.innerHTML = markup();
  root = host.querySelector('#ln-root');
  wire();
  load(fromQuery() || DEF);
  lastMode = '';
  render();
}
// What a saved report needs: the numbers (as in Copy link), a suggested name, and headline figures
function report() {
  const v = read(), q = new URL(link(v)).search.slice(1), n = x => x + ' months';
  if (v.m === 'compare') {
    const ls = [1, 2, 3].filter(i => i < 3 || v.third);
    return { query: q, title: 'Comparing ' + ls.length + ' loans', figs: ls.map(i => ['Loan ' + 'ABC'[i - 1], money(payment(v['a' + i], v['r' + i], v['n' + i])) + '/mo']) };
  }
  if (v.m === 'borrow') { const L = principalFor(v.pay, v.bapr, v.bn); return { query: q, title: 'What ' + money(v.pay) + ' a month borrows', figs: [['You could borrow', money(L)], ['Rate', pct(v.bapr)], ['Length', n(v.bn)]] }; }
  if (v.m === 'payoff') { const pm = payment(v.bal, v.papr, v.left), a = schedule(v.bal, v.papr, v.left, pm).length, b = schedule(v.bal, v.papr, v.left, pm, v.extra, v.lump, v.lumpAt).length; return { query: q, title: 'Paying off ' + money(v.bal) + ' faster', figs: [['Still owed', money(v.bal)], ['Payment', money(pm) + '/mo'], ['Extra', money(v.extra) + '/mo'], ['Sooner by', n(Math.max(0, a - b))]] }; }
  const L = v.fp ? financed(v.price, v.down, v.trade, v.tax, v.fees, v.roll).amt : v.amt, pm = payment(L, v.apr, v.n);
  return { query: q, title: money(L) + ' loan, ' + n(v.n) + ' at ' + pct(v.apr), figs: [['Monthly payment', money(pm)], ['Borrowed', money(L)], ['Interest', money(Math.max(0, pm * v.n - L))]] };
}
window.RSLoan = { mount, report, _math: { payment, principalFor, schedule, priceFor, financed } };
})();
