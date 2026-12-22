// GET /sitemap.xml (vercel.json sends it here): the list of public pages search engines should read.
// Built from the database each time, so new stories appear without any extra step.
// Only published stories are listed; drafts, scheduled stories and staff pages never are.
import { sql, ensureSchema } from './_lib/db.js';
import { pollState } from './_lib/poll-core.js';
import { POLLS_ON } from './_lib/features.js';

// Articles are off for now (21 Dec 2026, same switch as ARTICLES_ON in js/site.js): their pages send readers to the
// front page, so the sitemap leaves out the sections and stories until they come back.
const ARTICLES_ON = false;
const PAGES = ['/', ...(ARTICLES_ON ? ['/news', '/reviews', '/opinion', '/features'] : []), ...(POLLS_ON ? ['/polls'] : []),
  '/tools/safe-pricing', '/tools/car-budget', '/tools/loan-calculator', '/tools/paycheck-planner', '/games/tier-list', '/videos', '/live',
  '/sign-up', '/about', '/contact', '/terms', '/privacy', '/credits'];
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const day = ms => new Date(ms).toISOString().slice(0, 10);

export default {
  async fetch(req) {
    try {
      await ensureSchema();
      const origin = new URL(req.url).origin;
      const rows = ARTICLES_ON ? await sql()`select path, data from rs_docs where parent = 'posts'` : [];
      const now = Date.now();
      const stories = rows
        .map(r => ({ id: String(r.path).split('/').pop(), d: r.data || {} }))
        .filter(p => typeof p.d.published === 'number' && p.d.published <= now)
        .sort((a, b) => b.d.published - a.d.published);
      const urls = PAGES.map(p => '  <url><loc>' + xmlEsc(origin + p) + '</loc></url>');
      for (const p of stories) {
        urls.push('  <url><loc>' + xmlEsc(origin + '/story/' + encodeURIComponent(p.id)) + '</loc><lastmod>' +
          day(Math.max(p.d.updated || 0, p.d.published)) + '</lastmod></url>');
      }
      const polls = POLLS_ON ? await sql()`select path, data from rs_docs where parent = 'polls'` : [];
      for (const r of polls) {
        const st = pollState(r.data || {});
        if (st === 'open' || st === 'closed') urls.push('  <url><loc>' + xmlEsc(origin + '/poll/' + encodeURIComponent(String(r.path).slice(6))) + '</loc><lastmod>' + day(Math.min(Date.now(), Math.max(r.data.updated || 0, r.data.opens || 0))) + '</lastmod></url>');
      }
      const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n';
      return new Response(xml, { headers: {
        'content-type': 'application/xml; charset=utf-8',
        'cache-control': 'public, max-age=0, must-revalidate',
        'vercel-cdn-cache-control': 'max-age=600, stale-while-revalidate=3600',
      } });
    } catch (e) {
      return new Response('Sitemap unavailable', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
  },
};
