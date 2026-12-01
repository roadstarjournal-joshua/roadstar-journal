// The first weekly poll. updates.js adds it once; after that, polls are made in the writer's desk.
// It opens when the update runs and closes on the following Sunday at 11:59 p.m. Central time
// (at least five days later, so it gets a full run).

export const FIRST_POLL_ID = 'drive-fast-songs';

const SONGS = [
  ['Highway Star', 'Deep Purple'],
  ['Radar Love', 'Golden Earring'],
  ['Born to Be Wild', 'Steppenwolf'],
  ['Kickstart My Heart', 'Mötley Crüe'],
  ['Highway to Hell', 'AC/DC'],
  ['Danger Zone', 'Kenny Loggins'],
  ['Gas Gas Gas', 'Manuel'],
  ['Running in the 90’s', 'Max Coveri'],
  ['Tokyo Drift (Fast & Furious)', 'Teriyaki Boyz'],
  ['Ridin’', 'Chamillionaire feat. Krayzie Bone'],
  ['Don’t Stop Me Now', 'Queen'],
  ['Fuel', 'Metallica'],
  ['Nightcall', 'Kavinsky'],
  ['Riders on the Storm (Fredwreck Remix)', 'Snoop Dogg & The Doors'],
  ['Shut Up and Drive', 'Rihanna'],
  ['Life Is a Highway', 'Tom Cochrane'],
];

// Minutes the given time zone is ahead of UTC at that moment.
function tzOffset(ms, tz) {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; });
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ms) / 60000);
}
export function nextSundayClose(now, tz) {
  tz = tz || 'America/Chicago';
  const local = new Date(now + tzOffset(now, tz) * 60000);
  let wall = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 23, 59, 0);
  let add = (7 - new Date(wall).getUTCDay()) % 7; if (add < 5) add += 7;
  wall += add * 864e5;
  let utc = wall - tzOffset(wall, tz) * 60000;
  utc = wall - tzOffset(utc, tz) * 60000;
  return utc;
}

export function firstPoll(now) {
  return {
    title: 'Pick the three songs you drive fast to',
    dek: 'The windows are down and the road is empty. Which three songs are on? Pick yours, then see how many drivers picked the same three.',
    kind: 'songs', pick: 3, writeins: true,
    options: SONGS.map(([title, artist], i) => ({ id: 'o' + (i + 1), title, artist })),
    opens: now, closes: nextSundayClose(now), status: 'ready', playlistUrl: '',
    created: now, updated: now,
  };
}
