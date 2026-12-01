// Tells the owner the moment someone signs up for updates. Two ways, both optional; with neither set,
// sign-ups are still saved and listed in the writer's desk (Sign-ups tab).
//
//   RESEND_API_KEY          A Resend API key (resend.com, free plan). Until a domain is verified in Resend,
//                           it sends from onboarding@resend.dev, which only delivers to the email address the
//                           Resend account was made with. That's all an alert to the owner needs.
//   SIGNUP_ALERT_EMAIL      Where the alert goes. Default: roadstarjournal@gmail.com (make the Resend account
//                           with this address).
//   SIGNUP_ALERT_FROM       Optional sender, once a domain is verified in Resend, e.g. RoadStar <alerts@roadstarjournal.com>
//   SIGNUP_DISCORD_WEBHOOK  A Discord channel's webhook link (channel settings, Integrations, Webhooks).
//
// An alert never holds up or blocks a sign-up: each try gives up after a few seconds.
import './env.js';

const DEFAULT_TO = 'roadstarjournal@gmail.com';
const DEFAULT_FROM = 'RoadStar sign-ups <onboarding@resend.dev>';

export function alertSetup() {
  return {
    email: !!process.env.RESEND_API_KEY,
    emailTo: process.env.RESEND_API_KEY ? (process.env.SIGNUP_ALERT_EMAIL || DEFAULT_TO) : null,
    discord: !!process.env.SIGNUP_DISCORD_WEBHOOK,
  };
}

const short = s => String(s || '').replace(/\s+/g, ' ').slice(0, 300);

export async function sendAlert({ subject, text }) {
  const out = {};
  const jobs = [];
  const key = process.env.RESEND_API_KEY;
  if (key) {
    jobs.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.SIGNUP_ALERT_FROM || DEFAULT_FROM, to: [process.env.SIGNUP_ALERT_EMAIL || DEFAULT_TO], subject, text }),
      signal: AbortSignal.timeout(4000),
    }).then(async r => { out.email = r.ok ? 'sent' : 'not sent (' + r.status + '): ' + short(await r.text().catch(() => '')); })
      .catch(e => { out.email = 'not sent: ' + short(e && e.message); }));
  }
  const hook = process.env.SIGNUP_DISCORD_WEBHOOK;
  if (hook) {
    jobs.push(fetch(hook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'RoadStar sign-ups', content: ('**' + subject + '**\n' + text).slice(0, 1900), allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(4000),
    }).then(async r => { out.discord = r.ok ? 'sent' : 'not sent (' + r.status + '): ' + short(await r.text().catch(() => '')); })
      .catch(e => { out.discord = 'not sent: ' + short(e && e.message); }));
  }
  await Promise.all(jobs);
  return out;
}

const PLACE = { 'signup-page': 'the Sign up for updates page', 'front-page': 'the front page', 'story-page': 'the end of a story' };
export function signupAlert({ email, source, page, total, origin }) {
  const when = new Date().toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' Central';
  return {
    subject: 'New RoadStar sign-up: ' + email,
    text: [
      email + ' signed up for RoadStar updates.',
      'Where: ' + (PLACE[source] || 'the site') + (page ? ' (' + origin + page + ')' : ''),
      'When: ' + when,
      'Signed up so far: ' + total,
      'Everyone who has signed up: ' + origin + '/desk/signups',
    ].join('\n'),
  };
}
