// Parts of the site that are switched off for now.
// Weekly polls are off (30 Nov 2026) until they're reworked. While this is false, /api/polls answers
// "not found", the sitemap leaves polls out, and the site has no Polls tab, page or desk tab. Turning
// them back on takes a new site package with the poll pages put back, not just this switch.
export const POLLS_ON = false;
