// One-time content updates for a database that was filled before a change.
// db.js runs each update once, in order, and records it at meta/update-<id>.
// Every step is also safe to repeat, in case two servers start at the same moment.
import { WELCOME_OLD_LINE, WELCOME_NEW_LINE, NEWS } from './content-2026-11-14.js';

export const UPDATES = [
  {
    id: '2026-11-14-launch',
    async run(q) {
      // 1. No story is labelled "Sample post" any more.
      await q`update rs_docs set data = jsonb_set(data, '{sample}', 'false'::jsonb), updated_at = now()
              where data->>'sample' = 'true'`;
      // 2. The Welcome story stops calling the site a draft (left alone if someone has edited that line).
      await q`update rs_docs
              set data = jsonb_set(data, '{body}', to_jsonb(replace(data->>'body', ${WELCOME_OLD_LINE}::text, ${WELCOME_NEW_LINE}::text))), updated_at = now()
              where path = 'posts/welcome-to-roadstar' and strpos(coalesce(data->>'body', ''), ${WELCOME_OLD_LINE}::text) > 0`;
      // 3. This week's five news stories, published as of now, newest first, half an hour apart.
      const now = Date.now();
      for (let i = 0; i < NEWS.length; i++) {
        const t = now - i * 30 * 60 * 1000;
        const data = Object.assign({}, NEWS[i].data, { published: t, updated: t });
        await q`insert into rs_docs (path, parent, data) values (${NEWS[i].path}, 'posts', ${JSON.stringify(data)}::jsonb)
                on conflict (path) do nothing`;
      }
    },
  },
  // (A '2026-11-15-first-poll' update used to open the first weekly poll here. Polls are off for now,
  // so it's been taken out.)
  {
    id: '2026-11-30-remove-test-stories',
    async run(q) {
      // The owner asked to remove every test story and keep only the stories staff have written.
      // These are exactly the 13 stories the site was seeded with (8 samples and the 5 Nov 14 news
      // stories, published or draft). Anything a writer made in the desk has a different address and
      // is left alone.
      for (const path of TEST_STORIES) {
        await q`delete from rs_docs where path = ${path} or path like ${path + '/%'}`;
      }
    },
  },
];

export const TEST_STORIES = [
  'posts/welcome-to-roadstar', 'posts/lancia-stratos-three-titles', 'posts/ten-tenths-is-overrated',
  'posts/buyers-guide-honda-nsx', 'posts/mustang-invented-the-pony-car', 'posts/delorean-belfast-to-hollywood',
  'posts/in-praise-of-the-boring-car', 'posts/mini-sideways-idea',
  'posts/scion-returns-kei-01-mini-truck', 'posts/horse-powertrain-w40-hybrid-v8-lotus', 'posts/polestar-formula-2030-concept',
  'posts/average-new-car-price-record-october-2026', 'posts/stellantis-sells-brampton-plant-roshel',
];
