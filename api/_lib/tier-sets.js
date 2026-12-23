// Daily Tier List: the sets. Server-only (files in api/_lib are not served to readers),
// so future sets and RoadStar's own picks stay hidden until their day.
//
// How to add a day: copy a set below, give it the next date (YYYY-MM-DD, US Central),
// a theme, 15 cars (the rule from 24 Dec 2026 on) and RoadStar's own list (rs). Upload this one file.
//
// Car fields: id (short, lowercase, unique and reused for the same car in later sets,
// so its past results carry over), n (full name), s (short name for the card),
// y (years), f (one fast fact), img (photo path or full https address), by and lic (photo credit).
// Cars added on 23 Dec 2026 (to bring the 24th–28th to 15) load their photos straight from Wikimedia Commons.
//
// If a day has no set, nothing is served for that day and the page says the next list is coming.

export const SETS = [
  {
    date: '', // empty = practice set (shown before launch, never scored)
    theme: '90s JDM icons',
    hint: 'Hot hatches',
    cars: [
      { id: 'toyota-supra-a80', n: 'Toyota Supra (A80)', s: 'Supra A80', y: '1993–2002', f: 'Twin-turbo 2JZ-GTE straight-six.', img: '/photos/tier/supra.jpg', by: 'User3204', lic: 'CC BY 3.0' },
      { id: 'mazda-rx7-fd', n: 'Mazda RX-7 (FD)', s: 'RX-7 FD', y: '1992–2002', f: 'Sequential twin-turbo 13B rotary.', img: '/photos/tier/rx7.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC0' },
      { id: 'nissan-skyline-gtr-r34', n: 'Nissan Skyline GT-R (R34)', s: 'Skyline GT-R R34', y: '1999–2002', f: 'RB26 twin-turbo six and ATTESA all-wheel drive.', img: '/photos/tier/r34.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC0' },
      { id: 'honda-nsx-na1', n: 'Honda NSX (NA1)', s: 'NSX NA1', y: '1990–2005', f: 'An all-aluminum body, a first for a production car.', img: '/photos/tier/nsx.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC0' },
      { id: 'mitsubishi-3000gt-vr4', n: 'Mitsubishi 3000GT VR-4', s: '3000GT VR-4', y: '1990–1999', f: 'All-wheel drive and all-wheel steering.', img: '/photos/tier/vr4.jpg', by: 'Falcon Photography', lic: 'CC BY-SA 2.0' },
      { id: 'subaru-impreza-sti-gc8', n: 'Subaru Impreza WRX STI (GC8)', s: 'Impreza STI GC8', y: '1994–2000', f: 'Turbo flat-four built for rally homologation.', img: '/photos/tier/sti.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC BY-SA 4.0' },
      { id: 'mitsubishi-evo-vi', n: 'Mitsubishi Lancer Evolution VI', s: 'Lancer Evo VI', y: '1999–2000', f: 'The Tommi Mäkinen Edition marks his fourth WRC title.', img: '/photos/tier/evo.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'honda-integra-type-r-dc2', n: 'Honda Integra Type R (DC2)', s: 'Integra Type R', y: '1995–2001', f: 'Hand-finished VTEC four that revs past 8,000 rpm.', img: '/photos/tier/itr.jpg', by: 'TTTNIS', lic: 'public domain' },
      { id: 'nissan-silvia-s15', n: 'Nissan Silvia (S15)', s: 'Silvia S15', y: '1999–2002', f: 'The last Silvia ever made.', img: '/photos/tier/s15.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC0' },
      { id: 'toyota-mr2-sw20', n: 'Toyota MR2 (SW20)', s: 'MR2 SW20', y: '1989–1999', f: 'Mid-engine, with a turbo version in Japan and the US.', img: '/photos/tier/mr2.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC0' },
      { id: 'mazda-mx5-na', n: 'Mazda MX-5 Miata (NA)', s: 'MX-5 NA', y: '1989–1997', f: 'Pop-up headlights and under 1,000 kg.', img: '/photos/tier/mx5.jpg', by: 'Ondroeu', lic: 'CC BY-SA 4.0' },
      { id: 'autozam-az1', n: 'Autozam AZ-1', s: 'AZ-1', y: '1992–1994', f: 'A gullwing-door kei car. About 4,400 were built.', img: '/photos/tier/az1.jpg', by: 'Tokumeigakarinoaoshima', lic: 'CC0' }
    ],
    // RoadStar's own list (placeholder picks: change them to yours before this set goes live)
    rs: { 'toyota-supra-a80': 'S', 'mazda-rx7-fd': 'S', 'nissan-skyline-gtr-r34': 'A', 'honda-nsx-na1': 'S', 'mitsubishi-3000gt-vr4': 'B', 'subaru-impreza-sti-gc8': 'A', 'mitsubishi-evo-vi': 'A', 'honda-integra-type-r-dc2': 'A', 'nissan-silvia-s15': 'B', 'toyota-mr2-sw20': 'B', 'mazda-mx5-na': 'A', 'autozam-az1': 'S' }
  },
  {
    date: '2026-12-22',
    theme: 'Hot hatches',
    hint: '’80s and ’90s poster supercars',
    cars: [
      { id: 'vw-golf-gti-mk1', n: 'Volkswagen Golf GTI (Mk1)', s: 'Golf GTI Mk1', y: '1976–1983', f: 'The car that made “GTI” a household name.', img: '/photos/tier/golf-gti-mk1.jpg', by: 'Txemari (Navarra)', lic: 'CC BY-SA 4.0' },
      { id: 'renault-5-turbo', n: 'Renault 5 Turbo', s: 'R5 Turbo', y: '1980–1986', f: 'Mid-engined, with the turbo four where the back seats would be.', img: '/photos/tier/r5-turbo.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'renault-clio-v6', n: 'Renault Clio V6', s: 'Clio V6', y: '2001–2005', f: 'A 3.0 V6 mounted behind the front seats of a supermini.', img: '/photos/tier/clio-v6.jpg', by: 'Brian Snelson', lic: 'CC BY 2.0' },
      { id: 'toyota-gr-yaris', n: 'Toyota GR Yaris', s: 'GR Yaris', y: 'from 2020', f: 'A turbo three-cylinder and all-wheel drive, built for rally homologation.', img: '/photos/tier/gr-yaris.jpg', by: 'M 93', lic: 'CC BY-SA 3.0 de' },
      { id: 'ford-escort-rs-cosworth', n: 'Ford Escort RS Cosworth', s: 'Escort Cosworth', y: '1992–1996', f: 'Built on Sierra Cosworth all-wheel-drive running gear for rallying.', img: '/photos/tier/escort-cosworth.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'mini-cooper-classic', n: 'Mini Cooper (classic)', s: 'Mini Cooper', y: '1961–1971', f: 'A Mini Cooper S won the 1964 Monte Carlo Rally.', img: '/photos/tier/mini-cooper.jpg', by: 'Calreyn88', lic: 'CC BY-SA 4.0' },
      { id: 'honda-civic-type-r-fl5', n: 'Honda Civic Type R (FL5)', s: 'Civic Type R FL5', y: 'from 2022', f: 'A 2.0 turbo four with about 315 hp, all to the front wheels.', img: '/photos/tier/civic-type-r-fl5.jpg', by: 'MercurySable99', lic: 'CC BY-SA 4.0' },
      { id: 'renault-megane-rs-trophy', n: 'Renault Mégane R.S. 300 Trophy', s: 'Mégane RS Trophy', y: '2018–2023', f: 'Four-wheel steering helps it turn in.', img: '/photos/tier/megane-rs.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'peugeot-205-gti', n: 'Peugeot 205 GTI', s: '205 GTI', y: '1984–1994', f: 'Sold with 1.6 or 1.9 litre engines.', img: '/photos/tier/205-gti.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'ford-focus-rs-mk2', n: 'Ford Focus RS (Mk2)', s: 'Focus RS Mk2', y: '2009–2010', f: 'A five-cylinder turbo with about 300 hp, all to the front wheels.', img: '/photos/tier/focus-rs-mk2.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'lancia-delta-integrale', n: 'Lancia Delta HF Integrale', s: 'Delta Integrale', y: '1987–1994', f: 'Lancia won six World Rally makers’ titles in a row with the Delta.', img: '/photos/tier/delta-integrale.jpg', by: 'Thesupermat', lic: 'CC BY-SA 4.0' },
      { id: 'hyundai-i30-n', n: 'Hyundai i30 N', s: 'i30 N', y: 'from 2017', f: 'Developed under former BMW M chief Albert Biermann.', img: '/photos/tier/i30-n.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'vw-golf-gti-mk1': 'S', 'renault-5-turbo': 'S', 'renault-clio-v6': 'A', 'toyota-gr-yaris': 'S', 'ford-escort-rs-cosworth': 'A', 'mini-cooper-classic': 'A', 'honda-civic-type-r-fl5': 'A', 'renault-megane-rs-trophy': 'B', 'peugeot-205-gti': 'S', 'ford-focus-rs-mk2': 'B', 'lancia-delta-integrale': 'S', 'hyundai-i30-n': 'B' }
  },
  {
    date: '2026-12-23',
    theme: '’80s and ’90s poster supercars',
    hint: 'Classic American muscle',
    cars: [
      { id: 'lamborghini-countach', n: 'Lamborghini Countach', s: 'Countach', y: '1974–1990', f: 'Its scissor doors became a Lamborghini trademark.', img: '/photos/tier/countach.jpg', by: 'Brian Snelson', lic: 'CC BY 2.0' },
      { id: 'ferrari-testarossa', n: 'Ferrari Testarossa', s: 'Testarossa', y: '1984–1991', f: 'Named for the red cam covers on its flat-12.', img: '/photos/tier/testarossa.jpg', by: 'Alexander Migl', lic: 'CC BY-SA 4.0' },
      { id: 'ferrari-f40', n: 'Ferrari F40', s: 'F40', y: '1987–1992', f: 'Built for Ferrari’s 40th anniversary.', img: '/photos/tier/f40.jpg', by: 'Will Ainsworth', lic: 'CC BY-SA 3.0' },
      { id: 'porsche-959', n: 'Porsche 959', s: '959', y: '1986–1993', f: 'Twin-turbo flat-six and computer-controlled all-wheel drive.', img: '/photos/tier/959.jpg', by: 'M 93', lic: 'CC BY-SA 3.0 de' },
      { id: 'lamborghini-diablo', n: 'Lamborghini Diablo', s: 'Diablo', y: '1990–2001', f: 'Named after a famous fighting bull.', img: '/photos/tier/diablo.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'mclaren-f1', n: 'McLaren F1', s: 'McLaren F1', y: '1992–1998', f: 'The driver sits in the middle, with a passenger on each side.', img: '/photos/tier/mclaren-f1.jpg', by: 'Chelsea Jay', lic: 'CC BY-SA 4.0' },
      { id: 'bugatti-eb110', n: 'Bugatti EB110', s: 'EB110', y: '1991–1995', f: 'A quad-turbo V12 with all-wheel drive.', img: '/photos/tier/eb110.jpg', by: 'Mr.choppers', lic: 'CC BY-SA 3.0' },
      { id: 'jaguar-xj220', n: 'Jaguar XJ220', s: 'XJ220', y: '1992–1994', f: 'Shown as a V12 concept, but built with a twin-turbo V6.', img: '/photos/tier/xj220.jpg', by: 'Brian Snelson', lic: 'CC BY 2.0' },
      { id: 'vector-w8', n: 'Vector W8', s: 'Vector W8', y: '1989–1993', f: 'An American supercar built in very small numbers in California.', img: '/photos/tier/vector-w8.jpg', by: 'Karrmann', lic: 'CC BY-SA 3.0' },
      { id: 'ferrari-f50', n: 'Ferrari F50', s: 'F50', y: '1995–1997', f: 'Only 349 were built.', img: '/photos/tier/f50.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'cizeta-v16t', n: 'Cizeta-Moroder V16T', s: 'Cizeta V16T', y: '1991–1995', f: 'Powered by a V16 mounted sideways behind the seats.', img: '/photos/tier/cizeta.jpg', by: 'Craig Howell', lic: 'CC BY 2.0' },
      { id: 'ferrari-288-gto', n: 'Ferrari 288 GTO', s: '288 GTO', y: '1984–1987', f: 'Built for Group B racing it never entered.', img: '/photos/tier/288gto.jpg', by: 'GTHO', lic: 'CC BY-SA 4.0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'lamborghini-countach': 'S', 'ferrari-testarossa': 'A', 'ferrari-f40': 'S', 'porsche-959': 'S', 'lamborghini-diablo': 'A', 'mclaren-f1': 'S', 'bugatti-eb110': 'A', 'jaguar-xj220': 'B', 'vector-w8': 'B', 'ferrari-f50': 'A', 'cizeta-v16t': 'C', 'ferrari-288-gto': 'A' }
  },
  {
    date: '2026-12-24',
    theme: 'Classic American muscle',
    hint: 'Pickup trucks',
    cars: [
      { id: 'plymouth-road-runner', n: 'Plymouth Road Runner', s: 'Road Runner', y: '1968–1980', f: 'Plymouth paid to use the cartoon name and a “beep beep” horn.', img: '/photos/tier/road-runner.jpg', by: 'Ermell', lic: 'CC BY-SA 4.0' },
      { id: 'plymouth-superbird', n: 'Plymouth Superbird', s: 'Superbird', y: '1970', f: 'Its pointed nose and tall wing were built for NASCAR.', img: '/photos/tier/superbird.jpg', by: 'BUTTON74', lic: 'CC BY-SA 4.0' },
      { id: 'chevrolet-chevelle-ss', n: 'Chevrolet Chevelle SS', s: 'Chevelle SS', y: '1964–1973', f: 'The 1970 SS 454 LS6 was rated at 450 hp.', img: '/photos/tier/chevelle.jpg', by: 'MercurySable99', lic: 'CC BY-SA 4.0' },
      { id: 'pontiac-trans-am-2g', n: 'Pontiac Firebird Trans Am (2nd gen)', s: 'Trans Am', y: '1970–1981', f: 'The big “screaming chicken” hood decal arrived in 1973.', img: '/photos/tier/trans-am.jpg', by: 'americancar', lic: 'public domain' },
      { id: 'amc-amx', n: 'AMC AMX', s: 'AMX', y: '1968–1970', f: 'A two-seat muscle car from American Motors.', img: '/photos/tier/amx.jpg', by: 'MercurySable99', lic: 'CC BY-SA 4.0' },
      { id: 'plymouth-cuda', n: 'Plymouth ’Cuda', s: '’Cuda', y: '1970–1974', f: 'The 426 Hemi was its top engine.', img: '/photos/tier/cuda.jpg', by: 'Greg Gjerdingen', lic: 'CC BY 2.0' },
      { id: 'ford-torino-talladega', n: 'Ford Torino Talladega', s: 'Torino Talladega', y: '1969', f: 'Built so Ford could race its longer, smoother nose in NASCAR.', img: '/photos/tier/talladega.jpg', by: 'Carl Sharp', lic: 'CC BY-SA 3.0' },
      { id: 'dodge-charger-daytona', n: 'Dodge Charger Daytona', s: 'Charger Daytona', y: '1969', f: 'The first NASCAR car officially timed at over 200 mph.', img: '/photos/tier/daytona.jpg', by: 'Sicnag', lic: 'CC BY 2.0' },
      { id: 'oldsmobile-442', n: 'Oldsmobile 442', s: 'Olds 442', y: '1964–1980', f: 'The name first stood for four-barrel carb, four-speed and dual exhaust.', img: '/photos/tier/442.jpg', by: 'dave_7', lic: 'CC BY-SA 2.0' },
      { id: 'shelby-gt350', n: 'Shelby Mustang GT350', s: 'Shelby GT350', y: '1965–1970', f: 'Carroll Shelby’s tuned Mustang, built for SCCA racing.', img: '/photos/tier/gt350.jpg', by: 'Sicnag', lic: 'CC BY 2.0' },
      { id: 'ford-mustang-boss-429', n: 'Ford Mustang Boss 429', s: 'Boss 429', y: '1969–1970', f: 'Built so Ford could race its 429 engine in NASCAR.', img: '/photos/tier/boss429.jpg', by: 'CJ DUB', lic: 'CC BY-SA 2.0 ca' },
      { id: 'chevrolet-camaro-1g', n: 'Chevrolet Camaro (1st gen)', s: 'Camaro 1st gen', y: '1967–1969', f: 'Chevrolet’s answer to the Ford Mustang.', img: '/photos/tier/camaro.jpg', by: 'Sicnag', lic: 'CC BY 2.0' },
      { id: 'pontiac-gto', n: 'Pontiac GTO', s: 'GTO', y: '1964–1974', f: 'Often called the first muscle car: a big 389 V8 in a mid-size Tempest.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/1969_Pontiac_GTO_hardtop_coupe%2C_front_left%2C_07-19-2025.jpg/960px-1969_Pontiac_GTO_hardtop_coupe%2C_front_left%2C_07-19-2025.jpg', by: 'MercurySable99', lic: 'CC BY-SA 4.0' },
      { id: 'dodge-challenger-rt-1g', n: 'Dodge Challenger R/T', s: 'Challenger R/T', y: '1970–1974', f: 'Offered with the 426 Hemi V8 in 1970 and 1971.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/1970_Dodge_Challenger_R_T.jpg/960px-1970_Dodge_Challenger_R_T.jpg', by: 'Calreyn88', lic: 'CC BY-SA 4.0' },
      { id: 'buick-gsx', n: 'Buick GSX', s: 'GSX', y: '1970–1972', f: 'Its 455 V8 was rated at 510 lb-ft of torque, a record that stood for decades.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Buick_GSX_1970_%287475488714%29.jpg/960px-Buick_GSX_1970_%287475488714%29.jpg', by: 'nakhon100', lic: 'CC BY 2.0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'plymouth-road-runner': 'A', 'plymouth-superbird': 'S', 'chevrolet-chevelle-ss': 'S', 'pontiac-trans-am-2g': 'A', 'amc-amx': 'B', 'plymouth-cuda': 'S', 'ford-torino-talladega': 'C', 'dodge-charger-daytona': 'S', 'oldsmobile-442': 'B', 'shelby-gt350': 'S', 'ford-mustang-boss-429': 'A', 'chevrolet-camaro-1g': 'A', 'pontiac-gto': 'A', 'dodge-challenger-rt-1g': 'S', 'buick-gsx': 'B' }
  },
  {
    date: '2026-12-25',
    theme: 'Pickup trucks',
    hint: 'Rally legends',
    cars: [
      { id: 'chevrolet-el-camino', n: 'Chevrolet El Camino SS', s: 'El Camino SS', y: '1959–1987', f: 'Half car, half pickup, on Chevelle underpinnings from 1964.', img: '/photos/tier/el-camino.jpg', by: 'Kevauto', lic: 'CC BY-SA 4.0' },
      { id: 'gmc-syclone', n: 'GMC Syclone', s: 'Syclone', y: '1991', f: 'A turbo V6 and all-wheel drive made it quicker than many sports cars.', img: '/photos/tier/syclone.jpg', by: 'Willyson', lic: 'public domain' },
      { id: 'rivian-r1t', n: 'Rivian R1T', s: 'R1T', y: 'from 2021', f: 'Its storage “gear tunnel” runs across the truck behind the cab.', img: '/photos/tier/r1t.jpg', by: 'Kevauto', lic: 'CC BY-SA 4.0' },
      { id: 'toyota-hilux', n: 'Toyota Hilux', s: 'Hilux', y: 'from 1968', f: 'Famous around the world for being hard to kill.', img: '/photos/tier/hilux.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'subaru-brat', n: 'Subaru BRAT', s: 'BRAT', y: '1978–1994', f: 'Rear-facing seats in the bed helped it dodge a US tariff on light trucks.', img: '/photos/tier/brat.jpg', by: 'Sicnag', lic: 'CC BY 2.0' },
      { id: 'ram-1500-trx', n: 'Ram 1500 TRX', s: 'Ram TRX', y: '2021–2024', f: 'A supercharged 6.2-litre V8 with 702 hp.', img: '/photos/tier/trx.jpg', by: 'Carlito714', lic: 'CC BY-SA 4.0' },
      { id: 'honda-ridgeline', n: 'Honda Ridgeline', s: 'Ridgeline', y: 'from 2006', f: 'Its bed has a lockable trunk under the floor.', img: '/photos/tier/ridgeline.jpg', by: 'Elise240SX', lic: 'CC BY-SA 4.0' },
      { id: 'toyota-tacoma', n: 'Toyota Tacoma', s: 'Tacoma', y: 'from 1995', f: 'Toyota’s mid-size pickup in North America since 1995.', img: '/photos/tier/tacoma.jpg', by: 'Alexander-93', lic: 'CC BY-SA 4.0' },
      { id: 'datsun-720', n: 'Datsun 720 Pickup', s: 'Datsun 720', y: '1979–1986', f: 'Small Datsun trucks helped make compact pickups popular in the US.', img: '/photos/tier/datsun.jpg', by: 'Lee Mills', lic: 'CC BY-SA 3.0' },
      { id: 'tesla-cybertruck', n: 'Tesla Cybertruck', s: 'Cybertruck', y: 'from 2023', f: 'A stainless-steel body with no paint.', img: '/photos/tier/cybertruck.jpg', by: 'Mr.choppers', lic: 'CC BY-SA 3.0' },
      { id: 'dodge-ram-srt10', n: 'Dodge Ram SRT-10', s: 'Ram SRT-10', y: '2004–2006', f: 'Powered by the Viper’s 8.3-litre V10.', img: '/photos/tier/ram-srt10.jpg', by: 'Steve', lic: 'CC BY 2.0' },
      { id: 'ford-f150-lightning', n: 'Ford F-150 Lightning', s: 'F-150 Lightning', y: '2022–2025', f: 'An electric F-150 that can power a house during an outage.', img: '/photos/tier/lightning.jpg', by: 'Elise240SX', lic: 'CC BY-SA 4.0' },
      { id: 'chevrolet-c10-3g', n: 'Chevrolet C10 (1967–1972)', s: 'C10', y: '1967–1972', f: 'Chevy called this generation the “Action Line.”', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/1970_Chevrolet_C10_Pickup_%28cropped%29.jpg/960px-1970_Chevrolet_C10_Pickup_%28cropped%29.jpg', by: 'Sicnag', lic: 'CC BY 2.0' },
      { id: 'ford-f150-svt-raptor', n: 'Ford F-150 SVT Raptor', s: 'SVT Raptor', y: '2010–2014', f: 'Built for desert running, with long-travel Fox Racing shocks.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/2013_Ford_F-150_Raptor_SVT_Roush.jpg/960px-2013_Ford_F-150_Raptor_SVT_Roush.jpg', by: 'Calreyn88', lic: 'CC BY-SA 4.0' },
      { id: 'honda-acty-truck', n: 'Honda Acty Truck', s: 'Acty', y: '1977–2021', f: 'A Japanese kei truck with its tiny engine under the bed, ahead of the rear wheels.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Honda_Acty_Truck_HA9.jpg/960px-Honda_Acty_Truck_HA9.jpg', by: 'TTTNIS', lic: 'CC0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'chevrolet-el-camino': 'A', 'gmc-syclone': 'S', 'rivian-r1t': 'B', 'toyota-hilux': 'A', 'subaru-brat': 'B', 'ram-1500-trx': 'A', 'honda-ridgeline': 'C', 'toyota-tacoma': 'B', 'datsun-720': 'B', 'tesla-cybertruck': 'D', 'dodge-ram-srt10': 'A', 'ford-f150-lightning': 'C', 'chevrolet-c10-3g': 'S', 'ford-f150-svt-raptor': 'A', 'honda-acty-truck': 'B' }
  },
  {
    date: '2026-12-26',
    theme: 'Rally legends',
    hint: '4x4 icons',
    cars: [
      { id: 'lancia-stratos', n: 'Lancia Stratos', s: 'Stratos', y: '1973–1978', f: 'Designed from scratch to win rallies, and won three world titles.', img: '/photos/tier/stratos.jpg', by: 'Mr.choppers', lic: 'CC BY-SA 3.0' },
      { id: 'audi-quattro', n: 'Audi Quattro', s: 'Quattro', y: '1980–1991', f: 'Brought all-wheel drive to the World Rally Championship.', img: '/photos/tier/quattro.jpg', by: 'Calreyn88', lic: 'CC0' },
      { id: 'lancia-037', n: 'Lancia 037', s: 'Lancia 037', y: '1982–1984', f: 'The last rear-wheel-drive car to win the WRC makers’ title.', img: '/photos/tier/rally-037.jpg', by: 'Brian Snelson', lic: 'CC BY 2.0' },
      { id: 'ford-rs200', n: 'Ford RS200', s: 'RS200', y: '1984–1986', f: 'Built for Group B, which was banned soon after.', img: '/photos/tier/rs200.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'toyota-celica-gt4-st185', n: 'Toyota Celica GT-Four (ST185)', s: 'Celica GT-Four', y: '1989–1993', f: 'Carlos Sainz and Juha Kankkunen won world titles in GT-Four Celicas.', img: '/photos/tier/celica-gt4.jpg', by: 'Celica21gtfour', lic: 'CC BY-SA 3.0' },
      { id: 'citroen-bx-4tc', n: 'Citroën BX 4TC', s: 'BX 4TC', y: '1985–1986', f: 'Only about 200 road cars were built for Group B.', img: '/photos/tier/bx4tc.jpg', by: 'Dedeuche (crop by Aurélien.V)', lic: 'CC BY-SA 3.0' },
      { id: 'lancia-delta-s4', n: 'Lancia Delta S4', s: 'Delta S4', y: '1985–1986', f: 'Supercharged and turbocharged at the same time.', img: '/photos/tier/delta-s4.jpg', by: 'Thesupermat', lic: 'CC BY-SA 4.0' },
      { id: 'ford-escort-rs2000-mk1', n: 'Ford Escort RS2000 (Mk1)', s: 'Escort RS2000', y: '1973–1975', f: 'Rally Escorts won the RAC Rally year after year in the 1970s.', img: '/photos/tier/escort-rs2000.jpg', by: 'Brian Snelson', lic: 'CC BY 2.0' },
      { id: 'alpine-a110', n: 'Alpine A110', s: 'Alpine A110', y: '1961–1977', f: 'Won the first World Rally Championship for makes, in 1973.', img: '/photos/tier/alpine-a110.jpg', by: 'Lothar Spurzem', lic: 'CC BY-SA 2.0 de' },
      { id: 'saab-96', n: 'Saab 96', s: 'Saab 96', y: '1960–1980', f: 'Erik Carlsson won the Monte Carlo Rally in one twice.', img: '/photos/tier/saab96.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'mitsubishi-galant-vr4', n: 'Mitsubishi Galant VR-4', s: 'Galant VR-4', y: '1987–1992', f: 'Mitsubishi’s all-wheel-drive rally car before the Lancer Evolution.', img: '/photos/tier/galant-vr4.jpg', by: 'Ypy31', lic: 'public domain' },
      { id: 'peugeot-205-t16', n: 'Peugeot 205 Turbo 16', s: '205 T16', y: '1984–1986', f: 'Won the World Rally Championship in 1985 and 1986.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/Peugeot_205_Turbo_16_1X7A6557.jpg/960px-Peugeot_205_Turbo_16_1X7A6557.jpg', by: 'Alexander Migl', lic: 'CC BY-SA 4.0' },
      { id: 'lancia-fulvia-hf', n: 'Lancia Fulvia Coupé HF', s: 'Fulvia HF', y: '1965–1976', f: 'Won the 1972 Monte Carlo Rally with Sandro Munari.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Lancia_Fulvia_HF_1.6.jpg/960px-Lancia_Fulvia_HF_1.6.jpg', by: 'Calreyn88', lic: 'CC BY-SA 4.0' },
      { id: 'datsun-240z', n: 'Datsun 240Z', s: '240Z', y: '1969–1973', f: 'Won the East African Safari Rally in 1971.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/1973_Datsun_240Z_white.jpg/960px-1973_Datsun_240Z_white.jpg', by: 'Calreyn88', lic: 'CC BY 4.0' },
      { id: 'opel-manta-400', n: 'Opel Manta 400', s: 'Manta 400', y: '1981–1984', f: 'One of the last rear-wheel-drive Group B rally cars.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/1988_Opel_Manta_400_Rally.jpg/960px-1988_Opel_Manta_400_Rally.jpg', by: 'Calreyn88', lic: 'CC BY 4.0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'lancia-stratos': 'S', 'audi-quattro': 'S', 'lancia-037': 'S', 'ford-rs200': 'B', 'toyota-celica-gt4-st185': 'A', 'citroen-bx-4tc': 'D', 'lancia-delta-s4': 'S', 'ford-escort-rs2000-mk1': 'A', 'alpine-a110': 'A', 'saab-96': 'B', 'mitsubishi-galant-vr4': 'C', 'peugeot-205-t16': 'S', 'lancia-fulvia-hf': 'A', 'datsun-240z': 'A', 'opel-manta-400': 'B' }
  },
  {
    date: '2026-12-27',
    theme: '4x4 icons',
    hint: 'Weird and wonderful',
    cars: [
      { id: 'land-rover-series-1', n: 'Land Rover Series I', s: 'Series I', y: '1948–1958', f: 'First shown at the 1948 Amsterdam Motor Show.', img: '/photos/tier/series1.jpg', by: 'DeFacto', lic: 'CC BY-SA 4.0' },
      { id: 'toyota-land-cruiser-fj40', n: 'Toyota Land Cruiser FJ40', s: 'FJ40', y: '1960–1984', f: 'Built for about 24 years in its basic form.', img: '/photos/tier/fj40.jpg', by: 'Mr.choppers', lic: 'CC BY-SA 3.0' },
      { id: 'jeep-cherokee-xj', n: 'Jeep Cherokee (XJ)', s: 'Cherokee XJ', y: '1984–2001', f: 'A unibody SUV when most rivals still used a ladder frame.', img: '/photos/tier/cherokee-xj.jpg', by: 'IFCAR', lic: 'public domain' },
      { id: 'international-scout-ii', n: 'International Scout II', s: 'Scout II', y: '1971–1980', f: 'Built by International Harvester, the tractor maker.', img: '/photos/tier/scout.jpg', by: 'Jeremy (Sydney)', lic: 'CC BY 2.0' },
      { id: 'lada-niva', n: 'Lada Niva', s: 'Niva', y: 'from 1977', f: 'Still built decades later with few changes.', img: '/photos/tier/niva.jpg', by: 'TTTNIS', lic: 'public domain' },
      { id: 'suzuki-jimny-jb74', n: 'Suzuki Jimny (4th gen)', s: 'Jimny', y: 'from 2018', f: 'Under 3.5 m long, with a ladder frame and low-range gears.', img: '/photos/tier/jimny.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'toyota-fj-cruiser', n: 'Toyota FJ Cruiser', s: 'FJ Cruiser', y: '2006–2014', f: 'Styled after the classic FJ40 Land Cruiser.', img: '/photos/tier/fj-cruiser.jpg', by: 'OSX', lic: 'public domain' },
      { id: 'mitsubishi-pajero', n: 'Mitsubishi Pajero', s: 'Pajero', y: '1982–2021', f: 'Won the Dakar Rally 12 times.', img: '/photos/tier/pajero.jpg', by: 'DY5W-sport', lic: 'CC BY-SA 3.0' },
      { id: 'hummer-h1', n: 'Hummer H1', s: 'Hummer H1', y: '1992–2006', f: 'The civilian version of the military Humvee.', img: '/photos/tier/hummer-h1.jpg', by: 'MercurySable99', lic: 'CC BY-SA 4.0' },
      { id: 'jeep-wrangler-yj', n: 'Jeep Wrangler (YJ)', s: 'Wrangler YJ', y: '1987–1995', f: 'The only Wrangler with square headlights.', img: '/photos/tier/wrangler-yj.jpg', by: 'Greg Gjerdingen', lic: 'CC BY 2.0' },
      { id: 'mercedes-g-class', n: 'Mercedes-Benz G-Class', s: 'G-Class', y: 'from 1979', f: 'Started life as a military vehicle.', img: '/photos/tier/g-class.jpg', by: 'Julian Herzog', lic: 'CC BY 4.0' },
      { id: 'range-rover-classic', n: 'Range Rover (classic)', s: 'Range Rover Classic', y: '1970–1996', f: 'Brought comfort to a serious off-roader.', img: '/photos/tier/range-rover.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'ford-bronco-1g', n: 'Ford Bronco (first generation)', s: 'Bronco', y: '1966–1977', f: 'Ford’s first SUV, built to take on the Jeep CJ and International Scout.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/1966_Ford_Bronco_Sports_Utility%2C_front_right%2C_09-07-2024.jpg/960px-1966_Ford_Bronco_Sports_Utility%2C_front_right%2C_09-07-2024.jpg', by: 'MercurySable99', lic: 'CC BY-SA 4.0' },
      { id: 'land-rover-defender-90', n: 'Land Rover Defender 90', s: 'Defender 90', y: '1983–2016', f: 'Its name comes from its wheelbase: about 90 inches.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Land_Rover_90_im_Lavaux.jpg/960px-Land_Rover_90_im_Lavaux.jpg', by: 'JoachimKohler-HB', lic: 'CC BY-SA 4.0' },
      { id: 'chevrolet-k5-blazer-1g', n: 'Chevrolet K5 Blazer', s: 'K5 Blazer', y: '1969–1972', f: 'The whole roof comes off.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/1972_Chevrolet_K10_Blazer_%286849729305%29.jpg/960px-1972_Chevrolet_K10_Blazer_%286849729305%29.jpg', by: 'dave_7 from Lethbridge, Canada', lic: 'CC BY-SA 2.0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'land-rover-series-1': 'A', 'toyota-land-cruiser-fj40': 'S', 'jeep-cherokee-xj': 'A', 'international-scout-ii': 'B', 'lada-niva': 'B', 'suzuki-jimny-jb74': 'A', 'toyota-fj-cruiser': 'B', 'mitsubishi-pajero': 'B', 'hummer-h1': 'C', 'jeep-wrangler-yj': 'C', 'mercedes-g-class': 'A', 'range-rover-classic': 'S', 'ford-bronco-1g': 'S', 'land-rover-defender-90': 'S', 'chevrolet-k5-blazer-1g': 'A' }
  },
  {
    date: '2026-12-28',
    theme: 'Weird and wonderful',
    hint: '',
    cars: [
      { id: 'amc-pacer', n: 'AMC Pacer', s: 'Pacer', y: '1975–1980', f: 'Its passenger door is longer than the driver’s.', img: '/photos/tier/pacer.jpg', by: 'Christopher Ziemnowicz (CZmarlin)', lic: 'CC BY-SA 3.0' },
      { id: 'pontiac-aztek', n: 'Pontiac Aztek', s: 'Aztek', y: '2001–2005', f: 'Offered with a tent that attached to the back.', img: '/photos/tier/aztek.jpg', by: 'IFCAR', lic: 'public domain' },
      { id: 'bmw-isetta', n: 'BMW Isetta', s: 'Isetta', y: '1955–1962', f: 'You get in through the front, which is one big door.', img: '/photos/tier/isetta.jpg', by: 'Mick (Northamptonshire)', lic: 'CC BY 2.0' },
      { id: 'citroen-ds', n: 'Citroën DS', s: 'Citroën DS', y: '1955–1975', f: 'Self-levelling hydropneumatic suspension.', img: '/photos/tier/citroen-ds.jpg', by: 'Klugschnacker', lic: 'CC BY-SA 3.0' },
      { id: 'fiat-multipla', n: 'Fiat Multipla', s: 'Multipla', y: '1998–2010', f: 'Six seats in two rows of three.', img: '/photos/tier/multipla.jpg', by: 'Rudolf Stricker', lic: 'attribution only' },
      { id: 'reliant-robin', n: 'Reliant Robin', s: 'Reliant Robin', y: '1973–2002', f: 'Three wheels, with the single wheel at the front.', img: '/photos/tier/robin.jpg', by: 'Niels de Wit', lic: 'CC BY 2.0' },
      { id: 'nissan-figaro', n: 'Nissan Figaro', s: 'Figaro', y: '1991', f: 'A retro convertible made in limited numbers for Japan.', img: '/photos/tier/figaro.jpg', by: 'Vauxford', lic: 'CC BY-SA 4.0' },
      { id: 'chrysler-pt-cruiser', n: 'Chrysler PT Cruiser', s: 'PT Cruiser', y: '2000–2010', f: 'Retro styling inspired by 1930s cars.', img: '/photos/tier/pt-cruiser.jpg', by: 'IFCAR', lic: 'public domain' },
      { id: 'dmc-delorean', n: 'DMC DeLorean', s: 'DeLorean', y: '1981–1983', f: 'Brushed stainless-steel panels and gullwing doors.', img: '/photos/tier/delorean.jpg', by: 'Kevin Abato', lic: 'CC BY-SA 3.0' },
      { id: 'tatra-87', n: 'Tatra 87', s: 'Tatra 87', y: '1936–1950', f: 'A rear-mounted air-cooled V8 in a streamlined body.', img: '/photos/tier/tatra87.jpg', by: 'Hilarmont', lic: 'CC BY-SA 3.0 de' },
      { id: 'nissan-s-cargo', n: 'Nissan S-Cargo', s: 'S-Cargo', y: '1989–1992', f: 'A small van shaped like a snail. The name is a pun on escargot.', img: '/photos/tier/s-cargo.jpg', by: 'Tennen-Gas', lic: 'CC BY-SA 3.0' },
      { id: 'amphicar-770', n: 'Amphicar 770', s: 'Amphicar', y: '1961–1968', f: 'It drives on roads and floats on water.', img: '/photos/tier/amphicar.jpg', by: 'Alf van Beem', lic: 'CC0' },
      { id: 'peel-p50', n: 'Peel P50', s: 'P50', y: '1962–1965', f: 'Guinness lists it as the smallest production car ever made.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/1964_Peel_P50_Blue.jpg/960px-1964_Peel_P50_Blue.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'lamborghini-lm002', n: 'Lamborghini LM002', s: 'LM002', y: '1986–1993', f: 'An off-roader powered by the Countach’s V12.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/1991_Lamborghini_LM002_LC23.jpg/960px-1991_Lamborghini_LM002_LC23.jpg', by: 'MrWalkr', lic: 'CC BY-SA 4.0' },
      { id: 'isuzu-vehicross', n: 'Isuzu VehiCROSS', s: 'VehiCROSS', y: '1997–2001', f: 'It went on sale looking almost exactly like the 1993 concept car.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/1999_Isuzu_VehiCROSS_Ironman_Edition_in_Victory_White%2C_front_right%2C_08-17-2026.jpg/960px-1999_Isuzu_VehiCROSS_Ironman_Edition_in_Victory_White%2C_front_right%2C_08-17-2026.jpg', by: 'Cutlass', lic: 'CC0' }
    ],
    // PLACEHOLDER picks written by Claude, not RoadStar's. Replace with your own before this day goes live.
    rs: { 'amc-pacer': 'C', 'pontiac-aztek': 'D', 'bmw-isetta': 'B', 'citroen-ds': 'S', 'fiat-multipla': 'C', 'reliant-robin': 'F', 'nissan-figaro': 'A', 'chrysler-pt-cruiser': 'D', 'dmc-delorean': 'A', 'tatra-87': 'S', 'nissan-s-cargo': 'B', 'amphicar-770': 'A', 'peel-p50': 'A', 'lamborghini-lm002': 'S', 'isuzu-vehicross': 'B' }
  }
];
