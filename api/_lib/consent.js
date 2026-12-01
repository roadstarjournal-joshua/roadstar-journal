// The exact wording readers see on the email sign-up forms. Each sign-up stores the version, the boxes
// ticked and this wording, so there is a record of what every subscriber agreed to.
// If you change the wording, change it in js/site.js (JOIN_LISTS) too and give it a new version.
// Readers now sign up for one list, RoadStar updates. Its database column is still called "newsletter".
// The "accounts" and "games" lists are no longer offered; they stay here so older sign-ups still read correctly.
export const CONSENT_VERSION = '2026-11-30.1';
export const LISTS = {
  newsletter: 'Updates from RoadStar: news about the site, the company, and ways to get involved',
};
export const OLD_LISTS = {
  accounts: 'News about reader accounts',
  games: 'RoadStar emails about games and new stories',
};
export const CONSENT_STATEMENT = 'RoadStar Media (roadstarjournal.com, roadstarjournal@gmail.com) will email you only the updates you agreed to. You can unsubscribe at any time, and every email will include a way to do it.';
