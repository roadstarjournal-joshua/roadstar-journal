# RoadStar Journal (live version)

roadstarjournal.com: news, reviews and opinion, the Automotive Safe Pricing Tool, sign-ups for updates, and the writer's desk.

This version is connected for real. Nothing is stored in the visitor's browser and there is no Test version button.

| What | Where it lives |
| --- | --- |
| Stories, drafts, profiles, scores | Your Neon database, table `rs_docs` (created automatically on first visit) |
| Staff roles | Neon, table `rs_roles`; the owner is the account made admin in Neon |
| Sign-in | Neon Auth (Better Auth), through `/api/auth` on this site |
| Photos uploaded in the desk | Your public Vercel Blob store |

The first time the site runs on an empty database, it loads the 8 sample stories so the front page isn't blank. Delete them from the writer's desk once real stories are in; they don't come back.

## Before you upload (one time)

1. **Neon, Settings, Better Auth, Domains:** add `https://roadstarjournal.com`, `https://www.roadstarjournal.com` and your project's `.vercel.app` address. Sign-in is refused from any address not listed.
2. **Same page:** set Application Name to `RoadStar`, turn on **Verify at Sign-up** with **Verification code**, and turn off **Allow Localhost**. Keep **Sign-up with Email** on until you've created your own account.
3. **Vercel, Storage:** make sure there's a **public** Blob store connected to this project. Without it, photo uploads show an error; everything else works.

## Upload

1. Unzip `roadstar-journal-live.zip`.
2. On github.com, open `roadstar-journal`, choose **Add file, Upload files**, drag in everything inside the unzipped folder, choose **Commit directly to the main branch** and click **Commit changes**. Vercel publishes it in a minute or two.
3. Delete the old test file: open `js/runtime-test.js` in GitHub, click the menu (three dots), **Delete file**, and commit. Nothing uses it any more.

## Check it's connected

Open **roadstarjournal.com/api/health**. You should see:

- `"database": { "provider": "Neon", "connected": true, ... "counts": { "posts": 8 ... } }`
- `"signIn": { "configured": true, "reachable": true }`
- `"photos": { "configured": true }`

If `signIn.configured` is false, Vercel hasn't picked up `NEON_AUTH_BASE_URL` yet: in Vercel open **Deployments**, then the menu on the latest one, then **Redeploy**.

## Staff sign-in

There's no visible staff link on the site. The **©** at the bottom of every page opens the staff sign-in page, or go straight to **roadstarjournal.com/staff**. Staff pages are kept out of search results.

New accounts are **switched off on the site**: the sign-in page has no "Create account" option and the server refuses sign-ups. The owner adds staff from **Writer's desk, Team, Add a staff account**; they confirm their email with a code the first time they sign in, and can set their own password with **Forgot your password?**

## Become the owner (first setup only)

1. In Vercel, **Settings, Environment Variables**, add `STAFF_SIGNUP` with the value `open`, then redeploy. This briefly allows "Create account".
2. Go to **roadstarjournal.com/staff**, choose **Create your account**, and confirm your email with the code that's sent.
3. In the Neon Console open **Better Auth, Users**, click the menu next to your email and choose **Make admin**.
4. Back on the site, sign out and sign in again. You're the owner: the writer's desk opens, with a **Team** tab.
5. Delete `STAFF_SIGNUP` in Vercel and redeploy. In Neon, **Settings, Better Auth**, turn off **Sign-up with Email** as well.

(Alternative to step 3: add an environment variable `OWNER_EMAIL` with your email in Vercel, then redeploy.)

## Page addresses

Pages have real addresses: `/story/<slug>`, `/news`, `/reviews`, `/opinion`, `/features`, `/tools/safe-pricing`, `/sign-up`, `/staff`, `/desk`. Old `#` links still work and move to the new address. `vercel.json` sends every address that isn't a file to the site.

## Folder

| Path | What it is |
| --- | --- |
| `index.html`, `css/`, `js/` | The site. `js/runtime-live.js` connects it to the server functions |
| `api/` | Server functions: `db` (stories and profiles), `auth` (sign-in), `me` (who's signed in), `team` (owner's staff access), `upload` (photos), `health` (connection check), `polls` (weekly polls, switched off for now), `subscribe` and `subscribers` (email sign-ups), `feed` and `sitemap`. That's 11; Vercel's free Hobby plan allows 12 per project, so add at most one more before moving to a paid plan. |
| `api/_lib/` | Shared server code: database, sign-in checks, access rules, sample stories |
| `brand/`, `news/`, `photos/` | Logos and the library photos writers can pick in the desk |
| `parked/meets/` | The Meets section, kept for later; not loaded |
| `package.json` | The two libraries Vercel installs: Neon's database driver and Vercel Blob |
| `vercel.json` | Page addresses, and `noindex` until launch |

Search engines are still told not to index the site (`noindex` in `index.html` and `vercel.json`). Remove both lines when real stories are in and you want Google to find the site.

## Google AdSense

- The AdSense code for `ca-pub-4327412662479506` is in the `<head>` of `index.html`. Every page on the site is that one file, so every page has it.
- `ads.txt` (at roadstarjournal.com/ads.txt) lists the same publisher ID, as AdSense asks.
- Visitors from Europe, the UK and Switzerland need Google's consent message: AdSense, **Privacy & messaging, European regulations**.

## Search engines

- The site is open to search engines. Staff pages (`/staff`, `/desk`, the editor, profiles) send a `noindex` header so they're never listed.
- `/sitemap.xml` (www.roadstarjournal.com/sitemap.xml) lists the public pages and every published story, built fresh from the database. Submit it once in Google Search Console.
- `robots.txt` points search engines to the sitemap and keeps them out of `/api/`.
- `/feed.xml` is an RSS feed of the latest 30 stories with their full text, for feed readers and AI assistants.

## Sign up for updates

- Readers sign up on the **Get updates** page (`/sign-up`) and in the box at the end of the front page and of every story. Each sign-up saves the email and a record of the consent wording (`api/_lib/consent.js`).
- The owner sees everyone in **Writer's desk, Sign-ups**, with **Download CSV**, Unsubscribe and Delete.
- Before sending any email: add a mailing address (a P.O. box works) to the emails, and honor unsubscribes within 10 business days.

### Get an alert for each new sign-up (optional)

Sign-ups are saved either way. To be told the moment someone signs up, set up one or both of these, then redeploy:

1. **Email (Resend).**
   - Make a free account at resend.com with **roadstarjournal@gmail.com**. Until you verify a domain, Resend only delivers to the email you signed up with, which is all an alert needs.
   - Under API Keys, create a key with sending access.
   - In Vercel, under Settings, Environment Variables, add `RESEND_API_KEY` with that key.
   - To send alerts to a different address, also add `SIGNUP_ALERT_EMAIL`. It has to be the email on the Resend account, unless you verify roadstarjournal.com in Resend and set `SIGNUP_ALERT_FROM` to an address there.
2. **Discord.**
   - In a private channel on your server, open Edit Channel, then Integrations, then Webhooks, then New Webhook, and Copy Webhook URL.
   - In Vercel, add it as `SIGNUP_DISCORD_WEBHOOK`.

Then open **Writer's desk, Sign-ups**. It says whether alerts are on and has **Send a test alert**.

## Removed for now

- **Ten Tenth's and the crossword:** removed from the site on 30 Nov 2026. Old links (`/ten-tenths`, `/crossword`) go to the front page. The old `js/game.js` is no longer used, and you can delete it from GitHub.
- **The Newsletter page and newsletter builder:** replaced by Sign up for updates. Old links (`/newsletter`, `/newsletter-builder`) go to `/sign-up`.
- **Weekly polls:** switched off on 30 Nov 2026 until they're reworked. Old links (`/polls`, `/poll/<id>`) go to the front page. See Weekly polls below.
- **The Sign in button:** hidden until reader accounts are designed. Staff still sign in at `/staff`, or from the © in the footer.
- **Test stories:** the 13 sample and test stories are deleted once, automatically, after this upload (update `2026-11-30-remove-test-stories` in `api/_lib/updates.js`). Stories written in the desk are not touched.

## Weekly polls (off for now)

Polls were switched off on 30 Nov 2026 until they're reworked. There's no Polls tab, front-page poll box, `/polls` page or desk Polls tab, old poll links go to the front page, `/api/polls` answers "not found", and the sitemap leaves polls out. The switch is `POLLS_ON` in `api/_lib/features.js`, but turning polls back on also needs a new site package with the poll pages put back. The notes below describe how polls work when they're on.

The Polls tab (`/polls`) runs one question a week. Readers pick their choices without an account, lock them in, and then see how many voters picked the exact same set, where their taste lands among everyone who voted, and the full standings. Each poll also has its own page at `/poll/<id>` for sharing, and past polls stay listed with their winners.

- **Make the next one** in the writer's desk, under Polls (editors and the owner). A new poll starts the minute the last one closes. Choose Songs to get the Spotify tools, set how many each voter picks, and paste a list of choices if that's quicker.
- **Reader suggestions** count from the moment they're made, but other readers only see them once you approve them (Results, then Reader suggestions). You can also add one to the list, merge it with a choice it duplicates, or hide it.
- **Spotify playlist:** in Results, Copy song list gives the songs ranked by votes. Paste it into a playlist converter such as TuneMyMusic or Soundiiz (text in, Spotify out), or use the Spotify search links. Then paste the playlist's link into the poll (Edit) and readers get a Listen on Spotify button.
- **One vote per browser.** The browser keeps a random voting ID; the server stores only a scrambled form of it, plus a scrambled form of the connection's address to limit any one connection to 40 votes an hour per poll. Optional setting: `POLL_SALT`, any long random text, for that scrambling (otherwise the database setting is used).
- Votes are in the `rs_poll_votes` table and suggestions in `rs_poll_writeins`; both are created automatically.

## Automotive Safe Pricing Tool

The car affordability calculator lives at `/tools/safe-pricing` (also reachable as `/safe-pricing`), in the **Tools** menu. It runs entirely in the reader's browser, so it uses no server function and no database.

- Its files are `js/safe-pricing.js` and `css/safe-pricing.css`, kept exactly as handed over. To update the tool, replace those two files with new versions.
- Shared links carry the numbers in the address, for example `/tools/safe-pricing?p=48000&d=8000&n=72`. Add `&video=1` for a clean filming view, or `&math=1` to open with all the math showing.
- The state tax table inside the tool was checked in November 2026. Re-check it once a year.

