/* RoadStar Paycheck Planner (22 Dec 2026). Lives at /tools/paycheck-planner; js/site.js calls
   window.RSPay.mount(host) when the page opens.

   Start with what you make: it works out 2026 federal income tax, Social Security, Medicare and state
   income tax, then you list what you pay (a week, a month or a year) and it shows what each line takes
   from your take-home pay, and what's left. Car lines can come straight from the Automotive Safe Pricing
   Tool ("Budget around this car" there hands them over through sessionStorage, key rs-pp-car).

   Everything stays in this browser (localStorage key rs-paycheck-v1). Nothing is sent anywhere.
   Tax numbers are estimates for a single job paid as wages; see "How It's Worked Out" for what's left out. */
(function () {
'use strict';
const KEY = 'rs-paycheck-v1', HANDOFF = 'rs-pp-car';
const LIVE = !!window.RS_LIVE;

// ---------- 2026 taxes ----------
// Federal: IRS Rev. Proc. 2025-32 (brackets and standard deductions for tax year 2026).
// Brackets are flat lists: [over, rate %, over, rate %, ...].
const FED = {
  sd: { single: 16100, mfj: 32200, hoh: 24150 },
  br: {
    single: [0, 10, 12400, 12, 50400, 22, 105700, 24, 201775, 32, 256225, 35, 640600, 37],
    mfj: [0, 10, 24800, 12, 100800, 22, 211400, 24, 403550, 32, 512450, 35, 768700, 37],
    hoh: [0, 10, 17700, 12, 67450, 22, 105700, 24, 201750, 32, 256200, 35, 640600, 37]
  }
};
// Social Security 6.2% up to the 2026 wage base; Medicare 1.45%, plus 0.9% over $200,000 ($250,000 married filing jointly)
const SS = { rate: 6.2, base: 184500 }, MED = { rate: 1.45, add: 0.9, at: { single: 200000, mfj: 250000, hoh: 200000 } };
// Child tax credit for 2026: $2,200 a child under 17, up to $1,700 of it refundable; it shrinks $50 per $1,000 over $200,000 ($400,000 joint)
const CTC = { each: 2200, refund: 1700, phase: { single: 200000, mfj: 400000, hoh: 200000 } };
// States: Tax Foundation, "State Individual Income Tax Rates and Brackets, 2026" (as of Feb 11, 2026), with the cuts
// signed later in 2026 that apply back to Jan 1: Arkansas 3.7% top rate, Georgia 4.99%, South Carolina 1.99%/5.21%
// with its new $15,000/$30,000 deduction, Utah 4.45%, West Virginia rates each cut 5%.
// b = single brackets, m = married-filing-jointly brackets (when different), sd = standard deduction [single, joint],
// ex = personal exemption [single, joint], cr = flat credit [single, joint]. Head of household uses the single figures.
const NONE = null;
const STATES = {
  AL: ['Alabama', { b: [0, 2, 500, 4, 3000, 5], m: [0, 2, 1000, 4, 6000, 5], sd: [3000, 8500], ex: [1500, 3000] }],
  AK: ['Alaska', NONE],
  AZ: ['Arizona', { b: [0, 2.5], sd: [8350, 16700] }],
  AR: ['Arkansas', { b: [0, 2, 4600, 3.7], sd: [2470, 4940], cr: [29, 58] }],
  CA: ['California', { b: [0, 1, 11079, 2, 26264, 4, 41452, 6, 57542, 8, 72724, 9.3, 371479, 10.3, 445771, 11.3, 742953, 12.3, 1000000, 13.3], m: [0, 1, 22158, 2, 52528, 4, 82904, 6, 115084, 8, 145448, 9.3, 742958, 10.3, 891542, 11.3, 1000000, 12.3, 1485906, 13.3], sd: [5540, 11080], cr: [153, 306] }],
  CO: ['Colorado', { b: [0, 4.4], sd: [16100, 32200] }],
  CT: ['Connecticut', { b: [0, 2, 10000, 4.5, 50000, 5.5, 100000, 6, 200000, 6.5, 250000, 6.9, 500000, 6.99], m: [0, 2, 20000, 4.5, 100000, 5.5, 200000, 6, 400000, 6.5, 500000, 6.9, 1000000, 6.99], ex: [15000, 24000], exPhase: [30000, 48000] }],
  DE: ['Delaware', { b: [2000, 2.2, 5000, 3.9, 10000, 4.8, 20000, 5.2, 25000, 5.55, 60000, 6.6], sd: [3250, 6500], cr: [110, 220] }],
  DC: ['District of Columbia', { b: [0, 4, 10000, 6, 40000, 6.5, 60000, 8.5, 250000, 9.25, 500000, 9.75, 1000000, 10.75], sd: [16100, 32200] }],
  FL: ['Florida', NONE],
  GA: ['Georgia', { b: [0, 4.99], sd: [12000, 24000] }],
  HI: ['Hawaii', { b: [0, 1.4, 9600, 3.2, 14400, 5.5, 19200, 6.4, 24000, 6.8, 36000, 7.2, 48000, 7.6, 125000, 7.9, 175000, 8.25, 225000, 9, 275000, 10, 325000, 11], m: [0, 1.4, 19200, 3.2, 28800, 5.5, 38400, 6.4, 48000, 6.8, 72000, 7.2, 96000, 7.6, 250000, 7.9, 350000, 8.25, 450000, 9, 550000, 10, 650000, 11], sd: [4400, 8800], ex: [1144, 2288] }],
  ID: ['Idaho', { b: [4811, 5.3], m: [9622, 5.3], sd: [16100, 32200] }],
  IL: ['Illinois', { b: [0, 4.95], ex: [2925, 5850] }],
  IN: ['Indiana', { b: [0, 2.95], ex: [1000, 2000], local: 'Indiana counties add their own income tax, often 1% to 3%.' }],
  IA: ['Iowa', { b: [0, 3.8], sd: [16100, 32200], cr: [40, 80] }],
  KS: ['Kansas', { b: [0, 5.2, 23000, 5.58], m: [0, 5.2, 46000, 5.58], sd: [3605, 8240], ex: [9160, 18320] }],
  KY: ['Kentucky', { b: [0, 3.5], sd: [3360, 3360], local: 'Many Kentucky cities and counties tax pay too.' }],
  LA: ['Louisiana', { b: [0, 3], sd: [12875, 25750] }],
  ME: ['Maine', { b: [0, 5.8, 27399, 6.75, 64849, 7.15], m: [0, 5.8, 54849, 6.75, 129749, 7.15], sd: [8350, 16700], ex: [5300, 10600] }],
  MD: ['Maryland', { b: [0, 2, 1000, 3, 2000, 4, 3000, 4.75, 100000, 5, 125000, 5.25, 150000, 5.5, 250000, 5.75, 500000, 6.25, 1000000, 6.5], m: [0, 2, 1000, 3, 2000, 4, 3000, 4.75, 150000, 5, 175000, 5.25, 225000, 5.5, 300000, 5.75, 600000, 6.25, 1200000, 6.5], sd: [3350, 6700], ex: [3200, 6400], local: 'Every Maryland county and Baltimore City adds its own income tax, about 2.25% to 3.3%.' }],
  MA: ['Massachusetts', { b: [0, 5, 1083150, 9], ex: [4400, 8800] }],
  MI: ['Michigan', { b: [0, 4.25], ex: [5900, 11800], local: 'Detroit and some other Michigan cities tax pay too.' }],
  MN: ['Minnesota', { b: [0, 5.35, 33310, 6.8, 109430, 7.85, 203150, 9.85], m: [0, 5.35, 48700, 6.8, 193480, 7.85, 337930, 9.85], sd: [15300, 30600] }],
  MS: ['Mississippi', { b: [10000, 4], sd: [2300, 4600], ex: [6000, 12000] }],
  MO: ['Missouri', { b: [1348, 2, 2696, 2.5, 4044, 3, 5392, 3.5, 6740, 4, 8088, 4.5, 9436, 4.7], sd: [16100, 32200], local: 'Kansas City and St. Louis tax pay too (1%).' }],
  MT: ['Montana', { b: [0, 4.7, 47500, 5.65], m: [0, 4.7, 95000, 5.65], sd: [16100, 32200] }],
  NE: ['Nebraska', { b: [0, 2.46, 4130, 3.51, 24760, 4.55], m: [0, 2.46, 8250, 3.51, 49530, 4.55], sd: [8850, 17700], cr: [176, 352] }],
  NV: ['Nevada', NONE],
  NH: ['New Hampshire', NONE],
  NJ: ['New Jersey', { b: [0, 1.4, 20000, 1.75, 35000, 3.5, 40000, 5.53, 75000, 6.37, 500000, 8.97, 1000000, 10.75], m: [0, 1.4, 20000, 1.75, 50000, 2.45, 70000, 3.5, 80000, 5.53, 150000, 6.37, 500000, 8.97, 1000000, 10.75], ex: [1000, 2000] }],
  NM: ['New Mexico', { b: [0, 1.5, 5500, 3.2, 16500, 4.3, 33500, 4.7, 66500, 4.9, 210000, 5.9], m: [0, 1.5, 8000, 3.2, 25000, 4.3, 50000, 4.7, 100000, 4.9, 315000, 5.9], sd: [16100, 32200] }],
  NY: ['New York', { b: [0, 3.9, 8500, 4.4, 11700, 5.15, 13900, 5.4, 80650, 5.9, 215400, 6.85, 1077550, 9.65, 5000000, 10.3, 25000000, 10.9], m: [0, 3.9, 17150, 4.4, 23600, 5.15, 27900, 5.4, 161550, 5.9, 323200, 6.85, 2155350, 9.65, 5000000, 10.3, 25000000, 10.9], sd: [8000, 16050], local: 'New York City adds its own income tax, about 3% to 3.9%.' }],
  NC: ['North Carolina', { b: [0, 3.99], sd: [12750, 25500] }],
  ND: ['North Dakota', { b: [48475, 1.95, 244825, 2.5], m: [80975, 1.95, 298075, 2.5], sd: [16100, 32200] }],
  OH: ['Ohio', { b: [26050, 2.75], ex: [2400, 4800], local: 'Most Ohio cities tax pay too, often 2% to 2.5%.' }],
  OK: ['Oklahoma', { b: [3750, 2.5, 4900, 3.5, 7200, 4.5], m: [7500, 2.5, 9800, 3.5, 14400, 4.5], sd: [6350, 12700], ex: [1000, 2000] }],
  OR: ['Oregon', { b: [0, 4.75, 4550, 6.75, 11400, 8.75, 125000, 9.9], m: [0, 4.75, 9100, 6.75, 22800, 8.75, 250000, 9.9], sd: [2910, 5820], cr: [256, 512], local: 'Portland-area taxes are not included.' }],
  PA: ['Pennsylvania', { b: [0, 3.07], no401k: true, local: 'Most Pennsylvania towns tax pay too, often about 1%; Philadelphia is about 3.7%.' }],
  RI: ['Rhode Island', { b: [0, 3.75, 82050, 4.75, 186450, 5.99], sd: [11200, 22400], ex: [5250, 10500] }],
  SC: ['South Carolina', { b: [0, 1.99, 30000, 5.21], sd: [15000, 30000] }],
  SD: ['South Dakota', NONE],
  TN: ['Tennessee', NONE],
  TX: ['Texas', NONE],
  UT: ['Utah', { b: [0, 4.45] }],
  VT: ['Vermont', { b: [0, 3.35, 49400, 6.6, 119700, 7.6, 249700, 8.75], m: [0, 3.35, 82500, 6.6, 199450, 7.6, 304000, 8.75], sd: [7650, 15300], ex: [5300, 10600] }],
  VA: ['Virginia', { b: [0, 2, 3000, 3, 5000, 5, 17000, 5.75], sd: [8750, 17500], ex: [930, 1860] }],
  WA: ['Washington', NONE],
  WV: ['West Virginia', { b: [0, 2.11, 10000, 2.81, 25000, 3.16, 40000, 4.22, 60000, 4.58], ex: [2000, 4000] }],
  WI: ['Wisconsin', { b: [0, 3.5, 15110, 4.4, 51950, 5.3, 332720, 7.65], m: [0, 3.5, 20150, 4.4, 69260, 5.3, 443630, 7.65], sd: [13960, 25840] }],
  WY: ['Wyoming', NONE]
};

function bracketTax(x, b) {
  let t = 0;
  for (let i = 0; i < b.length; i += 2) {
    const lo = b[i], hi = i + 2 < b.length ? b[i + 2] : Infinity;
    if (x > lo) t += (Math.min(x, hi) - lo) * b[i + 1] / 100;
  }
  return t;
}
const PERIODS = { 52: 'every week', 26: 'every 2 weeks', 24: 'twice a month', 12: 'once a month' };
function grossOf(v) { return v.pt === 'hour' ? v.rate * v.hrs * 52 : v.pt === 'month' ? v.mon * 12 : v.sal; }
// Everything about one year of pay. Amounts are yearly.
function taxes(v) {
  const gross = Math.max(0, grossOf(v)), fs = v.fs;
  const ret = gross * Math.min(100, v.ret) / 100, hlth = Math.min(gross, v.hlth * 12);
  const fedWages = Math.max(0, gross - ret - hlth);
  let fed = bracketTax(Math.max(0, fedWages - FED.sd[fs]), FED.br[fs]), kidCredit = 0;
  if (v.kids > 0) {
    const full = Math.max(0, v.kids * CTC.each - Math.ceil(Math.max(0, fedWages - CTC.phase[fs]) / 1000) * 50);
    const used = Math.min(full, fed), refund = Math.min(full - used, v.kids * CTC.refund, Math.max(0, (gross - 2500) * 0.15));
    kidCredit = used + refund; fed -= kidCredit;
  }
  const fica = Math.max(0, gross - hlth);
  const ss = Math.min(fica, SS.base) * SS.rate / 100;
  const med = fica * MED.rate / 100 + Math.max(0, fica - MED.at[fs]) * MED.add / 100;
  const S = (STATES[v.st] || [])[1];
  let st = 0;
  if (S) {
    const j = fs === 'mfj' ? 1 : 0, wages = Math.max(0, gross - hlth - (S.no401k ? 0 : ret));
    let ex = S.ex ? S.ex[j] : 0;
    if (S.exPhase) ex = Math.max(0, ex - Math.ceil(Math.max(0, wages - S.exPhase[j]) / 1000) * 1000);
    st = Math.max(0, bracketTax(Math.max(0, wages - (S.sd ? S.sd[j] : 0) - ex), (j && S.m) || S.b) - (S.cr ? S.cr[j] : 0));
  }
  const loc = Math.max(0, gross - hlth) * v.loc / 100;
  const take = gross - ret - hlth - fed - ss - med - st - loc;
  return { gross, ret, hlth, fed, kidCredit, ss, med, st, loc, take, taxTotal: fed + ss + med + st + loc };
}

// ---------- the budget ----------
const GROUPS = [['home', 'Home'], ['car', 'Car'], ['food', 'Food'], ['bills', 'Bills and health'], ['debt', 'Debt'], ['save', 'Saving'], ['fun', 'Fun and everything else']];
const FREQ = [['m', 'a month'], ['y', 'a year'], ['w', 'a week']];
const monthly = r => r.f === 'y' ? r.a / 12 : r.f === 'w' ? r.a * 52 / 12 : r.a;
// car lines the Safe Pricing Tool can fill in (k)
const CAR_KEYS = [['pay', 'Car payment'], ['ins', 'Car insurance'], ['gas', 'Gas'], ['maint', 'Maintenance and repairs']];
const DEF_V = { pt: 'year', sal: 80000, mon: 6500, rate: 38, hrs: 40, fs: 'single', st: 'TX', per: 26, ret: 0, hlth: 0, kids: 0, loc: 0 };
const DEF_ROWS = [
  ['home', 'Rent or mortgage', 1450], ['home', 'Electric, water and gas', 190], ['home', 'Phone and internet', 140], ['home', 'Renters insurance', 20],
  ['car', 'Car payment', 520, 'm', 'pay'], ['car', 'Car insurance', 165, 'm', 'ins'], ['car', 'Gas', 160, 'm', 'gas'], ['car', 'Maintenance and repairs', 70, 'm', 'maint'], ['car', 'Registration and inspection', 85, 'y'],
  ['food', 'Groceries', 420], ['food', 'Eating out', 220],
  ['bills', 'Doctor, dentist and prescriptions', 60], ['bills', 'Streaming and subscriptions', 45],
  ['debt', 'Credit cards and loans', 150],
  ['save', 'Emergency fund', 300],
  ['fun', 'Fun money', 200], ['fun', 'Clothes and haircuts', 100], ['fun', 'Gifts and holidays', 900, 'y']
];
let seq = 0;
const mkRow = (g, n, a, f, k) => ({ id: 'r' + (++seq), g, n, a, f: f || 'm', k: k || '' });
const defRows = () => DEF_ROWS.map(r => mkRow.apply(null, r));
// The example from a comment on our page: $80,000 a year and an $80,000 Dodge Challenger SRT Hellcat.
// Car lines worked out like the Safe Pricing Tool would: $80,000, $5,000 down, Texas tax and $1,000 fees in the loan,
// 7.5% APR for 72 months; 12,000 miles a year at 15 mpg and $3.20 gas; insurance and upkeep are rough guesses.
const HELLCAT = { pay: 1400, ins: 350, gas: 215, maint: 150 };

let root = null, V = null, ROWS = null, NOTE = '', saveT = 0;
const $ = id => document.getElementById('pp-' + id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = s => { const n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const money = (x, cents) => (x < -0.004 ? '−' : '') + '$' + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
const pct = (x, d) => (isFinite(x) ? (x * 100).toFixed(d == null ? 1 : d) : '0') + '%';
const group = x => Number(x).toLocaleString('en-US', { maximumFractionDigits: 2 });

// ---------- page ----------
function box(k, pre, suf, big, label) {
  return '<div class="stb-box' + (big ? ' stb-box--big' : '') + '">' + (pre ? '<span class="stb-pre">' + pre + '</span>' : '') +
    '<input id="pp-' + k + '" inputmode="decimal" autocomplete="off"' + (label ? ' aria-label="' + label + '"' : '') + '>' + (suf ? '<span class="stb-suf">' + suf + '</span>' : '') + '</div>';
}
function seg(k, opts, label) {
  return '<div class="stb-seg stb-seg--small" data-seg="' + k + '" role="group" aria-label="' + label + '">' + opts.map(o => '<button type="button" data-v="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>').join('') + '</div>';
}
function markup() {
  return `
<div class="stb is-embed ln pp" id="pp-root">
 <main class="stb-wrap">
  <section class="stb-hero">
   <h1 class="stb-h1">Paycheck Planner</h1>
   <p class="stb-lede">Start with what you make. See what’s left after taxes, then plan where every dollar goes, the car included.</p>
  </section>
  <div class="stb-toolbar">
   <p class="ln-note">Free. Your plan stays in this browser, so it’s here when you come back. Nothing is sent anywhere.</p>
   <div class="stb-toolbar-actions">
    <button type="button" class="stb-link" id="pp-example">Try the $80K Hellcat</button>
    <button type="button" class="stb-link" id="pp-reset">Start over</button>
   </div>
  </div>
  <p class="pp-flash" id="pp-flash" role="status" hidden></p>
  <div class="stb-grid">
   <form class="stb-inputs" id="pp-form" autocomplete="off" novalidate onsubmit="return false">
    <section class="stb-group">
     <h2 class="stb-h2 num"><span></span>Your Pay</h2>
     <div class="stb-fields">
      <div class="stb-field stb-field--full"><span class="stb-label" id="pp-pt-l">How you’re paid</span>${seg('pt', [['year', 'Yearly salary'], ['hour', 'By the hour'], ['month', 'Monthly']], 'How you’re paid')}</div>
      <div class="stb-field stb-field--full" data-pt="year"><label class="stb-label" for="pp-sal">Your pay before taxes, a year</label>${box('sal', '$', '', true)}<p class="stb-hint">Married and filing together? Put in what you both make.</p></div>
      <div class="stb-field stb-field--full" data-pt="month"><label class="stb-label" for="pp-mon">Your pay before taxes, a month</label>${box('mon', '$', '', true)}</div>
      <div class="stb-field" data-pt="hour"><label class="stb-label" for="pp-rate">Hourly pay</label>${box('rate', '$', '/hr')}</div>
      <div class="stb-field" data-pt="hour"><label class="stb-label" for="pp-hrs">Hours a week</label>${box('hrs', '', 'hrs')}<p class="stb-hint" id="pp-hour-hint"></p></div>
      <div class="stb-field stb-field--full"><span class="stb-label">How you file taxes</span>${seg('fs', [['single', 'Single'], ['mfj', 'Married, together'], ['hoh', 'Head of household']], 'How you file taxes')}</div>
      <div class="stb-field pp-half"><label class="stb-label" for="pp-st">State you live in</label><div class="stb-box stb-box--select"><select id="pp-st">${Object.keys(STATES).sort((a, b) => STATES[a][0] < STATES[b][0] ? -1 : 1).map(c => '<option value="' + c + '">' + STATES[c][0] + '</option>').join('')}</select></div><p class="stb-hint" id="pp-st-hint"></p></div>
      <div class="stb-field pp-half"><label class="stb-label" for="pp-per">You get paid</label><div class="stb-box stb-box--select"><select id="pp-per">${[52, 26, 24, 12].map(p => '<option value="' + p + '">' + PERIODS[p][0].toUpperCase() + PERIODS[p].slice(1) + '</option>').join('')}</select></div></div>
      <details class="stb-field stb-field--full pp-more" id="pp-more">
       <summary>Retirement, health insurance, kids and city tax</summary>
       <div class="stb-fields">
        <div class="stb-field"><label class="stb-label" for="pp-ret">401(k) or 403(b) from each check</label>${box('ret', '', '% of pay')}<p class="stb-hint">Comes out before income tax.</p></div>
        <div class="stb-field"><label class="stb-label" for="pp-hlth">Health, dental and vision through work</label>${box('hlth', '$', '/mo')}<p class="stb-hint">What comes out of your pay for it.</p></div>
        <div class="stb-field"><label class="stb-label" for="pp-kids">Kids under 17</label>${box('kids', '', 'kids')}<p class="stb-hint">For the child tax credit.</p></div>
        <div class="stb-field"><label class="stb-label" for="pp-loc">City or county income tax</label>${box('loc', '', '%')}<p class="stb-hint" id="pp-loc-hint">Leave at 0 if yours doesn’t have one.</p></div>
       </div>
      </details>
     </div>
     <div class="pp-pay" id="pp-pay"></div>
    </section>
    <section class="stb-group">
     <h2 class="stb-h2 num"><span></span>Your Budget</h2>
     <p class="pp-intro">List what you pay and how often. Yearly and weekly bills are turned into a monthly amount, so every line is compared with the same take-home pay.</p>
     <div class="pp-tblwrap"><table class="pp-tbl" id="pp-tbl"></table></div>
    </section>
   </form>
   <aside class="stb-results pp-results" id="pp-results" aria-label="Your results" aria-live="polite"></aside>
  </div>
 </main>
 <section class="stb-sec pp-glance">
  <div class="stb-wrap">
   <h2 class="stb-h2">Your Month at a Glance</h2>
   <p class="stb-sec-intro">Each part of your budget as a share of your take-home pay, biggest first.</p>
   <div class="pp-bars" id="pp-bars"></div>
  </div>
 </section>
 <section class="stb-sec ln-how">
  <div class="stb-wrap">
   <h2 class="stb-h2">How It’s Worked Out</h2>
   <p class="stb-sec-intro"><b>Taxes are an estimate for 2026,</b> for pay from a job. Federal income tax uses the IRS’s 2026 brackets and standard deduction for how you file. Social Security is 6.2% of pay up to $184,500, and Medicare is 1.45%, plus 0.9% on pay over $200,000 ($250,000 married filing together). State income tax uses each state’s 2026 brackets, standard deduction and exemptions from the Tax Foundation, updated for cuts signed later in 2026. Head of household uses a state’s single-filer figures. 401(k) money comes out before income tax but not before Social Security and Medicare; health insurance through work comes out before both.</p>
   <p class="stb-sec-intro"><b>What it leaves out:</b> itemized deductions, credits other than the child tax credit, side income and tips, and a few state rules that shrink deductions as pay goes up. City and county taxes are only counted if you add a rate. Your pay stub, or a tax pro, has the final word.</p>
   <p class="stb-sec-intro"><b>The car check</b> uses the same guide as the <a href="#tools-safe-pricing">Automotive Safe Pricing Tool</a>: everything you spend on the car in a month (payment, insurance, gas and upkeep) at no more than 10% of your monthly pay before taxes. Up to 15% is a stretch. Work out a car’s real monthly cost there, then press <b>Budget around this car</b> to bring it here.</p>
  </div>
 </section>
 <div class="pp-phonebar" id="pp-phonebar"><div><span id="pp-pb-k">Left each month</span><b id="pp-pb-v"></b></div><a href="#pp-results" id="pp-pb-go">See results</a></div>
</div>`;
}

// ---------- reading and saving ----------
const FIELDS = { sal: [0, 1e8], mon: [0, 1e7], rate: [0, 10000], hrs: [0, 100], ret: [0, 100], hlth: [0, 100000], kids: [0, 15], loc: [0, 15] };
function clamp(k, x) { const f = FIELDS[k]; return f ? Math.min(f[1], Math.max(f[0], x)) : x; }
function fmtField(k) {
  const el = $(k); if (!el) return;
  const x = V[k];
  el.value = k === 'kids' || k === 'hrs' ? String(x) : k === 'ret' || k === 'loc' || k === 'rate' ? group(x) : Math.round(x).toLocaleString('en-US');
}
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  V = Object.assign({}, DEF_V, s && s.v || {});
  if (!STATES[V.st]) V.st = DEF_V.st;
  if (s && Array.isArray(s.rows)) ROWS = s.rows.filter(r => r && GROUPS.some(g => g[0] === r.g)).map(r => mkRow(r.g, String(r.n || '').slice(0, 80), num(r.a), ['m', 'y', 'w'].includes(r.f) ? r.f : 'm', r.k));
  else ROWS = defRows();
}
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ v: V, rows: ROWS.map(r => ({ g: r.g, n: r.n, a: r.a, f: r.f, k: r.k })), at: Date.now() })); } catch (e) {} }, 250);
}
function flash(t) { const f = $('flash'); if (!f) return; f.textContent = t; f.hidden = !t; }

// Car costs handed over from the Safe Pricing Tool ("Budget around this car")
function takeHandoff() {
  let h = null;
  try { h = JSON.parse(sessionStorage.getItem(HANDOFF) || 'null'); sessionStorage.removeItem(HANDOFF); } catch (e) {}
  if (!h || typeof h !== 'object') return false;
  setCar({ pay: num(h.pay), ins: num(h.ins), gas: num(h.gas), maint: num(h.maint) });
  if (num(h.income) > 0) {
    const u = h.incUnit === 'month' ? 'month' : h.incUnit === 'hour' ? 'hour' : 'year';
    V.pt = u; if (u === 'year') V.sal = num(h.income); else if (u === 'month') V.mon = num(h.income); else V.rate = num(h.income);
  }
  flash('Car costs brought in from the Automotive Safe Pricing Tool' + (num(h.price) > 0 ? ' for a ' + money(num(h.price)) + ' car' : '') + '. Your other lines didn’t change.');
  return true;
}
function setCar(c) {
  CAR_KEYS.forEach(([k, name]) => {
    let r = ROWS.find(x => x.k === k);
    if (!r) { r = mkRow('car', name, 0, 'm', k); const at = ROWS.map(x => x.g).lastIndexOf('car'); ROWS.splice(at < 0 ? ROWS.length : at + 1, 0, r); }
    r.a = Math.round(c[k] || 0); r.f = 'm';
  });
}

// ---------- the budget table ----------
function drawTable() {
  const T = $('tbl');
  T.innerHTML = '<thead><tr><th scope="col">What it’s for</th><th scope="col">Amount</th><th scope="col">How often</th><th scope="col" class="num">A month</th><th scope="col" class="num">Of take-home</th><th scope="col"><span class="pp-vh">Remove</span></th></tr></thead>' +
    GROUPS.map(([g, label]) => '<tbody data-g="' + g + '"><tr class="pp-gh"><th scope="rowgroup" colspan="3">' + label + (g === 'car' ? '<a class="pp-gh-link" href="#tools-safe-pricing">Work out a car’s costs</a>' : '') + '</th><td class="num" data-sum="' + g + '"></td><td class="num" data-share="' + g + '"></td><td></td></tr>' +
      ROWS.filter(r => r.g === g).map(rowHtml).join('') +
      '<tr class="pp-add"><td colspan="6"><button type="button" class="pp-addbtn" data-add="' + g + '">Add a line to ' + label + '</button></td></tr></tbody>').join('') +
    '<tfoot><tr><th scope="row" colspan="3">Total budgeted</th><td class="num" id="pp-tot"></td><td class="num" id="pp-totp"></td><td></td></tr><tr class="pp-left"><th scope="row" colspan="3" id="pp-left-k">Left each month</th><td class="num" id="pp-left"></td><td class="num" id="pp-leftp"></td><td></td></tr></tfoot>';
  // hrefs follow the site's addresses
  T.querySelectorAll('a[href^="#tools-"]').forEach(a => { if (LIVE) a.setAttribute('href', '/' + a.getAttribute('href').slice(1).replace('-', '/')); });
}
function rowHtml(r) {
  return '<tr class="pp-row" data-id="' + r.id + '">' +
    '<td class="pp-c-name"><input class="pp-name" value="' + esc(r.n) + '" aria-label="What it’s for" placeholder="What it’s for" maxlength="80"></td>' +
    '<td class="pp-c-amt"><div class="stb-box pp-amt"><span class="stb-pre">$</span><input class="pp-a" inputmode="decimal" value="' + (r.a ? group(r.a) : '') + '" placeholder="0" aria-label="Amount for ' + esc(r.n || 'this line') + '"></div></td>' +
    '<td class="pp-c-f"><div class="stb-box stb-box--select pp-f"><select aria-label="How often for ' + esc(r.n || 'this line') + '">' + FREQ.map(f => '<option value="' + f[0] + '"' + (f[0] === r.f ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></div></td>' +
    '<td class="num pp-c-mo" data-mo></td><td class="num pp-c-p" data-p></td>' +
    '<td class="pp-c-x"><button type="button" class="pp-x" aria-label="Remove ' + esc(r.n || 'this line') + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button></td></tr>';
}

// ---------- results ----------
function render() {
  if (!root) return;
  root.querySelectorAll('[data-pt]').forEach(el => { el.hidden = el.dataset.pt !== V.pt; });
  root.querySelectorAll('[data-seg]').forEach(s => s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === V[s.dataset.seg]))));
  $('st').value = V.st; $('per').value = String(V.per);
  const S = STATES[V.st];
  $('st-hint').textContent = S[1] ? (S[1].b.length === 2 ? 'Flat ' + S[1].b[1] + '% state income tax.' : 'State income tax goes up in steps, ' + S[1].b[1] + '% to ' + S[1].b[S[1].b.length - 1] + '%.') : 'No state income tax on pay.';
  $('loc-hint').textContent = S[1] && S[1].local ? S[1].local : 'Leave at 0 if yours doesn’t have one.';
  $('hour-hint').textContent = V.pt === 'hour' ? money(V.rate * V.hrs * 52) + ' a year before taxes' : '';
  const t = taxes(V), takeM = t.take / 12;

  // where your pay goes before you see it
  const parts = [['Take-home', t.take, 'take'], ['Taxes', Math.max(0, t.taxTotal), 'tax'], ['401(k) and health', t.ret + t.hlth, 'pre']];
  const g = t.gross || 1, per = +V.per;
  const col = x => money(x / 12) + '</td><td class="num">' + money(x / per) + '</td><td class="num">' + money(x);
  $('pay').innerHTML = '<div class="pp-pay-h"><h3>Where your pay goes first</h3><p>' + money(t.gross) + ' a year before taxes</p></div>' +
    '<div class="pp-bar" role="img" aria-label="' + esc(parts.filter(p => p[1] > 0).map(p => p[0] + ' ' + pct(p[1] / g, 0)).join(', ')) + '">' + parts.filter(p => p[1] > 0).map(p => '<span class="pp-bar-' + p[2] + '" style="flex:' + (p[1] / g).toFixed(4) + ' 1 0">' + (p[1] / g > 0.16 ? p[0] + ' ' + pct(p[1] / g, 0) : p[1] / g > 0.06 ? pct(p[1] / g, 0) : '') + '</span>').join('') + '</div>' +
    '<div class="pp-tblwrap"><table class="pp-paytbl"><thead><tr><th scope="col"></th><th scope="col" class="num">A month</th><th scope="col" class="num">A paycheck</th><th scope="col" class="num">A year</th></tr></thead><tbody>' +
    '<tr><th scope="row">Pay before taxes</th><td class="num">' + col(t.gross) + '</td></tr>' +
    '<tr><th scope="row"><i class="pp-sw pp-bar-tax"></i>Federal income tax' + (t.kidCredit ? ' <small>after ' + money(t.kidCredit) + ' child tax credit</small>' : '') + '</th><td class="num">' + col(-t.fed) + '</td></tr>' +
    '<tr><th scope="row"><i class="pp-sw pp-bar-tax"></i>Social Security</th><td class="num">' + col(-t.ss) + '</td></tr>' +
    '<tr><th scope="row"><i class="pp-sw pp-bar-tax"></i>Medicare</th><td class="num">' + col(-t.med) + '</td></tr>' +
    '<tr><th scope="row"><i class="pp-sw pp-bar-tax"></i>' + esc(S[0]) + ' income tax' + (S[1] ? '' : ' <small>none on pay</small>') + '</th><td class="num">' + col(-t.st) + '</td></tr>' +
    (t.loc ? '<tr><th scope="row"><i class="pp-sw pp-bar-tax"></i>City or county tax</th><td class="num">' + col(-t.loc) + '</td></tr>' : '') +
    (t.ret ? '<tr><th scope="row"><i class="pp-sw pp-bar-pre"></i>401(k) or 403(b)</th><td class="num">' + col(-t.ret) + '</td></tr>' : '') +
    (t.hlth ? '<tr><th scope="row"><i class="pp-sw pp-bar-pre"></i>Health insurance</th><td class="num">' + col(-t.hlth) + '</td></tr>' : '') +
    '</tbody><tfoot><tr><th scope="row"><i class="pp-sw pp-bar-take"></i>Take-home pay</th><td class="num">' + col(t.take) + '</td></tr></tfoot></table></div>' +
    '<p class="stb-hint">Taxes take ' + pct(t.taxTotal / g) + ' of your pay. Paid ' + PERIODS[per] + ', each check is about ' + money(t.take / per) + '.</p>';

  // the budget lines
  const sums = {}; let total = 0;
  ROWS.forEach(r => { const m = monthly(r); sums[r.g] = (sums[r.g] || 0) + m; total += m; });
  const share = x => takeM > 0 ? pct(x / takeM) : '—';
  root.querySelectorAll('.pp-row').forEach(tr => { const r = ROWS.find(x => x.id === tr.dataset.id); if (!r) return; const m = monthly(r); tr.querySelector('[data-mo]').textContent = money(m); tr.querySelector('[data-p]').textContent = share(m); });
  GROUPS.forEach(([g]) => { const a = root.querySelector('[data-sum="' + g + '"]'), b = root.querySelector('[data-share="' + g + '"]'); if (a) a.textContent = money(sums[g] || 0); if (b) b.textContent = share(sums[g] || 0); });
  const left = takeM - total, over = left < -0.5;
  $('tot').textContent = money(total); $('totp').textContent = share(total);
  $('left-k').textContent = over ? 'Over budget each month' : 'Left each month';
  $('left').textContent = money(left); $('leftp').textContent = share(Math.abs(left));
  $('tbl').classList.toggle('is-over', over);

  // results panel
  const car = sums.car || 0, other = total - car, grossM = t.gross / 12;
  const carG = grossM > 0 ? car / grossM : 0;
  const verdict = carG <= 0.10 ? ['Good', 'stb-pill--neutral', 'Within the 10% guide.'] : carG <= 0.15 ? ['Stretch', 'stb-pill--outline', 'Over the 10% guide, under 15%.'] : ['Over', 'stb-pill--accent', 'More than 15% of your pay before taxes.'];
  const base = Math.max(takeM, total) || 1, w = x => Math.max(0, x / base * 100);
  $('results').innerHTML =
    '<div class="stb-k-row"><span class="stb-k">' + (over ? 'Over budget each month' : 'Left each month') + '</span></div>' +
    '<div class="stb-pay pp-leftbig' + (over ? ' is-over' : '') + '"><b>' + money(over ? -left : left) + '</b><span>/mo</span></div>' +
    '<p class="pp-sub">' + (over ? 'You’ve planned ' + money(total) + ' a month and take home ' + money(takeM) + '.' : pct(takeM > 0 ? left / takeM : 0, 0) + ' of your ' + money(takeM) + ' monthly take-home pay.') + '</p>' +
    '<div class="pp-split" role="img" aria-label="Car ' + money(car) + ', everything else ' + money(other) + (over ? ', over by ' + money(-left) : ', left ' + money(left)) + '"><span class="pp-s-car" style="flex:' + w(car).toFixed(3) + ' 1 0"></span><span class="pp-s-other" style="flex:' + w(other).toFixed(3) + ' 1 0"></span>' + (over ? '' : '<span class="pp-s-left" style="flex:' + w(left).toFixed(3) + ' 1 0"></span>') + '</div>' +
    (over ? '<div class="pp-overmark" style="left:' + w(takeM) + '%"><span>Take-home</span></div>' : '') +
    '<div class="stb-split-key"><span><i class="pp-s-car"></i>Car<b>' + money(car) + '</b></span><span><i class="pp-s-other"></i>Everything else<b>' + money(other) + '</b></span>' + (over ? '' : '<span><i class="pp-s-left"></i>Left<b>' + money(left) + '</b></span>') + '</div>' +
    '<dl class="stb-rows"><div class="stb-row"><dt>Take-home pay</dt><dd>' + money(takeM) + '</dd></div><div class="stb-row"><dt>Budgeted</dt><dd>' + money(total) + '</dd></div><div class="stb-row stb-row--total"><dt>' + (over ? 'Over by' : 'Left') + '</dt><dd>' + money(Math.abs(left)) + '</dd></div></dl>' +
    '<div class="stb-earn pp-carchk"><div class="stb-k-row"><span class="stb-k">Your car costs</span><span class="stb-pill ' + verdict[1] + '">' + verdict[0] + '</span></div>' +
    '<p class="stb-earn-m">' + money(car) + '<small>/mo</small></p>' +
    '<p class="pp-carline">' + pct(takeM > 0 ? car / takeM : 0, 0) + ' of your take-home pay, ' + pct(carG) + ' of your pay before taxes. ' + verdict[2] + (carG > 0.10 ? ' Spending 10% would mean ' + money(grossM * 0.10) + ' a month.' : '') + '</p></div>';
  $('pb-k').textContent = over ? 'Over budget each month' : 'Left each month';
  $('pb-v').textContent = money(Math.abs(left));
  $('phonebar').classList.toggle('is-over', over);

  // at a glance
  const items = GROUPS.map(([g, l]) => [l, sums[g] || 0, g]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  if (!over && left > 0) items.push(['Left', left, 'left']);
  const top = Math.max(takeM, ...items.map(x => x[1])) || 1;
  $('bars').innerHTML = items.length ? '<div class="pp-barlist">' + items.map(x => '<div class="pp-barrow pp-br-' + x[2] + '"><span class="pp-br-l">' + esc(x[0]) + '</span><span class="pp-br-t"><i style="width:' + (x[1] / top * 100) + '%"></i></span><span class="pp-br-v"><b>' + money(x[1]) + '</b> a month · ' + money(x[1] * 12) + ' a year</span><span class="pp-br-p">' + share(x[1]) + '</span></div>').join('') + '</div>' +
    (over ? '<p class="pp-overnote">You’ve planned ' + money(-left) + ' more each month than you take home, so the bars add up to more than 100%.</p>' : '') : '<p class="stb-sec-intro">Add a few lines to your budget to see them here.</p>';
}

// ---------- events ----------
function wire() {
  const form = $('form');
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    const s = b.closest('[data-seg]');
    if (s) { const k = s.dataset.seg; V[k] = b.dataset.v; render(); save(); return; }
    if (b.dataset.add) {
      const g = b.dataset.add, r = mkRow(g, '', 0, 'm'), at = ROWS.map(x => x.g).lastIndexOf(g);
      ROWS.splice(at < 0 ? ROWS.length : at + 1, 0, r);
      b.closest('tr').insertAdjacentHTML('beforebegin', rowHtml(r)); render(); save();
      const n = root.querySelector('tr[data-id="' + r.id + '"] .pp-name'); if (n) n.focus();
      return;
    }
    if (b.classList.contains('pp-x')) {
      const tr = b.closest('tr'), id = tr.dataset.id, i = ROWS.findIndex(x => x.id === id); if (i < 0) return;
      const next = tr.nextElementSibling && tr.nextElementSibling.classList.contains('pp-row') ? tr.nextElementSibling.querySelector('.pp-name') : tr.parentElement.querySelector('.pp-addbtn');
      ROWS.splice(i, 1); tr.remove(); render(); save(); if (next) next.focus();
      return;
    }
    if (b.id === 'pp-reset') {
      if (!confirm('Start over? This clears your pay and budget from this browser.')) return;
      V = Object.assign({}, DEF_V); ROWS = defRows(); try { localStorage.removeItem(KEY); } catch (x) {}
      Object.keys(FIELDS).forEach(fmtField); drawTable(); flash(''); render(); return;
    }
    if (b.id === 'pp-example') {
      V.pt = 'year'; V.sal = 80000; V.fs = 'single'; V.st = 'TX';
      setCar(HELLCAT); Object.keys(FIELDS).forEach(fmtField); drawTable();
      flash('Example: $80,000 a year in Texas, with an $80,000 Hellcat ($5,000 down, 7.5% for 72 months, 15 mpg). The car lines changed; the rest is yours.');
      render(); save(); return;
    }
  });
  form.addEventListener('input', e => {
    const el = e.target, tr = el.closest('tr.pp-row');
    if (tr) {
      const r = ROWS.find(x => x.id === tr.dataset.id); if (!r) return;
      if (el.classList.contains('pp-name')) { r.n = el.value.slice(0, 80); const lab = r.n || 'this line'; tr.querySelector('.pp-a').setAttribute('aria-label', 'Amount for ' + lab); tr.querySelector('select').setAttribute('aria-label', 'How often for ' + lab); tr.querySelector('.pp-x').setAttribute('aria-label', 'Remove ' + lab); }
      else if (el.classList.contains('pp-a')) r.a = Math.max(0, Math.min(1e7, num(el.value)));
      else if (el.tagName === 'SELECT') r.f = el.value;
      render(); save(); return;
    }
    const k = el.id && el.id.slice(3);
    if (k in FIELDS) { V[k] = clamp(k, num(el.value)); render(); save(); }
  });
  form.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'pp-st') { V.st = el.value; render(); save(); }
    else if (el.id === 'pp-per') { V.per = +el.value; render(); save(); }
    else if (el.closest('tr.pp-row') && el.tagName === 'SELECT') { const r = ROWS.find(x => x.id === el.closest('tr').dataset.id); if (r) { r.f = el.value; render(); save(); } }
  });
  form.addEventListener('focusout', e => {
    const el = e.target, k = el.id && el.id.slice(3);
    if (k in FIELDS) fmtField(k);
    else if (el.classList.contains('pp-a')) { const r = ROWS.find(x => x.id === el.closest('tr').dataset.id); if (r) el.value = r.a ? group(r.a) : ''; }
  });
  $('pb-go').addEventListener('click', e => { e.preventDefault(); $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
}

function mount(host) {
  if (root && root.isConnected) { if (takeHandoff()) { Object.keys(FIELDS).forEach(fmtField); drawTable(); save(); } render(); return; }
  host.innerHTML = markup();
  root = host.querySelector('#pp-root');
  load();
  const handed = takeHandoff();
  Object.keys(FIELDS).forEach(fmtField);
  drawTable(); wire(); render();
  if (handed) save();
}
// The Safe Pricing Tool calls this to hand over a car's monthly costs before opening the planner.
function handoff(car) { try { sessionStorage.setItem(HANDOFF, JSON.stringify(car)); } catch (e) {} }
window.RSPay = { mount, handoff, _math: { taxes, bracketTax, STATES, FED } };
})();
