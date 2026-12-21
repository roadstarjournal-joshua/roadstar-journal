/* RoadStar videos: the Shorts and stream replays shown on roadstarjournal.com.
   This is the only file that changes in the weekly video update.

   Each week:
   1. Add new Shorts to the TOP of `shorts` (newest first). `id` is the part after youtube.com/shorts/.
      `car` is the name shown on the card, `title` is the video's YouTube title, `date` is the day it was posted.
      `series` must match a name in `series` below (add a new series there when a new kind of video starts).
   2. Add new stream replays to the TOP of `streams`. `id` is the part after youtube.com/watch?v=.
   3. Change `updated` to the day of the update.
   The home page shows the newest 6 Shorts and the newest replay. The Videos page shows them all. */
window.RS_VIDEOS = {
  updated: '2026-12-21',
  channel: 'https://www.youtube.com/@roadstarjournal',
  channelLive: 'https://www.youtube.com/@roadstarjournal/live',
  tiktok: 'https://www.tiktok.com/@roadstarjournal',
  tiktokLive: 'https://www.tiktok.com/@roadstarjournal/live',
  discord: 'https://discord.gg/UvqxCmQpdr',

  series: {
    afford: {
      name: 'How much should you make?',
      about: 'One car at a time: the payment, the running costs, and the pay it takes to own it comfortably.',
      tool: { label: 'Run your own numbers', href: '#tools-safe-pricing' }
    }
  },

  shorts: [
    { id: '290pFrhZ5Ok', date: '2026-12-21', series: 'afford', car: 'McLaren C12', title: 'How much should you make each year to comfortably afford a McLaren C12?' },
    { id: 'cBBxmd9FNEE', date: '2026-12-20', series: 'afford', car: '2026 Ford F-250 King Ranch', title: 'How much should you be making each year to afford a 2026 King Ranch Edition!' },
    { id: 'jK1eia_xwNM', date: '2026-12-20', series: 'afford', car: '2026 Cadillac CT5-V Blackwing', title: 'How much should you make to afford the 2026 CTSV Blackwing?' },
    { id: '_SkJzxG3mL0', date: '2026-12-20', series: 'afford', car: 'BMW X6 M', title: 'How much should you be making to comfortably afford the new BMW X6M?' },
    { id: 'A2gcRs-FTno', date: '2026-12-19', series: 'afford', car: 'C7 Corvette ZR1, manual', title: 'How much should you be making to comfortably afford the manual C7 ZR1??' },
    { id: 'rne2YV0V0ys', date: '2026-12-19', series: 'afford', car: '2026 GMC Sierra 2500HD Denali Ultimate', title: 'How much should I make each year to afford the brand new 2026 Denali 2500HD Ultimate???' },
    { id: '3qROL-Lz_IA', date: '2026-12-19', series: 'afford', car: 'C7 Corvette Z06', title: 'How much should you be making to comfortably afford a C7 Z06??' },
    { id: 'VplNU8eadz8', date: '2026-12-18', series: 'afford', car: '2024 Corvette Z06 3LZ', title: 'How much should you be making to comfortably afford a 2024 C8Z06 3LZ?' }
  ],

  streams: [
    { id: 'PTB-reV9z-U', date: '2026-12-20', length: '44:33', title: 'Dream Car Stream! Tell me your dream car and let’s talk about it' }
  ]
};
