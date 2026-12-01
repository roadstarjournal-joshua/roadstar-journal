const BANK_SRC = `
Abarth|Italy|500, 595, 124 Spider
AC|UK|Cobra, Ace, Aceca
Acura|Japan|NSX, Integra, Legend, RSX, TL, TSX, MDX, RDX, TLX
Alfa Romeo|Italy|Giulia, Giulietta, Spider, GTV, 4C, 8C Competizione, Montreal, Brera, 147, 156, 159, Stelvio, Tonale, Alfasud, 33 Stradale, Duetto, GTA, SZ
Alpine|France|A110, A310, A610
AMC|USA|AMX, Javelin, Gremlin, Pacer, Eagle, Rebel, Hornet, Matador
Ariel|UK|Atom, Nomad
Aston Martin|UK|DB4, DB5, DB6, DB7, DB9, DB11, DB12, DBS, Vantage, V8 Vantage, Vanquish, Virage, Lagonda, One-77, Valkyrie, DBX, Rapide, Bulldog
Audi|Germany|Quattro, Sport Quattro, TT, R8, A3, A4, A5, A6, A8, S4, RS2, RS3, RS4, RS6, Q5, Q7, e-tron GT, 80, 100
Austin|UK|Mini, Seven, Metro, Allegro, Maxi, A40, Princess, Cambridge
Austin-Healey|UK|3000, 100, Sprite
Bentley|UK|Continental GT, Continental R, Mulsanne, Bentayga, Flying Spur, Turbo R, Arnage, Azure, Blower, Speed Six
Bizzarrini|Italy|5300 GT Strada
BMW|Germany|M1, M2, M3, M4, M5, M6, M8, 1M, Z1, Z3, Z4, Z8, i3, i8, iX, 2002, 3.0 CSL, 3 Series, 5 Series, 7 Series, 8 Series, X3, X5, Isetta, 507, 328
Bugatti|France|Veyron, Chiron, EB110, Type 35, Type 57, Divo, Bolide, Tourbillon
Buick|USA|Riviera, GNX, Grand National, Skylark, Roadmaster, Regal, Electra, LeSabre, Wildcat
Cadillac|USA|Eldorado, DeVille, Coupe de Ville, Escalade, Fleetwood, CTS-V, Seville, Allante, Series 62
Caterham|UK|Seven
Chevrolet|USA|Corvette, Camaro, Chevelle, Impala, Bel Air, Nova, El Camino, C10, Silverado, Blazer, Suburban, Tahoe, Monte Carlo, Malibu, Corvair, Nomad, Bolt, Cobalt, SS, Caprice, Vega, Biscayne, Fleetline
Chrysler|USA|300, PT Cruiser, Crossfire, Imperial, New Yorker, Airflow, Town & Country, Newport
Citroën|France|2CV, DS, SM, CX, BX, GS, Traction Avant, H Van, Méhari, XM, Saxo, Xsara, Visa, Ami, C4
Daihatsu|Japan|Charade, Copen, Mira, Cuore, Terios
Datsun|Japan|240Z, 260Z, 280Z, 280ZX, 510, Fairlady, Sunny, Bluebird, Cherry
De Tomaso|Italy|Pantera, Mangusta, Guarà, P72
DMC|USA|DeLorean
Dodge|USA|Charger, Challenger, Viper, Dart, Coronet, Super Bee, Durango, Ram, Demon, Stealth, Neon, Magnum, Polara, Daytona, Caravan
Eunos|Japan|Roadster, Cosmo, Presso
Facel Vega|France|HK500, Facel II
Ferrari|Italy|F40, F50, Enzo, LaFerrari, 288 GTO, 250 GTO, 250 GT California, 275 GTB, 330 P4, 365 GTB/4 Daytona, Dino 246 GT, 308 GTB, 328, 348, F355, 360 Modena, F430, 458 Italia, 488 GTB, F8 Tributo, 296 GTB, SF90, Testarossa, 512 TR, Mondial, 400, 456, 550 Maranello, 575M, 599 GTB, F12berlinetta, 812 Superfast, FF, GTC4Lusso, California, Portofino, Roma, Purosangue, 12Cilindri
Fiat|Italy|500, 600, 850, 126, 124 Spider, X1/9, Panda, Uno, Multipla, Punto, Barchetta, Coupe, Dino, 131, Ritmo, Tipo, Topolino
Ford|USA|Mustang, Model T, Model A, F-150, F-100, Bronco, GT40, GT, Thunderbird, Falcon, Fairlane, Galaxie, Torino, Ranchero, Pinto, Maverick, Escort, Escort RS Cosworth, Fiesta, Focus, Sierra, Sierra RS Cosworth, Capri, Cortina, Anglia, Puma, Probe, Taurus, Crown Victoria, Explorer, Ranger, Raptor, Mustang Mach-E
Genesis|South Korea|G70, G80, G90, GV70, GV80
GMC|USA|Syclone, Typhoon, Sierra, Yukon, Jimmy, Hummer EV
Holden|Australia|Monaro, Commodore, Torana, Kingswood
Honda|Japan|NSX, S2000, S800, S600, Civic, Civic Type R, Integra, Integra Type R, Prelude, CR-X, Accord, Beat, City, Fit, Jazz, CR-V, Odyssey, Insight, e, Del Sol, Ridgeline, Element
Hudson|USA|Hornet, Commodore
Hummer|USA|H1, H2, H3
Hyundai|South Korea|Pony, Elantra, Sonata, i30 N, Veloster, Ioniq 5, Santa Fe, Tucson, Genesis Coupe
Infiniti|Japan|G35, Q45, Q50, Q60, FX35
International Harvester|USA|Scout, Travelall
Iso|Italy|Grifo, Rivolta
Isuzu|Japan|Trooper, VehiCROSS, Impulse, Piazza, Rodeo, Bellett
Jaguar|UK|E-Type, XK120, XK140, XK150, C-Type, D-Type, XJ6, XJ, XJS, XJ220, XK8, XKR, F-Type, F-Pace, Mark 2, S-Type, X-Type, XF, XE, I-Pace, SS100
Jeep|USA|Wrangler, CJ-5, CJ-7, Cherokee, Grand Cherokee, Wagoneer, Gladiator, Renegade, Compass, Commando
Kia|South Korea|Stinger, EV6, Sportage, Sorento, Soul, Telluride, Rio, Ceed
Koenigsegg|Sweden|CC8S, CCX, Agera, Regera, Jesko, One:1, Gemera
Lada|Russia|Niva, Riva, 2101
Lamborghini|Italy|Countach, Miura, Diablo, Murciélago, Gallardo, Huracán, Aventador, Revuelto, Urus, LM002, Espada, Jarama, Islero, Urraco, Silhouette, Jalpa, 350 GT, 400 GT, Reventón, Veneno, Centenario, Sián
Lancia|Italy|Stratos, Delta, Delta Integrale, 037, Fulvia, Aurelia, Flaminia, Beta Montecarlo, Thema, Ypsilon, Lambda, Aprilia, Gamma
Land Rover|UK|Defender, Series I, Series II, Series III, Discovery, Freelander, Range Rover, Range Rover Classic, Range Rover Sport, Range Rover Evoque, Range Rover Velar
Lexus|Japan|LFA, LS 400, IS 300, IS F, SC 300, SC 400, GS, RC F, LC 500, GX, LX, RX
Lincoln|USA|Continental, Mark II, Mark III, Mark IV, Mark V, Mark VIII, Town Car, Navigator, Zephyr
Lotus|UK|Elise, Exige, Esprit, Evora, Elan, Europa, Seven, Elite, Eclat, Emira, Evija, Cortina, Carlton
Maserati|Italy|Ghibli, Bora, Merak, Khamsin, Quattroporte, GranTurismo, MC12, MC20, Biturbo, 3200 GT, Indy, Mistral, Sebring, Levante, A6GCS, 250F
Mazda|Japan|MX-5, RX-7, RX-8, RX-3, Cosmo, 323, 626, Mazda3, Mazda6, MX-6, MX-3, 787B, AZ-1, CX-5, CX-9, CX-30, MX-30, Familia, Luce, R100, Mazdaspeed3, B-Series
McLaren|UK|F1, P1, MP4-12C, 650S, 570S, 600LT, 720S, 765LT, 750S, Senna, Speedtail, Elva, Artura, GT
Mercedes-Benz|Germany|300 SL, 190 SL, 280 SL, 190E, 190E Evolution II, SL, SLK, SLS AMG, SLR McLaren, AMG GT, AMG One, G-Class, S-Class, E-Class, C-Class, W123, W124, 500E, 560 SEC, 600 Pullman, 300 SEL 6.3, CLK GTR, CLS, A-Class, ML, Unimog, Sprinter, EQS, SSK
Mercury|USA|Cougar, Cyclone, Marauder, Grand Marquis, Monterey, Comet, Capri, Sable
Messerschmitt|Germany|KR200
MG|UK|MGA, MGB, MGB GT, Midget, TC, TD, TF, MGF, RV8, Metro 6R4, ZS, MG4
Mini|UK|Classic, Cooper, Cooper S, Countryman, Clubman, Paceman, Moke
Mitsubishi|Japan|Lancer Evolution, 3000GT, GTO, Eclipse, Galant VR-4, Pajero, Montero, Starion, FTO, Delica, L200, Outlander, Mirage, Colt, i-MiEV
Morgan|UK|Plus 4, Plus 8, 4/4, Aero 8, 3 Wheeler, Super 3
Morris|UK|Mini-Minor, Minor, Oxford, Marina, Ital, Eight
Nash|USA|Metropolitan, Rambler
Nissan|Japan|Skyline, Skyline GT-R, GT-R, Fairlady Z, 300ZX, 350Z, 370Z, Z, 200SX, 180SX, 240SX, Silvia, Figaro, Pao, Be-1, S-Cargo, Patrol, Leaf, Micra, Sunny, Pulsar GTI-R, Stagea, Cefiro, Laurel, Cedric, Gloria, President, Maxima, Sentra, Altima, Frontier, Hardbody, Pathfinder, Juke, Qashqai, R390
Noble|UK|M12, M600
Oldsmobile|USA|442, Cutlass, Toronado, Rocket 88, Delta 88, Starfire, Hurst/Olds, Vista Cruiser, Aurora
Opel|Germany|GT, Manta, Kadett, Ascona, Calibra, Omega, Lotus Omega, Corsa, Astra, Speedster, Rekord, Commodore, Diplomat, Senator, Vectra, Insignia
Pagani|Italy|Zonda, Huayra, Utopia
Peugeot|France|203, 403, 404, 504, 505, 106, 205, 205 GTI, 205 T16, 206, 306, 309, 405, 406, 307, 308, 208, 508, 3008, 5008, RCZ, 905
Plymouth|USA|Barracuda, Road Runner, Superbird, GTX, Fury, Duster, Valiant, Belvedere, Satellite, Prowler, Voyager, Neon
Polestar|Sweden|1, 2, 3
Pontiac|USA|GTO, Firebird, Trans Am, Fiero, Bonneville, Catalina, Grand Prix, LeMans, Tempest, Aztek, Solstice, G8, Chieftain, Star Chief
Porsche|Germany|911, 911 Turbo, 930, 964, 993, 996, 997, 991, 992, 912, 356, 550 Spyder, 914, 924, 928, 944, 968, 959, 918 Spyder, Carrera GT, Boxster, Cayman, 718, Cayenne, Macan, Panamera, Taycan, 904, 917, 935, 956, 962
Ram|USA|1500, 2500, TRX
Reliant|UK|Robin, Scimitar
Renault|France|4, 5, 5 Turbo, 8, 16, Dauphine, Floride, Caravelle, Clio, Clio V6, Megane, Megane RS, Twingo, Espace, Avantime, Fuego, Kangoo, Zoe, Sport Spider, Laguna, 21, 25, Captur
Rimac|Croatia|Nevera
Rivian|USA|R1T, R1S
Rolls-Royce|UK|Phantom, Silver Ghost, Silver Cloud, Silver Shadow, Silver Spirit, Corniche, Camargue, Ghost, Wraith, Dawn, Cullinan, Spectre
Rover|UK|Mini, P5, P6, SD1, Metro, 75, 200, 400, 800
Saab|Sweden|92, 96, 99, 900, 900 Turbo, 9000, 9-3, 9-5, Sonett
Saleen|USA|S7
Shelby|USA|Cobra, GT350, GT500, Daytona Coupe, Series 1
Simca|France|1000, 1100, Aronde, Vedette
Skoda|Czech Republic|Octavia, Fabia, Superb, Favorit, 110 R, Felicia, Yeti, Kodiaq, Enyaq, Estelle, Rapid
Smart|Germany|Fortwo, Forfour, Roadster
Spyker|Netherlands|C8
SSC|USA|Ultimate Aero, Tuatara
Studebaker|USA|Avanti, Champion, Golden Hawk, Lark, Commander, Starliner
Subaru|Japan|Impreza, Impreza WRX STI, WRX, WRX STI, BRZ, Legacy, Outback, Forester, SVX, XT, Brat, 360, Baja, Justy, Levorg, Crosstrek, Sambar
Sunbeam|UK|Tiger, Alpine, Imp, Rapier
Suzuki|Japan|Jimny, Samurai, SJ410, Swift, Cappuccino, Vitara, Sidekick, X-90, Alto, Carry
Tesla|USA|Model S, Model 3, Model X, Model Y, Roadster, Cybertruck, Semi
Toyota|Japan|Supra, Celica, MR2, Corolla, Corolla AE86, 2000GT, Land Cruiser, FJ Cruiser, Hilux, Tacoma, Tundra, 4Runner, Prius, Camry, Crown, Century, Sera, Previa, 86, GR86, GR Yaris, GR Corolla, Chaser, Mark II, Soarer, Starlet, Sports 800, Sienna, RAV4, Mirai, Cressida, Tercel, Yaris, Avalon
Trabant|Germany|601, P50
Triumph|UK|TR3, TR4, TR5, TR6, TR7, TR8, Spitfire, GT6, Stag, Herald, Dolomite, Vitesse
Tucker|USA|48
TVR|UK|Griffith, Chimaera, Cerbera, Tuscan, Sagaris, Tamora, Vixen, 3000M, Taimar
Vauxhall|UK|Cresta, Victor, Viva, Firenza, Lotus Carlton, Chevette, Cavalier, Calibra, Astra, Corsa, VX220, Monaro
Vector|USA|W8
Volkswagen|Germany|Beetle, New Beetle, Golf, Golf GTI, Golf R, Rabbit, Polo, Lupo, Up, Jetta, Passat, Scirocco, Corrado, Karmann Ghia, Type 2, Vanagon, Transporter, Thing, Phaeton, Touareg, Tiguan, Fox, Caddy, Amarok, Arteon, Eos, XL1, ID.4, ID. Buzz
Volvo|Sweden|PV444, PV544, Amazon, P1800, 140, 164, 240, 262C, 740, 760, 940, 960, 480, 850, 850 R, C30, C70, S40, S60, S80, S90, V40, V50, V60, V70, V90, XC40, XC60, XC70, XC90, EX30
Willys|USA|MB, Jeep, Aero
Yugo|Serbia|GV, Koral
`;

const NEWS_LIB = [{"src": "news/stratos.jpg", "alt": "Blue Lancia Stratos Stradale on a lawn", "credit": {"a": "Mr.choppers", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:1974_Lancia_Stratos_Stradale_at_Greenwich_2021,_front_left.jpg"}}, {"src": "news/nsx.jpg", "alt": "Red first-generation Honda NSX parked on a street", "credit": {"a": "ed g2s", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:Honda_NSX_red.jpg"}}, {"src": "news/mustang.jpg", "alt": "Red 1965 Ford Mustang hardtop", "credit": {"a": "Kroelleboelle", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:1965_Ford_Mustang_2D_Hardtop_Front.jpg"}}, {"src": "news/delorean.jpg", "alt": "DeLorean DMC-12 with its gull-wing doors open", "credit": {"a": "Kevin Abato", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:Delorean_DMC-12_side.jpg"}}, {"src": "news/volvo.jpg", "alt": "White Volvo 240 GL estate parked by a kerb", "credit": {"a": "OSX", "l": "Public domain", "u": "https://commons.wikimedia.org/wiki/File:1988-1991_Volvo_240_GL_station_wagon_(2011-06-15)_01.jpg"}}, {"src": "news/mini.jpg", "alt": "Cream 1959 Morris Mini-Minor", "credit": {"a": "DeFacto", "l": "CC BY-SA 2.5", "u": "https://commons.wikimedia.org/wiki/File:Morris_Mini-Minor_1959_(621_AOK).jpg"}}, {"src": "news/etype.jpg", "alt": "Dark green Jaguar E-Type Series 1 roadster", "credit": {"a": "DeFacto", "l": "CC BY-SA 4.0", "u": "https://commons.wikimedia.org/wiki/File:Jaguar_E-Type_Series_1_3.8_Litre_1961.jpg"}}, {"src": "news/defender.jpg", "alt": "Red Land Rover Defender 90", "credit": {"a": "OSX", "l": "Public domain", "u": "https://commons.wikimedia.org/wiki/File:2015_Land_Rover_Defender_(L316_MY15)_90_3-door_wagon_(2015-10-24)_01.jpg"}}, {"src": "news/2cv.jpg", "alt": "Red Citroën 2CV at a classic car show", "credit": {"a": "Alexander Migl", "l": "CC BY-SA 4.0", "u": "https://commons.wikimedia.org/wiki/File:Citroen_2CV_1X7A7979.jpg"}}, {"src": "news/miura.jpg", "alt": "Gold Lamborghini Miura P400 SV on gravel", "credit": {"a": "Chelsea Jay", "l": "CC BY-SA 4.0", "u": "https://commons.wikimedia.org/wiki/File:1971_Lamborghini_Miura_P400_SV.jpg"}}];
