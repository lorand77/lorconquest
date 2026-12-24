# SCENARIO: WORLD 1440: GRAND

*Everything here is specific to this map; the general rules are in [RULES.md](../../docs/RULES.md).*

The whole world in 1440 on one map: Europe as on Europe Compact (its towns trimmed to about a hundred), and the rest of the
world drawn from real latitudes and longitudes on a Natural Earth projection — 375 settlements, one for roughly every 1,200,000
people, and 177 countries. The Americas lie beyond an open ocean no ship crosses before 1492.

This file is the **only** place the map's facts are written down. The map's shapes — one per settlement's land,
plus the rivers and the sea zone dividers — are in [map-base.svg](map-base.svg). From the two, a script builds
[map.svg](map.svg), the map the game shows, and [scenario.json](scenario.json), this scenario as data for the
game. After changing either, run:

```
node tools/map.js scenarios/world-1440              # check everything, rebuild map.svg and scenario.json, refresh this file
node tools/map.js scenarios/world-1440 mountains    # the same, but first move any mountain that touches something
```

map-base.svg and the data tables here were first made by
[tools/make-base.js](../../tools/make-base.js) from real latitudes and longitudes ([data.js](data.js)); running it again
**overwrites** map-base.svg and the tables, so once you edit them by hand, use tools/map.js only.

Columns and blocks marked *generated* are rewritten by the script — edit the rest.

**x = 1.5** (see the scenario scaling note in RULES.md)

**Ships to cross:** 10 — a strait, or each end of a sea lane, needs 10 ships here, not 10 × x (RULES.md §8): x is 1.5 to slow research,
not shipping, and the navies of the world's small sea powers are 10 ships, their cap under the Feudal levy.

**Army speed:** 232 map units per year — a route takes its length on the map ÷ this (RULES.md §8). One map unit is about 5.0 km,
so an army covers about 1,150 km a year: the world's towns lie much farther apart than Europe's, and at Europe's pace a march
between two neighbours took twice as long as on the Central Europe map; at this one it takes as long (3.4 months, the median).

**Fleet speed:** 1 month to a neighbouring sea zone — the world's zones are oceans, not the Baltic's straits (RULES.md §8).
Sea zones take time by their size: a month for the middling zone, from a fortnight for the Ligurian Sea's like to three months for
an ocean's, by the square root of each zone's area (RULES.md §8; TODO.md #67).

**Longest march:** 12 months — no one march takes longer, however far round over grey land its road runs (RULES.md §8).

<!-- generated:summary -->
398 settlements (60 cities, 338 towns) · 183 countries · 4,410,000 people · 760 land routes, 20 straits, 23 mountain passes
<!-- /generated -->

![Map](map.svg)

## About

*For players: shown on the Rules page with the rest of this scenario's facts.*

The whole world in 1440, the Americas not yet found: 375 settlements and 177 countries, from Lisbon to Kyoto and from Novgorod to
Kilwa, with the empires of Mexico and Peru across an ocean no ship may cross before 1492. Ming China is the giant of the age, but a
cautious one — its treasure fleets laid up, its armies behind the Great Wall, the Oirats its rivals on the steppe, at war with the Shan of
Möng Mao in the south-west. Europe is Europe Compact's, trimmed; Islam reaches from Granada to Malacca; the first to take
Tenochtitlan or Cusco by force carries off its gold, and the silver of Potosí flows from 1545. Faith matters: Catholic, Orthodox,
Hussite, Sunni and Shia, Hindu, Buddhist, the Confucian court of China, and the old faiths of Africa and the Americas.

The plantations of the Americas — Hispaniola's and Brazil's sugar, Virginia's tobacco — were worked by enslaved Africans. The game does
not make the slave trade something a player does; it shows what it did: while plantations are worked, the towns of West and Central
Africa lose people year by year, and those who survived the crossing swell the plantation towns (*The Atlantic trade*, below).

## Countries

*Code, Country and Capital are data (Capital is a settlement ID; the script adds the name); the other columns are generated. A country that owns a city must have one as its capital (RULES.md §2).*

| Code | Country | Capital | Colour | Settlements | Pop | Army | Ships | HRE |
|---|---|---|---|---|---|---|---|---|
| NOR | Norway | 2 Bergen | #e6bcd4 | 1, 2 | 20K | 800 | 10 | — |
| SWE | Sweden | 3 Stockholm | #a8c4ec | 3, 4 | 20K | 800 | 10 | — |
| DEN | Denmark | 5 Copenhagen | #f0a8a0 | 5, 6, 56 | 30K | 1,200 | 20 | — |
| LIV | Livonian Order | 7 Riga | #c4cce0 | 7, 8 | 20K | 800 | 5 | — |
| TEU | Teutonic Order | 9 Danzig | #d4d4d4 | 9, 10 | 20K | 800 | 10 | — |
| ENG | England | 11 London | #ea9999 | 11, 12, 13, 23, 24, 25 | 70K | 2,800 | 25 | — |
| SCO | Scotland | 14 Edinburgh | #b8d8f0 | 14 | 10K | 400 | 5 | — |
| FRA | France | 15 Paris | #8fb4ea | 15, 16, 17, 18, 19, 20, 21, 22 | 110K | 4,400 | 10 | — |
| BUR | Burgundy | 27 Brussels | #c4a0d8 | 26, 27, 28 | 40K | 1,600 | 25 | part |
| BRI | Brittany | 29 Nantes | #d8d8cc | 29 | 10K | 400 | 5 | — |
| ANJ | Anjou | 30 Marseille | #f2c7a6 | 30 | 10K | 400 | 5 | — |
| SAV | Savoy | 31 Turin | #9fd6c4 | 31 | 10K | 400 | — | ✓ |
| CAS | Castile | 32 Toledo | #f2d06b | 32, 33, 34, 35, 36, 37 | 80K | 3,200 | 35 | — |
| ARA | Aragon | 39 Barcelona | #f4b073 | 38, 39, 40, 54, 55 | 60K | 2,400 | 35 | — |
| POR | Portugal | 41 Lisbon | #9fd29a | 41, 42 | 30K | 1,200 | 20 | — |
| GRA | Granada | 43 Granada | #d4e8a0 | 43 | 20K | 800 | — | — |
| MIL | Milan | 44 Milan | #f0aaaa | 44 | 20K | 800 | — | ✓ |
| VEN | Venice | 45 Venice | #8fd4d4 | 45, 46, 47 | 40K | 1,600 | 60 | — |
| GEN | Genoa | 48 Genoa | #c8c8e8 | 48 | 20K | 800 | 40 | — |
| FLO | Florence | 49 Florence | #f6cf9e | 49 | 20K | 800 | — | — |
| PAP | Papal States | 50 Rome | #f4eba0 | 50, 51 | 30K | 1,200 | — | — |
| NAP | Naples | 52 Naples | #cdb4e6 | 52, 53 | 30K | 1,200 | 5 | — |
| LUB | Lübeck | 57 Lübeck |  | 57 | 20K | 800 | 20 | ✓ |
| BRA | Brandenburg | 58 Brandenburg | #cfc4b0 | 58 | 10K | 400 | — | ✓ |
| COL | Cologne | 59 Cologne |  | 59 | 20K | 800 | — | ✓ |
| SAX | Saxony | 60 Wittenberg | #b8dca8 | 60 | 10K | 400 | — | ✓ |
| TRI | Trier | 62 Trier |  | 62 | 10K | 400 | — | ✓ |
| MAI | Mainz | 63 Mainz |  | 63 | 10K | 400 | — | ✓ |
| PAL | Palatinate | 64 Heidelberg |  | 64 | 10K | 400 | — | ✓ |
| BOH | Bohemia | 65 Prague | #e8b0a0 | 65 | 20K | 800 | — | ✓ |
| SIL | Silesia | 61 Breslau |  | 61 | 10K | 400 | — | ✓ |
| BMU | Bavaria | 66 Munich |  | 66 | 10K | 400 | — | ✓ |
| AUS | Austria | 67 Vienna | #f0e0b8 | 67 | 20K | 800 | — | ✓ |
| SWI | Swiss Confederacy | 68 Bern |  | 68 | 10K | 400 | — | ✓ |
| STY | Inner Austria | 69 Graz |  | 69 | 10K | 400 | — | ✓ |
| POL | Poland | 70 Kraków | #f2b0c0 | 70, 71, 72 | 40K | 1,600 | — | — |
| LIT | Lithuania | 73 Vilnius | #b8a4dc | 73, 74, 75 | 30K | 1,200 | — | — |
| HUN | Hungary | 76 Buda | #e2b88a | 76, 77, 78, 79 | 50K | 2,000 | — | — |
| OTT | Ottoman Empire | 80 Edirne | #8cc68c | 80, 81, 82, 83, 87, 88, 89 | 90K | 3,600 | 20 | — |
| BYZ | Byzantium | 84 Constantinople | #b89ad8 | 84 | 20K | 800 | 10 | — |
| WAL | Wallachia | 85 Târgoviște | #a8d0e8 | 85 | 10K | 400 | — | — |
| MOL | Moldavia | 86 Suceava | #c8e8d0 | 86 | 10K | 400 | — | — |
| KAR | Karaman | 90 Konya | #e8c49a | 90 | 10K | 400 | — | — |
| TRE | Trebizond | 91 Trebizond |  | 91 | 10K | 400 | 5 | — |
| AQQ | Aq Qoyunlu | 92 Diyarbakır | #dcb0b0 | 92 | 10K | 400 | — | — |
| MOS | Muscovy | 93 Moscow | #b0dca0 | 93, 94, 95, 380 | 50K | 2,000 | — | — |
| NOV | Novgorod | 96 Novgorod | #dcc090 | 96, 97 | 30K | 1,200 | — | — |
| GHO | Great Horde | 132 Sarai | #e8de9c | 98, 132, 133 | 30K | 1,200 | — | — |
| MRC | Morocco | 99 Fez | #e0a888 | 99, 100 | 30K | 1,200 | — | — |
| TLE | Tlemcen | 101 Tlemcen | #d8cc9c | 101 | 10K | 400 | — | — |
| TUN | Tunis | 102 Tunis | #b8d8b0 | 102, 103 | 30K | 1,200 | 10 | — |
| MAM | Mamluk Sultanate | 104 Cairo | #e8d090 | 104, 105, 106, 107, 108 | 70K | 2,800 | 20 | — |
| HEJ | Sharifate of Mecca | 109 Mecca |  | 109 | 10K | 400 | — | — |
| YEM | Rasulid Yemen | 110 Ta'izz |  | 110, 111 | 20K | 800 | 10 | — |
| ZAY | Zaydi Imamate | 112 Sana'a |  | 112 | 10K | 400 | — | — |
| OMN | Imamate of Oman | 113 Nizwa |  | 113 | 10K | 400 | — | — |
| HOR | Hormuz | 115 Hormuz |  | 114, 115 | 20K | 800 | 10 | — |
| QAR | Qara Qoyunlu | 116 Tabriz | #b8a0c8 | 116, 117, 118 | 50K | 2,000 | 25 | — |
| GEO | Georgia | 119 Tbilisi |  | 119 | 10K | 400 | — | — |
| SHI | Shirvan | 120 Shamakhi |  | 120 | 10K | 400 | — | — |
| TRX | Transoxiana | 122 Samarkand | #b8d890 | 122, 123, 129 | 40K | 1,600 | — | — |
| FRS | Fars | 126 Shiraz | #a0d0e0 | 125, 126 | 40K | 1,600 | — | — |
| TIM | Timurid Empire | 121 Herat | #9fc8a0 | 121, 124, 127, 128 | 50K | 2,000 | — | — |
| UZB | Uzbek Khanate | 130 Chimgi-Tura |  | 130 | 10K | 400 | — | — |
| KAZ | Khanate of Kazan | 131 Kazan |  | 131 | 10K | 400 | — | — |
| MOG | Moghulistan | 134 Kashgar |  | 134, 135 | 20K | 800 | — | — |
| OIR | Oirats | 136 Khovd | #d0b890 | 136, 137 | 20K | 800 | — | — |
| NYU | Northern Yuan | 138 Kherlen |  | 138 | 10K | 400 | — | — |
| KDL | Kara Del | 139 Hami |  | 139 | 10K | 400 | — | — |
| TIB | Tibet | 140 Lhasa |  | 140, 141 | 20K | 800 | — | — |
| MNG | Ming | 142 Beijing | #f0c870 | 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203 | 710K | 28,400 | 15 | — |
| JIA | Jianzhou Jurchens | 209 Jianzhou |  | 209 | 10K | 400 | — | — |
| JOS | Joseon | 204 Hanseong | #a8c8e8 | 204, 205, 206, 207, 208 | 60K | 2,400 | — | — |
| RYU | Ryukyu | 222 Shuri |  | 222 | 10K | 400 | 5 | — |
| JPN | Ashikaga Japan | 210 Kyoto | #e8a8a8 | 210, 211, 212, 213, 214, 215, 216, 217, 218 | 100K | 4,000 | 20 | — |
| OUC | Ōuchi | 219 Yamaguchi |  | 219, 220 | 20K | 800 | 10 | — |
| SHM | Shimazu | 221 Kagoshima |  | 221 | 10K | 400 | 5 | — |
| DVT | Đại Việt | 223 Thăng Long | #d8a0a0 | 223, 224, 225 | 40K | 1,600 | 10 | — |
| CHA | Champa | 226 Vijaya |  | 226, 227 | 20K | 800 | 10 | — |
| KHM | Khmer Empire | 228 Phnom Penh |  | 228, 229 | 20K | 800 | — | — |
| AYU | Ayutthaya | 230 Ayutthaya | #c8b0e0 | 230, 231, 232 | 40K | 1,600 | 10 | — |
| LNA | Lan Na | 233 Chiang Mai |  | 233 | 10K | 400 | — | — |
| LXA | Lan Xang | 234 Luang Prabang |  | 234, 235 | 20K | 800 | — | — |
| AVA | Ava | 236 Ava |  | 236, 239 | 20K | 800 | — | — |
| MMO | Möng Mao | 237 Möng Mao |  | 237, 238 | 20K | 800 | — | — |
| HAN | Hanthawaddy | 240 Pegu |  | 240, 241 | 20K | 800 | 10 | — |
| ARK | Arakan | 242 Mrauk U |  | 242 | 10K | 400 | — | — |
| MLC | Malacca | 243 Malacca |  | 243 | 10K | 400 | 10 | — |
| SAM | Samudera Pasai | 244 Samudera |  | 244 | 10K | 400 | 5 | — |
| MJP | Majapahit | 245 Trowulan | #c0d8a0 | 245, 246 | 30K | 1,200 | 10 | — |
| SUN | Sunda | 247 Pakuan |  | 247 | 10K | 400 | — | — |
| BRN | Brunei | 248 Brunei |  | 248 | 10K | 400 | 5 | — |
| TER | Ternate | 251 Ternate |  | 251 | 10K | 400 | 5 | — |
| BAN | Banda | 376 Banda Neira |  | 376 | 10K | 400 | 5 | — |
| TVE | Tver | 377 Tver | #c8b4d8 | 377 | 10K | 400 | — | — |
| RYA | Ryazan | 378 Ryazan |  | 378 | 10K | 400 | — | — |
| PSK | Pskov | 379 Pskov |  | 379 | 10K | 400 | — | — |
| PRM | Great Perm | 381 Cherdyn |  | 381 | 10K | 400 | — | — |
| TON | Tondo | 249 Tondo |  | 249 | 10K | 400 | 5 | — |
| LUW | Luwu | 250 Malangke |  | 250 | 10K | 400 | 5 | — |
| LOD | Lodis | 270 Lahore |  | 255, 270 | 30K | 1,200 | — | — |
| JSL | Jaisalmer | 257 Jaisalmer |  | 257 | 10K | 400 | — | — |
| CHP | Champaner | 259 Champaner |  | 259 | 10K | 400 | — | — |
| COC | Cochin | 267 Cochin |  | 267 | 10K | 400 | 5 | — |
| DEL | Delhi Sultanate | 269 Delhi | #a8d0c0 | 269, 271 | 30K | 1,200 | — | — |
| JAU | Jaunpur | 272 Jaunpur |  | 252, 253, 254, 272, 273 | 60K | 2,400 | — | — |
| BEN | Bengal Sultanate | 274 Pandua | #c8d890 | 268, 274, 275, 276, 277 | 60K | 2,400 | 10 | — |
| ORI | Gajapati Orissa | 278 Cuttack |  | 278, 279 | 20K | 800 | — | — |
| MLW | Malwa | 280 Mandu |  | 260, 280, 281 | 30K | 1,200 | — | — |
| GUJ | Gujarat Sultanate | 282 Ahmedabad |  | 258, 282, 283 | 40K | 1,600 | 15 | — |
| KHA | Khandesh | 284 Burhanpur |  | 284 | 10K | 400 | — | — |
| BAH | Bahmani Sultanate | 285 Bidar | #d8b8a0 | 261, 262, 263, 285, 286, 287, 288 | 80K | 3,200 | 40 | — |
| VIJ | Vijayanagara | 289 Vijayanagara | #e8b8d0 | 264, 265, 266, 289, 290, 291, 292, 293, 294, 295 | 110K | 4,400 | 10 | — |
| CLT | Calicut | 296 Calicut |  | 296 | 10K | 400 | 10 | — |
| VND | Venad | 297 Kollam |  | 297 | 10K | 400 | 5 | — |
| KOT | Kotte | 298 Kotte |  | 298 | 10K | 400 | 5 | — |
| JAF | Jaffna | 299 Jaffna |  | 299 | 10K | 400 | 5 | — |
| MEW | Mewar | 300 Chittor |  | 256, 300, 301 | 30K | 1,200 | — | — |
| GWA | Gwalior | 302 Gwalior |  | 302 | 10K | 400 | — | — |
| KSH | Kashmir | 303 Srinagar |  | 303 | 10K | 400 | — | — |
| SND | Sindh | 304 Thatta |  | 304 | 10K | 400 | 5 | — |
| AHO | Ahom | 305 Charaideo |  | 305 | 10K | 400 | — | — |
| NEP | Nepal | 306 Kathmandu |  | 306 | 10K | 400 | — | — |
| GON | Gondwana | 307 Garha |  | 307 | 10K | 400 | — | — |
| KMT | Kamata | 308 Kamatapur |  | 308 | 10K | 400 | — | — |
| ALW | Alodia | 309 Soba |  | 309 | 10K | 400 | — | — |
| ETH | Ethiopia | 310 Tegulet | #d0a878 | 310, 311, 312 | 30K | 1,200 | — | — |
| ADA | Adal | 313 Dakkar |  | 313, 314 | 20K | 800 | 10 | — |
| AJU | Ajuran | 315 Mogadishu |  | 315 | 10K | 400 | 5 | — |
| MOM | Mombasa | 316 Mombasa |  | 316 | 10K | 400 | 5 | — |
| MLN | Malindi | 317 Malindi |  | 317 | 10K | 400 | 5 | — |
| KIL | Kilwa | 318 Kilwa |  | 318, 319 | 20K | 800 | 10 | — |
| MUT | Mutapa | 321 Zvongombe |  | 321 | 10K | 400 | — | — |
| ZIM | Zimbabwe | 320 Great Zimbabwe |  | 320 | 10K | 400 | — | — |
| NDO | Ndongo | 323 Kabasa |  | 323 | 10K | 400 | — | — |
| KON | Kongo | 322 Mbanza Kongo |  | 322 | 10K | 400 | — | — |
| KIT | Kitara | 324 Mubende |  | 324 | 10K | 400 | — | — |
| KNB | Kanem-Bornu | 325 Bornu |  | 325 | 10K | 400 | — | — |
| HAU | Kano | 326 Kano |  | 326 | 10K | 400 | — | — |
| SON | Songhai | 327 Gao |  | 327 | 10K | 400 | — | — |
| TUA | Timbuktu | 328 Timbuktu |  | 328 | 10K | 400 | — | — |
| MAL | Mali | 329 Niani | #e0c080 | 329, 330 | 20K | 800 | — | — |
| MSI | Mossi | 331 Ouagadougou |  | 331 | 10K | 400 | — | — |
| JOL | Jolof | 332 Linguère |  | 332 | 10K | 400 | — | — |
| EDO | Benin | 333 Benin |  | 333 | 10K | 400 | — | — |
| OYO | Oyo | 334 Oyo-Ile |  | 334 | 10K | 400 | — | — |
| DAR | Darfur | 335 Ain Farah |  | 335 | 10K | 400 | — | — |
| AIR | Aïr | 336 Agadez |  | 336 | 10K | 400 | — | — |
| BON | Bono | 337 Bono Manso |  | 337 | 10K | 400 | — | — |
| LOA | Loango | 338 Loango |  | 338 | 10K | 400 | — | — |
| TCH | Tochtepec | 341 Tochtepec |  | 341 | 10K | 400 | — | — |
| AZT | Triple Alliance | 339 Tenochtitlan | #a0c8a8 | 339 | 20K | 800 | — | — |
| TOT | Totonacs | 340 Cempoala |  | 340 | 10K | 400 | — | — |
| TLX | Tlaxcala | 342 Tlaxcala |  | 342 | 10K | 400 | — | — |
| PUR | Purépecha | 343 Tzintzuntzan |  | 343 | 10K | 400 | — | — |
| ZCT | Zacatecos | 344 Zacatecas |  | 344 | 10K | 400 | — | — |
| MIX | Tututepec | 345 Tututepec |  | 345 | 10K | 400 | — | — |
| ZAP | Zaachila | 346 Zaachila |  | 346 | 10K | 400 | — | — |
| HUA | Huastec | 347 Tamuín |  | 347 | 10K | 400 | — | — |
| MAY | Mayapan | 348 Mayapan |  | 348 | 10K | 400 | — | — |
| QUI | K'iche' | 349 Q'umarkaj |  | 349 | 10K | 400 | — | — |
| ITZ | Itza | 350 Nojpetén |  | 350 | 10K | 400 | — | — |
| PIP | Cuzcatlan | 351 Cuzcatlán |  | 351 | 10K | 400 | — | — |
| ZAQ | Hunza | 353 Hunza |  | 353 | 10K | 400 | — | — |
| MUI | Bacatá | 352 Bacatá |  | 352 | 10K | 400 | — | — |
| INC | Inca | 354 Cusco | #e0b870 | 354, 355 | 30K | 1,200 | — | — |
| COA | Colla | 356 Hatuncolla |  | 356 | 10K | 400 | — | — |
| CRC | Charka | 357 Potosí |  | 357 | 10K | 400 | — | — |
| CHM | Chimor | 358 Chan Chan | #c8a8c0 | 358, 359, 360 | 30K | 1,200 | — | — |
| CHI | Chincha | 361 Chincha |  | 361 | 10K | 400 | — | — |
| QTO | Quito | 362 Quito |  | 362 | 10K | 400 | — | — |
| CNR | Cañari | 363 Guapondelig |  | 363 | 10K | 400 | — | — |
| DIA | Diaguita | 364 Copiapó |  | 364 | 10K | 400 | — | — |
| MAP | Mapuche | 365 Arauco |  | 365 | 10K | 400 | — | — |
| TUP | Tupinambá | 366 Guanabara |  | 366 | 10K | 400 | — | — |
| GUA | Guaraní | 367 Lambaré |  | 367 | 10K | 400 | — | — |
| TAI | Taíno | 368 Jaragua |  | 368, 369 | 20K | 800 | — | — |
| IRO | Haudenosaunee | 370 Onondaga |  | 370 | 10K | 400 | — | — |
| ALG | Chesapeake Algonquians | 371 Werowocomoco |  | 371 | 10K | 400 | — | — |
| COS | Coosa | 372 Coosa |  | 372 | 10K | 400 | — | — |
| NAT | Natchez | 373 Natchez |  | 373 | 10K | 400 | — | — |
| PUE | Pueblo | 374 Pecos |  | 374 | 10K | 400 | — | — |
| CAL | Calusa | 375 Mound Key |  | 375 | 10K | 400 | — | — |

## Settlements

- **Type** — `town` (red circle, 10,000 pop) or `city` (red square, 20,000 pop). The 58 cities are the largest
  towns of the map around 1440.
- **Port** — the settlement sits on the coast.
- **HRE** — inside the Holy Roman Empire.
- **X, Y** — marker centre, in map units (the coordinates of map.svg). The settlement's land is the shape
  `land-ID` in map-base.svg; country borders are drawn wherever two lands belong to different countries.
- **Borders** — settlements an army can march to in one step (every route is listed under both ends). Routes
  through a mountain pass are listed here too; the pass itself is in *Mountain passes*.
- **Straits** — crossings by sea (dashed lines, RULES.md §8).

| ID | Name | Country | Type | Port | HRE | X | Y | Borders | Straits |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Oslo | NOR | town | port |  | 2971 | 366 | 2, 3 |  |
| 2 | Bergen | NOR | town | port |  | 2887 | 357 | 1 |  |
| 3 | Stockholm | SWE | town | port |  | 3087 | 378 | 1, 4 |  |
| 4 | Åbo | SWE | town | port |  | 3153 | 355 | 3, 96 |  |
| 5 | Copenhagen | DEN | town | port |  | 2995 | 454 |  | 6 |
| 6 | Aarhus | DEN | town | port |  | 2960 | 444 | 56 | 5 |
| 7 | Riga | LIV | town | port |  | 3189 | 430 | 8, 10, 73, 379 |  |
| 8 | Reval | LIV | town | port |  | 3194 | 380 | 7, 379 |  |
| 9 | Danzig | TEU | town | port |  | 3098 | 484 | 10, 71 |  |
| 10 | Königsberg | TEU | town | port |  | 3131 | 475 | 7, 9, 70, 73 |  |
| 11 | London | ENG | city | port |  | 2788 | 543 | 12 | 23 |
| 12 | York | ENG | town |  |  | 2775 | 491 | 11, 14 | 13 |
| 13 | Dublin | ENG | town | port |  | 2685 | 503 |  | 12 |
| 14 | Edinburgh | SCO | town | port |  | 2743 | 448 | 12 |  |
| 15 | Paris | FRA | city |  |  | 2827 | 600 | 16, 22, 23, 24 |  |
| 16 | Orléans | FRA | town |  |  | 2819 | 621 | 15, 17, 18, 24 |  |
| 17 | Bourges | FRA | town |  |  | 2826 | 639 | 16, 18, 19, 21, 26 |  |
| 18 | Poitiers | FRA | town |  |  | 2790 | 650 | 16, 17, 19, 25, 29 |  |
| 19 | Toulouse | FRA | city |  |  | 2807 | 716 | 17, 18, 20, 25, 38, 39 |  |
| 20 | Montpellier | FRA | town | port |  | 2850 | 716 | 19, 21, 30, 39 |  |
| 21 | Lyon | FRA | city |  |  | 2868 | 668 | 17, 20, 26, 30, 31, 68 |  |
| 22 | Reims | FRA | town |  |  | 2856 | 592 | 15, 23, 26, 27, 62 |  |
| 23 | Calais | ENG | town | port |  | 2821 | 560 | 15, 22, 24, 27 | 11 |
| 24 | Rouen | ENG | town | port |  | 2806 | 588 | 15, 16, 23, 29 |  |
| 25 | Bordeaux | ENG | town | port |  | 2773 | 689 | 18, 19, 38 |  |
| 26 | Dijon | BUR | town |  |  | 2872 | 634 | 17, 21, 22, 62, 68 |  |
| 27 | Brussels | BUR | city |  | HRE | 2863 | 557 | 22, 23, 28, 59, 62 |  |
| 28 | Amsterdam | BUR | town | port | HRE | 2871 | 527 | 27, 56, 59 |  |
| 29 | Nantes | BRI | town | port |  | 2758 | 636 | 18, 24 |  |
| 30 | Marseille | ANJ | town | port |  | 2880 | 720 | 20, 21, 31 |  |
| 31 | Turin | SAV | town |  | HRE | 2917 | 683 | 21, 30, 44, 48, 68 |  |
| 32 | Toledo | CAS | city |  |  | 2706 | 799 | 33, 34, 35, 36, 38, 40, 42, 43 |  |
| 33 | Seville | CAS | city | port |  | 2668 | 855 | 32, 41, 43 | 99 |
| 34 | Murcia | CAS | town |  |  | 2756 | 841 | 32, 40, 43 |  |
| 35 | Valladolid | CAS | town |  |  | 2696 | 759 | 32, 36, 37, 42 |  |
| 36 | Burgos | CAS | town |  |  | 2715 | 744 | 32, 35, 38 |  |
| 37 | Santiago | CAS | town |  |  | 2630 | 732 | 35, 42 |  |
| 38 | Zaragoza | ARA | town |  |  | 2764 | 759 | 19, 25, 32, 36, 39, 40 |  |
| 39 | Barcelona | ARA | city | port |  | 2816 | 763 | 19, 20, 38 |  |
| 40 | Valencia | ARA | town | port |  | 2769 | 808 | 32, 34, 38 |  |
| 41 | Lisbon | POR | city | port |  | 2613 | 825 | 33, 42 |  |
| 42 | Porto | POR | town | port |  | 2630 | 771 | 32, 35, 37, 41 |  |
| 43 | Granada | GRA | city |  |  | 2711 | 860 | 32, 33, 34 |  |
| 44 | Milan | MIL | city |  | HRE | 2943 | 675 | 31, 46, 48, 66, 68 |  |
| 45 | Venice | VEN | city | port |  | 2997 | 673 | 46, 51, 66, 69, 78 |  |
| 46 | Verona | VEN | town |  |  | 2975 | 675 | 44, 45, 51, 66 |  |
| 47 | Candia | VEN | town | port |  | 3232 | 906 |  | 88 |
| 48 | Genoa | GEN | city | port |  | 2939 | 695 | 31, 44, 51 | 55 |
| 49 | Florence | FLO | city |  |  | 2980 | 714 | 50, 51 |  |
| 50 | Rome | PAP | city |  |  | 3001 | 754 | 49, 52 |  |
| 51 | Bologna | PAP | town |  |  | 2980 | 695 | 45, 46, 48, 49 |  |
| 52 | Naples | NAP | city | port |  | 3035 | 775 | 50, 53 | 54 |
| 53 | Bari | NAP | town | port |  | 3077 | 775 | 52 |  |
| 54 | Palermo | ARA | town | port |  | 3016 | 843 |  | 52 |
| 55 | Cagliari | ARA | town | port |  | 2941 | 811 |  | 48 |
| 56 | Schleswig | DEN | town | port |  | 2951 | 479 | 6, 28, 57, 59 |  |
| 57 | Lübeck | LUB | city | port | HRE | 2970 | 492 | 56, 58, 59, 63 |  |
| 58 | Brandenburg | BRA | town |  | HRE | 2999 | 522 | 57, 60, 71 |  |
| 59 | Cologne | COL | city |  | HRE | 2907 | 555 | 27, 28, 56, 57, 62, 63 |  |
| 60 | Wittenberg | SAX | town |  | HRE | 3003 | 537 | 58, 63, 64, 65, 66, 71 |  |
| 61 | Breslau | SIL | town |  | HRE | 3076 | 552 | 65, 67, 70, 71 |  |
| 62 | Trier | TRI | town |  | HRE | 2901 | 581 | 22, 26, 27, 59, 63, 64, 68 |  |
| 63 | Mainz | MAI | town |  | HRE | 2926 | 574 | 57, 59, 60, 62, 64 |  |
| 64 | Heidelberg | PAL | town |  | HRE | 2937 | 590 | 60, 62, 63, 66, 68 |  |
| 65 | Prague | BOH | city |  | HRE | 3033 | 574 | 60, 61, 66, 67, 69 |  |
| 66 | Munich | BMU | town |  | HRE | 2985 | 616 | 44, 45, 46, 60, 64, 65, 68, 69 |  |
| 67 | Vienna | AUS | city |  | HRE | 3067 | 614 | 61, 65, 69, 70, 76 |  |
| 68 | Bern | SWI | town |  | HRE | 2913 | 642 | 21, 26, 31, 44, 62, 64, 66 |  |
| 69 | Graz | STY | town |  | HRE | 3051 | 639 | 45, 65, 66, 67, 78 |  |
| 70 | Kraków | POL | city |  |  | 3126 | 574 | 10, 61, 67, 71, 72, 76 |  |
| 71 | Poznań | POL | town |  |  | 3074 | 524 | 9, 58, 60, 61, 70 |  |
| 72 | Lwów | POL | town |  |  | 3196 | 579 | 70, 73, 75, 77, 86 |  |
| 73 | Vilnius | LIT | town |  |  | 3210 | 475 | 7, 10, 72, 74, 75, 379 |  |
| 74 | Smolensk | LIT | town |  |  | 3321 | 473 | 73, 75, 93, 96, 377, 378, 379 |  |
| 75 | Kiev | LIT | town |  |  | 3305 | 566 | 72, 73, 74, 86, 98, 378 |  |
| 76 | Buda | HUN | city |  |  | 3113 | 630 | 67, 70, 77, 78, 79 |  |
| 77 | Kolozsvár | HUN | town |  |  | 3192 | 646 | 72, 76, 79, 85, 86 |  |
| 78 | Zagreb | HUN | town |  |  | 3061 | 667 | 45, 69, 76, 79 |  |
| 79 | Belgrade | HUN | town |  |  | 3140 | 689 | 76, 77, 78, 81, 83, 85 |  |
| 80 | Edirne | OTT | city |  |  | 3251 | 759 | 81, 82, 84, 85 |  |
| 81 | Sofia | OTT | town |  |  | 3192 | 736 | 79, 80, 82, 83, 85 |  |
| 82 | Salonica | OTT | town | port |  | 3186 | 780 | 80, 81, 83 |  |
| 83 | Skopje | OTT | town |  |  | 3159 | 752 | 79, 81, 82 |  |
| 84 | Constantinople | BYZ | city | port |  | 3287 | 769 | 80 | 87 |
| 85 | Târgoviște | WAL | town |  |  | 3227 | 687 | 77, 79, 80, 81, 86 |  |
| 86 | Suceava | MOL | town |  |  | 3237 | 627 | 72, 75, 77, 85 |  |
| 87 | Bursa | OTT | city |  |  | 3297 | 792 | 88, 89, 90 | 84 |
| 88 | Smyrna | OTT | town | port |  | 3268 | 831 | 87, 90 | 47 |
| 89 | Ankara | OTT | town |  |  | 3365 | 798 | 87, 90, 91, 108 |  |
| 90 | Konya | KAR | town |  |  | 3362 | 844 | 87, 88, 89, 108 |  |
| 91 | Trebizond | TRE | town | port |  | 3488 | 779 | 89, 92, 98, 108, 119 |  |
| 92 | Diyarbakır | AQQ | town |  |  | 3502 | 843 | 91, 108, 116, 117, 119 |  |
| 93 | Moscow | MOS | city |  |  | 3410 | 453 | 74, 94, 95, 377, 378 |  |
| 94 | Vladimir | MOS | town |  |  | 3454 | 445 | 93, 95, 378, 380 |  |
| 95 | Vologda | MOS | town |  |  | 3436 | 381 | 93, 94, 96, 97, 377, 380 |  |
| 96 | Novgorod | NOV | city |  |  | 3300 | 395 | 4, 74, 95, 97, 377, 379 |  |
| 97 | Kholmogory | NOV | town |  |  | 3445 | 280 | 95, 96, 380, 381, 397 |  |
| 98 | Azak | GHO | town | port |  | 3467 | 639 | 75, 91, 119, 132, 378 |  |
| 99 | Fez | MRC | city |  |  | 2682 | 930 | 100, 101 | 33 |
| 100 | Marrakesh | MRC | town |  |  | 2624 | 985 | 99 |  |
| 101 | Tlemcen | TLE | town |  |  | 2750 | 911 | 99, 102 |  |
| 102 | Tunis | TUN | city | port |  | 2958 | 869 | 101, 103 |  |
| 103 | Tripoli | TUN | town | port |  | 3012 | 960 | 102 |  |
| 104 | Cairo | MAM | city |  |  | 3350 | 1020 | 105, 106, 309 |  |
| 105 | Alexandria | MAM | town | port |  | 3328 | 998 | 104 |  |
| 106 | Jerusalem | MAM | town |  |  | 3421 | 981 | 104, 107, 109 |  |
| 107 | Damascus | MAM | city |  |  | 3438 | 942 | 106, 108, 117 |  |
| 108 | Aleppo | MAM | town |  |  | 3449 | 882 | 89, 90, 91, 92, 107, 117 |  |
| 109 | Mecca | HEJ | town |  |  | 3521 | 1215 | 106, 112 |  |
| 110 | Ta'izz | YEM | town |  |  | 3609 | 1391 | 111, 112 |  |
| 111 | Aden | YEM | town | port |  | 3628 | 1401 | 110, 112 | 314 |
| 112 | Sana'a | ZAY | town |  |  | 3611 | 1351 | 109, 110, 111, 113 |  |
| 113 | Nizwa | OMN | town |  |  | 3854 | 1181 | 112, 114, 118 |  |
| 114 | Muscat | HOR | town | port |  | 3869 | 1169 | 113 |  |
| 115 | Hormuz | HOR | town | port |  | 3826 | 1085 | 121, 126, 128, 304 |  |
| 116 | Tabriz | QAR | city |  |  | 3610 | 839 | 92, 117, 119, 120, 125 |  |
| 117 | Baghdad | QAR | city |  |  | 3586 | 947 | 92, 107, 108, 116, 118, 125 |  |
| 118 | Basra | QAR | town | port |  | 3656 | 1010 | 113, 117, 125, 126 |  |
| 119 | Tbilisi | GEO | town |  |  | 3574 | 758 | 91, 92, 98, 116, 120, 132, 133 |  |
| 120 | Shamakhi | SHI | town |  |  | 3645 | 782 | 116, 119 |  |
| 121 | Herat | TIM | city |  |  | 3910 | 923 | 115, 122, 123, 124, 127, 128 |  |
| 122 | Samarkand | TRX | city |  |  | 3976 | 804 | 121, 123, 127, 129 |  |
| 123 | Bukhara | TRX | town |  |  | 3930 | 801 | 121, 122, 124, 129, 133 |  |
| 124 | Mashhad | TIM | town |  |  | 3856 | 879 | 121, 123, 125, 133 |  |
| 125 | Isfahan | FRS | city |  |  | 3722 | 962 | 116, 117, 118, 124, 126 |  |
| 126 | Shiraz | FRS | city |  |  | 3746 | 1030 | 115, 118, 125 |  |
| 127 | Kabul | TIM | town |  |  | 4037 | 919 | 121, 122, 128, 129, 134, 271, 303 |  |
| 128 | Kandahar | TIM | town |  |  | 3984 | 985 | 115, 121, 127, 257, 271, 304 |  |
| 129 | Tashkent | TRX | town |  |  | 4009 | 767 | 122, 123, 127, 134 |  |
| 130 | Chimgi-Tura | UZB | town |  |  | 3858 | 423 | 131, 133, 134, 136, 381, 396, 397 |  |
| 131 | Kazan | KAZ | town |  |  | 3598 | 452 | 130, 132, 133, 380, 381 |  |
| 132 | Sarai | GHO | town |  |  | 3556 | 606 | 98, 119, 131, 133, 378, 380 |  |
| 133 | Astrakhan | GHO | town |  |  | 3616 | 655 | 119, 123, 124, 130, 131, 132 |  |
| 134 | Kashgar | MOG | town |  |  | 4138 | 808 | 127, 129, 130, 135, 136, 139, 303 |  |
| 135 | Turfan | MOG | town |  |  | 4352 | 730 | 134, 136, 139 |  |
| 136 | Khovd | OIR | town |  |  | 4359 | 619 | 130, 134, 135, 137, 139 |  |
| 137 | Karakorum | OIR | town |  |  | 4558 | 637 | 136, 138, 139 |  |
| 138 | Kherlen | NYU | town |  |  | 4669 | 628 | 137, 195 |  |
| 139 | Hami | KDL | town |  |  | 4429 | 733 | 134, 135, 136, 137, 168, 303 |  |
| 140 | Lhasa | TIB | town |  |  | 4461 | 1029 | 141, 305, 308 |  |
| 141 | Shigatse | TIB | town |  |  | 4422 | 1038 | 140, 306, 308 |  |
| 142 | Beijing | MNG | city |  |  | 4858 | 799 | 163, 193, 195, 196 |  |
| 143 | Nanjing | MNG | city |  |  | 4960 | 975 | 145, 172, 173, 184, 186, 187 |  |
| 144 | Hangzhou | MNG | city | port |  | 4996 | 1015 | 145, 173, 174, 203 |  |
| 145 | Suzhou | MNG | city |  |  | 4998 | 992 | 143, 144 |  |
| 146 | Kaifeng | MNG | city |  |  | 4860 | 913 | 161, 171, 185, 201, 202 |  |
| 147 | Xi'an | MNG | city |  |  | 4765 | 925 | 169, 171, 198, 199, 200, 202 |  |
| 148 | Chengdu | MNG | city |  |  | 4696 | 1006 | 158, 165, 169, 181, 197, 305 |  |
| 149 | Wuchang | MNG | city |  |  | 4886 | 1009 | 170, 172, 176, 186, 187, 188, 202 |  |
| 150 | Changsha | MNG | town |  |  | 4875 | 1062 | 151, 188, 189, 190 |  |
| 151 | Nanchang | MNG | town |  |  | 4927 | 1051 | 150, 152, 173, 176, 177, 190, 203 |  |
| 152 | Fuzhou | MNG | town | port |  | 5005 | 1110 | 151, 153, 175, 177, 203 |  |
| 153 | Quanzhou | MNG | town | port |  | 4996 | 1134 | 152, 177, 178 | 249 |
| 154 | Guangzhou | MNG | city | port |  | 4905 | 1176 | 177, 178, 179, 191 |  |
| 155 | Guilin | MNG | town |  |  | 4840 | 1128 | 157, 179, 180, 189, 190 |  |
| 156 | Kunming | MNG | town |  |  | 4698 | 1133 | 157, 181, 197, 223, 234, 237 |  |
| 157 | Guiyang | MNG | town |  |  | 4764 | 1097 | 155, 156, 158, 180, 189, 197 |  |
| 158 | Chongqing | MNG | town |  |  | 4748 | 1031 | 148, 157, 169, 197, 198 |  |
| 159 | Taiyuan | MNG | town |  |  | 4805 | 844 | 160, 182, 194, 199, 200, 201 |  |
| 160 | Datong | MNG | town |  |  | 4801 | 795 | 159, 182, 194, 195 |  |
| 161 | Jinan | MNG | town |  |  | 4895 | 871 | 146, 162, 163, 183, 185 |  |
| 162 | Dengzhou | MNG | town | port |  | 4956 | 858 | 161, 185 |  |
| 163 | Tianjin | MNG | town | port |  | 4879 | 816 | 142, 161, 183, 193, 196 |  |
| 164 | Liaoyang | MNG | town |  |  | 4967 | 768 | 196, 209 |  |
| 165 | Lanzhou | MNG | town |  |  | 4660 | 885 | 148, 166, 167, 169, 199, 305 |  |
| 166 | Yinchuan | MNG | town |  |  | 4688 | 831 | 165, 167, 182, 199 |  |
| 167 | Zhangye | MNG | town |  |  | 4580 | 820 | 165, 166, 168 |  |
| 168 | Jiuquan | MNG | town |  |  | 4540 | 802 | 139, 167 |  |
| 169 | Hanzhong | MNG | town |  |  | 4737 | 952 | 147, 148, 158, 165, 198, 199 |  |
| 170 | Xiangyang | MNG | town |  |  | 4837 | 976 | 149, 189, 198, 202 |  |
| 171 | Luoyang | MNG | town |  |  | 4826 | 917 | 146, 147, 200, 201, 202 |  |
| 172 | Anqing | MNG | town |  |  | 4937 | 1009 | 143, 149, 173, 176, 187 |  |
| 173 | Huizhou | MNG | town |  |  | 4967 | 1024 | 143, 144, 151, 172, 176, 203 |  |
| 174 | Ningbo | MNG | town | port |  | 5025 | 1024 | 144, 175, 203 |  |
| 175 | Wenzhou | MNG | town | port |  | 5020 | 1066 | 152, 174, 203 |  |
| 176 | Jiujiang | MNG | town |  |  | 4923 | 1028 | 149, 151, 172, 173, 188 |  |
| 177 | Ganzhou | MNG | town |  |  | 4924 | 1115 | 151, 152, 153, 154, 178, 179, 190 |  |
| 178 | Chaozhou | MNG | town | port |  | 4966 | 1164 | 153, 154, 177 |  |
| 179 | Wuzhou | MNG | town |  |  | 4866 | 1168 | 154, 155, 177, 180, 191 |  |
| 180 | Nanning | MNG | town |  |  | 4813 | 1183 | 155, 157, 179, 191, 223 |  |
| 181 | Dali | MNG | town |  |  | 4650 | 1121 | 148, 156, 197, 237, 238, 305 |  |
| 182 | Yulin | MNG | town |  |  | 4751 | 835 | 159, 160, 166, 199 |  |
| 183 | Linqing | MNG | town |  |  | 4870 | 867 | 161, 163, 193, 194, 201 |  |
| 184 | Huai'an | MNG | town |  |  | 4956 | 942 | 143, 185, 186 |  |
| 185 | Xuzhou | MNG | town |  |  | 4915 | 925 | 146, 161, 162, 184, 186, 202 |  |
| 186 | Fengyang | MNG | town |  |  | 4932 | 957 | 143, 149, 184, 185, 187 |  |
| 187 | Hefei | MNG | town |  |  | 4933 | 980 | 143, 149, 172, 186 |  |
| 188 | Yueyang | MNG | town |  |  | 4871 | 1036 | 149, 150, 176, 189 |  |
| 189 | Changde | MNG | town |  |  | 4847 | 1043 | 150, 155, 157, 170, 188, 190, 198 |  |
| 190 | Hengyang | MNG | town |  |  | 4875 | 1091 | 150, 151, 155, 177, 189 |  |
| 191 | Leizhou | MNG | town | port |  | 4855 | 1226 | 154, 179, 180 | 192 |
| 192 | Qiongzhou | MNG | town | port |  | 4862 | 1250 |  | 191 |
| 193 | Baoding | MNG | town |  |  | 4850 | 822 | 142, 163, 183, 194, 195 |  |
| 194 | Zhengding | MNG | town |  |  | 4839 | 838 | 159, 160, 183, 193, 201 |  |
| 195 | Xuanfu | MNG | town |  |  | 4828 | 783 | 138, 142, 160, 193 |  |
| 196 | Shanhaiguan | MNG | town | port |  | 4915 | 794 | 142, 163, 164 |  |
| 197 | Luzhou | MNG | town |  |  | 4731 | 1047 | 148, 156, 157, 158, 181 |  |
| 198 | Kuizhou | MNG | town |  |  | 4795 | 998 | 147, 158, 169, 170, 189, 202 |  |
| 199 | Yan'an | MNG | town |  |  | 4759 | 873 | 147, 159, 165, 166, 169, 182, 200 |  |
| 200 | Pingyang | MNG | town |  |  | 4799 | 884 | 147, 159, 171, 199, 201 |  |
| 201 | Zhangde | MNG | town |  |  | 4851 | 884 | 146, 159, 171, 183, 194, 200 |  |
| 202 | Nanyang | MNG | town |  |  | 4839 | 954 | 146, 147, 149, 170, 171, 185, 198 |  |
| 203 | Jinhua | MNG | town |  |  | 4994 | 1042 | 144, 151, 152, 173, 174, 175 |  |
| 204 | Hanseong | JOS | city |  |  | 5068 | 851 | 205, 207, 208 |  |
| 205 | Pyongyang | JOS | town |  |  | 5033 | 818 | 204, 208, 209 |  |
| 206 | Gyeongju | JOS | town |  |  | 5123 | 890 | 207 | 220 |
| 207 | Jeonju | JOS | town |  |  | 5085 | 890 | 204, 206 |  |
| 208 | Hamhung | JOS | town |  |  | 5057 | 798 | 204, 205, 209 |  |
| 209 | Jianzhou | JIA | town |  |  | 4995 | 758 | 164, 205, 208 |  |
| 210 | Kyoto | JPN | city |  |  | 5249 | 908 | 211, 214, 217, 218 |  |
| 211 | Kiyosu | JPN | town |  |  | 5267 | 904 | 210, 212, 213, 214 |  |
| 212 | Kamakura | JPN | town | port |  | 5315 | 901 | 211, 213, 215 |  |
| 213 | Kasugayama | JPN | town |  |  | 5275 | 860 | 211, 212, 214, 215 |  |
| 214 | Kaga | JPN | town |  |  | 5255 | 873 | 210, 211, 213 |  |
| 215 | Hiraizumi | JPN | town |  |  | 5309 | 819 | 212, 213, 216 |  |
| 216 | Tosaminato | JPN | town | port |  | 5276 | 773 | 215 |  |
| 217 | Fukuoka | JPN | town |  |  | 5218 | 916 | 210, 218, 219 |  |
| 218 | Ōtakasaka | JPN | town | port |  | 5220 | 941 | 210, 217 |  |
| 219 | Yamaguchi | OUC | town |  |  | 5177 | 927 | 217 |  |
| 220 | Hakata | OUC | town | port |  | 5165 | 943 | 221 | 206 |
| 221 | Kagoshima | SHM | town | port |  | 5180 | 985 | 220 | 222 |
| 222 | Shuri | RYU | town | port |  | 5165 | 1099 |  | 221 |
| 223 | Thăng Long | DVT | city |  |  | 4773 | 1224 | 156, 180, 224, 234 |  |
| 224 | Thanh Hóa | DVT | town |  |  | 4773 | 1251 | 223, 225, 234, 235 |  |
| 225 | Vinh | DVT | town | port |  | 4778 | 1276 | 224, 226, 229, 235 |  |
| 226 | Vijaya | CHA | town | port |  | 4855 | 1384 | 225, 227, 228, 229 |  |
| 227 | Panduranga | CHA | town | port |  | 4855 | 1436 | 226, 228 |  |
| 228 | Phnom Penh | KHM | town |  |  | 4782 | 1436 | 226, 227, 229 |  |
| 229 | Angkor | KHM | town |  |  | 4758 | 1395 | 225, 226, 228, 230, 235 |  |
| 230 | Ayutthaya | AYU | city |  |  | 4693 | 1374 | 229, 231, 232, 235, 241 |  |
| 231 | Phitsanulok | AYU | town |  |  | 4680 | 1318 | 230, 233, 235, 241 |  |
| 232 | Nakhon Si Thammarat | AYU | town | port |  | 4690 | 1507 | 230, 243 |  |
| 233 | Chiang Mai | LNA | town |  |  | 4650 | 1274 | 231, 234, 236, 237, 239, 240, 241 |  |
| 234 | Luang Prabang | LXA | town |  |  | 4707 | 1249 | 156, 223, 224, 233, 235, 237 |  |
| 235 | Vientiane | LXA | town |  |  | 4722 | 1292 | 224, 225, 229, 230, 231, 234 |  |
| 236 | Ava | AVA | town |  |  | 4583 | 1205 | 233, 237, 238, 239, 242, 276 |  |
| 237 | Möng Mao | MMO | town |  |  | 4611 | 1157 | 156, 181, 233, 234, 236, 238 |  |
| 238 | Möng Yang | MMO | town |  |  | 4580 | 1139 | 181, 236, 237, 268, 276, 305 |  |
| 239 | Prome | AVA | town |  |  | 4579 | 1273 | 233, 236, 240, 242 |  |
| 240 | Pegu | HAN | town |  |  | 4607 | 1307 | 233, 239, 241 |  |
| 241 | Martaban | HAN | town | port |  | 4630 | 1325 | 230, 231, 233, 240 |  |
| 242 | Mrauk U | ARK | town |  |  | 4535 | 1233 | 236, 239, 276 |  |
| 243 | Malacca | MLC | town | port |  | 4743 | 1643 | 232 | 244, 248 |
| 244 | Samudera | SAM | town | port |  | 4641 | 1582 | 246 | 243 |
| 245 | Trowulan | MJP | city |  |  | 4933 | 1865 | 247 | 250 |
| 246 | Palembang | MJP | town | port |  | 4789 | 1762 | 244 | 247 |
| 247 | Pakuan | SUN | town |  |  | 4826 | 1843 | 245 | 246 |
| 248 | Brunei | BRN | town | port |  | 4986 | 1590 |  | 243 |
| 249 | Tondo | TON | town | port |  | 5083 | 1368 |  | 153 |
| 250 | Malangke | LUW | town | port |  | 5098 | 1757 |  | 245, 251 |
| 251 | Ternate | TER | town | port |  | 5231 | 1680 |  | 250 |
| 252 | Awadh | JAU | town |  |  | 4307 | 1094 | 254, 272, 273, 306 |  |
| 253 | Bihar | JAU | town |  |  | 4375 | 1130 | 272, 274, 277, 278, 306, 307, 308 |  |
| 254 | Kalpi | JAU | town |  |  | 4263 | 1109 | 252, 272, 273, 281, 302, 307 |  |
| 255 | Sirhind | LOD | town |  |  | 4184 | 1007 | 269, 270, 271, 301, 303 |  |
| 256 | Ajmer | MEW | town |  |  | 4166 | 1101 | 269, 300, 301, 302 |  |
| 257 | Jaisalmer | JSL | town |  |  | 4095 | 1091 | 128, 271, 301, 304 |  |
| 258 | Broach | GUJ | town | port |  | 4148 | 1208 | 259, 280, 282, 283, 286 |  |
| 259 | Champaner | CHP | town |  |  | 4157 | 1191 | 258, 260, 280, 282, 300 |  |
| 260 | Ujjain | MLW | town |  |  | 4197 | 1175 | 259, 280, 281, 284, 300 |  |
| 261 | Gulbarga | BAH | town |  |  | 4232 | 1307 | 263, 264, 285, 286, 287, 288, 289 |  |
| 262 | Warangal | BAH | town |  |  | 4283 | 1292 | 278, 279, 284, 285, 287, 307 |  |
| 263 | Raichur | BAH | town |  |  | 4244 | 1332 | 261, 287, 289, 290, 291 |  |
| 264 | Goa | VIJ | town | port |  | 4181 | 1346 | 261, 288, 289, 295 |  |
| 265 | Kanchipuram | VIJ | town |  |  | 4295 | 1408 | 266, 291, 293 |  |
| 266 | Thanjavur | VIJ | town |  |  | 4287 | 1454 | 265, 292, 293 |  |
| 267 | Cochin | COC | town | port |  | 4236 | 1472 | 292, 296, 297 |  |
| 268 | Sylhet | BEN | town |  |  | 4495 | 1136 | 238, 275, 276, 305, 308 |  |
| 269 | Delhi | DEL | city |  |  | 4207 | 1053 | 255, 256, 273, 302 |  |
| 270 | Lahore | LOD | city |  |  | 4143 | 986 | 255, 271, 303 |  |
| 271 | Multan | DEL | town |  |  | 4095 | 1017 | 127, 128, 255, 257, 270, 301, 303 |  |
| 272 | Jaunpur | JAU | city |  |  | 4320 | 1117 | 252, 253, 254, 306, 307 |  |
| 273 | Kannauj | JAU | town |  |  | 4263 | 1088 | 252, 254, 269, 302 |  |
| 274 | Pandua | BEN | city |  |  | 4425 | 1137 | 253, 275, 277, 308 |  |
| 275 | Sonargaon | BEN | town |  |  | 4476 | 1165 | 268, 274, 276, 277 |  |
| 276 | Chittagong | BEN | town | port |  | 4504 | 1191 | 236, 238, 242, 268, 275 |  |
| 277 | Satgaon | BEN | town | port |  | 4436 | 1180 | 253, 274, 275, 278 |  |
| 278 | Cuttack | ORI | town |  |  | 4396 | 1236 | 253, 262, 277, 279, 307 |  |
| 279 | Rajahmundry | ORI | town |  |  | 4327 | 1314 | 262, 278, 287, 291 |  |
| 280 | Mandu | MLW | town |  |  | 4192 | 1194 | 258, 259, 260, 284 |  |
| 281 | Chanderi | MLW | town |  |  | 4237 | 1140 | 254, 260, 300, 302, 307 |  |
| 282 | Ahmedabad | GUJ | city |  |  | 4137 | 1179 | 258, 259, 283, 300, 301, 304 |  |
| 283 | Diu | GUJ | town | port |  | 4115 | 1222 | 258, 282 |  |
| 284 | Burhanpur | KHA | town |  |  | 4211 | 1217 | 260, 262, 280, 285, 286, 307 |  |
| 285 | Bidar | BAH | city |  |  | 4244 | 1294 | 261, 262, 284, 286, 287 |  |
| 286 | Daulatabad | BAH | town |  |  | 4195 | 1248 | 258, 261, 284, 285, 288 |  |
| 287 | Golconda | BAH | town |  |  | 4261 | 1306 | 261, 262, 263, 279, 285 |  |
| 288 | Dabhol | BAH | town | port |  | 4165 | 1300 | 261, 264, 286 |  |
| 289 | Vijayanagara | VIJ | city |  |  | 4228 | 1352 | 261, 263, 264, 290, 295 |  |
| 290 | Penukonda | VIJ | town |  |  | 4253 | 1380 | 263, 289, 291, 293, 294 |  |
| 291 | Chandragiri | VIJ | town |  |  | 4286 | 1391 | 263, 265, 279, 290, 293 |  |
| 292 | Madurai | VIJ | town |  |  | 4269 | 1473 | 266, 267, 296, 297 | 299 |
| 293 | Srirangapatna | VIJ | town |  |  | 4237 | 1417 | 265, 266, 290, 291, 294, 296 |  |
| 294 | Mangalore | VIJ | town | port |  | 4204 | 1404 | 290, 293, 295, 296 |  |
| 295 | Honavar | VIJ | town | port |  | 4192 | 1375 | 264, 289, 294 |  |
| 296 | Calicut | CLT | town | port |  | 4225 | 1441 | 267, 292, 293, 294 |  |
| 297 | Kollam | VND | town | port |  | 4243 | 1495 | 267, 292 |  |
| 298 | Kotte | KOT | town | port |  | 4309 | 1539 | 299 |  |
| 299 | Jaffna | JAF | town | port |  | 4311 | 1487 | 298 | 292 |
| 300 | Chittor | MEW | town |  |  | 4171 | 1137 | 256, 259, 260, 281, 282, 301, 302 |  |
| 301 | Mandore | MEW | town |  |  | 4137 | 1104 | 255, 256, 257, 271, 282, 300 |  |
| 302 | Gwalior | GWA | town |  |  | 4233 | 1107 | 254, 256, 269, 273, 281, 300 |  |
| 303 | Srinagar | KSH | town |  |  | 4141 | 929 | 127, 134, 139, 255, 270, 271 |  |
| 304 | Thatta | SND | town | port |  | 4045 | 1140 | 115, 128, 257, 282 |  |
| 305 | Charaideo | AHO | town |  |  | 4540 | 1089 | 140, 148, 165, 181, 238, 268, 308 |  |
| 306 | Kathmandu | NEP | town |  |  | 4362 | 1073 | 141, 252, 253, 272, 308 |  |
| 307 | Garha | GON | town |  |  | 4276 | 1176 | 253, 254, 262, 272, 278, 281, 284 |  |
| 308 | Kamatapur | KMT | town |  |  | 4444 | 1105 | 140, 141, 253, 268, 274, 305, 306 |  |
| 309 | Soba | ALW | town |  |  | 3390 | 1348 | 104, 311, 312, 324, 335 |  |
| 310 | Tegulet | ETH | town |  |  | 3525 | 1479 | 312, 313, 314, 324 |  |
| 311 | Aksum | ETH | town |  |  | 3507 | 1379 | 309, 312 |  |
| 312 | Lalibela | ETH | town |  |  | 3514 | 1426 | 309, 310, 311, 314 |  |
| 313 | Dakkar | ADA | town |  |  | 3575 | 1487 | 310, 314, 315 |  |
| 314 | Zeila | ADA | town | port |  | 3598 | 1446 | 310, 312, 313 | 111 |
| 315 | Mogadishu | AJU | town | port |  | 3638 | 1648 | 313, 317, 324 |  |
| 316 | Mombasa | MOM | town | port |  | 3527 | 1783 | 317, 318, 324 |  |
| 317 | Malindi | MLN | town | port |  | 3538 | 1768 | 315, 316 |  |
| 318 | Kilwa | KIL | town | port |  | 3521 | 1896 | 316, 319, 321, 324, 395 |  |
| 319 | Sofala | KIL | town | port |  | 3426 | 2148 | 318, 320, 321, 395 |  |
| 320 | Great Zimbabwe | ZIM | town |  |  | 3353 | 2150 | 319, 321, 323, 391 |  |
| 321 | Zvongombe | MUT | town |  |  | 3363 | 2061 | 318, 319, 320, 323, 324 |  |
| 322 | Mbanza Kongo | KON | town |  |  | 3037 | 1836 | 323, 338, 394 |  |
| 323 | Kabasa | NDO | town |  |  | 3067 | 1902 | 320, 321, 322, 324, 394 |  |
| 324 | Mubende | KIT | town |  |  | 3370 | 1683 | 309, 310, 315, 316, 318, 321, 323, 325, 335 |  |
| 325 | Bornu | KNB | town |  |  | 3007 | 1402 | 324, 326, 335, 336, 338 |  |
| 326 | Kano | HAU | town |  |  | 2927 | 1427 | 325, 327, 333, 334, 336 |  |
| 327 | Gao | SON | town |  |  | 2764 | 1331 | 326, 328, 331, 334, 336 |  |
| 328 | Timbuktu | TUA | town |  |  | 2707 | 1319 | 327, 330 |  |
| 329 | Niani | MAL | town |  |  | 2601 | 1440 | 330, 332, 337 |  |
| 330 | Djenné | MAL | town |  |  | 2676 | 1384 | 328, 329, 331, 332 |  |
| 331 | Ouagadougou | MSI | town |  |  | 2734 | 1418 | 327, 330, 334, 337 |  |
| 332 | Linguère | JOL | town |  |  | 2475 | 1350 | 329, 330 |  |
| 333 | Benin | EDO | town |  |  | 2871 | 1554 | 326, 334, 338 |  |
| 334 | Oyo-Ile | OYO | town |  |  | 2845 | 1494 | 326, 327, 331, 333, 337 |  |
| 335 | Ain Farah | DAR | town |  |  | 3216 | 1359 | 309, 324, 325 |  |
| 336 | Agadez | AIR | town |  |  | 2917 | 1315 | 325, 326, 327 |  |
| 337 | Bono Manso | BON | town |  |  | 2727 | 1520 | 329, 331, 334 |  |
| 338 | Loango | LOA | town | port |  | 2991 | 1798 | 322, 325, 333 |  |
| 339 | Tenochtitlan | AZT | city |  |  | 880 | 1260 | 342, 343, 345, 347 |  |
| 340 | Cempoala | TOT | town | port |  | 932 | 1259 | 341, 342, 347 |  |
| 341 | Tochtepec | TCH | town |  |  | 932 | 1290 | 340, 342, 346, 349, 350 |  |
| 342 | Tlaxcala | TLX | town |  |  | 896 | 1262 | 339, 340, 341, 346, 347 |  |
| 343 | Tzintzuntzan | PUR | town |  |  | 834 | 1255 | 339, 344, 345, 347 |  |
| 344 | Zacatecas | ZCT | town |  |  | 829 | 1184 | 343, 347, 374 |  |
| 345 | Tututepec | MIX | town |  |  | 898 | 1332 | 339, 343, 346 |  |
| 346 | Zaachila | ZAP | town |  |  | 916 | 1315 | 341, 342, 345, 349 |  |
| 347 | Tamuín | HUA | town |  |  | 897 | 1202 | 339, 340, 342, 343, 344, 373, 374 |  |
| 348 | Mayapan | MAY | town |  |  | 1068 | 1233 | 350 |  |
| 349 | Q'umarkaj | QUI | town |  |  | 1017 | 1359 | 341, 346, 350, 351 |  |
| 350 | Nojpetén | ITZ | town |  |  | 1047 | 1316 | 341, 348, 349, 351 |  |
| 351 | Cuzcatlán | PIP | town |  |  | 1051 | 1388 | 349, 350, 352 |  |
| 352 | Bacatá | MUI | town |  |  | 1329 | 1590 | 351, 353, 362 |  |
| 353 | Hunza | ZAQ | town |  |  | 1344 | 1572 | 352, 366 |  |
| 354 | Cusco | INC | city |  |  | 1382 | 1999 | 355, 356 |  |
| 355 | Vilcashuamán | INC | town |  |  | 1344 | 2002 | 354, 356, 361 |  |
| 356 | Hatuncolla | COA | town |  |  | 1421 | 2046 | 354, 355, 357 |  |
| 357 | Potosí | CRC | town |  |  | 1515 | 2135 | 356, 364, 367 |  |
| 358 | Chan Chan | CHM | town | port |  | 1242 | 1876 | 359, 361 |  |
| 359 | Lambayeque | CHM | town | port |  | 1221 | 1845 | 358, 360, 363 |  |
| 360 | Tumbes | CHM | town | port |  | 1205 | 1776 | 359, 363 |  |
| 361 | Chincha | CHI | town | port |  | 1302 | 1996 | 355, 358 |  |
| 362 | Quito | QTO | town |  |  | 1242 | 1700 | 352, 363 |  |
| 363 | Guapondelig | CNR | town |  |  | 1233 | 1761 | 359, 360, 362 |  |
| 364 | Copiapó | DIA | town |  |  | 1456 | 2310 | 357, 365, 367 |  |
| 365 | Arauco | MAP | town | port |  | 1458 | 2533 | 364 |  |
| 366 | Guanabara | TUP | town | port |  | 1949 | 2207 | 353, 367, 387, 389 |  |
| 367 | Lambaré | GUA | town |  |  | 1686 | 2264 | 357, 364, 366, 389, 390 |  |
| 368 | Jaragua | TAI | town | port |  | 1388 | 1281 |  | 369 |
| 369 | Maisí | TAI | town | port |  | 1348 | 1241 |  | 368 |
| 370 | Onondaga | IRO | town |  |  | 1439 | 729 | 371, 382, 384, 385 |  |
| 371 | Werowocomoco | ALG | town |  |  | 1389 | 855 | 370, 372, 385 |  |
| 372 | Coosa | COS | town |  |  | 1224 | 918 | 371, 373, 375, 386 |  |
| 373 | Natchez | NAT | town |  |  | 1086 | 986 | 347, 372, 374 |  |
| 374 | Pecos | PUE | town |  |  | 853 | 896 | 344, 347, 373 |  |
| 375 | Mound Key | CAL | town | port |  | 1238 | 1101 | 372, 386 |  |
| 376 | Banda Neira | BAN | town | port |  | 5275 | 1798 |  |  |
| 377 | Tver | TVE | town |  |  | 3379 | 429 | 74, 93, 95, 96 |  |
| 378 | Ryazan | RYA | town |  |  | 3448 | 476 | 74, 75, 93, 94, 98, 132, 380 |  |
| 379 | Pskov | PSK | town |  |  | 3254 | 409 | 7, 8, 73, 74, 96 |  |
| 380 | Nizhny Novgorod | MOS | town |  |  | 3512 | 441 | 94, 95, 97, 131, 132, 378 |  |
| 381 | Cherdyn | PRM | town |  |  | 3694 | 356 | 97, 130, 131 |  |
| 382 | Quebec | — | site | port |  | 1554 | 645 | 370, 383 |  |
| 383 | Port Royal | — | site | port |  | 1638 | 691 | 382 |  |
| 384 | Plymouth | — | site | port |  | 1529 | 753 | 370, 385 |  |
| 385 | New Amsterdam | — | site | port |  | 1461 | 780 | 370, 371, 384 |  |
| 386 | St Augustine | — | site | port |  | 1261 | 1025 | 372, 375 |  |
| 387 | Bahia | — | site | port |  | 2021 | 1983 | 366, 388 |  |
| 388 | Recife | — | site | port |  | 2084 | 1876 | 387 |  |
| 389 | São Vicente | — | site | port |  | 1892 | 2232 | 366, 367 |  |
| 390 | Buenos Aires | — | site | port |  | 1708 | 2474 | 367 |  |
| 391 | Cape Town | — | site | port |  | 3115 | 2456 | 320 |  |
| 392 | Fort Dauphin | — | site | port |  | 3649 | 2254 |  |  |
| 393 | Okhotsk | — | site | port |  | 5080 | 376 | 398 |  |
| 394 | Luanda | — | site | port |  | 3022 | 1891 | 322, 323 |  |
| 395 | Mozambique Island | — | site | port |  | 3539 | 2032 | 318, 319 |  |
| 396 | Tomsk | — | site |  |  | 4178 | 437 | 130, 398 |  |
| 397 | Mangazeya | — | site |  |  | 4046 | 233 | 97, 130, 398 |  |
| 398 | Yakutsk | — | site |  |  | 4828 | 323 | 393, 396, 397 |  |

## Mountain passes

Yellow triangles on the map. Every route listed runs settlement → pass → settlement. A pass belongs to whoever
owns the settlement whose land it lies in (RULES.md §8). *Pass, X, Y and Routes are data; the other columns are
generated from where the pass lies.*

| Pass | X | Y | Routes | In the land of | Owner at start |
|---|---|---|---|---|---|
| P1 | 2771 | 734 | 19-38 | 38 Zaragoza | ARA Aragon |
| P2 | 2903 | 679 | 21-31 | 31 Turin | SAV Savoy |
| P3 | 2983 | 641 | 46-66 | 66 Munich | BMU Bavaria |
| P4 | 2980 | 705 | 49-51 | 51 Bologna | PAP Papal States |
| P5 | 2831 | 741 | 20-39 | 39 Barcelona | ARA Aragon |
| P6 | 3058 | 627 | 67-69 | 69 Graz | STY Inner Austria |
| P7 | 3157 | 588 | 70-76 | 70 Kraków | POL Poland |
| P8 | 3182 | 602 | 72-77 | 72 Lwów | POL Poland |
| P9 | 3225 | 707 | 81-85 | 85 Târgoviște | WAL Wallachia |
| P10 | 3404 | 857 | 90-108 | 90 Konya | KAR Karaman |
| P11 | 3568 | 735 | 119-132 | 119 Tbilisi | GEO Georgia |
| P12 | 3621 | 922 | 117-125 | 117 Baghdad | QAR Qara Qoyunlu |
| P13 | 4029 | 904 | 122-127, 127-129 | 127 Kabul | TIM Timurid Empire |
| P14 | 4074 | 929 | 127-271 | 127 Kabul | TIM Timurid Empire |
| P15 | 4023 | 1030 | 128-304 | 128 Kandahar | TIM Timurid Empire |
| P16 | 4190 | 897 | 134-303 | 303 Srinagar | KSH Kashmir |
| P17 | 4092 | 794 | 129-134 | 134 Kashgar | MOG Moghulistan |
| P18 | 4361 | 1060 | 141-306 | 306 Kathmandu | NEP Nepal |
| P19 | 4430 | 1080 | 140-308 | 308 Kamatapur | KMT Kamata |
| P20 | 4716 | 972 | 148-169 | 169 Hanzhong | MNG Ming |
| P21 | 4750 | 936 | 147-169 | 147 Xi'an | MNG Ming |
| P22 | 1369 | 1996 | 354-355 | 354 Cusco | INC Inca |
| P23 | 1281 | 1651 | 352-362 | 362 Quito | QTO Quito |

## Route bends

A route is drawn straight, and the script bends it by itself only where the straight line would leave its
countries' land. List a route here to bend it through points of your own. *All columns are data.* Points are x,y
in map units, in order from the lower-numbered settlement; the route's length (and so its marching time) follows
the bend.

| Route | Through | Why |
|---|---|---|

## Mountains

Decoration only — mountains have no rules effect outside the passes. Apex positions (x,y in map units);
`node tools/map.js scenarios/world-tmp mountains` moves any that touch something else.

```
3071,206  3020,264  2947,323  4290,600  4334,633  3083,683  1523,703  4283,706
4221,717  4180,724  4107,747  1442,754  1377,801  4086,812  1325,840  3749,876
3706,879  1261,911  4189,911  2749,928  3985,928  4052,931  3636,933  2681,958
3660,961  2648,982  3816,1033  4644,1033  4297,1035  775,1123  4735,1123  789,1175
803,1240  3484,1386  3497,1437  2532,1449  3517,1499  3517,1532  1295,1564  1315,1618
1265,1698  1261,1752  3484,1765  1253,1819  1279,1878  1307,1934  1349,1951  1428,2064
1456,2113  1473,2166  1495,2235  1485,2313  3316,2350  1486,2379
```

## Overview

<!-- generated:overview -->
**Cities (20K):** 11, 15, 19, 21, 27, 32, 33, 39, 41, 43, 44, 45, 48, 49, 50, 52, 57, 59, 65, 67, 70, 76, 80, 84, 87, 93, 96, 99, 102, 104, 107, 116, 117, 121, 122, 125, 126, 142, 143, 144, 145, 146, 147, 148, 149, 154, 204, 210, 223, 230, 245, 269, 270, 272, 274, 282, 285, 289, 339, 354 — all other settlements are towns (10K).

**HRE settlements (17):** 27, 28, 31, 44, 57–69 — held by 16 of the 183 countries.

**Ports (122):** 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 20, 23, 24, 25, 28, 29, 30, 33, 39, 40, 41, 42, 45, 47, 48, 52, 53, 54, 55, 56, 57, 82, 84, 88, 91, 98, 102, 103, 105, 111, 114, 115, 118, 144, 152, 153, 154, 162, 163, 174, 175, 178, 191, 192, 196, 212, 216, 218, 220, 221, 222, 225, 226, 227, 232, 241, 243, 244, 246, 248, 249, 250, 251, 258, 264, 267, 276, 277, 283, 288, 294, 295, 296, 297, 298, 299, 304, 314, 315, 316, 317, 318, 319, 338, 340, 358, 359, 360, 361, 365, 366, 368, 369, 375, 376, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395 — on the coast; grow +0.5% more (RULES.md §2).

**On a river (126):** 7, 9, 10, 11, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 35, 36, 38, 41, 42, 43, 44, 45, 46, 48, 51, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 70, 71, 72, 73, 74, 75, 76, 79, 86, 92, 98, 104, 105, 108, 117, 118, 131, 132, 133, 140, 141, 143, 145, 146, 147, 149, 151, 158, 165, 166, 171, 172, 176, 181, 182, 184, 185, 186, 188, 197, 198, 199, 200, 228, 234, 235, 236, 238, 239, 252, 253, 254, 271, 272, 273, 274, 275, 276, 277, 304, 305, 308, 309, 321, 322, 327, 328, 329, 330, 332, 333, 334, 352, 353, 373, 374, 377, 380, 382, 390 — within 24px of a river on the map; grow +0.5% more (RULES.md §2).

**Routes crossing a river (228):** 7-8, 7-10, 7-379, 9-10, 10-70, 10-73, 15-16, 15-24, 16-17, 16-18, 17-19, 17-21, 17-26, 18-19, 18-25, 18-29, 19-20, 19-25, 19-39, 20-30, 21-30, 21-31, 22-62, 23-24, 26-62, 27-28, 27-59, 27-62, 28-56, 28-59, 30-31, 31-44, 31-48, 32-33, 32-34, 32-35, 32-36, 32-38, 32-40, 32-43, 33-43, 35-42, 36-38, 37-42, 38-40, 41-42, 44-48, 45-51, 46-51, 56-59, 57-58, 57-59, 57-63, 58-60, 58-71, 59-62, 60-66, 60-71, 61-65, 61-70, 61-71, 62-63, 62-64, 63-64, 64-66, 64-68, 65-66, 65-69, 66-68, 67-69, 67-70, 67-76, 70-72, 70-76, 72-77, 72-86, 73-379, 74-75, 74-93, 74-96, 74-377, 74-378, 74-379, 75-86, 75-98, 75-378, 76-77, 76-79, 78-79, 79-81, 79-83, 80-85, 81-85, 92-108, 92-117, 93-95, 93-377, 94-95, 95-380, 97-380, 98-132, 98-378, 104-106, 104-309, 107-117, 108-117, 116-117, 117-118, 117-125, 118-125, 118-126, 119-132, 123-133, 124-133, 127-271, 127-303, 128-257, 128-271, 130-133, 131-132, 131-133, 131-380, 132-133, 132-378, 132-380, 134-303, 139-303, 140-305, 140-308, 143-145, 143-173, 143-184, 146-171, 146-202, 147-200, 148-165, 148-181, 148-305, 149-188, 151-176, 156-197, 156-237, 157-158, 157-197, 159-182, 159-199, 160-182, 165-166, 165-169, 165-199, 165-305, 166-182, 166-199, 170-189, 171-200, 171-201, 172-173, 173-176, 176-188, 181-197, 181-237, 181-238, 181-305, 184-186, 185-186, 185-202, 189-198, 199-200, 225-229, 226-228, 226-229, 227-228, 229-235, 230-235, 231-235, 233-234, 233-236, 234-235, 234-237, 236-237, 236-239, 237-238, 239-242, 252-254, 252-273, 253-272, 253-274, 253-306, 253-308, 254-272, 257-304, 268-308, 272-307, 274-275, 274-277, 275-277, 282-304, 305-308, 309-324, 309-335, 310-324, 315-324, 318-319, 318-321, 321-323, 321-324, 322-338, 323-324, 326-333, 326-334, 327-331, 327-334, 328-330, 329-332, 330-332, 333-338, 344-374, 347-373, 347-374, 351-352, 352-362, 353-366, 366-367, 367-389, 367-390, 370-382, 372-373, 382-383 — +1 month to march for each crossing (RULES.md §8).

**Marching** at 232 map units a year, +1 month per river crossing, +2 per leg to or from a pass: a route takes 0.07–1.00 years (median 0.31); through a pass 0.42–1.00.

| Pop | Countries |
|---|---|
| 710K | 1: MNG Ming |
| 110K | 2: FRA France · VIJ Vijayanagara |
| 100K | 1: JPN Ashikaga Japan |
| 90K | 1: OTT Ottoman Empire |
| 80K | 2: CAS Castile · BAH Bahmani Sultanate |
| 70K | 2: ENG England · MAM Mamluk Sultanate |
| 60K | 4: ARA Aragon · JOS Joseon · JAU Jaunpur · BEN Bengal Sultanate |
| 50K | 4: HUN Hungary · MOS Muscovy · QAR Qara Qoyunlu · TIM Timurid Empire |
| 40K | 8: BUR Burgundy · VEN Venice · POL Poland · TRX Transoxiana · FRS Fars · DVT Đại Việt · AYU Ayutthaya · GUJ Gujarat Sultanate |
| 30K | 17: DEN Denmark · POR Portugal · PAP Papal States · NAP Naples · LIT Lithuania · NOV Novgorod · GHO Great Horde · MRC Morocco · TUN Tunis · MJP Majapahit · LOD Lodis · DEL Delhi Sultanate · MLW Malwa · MEW Mewar · ETH Ethiopia · INC Inca · CHM Chimor |
| 20K | 31: NOR Norway · SWE Sweden · LIV Livonian Order · TEU Teutonic Order · GRA Granada · MIL Milan · GEN Genoa · FLO Florence · LUB Lübeck · COL Cologne · BOH Bohemia · AUS Austria · BYZ Byzantium · YEM Rasulid Yemen · HOR Hormuz · MOG Moghulistan · OIR Oirats · TIB Tibet · OUC Ōuchi · CHA Champa · KHM Khmer Empire · LXA Lan Xang · AVA Ava · MMO Möng Mao · HAN Hanthawaddy · ORI Gajapati Orissa · ADA Adal · KIL Kilwa · MAL Mali · AZT Triple Alliance · TAI Taíno |
| 10K | 110: SCO Scotland · BRI Brittany · ANJ Anjou · SAV Savoy · BRA Brandenburg · SAX Saxony · TRI Trier · MAI Mainz · PAL Palatinate · SIL Silesia · BMU Bavaria · SWI Swiss Confederacy · STY Inner Austria · WAL Wallachia · MOL Moldavia · KAR Karaman · TRE Trebizond · AQQ Aq Qoyunlu · TLE Tlemcen · HEJ Sharifate of Mecca · ZAY Zaydi Imamate · OMN Imamate of Oman · GEO Georgia · SHI Shirvan · UZB Uzbek Khanate · KAZ Khanate of Kazan · NYU Northern Yuan · KDL Kara Del · JIA Jianzhou Jurchens · RYU Ryukyu · SHM Shimazu · LNA Lan Na · ARK Arakan · MLC Malacca · SAM Samudera Pasai · SUN Sunda · BRN Brunei · TER Ternate · BAN Banda · TVE Tver · RYA Ryazan · PSK Pskov · PRM Great Perm · TON Tondo · LUW Luwu · JSL Jaisalmer · CHP Champaner · COC Cochin · KHA Khandesh · CLT Calicut · VND Venad · KOT Kotte · JAF Jaffna · GWA Gwalior · KSH Kashmir · SND Sindh · AHO Ahom · NEP Nepal · GON Gondwana · KMT Kamata · ALW Alodia · AJU Ajuran · MOM Mombasa · MLN Malindi · MUT Mutapa · ZIM Zimbabwe · NDO Ndongo · KON Kongo · KIT Kitara · KNB Kanem-Bornu · HAU Kano · SON Songhai · TUA Timbuktu · MSI Mossi · JOL Jolof · EDO Benin · OYO Oyo · DAR Darfur · AIR Aïr · BON Bono · LOA Loango · TCH Tochtepec · TOT Totonacs · TLX Tlaxcala · PUR Purépecha · ZCT Zacatecos · MIX Tututepec · ZAP Zaachila · HUA Huastec · MAY Mayapan · QUI K'iche' · ITZ Itza · PIP Cuzcatlan · ZAQ Hunza · MUI Bacatá · COA Colla · CRC Charka · CHI Chincha · QTO Quito · CNR Cañari · DIA Diaguita · MAP Mapuche · TUP Tupinambá · GUA Guaraní · IRO Haudenosaunee · ALG Chesapeake Algonquians · COS Coosa · NAT Natchez · PUE Pueblo · CAL Calusa |

**Sailing:** by the zones' size (RULES.md §8) — 0.5 months to enter the smallest (White Sea), 3 the largest (South Atlantic), 1 the middling; the furthest apart, Gulf of Riga and Eastern Black Sea, are 17 hops.

**Naval powers:** 58 countries, 745 ships. Crossing a strait needs 10 ships (this map's own number) in the sea zone the strait lies in (RULES.md §8), so at the start a country can only cross the straits of its own ports' zones; for any other it must first sail 10 ships there. A voyage by sea lane, to a port up to six zones off, needs 10 at each end, and no enemy fleet at sea on the way.

| Country | Ports held | Home zones | Ships | Can cross straits? |
|---|---|---|---|---|
| VEN Venice | 45, 47 | Adriatic Sea, Levantine Sea | 60 | no — no strait in its zones |
| GEN Genoa | 48 | Ligurian Sea | 40 | yes: 48-55 |
| BAH Bahmani Sultanate | 288 | Arabian Sea | 40 | yes: 111-314 |
| CAS Castile | 33 | Gulf of Cádiz | 35 | yes: 33-99 |
| ARA Aragon | 39, 40, 54, 55 | Western Mediterranean, Tyrrhenian Sea | 35 | yes: 52-54 |
| ENG England | 11, 13, 23, 24, 25 | North Sea, English Channel, Irish Sea, Bay of Biscay | 25 | yes: 11-23, 12-13 |
| BUR Burgundy | 28 | North Sea | 25 | yes: 11-23 |
| QAR Qara Qoyunlu | 118 | Persian Gulf | 25 | no — no strait in its zones |
| DEN Denmark | 5, 6, 56 | Kattegat, Belt Sea | 20 | yes: 5-6 |
| POR Portugal | 41, 42 | Atlantic | 20 | no — no strait in its zones |
| LUB Lübeck | 57 | Belt Sea | 20 | no — no strait in its zones |
| OTT Ottoman Empire | 82, 88 | Aegean Sea | 20 | yes: 47-88 |
| MAM Mamluk Sultanate | 105 | Levantine Sea | 20 | no — no strait in its zones |
| JPN Ashikaga Japan | 212, 216, 218 | Western Pacific, Sea of Japan | 20 | yes: 206-220, 221-222 |
| MNG Ming | 144, 152, 153, 154, 162, 163, 174, 175, 178, 191, 192, 196 | East China Sea, Yellow Sea, South China Sea | 15 | yes: 153-249, 191-192, 243-248 |
| GUJ Gujarat Sultanate | 258, 283 | Arabian Sea | 15 | yes: 111-314 |
| NOR Norway | 1, 2 | North Sea, Skagerrak | 10 | **exactly**: 11-23 |
| SWE Sweden | 3, 4 | Northern Baltic | 10 | no — no strait in its zones |
| TEU Teutonic Order | 9, 10 | Baltic Sea | 10 | no — no strait in its zones |
| FRA France | 20 | Western Mediterranean | 10 | no — no strait in its zones |
| BYZ Byzantium | 84 | Western Black Sea | 10 | no — no strait in its zones |
| TUN Tunis | 102, 103 | Tyrrhenian Sea, Strait of Sicily | 10 | **exactly**: 52-54 |
| YEM Rasulid Yemen | 111 | Arabian Sea | 10 | **exactly**: 111-314 |
| HOR Hormuz | 114, 115 | Arabian Sea, Persian Gulf | 10 | **exactly**: 111-314 |
| OUC Ōuchi | 220 | East China Sea | 10 | no — no strait in its zones |
| DVT Đại Việt | 225 | South China Sea | 10 | **exactly**: 153-249, 191-192, 243-248 |
| CHA Champa | 226, 227 | South China Sea | 10 | **exactly**: 153-249, 191-192, 243-248 |
| AYU Ayutthaya | 232 | South China Sea | 10 | **exactly**: 153-249, 191-192, 243-248 |
| HAN Hanthawaddy | 241 | Bay of Bengal | 10 | **exactly**: 243-244, 292-299 |
| MLC Malacca | 243 | Bay of Bengal | 10 | **exactly**: 243-244, 292-299 |
| MJP Majapahit | 246 | South China Sea | 10 | **exactly**: 153-249, 191-192, 243-248 |
| BEN Bengal Sultanate | 276, 277 | Bay of Bengal | 10 | **exactly**: 243-244, 292-299 |
| VIJ Vijayanagara | 264, 294, 295 | Arabian Sea | 10 | **exactly**: 111-314 |
| CLT Calicut | 296 | Arabian Sea | 10 | **exactly**: 111-314 |
| ADA Adal | 314 | Arabian Sea | 10 | **exactly**: 111-314 |
| KIL Kilwa | 318, 319 | Mozambique Channel, Indian Ocean | 10 | no — no strait in its zones |
| LIV Livonian Order | 7, 8 | Gulf of Riga, Gulf of Finland | 5 | no — no strait in its zones |
| SCO Scotland | 14 | North Sea | 5 | no — too few ships for 11-23 |
| BRI Brittany | 29 | Bay of Biscay | 5 | no — no strait in its zones |
| ANJ Anjou | 30 | Western Mediterranean | 5 | no — no strait in its zones |
| NAP Naples | 52, 53 | Tyrrhenian Sea, Adriatic Sea | 5 | no — too few ships for 52-54 |
| TRE Trebizond | 91 | Eastern Black Sea | 5 | no — no strait in its zones |
| RYU Ryukyu | 222 | Western Pacific | 5 | no — too few ships for 221-222 |
| SHM Shimazu | 221 | East China Sea | 5 | no — no strait in its zones |
| SAM Samudera Pasai | 244 | Bay of Bengal | 5 | no — too few ships for 243-244, 292-299 |
| BRN Brunei | 248 | South China Sea | 5 | no — too few ships for 153-249, 191-192, 243-248 |
| TER Ternate | 251 | Banda Sea | 5 | no — too few ships for 250-251 |
| BAN Banda | 376 | Banda Sea | 5 | no — too few ships for 250-251 |
| TON Tondo | 249 | South China Sea | 5 | no — too few ships for 153-249, 191-192, 243-248 |
| LUW Luwu | 250 | Banda Sea | 5 | no — too few ships for 250-251 |
| COC Cochin | 267 | Arabian Sea | 5 | no — too few ships for 111-314 |
| VND Venad | 297 | Arabian Sea | 5 | no — too few ships for 111-314 |
| KOT Kotte | 298 | Eastern Indian Ocean | 5 | no — no strait in its zones |
| JAF Jaffna | 299 | Bay of Bengal | 5 | no — too few ships for 243-244, 292-299 |
| SND Sindh | 304 | Arabian Sea | 5 | no — too few ships for 111-314 |
| AJU Ajuran | 315 | Indian Ocean | 5 | no — no strait in its zones |
| MOM Mombasa | 316 | Indian Ocean | 5 | no — no strait in its zones |
| MLN Malindi | 317 | Indian Ocean | 5 | no — no strait in its zones |
<!-- /generated -->

## Special coring
*(no Courthouse and no 20-year wait)*

You may proclaim a region when **both** are true:

1. Your **capital** lies within the region — in a union, any one of its capitals (RULES.md §2).
2. You control **100%** of its settlements — or, for a region with *Needs*, the settlements it names and that many of its
   settlements in all (those named among them).

A region whose *Needs* name **the Emperor** — the Kaiserreich — may be proclaimed only by the Emperor, with Imperial Authority at
least as given; proclaiming it makes the imperial crown **hereditary** (RULES.md §10). Cologne stands for Aachen and Mainz for
Frankfurt, neither of them on this map.

Every settlement in the region becomes core immediately — for a region with *Needs*, every one of them, held or not, so each
you take later is core the day it falls. If you later lose one and retake it, it is core again on capture.

Europe Compact's regions, as far as this map keeps them (a region left with too few of its towns, or held whole by one country, is
left out), the great states the rest of the world made in the age, and the empires of the past a player could dream of rebuilding —
Mali, the Golden Horde and Angkor at their height, Alexander's, the Caliphate, Rome under Trajan and the Mongols'. Those take
their name only for their **Heirs** — the steppe's peoples for the Mongol Empire, Muslims for the Caliphate, Christians or the
Ottomans (Kayser-i Rum) for Rome; anyone else who proclaims one gains its cores and keeps its own name.

| Formable | What it was | Settlements | Count | Needs | Becomes | Heirs |
|---|---|---|---|---|---|---|
| **Kalmar Union** | the three northern crowns under one king | 1–6, 56 | 7 | — | Kalmar Union, KAL, #4f7fc0 | — |
| **Spain** | the crowns of Castile and Aragon and Granada (1512) | 32–40, 43, 54, 55 | 12 | — | Spain, SPA, #f0b030 | — |
| **Great Britain** | England and Scotland under one crown (1603) | 11, 12, 14 | 3 | — | Great Britain, GBR, #b03040 | — |
| **Kingdom of France** | the realm whole again: the apanages and the great fiefs under the king | 15–22, 29, 30 | 10 | — | — | — |
| **Italian League** | the five powers of the Peace of Lodi (1454) | 44–46, 49–53 | 8 | — | — | — |
| **Danubian Monarchy** | the three crowns Ferdinand of Habsburg gathered in 1526 | 61, 65, 67, 69, 76–79 | 8 | — | Habsburg Monarchy, HAB, #c8b820 | — |
| **Hanseatic League** | its leading towns, under Lübeck | 7–9, 57, 59 | 5 | — | Hanseatic League, HSL, #a07850 | — |
| **Crown of Poland** | Poland and Royal Prussia (1466) | 9, 70–72 | 4 | — | — | — |
| **Polish-Lithuanian Commonwealth** | Poland and Lithuania joined at Lublin (1569) | 7–10, 70–75 | 10 | — | Poland-Lithuania, PLC, #e05aa0 | — |
| **Tsardom of Russia** | the Russian lands gathered by Moscow (1547), and the Tatar khanates and Sibir it claimed as the heir of the Horde | 93–97, 130, 131, 133, 377–381 | 13 | Moscow, Novgorod and 8 in all | Russia, RUS, #6fb07a | — |
| **Rum** | Anatolia whole under the house of Osman (1515) | 87–90 | 4 | — | — | — |
| **Restored Empire** | the Empire of the Romans as the Palaiologoi dreamt it: Thrace, Macedonia and Greece | 80, 82–84 | 4 | — | Eastern Roman Empire, ERE, #7a5c9e | — |
| **The Maghreb** | North Africa from the Atlantic to Tripoli, as the Almohads held it | 99–103 | 5 | — | Maghreb, MGH, #c89050 | — |
| **Electoral Rhine** | the four electors on the Rhine: Cologne, Mainz, Trier and the Palatine | 59, 62–64 | 4 | — | — | — |
| **Germany** | the German lands of the Empire as one realm | 56–60, 62–64, 66 | 9 | — | Germany, GER, #6e7f99 | — |
| **Kaiserreich** | the Empire made one realm under a hereditary Kaiser — what Maximilian's reforms reached for and never won | 27, 28, 31, 57–69 | 16 | Cologne, Mainz and 8 in all; the Emperor, authority 75 | Kaiserreich, KSR, #8a6d1f | — |
| **Iberian Union** | Spain and Portugal under one king (1580) | 32–43, 54, 55 | 14 | — | Iberian Union, IBR, #b9862a | — |
| **Kingdom of Italy** | the peninsula and its islands as one realm, the dream of the age's Italians | 31, 44–46, 48–55 | 12 | — | Italy, ITA, #4e9a7a | — |
| **Swedish Empire** | the Baltic dominion of the Vasas (1561–1648): Finland, Livonia and Estonia, Pomerania | 3, 4, 7, 8 | 4 | — | Swedish Empire, SVE, #2f5f9f | — |
| **Tawantinsuyu** | the four quarters of the Inca, from Quito to the Maule (1530) | 354–364 | 11 | — | — | — |
| **Anahuac** | the Valley of Mexico and the lands around it — Tlaxcala and the Purépecha too, who never bowed | 339–343, 345–347 | 8 | — | Mexico, MEX, #77a09a | — |
| **Hindustan** | the Mughal empire at Akbar's death (1605): the Indus, the Ganges and Rajputana | 127, 252–260, 269–275, 277, 280–282, 284, 300–304, 307 | 28 | — | Mughal Empire, MUG, #649e5e | — |
| **Iran** | the Safavid shahs' realm (1510), from Tabriz to Herat | 116, 117, 120, 121, 124–126 | 7 | — | Safavid Persia, SAF, #2f877f | — |
| **Japan** | the islands under one ruler, as Hideyoshi made them (1590) | 210–221 | 12 | — | Tokugawa Shogunate, TKG, #d07a82 | — |
| **Toungoo Empire** | Bayinnaung's empire (1565): Burma, the Shan hills, Lan Na, Lan Xang and Siam | 230, 233–241 | 10 | — | Toungoo Empire, TGU, #a8985a | — |
| **Songhai Empire** | the Niger bend under the Askias (1500): Gao, Timbuktu, Djenné and the road to Aïr | 327, 328, 330, 336 | 4 | — | Songhai Empire, SGH, #c0b850 | — |
| **Mali Empire** | Mansa Musa's Mali at its height (1330s): Niani, Djenné, Timbuktu, Gao and the Wolof of the coast | 327–330, 332 | 5 | — | Mali Empire, MLE, #d89630 | MAL, SON, TUA, JOL, MSI |
| **Golden Horde** | the Ulus of Jochi at its height under Özbeg (1340s): the Volga, Sibir, the Don and the Russian princes its tributaries | 93, 94, 98, 130–133, 377, 378, 380 | 10 | Sarai, Kazan and 7 in all | Golden Horde, GOL, #d8c63c | GHO, KAZ, UZB |
| **Empire of Angkor** | Kambuja under Jayavarman VII (c. 1200): the Mekong and the Menam, and Champa conquered | 226–231, 235 | 7 | Angkor and 5 in all | Empire of Angkor, AGK, #ba7866 | KHM, AYU |
| **Empire of Alexander** | what Alexander held at his death (323 BC): Macedon and Thrace, Anatolia, the Levant, Egypt, Babylon, Persia, Bactria and the Indus | 80–83, 87–90, 92, 104–108, 116–118, 121–128, 270, 271, 304 | 28 | Salonica, Alexandria, Baghdad and 18 in all | Macedonian Empire, MAC, #5a66a8 | Orthodox |
| **Caliphate** | the Umayyad caliphate at its height (750): from al-Andalus and the Maghreb across Egypt, Syria, Arabia and Persia to the Oxus and the Indus | 32–34, 38–43, 92, 99–129, 271, 304 | 43 | Mecca, Damascus, Baghdad and 30 in all | Caliphate, CLF, #307e4e | Sunni, Shia |
| **Roman Empire** | Rome at its height under Trajan (117): Britain, Gaul and Iberia, Italy, the Rhine and the Danube, Dacia, the Balkans, Anatolia, Syria, Egypt and Africa | 11, 12, 15–22, 24–27, 29–55, 59, 62–64, 66–69, 76–84, 87–92, 99–108 | 74 | Rome, Constantinople and 50 in all | Roman Empire, ROM, #8a2a3c | OTT, Catholic, Orthodox, Protestant, Hussite |
| **Mongol Empire** | the empire of Chinggis's heirs (1279): China and Korea, Mongolia, Tibet, Central Asia, Persia, the Caucasus, the Volga and the Rus | 74, 75, 89, 90, 92–98, 116–209, 377–381 | 110 | Karakorum, Beijing and 70 in all | Mongol Empire, MGE, #6c5a3c | OIR, NYU, MOG, GHO, UZB, KDL, JIA |

## Sea zones

72 zones, split by the dashed lines in the sea. A fleet operates in one zone at a time (RULES.md §7). A port
belongs to the zone its coast faces; crossing a strait needs 10 ships (*Ships to cross*, above) in the zone the strait lies in (RULES.md
§8). *Zone, X and Y are data — X, Y is where the name is drawn, and the zone it names is the one around that
point; the other columns are generated from the map.*

A voyage by sea lane reaches **6 zones** here, not 3 (RULES.md §8, *Sea lanes*): da Gama's way round the Cape — Lisbon to
Mozambique, Goa, Hormuz or Malacca — in one voyage, for a country that has researched carracks and with carracks and better at each
end; beyond three zones nobody sails with cogs. The open ocean's own zones are not counted, as on any map.

| Zone | X | Y | Ports | Straits | Next to |
|---|---|---|---|---|---|
| Norwegian Sea | 2884 | 245 | — | — | North Sea, North Atlantic, Barents Sea |
| White Sea | 3379 | 264 | — | — | Barents Sea |
| North Sea | 2852 | 468 | 2, 11, 14, 28 | 11-23 | Norwegian Sea, Skagerrak, English Channel |
| Skagerrak | 2946 | 406 | 1 | — | North Sea, Kattegat |
| Kattegat | 2980 | 427 | 5, 6 | 5-6 | Skagerrak, Belt Sea, Baltic Sea |
| Belt Sea | 2970 | 474 | 56, 57 | — | Kattegat, Baltic Sea |
| Baltic Sea | 3073 | 460 | 9, 10 | — | Kattegat, Belt Sea, Northern Baltic |
| Northern Baltic | 3119 | 393 | 3, 4 | — | Baltic Sea, Gulf of Riga, Gulf of Bothnia, Gulf of Finland |
| Gulf of Riga | 3178 | 414 | 7 | — | Northern Baltic |
| Gulf of Bothnia | 3114 | 304 | — | — | Northern Baltic |
| Gulf of Finland | 3213 | 369 | 8 | — | Northern Baltic |
| English Channel | 2754 | 573 | 23, 24 | — | North Sea, North Atlantic |
| Irish Sea | 2709 | 498 | 13 | 12-13 | North Atlantic |
| North Atlantic | 2534 | 576 | — | — | Norwegian Sea, English Channel, Irish Sea, Bay of Biscay, Atlantic, North Atlantic Ocean |
| Bay of Biscay | 2723 | 674 | 25, 29 | — | North Atlantic |
| Gulf of Cádiz | 2640 | 873 | 33 | 33-99 | Alboran Sea, Atlantic |
| Alboran Sea | 2711 | 886 | — | — | Gulf of Cádiz, Western Mediterranean |
| Western Mediterranean | 2858 | 807 | 20, 30, 39, 40 | — | Alboran Sea, Ligurian Sea, Tyrrhenian Sea |
| Ligurian Sea | 2936 | 716 | 48 | 48-55 | Western Mediterranean, Tyrrhenian Sea |
| Tyrrhenian Sea | 3002 | 796 | 52, 54, 55, 102 | 52-54 | Western Mediterranean, Ligurian Sea, Strait of Sicily, Ionian Sea |
| Strait of Sicily | 3002 | 897 | 103 | — | Tyrrhenian Sea, Ionian Sea |
| Ionian Sea | 3110 | 852 | — | — | Tyrrhenian Sea, Strait of Sicily, Adriatic Sea, Aegean Sea, Levantine Sea |
| Adriatic Sea | 3054 | 729 | 45, 53 | — | Ionian Sea |
| Aegean Sea | 3226 | 823 | 82, 88 | 47-88 | Ionian Sea, Levantine Sea, Sea of Marmara |
| Levantine Sea | 3322 | 931 | 47, 105 | — | Ionian Sea, Aegean Sea |
| Sea of Marmara | 3281 | 780 | — | 84-87 | Aegean Sea, Western Black Sea |
| Western Black Sea | 3317 | 718 | 84 | — | Sea of Marmara, Eastern Black Sea |
| Eastern Black Sea | 3433 | 734 | 91 | — | Western Black Sea |
| Sea of Azov | 3422 | 656 | 98 | — | — |
| Atlantic | 2430 | 1134 | 41, 42 | — | North Atlantic, Gulf of Cádiz, South Atlantic, Mid-Atlantic Ocean |
| South Atlantic | 2580 | 2257 | — | — | Atlantic, Gulf of Guinea, South Atlantic Ocean |
| Eastern Indian Ocean | 4488 | 2032 | 298 | — | Southern Indian Ocean, Java Sea, Bay of Bengal, Indian Ocean |
| Southern Indian Ocean | 4761 | 2415 | — | — | Eastern Indian Ocean, Pacific Ocean, Banda Sea |
| Mozambique Channel | 3547 | 2099 | 319, 395 | — | Indian Ocean |
| Coast of Mexico | 845 | 1382 | — | — | North Pacific, Eastern Pacific, Gulf of California |
| North Pacific | 435 | 841 | — | — | Coast of Mexico, South Pacific, North-West Pacific, Pacific Ocean, Eastern Bering Sea |
| South Pacific | 325 | 2257 | — | — | North Pacific, Pacific Ocean, Eastern Pacific |
| North-West Pacific | 5633 | 641 | — | — | North Pacific, Pacific Ocean, Bering Sea, Sea of Okhotsk |
| Pacific Ocean | 5638 | 1359 | — | — | Southern Indian Ocean, North Pacific, South Pacific, North-West Pacific, Western Pacific, Sea of Japan, Banda Sea |
| Gulf of Guinea | 2917 | 1808 | 338, 391, 394 | — | South Atlantic, Indian Ocean |
| North Atlantic Ocean | 2279 | 576 | — | — | North Atlantic, Mid-Atlantic Ocean, Western North Atlantic |
| Mid-Atlantic Ocean | 2242 | 1134 | — | — | Atlantic, North Atlantic Ocean, South Atlantic Ocean, Sargasso Sea |
| South Atlantic Ocean | 2329 | 2144 | — | — | South Atlantic, Mid-Atlantic Ocean, Sargasso Sea, Western South Atlantic |
| Western North Atlantic | 2008 | 641 | 382, 383 | — | North Atlantic Ocean, Sargasso Sea, Labrador Sea |
| Sargasso Sea | 1651 | 1066 | 384, 385, 386 | — | Mid-Atlantic Ocean, South Atlantic Ocean, Western North Atlantic, Western South Atlantic, Caribbean Sea, Gulf of Mexico |
| Western South Atlantic | 2016 | 2257 | 366, 387, 388, 389, 390 | — | South Atlantic Ocean, Sargasso Sea, Eastern Pacific |
| Caribbean Sea | 1327 | 1359 | 368, 369 | 368-369 | Sargasso Sea, Gulf of Mexico |
| Gulf of Mexico | 1077 | 1134 | 340, 375 | — | Sargasso Sea, Caribbean Sea |
| Labrador Sea | 1925 | 334 | — | — | Western North Atlantic, Hudson Bay, Arctic Ocean |
| Hudson Bay | 1453 | 365 | — | — | Labrador Sea, Arctic Ocean |
| Arctic Ocean | 1176 | 59 | — | — | Labrador Sea, Hudson Bay, Eastern Bering Sea |
| Barents Sea | 3386 | 112 | — | — | Norwegian Sea, White Sea, Siberian Sea |
| Siberian Sea | 4609 | 59 | — | — | Barents Sea, Bering Sea |
| Bering Sea | 5646 | 406 | — | — | North-West Pacific, Siberian Sea |
| Eastern Bering Sea | 121 | 365 | — | — | North Pacific, Arctic Ocean |
| Western Pacific | 5293 | 1247 | 212, 218, 222 | 221-222 | Pacific Ocean, East China Sea, South China Sea, Celebes Sea, Banda Sea |
| Eastern Pacific | 1078 | 2032 | 358, 359, 360, 361, 365 | — | Coast of Mexico, South Pacific, Western South Atlantic |
| Gulf of California | 694 | 1089 | — | — | Coast of Mexico |
| Sea of Okhotsk | 5227 | 468 | 393 | — | North-West Pacific, Sea of Japan |
| Sea of Japan | 5190 | 796 | 216 | 206-220 | Pacific Ocean, Sea of Okhotsk, East China Sea |
| East China Sea | 5104 | 1044 | 144, 152, 174, 175, 220, 221 | — | Western Pacific, Sea of Japan, Yellow Sea, South China Sea |
| Yellow Sea | 5021 | 897 | 162, 163, 196 | — | East China Sea |
| South China Sea | 4937 | 1427 | 153, 154, 178, 191, 192, 225, 226, 227, 232, 246, 248, 249 | 153-249, 191-192, 243-248 | Western Pacific, East China Sea, Celebes Sea, Java Sea, Bay of Bengal |
| Celebes Sea | 5114 | 1628 | — | — | Western Pacific, South China Sea, Java Sea |
| Java Sea | 4909 | 1808 | — | 245-250, 246-247 | Eastern Indian Ocean, South China Sea, Celebes Sea, Banda Sea |
| Banda Sea | 5218 | 1808 | 250, 251, 376 | 250-251 | Southern Indian Ocean, Pacific Ocean, Western Pacific, Java Sea |
| Bay of Bengal | 4450 | 1359 | 241, 243, 244, 276, 277, 299 | 243-244, 292-299 | Eastern Indian Ocean, South China Sea |
| Indian Ocean | 3958 | 1920 | 315, 316, 317, 318, 392 | — | Eastern Indian Ocean, Mozambique Channel, Gulf of Guinea, Arabian Sea |
| Arabian Sea | 3971 | 1359 | 111, 114, 258, 264, 267, 283, 288, 294, 295, 296, 297, 304, 314 | 111-314 | Indian Ocean, Persian Gulf, Red Sea |
| Persian Gulf | 3723 | 1089 | 115, 118 | — | Arabian Sea |
| Red Sea | 3497 | 1247 | — | — | Arabian Sea |
| Caspian Sea | 3683 | 752 | — | — | — |

### The open ocean

No ship sails into these zones, nor army crosses them by sea lane, **before 1492** — and from then only a country that has researched
**carracks** (RULES.md §8, *The open ocean*). The Atlantic between the Old World and the New: crossed by Columbus in 1492, by Cabot in
1497, by Cabral in 1500.

| Zone | Why |
|---|---|
| North Atlantic Ocean | The Norse had left Greenland by 1450; Cabot crossed it in 1497. |
| Mid-Atlantic Ocean | The trade winds Columbus sailed in 1492. |
| South Atlantic Ocean | Cabral's crossing to Brazil, 1500. |
| North Pacific | The open Pacific north of the line: the Manila galleons' way back to Acapulco, found by Urdaneta in 1565. |
| South Pacific | The open Pacific to the south: Magellan's crossing, 1520–21. |
| Pacific Ocean | The western Pacific's open water, east of the Philippines and the islands. |

### Across the map's edge

The map is cut through the Pacific, but the ocean is one: these zones on its right edge lie next to these on its left (RULES.md §8),
and the map scrolls round on screen. Every pair crosses the open ocean, so no one crosses before 1492 — and the Bering Strait is no
way round: the Arctic was no sea for ships.

| Right edge | Left edge | Why |
|---|---|---|
| Pacific Ocean | North Pacific | The Manila galleons, Acapulco to Manila and back, from 1565. |
| Pacific Ocean | South Pacific | Magellan's way, from the Strait of Magellan to the Philippines. |
| North-West Pacific | North Pacific | The Kuroshio's way east, past Japan. |

**Sail for the Indies:** POR, CAS, ARA, ENG, FRA, BUR, DEN, SWE

*The countries whose computer looks for wars across the ocean once it may sail it (docs/design.md, The computer players): the
Atlantic powers of Europe that did — Portugal and Castile first, then England, France, the Netherlands, and Denmark and Sweden with
their small colonies. Any country played by a person may, of course.*

## The situation in 1440

The game opens in the middle of twelve wars, with the alliances of 1440 already signed and some countries already others'
subjects: Europe Compact's, less those of the states left out, and the rest of the world's. They count exactly as if declared and
signed in play (RULES.md §10): the sides below are at war from the first day, the agreements are in force, and every warmonger score
still starts at 0. War score in these wars counts populations as they were at the start. Allies are **not** in these wars unless
listed — a military alliance only calls an ally into wars declared from now on.

### Wars

| War | Attacking side | Defending side | What happened |
|---|---|---|---|
| **Dutch–Hanseatic War** (since 1438) | LUB Lübeck | BUR Burgundy | The Wendish towns of the Hansa fought Holland's ships out of the Baltic trade; peace at Copenhagen in 1441. |
| **Wars in Lombardy** (since 1438) | MIL Milan | VEN Venice, FLO Florence, PAP Papal States | The Visconti against Venice and her allies for the Lombard plain — Anghiari was fought in 1440; peace at Cremona in 1441. |
| **War of the Neapolitan Succession** (since 1435) | ARA Aragon | NAP Naples, GEN Genoa | Alfonso V of Aragon against René of Anjou for Naples, with Genoa on René's side; Alfonso took the city in 1442. |
| **Ottoman–Hungarian war** (since 1437) | OTT Ottoman Empire | HUN Hungary | Murad II had taken Smederevo in 1439 and besieged Belgrade in 1440. Varna, 1444 — where Władysław III fought as king of Hungary: Poland stays out, Hungary's military ally. |
| **Kazan's war on Moscow** (since 1439) | KAZ Khanate of Kazan | MOS Muscovy | Ulugh Muhammad, who had founded the khanate of Kazan, besieged Moscow in 1439; in 1445 he took Vasily II prisoner at Suzdal. |
| **Luchuan–Pingmian campaigns** (since 1436) | MNG Ming | MMO Möng Mao | Si Renfa of Möng Mao rose against Ming; three campaigns of a hundred thousand men each, 1441–49, and the Shan never quite beaten. |
| **Mewar–Malwa war** (since 1437) | MEW Mewar | MLW Malwa | Rana Kumbha beat Mahmud Khalji and raised a tower of victory at Chittor; Malwa came back again and again. |
| **Ethiopia–Adal wars** (since 1415) | ETH Ethiopia | ADA Adal | Zara Yaqob against the sultans of Adal; he beat them at Gomit in 1445. |
| **Mexica wars** (1440) | AZT Triple Alliance | TLX Tlaxcala | Moctezuma I came to the throne in 1440; Tlaxcala, ringed by the Triple Alliance, held out to the end — the flower wars. |
| **Inca conquest of the Collao** (c. 1440) | INC Inca | COA Colla | Pachacuti, having beaten the Chanka at Cusco in 1438, turned south on the Colla of Lake Titicaca. |

### Agreements

| Agreement | Between | Why |
|---|---|---|
| Military alliance | POL Poland – HUN Hungary | Władysław III is king of both. |
| Defensive alliance | POL Poland – LIT Lithuania | The Jagiellon brothers: Władysław in Kraków, Casimir in Vilnius. |
| Defensive alliances | DEN Denmark – SWE Sweden – NOR Norway (each pair) | One king, Christopher of Bavaria — the Kalmar Union. |
| Military alliance | STY Inner Austria – AUS Austria | Frederick III rules both Habsburg lands: his own, and Austria as guardian. |
| Military alliance | MIL Milan – ARA Aragon | Captured by the Genoese at Ponza (1435), Alfonso V was freed by Filippo Maria Visconti, who made him his ally against Genoa and the Angevins. |
| Military alliance | ANJ Anjou – NAP Naples | René is duke of Anjou, count of Provence — and king of Naples. |
| Military alliance | VEN Venice – FLO Florence | The league against the Visconti. |
| Defensive alliance | FRA France – SCO Scotland | The Auld Alliance (1295). |
| Defensive alliance | FRA France – CAS Castile | The Franco-Castilian alliance of the Trastámaras. |
| Defensive alliance | ENG England – POR Portugal | The Treaty of Windsor (1386). |
| Non-aggression pact, 5 years left | TEU Teutonic Order – POL Poland | The Peace of Brest (1435). |
| Non-aggression pact, 9 years left | ENG England – FRA France | The lull of the Hundred Years' War: the 1440s were raids and talks, then the Truce of Tours (1444) and Henry VI's marriage to Margaret of Anjou. France, rebuilt, broke it in 1449 and took Normandy within a year, Guyenne by 1453. |
| Non-aggression pact, 20 years left | ENG England – SCO Scotland | The truce of 1438, renewed through the 1450s: no war of note till Roxburgh (1460). |
| Non-aggression pact, 3 years left | CAS Castile – GRA Granada | The truce of 1439. |
| Non-aggression pact, 23 years left | OTT Ottoman Empire – VEN Venice | The peace of 1430 after Thessalonica fell, renewed until the long war of 1463. |
| Non-aggression pact, 140 years left | CAS Castile – POR Portugal | The Treaty of Medina del Campo (1431), renewed at Alcáçovas (1479) after the War of the Castilian Succession, which moved no border, and at Tordesillas (1494): no war between the two crowns until the Union of 1580. |
| Non-aggression pact, 10 years left | FRA France – BUR Burgundy | The Peace of Arras (1435): Philip the Good left the English for Charles VII, and kept out of the war that followed. |
| Non-aggression pact, 30 years left | OTT Ottoman Empire – MAM Mamluk Sultanate | Cairo and the Porte at peace until the war of 1485: the Mamluks sent envoys to Murad, and Mehmed II their congratulations on Constantinople. |
| Non-aggression pact, 3 years left | VIJ Vijayanagara – BAH Bahmani Sultanate | A century of wars for the Raichur Doab, between two of them: Deva Raya II struck again in 1443. (Begun at war, the Bahmanis took the Konkan and the south's coast within a year and Vijayanagara's south rose.) |
| Non-aggression pact, 3 years left | OTT Ottoman Empire – KAR Karaman | The peace of 1437; Karaman attacked again in 1443. |
| Defensive alliance | MNG Ming – JOS Joseon | Joseon, the most loyal of the tributaries; Ming armies came to its aid against Japan in 1592. |
| Non-aggression pact, 10 years left | MNG Ming – JPN Ashikaga Japan | The Ashikaga shoguns accepted the title of King of Japan from the Ming, for the tally trade. |
| Non-aggression pact, 10 years left | MNG Ming – MLC Malacca | Malacca, raised by the Ming as a counterweight to Ayutthaya; its sultans went to Beijing in person. |
| Defensive alliance | TRE Trebizond – AQQ Aq Qoyunlu | The Grand Komnenoi married their daughters to the White Sheep beys. |
| Defensive alliance | MOM Mombasa – KIL Kilwa | The Swahili towns of the south, against Malindi. |

### Subjects

Subjects from the first day, as if made so in play (RULES.md §10, Subjects): a protectorate keeps its own diplomacy and pays 10%.

| Subject | Overlord | Kind | Why |
|---|---|---|---|
| WAL Wallachia | OTT Ottoman Empire | protectorate | Vlad II Dracul paid the Sultan tribute, and sent him his sons. |
| MOL Moldavia | POL Poland | protectorate | Its voivodes had sworn fealty to the Polish king since 1387. |
| LIV Livonian Order | TEU Teutonic Order | protectorate | The Order's Livonian branch: it chose its own master and kept its own policy, owing the Grand Master obedience in name and help in war. |
| BYZ Byzantium | OTT Ottoman Empire | protectorate | John VIII paid the Sultan tribute from 1424, and went west in 1438 to beg a crusade. |
| HEJ Sharifate of Mecca | MAM Mamluk Sultanate | protectorate | The sharifs of Mecca held the holy cities under the Mamluk sultan, who named them. |
| OUC Ōuchi | JPN Ashikaga Japan | protectorate | The Ōuchi, shugo of the western provinces under the Ashikaga — until the Ōnin War. |
| SHM Shimazu | JPN Ashikaga Japan | protectorate | The Shimazu, shugo of Satsuma. |
| SIL Silesia | BOH Bohemia | protectorate | The Silesian dukes and Breslau, fiefs of the Bohemian crown — Catholic and German, and against the Hussites: Breslau would not have Poděbrady as its king. |
| PRM Great Perm | MOS Muscovy | protectorate | The princes of Great Perm on the Kama, Moscow's clients since Stephen of Perm brought the Komi the faith; Ivan III made it his own in 1472. |
| RYA Ryazan | MOS Muscovy | protectorate | Moscow's client principality: Vasily II took the boy prince of Ryazan to Moscow to raise him in 1456, and Vasily III annexed it in 1521. |
| NYU Northern Yuan | OIR Oirats | protectorate | Taisun Khan, of Chinggis's line, the khan of the Oirats' making and their puppet. |
| KDL Kara Del | MNG Ming | protectorate | Hami, the Ming's guard on the Silk Road, its princes invested from Beijing. |

### Fleets

What each sea power had afloat, in place of the rule's people ÷ 2000 ships (RULES.md §2): Europe's as on Europe Compact, the rest of
the world's below — Ming above all far under the rule, the sea ban of 1433 its brake, and the Americas with none. A country given
more than the rule has its navy cap raised in the same proportion for the whole game (RULES.md §9); one given less may still build.
Every coastal country not listed has the rule's.

| Country | Ships | Why |
|---|---|---|
| VEN Venice | 60 | The greatest navy of the Mediterranean. |
| GEN Genoa | 40 | The Mediterranean's second sea power; it beat Aragon's fleet off Ponza in 1435. |
| ARA Aragon | 35 | Alfonso V's fleets, carrying his war to Naples. |
| CAS Castile | 35 | The Cantabrian fleet that beat the Hanse off La Rochelle in 1419. |
| BUR Burgundy | 25 | Holland and Zeeland, at war with the Hanse for the Baltic trade. |
| ENG England | 25 | Merchantmen pressed into service. |
| OTT Ottoman Empire | 20 | Still learning the sea. |
| DEN Denmark | 20 | The Union's fleet, guarding the Sound and its tolls. |
| LUB Lübeck | 20 | The head of the Hanse. |
| POR Portugal | 20 | Caravels on the African coast. |
| FRA France | 10 | Barely a navy in 1440: its coasts in English, Breton and Burgundian hands, Montpellier its one port here. |
| TEU Teutonic Order | 10 | Danzig and the Prussian ports. |
| NAP Naples | 5 | René's few galleys: he leaned on Genoa's fleet, and never crossed to Sicily. |
| SWE Sweden | 10 | Few ships of its own under the Union. |
| TUN Tunis | 10 | The Hafsid corsairs. |
| LIV Livonian Order | 5 | The ports of Riga and Reval. |
| GHO Great Horde | 0 | No fleet. |
| MNG Ming | 15 | Zheng He's treasure fleets were laid up after 1433 and the sea ban kept the junks at home: a giant's coast with hardly a navy. |
| JPN Ashikaga Japan | 20 | The shogun's lords' ships, and the wakō pirates who raided China and Korea. |
| MAM Mamluk Sultanate | 20 | The galleys that took Cyprus's king prisoner in 1426 and besieged Rhodes in 1440. |
| GUJ Gujarat Sultanate | 15 | Diu's fleet, which beat the Portuguese at Chaul in 1508. |
| LOA Loango | 0 | Canoes on the Kongo's mouth: no ship for the sea. |
| CLT Calicut | 10 | The Zamorin's ships of the pepper coast. |
| BEN Bengal Sultanate | 10 | River boats more than sea-going ships. |
| VIJ Vijayanagara | 10 | Its western ports' merchantmen. |
| HOR Hormuz | 10 | The kingdom of the Gulf's trade. |
| MLC Malacca | 10 | The straits' harbour. |
| AYU Ayutthaya | 10 | Junks of the Gulf of Siam. |
| DVT Đại Việt | 10 | Coastal galleys. |
| MJP Majapahit | 10 | The remains of a sea empire. |
| CHM Chimor | 0 | Canoes and balsa rafts: no ship for the open sea. |
| CHI Chincha | 0 | Canoes and balsa rafts: no ship for the open sea. |
| MAP Mapuche | 0 | Canoes and balsa rafts: no ship for the open sea. |
| TUP Tupinambá | 0 | Canoes and balsa rafts: no ship for the open sea. |
| TAI Taíno | 0 | Canoes and balsa rafts: no ship for the open sea. |
| CAL Calusa | 0 | Canoes and balsa rafts: no ship for the open sea. |

### Spices

The spice ports of the Indies: each pays whoever holds it a sum a year, no tax in it — or, while a country at war with its holder
blockades it, that country (RULES.md §6, Spices). To a country that sails for the Indies (*Sail for the Indies*) it is worth twice
as much: the price of pepper at Lisbon, not at Calicut. Portugal's reason to sail round Africa, as treasure is Castile's to cross the
ocean — and its way, the cartaz and the patrols that held the sea rather than the land.

| Settlement | Spice | Money | Why |
|---|---|---|---|
| 243 Malacca | spices | 100,000 | The strait every spice passed through on its way west: pepper, cloves, nutmeg and mace, and the silks and porcelain of China. |
| 296 Calicut | pepper | 80,000 | The Zamorin's port, the pepper market of Malabar where da Gama landed in 1498. |
| 251 Ternate | cloves | 80,000 | The clove islands: Ternate and Tidore grew nearly all the world's cloves. |
| 376 Banda Neira | nutmeg | 80,000 | The only place in the world that grew nutmeg and mace; the Dutch took it in 1621. |
| 267 Cochin | pepper | 50,000 | Malabar's second pepper port, Portugal's first ally and fort in India (1503). |
| 298 Kotte | cinnamon | 50,000 | Ceylon's cinnamon, the finest there was. |
| 244 Samudera | pepper | 50,000 | Sumatra's pepper, shipped through Pasai and later Aceh. |
| 258 Broach | cotton cloth | 40,000 | Gujarat's calicoes and chintzes, the cloth that bought the spices of the Indies and dressed half of Asia. |
| 277 Satgaon | cotton cloth | 30,000 | Bengal's muslins, the finest cloth in the world, from the Hooghly's port. |

### Furs

The furs of the north (RULES.md §6, *Furs*): the sables, foxes and ermines Muscovy's treasury lived on — by the 1640s a tenth of its
income — and the beaver of North America, which paid for New France and New Netherland. Each of these pays its holder a sum a year,
as a silver mine does — a colony site from the day it is founded: the yasak, the tribute in furs taken from the peoples of the taiga,
the trade of the river forts, and the beaver pelts the Haudenosaunee and the Huron brought down to the
St Lawrence and the Hudson.

| Settlement | Money | Why |
|---|---|---|
| 397 Mangazeya | 50,000 | "Gold-boiling" Mangazeya on the Taz, the fur market of the north from 1601, reached by the Pomors' sea route. |
| 398 Yakutsk | 50,000 | The Lena's sables, the richest of all; the Yakuts paid their yasak at the fort from 1632. |
| 396 Tomsk | 30,000 | The upper Ob's furs, and the fort that held the southern taiga against the Kyrgyz from 1604. |
| 393 Okhotsk | 10,000 | The sables and sea otters of the Pacific shore, Russia's from 1647. |
| 97 Kholmogory | 10,000 | The Dvina's Pomors, who hunted the White Sea and traded with the peoples beyond the Urals. |
| 381 Cherdyn | 15,000 | Great Perm, the fur country beyond the Kama, and the Stroganovs' road over the Urals. |
| 130 Chimgi-Tura | 10,000 | The khans of Sibir, who took their yasak in sables from the Khanty and the Mansi. |
| 131 Kazan | 10,000 | The Volga's fur fair, where the north's pelts met the merchants of Persia and Bukhara. |
| 382 Quebec | 30,000 | Champlain's habitation (1608), New France's fur post, fed by the Huron's canoes. |
| 385 New Amsterdam | 20,000 | The Dutch West India Company's beaver trade up the Hudson to Fort Orange. |
| 383 Port Royal | 10,000 | Acadia's first post (1605), for the Mi'kmaq's furs. |
| 370 Onondaga | 10,000 | The Haudenosaunee's council fire, and the beaver that drove their wars. |

### Colony sites

When each colony site (*Colony sites*, below; RULES.md §2, *Colonies*) may be founded: **30 years before** it was in history — room for
a player ahead of their time, but no fort on the Lena while Moscow still pays the Horde. Before then a site is empty for everyone.
**For**: who founded it in history (Portugal's restored crown, PRT, with it). Till the year they did, the computer of any other country
leaves it to them — unless none of them is in the game; a person is free. Without it Castile, first to sea and richest, took nearly
every site, Plymouth and New Amsterdam among them.

**Tordesillas:** CAS, ARA — POR, PRT. The treaty of 1494 drew a line down the Atlantic, and Zaragoza (1529) another across the Pacific:
the computers of either side leave the other's sites to it for as long as any of them is in the game, not only till their year — Castile
never took Brazil, nor Portugal the Plata.

| Site | Not before | Founded | For | Why |
|---|---|---|---|---|
| 382 Quebec | 1578 | 1608 | FRA France | Champlain's habitation. |
| 383 Port Royal | 1575 | 1605 | FRA France | De Mons and Champlain, Acadia's first. |
| 384 Plymouth | 1590 | 1620 | ENG England | The Mayflower's pilgrims. |
| 385 New Amsterdam | 1594 | 1624 | NED Dutch Republic | The West India Company's first settlers. |
| 386 St Augustine | 1535 | 1565 | CAS Castile | Menéndez de Avilés, against the French of Fort Caroline. |
| 387 Bahia | 1519 | 1549 | POR PRT Portugal | Tomé de Sousa, Brazil's first capital. |
| 388 Recife | 1507 | 1537 | POR PRT Portugal | The port of Olinda, Pernambuco's sugar. |
| 389 São Vicente | 1502 | 1532 | POR PRT Portugal | Martim Afonso de Sousa, Brazil's first town. |
| 390 Buenos Aires | 1506 | 1536 | CAS Castile | Pedro de Mendoza; founded again in 1580. |
| 391 Cape Town | 1622 | 1652 | NED Dutch Republic | Van Riebeeck's refreshment station for the VOC — two years after the game's end, but open from 1622. |
| 392 Fort Dauphin | 1613 | 1643 | FRA France | The French East India Company on Madagascar. |
| 393 Okhotsk | 1617 | 1647 | MOS Muscovy | Moskvitin's men from Yakutsk reached the Pacific in 1639. |
| 394 Luanda | 1546 | 1576 | POR PRT Portugal | Paulo Dias de Novais, Angola's first. |
| 395 Mozambique Island | 1477 | 1507 | POR PRT Portugal | The Portuguese fort on the way to India. |
| 396 Tomsk | 1574 | 1604 | MOS Muscovy | The fort on the Tom, at the Tatar prince Toyan's asking. |
| 397 Mangazeya | 1571 | 1601 | MOS Muscovy | The fur town on the Taz. |
| 398 Yakutsk | 1602 | 1632 | MOS Muscovy | Beketov's stockade on the Lena. |

### Plantations

The cash crops that paid for the Atlantic empires (RULES.md §6, *Plantations*): each town pays its holder a sum a year from the year
given — if the holder runs plantations for Europe's markets, sailing for the Indies or with a commercial economy. A Taíno chief at
Jaragua grows no sugar for Lisbon; a Castilian governor does.

| Settlement | Crop | Money | From | Why |
|---|---|---|---|---|
| 368 Jaragua | sugar | 40,000 | 1516 | Hispaniola's sugar mills, the first in the Americas, worked from 1516 as the gold ran out. |
| 369 Maisí | sugar | 20,000 | 1590 | Cuba's mills, small until the end of the century. |
| 389 São Vicente | sugar | 20,000 | 1533 | Martim Afonso de Sousa's colony, Brazil's first sugar mill (1533). |
| 388 Recife | sugar | 60,000 | 1540 | Pernambuco, the greatest sugar country in the world by 1600 — and the Dutch West India Company's prize of 1630. |
| 387 Bahia | sugar | 50,000 | 1550 | The Recôncavo's mills about Salvador, Brazil's capital. |
| 371 Werowocomoco | tobacco | 30,000 | 1612 | John Rolfe's sweet-scented leaf, the crop that saved Jamestown and made Virginia. |

### The Atlantic trade

The plantations above were worked by enslaved Africans: the largest forced migration of the age, some twelve million people carried
across the Atlantic from 1500 to the 1860s — about a million of them by 1650 — and perhaps one in seven dying on the crossing
(RULES.md §6, *The Atlantic trade*). The game shows it by what it did, not as a trade to play: each year, while any plantation is
worked, the towns below lose people in proportion to the plantations' money; of those who survive the crossing, a third are added
to the plantation towns — the plantations' work killed most of the rest within a few years. The towns stand for the coasts and their hinterlands the trade drew on.

| Settlement | Why |
|---|---|
| 332 Linguère | Senegambia: the Jolof kingdom and its neighbours, the first coast of the Portuguese trade (from the 1440s, Arguin and Cape Verde). |
| 337 Bono Manso | The Gold Coast and its hinterland: Elmina (1482), gold first, then captives. |
| 334 Oyo-Ile | The Bight of Benin, the "Slave Coast": Allada and Whydah, Oyo's wars inland. |
| 333 Benin | The kingdom of Benin, which closed its own trade in men early, and the Niger delta about it. |
| 338 Loango | Loango and the coast north of the Congo, where the Dutch traded from the 1590s. |
| 322 Mbanza Kongo | Kongo, whose kings wrote to Lisbon against the trade (Afonso I, 1526) and could not stop it. |
| 323 Kabasa | Ndongo and Angola: Luanda (1576) and the Portuguese wars inland, the largest source of the age. |

### First to the Indies

When the computer of a country that sails for the Indies goes after the spice ports: Portugal first, from 1490, with a navy as strong as
the port holder's — the others only once it has shown the way, and with half again the holder's.

| Country | From | Why |
|---|---|---|
| POR Portugal | 1490 | Henry the Navigator's captains down the coast of Africa, Dias round the Cape (1488), da Gama to Calicut (1498). |

**Every other country that sails for the Indies:** from 1510

### Across the ocean

When the computer of a country first goes to war with one across the open ocean — the conquests of the Americas began with Castile
on Hispaniola (1493); England's with Roanoke (1585) and Jamestown (1607), France's with New France, the Dutch with their companies.

| Country | From | Why |
|---|---|---|
| CAS Castile | 1492 | Columbus's second voyage (1493) brought soldiers and settlers to Hispaniola; Cortés landed in Mexico in 1519. |
| ARA Aragon | 1492 | With Castile, the Catholic Monarchs' enterprise of the Indies. |
| POR Portugal | 1500 | Cabral's landing in Brazil; the forts of the Estado da Índia from 1505. |
| ENG England | 1585 | Raleigh's Roanoke; before it, Cabot's voyage (1497) and Hawkins's raids, no conquest. |
| FRA France | 1600 | Champlain's Quebec (1608), after Cartier's voyages and the wars of religion. |
| NED Dutch Republic | 1600 | The East and West India Companies (1602, 1621). |

**Every other country across the ocean:** from 1600

### Sea bans

A country whose computer buys no ships until the year given — its fleet of the start sails on, its coast guard. A person playing it
is free to build: the ban is the court's choice, theirs to make otherwise.

| Country | Until | Why |
|---|---|---|
| MNG Ming | 1567 | The haijin: after Zheng He's last voyage (1433) private sea trade was forbidden, and by 1500 building a ship of more than two masts was a crime; the treasure fleet rotted in port. Lifted in 1567, when Yuegang opened to the trade. |

### Tributaries

The tribute system: the countries whose envoys came to Beijing with gifts and went home with richer ones, kings by the emperor's
patent. After it left Vietnam in 1427, Ming never turned on them — it fought the Mongols, the Jurchens, the Japanese in Korea and
rebels, not its tributaries. Its computer never declares war on these, nor joins a war against them; if one attacks it, it fights back.

| Country | Tributaries | Why |
|---|---|---|
| MNG Ming | JOS, RYU, JPN, DVT, CHA, KHM, AYU, LNA, LXA, MLC, SAM, BRN, KDL, TIB | Joseon the most loyal, Ryukyu the most frequent; the Ashikaga for the tally trade (to 1549); Đại Việt after 1427; the kings of the south and the Indies whom Zheng He had visited; Hami's guard on the Silk Road; the lamas of Tibet. |

### No wars of choice

The Ming after Tumu (1449): the treasure fleets burnt, the court turned inward, the Great Wall rebuilt rather than the steppe
conquered. Its computer declares no war but on a country holding one of its own core towns, joins no ally's attack (only its
defence, as for Joseon in 1592), besieges and storms only its own cores — and marches by no other town of its enemy's — and in a peace asks for those and money, not land. In a war its events declare it fights as anyone does.

| Countries | From | Until | Why |
|---|---|---|---|
| MNG Ming | | | After Yongle's campaigns and the loss of Vietnam (1427) the Ming fought to hold, not to win: Tumu (1449) ended its marches on the steppe, and its wars after were defence, rebellion and Korea. |
| MAM Mamluk Sultanate | | | The Mamluk sultans held Egypt and Syria with a slave-soldier elite that no longer marched far: they fought to keep, not to win, until Selim came. |
| JOS Joseon | | | Sejong's campaigns against the Jurchens (1433, 1437) pushed the border to the Yalu and the Tumen and stopped there: after them Joseon fought only to defend itself — against Japan (1592) and the Manchus (1627, 1636). |
| INC Inca | 1442 | 1463 | Pachacuti's and Topa Inca's conquests were campaigns, one people at a time, each prepared — the Charka, the Chincha, Chimor when its time came: no war on the coast before the army for it. (From 1442: the Collao, the war the game begins with, is theirs to win.) |
| CAS Castile | | 1474 | Juan II and Álvaro de Luna, then Henry IV "the Impotent": forty years of the grandees' wars at home. Castile turned outward only with Isabella — Granada (1482–92), the Indies, Naples. |
| FRA France | 1562 | 1598 | The Wars of Religion: eight civil wars between Catholics and Huguenots, the Saint Bartholomew's Day massacre (1572), three kings dead — France fought itself, not its neighbours, until the Edict of Nantes. |
| VIJ Vijayanagara | | 1509 | After Deva Raya II (1446) the Sangama kings lost their grip: the Gajapatis took the east coast, the nobles the throne (Saluva, 1485; Tuluva, 1505). Vijayanagara struck out again only under Krishnadevaraya — Orissa (1513–19), Raichur (1520). |
| ETH Ethiopia | | | The Solomonic emperors held the highlands and did not come down from them: Zara Yaqob beat Adal at Gomit (1445) and went home; Adal's jihad (1529–43) and the Oromo migrations after it kept Ethiopia on the defensive. |
| OTT Ottoman Empire | | 1451 | Murad II fought for what he had: Varna (1444) and Kosovo (1448) turned back the crusades, and he abdicated once in between. The conquests began with Mehmed II — Constantinople (1453), Serbia, the Morea, Trebizond, Bosnia. |
| VEN Venice | | | The Serenissima fought for its trade and its terraferma, and seldom won land by it: against the Ottomans it lost Negroponte (1470), Scutari (1479), Cyprus (1571) and Crete at last (1669), and the League of Cambrai (1509) nearly took the terraferma too. |
| BAH Bahmani Sultanate | 1490 | | After the governors made themselves sultans the Bahmanis kept only Bidar, ruled by their ministers, the Barid Shahis, who took the throne in 1527. |
| MOS Muscovy | | 1453 | Vasily II's civil war with his cousins: blinded by Dmitry Shemyaka in 1446, Moscow his again only in 1447, Shemyaka dead in Novgorod in 1453. Muscovy marched on Novgorod first in 1456. |


### No demands

A country whose computer asks no neighbour to become its subject before the year given — it may still make one in a peace (RULES.md
§10, *Subjects*). A person is free.

| Countries | Until | Why |
|---|---|---|
| FRA France | 1550 | France took its own back and fought the Italian Wars by conquest and alliance: Savoy, the Swiss and the Rhine's electors were its allies and pensioners, never its vassals — the League of the Rhine came only in 1658. |
| BAH Bahmani Sultanate | 1565 | The Bahmani sultans at Bidar were the shadows of their own governors after 1490: Ahmadnagar, Bijapur and Golconda were nobody's vassals, rivals until they joined against Vijayanagara at Talikota (1565). |
| POL Poland, LIT Lithuania | 1650 | The Jagiellons grew by union and marriage, not by vassals: Prussia (1466, 1525), Moldavia and Courland (1561) were fiefs taken in war or given by treaty. Bohemia and Hungary had Jagiellon kings (1471, 1490) by election, never as Poland's subjects. |

### Out of reach

Towns a country's computer never wants: it does not besiege or storm them, march by them, or ask for them in a peace. A person is
free.

| Country | Towns | Why |
|---|---|---|
| CAS Castile | 28 Amsterdam | The Eighty Years' War: Alba, Requesens and Parma took the south back, never Holland and Zeeland behind their rivers and dykes — Spain owned the Republic free at Münster (1648). |
| ARA Aragon | 28 Amsterdam | The same crown's armies. |
| AUS Austria | 28 Amsterdam | The Habsburgs of Vienna never fought for the Dutch provinces their Spanish cousins had lost. |
| CAS Castile | 41 Lisbon, 42 Porto | Castile took Portugal by inheritance (1580), never by war: Toro (1476) ended the last attempt, and after the Restoration of 1640 twenty-eight years of war never brought a Spanish army to Lisbon — Montijo, Elvas, Ameixial, Montes Claros. |
| ARA Aragon | 41 Lisbon, 42 Porto | The same crown's armies. |
| POR Portugal | 339 Tenochtitlan, 340 Cempoala, 341 Tochtepec, 342 Tlaxcala, 343 Tzintzuntzan, 344 Zacatecas, 345 Tututepec, 346 Zaachila, 347 Tamuín, 348 Mayapan, 349 Q'umarkaj, 350 Nojpetén, 351 Cuzcatlán, 352 Bacatá, 353 Hunza, 354 Cusco, 355 Vilcashuamán, 356 Hatuncolla, 357 Potosí, 358 Chan Chan, 359 Lambayeque, 360 Tumbes, 361 Chincha, 362 Quito, 363 Guapondelig, 364 Copiapó, 365 Arauco, 367 Lambaré, 368 Jaragua, 369 Maisí, 386 St Augustine, 390 Buenos Aires | Tordesillas (1494): the line a hundred leagues west of the Cape Verdes gave Castile the Indies but Brazil, and Portugal kept to its side of it in the Americas — Colonia do Sacramento (1680) came after this game. |

### Events

What history did on a date — if the game has come to look like it then (RULES.md §11, *History*). An event's country may be the
holder of a town, whoever that is then (the Safavids rise against whoever holds Tabriz). From its year, on 1 January of
each of the next ten years, an event befalls its country if the country is still in the game and any clause of **If** is true of
it: **fewer towns** than it began with, in **debt**, a named country **holding** any of its towns of 1440, **weaker than** a named
country — so a country doing well escapes it ("—": it always happens). A rising raises a share of each named town's people, less the
country's own soldiers standing there, as one band, which takes the name given when it rises as a state. A new state may come with a
commercial economy, the Indies to sail for, a fleet and a sea power's allowance of ships (the Dutch Republic). A test's clause may
also be a faith: the Dutch rose against any Catholic master of Amsterdam. A war declared **to the end** (Cortés's, Pizarro's) is one
the declarer's computer makes no peace in, however it goes. Five years before, the
country is told; a country a rising threatens may buy relief and put it off ten years, twice at most, for two years of the towns' tax but
never less than half a year of all its own — unless **Relief** says no: Ming's peasants cannot be bought.

| Event | Year | Country | Happens | If | Relief | Why |
|---|---|---|---|---|---|---|
| The haijin lifted | 1567 | MNG Ming | notice | — | no | Yuegang opened to private trade overseas; Ming's computer may build ships again (*Sea bans*). |
| The Later Jin | 1616 | JIA Jianzhou Jurchens | strengthen: 30000 men, 300000 money, cores 164, 196, renamed Later Jin | — | no | Nurhaci united the Jurchen tribes, made the Eight Banners and proclaimed the Later Jin at Hetu Ala. |
| The Seven Grievances | 1618 | JIA Jianzhou Jurchens | war on MNG | — | no | Nurhaci's declaration of war on the Ming: Fushun fell that year, Sarhu was won in 1619, Liaoyang taken in 1621. |
| Drought in Shaanxi | 1628 | MNG Ming | rising in 147, 199, 165, 169, 166: 50% as Shun, band Li Zicheng's rebels | for a person: fewer towns or debt or JIA holds its towns | no | Famine in the north-west, soldiers unpaid, the courier stations closed: Li Zicheng and Zhang Xianzhong rose among them. |
| The rebels in Henan and Sichuan | 1641 | MNG Ming | rising in 146, 171, 202, 148, 158: 50% as Shun, band Li Zicheng's rebels | for a person: fewer towns or debt or JIA holds its towns | no | Li Zicheng took Luoyang (1641) and Kaifeng (1642), promising land and no taxes; Zhang Xianzhong took Chengdu (1644). |
| Liaodong falls | 1621 | MNG Ming | cede 164 to JIA for good | — | no | Sarhu (1619) broke Ming's field army; Shenyang and Liaoyang fell in 1621, and the Later Jin moved its capital there; the Ming never won Liaodong back. |
| The fall of Beijing | 1644 | MNG Ming | rising in 142, 159, 160, 193: 50% as Shun, band Li Zicheng's rebels | for a person: fewer towns or debt or JIA holds its towns | no | Li Zicheng's Shun took Beijing; the Chongzhen emperor hanged himself on Coal Hill, and Wu Sangui let the Qing through Shanhaiguan. |
| Wu Sangui opens Shanhaiguan | 1644 | MNG Ming | cede 196 to JIA | MNG lost 142 | no | The general holding the pass against the Manchus let them through to avenge the emperor on Li Zicheng. |
| The Qing through Shanhaiguan | 1644 | JIA Jianzhou Jurchens | strengthen: 40000 men at 196, cores 142, 146, 147, 159–161, 163, 171, 183, 193–196, 199, renamed Qing | MNG lost 142 | no | Wu Sangui opened Shanhaiguan to Dorgon's banners; the Qing took Beijing from Li Zicheng and proclaimed the Shunzhi emperor there. |
| The Qing take the north | 1644 | MNG Ming | cede 142, 146, 147, 159, 160, 161, 163, 171, 183, 193, 194, 195, 196, 199 to JIA for good | for a person: JIA holds its towns or MNG lost 142 | no | Beijing lost, the north went over to the Qing: Wu Sangui's army and the northern gentry, glad of order. |
| The Qing against Shun | 1644 | JIA Jianzhou Jurchens | war on the holder of 142 | MNG lost 142 | no | The Qing and Wu Sangui routed Li Zicheng at Shanhaiguan and chased him from Beijing to his death in 1645. |
| The Qing take the south | 1645 | MNG Ming | cede 142–154, 158–179, 181–203 to JIA for good | for a person: MNG lost 142 | no | Nanjing (1645), Hangzhou, Fuzhou (1646), Guangzhou (1647): the Southern Ming pretenders fell one by one, until only Guangxi, Guizhou and Yunnan held out. |
| The Qing against the Southern Ming | 1646 | JIA Jianzhou Jurchens | war on MNG | MNG lost 142 | no | The Qing pursued the Ming pretenders south for sixteen years: the Longwu emperor caught in 1646, the Yongli emperor driven into Burma and strangled at Kunming in 1662. |
| Shelon | 1471 | MOS Muscovy | war on the holder of 96 | — | no | Ivan III's army beat Novgorod's on the Shelon in 1471, when the republic looked to Lithuania; he annexed it in 1478. |
| The Bahmani split | 1490 | BAH Bahmani Sultanate | split: 286, 284, 258, 259, 260, 280, 281, 282, 283, 307, 300, 301, 302, 256, 257, 255, 269, 270, 271, 254, 273 as Ahmadnagar Sultanate (AHM, #a8b860); 287, 262, 278, 279, 291, 265, 266, 292 as Golconda Sultanate (GLK, #7fa0c8); 261, 263, 264, 288, 289, 290, 293, 294, 295, 296, 267, 297 as Bijapur Sultanate (BIJ, #9a7fc0), truces, for good | for a person: fewer towns or debt or weaker than VIJ | no | After Mahmud Gawan's execution (1481) the governors made themselves sultans: Ahmadnagar (1490), Bijapur (1490), Golconda (1518); Bidar kept the Bahmani shadow. Each sultanate takes the Bahmanis' conquests on its side too — Khandesh, Malwa, Gujarat and anything farther north to Ahmadnagar, the east coast and the Tamil south to Golconda, Vijayanagara's west and Malabar to Bijapur: what the governors held, they kept. |
| The Safavids | 1501 | the holder of 116 | state in 116, 120: 25% as Safavid Persia (SAF, #2f877f), Shia, truces | for a person: fewer towns or debt | yes | Ismail, fourteen, at the head of the Qizilbash: Shirvan in 1500, Tabriz in 1501, Shia Islam the faith of Iran. |
| The Qizilbash | 1501 | SAF Safavid Persia | strengthen: 15000 men at 116, 100000 money | — | no | The Turkmen tribes of the Safaviyya order, who fought for Ismail as for a saint: seven thousand of them broke the Aq Qoyunlu's thirty thousand at Sharur (1501). |
| The Crimean Khanate | 1441 | GHO Great Horde | split: 98 as Crimean Khanate (CRI, #c4a46a) | — | no | Hacı Giray made Crimea a khanate of its own in 1441, recognised by 1449, with Lithuania's help. |
| Astrakhan breaks away | 1466 | GHO Great Horde | split: 133 as Astrakhan Khanate (AST, #b0a080) | fewer towns or debt or weaker than MOS | yes | Mahmud bin Küchük made Astrakhan a khanate of its own in the 1460s. |
| The sack of Sarai | 1502 | CRI Crimean Khanate | war on GHO | — | no | Mengli Giray of Crimea, Ivan III's ally, sacked Sarai in 1502: the Great Horde was no more. |
| Babur at Kabul | 1504 | the holder of 127 | state in 127: 30% as Mughal Empire (MUG, #649e5e) | — | no | Driven out of Fergana and Samarkand by the Uzbeks, Babur took Kabul with a few thousand men and looked to Hindustan. |
| Selim's army | 1516 | OTT Ottoman Empire | strengthen: 30000 men at 108 | — | no | Selim brought sixty thousand men, the Janissaries' muskets and a train of cannon to Marj Dabiq: the army that had beaten the Safavids at Chaldiran (1514), marched south. Raised at Aleppo if the Ottomans hold it, else at their capital. |
| Selim against the Mamluks | 1516 | the holder of 84 | war on MAM | stronger than MAM | no | Marj Dabiq (1516) and Ridaniya (1517): Syria, Egypt and the holy cities the Ottomans' in a year — Constantinople's master against Cairo's, whoever holds it. |
| Panipat | 1526 | MUG Mughal Empire | war on the holder of 269 | — | no | Babur's guns and twelve thousand men against Ibrahim Lodi's hundred thousand: the Mughal Empire begun. |
| Mohács | 1526 | HUN Hungary | inherited by AUS | OTT holds its towns | no | Louis II drowned fleeing Suleiman's army; the crown of St Stephen went to Ferdinand of Habsburg. |
| The Bohemian crown | 1526 | BOH Bohemia | inherited by AUS | OTT holds HUN's towns | no | Louis II was king of Bohemia too: the estates elected Ferdinand, and the lands of the Bohemian crown were the Habsburgs' for good. |
| Talikota: Bijapur | 1565 | BIJ Bijapur Sultanate | war on VIJ | — | no | The Deccan sultans, rivals until then, joined against Rama Raya and sacked Vijayanagara. |
| Talikota: Golconda | 1565 | GLK Golconda Sultanate | war on VIJ | — | no | The Qutb Shahis of Golconda in the league of 1564. |
| Talikota: Ahmadnagar | 1565 | AHM Ahmadnagar Sultanate | war on VIJ | — | no | The Nizam Shahis of Ahmadnagar in the league of 1564. |
| The league's armies: Bijapur | 1565 | BIJ Bijapur Sultanate | strengthen: 10000 men, 100000 money | — | no | The four sultans brought perhaps eighty thousand foot and thirty thousand horse to the Krishna; Ali Adil Shah's Bijapur the most. |
| The league's armies: Golconda | 1565 | GLK Golconda Sultanate | strengthen: 10000 men, 100000 money | — | no | Ibrahim Qutb Shah's army, its guns among the heaviest of the day. |
| The league's armies: Ahmadnagar | 1565 | AHM Ahmadnagar Sultanate | strengthen: 10000 men, 100000 money | — | no | Hussain Nizam Shah's, whose guns opened the battle. |
| The Catholic Monarchs | 1479 | ARA Aragon | inherited by CAS | — | no | Ferdinand king of Aragon, married to Isabella of Castile since 1469: two crowns under one couple, Spain in all but name. |
| Provence to the crown | 1481 | ANJ Anjou | inherited by FRA | — | no | René of Anjou died in 1480 and his nephew Charles in 1481: Provence and Anjou passed to Louis XI. |
| The Burgundian succession: Dijon | 1482 | BUR Burgundy | cede 26 to FRA | weaker than FRA or fewer towns | no | Charles the Bold fell at Nancy (1477), and Louis XI took the duchy of Burgundy itself. |
| The Burgundian succession | 1482 | BUR Burgundy | inherited by AUS | weaker than FRA or fewer towns | no | Mary of Burgundy, married to Maximilian of Habsburg, died in 1482: the Low Countries went to their son. |
| Brittany to France | 1491 | BRI Brittany | inherited by FRA | weaker than FRA | no | Beaten at Saint-Aubin-du-Cormier (1488), Anne of Brittany married Charles VIII; the duchy was joined to the crown for good in 1532. |
| Charles V's abdication | 1556 | AUS Austria | cede 27, 28 to CAS | CAS holds ARA's towns | no | Charles V gave Spain and the Netherlands to his son Philip II, Austria to his brother Ferdinand — where Castile and Aragon are one. |
| The Dutch Revolt | 1568 | the holder of 28 | state in 28, 27: 40% as Dutch Republic (NED, #f08a30), Protestant, commerce, indies, fortress, truces, guarded by ENG, 30 ships, navy ×2, with the colonies BUR founded | Catholic | yes | Alba's Council of Troubles, the tenth penny and Spain's bankruptcies (1557, 1560, 1575): William of Orange's revolt, the Dutch Republic of 1581 — with any colony the Burgundian Netherlands founded, the Low Countries' own. |
| The Sea Beggars | 1572 | NED Dutch Republic | strengthen: 10000 men at 28, 150000 money | — | no | The Beggars of the sea took Brill on 1 April 1572 and Holland and Zeeland rose; William of Orange came back with German mercenaries, paid with the towns' money and English loans. Raised at Amsterdam if the Republic holds it, else at its capital. |
| The Wars of the Roses | 1455 | ENG England | rising in 12: 15% as House of York, band the Yorkists | for a person: fewer towns or weaker than FRA | no | France lost at Castillon (1453), Henry VI mad: Richard of York against the Lancastrians — St Albans (1455), Towton (1461), Bosworth (1485), thirty years of England at war with itself. |
| Varna | 1444 | OTT Ottoman Empire | strengthen: 10000 men | — | no | Murad II came back from his abdication to crush the Hungarian crusade at Varna. |
| Mehmed's great guns | 1453 | OTT Ottoman Empire | strengthen: 20000 men, 200000 money | — | no | Mehmed II's army of 80,000 and Orban's cannon before Constantinople. |
| The fall of Constantinople | 1453 | OTT Ottoman Empire | war on BYZ | stronger than BYZ | no | The Theodosian walls breached on 29 May 1453: the Roman Empire's end, the Ottomans' capital. |
| Constantinople taken | 1453 | BYZ Byzantium | cede 84 to OTT | weaker than OTT | no | After fifty-three days of siege the city fell: Constantine XI died on the walls. |
| Moctezuma I | 1441 | AZT Triple Alliance | strengthen: 1000 men, 100000 money | — | no | Moctezuma I and his brother Tlacaelel made the Triple Alliance an empire of tribute. |
| The Huasteca | 1458 | AZT Triple Alliance | war on HUA | stronger than HUA | no | Moctezuma I's armies on the Gulf coast in the late 1450s. |
| Totonacapan | 1460 | AZT Triple Alliance | war on TOT | stronger than TOT | no | Cempoala and the Totonac country made tributaries in the 1460s. |
| The Chinantla | 1463 | AZT Triple Alliance | war on TCH | stronger than TCH | no | The lowlands of the Chinantec and Mazatec, conquered under Moctezuma I and Axayacatl. |
| Ahuitzotl | 1486 | AZT Triple Alliance | strengthen: 1500 men | — | no | The greatest conqueror of the Mexica, from the Gulf to Soconusco. |
| Ahuitzotl against the Zapotecs | 1487 | AZT Triple Alliance | war on ZAP | stronger than ZAP | no | The wars of Oaxaca, which ended with Zapotec tribute and a marriage. |
| Pachacuti's reforms | 1441 | INC Inca | strengthen: 12000 men, 250000 money | — | no | Pachacuti, Sapa Inca from 1438, rebuilt Cusco, made the roads and the storehouses — the army's pay was their grain and cloth — and the Inca's army the largest of the Andes, in time for the Collao. |
| The Charka | 1450 | INC Inca | war on CRC | stronger than CRC | no | The highlands of Charcas, south of the Titicaca. |
| The Chincha | 1458 | INC Inca | war on CHI | stronger than CHI | no | The rich traders of the coast, bound to Cusco by the 1460s. |
| Topa Inca's army | 1463 | INC Inca | strengthen: 8000 men, 150000 money | — | no | The levies of every conquered province, fed from the storehouses along the roads: Topa Inca took some 30,000 men north against Chimor and Quito. |
| Topa Inca against Chimor | 1463 | INC Inca | war on CHM | stronger than CHM | no | The coastal kingdom of Chan Chan, conquered about 1470 when the Inca cut its canals. |
| The Cañari | 1470 | INC Inca | war on CNR | stronger than CNR | no | Topa Inca's conquest of the southern Ecuadorian highlands; the Cañari never forgave it. |
| Huayna Capac's army | 1480 | INC Inca | strengthen: 6000 men, 150000 money | — | no | The mitmaq colonists and the standing garrisons of the north, the army Huayna Capac led for thirty years on the Ecuadorian frontier. |
| Quito | 1480 | INC Inca | war on QTO | stronger than QTO | no | Topa Inca and Huayna Capac took the north, Quito their second capital. |
| The Diaguita | 1485 | INC Inca | war on DIA | stronger than DIA | no | Topa Inca's march south, into the Diaguita valleys and on to the Maule. |
| Veracruz | 1519 | CAS Castile | war on the holder of 340 | — | no | Cortés founded Villa Rica de la Vera Cruz on the Totonac coast and won Cempoala's lord to his side: the one port of the Aztecs' world, his way in. Mexico has no other harbour on this map — a landing needs a port, and the Aztecs had none. |
| Cortés | 1519 | CAS Castile | war on AZT, to the end | — | no | Cortés landed at Veracruz with five hundred men, burnt his ships and marched inland with the Totonacs and the Tlaxcalans. No peace was made with the Mexica: the war ended with Tenochtitlan's fall and Cuauhtémoc a prisoner (1521). |
| The Tlaxcaltecs | 1519 | TLX Tlaxcala | war on AZT | — | no | Tlaxcala, never conquered by the Triple Alliance, fought Cortés for a fortnight and then joined him: tens of thousands of Tlaxcaltecs marched on Tenochtitlan, and Tlaxcala kept its privileges under Spain for three centuries. |
| Cortés's allies | 1519 | AZT Triple Alliance | state in 342, 341, 346: 30% as Tlaxcaltec League (TXL, #c89a5a), truces, guarded by CAS | at war with CAS | no | The peoples the Mexica had conquered or fought their flower wars on — Tlaxcala, Huexotzinco, the Totonacs, the Zapotecs — rose with Cortés: the fall of Tenochtitlan was their war as much as his. Only where the Aztecs hold those towns, once Castile is at war with them. |
| Cortés's army | 1520 | CAS Castile | strengthen: 8000 men at 340 | CAS holds TOT's towns | no | Narváez's men, sent to arrest Cortés, joined him instead (1520); with the reinforcements from Cuba and the brigantines built for the lake, Cortés came back to Tenochtitlan in 1521. Raised at Cempoala, once Castile holds it. |
| Atahualpa | 1529 | INC Inca | state in 362, 363: 30% as Atahualpa's Quito (ATA, #7fae6a) | for a person: fewer towns or debt | no | Huayna Capac died of smallpox about 1527; his sons fought five years for the empire, Huáscar from Cusco and Atahualpa from Quito, with the northern armies. Pizarro landed as Atahualpa won. Only where the Inca hold the north. |
| Tumbes | 1532 | CAS Castile | war on the holder of 360 | — | no | Pizarro's landing place, the port of the Chimú coast: the Inca had no harbour of their own, and on this map a landing needs a port. |
| Pizarro | 1532 | CAS Castile | war on INC, to the end | — | no | Pizarro landed at Tumbes with 168 men, in the Inca's civil war between Huáscar and Atahualpa. No peace either: Atahualpa's ransom bought him nothing, and the war went on to Vilcabamba's fall and Túpac Amaru's execution (1572). |
| Pizarro's army | 1533 | CAS Castile | strengthen: 8000 men at 360 | CAS holds CHM's towns | no | Almagro's men and the reinforcements from Panama and Nicaragua, and the Inca's own enemies — the Cañari, the Chachapoya, Huáscar's party: Cusco fell in 1533. Raised at Tumbes, once Castile holds it. |
| The Granada War | 1482 | CAS Castile | war on GRA | stronger than GRA | no | Ferdinand and Isabella's ten years' war for the last Muslim kingdom of Spain: Granada fell on 2 January 1492. |
| Shaybani Khan | 1500 | UZB Uzbek Khanate | strengthen: 8000 men, 100000 money | — | no | Muhammad Shaybani led the Uzbeks south: Bukhara (1499), Samarkand (1500), Herat (1507) — the Timurids' Transoxiana theirs. |
| The Union of Lublin | 1569 | LIT Lithuania | inherited by POL | weaker than MOS | no | Pressed by Muscovy in the Livonian War, Lithuania's lords joined Poland in one Commonwealth. |
| The Iberian Union | 1580 | POR Portugal | inherited by CAS | weaker than CAS | no | Sebastian fell at Alcácer Quibir (1578) without an heir; Philip II claimed the crown, and Alba's army made it good in 1580. |
| The Union of the Crowns | 1603 | SCO Scotland | inherited by ENG | — | no | Elizabeth died childless: James VI of Scotland became James I of England, one king for both crowns. |
| The Restoration of Portugal | 1640 | the holder of 41 | state in 41, 42, 366, 387, 388, 389, 394, 395, 319, 264, 267, 283, 243, 115, 114, 298, 251: 40% as Portugal (PRT, #9fd29a), indies, walls, truces, guarded by ENG, 20 ships | CAS holds POR's towns | no | With Catalonia in revolt and Spain's armies tied down, the nobles of Lisbon acclaimed John IV of Braganza; Brazil, Angola, Mozambique and the Estado da Índia went with him; it held out 28 years — Montijo (1644), Montes Claros (1665) — with England's help from 1661. Not to be bought off: Catalonia had risen the same year, and Spain had no more to give. |
| The Ōnin War | 1467 | JPN Ashikaga Japan | split: 212, 213 as Uesugi (UES, #9db4d6); 215, 216 as Date (DTE, #c9b0e0) | — | no | Hosokawa and Yamana fought over the shogun's succession in Kyoto for ten years; the great lords went their own way — the Sengoku. |
| Sunni Ali | 1464 | SON Songhai | strengthen: 4000 men, 50000 money, cores 328, 330 | — | no | Sunni Ali, at the head of the Songhai cavalry and the Niger fleet, made Gao's little kingdom an empire. |
| Sunni Ali at Gao | 1464 | the holder of 327 | state in 327: 40% as Songhai (SNG, #d8a868) | SON lost 327 | no | Wherever Gao's masters had been, the Sunni dynasty rose there again: Songhai's horsemen were the Sahel's strongest. |
| Timbuktu | 1468 | SON Songhai | war on the holder of 328 | — | no | Sunni Ali drove the Tuareg out of Timbuktu in 1468. |
| Djenné | 1473 | SON Songhai | war on the holder of 330 | — | no | Djenné fell to Sunni Ali in 1473, after a siege of seven years, the story goes. |
| The Nayaks | 1565 | VIJ Vijayanagara | split: 292, 297, 267 as Madurai Nayaks (MDN, #e0a0a8); 266, 265 as Thanjavur Nayaks (TNJ, #c890b8); 293, 294, 295, 296 as Mysore (MYS, #b8a0d8) | for a person: fewer towns or at war with BIJ or at war with GLK or at war with AHM | no | After Talikota the Aravidu kings ruled from Penukonda and Chandragiri; the Nayaks of Madurai and Thanjavur and the Wodeyars of Mysore went their own way — and the Keladi Nayaks with the western coast, here Mysore's. The kings kept the Raichur country and the old capital's land, till Bijapur and Golconda took it in the 1640s. |
| Akbar in Bengal | 1574 | MUG Mughal Empire | war on the holder of 274 | — | no | Akbar's generals beat Daud Khan Karrani at Tukaroi (1575) and Rajmahal (1576): Bengal a Mughal province. |

### Revenue

A country whose treasury saw only part of what its people paid (RULES.md §2, *Tax*): its tax brings in this share. Workshops and the
capital's own money are paid in full.

| Country | Share | Why |
|---|---|---|
| MNG Ming | 0.6 | The land tax was light and fixed by the founder, and collected in kind; much of it was spent where it was raised and never reached Beijing — the Ming state was poor for its size (Ray Huang). |


### Growth

How far a town's people grow (RULES.md §2, *Pop growth*): at the usual rate while there is room, slowing as they near the ceiling —
a multiple of the town's people of 1440, a colony's own number, what the epidemics leave of the Americas' — and stopping there. Buying
people brings a town no further than that either. A land filled up before the
plough, the potato and the city's trade could feed more: the world's people grew perhaps half again in these two centuries, Europe's
two thirds, India's and Japan's about double (*People in history*). Without it every town grew 1–1.5% a year for 210 years, the world
some three times as much as it did.

| Towns | Ceiling | Why |
|---|---|---|
| Inland | 2.5 | The farmland of the age: Europe's villages full again by the 1580s, China's by about 1600. |
| On a river or the coast | 3 | The towns trade fed — London eightfold, Amsterdam tenfold, Seville and Lisbon with the Indies — by people who came, not born there. |
| In India: 252–308 | 5 | India's people about doubled in these two centuries (82 to 160 million, *People in history*): rice and wheat land not yet full, and the Mughals' peace from Akbar on. Higher than the rest because plague and war keep a town well under its ceiling: at the usual multiple its towns grew a third. |
| In Korea and Japan: 204–208, 210–222 | 5 | Japan's people doubled and more (new rice land, the Tokugawa peace), Korea's grew until the Imjin War: the region from 15 to 31 million. At the usual multiple its towns grew a third. |
| Colonies | 5,000 people | The colonies of the age were small: New England some 23,000 souls in 1650, New Netherland 4,000, New France under 1,000, the Siberian forts a few hundred; Portuguese Brazil the largest, with perhaps 70,000 settlers and more enslaved Africans. Bigger here than history (a game person is about a hundred), so that a colony still pays for its founding. |
| Struck by the Great Dying | what the epidemic leaves | Mexico's people fell from perhaps 15–25 million to under 2 million by 1620, the Andes' by as much; they grew again only in the next century. Once a region's epidemic has begun its towns grow back no further than what its thirty years leave of their people of 1440 (*No immunity*) — about a third for Mexico and the Andes. |
### Nomads

The peoples of the herds (RULES.md §2, *Nomads*): three quarters of the tax, half again as many men under any law until arquebuses
reach half their neighbours, and poor at taking walls — strong in the field and stalled before Moscow's Kremlin and Kazan's walls. Each
settles down once it holds 5 settlements, as the Uzbeks did in Bukhara.

| Countries | Why |
|---|---|
| GHO Great Horde | Küchük Muhammad's horde, the Golden Horde's heirs between the Volga and the Don, raiding Muscovy and Lithuania. |
| UZB Uzbek Khanate | Abu'l-Khayr's Uzbeks on the Tura and the Tobol, before Shaybani took them south to Samarkand. |
| MOG Moghulistan | The Chagatai khans' tribes of the Tian Shan and the Ili. |
| OIR Oirats | Esen's four Oirat tribes, who took the Ming emperor at Tumu in 1449. |
| NYU Northern Yuan | The eastern Mongols of the Kherlen, Chinggis's line. |
| TUA Timbuktu | The Tuareg of the Sahel, who held Timbuktu from 1433 until Sunni Ali took it in 1468. |

### Arms

The peoples of the Americas fought without steel, horses or gunpowder, and had no ships for the open sea (RULES.md §5, *Arms*): their
men carry **stone** (×0.5 a man) and fight at the share below besides until they have learnt steel; they start without swords, pikes,
horses, cannons or cogs. Swords and pikes come with steel — their men re-armed at a price, as they can afford it; the rest are each
learnt only from a neighbour by land who has it, before any other technology — steel, cannons and ships only from the newcomers,
horses from another people too. Till then they bank no research they cannot use, and no company of mercenaries and no banker serves
them.

Most of Africa had iron for two thousand years, but neither guns nor, south of the Sahel, horses: the peoples below fight as anyone does
(a share of 1), and start without what is named — learnt, as the Americas' are, from a neighbour by land who has it, beside their own
research; cannons and ships only from the Old World.

| Countries | Fight at | Without | Why |
|---|---|---|---|
| AZT, TOT, TLX, PUR, ZCT, MIX, ZAP, HUA, MAY, QUI, ITZ, PIP, TCH, MUI, ZAQ, INC, COA, CRC, CHM, CHI, QTO, CNR, DIA | 0.8 | swords, pikes, cavalry, cannons, cogs | The empires and kingdoms of Mexico and the Andes: obsidian blades, bronze maces, quilted cotton armour, slings — no match for steel armour, horses and guns, as Cortés at Centla and Otumba and Pizarro's men in Cusco found. With stone, 0.4 of a European swordsman. |
| MAP, TUP, GUA, TAI, IRO, ALG, COS, NAT, PUE, CAL | 0.6 | swords, pikes, cavalry, cannons, cogs | The peoples of the forests, plains and islands: stone, wood and bows — 0.3 of a swordsman. |
| MAL, SON, TUA, KNB, HAU, JOL, MSI, AIR, DAR, OYO, ETH, ADA, ALW | 1 | cannons | The Sahel's cavalry kingdoms, Ethiopia and Nubia: iron swords and lances, horses and mail — but no guns before the Ottomans and the Portuguese brought them in the 1540s. |
| EDO, BON, ZIM, MUT, KIT, KIL, MOM, MLN, AJU | 1 | cavalry, cannons | The forest kingdoms, the Zimbabwe plateau, the lakes and the Swahili towns: iron, but no horses — the tsetse fly killed them — and no guns. |
| KON, NDO, LOA | 1 | cavalry, cannons, cogs | Kongo and its neighbours: iron and the tsetse, and canoes, not ships. |

### No immunity

The peoples of the Americas had never met smallpox, measles or influenza (RULES.md §11, *The Great Dying*). Region by region: the
first time an outsider's army reaches one of a region's towns — or the years below after a neighbouring region's began, the disease
running ahead of the conquerors — its towns lose the share below of their people each year, the first two years' and then the other,
for thirty years in all, whoever holds them; and the region's armies with them. Smallpox reached the Caribbean in 1518, Mexico in 1520
(killing perhaps a third of it, the emperor Cuitláhuac among them), the Andes by 1525–27 (killing Huayna Capac and setting off the
civil war Pizarro walked into), the Mississippian towns with de Soto from 1539 and New England only in 1616–19 — so Mexico's comes 25
years after the Caribbean's, North America's 20 after Mexico's, unless an outsider's army brings it sooner.

| Region | Countries | First two years | Then | Spreads from | Why |
|---|---|---|---|---|---|
| the Caribbean | TAI | 30% | 8% | Mexico (2) | The islands, where the first ships came: the Taíno nearly gone within two generations. |
| Mexico | AZT, TOT, TLX, PUR, ZCT, MIX, ZAP, HUA, MAY, QUI, ITZ, PIP, TCH | 15% | 3% | the Caribbean (25), the Andes (5) | Central Mexico and the Maya lands: the great epidemics of 1520, 1545 and 1576. |
| the Andes | MUI, ZAQ, INC, COA, CRC, CHM, CHI, QTO, CNR, DIA | 15% | 3% | Mexico (5), the south (5) | New Granada and Tawantinsuyu: the smallpox of the 1520s, ahead of Pizarro. |
| the south | MAP, TUP, GUA | 10% | 3% | the Andes (5) | Chile, Brazil and the Paraná, farther from the first contacts and more scattered. |
| North America | IRO, ALG, COS, NAT, PUE, CAL | 10% | 3% | Mexico (20), the Caribbean (45) | The Mississippian towns and the peoples of the woodlands and the Pueblos: de Soto's march, and the New England epidemic of 1616–19; the Calusa of Florida, who held out into the 1700s. |

### Cores

Where a town's cores at the start are not simply its holder's (RULES.md §2, *Conquest*): a conquest not yet made its own, held
since the year given — compliant by now, but paying as a conquest does, and its old lords' to take back as core.

| Settlement | Cores | Held since | Why |
|---|---|---|---|
| 24 Rouen | FRA France | 1419 | Henry V took it after a six months' siege; Normandy never took to English rule, and Charles VII had it back in 1449. |
| 25 Bordeaux | ENG England, FRA France | 1154 | Gascony, England's for three centuries through Eleanor of Aquitaine, its wine London's — it rose for the English in 1452 — and the French kings' claim. |

### Walls

The great fortresses of 1440 begin with **Walls** (RULES.md §3 and §6: ×1.8 in defence, a siege twice as long — both worn down by
cannons), as if built in play. Every other settlement begins without.

| Settlements | Why |
|---|---|
| 93 Moscow | The Kremlin's white stone walls of 1367: Tokhtamysh took them only by a trick in 1382, and the Tatars who came after burnt the suburbs and went home. |
| 379 Pskov | The Krom and its five rings of stone, which held against Stefan Batory's great siege of 1581. |
| 84 Constantinople | The Theodosian Walls, unbroken for a thousand years until the cannons of 1453. |
| 67 Vienna | The walls that held against Suleiman in 1529. |
| 45 Venice | The lagoon itself: no enemy took the city in a thousand years. |
| 74 Smolensk | Lithuania's fortress on the Dnieper, fought over by Moscow for a century. |
| 43 Granada | The Alhambra: Granada fell only after the ten years' war of 1482–1492. |
| 23 Calais | England's fortress in France, held until 1558. |
| 15 Paris | Charles V's walls of the 1370s, the largest of Europe: Joan of Arc failed before them in 1429, and the English held the city only by Burgundy's favour till 1436. |
| 142 Beijing | The walls of 1419 that Esen's Oirats could not break in 1449. |
| 160 Datong, 195 Xuanfu, 182 Yulin, 196 Shanhaiguan | The garrisons of the Great Wall, the nine frontier commands; Shanhaiguan held until 1644. |
| 286 Daulatabad | Devagiri, the fortress on a rock that was never stormed. |
| 300 Chittor, 302 Gwalior | The great Rajput hill forts. |
| 289 Vijayanagara | Seven rings of walls, as the travellers counted them. |
| 339 Tenochtitlan | The island city on its lake, reached only by causeways: Cortés took it after a siege of 93 days. |
| 354 Cusco | Sacsayhuamán above the city, begun under Pachacuti: 190 Spaniards held it for months in 1536. |

### Universities

The universities of 1440 begin with a **University** and its **Library** (RULES.md §3 and §4), as if founded in play — three a
country at most.

| Settlements | Why |
|---|---|
| 65 Prague | The Charles University, of 1348. |
| 67 Vienna | Rudolf IV's, of 1365. |
| 70 Kraków | Of 1364, refounded in 1400. |
| 64 Heidelberg | Of 1386. |
| 59 Cologne | Of 1388. |
| 15 Paris | The Sorbonne, the mother of the northern universities. |
| 19 Toulouse | Of 1229. |
| 51 Bologna | The oldest, from 1088. |
| 50 Rome | The Sapienza, of 1303. |
| 52 Naples | Frederick II's, of 1224. |
| 49 Florence | The Studium, of 1321. |
| 31 Turin | Of 1404. |
| 41 Lisbon | Portugal's, in Lisbon from 1377 to 1537. |
| 35 Valladolid | Castile's second. |
| 104 Cairo | Al-Azhar, of 970. |
| 99 Fez | Al-Qarawiyyin, of 859. |
| 328 Timbuktu | The Sankore mosque's scholars. |
| 122 Samarkand | Ulugh Beg's madrasa and observatory, of 1420. |
| 143 Nanjing | The Guozijian, the empire's college for its officials (Beijing's was the other). |
| 204 Hanseong | The Sungkyunkwan, of 1398. |

### Treasure

The gold the conquistadors came for (RULES.md §6, *Treasure*): whoever takes one of these towns **by force** from the country that
held it in 1440 gets its treasure at once — each time those lords lose it, never in a peace, and never one of the Americas' own
peoples: it is the newcomers' prize. The silver mines pay their holder their yield a year from the year they were opened,
whoever that is.

| Settlement | Treasure | Silver | From | Why |
|---|---|---|---|---|
| 339 Tenochtitlan | 600,000 | — | — | Moctezuma's treasure, which Cortés took in 1520 and lost on the Noche Triste. |
| 354 Cusco | 600,000 | — | — | The gold of the Coricancha and Atahualpa's ransom, 1533. |
| 352 Bacatá | 200,000 | — | — | The Muisca gold Jiménez de Quesada took in 1537 — the land of El Dorado. |
| 358 Chan Chan | 200,000 | — | — | Chimor's gold, which the Inca carried off to Cusco around 1470. |
| 343 Tzintzuntzan | 100,000 | — | — | The Purépecha's silver and copper, given up to Olid in 1522. |
| 357 Potosí | — | 200,000 | 1545 | The Cerro Rico, found in 1545: for a century the world's greatest silver mine. |
| 344 Zacatecas | — | 100,000 | 1548 | The silver veins found in 1546, worked from 1548. |


## The Holy Roman Empire

The Empire is every settlement marked **HRE** above. A **German state** is a country with a capital inside it (RULES.md §10, *The
Emperor*): Savoy and Burgundy are German states, Milan (in Imperial Italy) is not, and an outsider taking a town of the Empire stays
one. The Empire is a **crown**, worn for life by one German state and won by election; the whole of RULES.md §10's crown is played —
the Emperor and his electors, Imperial Authority, Defender of the Empire, the free cities' dues, the imperial ban, and the estates'
four reforms put to the Diet. Two German states think 10 better of each other, and every German state thinks the crown's authority
÷ 5 better of the Emperor.

**Imperial Authority** starts at **20**, Frederick III being the Empire's "arch-sleepyhead", and moves as RULES.md §10 has it.

**What the crown gives.** **Defender of the Empire**: an outsider attacking a German state calls the Emperor into the war on its
side. **The imperial cities pay their dues**: every free city — LUB, the one on this map — pays the Emperor 5% of its yearly
money, when positive, while the two are not at war.

### The Emperor

At the start the Emperor is **STY Inner Austria**: Frederick III, elected King of the Romans on 2 February 1440. He rules for life —
each year there is a 4% chance he dies — and the throne falls vacant if his country is no longer a German state, is out of the game
or becomes someone's vassal. Either way the electors meet six months later.

### The electors

Seven votes choose the Emperor, each belonging to a settlement. The **King of Bohemia**, the **Count Palatine**, the **Duke of
Saxony** and the **Margrave of Brandenburg** vote with their towns — conquer one and its vote is yours. The three **archbishops**
vote only while their see holds the town: Mainz, Trier or Cologne taken by anyone else is a silent vote.

| Vote | Settlement | Holder at start |
|---|---|---|
| Archbishop of Mainz | 63 Mainz | MAI Mainz |
| Archbishop of Trier | 62 Trier | TRI Trier |
| Archbishop of Cologne | 59 Cologne | COL Cologne |
| King of Bohemia | 65 Prague | BOH Bohemia |
| Count Palatine of the Rhine | 64 Heidelberg | PAL Palatinate |
| Duke of Saxony | 60 Wittenberg | SAX Saxony |
| Margrave of Brandenburg | 58 Brandenburg | BRA Brandenburg |

### Elections

**Candidates:** the reigning or late Emperor's country and every German state of 40,000 people or more — never an outsider — none
of them anyone's vassal, and **only Catholics**, Protestants too after 1517: no Sultan, Tsar or Hussite king wears this crown, nor
the King of France. A person's electors vote as the person chooses; a computer's for the candidate it scores highest — its opinion of it,
+20 for the reigning or late Emperor's country, +1 for each 2,000 money promised (2,000 × x) up to +30, −20 for a candidate of
150,000 people or more, −50 for one at war with it, and −20 for one of another faith — or for itself if it is that country or the
greater. Promises are paid when the votes are cast, whoever they go to. A majority of the votes cast wins; without one, the
electors vote again between the two leaders. A tie goes to the reigning or late Emperor's country, then the larger people.
## Research

**Rivals drive research** and **ideas spread** ([the rules](#rules-4)). Each rival — a neighbour by land or strait, or an enemy in
war, of a military power between half and twice your own — adds 10% to your research, up to 50%; each neighbour or port on your seas
that already knows a technology takes 10% off its cost, down to half. Europe's crowded states drive each other on; an empire without
a peer, as Ming is in 1440, does not — and what is known along the coasts and the roads reaches everyone in time.

**Libraries count by the share of your land** that has one: a library in every settlement gives +50%, in half of them +25% — so a
small realm thick with learning, Venice or Florence, reads as much as a great one with a library here and there. Universities count
as on every map.

### Gunpowder

Where the handgun was made, and from where it spread: these may research **arquebuses** and **muskets** on their own; every other
country only once a contact of its has them — a neighbour by land or strait, a country with ports on its seas or ships sailing them,
or an enemy in war ([the rules](#rules-4)). Persia had them from the Ottomans after Chaldiran (1514), India with Babur (1526), Ming
from the Portuguese in the 1520s–40s, Japan from a Portuguese ship at Tanegashima (1543).

| Countries | Why |
|---|---|
| NOR, SWE, DEN, LIV, TEU, ENG, SCO, FRA, ANJ, BUR, BRI, SAV | The arquebus of the Burgundian and Italian wars, Europe's north and west. |
| CAS, ARA, POR, GRA, MIL, VEN, GEN, FLO, PAP, NAP | Iberia and Italy: the arquebusiers of the Italian Wars, the Spanish musket. |
| LUB, BRA, SAX, COL, TRI, MAI, PAL, BMU, BOH, SIL, AUS, STY, SWI | The Empire: the Hussites' handguns, the Landsknechts. |
| POL, LIT, HUN, WAL, MOL, MOS, NOV | Central and eastern Europe: the Black Army of Hungary, Muscovy's pishchal'niki. |
| OTT, BYZ | The Ottomans: the Janissaries' tüfek from the late 1400s. |

### Not before

Gunpowder's arms came in their own time, whatever a court spent: these may be researched only from the year given.

| Technology | From | Why |
|---|---|---|
| arquebuses | 1470 | The matchlock, its trigger and serpentine, spread in the Burgundian and Italian wars of the 1470s. |
| muskets | 1520 | The heavy musket of the Spanish tercios, from the Italian Wars of the 1520s. |

### Technologies of its own

Six more in this map's tree, beside the guns and the ships ([the rules](#rules-4)), each from its year.

| Technology | Why |
|---|---|
| fieldArtillery | From 1500, needing cannons. The cannon on a limbered carriage that kept pace with the army, Charles VIII's in Italy in 1494: your cannons count a quarter more in every battle but a storm. |
| reiters | From 1540, needing arquebuses. The German Schwarze Reiter with their wheellock pistols, from Mühlberg (1547) to the Wars of Religion, who rode at the pike squares and fired: your cavalry fights at ×1.6, and pikes no longer stop it. |
| cuirassiers | From 1600, needing reiters. The armoured pistol horsemen of the Thirty Years' War, Pappenheim's and the Swedes': your cavalry fights at ×1.8, and neither pikes nor muskets stop it. |
| quarantine | From 1450. The lazaretto of Venice (1423) and Ragusa's forty days: plague strikes half as often. |
| silverSmelting | From 1555. The patio process, silver won from its ore with mercury — Bartolomé de Medina's at Pachuca (1554), Potosí's from 1571, when its yield rose fivefold: your silver mines yield half as much again. |
| navigation | From 1580, needing carracks. The charts, the log line and the pilots' rutters of the ocean crossings — Mercator's projection (1569), the Casa de Contratación's Padrón Real: your fleets and your armies at sea sail a quarter faster. |

## Society

**A commercial economy may be adopted** from 1500 ([the rules](#rules-2)), by a country with steel and a market in a quarter of its settlements:
the end of serfdom and of the feudal levy — the peasants' dues turned into rents and wages, land and labour bought and sold. Its tax
grows 2% a year, up to half as much again; the Feudal levy is gone; for ten years the peasants and the lords who lost their dues are
likelier to rise. Ming's light, fixed land tax stays light under it: the growth is of what its treasury sees.

The computer keeps its vassals here: it integrates none (RULES.md §10, *Integration* — a person still may). Moldavia and Wallachia
stayed the Sultan's tributaries for centuries, Crimea his vassal, the Empire's princes the Emperor's: in the age, a vassal stayed one.

A subject gained on demand is no neighbour to demand of for 10 years here (RULES.md §10, *Subjects*): a court that has just bowed
does not bring its neighbours' envoys with it the same season — no chain of yeses from Hami to Gujarat in a day. A peace still
reaches through it.

A default hands the treasury to the bankers here, up to what is owed (RULES.md §2, *Default*): Philip II's bankers were paid in
what was left — a king gained by defaulting only what he had already spent on his wars, never a chest borrowed that morning.

Rebels rise as a state after 10 years here, not 5 (RULES.md §11): a country that loses a province to its peasants has a decade to take it
back — the great risings of the age were put down far more often than they founded states.

**Trading posts may be founded** ([the rules](#rules-10)): a country's post in another's port — the Portuguese feitoria at Goa,
Malacca or Macau — bought from the port's holder or won in a peace, up to 3 nations a port and 5 a country, a full port's post
outbid, a loser's post handed over in a peace — always with 10 ships of one's own in the port's sea zone. It pays its owner 10,000 a year and a quarter of the port's spice money (half at most
between them), is a port of its own for its fleets and its armies' voyages, and makes the two contacts.

**Colony sites** ([the rules](#rules-2)): seventeen empty places on unheld land, each a town a country may found with ten ships in its
sea zone (or, inland, from a town on a road to it), 200,000 and 2,000 settlers, a walled town at once that grows 3% a year to 10,000 — Quebec up the St Lawrence, Port Royal, Plymouth, New Amsterdam and St Augustine on North
America's east coast, Bahia, Recife and São Vicente on Brazil's, Buenos Aires on the Plate, Luanda below Kongo, Cape Town,
Mozambique Island off Africa's east coast, Fort Dauphin on Madagascar, and Okhotsk — and inland, founded by land from a town on a
road to them rather than with ships, Siberia's river forts, its fur towns (*Furs*): Tomsk (1604) from Chimgi-Tura, the old seat of
Sibir, Mangazeya (1601) from Chimgi-Tura or from Kholmogory by the Pomors' way, Yakutsk (1632) from Tomsk or Mangazeya, and Okhotsk (1647) by land from Yakutsk too (a coast is founded by land only from a colony) — each open 30 years before its
founding in history (*Colony sites*, above). Whoever takes
Chimgi-Tura, as Yermak's Cossacks did for Muscovy in 1582, has the way east. The sites on a coast are joined by road to each other and to the peoples about
them — Quebec to Onondaga and Port Royal, Plymouth to New Amsterdam, St Augustine to Coosa and the Calusa, Bahia to Recife and
Guanabara, Buenos Aires up the Paraná to the Guaraní — so a colony is no island, and one colony may found the next along its coast. Once founded, a colony's hinterland — the unheld land
about its site — is drawn in its founder's colour: New France along the St Lawrence, Portuguese Brazil along its coast. Jamestown and Rio are not among them: Werowocomoco and Guanabara stand there.

**Uprisings rise by region** ([the rules](#rules-11)): peasants rise in a town and the towns within two roads of it, each raising 3% of
its own people, not 3% of the whole country at its capital — an empire's peasants are no greater a danger than a small realm's where
its garrisons stand. The great risings that overthrew the Ming are the scenario's own events (*Events*): Shaanxi from 1628, Henan and Sichuan, Beijing in 1644.

### Where commerce took hold

The computer takes a commercial economy in these countries as soon as it may and is at peace; elsewhere it may from 1575, at 1% a year.
A people without steel — the Americas' before they learn it — has none.

| Countries | Why |
|---|---|
| BUR Burgundy | The Low Countries: Antwerp's market and Amsterdam's after it, wage labour, the draining and the leasing of land. |
| ENG England | Enclosure, wool and the cloth trade; serfdom gone by 1500, rents and wages in its place. |
| VEN Venice, GEN Genoa, FLO Florence, MIL Milan | The city republics and duchies of northern Italy: banks, bills of exchange, the putting-out of cloth. |
| LUB Lübeck | The Hanse's head: a merchant town ruled by its merchants. |
| POR Portugal | The crown's trade with Africa and the Indies, the Casa da Índia, Lisbon's factors. |

## Victory

> **Control or vassalize 188 settlements.** Protectorates count as half — unless you demand one become a vassal
> and it agrees.

**End date: 1650.** The game ends when a player reaches 188 — half the map, as on the other maps — or at the start of **1650** —
210 years, about 2 hours 8 minutes of play. At the end date the highest **score** wins ([the rules](#rules-10)): a country's share
of the world's land, people, wealth, research, army and navy, times its wealth per head against the world's, plus what that
has gained since 1440. Ming starts with a sixth of the world and six times the land of anyone else: on settlements it would win by
holding what it has; on the score it must grow, as everyone must. A tie goes to the most settlements, then the larger total
population (own settlements and subjects).

---

## Achievements

This scenario's own achievements, beside the ones every scenario has (docs/design.md, *Achievements*): the great states of the age
outside Europe, the riches of the Indies, Europe's empires — and what might have been. The **Goal** is for `tools/map.js` and the server: clauses joined by `;`, all met by
your country in one game — `as` the countries you may play, `win`, `survive` (still in at the end), `proclaim` a region by its id
(*Special coring*), `hold` settlements all at once, `keep` settlements held at the end, `eliminate` a country (take its last
settlement), `by` a year (everything else done before it begins). **Hard** marks the hard ones, drawn in a colour of their own on the profile.

| Achievement | Icon | Goal | Description | Hard |
|---|---|---|---|---|
| Orbis Terrarum | 🌎 | `win` | Win a game on the world map. |  |
| Two Empires | 🐴 | `hold 339 354` | Hold Tenochtitlan and Cusco at once — what Spain had done by 1533. |  |
| The Sun Never Sets | ☀️ | `keep 41 339 354 243` | Hold Lisbon, Tenochtitlan, Cusco and Malacca at the end — Philip II's empire after 1580, on which the sun never set. | yes |
| Pater Europae | 🌐 | `hold 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 82 83 84 85 86 93 94 95 96 97 98 131 132 133 377 378 379 380 381` | Hold every settlement of Europe at once, all hundred — Lisbon to Kazan, Bergen to Candia, the Urals, the Caucasus and the Bosporus its bounds: what Charlemagne, "father of Europe", held a third of. | yes |
| Dual Monarchy | 🤴 | `as ENG; keep 11 15` | As England, hold London and Paris at the end: the boy Henry VI's two crowns, of Westminster (1429) and Notre-Dame (1431), kept. |  |
| The Fifth Sun in Seville | 🌽 | `as AZT INC; hold 33` | As the Triple Alliance or the Inca, take Seville: the conquest the other way round. | yes |
| Sapa Inca | 🦙 | `as INC; proclaim tawantinsuyu` | As the Inca, proclaim Tawantinsuyu, the four quarters from Quito to the Maule. |  |
| One Sun over Anahuac | 🐆 | `as AZT; proclaim anahuac` | As the Triple Alliance, proclaim Anahuac — Tlaxcala and the Purépecha bowing at last. |  |
| The Great Mughal | 🐘 | `proclaim hindustan` | Proclaim Hindustan, the Indus and the Ganges under one throne, as Akbar ruled them. |  |
| Shahanshah | 🧶 | `proclaim iran` | Proclaim Iran, the realm Ismail I gathered in ten years. |  |
| Tenka Fubu | 🏯 | `proclaim japan` | Proclaim Japan, every island under one ruler — Nobunaga's motto, Hideyoshi's work. |  |
| Conqueror of the Ten Directions | 🐅 | `proclaim toungoo-empire` | Proclaim the Toungoo Empire, Bayinnaung's, from the Shan hills to Ayutthaya. |  |
| Askia | 🐪 | `as SON; proclaim songhai-empire` | As Songhai, proclaim the Songhai Empire on the Niger bend. |  |
| Mandate of Heaven | 🐉 | `as OIR NYU JIA MOG KDL; hold 142 143; by 1644` | As a people of the steppe or the forests, hold Beijing and Nanjing at once before 1644 — by your own hand, before the Manchus were let through Shanhaiguan. | yes |
| Prester John | 🕯️ | `as ETH; eliminate ADA` | As Ethiopia, take Adal's last town: the realm the West dreamt of, triumphant. |  |
| Albuquerque's Keys | 🌶️ | `as POR; hold 243 115 296` | As Portugal, hold Malacca, Hormuz and Calicut at once, the keys of the Indian Ocean. |  |
| Mansa | 🌾 | `proclaim mali-empire` | Proclaim the Mali Empire, the realm whose king went to Mecca with so much gold he lowered its price in Cairo. |  |
| Khan of the Golden Horde | ⛺ | `proclaim golden-horde` | Proclaim the Golden Horde, the Russian princes riding to Sarai for their patents again. |  |
| King of Angkor | 🛕 | `proclaim empire-of-angkor` | Proclaim the Empire of Angkor, Jayavarman VII's, from the Mekong to the Menam. |  |
| Megas Alexandros | 🌅 | `proclaim empire-of-alexander` | Proclaim the Empire of Alexander, from Pella to the Indus. |  |
| Commander of the Faithful | 🕌 | `proclaim caliphate` | Proclaim the Caliphate, from al-Andalus to the Oxus, as the Umayyads ruled it. |  |
| SPQR | 🏟️ | `proclaim roman-empire` | Proclaim the Roman Empire at its height, from Hadrian's Wall to the Nile. | yes |
| Ocean-Wide Khan | 🌏 | `as NYU OIR MOG KDL GHO KAZ UZB; proclaim mongol-empire` | As a khanate or a people of the steppe — the Northern Yuan, the Oirats, Moghulistan, Kara Del, the Great Horde, Kazan or the Uzbeks — proclaim the Mongol Empire, from Korea to the Volga, as Kublai's cousins held it. | yes |

## Religions

*Each country's faith (RULES.md §2, Religion): every country not listed here is **Catholic** — 35 of them, Europe's. A
faith is the ruler's; a settlement's people have the faith of the country that held it in 1440. Data: `node tools/map.js` reads the
table.*

| Religion | Countries | Why |
|---|---|---|
| Orthodox | BYZ, WAL, MOL, MOS, NOV, TVE, RYA, PSK, PRM, TRE, GEO, ETH, ALW | Byzantium and the Romanian principalities, the Russian lands, Trebizond and Georgia. The churches of Ethiopia and Nubia, Miaphysite: of the Orthodox on this map. |
| Hussite | BOH | Utraquist Bohemia between kings, the Compacts of Basel only four years old. |
| Sunni | OTT, KAR, AQQ, GHO, KAZ, UZB, MOG, TIM, TRX, FRS, SHI, GRA, MRC, TLE, TUN, MAM, HEJ, YEM, HOR, OMN, DEL, LOD, JAU, BEN, MLW, GUJ, KHA, BAH, KSH, SND, MLC, SAM, BRN, ADA, AJU, MOM, MLN, BAN, KIL, MAL, SON, TUA, KNB, HAU, AIR | The Ottomans and the Turkmen, the Horde's khanates, the Timurids, the Maghreb, Egypt and Arabia. The Ibadi imams of Oman, of neither branch: counted with the Sunni. The sultans of India, most of their people Hindu (below). The new Muslim ports of the Indies. Adal and the Swahili towns. The Sahel's rulers; their peoples mostly kept the old faiths (below). |
| Shia | QAR, ZAY | The Black Sheep Turkmen, and the Zaydi imams of Yemen's highlands. |
| Hindu | VIJ, ORI, CLT, VND, JAF, MEW, GWA, NEP, GON, KMT, MJP, SUN, CHA, JSL, CHP, COC | The kingdoms of India and of the Hindu Indies. |
| Buddhist | TIB, KDL, KHM, AYU, LNA, LXA, AVA, MMO, HAN, ARK, KOT, JPN, OUC, SHM, RYU | Tibet and Hami, the Theravada kingdoms of Southeast Asia and Lanka, and Japan. |
| Confucian | MNG, JOS, DVT | The courts of China, Korea and Vietnam, Neo-Confucian in their rites and schools. |
| Traditional | OIR, NYU, JIA, AHO, TON, LUW, ZIM, MUT, NDO, KON, KIT, MSI, JOL, EDO, OYO, DAR, BON, LOA, AZT, TOT, TCH, TLX, PUR, ZCT, MIX, ZAP, HUA, MAY, QUI, ITZ, PIP, MUI, ZAQ, INC, COA, CRC, CHM, CHI, QTO, CNR, DIA, MAP, TUP, GUA, TAI, IRO, ALG, COS, NAT, PUE, CAL, TER | The steppe's shamans and the Jurchens', the Ahom, the old faiths of Africa, and every people of the Americas. |

From 31 October 1517 a Catholic or Hussite country may adopt the Reformation and turn Protestant (RULES.md §2, Religion). The
computer does only where it did: in the lands of the countries leaning to it below, a country most of whose core land lay in them in
1440, until 1600; never a bulwark of the Church.

### The people's faith

Where a land's people were not of their ruler's faith, their own (RULES.md §2, Religion). Every settlement not listed has the faith of
the country that held it in 1440.

| Faith | Settlements | Why |
|---|---|---|
| Orthodox | 81–83 | The Ottoman Balkans: Bulgarians, Serbs and Greeks under the Sultan. Edirne, settled by Turks, is Sunni. |
| Orthodox | 74, 75 | Lithuania's Ruthenian lands, Orthodox under a Catholic grand duke. |
| Orthodox | 72 | Poland's Red Ruthenia. |
| Orthodox | 79 | Belgrade, its people largely Serbian under the Hungarian crown. |
| Orthodox | 47 | The Greeks of Crete under Venice. |
| Hindu | 252–255, 258, 260–263, 268, 269, 272–277, 280–288 | India's Hindus under its sultans. |
| Traditional | 326, 327, 329 | The Sahel's farmers, who kept the old faiths under Muslim kings. |

**Lean to the Reformation:** SWE, DEN, NOR, ENG, SCO, LIV, TEU, LUB, BRA, SAX, PAL, SWI, BOH, SIL

**Bulwarks of the Church:** PAP, CAS, ARA, POR, FRA, AUS, STY, BMU, POL, LIT, MIL, VEN, GEN, FLO, NAP, SAV, COL, MAI, TRI

### Converting

Missionaries may be sent (RULES.md §2, *Converting*): the Franciscans in Mexico and the Jesuits in Brazil, Japan and China, the Sufi
orders in the Indies and Africa. A town of a traditional faith held 25 years by a Christian or Muslim country takes its faith by itself
— 15 with a library — as the peoples of the Americas and the Philippines did within a generation of the conquest; Hindus, Buddhists and
the Confucian world did not, and missions there seldom win — nor does long rule help them: centuries of the sultans left India
Hindu, of the Ottomans the Balkans mostly Christian. The missionaries are the Christian churches' and Islam's, and the Buddhists' to
the steppe and the forest (the Mongols' conversion, 1578); the Hindu and Confucian worlds send none.

### Never subjects

Countries that became no one's subject, whatever was demanded or offered in a peace (RULES.md §10, *Subjects*).

| Country | Why |
|---|---|
| AZT Triple Alliance | The Mexica made others pay tribute and paid none: their empire ended with Tenochtitlan's fall, not as anyone's vassal. |
| INC Inca | Tawantinsuyu acknowledged no overlord; Manco Inca, crowned by Pizarro as a puppet, rose against him (1536) and held out at Vilcabamba. |
| AHM Ahmadnagar Sultanate | The Deccan sultans were nobody's vassals until the Mughals came — rivals among themselves, they joined against Vijayanagara at Talikota (1565). |
| BIJ Bijapur Sultanate | The Adil Shahis: the same. |
| GLK Golconda Sultanate | The Qutb Shahis: the same. |
| JIA Jianzhou Jurchens | Nurhaci's Later Jin (1616) and Hong Taiji's Qing made war on the Ming and took tribute from Joseon, and never again bowed to Beijing: no peace with the Ming was ever signed. |
| NED Dutch Republic | The Republic fought eighty years for its freedom from Spain, and offered its sovereignty to Anjou and Elizabeth only to be refused or let down: it was no one's vassal. |

### Tolerance

The countries that governed their people of other faiths through those faiths' own leaders, so that they rose half as often for their
faith (RULES.md §2, *Religion*): the unrest of faith halved.

| Country | Why |
|---|---|
| OTT Ottoman Empire | The millets: the Orthodox under their Patriarch, the Armenians and the Jews under theirs — the Balkans Christian for centuries under the Sultans. |

### The Inquisition

The Catholic monarchies' harsh tool for one faith in their lands: a town of another faith forced to theirs at once — Granada's Muslims
baptised in 1502, the Moriscos expelled in 1609 — at a tenth of its people, the peasants restless for ten years, and the victims' faith
remembering it for twenty.

| Country | From | Why |
|---|---|---|
| CAS Castile | 1478 | Sixtus IV's bull for Ferdinand and Isabella: the Spanish Inquisition, Torquemada its first Inquisitor General (1483). |
| ARA Aragon | 1484 | The Castilian Inquisition brought into the Crown of Aragon, against the resistance of its Cortes. |
| POR Portugal | 1536 | John III's Inquisition, against the New Christians, and in Goa from 1560. |
| PAP Papal States | 1542 | Paul III's Roman Inquisition, the Holy Office, against the Reformation in Italy. |

### Names

A town goes by the name its holder gave it: on the map, in the panels and the events, and in replays — under the
countries given, from the year given if there is one; under anyone else, its 1440 name. The first line that fits wins.

| Settlement | Holders | Name | From | Why |
|---|---|---|---|---|
| 84 Constantinople | OTT | Istanbul | | The Ottomans' city from 1453, Kostantiniyye in their documents and Istanbul in their speech. |
| 80 Edirne | BYZ | Adrianople | | Hadrian's city, the Byzantines' name for it until the Ottomans took it (1369). |
| 87 Bursa | BYZ | Prusa | | Prusa ad Olympum, Byzantine until Orhan took it (1326). |
| 91 Trebizond | OTT | Trabzon | | The Ottomans' Trabzon, from 1461. |
| 76 Buda | OTT | Budin | | The Ottoman province of Budin, from 1541. |
| 78 Zagreb | AUS | Agram | | The German name of the Habsburgs' Croatian capital. |
| 9 Danzig | POL | Gdańsk | | Royal Prussia's great port under the Polish crown after the Thirteen Years' War (1466). |
| 10 Königsberg | POL | Królewiec | | The Polish name of the dukes' seat, a Polish fief from 1466. |
| 61 Breslau | POL, BOH | Wrocław | | The Polish and Czech Wrocław, Vratislav; Breslau to its German burghers. |
| 98 Azak | MOS, RYA, TVE | Azov | | The Russians' Azov, taken by the Don Cossacks in 1637. |
| 1 Oslo | DEN, NOR | Christiania | 1624 | Christian IV rebuilt the city after the fire of 1624 and named it after himself. |
| 142 Beijing | OIR, NYU, KDL | Khanbaliq | | The Great Khan's city, as the Mongols had called it under the Yuan. |
| 143 Nanjing | JIA | Jiangning | | The Qing's Jiangning: Nanjing, the southern capital, demoted. |
| 164 Liaoyang | JIA | Mukden | 1625 | Nurhaci moved his capital to Shenyang — Mukden — in 1625. |
| 339 Tenochtitlan | CAS, ARA | Mexico | | Mexico City, built on the ruins of Tenochtitlan from 1521. |
| 340 Cempoala | CAS, ARA | Veracruz | | Cortés founded the Villa Rica de la Vera Cruz by Cempoala in 1519. |
| 346 Zaachila | CAS, ARA | Antequera | | Antequera de Oaxaca, the Spanish town of the Zapotec valley (1529). |
| 349 Q'umarkaj | CAS, ARA | Santiago de Guatemala | | Alvarado burnt Q'umarkaj in 1524; the Spanish capital rose nearby. |
| 351 Cuzcatlán | CAS, ARA | San Salvador | | Founded by the Pipil capital in 1525. |
| 352 Bacatá | CAS, ARA | Santa Fe de Bogotá | | Jiménez de Quesada's city on the Muisca capital (1538). |
| 358 Chan Chan | CAS, ARA | Trujillo | | Pizarro founded Trujillo by the ruins of Chan Chan in 1534. |
| 367 Lambaré | CAS, ARA | Asunción | | Nuestra Señora de la Asunción, founded among the Guaraní in 1537. |
| 368 Jaragua | CAS, ARA | Santo Domingo | | The first Spanish city of the Indies, on Hispaniola (1496). |
| 369 Maisí | CAS, ARA | Santiago de Cuba | | Velázquez's capital of Cuba (1515). |
| 374 Pecos | CAS, ARA | Santa Fe | | La Villa Real de la Santa Fe of New Mexico (1610), by the pueblos. |
| 366 Guanabara | POR | Rio de Janeiro | | São Sebastião do Rio de Janeiro, founded on the bay in 1565. |
| 371 Werowocomoco | ENG | Jamestown | | The English colony in the Powhatan country (1607). |
| 249 Tondo | CAS, ARA | Manila | | Legazpi took Manila beside Tondo in 1571, the capital of the Spanish Philippines. |
| 247 Pakuan | NED, ENG | Batavia | | The Dutch East India Company's Batavia, built on Jayakarta (1619). |
| 298 Kotte | POR, NED | Colombo | | The Portuguese moved to their fort at Colombo; the Dutch kept it. |
| 385 New Amsterdam | ENG | New York | | Taken by the English in 1664 and named for the Duke of York. |

## Characters

*How the computer plays each country when no person does (docs/design.md, *Characters and rivalries*). Data: every country
needs one of six characters — conqueror, zealot, opportunist, diplomat, defender, merchant — and `node tools/map.js` refuses a
lopsided spread: no character for more than 30% of the countries, every one for at least two, conqueror and zealot together
for no more than 30%. Each game varies a character a little, so a country keeps its nature without being scripted. Europe's are
Europe Compact's.*

| Code | Character | Why |
|---|---|---|
| NOR | Defender | The junior kingdom of the Kalmar Union, keeping to its fjords. |
| SWE | Opportunist | Its nobles had risen with Engelbrekt in 1434 and would leave the Union when they could. |
| DEN | Conqueror | The Union's kings, at war for Sweden, Schleswig and the Sound for two centuries. |
| LIV | Zealot | The Livonian branch of the Teutonic Order. |
| TEU | Zealot | A crusading order of knights, beaten at Grunwald but still armed. |
| ENG | Opportunist | A century of war in France, and Henry VI's council not yet ready to give it up — one war at a time, as its means allowed. |
| SCO | Defender | A small kingdom whose wars were to keep England out. |
| FRA | Opportunist | Charles VII's France, with a standing army from 1445, taking its lands back one by one — from England alone, not Aragon too. |
| BUR | Diplomat | Philip the Good, who gathered the Low Countries by marriage, purchase and treaty. |
| BRI | Defender | The dukes of Brittany, keeping out of the war between France and England. |
| ANJ | Diplomat | René of Anjou, a prince of many crowns and few victories. |
| SAV | Diplomat | Its dukes, princes of the Empire and of France, playing one against the other — Amadeus VIII was pope in 1440. |
| CAS | Zealot | The crown of the Reconquista, its eyes on Granada. |
| ARA | Opportunist | Alfonso V, who spent his reign conquering Naples and left Aragon to his queen — one great war, not many. |
| POR | Merchant | Henry the Navigator's Portugal, turned to the sea and the African coast. |
| GRA | Defender | The last Muslim kingdom of Iberia, behind its mountains and its truces. |
| MIL | Conqueror | Filippo Maria Visconti, at war with Venice for Lombardy all his life. |
| VEN | Merchant | The Serenissima, which fought for its trade and its terraferma alike. |
| GEN | Merchant | A republic of bankers and seafarers, its colonies from Chios to the Crimea. |
| FLO | Merchant | The Medici's Florence, which hired its wars and banked for popes. |
| PAP | Diplomat | The papacy, healing the schism with councils and treaties. |
| NAP | Opportunist | A kingdom fought over, ready to change its king. |
| LUB | Merchant | The queen of the Hansa. |
| BRA | Opportunist | The Hohenzollern margraves, who made the most of every chance. |
| COL | Merchant | The free city of the Rhine trade, which had thrown out its archbishop. |
| SAX | Diplomat | The Wettin electors, who grew by marriage and inheritance. |
| TRI | Diplomat | An elector-archbishop, whose weapon was his vote. |
| MAI | Diplomat | The archbishop-elector of Mainz, Arch-Chancellor of the Empire. |
| PAL | Opportunist | The electors Palatine, who rose by every feud they could win. |
| BOH | Defender | Bohemia between kings: the Hussite wars ended at Lipany (1434), the boy Ladislaus in Vienna, the land ruled by its regents until Poděbrady. |
| SIL | Merchant | Breslau, the Hanse's city on the Oder, and the Piast dukes of Silesia about it. |
| BMU | Defender | The Munich dukes, holding their share. |
| AUS | Diplomat | Frederick III, who outlasted his enemies. |
| SWI | Conqueror | The cantons, who beat every army sent against them. |
| STY | Diplomat | Frederick III's own lands, ruled with patience. |
| POL | Diplomat | The Jagiellon kingdom, which grew by union and marriage. |
| LIT | Conqueror | Casimir Jagiellon's Lithuania, still reaching east. |
| HUN | Conqueror | A kingdom at war with the Ottomans and with itself. |
| OTT | Opportunist | Murad II and Mehmed II, who took one enemy at a time — Hungary at Varna, then Byzantium, Serbia, Trebizond, Karaman — with truces covering the rest. |
| BYZ | Diplomat | The last of the Romans, living on diplomacy and appeals to the West. |
| WAL | Opportunist | Vlad Dracul, between Hungary and the Sultan. |
| MOL | Defender | A principality defending itself between greater neighbours. |
| KAR | Opportunist | The beylik of Karaman, the Ottomans' rival in Anatolia, ready to strike when they were busy. |
| TRE | Diplomat | The Grand Komnenoi, who lived by marrying their daughters to their neighbours. |
| AQQ | Conqueror | The White Sheep Turkmen, whose Uzun Hasan took Tabriz and Baghdad from the Black Sheep. |
| MOS | Conqueror | Vasily II's and Ivan III's Muscovy, which gathered the Russian lands by war — Novgorod (Shelon, 1471; annexed 1478), Tver (1485), Kazan, Lithuania's Russian towns. |
| TVE | Diplomat | Boris of Tver, who played Moscow against Lithuania and married his daughter to Ivan III. |
| RYA | Defender | The grand princes of Ryazan, on the steppe's edge, who kept their seat by keeping close to Moscow. |
| PRM | Defender | The princes of Great Perm at Cherdyn, the fur country beyond the Kama, keeping their seat by keeping close to Moscow. |
| PSK | Merchant | Lord Pskov, the little republic of the Hanse's trade behind the stoutest walls of Rus. |
| NOV | Merchant | Lord Novgorod the Great, a republic of the fur trade. |
| GHO | Opportunist | Küchük Muhammad's horde, raiding north and west. |
| MRC | Zealot | The Marinids and their Wattasid viziers, at war with Portugal for Tangier. |
| TLE | Defender | The Zayyanids of Tlemcen, holding on between Fez and Tunis. |
| TUN | Merchant | The Hafsids of Tunis, a power of trade and of the sea. |
| MAM | Defender | The Mamluk sultans, holding Egypt and Syria with a slave-soldier elite that no longer marched far. |
| HEJ | Defender | The sharifs, guardians of the holy cities. |
| YEM | Merchant | The Rasulids of Ta'izz and Aden, rich on the Red Sea trade — the Tahirids' from 1454. |
| ZAY | Zealot | The Zaydi imams of the highlands, at war with every lowland dynasty. |
| OMN | Defender | The Ibadi imams of the interior, the coast Hormuz's. |
| HOR | Merchant | The emporium of the Gulf, and Oman's coast with it: Muscat was Hormuz's. |
| QAR | Conqueror | Jahan Shah, who took Baghdad, Fars and, for a while, Herat. |
| GEO | Defender | A Christian kingdom between Turks and Persians, splitting in three. |
| SHI | Diplomat | The Shirvanshahs, who kept their throne by bowing to each conqueror in turn. |
| TIM | Defender | Shah Rukh in old age, holding Herat and Khorasan while his sons and grandsons ruled the rest; after him, in 1447, the empire fell apart. |
| TRX | Merchant | Ulugh Beg's Samarkand, a city of scholars and the Silk Road, its prince no general. |
| FRS | Opportunist | The princes of Fars and Isfahan, ready to rise when Herat looked weak. |
| UZB | Conqueror | Abu'l-Khayr Khan, who led the Uzbeks south to the Syr Darya. |
| KAZ | Opportunist | Ulugh Muhammad, who founded Kazan and took Vasily II prisoner in 1445. |
| MOG | Opportunist | The Chagatai khans of the steppe, raiding Transoxiana when the Timurids quarrelled. |
| OIR | Conqueror | Esen Taishi, who took the Ming emperor prisoner at Tumu in 1449. |
| NYU | Opportunist | The Borjigin khans, the Oirats' figureheads, waiting for their chance. |
| KDL | Merchant | Hami, an oasis of the Silk Road. |
| TIB | Diplomat | The Phagmodrupa rulers and the great monasteries, ruling by consent. |
| MNG | Defender | The Ming behind the Great Wall: the treasure fleets laid up, the court turned inward, the frontier its care. |
| JIA | Opportunist | The Jianzhou Jurchens, raiding Joseon and Ming in turn; their heirs took Beijing in 1644. |
| JOS | Defender | Sejong's Joseon, which pushed its border to the Yalu and kept to its peninsula. |
| JPN | Diplomat | The Ashikaga shoguns, ruling through the great lords — until the Ōnin War of 1467. |
| RYU | Merchant | The kingdom of Chūzan, one Ryukyu since 1429, the go-between of the China, Japan and Indies trade. |
| OUC | Merchant | The Ōuchi of Yamaguchi, masters of the trade with Ming and Korea. |
| SHM | Conqueror | The Shimazu of Satsuma, who took most of Kyushu and, in 1609, Ryukyu. |
| DVT | Conqueror | Lê Thái Tông's Đại Việt, fresh from driving out the Ming, which took Vijaya in 1471. |
| CHA | Defender | Champa, losing ground to Đại Việt for a century. |
| KHM | Defender | The Khmer kings, who had left Angkor after Ayutthaya sacked it in 1431. |
| AYU | Conqueror | Ayutthaya, which sacked Angkor in 1431 and fought Lan Na for thirty years. |
| LNA | Defender | Tilokarat's Lan Na, holding its hills against Ayutthaya. |
| LXA | Defender | The kingdom of a million elephants, behind its mountains. |
| AVA | Opportunist | Ava, between the Shan, the Mon and Ming. |
| MMO | Zealot | Si Renfa of Möng Mao, who raised the Shan against the Ming and would not bow. |
| HAN | Merchant | Pegu, the port kingdom of the Mon. |
| ARK | Opportunist | Arakan, which took Chittagong when Bengal was weak. |
| MLC | Merchant | The harbour of the straits. |
| SAM | Merchant | The pepper port of northern Sumatra. |
| MJP | Diplomat | Majapahit in its long twilight. |
| SUN | Defender | The Sundanese kingdom of western Java. |
| BRN | Merchant | The sultanate of Borneo's coast. |
| TER | Merchant | The sultans-to-be of Ternate, masters of the cloves the whole world wanted. |
| BAN | Merchant | The orang kaya, the merchant elders of the nutmeg islands, who sold to every ship and bowed to no king. |
| TON | Merchant | Tondo's trade with China. |
| LUW | Defender | The oldest kingdom of Sulawesi. |
| DEL | Defender | The Sayyids, who ruled little more than Delhi. |
| JSL | Defender | The Bhati Rajputs of Jaisalmer, in their desert fort on the caravan road. |
| LOD | Conqueror | Bahlul Lodi, master of Lahore and Sirhind, who took Delhi in 1451. |
| JAU | Opportunist | The Sharqi sultans, who marched on Delhi again and again. |
| BEN | Merchant | The Bengal Sultanate, rich on muslin and rice. |
| ORI | Conqueror | Kapilendra Deva, who seized the throne in 1434 and conquered from the Ganges to the Kaveri. |
| MLW | Conqueror | Mahmud Khalji, at war with every neighbour. |
| GUJ | Merchant | The sultans of Gujarat and their port of Diu. |
| CHP | Defender | The Chauhan rajas of Champaner on their hill, who held out against Gujarat until 1484. |
| KHA | Defender | The Faruqi sultans, a buffer between Malwa and the Deccan. |
| BAH | Zealot | The Bahmani sultans and their holy wars on Vijayanagara. |
| VIJ | Conqueror | Deva Raya II's Vijayanagara, the empire of the south. |
| CLT | Merchant | The Zamorins of Calicut and the pepper trade. |
| COC | Merchant | The rajas of Cochin and their pepper port, the Zamorin's rivals — the Portuguese's friends from 1500. |
| VND | Merchant | The pepper and the pearls of Kollam. |
| KOT | Opportunist | Parakramabahu VI, who made Lanka one under Kotte. |
| JAF | Defender | The Tamil kings of the north of Lanka. |
| MEW | Defender | Rana Kumbha of Mewar, builder of thirty-two forts. |
| GWA | Defender | The Tomars in their fortress. |
| KSH | Diplomat | Zain-ul-Abidin, the 'great king' of Kashmir, tolerant and wise. |
| SND | Defender | The Samma jams of the lower Indus. |
| AHO | Defender | The Ahom kings, who beat back every invader of Assam. |
| NEP | Defender | The Malla kings of the valley. |
| GON | Defender | The Gond rajas of the central forests. |
| KMT | Defender | The Khen kings of Kamata. |
| ALW | Defender | The last Christian kingdom of Nubia. |
| ETH | Zealot | Zara Yaqob, the Church's reformer, who beat Adal at Gomit in 1445. |
| ADA | Zealot | Adal's sultans and imams, whose holy war overran Ethiopia under Ahmad Gragn in 1529. |
| AJU | Merchant | Mogadishu's trade, the Ajuran's water. |
| MOM | Merchant | The richest of the Swahili towns. |
| MLN | Diplomat | Malindi, which welcomed da Gama in 1498 against Mombasa. |
| KIL | Merchant | The gold of Sofala through Kilwa's harbour. |
| ZIM | Merchant | Great Zimbabwe's gold trade, in its last decades. |
| MUT | Conqueror | The new kingdom of the Mwene Mutapa, founded about 1430, which overshadowed Great Zimbabwe. |
| KON | Diplomat | The manikongos, who chose to welcome the Portuguese in 1491. |
| NDO | Opportunist | The ngola's kingdom south of Kongo, paying it tribute and waiting to break free. |
| KIT | Defender | The Bachwezi kingdom of the lakes. |
| KNB | Opportunist | The Sayfawa mais, driven from Kanem to Bornu, who came back. |
| HAU | Merchant | Kano, the Hausa market town. |
| SON | Conqueror | Sunni Ali's Songhai, which took Timbuktu in 1468 and Djenné in 1473. |
| TUA | Opportunist | The Tuareg, who took Timbuktu from Mali in 1433. |
| MAL | Defender | Mali past its height, holding on. |
| MSI | Opportunist | The Mossi horsemen, raiding the Niger towns. |
| JOL | Diplomat | The Jolof Empire, a confederation of Wolof kingdoms. |
| EDO | Conqueror | Ewuare the Great, who took Benin's throne around 1440 and conquered two hundred towns. |
| OYO | Opportunist | The Oyo cavalry, which later ruled the Yoruba. |
| DAR | Defender | The Tunjur kings of Darfur. |
| AIR | Merchant | Agadez on the caravan road. |
| BON | Merchant | Bono's gold for the Saharan trade. |
| LOA | Merchant | The Vili kingdom of the coast. |
| AZT | Conqueror | Moctezuma I and Tlacaelel, who made the Triple Alliance an empire. |
| TOT | Diplomat | The Totonacs of Cempoala, who threw off the Mexica's tribute when Cortés landed in 1519 and marched with him. |
| TCH | Defender | The Chinantec and Mazatec lowlands, which the Triple Alliance conquered only in the 1450s and 60s. |
| TLX | Defender | Tlaxcala, which never bowed to the Mexica, and went with Cortés. |
| PUR | Defender | The Purépecha, who beat the Triple Alliance in 1478. |
| ZCT | Opportunist | The Zacatecos, Chichimec raiders of the northern plateau. |
| MIX | Defender | Tututepec, the Mixtec kingdom the Mexica never took. |
| ZAP | Diplomat | The Zapotec lords of Zaachila, who survived by alliances and marriages. |
| HUA | Defender | The Huastecs of the Gulf coast. |
| MAY | Opportunist | Mayapan, its league breaking up — the city fell in 1441. |
| QUI | Conqueror | The K'iche' under K'iq'ab, conquerors of the Guatemalan highlands. |
| ITZ | Defender | The Itza of Nojpetén, the last Maya kingdom, until 1697. |
| PIP | Merchant | Cuzcatlán's cacao. |
| MUI | Merchant | The zipa of Bacatá, of the Muisca, traders of salt and emeralds — and the gold of the El Dorado tales. |
| ZAQ | Defender | The zaque of Hunza, the Muisca's other confederation, rival to the zipa of Bacatá. |
| INC | Conqueror | Pachacuti, who made Cusco's kingdom an empire. |
| COA | Opportunist | The Colla of Lake Titicaca, rivals of the Inca. |
| CRC | Defender | The Charka confederation of the Bolivian highlands. |
| CHM | Merchant | Chimor, the coastal kingdom of Chan Chan and its craftsmen. |
| CHI | Merchant | Chincha's seafaring traders. |
| QTO | Defender | The Quitu, who held out against the Inca. |
| CNR | Opportunist | The Cañari, who sided with the Spanish against the Inca. |
| DIA | Defender | The Diaguita valleys. |
| MAP | Defender | The Mapuche, who held the Inca at the Maule and Spain at the Biobío. |
| TUP | Opportunist | The Tupinambá villages of the coast. |
| GUA | Opportunist | The Guaraní, who moved and raided along the rivers. |
| TAI | Diplomat | The Taíno caciques, who welcomed Columbus. |
| IRO | Diplomat | The Five Nations and their Great Law of Peace. |
| ALG | Opportunist | The Algonquian towns of the Chesapeake, a century before Powhatan gathered them. |
| COS | Diplomat | A paramount chiefdom of the Mississippian towns. |
| NAT | Defender | The Great Sun's mound towns. |
| PUE | Defender | The Pueblo towns of the upper Rio Grande. |
| CAL | Defender | The Calusa, fishing kings of the Florida coast. |

### Rivalries

*Pairs the computer holds a grudge between: of the neighbours it is strong enough to attack, it goes for a rival first, and it
never proposes anything to one. A rivalry goes both ways. Mostly it is the computer's preference: a person playing either
country is free of it, and a rival's proposals are answered by the game's formulas, like anyone's — but for one rule: a computer
country never agrees to become its rival's subject on demand (RULES.md §10). The Diplomacy tab shows a country's rivals.*

| Rivals | Why |
|---|---|
| ENG England – FRA France | The Hundred Years' War. |
| ENG England – SCO Scotland | The wars of Scottish independence, and every border raid since. |
| FRA France – BUR Burgundy | Valois cousins: reconciled at Arras in 1435, at war again under Charles the Bold. |
| CAS Castile – POR Portugal | Aljubarrota (1385), and every succession since. |
| CAS Castile – PRT Portugal | The Restoration War (1640–68): Montijo, the Lines of Elvas, Ameixial, Montes Claros — twenty-eight years until Spain owned Portugal free. |
| CAS Castile – NED Dutch Republic | The Eighty Years' War (1568–1648). |
| CAS Castile – GRA Granada | The Reconquista. |
| ARA Aragon – NAP Naples | Alfonso V and René of Anjou, for Naples. |
| ARA Aragon – GEN Genoa | For the western Mediterranean, Corsica and Sardinia. |
| MIL Milan – VEN Venice | For the Lombard plain. |
| MIL Milan – FLO Florence | The Visconti against the Florentine republic, for Tuscany and the Romagna. |
| VEN Venice – GEN Genoa | Two maritime republics, four wars for the trade of the East. |
| VEN Venice – OTT Ottoman Empire | For the Aegean and the Adriatic, until 1718. |
| VEN Venice – HUN Hungary | For Dalmatia. |
| OTT Ottoman Empire – HUN Hungary | For the Danube and the Balkans — Varna, Belgrade, Mohács. |
| OTT Ottoman Empire – KAR Karaman | For Anatolia, until Karaman fell in 1468. |
| OTT Ottoman Empire – BYZ Byzantium | Constantinople. |
| POL Poland – TEU Teutonic Order | Grunwald (1410), and the Thirteen Years' War (1454–66). |
| LIT Lithuania – TEU Teutonic Order | The Order's crusade against Lithuania. |
| LIT Lithuania – LIV Livonian Order | The Livonian Order's long border war with Lithuania. |
| LIT Lithuania – MOS Muscovy | For the Russian lands between them, war after war from 1492. |
| MOS Muscovy – NOV Novgorod | Moscow against the republic, until Ivan III took it in 1478. |
| MOS Muscovy – TVE Tver | The two grand princes' hundred years' struggle for Vladimir's throne, until Ivan III took Tver in 1485. |
| MOS Muscovy – GHO Great Horde | The Tatar yoke, until the Ugra in 1480. |
| DEN Denmark – SWE Sweden | The Kalmar Union's kings against the Swedish nobility, until 1523. |
| DEN Denmark – LUB Lübeck | The Danish kings against the Hansa, for the Sound and the Baltic trade. |
| SWI Swiss Confederacy – AUS Austria | The cantons against their old Habsburg lords: Morgarten, Sempach, Näfels. |
| POR Portugal – MRC Morocco | Ceuta (1415), Tangier (1437), and the wars for the Moroccan coast. |
| MRC Morocco – TLE Tlemcen | The Marinids and the Zayyanids, for the central Maghreb. |
| TLE Tlemcen – TUN Tunis | The Zayyanids and the Hafsids. |
| OTT Ottoman Empire – AQQ Aq Qoyunlu | Uzun Hasan against Mehmed II, for eastern Anatolia (Otlukbeli, 1473). |
| OTT Ottoman Empire – TRE Trebizond | Mehmed II took Trebizond in 1461. |
| OTT Ottoman Empire – MAM Mamluk Sultanate | For Syria and Egypt: the war of 1485–91, and Selim's conquest of 1517. |
| QAR Qara Qoyunlu – AQQ Aq Qoyunlu | The Black Sheep and the White, for Azerbaijan and Iraq. |
| TIM Timurid Empire – QAR Qara Qoyunlu | Shah Rukh's three campaigns against the Black Sheep. |
| TRX Transoxiana – UZB Uzbek Khanate | The Uzbeks, who raided Transoxiana from 1447 and took it from Babur in 1501. |
| TIM Timurid Empire – FRS Fars | Sultan Muhammad's rising against Shah Rukh (1446), and the princes' wars after him. |
| MOS Muscovy – KAZ Khanate of Kazan | Kazan's raids on Moscow, until Ivan IV took the city in 1552. |
| MNG Ming – OIR Oirats | The Tumu crisis (1449), and every frontier raid of the steppe. |
| MNG Ming – MMO Möng Mao | The Luchuan–Pingmian campaigns. |
| MNG Ming – JIA Jianzhou Jurchens | The Jurchens, who rose against the Ming and overthrew them in 1644. |
| MNG Ming – DVT Đại Việt | The Ming occupation of Đại Việt (1407–27), and the war of liberation. |
| OIR Oirats – NYU Northern Yuan | Esen and the Borjigin khans, for the khanate of all the Mongols. |
| JPN Ashikaga Japan – JOS Joseon | Tsushima (1419), and Hideyoshi's invasions of 1592. |
| DVT Đại Việt – CHA Champa | Đại Việt's march to the south, which took Vijaya in 1471. |
| AYU Ayutthaya – KHM Khmer Empire | Ayutthaya's sack of Angkor (1431). |
| AYU Ayutthaya – LNA Lan Na | The wars of Trailok and Tilokarat (1441–74). |
| AYU Ayutthaya – MLC Malacca | Siam's claim on Malacca. |
| AVA Ava – HAN Hanthawaddy | The Forty Years' War of Burmese and Mon. |
| DEL Delhi Sultanate – LOD Lodis | Bahlul Lodi, who took Delhi from the last Sayyid in 1451. |
| DEL Delhi Sultanate – JAU Jaunpur | The Sharqi sultans' wars on Delhi. |
| BAH Bahmani Sultanate – VIJ Vijayanagara | A century of wars for the Raichur Doab. |
| VIJ Vijayanagara – ORI Gajapati Orissa | The Gajapatis against Vijayanagara for the eastern coast. |
| MLW Malwa – GUJ Gujarat Sultanate | The sultans of Malwa and Gujarat, at war for a century. |
| MLW Malwa – MEW Mewar | The Rajputs of Mewar against Malwa. |
| BEN Bengal Sultanate – KMT Kamata | Bengal's conquest of Kamata (1498). |
| ETH Ethiopia – ADA Adal | The wars of the Horn, from Amda Seyon to Ahmad Gragn. |
| MOM Mombasa – MLN Malindi | The Swahili rivals; Malindi let the Portuguese sack Mombasa in 1505. |
| MAL Mali – SON Songhai | Songhai, which broke free of Mali and took its empire. |
| SON Songhai – TUA Timbuktu | Sunni Ali's taking of Timbuktu (1468). |
| SON Songhai – MSI Mossi | The Mossi raids on the Niger towns. |
| MUI Bacatá – ZAQ Hunza | The zipa and the zaque, the two Muisca lords, at war when the Spanish came. |
| AZT Triple Alliance – TLX Tlaxcala | The flower wars. |
| AZT Triple Alliance – TOT Totonacs | The Mexica conquered Totonacapan in the 1450s; its people were Cortés's first allies. |
| AZT Triple Alliance – PUR Purépecha | The Purépecha's victory over the Triple Alliance in 1478. |
| INC Inca – CHM Chimor | The Inca conquest of Chimor (c. 1470). |
| INC Inca – COA Colla | The Inca conquest of the Collao. |
| POR Portugal – CLT Calicut | Calicut, where da Gama landed in 1498 and Cabral fought in 1500. |
| GUJ Gujarat Sultanate – CHP Champaner | Mahmud Begada took Champaner in 1484 and made it his capital. |
| CLT Calicut – COC Cochin | The Zamorin and the raja of Cochin, for the pepper coast. |

---

## Design notes

*Hand-written. Unlike everything above it is not checked by the script, so re-read it after changing countries
or borders.*

### How the map was made

[data.js](data.js) holds it all: Europe's coasts, rivers and towns imported from Europe 1440 and its sea zones from Europe Compact,
the rest typed by hand — the coast of Asia and Africa spliced into Europe's mainland between Kanin and Cape Juby, the Americas and
the great islands, the Caspian a lake inside the land, the deserts, steppes and forests nobody held as land of no one's — each painted
as what it is: desert sand, jungle green, the brown of the Tibetan plateau, the Rockies and the southern Andes, the pale olive of the
steppes, the grey-green of the northern forests, and the woods of eastern North America and Brazil's coast between the
few towns of their peoples, so that one town of 1440 does not colour an area the size of France. No road crosses it. Mountains are drawn along the great ranges in the lands
people held, and 19 passes more lead over them: the Khyber, the Bolan, the Hindu Kush, the Karakoram, the Darial, the Cilician Gates,
the Zagros Gates, the Himalaya's, the Andes', the Carpathians'.
`tools/make-base.js` drew map-base.svg from it on a Natural Earth projection, 5 km a map unit; from then on the map is edited by
hand and rebuilt with `tools/map.js` alone.

**China held back.** Ming has a sixth of the world's people and would win most games unchecked. The brakes are 1440's own: a
Defender's character, so it keeps to its borders unless provoked; only 60% of its tax (*Revenue*); fifteen ships, not the rule's 355; walls on the Great Wall's
garrisons; and a war from the first day with Möng Mao in the south-west, the Oirats its rivals in the north — in 1440 they still
sent tribute, and Esen's war came only in 1449.

**Where the map departs from 1440, on purpose.**
- *Ming's fifteen ships.* China still had a large coastal navy in 1440, decaying but not gone; the voyages had stopped, not the
  fleet. Fifteen ships are a brake for the game, not the history: a Ming with its 355 would cross to Japan and the Indies at will.
- *Confucian* stands for the courts of China, Korea and Vietnam — their rites, schools and examinations — not their people, who were
  Buddhist and kept the folk religions. A simplification: the faith that decides how a country's rulers deal with others.
- *The weight of the regions.* One settlement stands for about 1.2 million people, but not everywhere alike. Europe is heavy on
  purpose — some 98 towns for 75–85 million people: it is Europe Compact's, the heart of the game, where most people will play. The
  rest is nearer the truth: India and Lanka 57 towns for 100–110 million (seventeen added in the Deccan, Bengal, Gujarat, Rajputana
  and the south), the Middle East and Central Asia some 38 for 20–25 million (twelve taken away), China 62 for 75–100 million.
- *Japan's Yūki War* (1440, in the Kantō) is left out: it would need a Kantō state of its own.

**The Timurids divided.** The empire of 1440 was Shah Rukh's in name and his family's in fact: Herat and Khorasan his own,
Transoxiana his son Ulugh Beg's, Fars and Isfahan his grandsons'. Played whole, its 180,000 people among one-town neighbours made it
a second giant, gathering them as subjects; here Herat, Samarkand and Shiraz start apart, Herat a Defender. (As Herat's protectorates
they — and the Black Sheep, Shah Rukh's vassals in name — broke free within four months, the moment they armed their men.)

**The Americas apart.** No ship crosses the three ocean zones of the Atlantic before 1492, and then only a country with carracks
(RULES.md §8, *The open ocean*); the Americas have no ships. What a European finds there is the treasure of the first taking of
Tenochtitlan and Cusco and, later, the silver of Potosí and Zacatecas (*Treasure*), peoples who fight without steel, horses or guns
until they learn them from the newcomers (*Arms*), and the epidemics the newcomers bring (*No immunity*).

## In history

*What the great powers held on this map in 1500, 1550 and 1650 — their own towns and their subjects', the colony sites they had
founded — for `node tools/history.js` to measure the computer's games against (TODO.md #94). Not rules: nothing in the game reads it.
A row may join several of 1440's countries that became one (Castile and Aragon as Spain); a state of the age with no country of
1440 behind it (the Safavids, the Mughals, the Dutch Republic) is not here. "—" is nothing.*

| Countries | 1500 | 1550 | 1650 | Why |
|---|---|---|---|---|
| OTT | 80–91, 98 | 76, 77, 79–92, 98, 103–112, 117, 118 | 76, 77, 79–92, 98, 102–109, 117, 118 | Rumelia, Anatolia and the Danube principalities; then Mohács, Egypt and Syria (1517), Baghdad (1534) and Yemen; Yemen lost again in 1635. |
| MOS | 93–97, 131, 377–381 | 74, 93–97, 377–381 | 93–97, 130–133, 377–381, 393, 396–398 | Novgorod (1478), Tver (1485), Ryazan and Pskov its clients, Kazan its protectorate (1487–1521); Smolensk (1514–1618); Kazan (1552), Astrakhan (1556), Sibir and the forts. |
| CAS, ARA | 32–40, 43, 54, 55, 368 | 27, 28, 32–40, 43, 44, 52–55, 339–349, 351–364, 368, 369 | 27, 32–40, 43, 44, 52–55, 249, 339–349, 351–364, 368, 369, 386, 390 | Granada (1492) and Hispaniola; Naples (1504), Milan (1535), the Netherlands, Mexico, Peru and New Granada; Manila (1571), St Augustine, Buenos Aires; the Dutch free (1581). |
| POR, PRT | 41, 42 | 41, 42, 114, 115, 243, 251, 264, 267, 283, 319, 387–389, 395 | 41, 42, 264, 267, 283, 319, 387, 389, 394, 395 | The Estado da Índia — Goa, Malacca, Hormuz, Muscat, Diu, Ternate, Sofala, Mozambique — and Brazil; Malacca, Hormuz and Ternate lost, Recife Dutch (1630–54), Luanda gained. |
| ENG | 11–13, 23 | 11–13, 23 | 11–14, 384 | The Pale and Calais (lost 1558); Scotland (1603, the Commonwealth 1651) and Plymouth. |
| FRA, BRI, ANJ | 15–22, 24–26, 29, 30, 44 | 15–22, 24–26, 29–31 | 15–26, 29, 30, 382, 383, 392 | Burgundy (1477), Provence (1481), Brittany (1491) and Milan (1499–1512); Piedmont (1536–59); Calais (1558), New France, Fort Dauphin. |
| MNG | 142–203 | 142–203 | 155–157, 180 | All China until the Qing took Beijing in 1644; the Southern Ming in Guangxi, Guizhou and Yunnan in 1650. |
| JIA | 209 | 209 | 142–154, 158–179, 181–203, 209 | The Later Jin (1616), the Qing (1636), Beijing (1644) and the south but the last of the Southern Ming. |
| JOS | 204–208 | 204–208 | 204–208 | Joseon whole, through the Japanese and Manchu invasions. |
| JPN, OUC, SHM, UES, DTE | 210–221 | 210–221 | 210–222 | The shogun's realm, its lords his in name through the Sengoku; the Tokugawa's, and Ryukyu Satsuma's from 1609. |
| VIJ | 265, 266, 289–295 | 263, 265, 266, 289–295 | — | The Deccan's south, Raichur won in 1520; broken at Talikota (1565). |
| BAH | 261–264, 285–288 | — | — | The Bahmani sultanate, split into five by 1518. |
| LOD, DEL | 252–255, 269, 270, 272, 273 | — | — | The Lodis' Delhi, Jaunpur (1479) and Bihar (1495); Babur's at Panipat (1526). |
| BEN | 268, 274–277 | 268, 274–277 | — | Bengal's sultans until the Mughals (1576). |
| MAM | 104–109 | — | — | Egypt, Syria and the Hejaz, the Ottomans' in 1517. |
| AQQ | 92, 116–118, 125, 126 | — | — | The White Sheep, their lands the Safavids' from 1501. |
| TIM | 121, 124 | — | — | Husayn Bayqara's Herat, the last Timurid court (1506). |
| UZB | 122, 123, 129 | 122, 123, 129 | 122, 123, 129 | Shaybani's Uzbeks in Samarkand and Bukhara (1500) — not Chimgi-Tura, left to the khans of Sibir. |
| GHO | 132, 133 | — | — | The Great Horde, destroyed by the Crimean khan in 1502. |
| OIR | 136, 137 | 136 | 136, 137 | The Oirats after Esen, and the Dzungars (1634). |
| AUS, STY | 67, 69 | 61, 65, 67, 69, 78 | 61, 65, 67, 69, 78 | The Habsburgs' lands; Bohemia and royal Hungary (1526). |
| HUN | 76–79 | — | — | Hungary until Mohács (1526). |
| POL, LIT | 9, 10, 70–75 | 9, 10, 70–73, 75 | 9, 10, 70–75 | Royal and Ducal Prussia, Poland and Lithuania; Smolensk lost (1514) and won back (1618). |
| SWE | 3, 4 | 3, 4 | 3, 4, 7, 8 | Sweden and Finland; Reval (1561) and Riga (1621). |
| DEN, NOR | 1, 2, 5, 6, 56 | 1, 2, 5, 6, 56 | 1, 2, 5, 6, 56 | Denmark-Norway. |
| VEN | 45–47 | 45–47 | 45–47 | Venice, the terraferma and Crete. |
| MRC | 99, 100 | 99, 100 | 99, 100, 328 | Morocco; Timbuktu (1591). |
| SON, SNG | 327, 328, 330 | 326–328, 330, 336 | — | Songhai, from Sunni Ali to Tondibi (1591). |
| ETH | 310–312 | 310–312 | 310–312 | Ethiopia, which outlasted Adal's jihad. |
| KON | 322 | 322 | 322 | Kongo. |
| DVT | 223–226 | 223–226 | 223–227 | Đại Việt and Champa's north (1471), and Panduranga under the Nguyễn. |
| AYU | 230–232 | 230–232 | 230–232 | Ayutthaya. |
| MLC | 243 | — | — | Malacca, Portugal's in 1511. |
| AZT | 339–341, 347 | — | — | The Triple Alliance and its tributaries, Cortés's in 1521. |
| INC | 354–364 | — | — | Tawantinsuyu, Pizarro's from 1532. |
| NED | — | — | 28, 243, 376, 385, 388 | The Dutch Republic (1581), made by an event (*Events*, the Dutch Revolt): Amsterdam, Malacca (1641), Banda (1621), New Amsterdam (1624) and Recife (1630–54). |

## People in history

*How many people lived in each part of the map, in millions, for `node tools/history.js` to set the games' growth beside (TODO.md
#114). Rough figures, mostly after McEvedy and Jones (1978), between their dates by straight lines; the Americas' after the
middle of the estimates for 1500. The game's towns start at 10,000 or 20,000 whatever the land behind them: only the growth since
1440 compares, not the numbers. Not rules: nothing in the game reads it.*

| Region | Towns | 1440 | 1500 | 1550 | 1600 | 1650 | Why |
|---|---|---|---|---|---|---|---|
| World | all | 375 | 425 | 480 | 545 | 545 | The plague's losses made good by 1500; the seventeenth century's wars, famines and the Ming's fall stopped the growth. |
| Europe | 1–86, 93–98, 377–381 | 63 | 81 | 92 | 100 | 105 | Recovery from the Black Death, then the long sixteenth century; the Thirty Years' War cost Germany a third. |
| The Middle East and North Africa | 87–92, 99–128 | 28 | 30 | 33 | 37 | 38 | Anatolia, Persia, Egypt and the Maghreb: slow growth under the Ottomans and Safavids. |
| The steppe and Siberia | 129–141, 393, 396–398 | 7 | 7 | 8 | 8 | 9 | Herders and the oasis towns, few and slow to grow. |
| China | 142–203, 209 | 88 | 110 | 135 | 160 | 140 | The Ming's long peace doubled its people; famine, rebellion and the Qing conquest took perhaps a sixth by 1650. |
| Korea and Japan | 204–208, 210–222 | 15 | 18 | 21 | 26 | 31 | Japan grew through the Warring States and fastest under the Tokugawa peace; Korea lost heavily to the Imjin War (1592–98). |
| Southeast Asia | 223–251, 376 | 17 | 19 | 21 | 23 | 24 | Rice kingdoms and trading ports, growing slowly. |
| India | 252–308 | 82 | 95 | 120 | 145 | 160 | Steady growth, faster under the Mughals' peace from Akbar on. |
| Africa south of the Sahara | 309–338, 391, 392, 394, 395 | 70 | 78 | 85 | 95 | 98 | Slow growth, the Atlantic slave trade only beginning to bite by 1650. |
| The Americas | 339–375, 382–390 | 40 | 42 | 20 | 12 | 10 | The Great Dying: smallpox, measles and war took perhaps three in four within a century of 1519. |
