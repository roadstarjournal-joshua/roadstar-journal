// Database access for RoadStar: one Neon Postgres database, connected by Vercel (DATABASE_URL).
// Every page, story, draft, profile and score is a JSON document in rs_docs, addressed by a path
// such as posts/<slug> or desk/<writer id>/stories/<story id>, the same paths the site already uses.
import './env.js';
import { neon } from '@neondatabase/serverless';
import { SEED } from './seed.js';
import { UPDATES } from './updates.js';

let client = null;
export function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw httpError(503, 'The database isn’t connected: no DATABASE_URL setting (plain or prefixed) was found. Connect Neon to this Vercel project, then redeploy.');
    client = neon(url);
  }
  return client;
}

export const parentOf = p => p.split('/').slice(0, -1).join('/');
export const lastOf = p => p.split('/').pop();

let ready = null;
// Creates the tables on first use and loads the sample stories into an empty database once.
export function ensureSchema() {
  if (!ready) {
    ready = (async () => {
      const q = sql();
      await q`create table if not exists rs_docs (
        path text primary key,
        parent text not null,
        data jsonb not null,
        updated_at timestamptz not null default now()
      )`;
      await q`create index if not exists rs_docs_parent on rs_docs (parent)`;
      await q`create table if not exists rs_roles (
        user_id text primary key,
        role text not null,
        granted_by text,
        granted_at timestamptz not null default now()
      )`;
      await q`create table if not exists rs_subscribers (
        email text primary key,
        newsletter boolean not null default false,
        accounts boolean not null default false,
        status text not null default 'subscribed',
        first_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        consents jsonb not null default '[]'::jsonb
      )`;
      await q`alter table rs_subscribers add column if not exists games boolean not null default false`;
      // Weekly polls (api/polls.js). The poll itself is a document at polls/<id> in rs_docs.
      // voter: a scrambled form of the browser's random voting ID; ip: a scrambled form of the
      // connection's address, kept only to slow down mass voting. Neither can be turned back into either.
      await q`create table if not exists rs_poll_votes (
        poll_id text not null,
        voter text not null,
        picks jsonb not null,
        ip text,
        at timestamptz not null default now(),
        primary key (poll_id, voter)
      )`;
      await q`create index if not exists rs_poll_votes_ip on rs_poll_votes (poll_id, ip, at)`;
      await q`create table if not exists rs_poll_writeins (
        poll_id text not null,
        key text not null,
        title text not null,
        artist text not null default '',
        status text not null default 'pending',
        merged_into text,
        first_at timestamptz not null default now(),
        primary key (poll_id, key)
      )`;
      const seeded = await q`select 1 as ok from rs_docs where path = 'meta/seeded'`;
      if (!seeded.length) {
        for (const op of SEED) {
          await q`insert into rs_docs (path, parent, data) values (${op.path}, ${parentOf(op.path)}, ${JSON.stringify(op.data)}::jsonb) on conflict (path) do nothing`;
        }
        await q`insert into rs_docs (path, parent, data) values ('meta/seeded', 'meta', ${JSON.stringify({ at: Date.now(), samples: SEED.length })}::jsonb) on conflict (path) do nothing`;
      }
      // One-time content updates (updates.js), each recorded so it runs once.
      for (const u of UPDATES) {
        const mark = 'meta/update-' + u.id;
        const done = await q`select 1 as ok from rs_docs where path = ${mark}`;
        if (done.length) continue;
        await u.run(q);
        await q`insert into rs_docs (path, parent, data) values (${mark}, 'meta', ${JSON.stringify({ at: Date.now() })}::jsonb) on conflict (path) do nothing`;
      }
    })().catch(e => { ready = null; throw e; });
  }
  return ready;
}

export function httpError(status, message, code) {
  const e = new Error(message);
  e.status = status;
  if (code) e.code = code;
  return e;
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, headers)
  });
}

export function fail(e) {
  const status = e && e.status ? e.status : 500;
  if (status >= 500) console.error(e);
  return json({ error: (e && e.message) || 'Server error', code: e && e.code }, status);
}
