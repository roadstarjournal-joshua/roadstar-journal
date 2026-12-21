// GET /api/live: is RoadStar live on TikTok or YouTube right now? (21 Dec 2026)
// The home page, the Live page and the Videos & Live menu ask about once a minute and show a
// "Live now" button while either one is live. No keys or accounts are needed:
//   TikTok:  TikTok's public live-room status for @roadstarjournal (status 2 means live, 4 means offline).
//   YouTube: the channel's /live address points at a watch page with "isLiveNow":true while streaming.
// Vercel caches each answer for a minute, so TikTok and YouTube see about one check a minute in all,
// however many people have the site open. If a check fails, that side answers live: null and the site
// shows nothing extra. Nothing about visitors is sent to TikTok or YouTube.
const TIKTOK_USER = 'roadstarjournal';
const YOUTUBE_HANDLE = 'roadstarjournal';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const HEAD = { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' };

async function get(url, headers, ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { headers, signal: c.signal, redirect: 'follow' }); } finally { clearTimeout(t); }
}

function tiktokFrom(data) {
  const room = data && data.liveRoom, user = data && data.user;
  const st = (room && room.status) || (user && user.status);
  if (!st) return null;
  return { live: st === 2, title: st === 2 && room && room.title ? String(room.title).slice(0, 120) : '' };
}

async function tiktok() {
  try {
    const r = await get('https://www.tiktok.com/api-live/user/room/?aid=1988&sourceType=54&uniqueId=' + TIKTOK_USER,
      Object.assign({ accept: 'application/json', referer: 'https://www.tiktok.com/' }, HEAD), 4000);
    if (r.ok) { const j = await r.json(); const out = tiktokFrom(j && j.data); if (out) return out; }
  } catch (e) { /* try the page instead */ }
  try {
    const r = await get('https://www.tiktok.com/@' + TIKTOK_USER + '/live', HEAD, 5000);
    if (r.ok) {
      const html = await r.text();
      const m = html.match(/<script id="SIGI_STATE"[^>]*>([\s\S]*?)<\/script>/);
      if (m) { const j = JSON.parse(m[1]); const out = tiktokFrom(j && j.LiveRoom && j.LiveRoom.liveRoomUserInfo); if (out) return out; }
    }
  } catch (e) { /* unknown */ }
  return { live: null, title: '' };
}

async function youtube() {
  try {
    const r = await get('https://www.youtube.com/@' + YOUTUBE_HANDLE + '/live', Object.assign({ cookie: 'CONSENT=YES+1' }, HEAD), 5000);
    if (!r.ok) return { live: null, url: '' };
    const html = await r.text();
    const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || '';
    const id = (canonical.match(/[?&]v=([\w-]{11})/) || [])[1];
    if (!id) return { live: false, url: '' }; // not live: /live shows the channel page
    const live = /"isLiveNow":true/.test(html);
    return { live, url: live ? 'https://www.youtube.com/watch?v=' + id : '' };
  } catch (e) {
    return { live: null, url: '' };
  }
}

export default {
  async fetch() {
    const [tt, yt] = await Promise.all([tiktok(), youtube()]);
    const body = {
      checkedAt: new Date().toISOString(),
      live: tt.live === true || yt.live === true,
      tiktok: { live: tt.live, title: tt.title, url: 'https://www.tiktok.com/@' + TIKTOK_USER + '/live' },
      youtube: { live: yt.live, url: yt.url || 'https://www.youtube.com/@' + YOUTUBE_HANDLE + '/live' }
    };
    return new Response(JSON.stringify(body), { headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      'vercel-cdn-cache-control': 'max-age=60, stale-while-revalidate=120',
    } });
  },
};
