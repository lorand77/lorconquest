# SCENARIO: WORLD 1440: GRAND

*Everything here is specific to this map; the general rules are in [RULES.md](../../docs/RULES.md).*

The whole world in 1440 on one map: Europe as on Europe Compact (its towns trimmed to about a hundred), and the rest of the
world drawn from real latitudes and longitudes on a Natural Earth projection — 368 settlements, one for roughly every 1,200,000
people, and 168 countries. The Americas lie beyond an open ocean no ship crosses before 1492.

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

**x = 1** (see the scenario scaling note in RULES.md)

**Army speed:** 101 map units per year — a route takes its length on the map ÷ this (RULES.md §8). One map unit
is about 5.0 km, so an army covers about 500 km a year, as on the Mitteleuropa map.

<!-- generated:summary -->
368 settlements (58 cities, 310 towns) · 168 countries · 4,260,000 people · 704 land routes, 18 straits, 4 mountain passes
<!-- /generated -->

![Map](map.svg)

## About

*For players: shown on the Rules page with the rest of this scenario's facts.*

The whole world in 1440, the Americas not yet found: 368 settlements and 168 countries, from Lisbon to Kyoto and from Novgorod to
Kilwa, with the empires of Mexico and Peru across an ocean no ship may cross before 1492. Ming China is the giant of the age, but a
cautious one — its treasure fleets laid up, its armies behind the Great Wall, at war with the Oirats on the steppe and the Shan of
Möng Mao in the south-west. Europe is Europe Compact's, trimmed; Islam reaches from Granada to Malacca; the first to take
Tenochtitlan or Cusco by force carries off its gold, and the silver of Potosí flows from 1545. Faith matters: Catholic, Orthodox,
Hussite, Sunni and Shia, Hindu, Buddhist, the Confucian court of China, and the old faiths of Africa and the Americas.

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
| FRA | France | 15 Paris | #8fb4ea | 15, 16, 17, 18, 19, 20, 21, 22 | 90K | 3,600 | 10 | — |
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
| NAP | Naples | 52 Naples | #cdb4e6 | 52, 53 | 30K | 1,200 | 10 | — |
| LUB | Lübeck | 57 Lübeck |  | 57 | 20K | 800 | 20 | ✓ |
| BRA | Brandenburg | 58 Brandenburg | #cfc4b0 | 58 | 10K | 400 | — | ✓ |
| COL | Cologne | 59 Cologne |  | 59 | 20K | 800 | — | ✓ |
| SAX | Saxony | 60 Wittenberg | #b8dca8 | 60 | 10K | 400 | — | ✓ |
| TRI | Trier | 62 Trier |  | 62 | 10K | 400 | — | ✓ |
| MAI | Mainz | 63 Mainz |  | 63 | 10K | 400 | — | ✓ |
| PAL | Palatinate | 64 Heidelberg |  | 64 | 10K | 400 | — | ✓ |
| BOH | Bohemia | 65 Prague | #e8b0a0 | 61, 65 | 30K | 1,200 | — | ✓ |
| BMU | Bavaria | 66 Munich |  | 66 | 10K | 400 | — | ✓ |
| AUS | Austria | 67 Vienna | #f0e0b8 | 67 | 20K | 800 | — | ✓ |
| SWI | Swiss Confederacy | 68 Bern |  | 68 | 10K | 400 | — | ✓ |
| STY | Inner Austria | 69 Graz |  | 69 | 10K | 400 | — | ✓ |
| POL | Poland | 70 Kraków | #f2b0c0 | 70, 71, 72 | 40K | 1,600 | — | — |
| LIT | Lithuania | 73 Vilnius | #b8a4dc | 73, 74, 75 | 30K | 1,200 | — | — |
| HUN | Hungary | 76 Buda | #e2b88a | 76, 77, 78, 79 | 50K | 2,000 | — | — |
| OTT | Ottoman Empire | 80 Edirne | #8cc68c | 80, 81, 82, 83, 87, 88, 89 | 80K | 3,200 | 20 | — |
| BYZ | Byzantium | 84 Constantinople | #b89ad8 | 84 | 20K | 800 | 10 | — |
| WAL | Wallachia | 85 Târgoviște | #a8d0e8 | 85 | 10K | 400 | — | — |
| MOL | Moldavia | 86 Suceava | #c8e8d0 | 86 | 10K | 400 | — | — |
| KAR | Karaman | 90 Konya | #e8c49a | 90 | 10K | 400 | — | — |
| TRE | Trebizond | 91 Trebizond |  | 91 | 10K | 400 | 5 | — |
| AQQ | Aq Qoyunlu | 92 Diyarbakır | #dcb0b0 | 92, 93 | 20K | 800 | — | — |
| MOS | Muscovy | 94 Moscow | #b0dca0 | 94, 95, 96 | 40K | 1,600 | — | — |
| NOV | Novgorod | 97 Novgorod | #dcc090 | 97, 98 | 30K | 1,200 | — | — |
| GHO | Great Horde | 144 Sarai | #e8de9c | 99, 144, 145 | 30K | 1,200 | — | — |
| MRC | Morocco | 100 Fez | #e0a888 | 100, 101 | 30K | 1,200 | — | — |
| TLE | Tlemcen | 102 Tlemcen | #d8cc9c | 102 | 10K | 400 | — | — |
| TUN | Tunis | 103 Tunis | #b8d8b0 | 103, 104 | 30K | 1,200 | 10 | — |
| MAM | Mamluk Sultanate | 105 Cairo | #e8d090 | 105, 106, 107, 108, 109, 110, 111 | 100K | 4,000 | 20 | — |
| HEJ | Sharifate of Mecca | 112 Mecca |  | 112, 113 | 20K | 800 | — | — |
| YEM | Tahirid Yemen | 114 Ta'izz |  | 114, 115 | 20K | 800 | 10 | — |
| ZAY | Zaydi Imamate | 116 Sana'a |  | 116 | 10K | 400 | — | — |
| OMN | Imamate of Oman | 117 Nizwa |  | 117, 118 | 20K | 800 | 10 | — |
| HOR | Hormuz | 119 Hormuz |  | 119 | 10K | 400 | 10 | — |
| QAR | Qara Qoyunlu | 120 Tabriz | #b8a0c8 | 120, 121, 122, 123, 124 | 70K | 2,800 | 35 | — |
| GEO | Georgia | 125 Tbilisi |  | 125 | 10K | 400 | — | — |
| SHI | Shirvan | 126 Shamakhi |  | 126 | 10K | 400 | — | — |
| TIM | Timurid Empire | 127 Herat | #9fc8a0 | 127, 130, 133, 135, 136, 137 | 70K | 2,800 | — | — |
| TRX | Transoxiana | 128 Samarkand | #b8d890 | 128, 129, 138, 139 | 50K | 2,000 | — | — |
| FRS | Fars | 132 Shiraz | #a0d0e0 | 131, 132, 134, 140 | 60K | 2,400 | — | — |
| UZB | Uzbek Khanate | 141 Sighnaq |  | 141 | 10K | 400 | — | — |
| SIB | Khanate of Sibir | 142 Isker |  | 142 | 10K | 400 | — | — |
| KAZ | Khanate of Kazan | 143 Kazan |  | 143 | 10K | 400 | — | — |
| MOG | Moghulistan | 146 Kashgar |  | 146, 147, 148 | 30K | 1,200 | — | — |
| OIR | Oirats | 149 Khovd | #d0b890 | 149, 150 | 20K | 800 | — | — |
| NYU | Northern Yuan | 151 Kherlen |  | 151 | 10K | 400 | — | — |
| KDL | Kara Del | 152 Hami |  | 152 | 10K | 400 | — | — |
| TIB | Tibet | 153 Lhasa |  | 153, 154 | 20K | 800 | — | — |
| MNG | Ming | 155 Beijing | #f0c870 | 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216 | 710K | 28,400 | 15 | — |
| JIA | Jianzhou Jurchens | 222 Jianzhou |  | 222 | 10K | 400 | — | — |
| JOS | Joseon | 217 Hanseong | #a8c8e8 | 217, 218, 219, 220, 221 | 60K | 2,400 | — | — |
| JPN | Ashikaga Japan | 223 Kyoto | #e8a8a8 | 223, 224, 225, 226, 227, 228, 229, 230, 231 | 100K | 4,000 | 20 | — |
| OUC | Ōuchi | 232 Yamaguchi |  | 232, 233 | 20K | 800 | 10 | — |
| SHM | Shimazu | 234 Kagoshima |  | 234 | 10K | 400 | 5 | — |
| DVT | Đại Việt | 235 Thăng Long | #d8a0a0 | 235, 236, 237 | 40K | 1,600 | 10 | — |
| CHA | Champa | 238 Vijaya |  | 238, 239 | 20K | 800 | 10 | — |
| KHM | Khmer Empire | 240 Phnom Penh |  | 240, 241 | 20K | 800 | — | — |
| AYU | Ayutthaya | 242 Ayutthaya | #c8b0e0 | 242, 243, 244 | 40K | 1,600 | 10 | — |
| LNA | Lan Na | 245 Chiang Mai |  | 245 | 10K | 400 | — | — |
| LXA | Lan Xang | 246 Luang Prabang |  | 246, 247 | 20K | 800 | — | — |
| AVA | Ava | 248 Ava |  | 248, 251 | 20K | 800 | — | — |
| MMO | Möng Mao | 249 Möng Mao |  | 249, 250 | 20K | 800 | — | — |
| HAN | Hanthawaddy | 252 Pegu |  | 252, 253 | 20K | 800 | 10 | — |
| ARK | Arakan | 254 Mrauk U |  | 254 | 10K | 400 | — | — |
| MLC | Malacca | 255 Malacca |  | 255 | 10K | 400 | 10 | — |
| SAM | Samudera Pasai | 256 Samudera |  | 256 | 10K | 400 | 5 | — |
| MJP | Majapahit | 257 Trowulan | #c0d8a0 | 257, 258 | 30K | 1,200 | 10 | — |
| SUN | Sunda | 259 Pakuan |  | 259 | 10K | 400 | — | — |
| BRN | Brunei | 260 Brunei |  | 260 | 10K | 400 | 5 | — |
| TON | Tondo | 261 Tondo |  | 261 | 10K | 400 | 5 | — |
| LUW | Luwu | 262 Malangke |  | 262 | 10K | 400 | 5 | — |
| DEL | Delhi Sultanate | 263 Delhi | #a8d0c0 | 263, 264, 265 | 50K | 2,000 | — | — |
| JAU | Jaunpur | 266 Jaunpur |  | 266, 267 | 30K | 1,200 | — | — |
| BEN | Bengal Sultanate | 268 Gaur | #c8d890 | 268, 269, 270, 271 | 50K | 2,000 | 10 | — |
| ORI | Gajapati Orissa | 272 Cuttack |  | 272, 273 | 20K | 800 | — | — |
| MLW | Malwa | 274 Mandu |  | 274, 275 | 20K | 800 | — | — |
| GUJ | Gujarat Sultanate | 276 Ahmedabad |  | 276, 277 | 30K | 1,200 | 15 | — |
| KHA | Khandesh | 278 Burhanpur |  | 278 | 10K | 400 | — | — |
| BAH | Bahmani Sultanate | 279 Bidar | #d8b8a0 | 279, 280, 281, 282 | 50K | 2,000 | 25 | — |
| VIJ | Vijayanagara | 283 Vijayanagara | #e8b8d0 | 283, 284, 285, 286, 287, 288, 289 | 80K | 3,200 | 10 | — |
| CLT | Calicut | 290 Calicut |  | 290 | 10K | 400 | 10 | — |
| VND | Venad | 291 Kollam |  | 291 | 10K | 400 | 5 | — |
| KOT | Kotte | 292 Kotte |  | 292 | 10K | 400 | 5 | — |
| JAF | Jaffna | 293 Jaffna |  | 293 | 10K | 400 | 5 | — |
| MEW | Mewar | 294 Chittor |  | 294 | 10K | 400 | — | — |
| MAR | Marwar | 295 Mandore |  | 295 | 10K | 400 | — | — |
| GWA | Gwalior | 296 Gwalior |  | 296 | 10K | 400 | — | — |
| KSH | Kashmir | 297 Srinagar |  | 297 | 10K | 400 | — | — |
| SND | Sindh | 298 Thatta |  | 298 | 10K | 400 | 5 | — |
| AHO | Ahom | 299 Charaideo |  | 299 | 10K | 400 | — | — |
| NEP | Nepal | 300 Kathmandu |  | 300 | 10K | 400 | — | — |
| GON | Gondwana | 301 Garha |  | 301 | 10K | 400 | — | — |
| KMT | Kamata | 302 Kamatapur |  | 302 | 10K | 400 | — | — |
| ALW | Alodia | 303 Soba |  | 303 | 10K | 400 | — | — |
| ETH | Ethiopia | 304 Debre Berhan | #d0a878 | 304, 305, 306 | 30K | 1,200 | — | — |
| ADA | Adal | 307 Harar |  | 307, 308 | 20K | 800 | 10 | — |
| AJU | Ajuran | 309 Mogadishu |  | 309 | 10K | 400 | 5 | — |
| MOM | Mombasa | 310 Mombasa |  | 310 | 10K | 400 | 5 | — |
| MLN | Malindi | 311 Malindi |  | 311 | 10K | 400 | 5 | — |
| KIL | Kilwa | 312 Kilwa |  | 312, 313 | 20K | 800 | 10 | — |
| ZIM | Zimbabwe | 314 Great Zimbabwe |  | 314, 315 | 20K | 800 | — | — |
| KON | Kongo | 316 Mbanza Kongo |  | 316, 317 | 20K | 800 | — | — |
| KIT | Kitara | 318 Mubende |  | 318 | 10K | 400 | — | — |
| KNB | Kanem-Bornu | 319 Ngazargamu |  | 319 | 10K | 400 | — | — |
| HAU | Kano | 320 Kano |  | 320 | 10K | 400 | — | — |
| SON | Songhai | 321 Gao |  | 321 | 10K | 400 | — | — |
| TUA | Timbuktu | 322 Timbuktu |  | 322 | 10K | 400 | — | — |
| MAL | Mali | 323 Niani | #e0c080 | 323, 324 | 20K | 800 | — | — |
| MSI | Mossi | 325 Ouagadougou |  | 325 | 10K | 400 | — | — |
| JOL | Jolof | 326 Linguère |  | 326 | 10K | 400 | — | — |
| EDO | Benin | 327 Benin |  | 327 | 10K | 400 | — | — |
| OYO | Oyo | 328 Oyo-Ile |  | 328 | 10K | 400 | — | — |
| DAR | Darfur | 329 Ain Farah |  | 329 | 10K | 400 | — | — |
| AIR | Aïr | 330 Agadez |  | 330 | 10K | 400 | — | — |
| BON | Bono | 331 Bono Manso |  | 331 | 10K | 400 | — | — |
| LOA | Loango | 332 Loango |  | 332 | 10K | 400 | 5 | — |
| AZT | Triple Alliance | 333 Tenochtitlan | #a0c8a8 | 333, 334 | 30K | 1,200 | — | — |
| TLX | Tlaxcala | 335 Tlaxcala |  | 335 | 10K | 400 | — | — |
| PUR | Purépecha | 336 Tzintzuntzan |  | 336 | 10K | 400 | — | — |
| ZCT | Zacatecos | 337 Zacatecas |  | 337 | 10K | 400 | — | — |
| MIX | Tututepec | 338 Tututepec |  | 338 | 10K | 400 | — | — |
| ZAP | Zaachila | 339 Zaachila |  | 339 | 10K | 400 | — | — |
| HUA | Huastec | 340 Tamuín |  | 340 | 10K | 400 | — | — |
| MAY | Mayapan | 341 Mayapan |  | 341 | 10K | 400 | — | — |
| QUI | K'iche' | 342 Q'umarkaj |  | 342 | 10K | 400 | — | — |
| ITZ | Itza | 343 Nojpetén |  | 343 | 10K | 400 | — | — |
| PIP | Cuzcatlan | 344 Cuzcatlán |  | 344 | 10K | 400 | — | — |
| MUI | Muisca | 345 Bacatá |  | 345, 346 | 20K | 800 | — | — |
| INC | Inca | 347 Cusco | #e0b870 | 347, 348 | 30K | 1,200 | — | — |
| COA | Colla | 349 Hatuncolla |  | 349 | 10K | 400 | — | — |
| CRC | Charka | 350 Potosí |  | 350 | 10K | 400 | — | — |
| CHM | Chimor | 351 Chan Chan | #c8a8c0 | 351, 352, 353 | 30K | 1,200 | — | — |
| CHI | Chincha | 354 Chincha |  | 354 | 10K | 400 | — | — |
| QTO | Quito | 355 Quito |  | 355 | 10K | 400 | — | — |
| CNR | Cañari | 356 Tomebamba |  | 356 | 10K | 400 | — | — |
| DIA | Diaguita | 357 Copiapó |  | 357 | 10K | 400 | — | — |
| MAP | Mapuche | 358 Arauco |  | 358 | 10K | 400 | — | — |
| TUP | Tupinambá | 359 Guanabara |  | 359 | 10K | 400 | — | — |
| GUA | Guaraní | 360 Lambaré |  | 360 | 10K | 400 | — | — |
| TAI | Taíno | 361 Jaragua |  | 361, 362 | 20K | 800 | — | — |
| IRO | Haudenosaunee | 363 Onondaga |  | 363 | 10K | 400 | — | — |
| POW | Powhatan | 364 Werowocomoco |  | 364 | 10K | 400 | — | — |
| COS | Coosa | 365 Coosa |  | 365 | 10K | 400 | — | — |
| NAT | Natchez | 366 Natchez |  | 366 | 10K | 400 | — | — |
| PUE | Pueblo | 367 Pecos |  | 367 | 10K | 400 | — | — |
| CAL | Calusa | 368 Mound Key |  | 368 | 10K | 400 | — | — |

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
| 4 | Åbo | SWE | town | port |  | 3153 | 355 | 3, 97 |  |
| 5 | Copenhagen | DEN | town | port |  | 2995 | 454 |  | 6 |
| 6 | Aarhus | DEN | town | port |  | 2960 | 444 | 56 | 5 |
| 7 | Riga | LIV | town | port |  | 3189 | 430 | 8, 10, 73, 97 |  |
| 8 | Reval | LIV | town | port |  | 3194 | 380 | 7, 97 |  |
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
| 19 | Toulouse | FRA | town |  |  | 2807 | 716 | 17, 18, 20, 25, 38, 39 |  |
| 20 | Montpellier | FRA | town | port |  | 2850 | 716 | 19, 21, 30, 39 |  |
| 21 | Lyon | FRA | town |  |  | 2868 | 668 | 17, 20, 26, 30, 31, 68 |  |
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
| 33 | Seville | CAS | city | port |  | 2668 | 855 | 32, 41, 43 | 100 |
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
| 61 | Breslau | BOH | town |  | HRE | 3076 | 552 | 65, 67, 70, 71 |  |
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
| 73 | Vilnius | LIT | town |  |  | 3210 | 475 | 7, 10, 72, 74, 75, 97 |  |
| 74 | Smolensk | LIT | town |  |  | 3321 | 473 | 73, 75, 94, 97 |  |
| 75 | Kiev | LIT | town |  |  | 3305 | 566 | 72, 73, 74, 86, 94, 99 |  |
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
| 87 | Bursa | OTT | town |  |  | 3297 | 792 | 88, 89, 90 | 84 |
| 88 | Smyrna | OTT | town | port |  | 3268 | 831 | 87, 90 | 47 |
| 89 | Ankara | OTT | town |  |  | 3365 | 798 | 87, 90, 91, 111 |  |
| 90 | Konya | KAR | town |  |  | 3362 | 844 | 87, 88, 89, 111 |  |
| 91 | Trebizond | TRE | town | port |  | 3488 | 779 | 89, 92, 93, 99, 111, 125 |  |
| 92 | Diyarbakır | AQQ | town |  |  | 3502 | 843 | 91, 93, 111, 123 |  |
| 93 | Erzurum | AQQ | town |  |  | 3516 | 798 | 91, 92, 120, 123, 125 |  |
| 94 | Moscow | MOS | city |  |  | 3410 | 453 | 74, 75, 95, 96, 97, 99 |  |
| 95 | Vladimir | MOS | town |  |  | 3454 | 445 | 94, 96, 99, 143, 144 |  |
| 96 | Vologda | MOS | town |  |  | 3436 | 381 | 94, 95, 97, 98, 143 |  |
| 97 | Novgorod | NOV | city |  |  | 3300 | 395 | 4, 7, 8, 73, 74, 94, 96, 98 |  |
| 98 | Kholmogory | NOV | town |  |  | 3445 | 280 | 96, 97, 143 |  |
| 99 | Azak | GHO | town | port |  | 3467 | 639 | 75, 91, 94, 95, 125, 144 |  |
| 100 | Fez | MRC | city |  |  | 2682 | 930 | 101, 102 | 33 |
| 101 | Marrakesh | MRC | town |  |  | 2624 | 985 | 100 |  |
| 102 | Tlemcen | TLE | town |  |  | 2750 | 911 | 100, 103 |  |
| 103 | Tunis | TUN | city | port |  | 2958 | 869 | 102, 104 |  |
| 104 | Tripoli | TUN | town | port |  | 3012 | 960 | 103 |  |
| 105 | Cairo | MAM | city |  |  | 3350 | 1020 | 106, 107, 108 |  |
| 106 | Alexandria | MAM | town | port |  | 3328 | 998 | 105 |  |
| 107 | Qus | MAM | town |  |  | 3383 | 1114 | 105, 303 |  |
| 108 | Jerusalem | MAM | town |  |  | 3421 | 981 | 105, 109, 113 |  |
| 109 | Damascus | MAM | city |  |  | 3438 | 942 | 108, 110, 121, 123 |  |
| 110 | Tarabulus | MAM | town | port |  | 3432 | 921 | 109, 111 |  |
| 111 | Aleppo | MAM | city |  |  | 3449 | 882 | 89, 90, 91, 92, 110, 123 |  |
| 112 | Mecca | HEJ | town |  |  | 3521 | 1215 | 113, 116 |  |
| 113 | Medina | HEJ | town |  |  | 3513 | 1146 | 108, 112 |  |
| 114 | Ta'izz | YEM | town |  |  | 3609 | 1391 | 115, 116 |  |
| 115 | Aden | YEM | town | port |  | 3628 | 1401 | 114, 116 | 308 |
| 116 | Sana'a | ZAY | town |  |  | 3611 | 1351 | 112, 114, 115, 117 |  |
| 117 | Nizwa | OMN | town |  |  | 3854 | 1181 | 116, 118, 122 |  |
| 118 | Muscat | OMN | town | port |  | 3869 | 1169 | 117 |  |
| 119 | Hormuz | HOR | town | port |  | 3826 | 1085 | 132, 133, 298 |  |
| 120 | Tabriz | QAR | city |  |  | 3610 | 839 | 93, 123, 124, 125, 126, 140 |  |
| 121 | Baghdad | QAR | city |  |  | 3586 | 947 | 109, 122, 123, 124 |  |
| 122 | Basra | QAR | town | port |  | 3656 | 1010 | 117, 121, 124, 131, 132 |  |
| 123 | Mosul | QAR | town |  |  | 3557 | 878 | 92, 93, 109, 111, 120, 121 |  |
| 124 | Hamadan | QAR | town |  |  | 3659 | 913 | 120, 121, 122, 131, 140 |  |
| 125 | Tbilisi | GEO | town |  |  | 3574 | 758 | 91, 93, 99, 120, 126, 144, 145 |  |
| 126 | Shamakhi | SHI | town |  |  | 3645 | 782 | 120, 125 |  |
| 127 | Herat | TIM | city |  |  | 3910 | 923 | 129, 130, 133, 136, 137 |  |
| 128 | Samarkand | TRX | city |  |  | 3976 | 804 | 129, 136, 139 |  |
| 129 | Bukhara | TRX | town |  |  | 3930 | 801 | 127, 128, 130, 136, 138, 141 |  |
| 130 | Mashhad | TIM | town |  |  | 3856 | 879 | 127, 129, 140 |  |
| 131 | Isfahan | FRS | city |  |  | 3722 | 962 | 122, 124, 132, 134, 140 |  |
| 132 | Shiraz | FRS | city |  |  | 3746 | 1030 | 119, 122, 131, 133, 134 |  |
| 133 | Kerman | TIM | town |  |  | 3828 | 1015 | 119, 127, 132, 134, 137 |  |
| 134 | Yazd | FRS | town |  |  | 3774 | 978 | 131, 132, 133 |  |
| 135 | Kabul | TIM | town |  |  | 4037 | 919 | 136, 137, 146, 265, 297 |  |
| 136 | Balkh | TIM | town |  |  | 3987 | 869 | 127, 128, 129, 135, 137, 139, 146 |  |
| 137 | Kandahar | TIM | town |  |  | 3984 | 985 | 127, 133, 135, 136, 265, 298 |  |
| 138 | Urgench | TRX | town |  |  | 3826 | 745 | 129, 140, 141, 142, 145 |  |
| 139 | Tashkent | TRX | town |  |  | 4009 | 767 | 128, 136, 141, 146, 147 |  |
| 140 | Rayy | FRS | town |  |  | 3709 | 895 | 120, 124, 130, 131, 138 |  |
| 141 | Sighnaq | UZB | town |  |  | 3979 | 707 | 129, 138, 139, 147 |  |
| 142 | Isker | SIB | town |  |  | 3898 | 404 | 138, 143, 145, 147 |  |
| 143 | Kazan | KAZ | town |  |  | 3598 | 452 | 95, 96, 98, 142, 144, 145 |  |
| 144 | Sarai | GHO | town |  |  | 3556 | 606 | 95, 99, 125, 143, 145 |  |
| 145 | Astrakhan | GHO | town |  |  | 3616 | 655 | 125, 138, 142, 143, 144 |  |
| 146 | Kashgar | MOG | town |  |  | 4138 | 808 | 135, 136, 139, 147, 152, 297 |  |
| 147 | Almaliq | MOG | town |  |  | 4201 | 709 | 139, 141, 142, 146, 148, 149 |  |
| 148 | Turfan | MOG | town |  |  | 4352 | 730 | 147, 149, 152 |  |
| 149 | Khovd | OIR | town |  |  | 4359 | 619 | 147, 148, 150, 152 |  |
| 150 | Karakorum | OIR | town |  |  | 4558 | 637 | 149, 151, 152 |  |
| 151 | Kherlen | NYU | town |  |  | 4669 | 628 | 150, 208 |  |
| 152 | Hami | KDL | town |  |  | 4429 | 733 | 146, 148, 149, 150, 181, 297 |  |
| 153 | Lhasa | TIB | town |  |  | 4461 | 1029 | 154, 299, 302 |  |
| 154 | Shigatse | TIB | town |  |  | 4422 | 1038 | 153, 300, 302 |  |
| 155 | Beijing | MNG | city |  |  | 4858 | 799 | 176, 206, 208, 209 |  |
| 156 | Nanjing | MNG | city |  |  | 4960 | 975 | 158, 185, 186, 197, 199, 200 |  |
| 157 | Hangzhou | MNG | city | port |  | 4996 | 1015 | 158, 186, 187, 216 |  |
| 158 | Suzhou | MNG | city |  |  | 4998 | 992 | 156, 157 |  |
| 159 | Kaifeng | MNG | city |  |  | 4860 | 913 | 174, 184, 198, 214, 215 |  |
| 160 | Xi'an | MNG | city |  |  | 4765 | 925 | 182, 184, 211, 212, 213, 215 |  |
| 161 | Chengdu | MNG | city |  |  | 4696 | 1006 | 171, 178, 182, 194, 210, 299 |  |
| 162 | Wuchang | MNG | city |  |  | 4886 | 1009 | 183, 185, 189, 199, 200, 201, 215 |  |
| 163 | Changsha | MNG | town |  |  | 4875 | 1062 | 164, 201, 202, 203 |  |
| 164 | Nanchang | MNG | town |  |  | 4927 | 1051 | 163, 165, 186, 189, 190, 203, 216 |  |
| 165 | Fuzhou | MNG | town | port |  | 5005 | 1110 | 164, 166, 188, 190, 216 |  |
| 166 | Quanzhou | MNG | town | port |  | 4996 | 1134 | 165, 190, 191 | 261 |
| 167 | Guangzhou | MNG | city | port |  | 4905 | 1176 | 190, 191, 192, 204 |  |
| 168 | Guilin | MNG | town |  |  | 4840 | 1128 | 170, 192, 193, 202, 203 |  |
| 169 | Kunming | MNG | town |  |  | 4698 | 1133 | 170, 194, 210, 235, 246, 249 |  |
| 170 | Guiyang | MNG | town |  |  | 4764 | 1097 | 168, 169, 171, 193, 202, 210 |  |
| 171 | Chongqing | MNG | town |  |  | 4748 | 1031 | 161, 170, 182, 210, 211 |  |
| 172 | Taiyuan | MNG | town |  |  | 4805 | 844 | 173, 195, 207, 212, 213, 214 |  |
| 173 | Datong | MNG | town |  |  | 4801 | 795 | 172, 195, 207, 208 |  |
| 174 | Jinan | MNG | town |  |  | 4895 | 871 | 159, 175, 176, 196, 198 |  |
| 175 | Dengzhou | MNG | town | port |  | 4956 | 858 | 174, 198 |  |
| 176 | Tianjin | MNG | town | port |  | 4879 | 816 | 155, 174, 196, 206, 209 |  |
| 177 | Liaoyang | MNG | town |  |  | 4967 | 768 | 209, 222 |  |
| 178 | Lanzhou | MNG | town |  |  | 4660 | 885 | 161, 179, 180, 182, 212, 299 |  |
| 179 | Yinchuan | MNG | town |  |  | 4688 | 831 | 178, 180, 195, 212 |  |
| 180 | Zhangye | MNG | town |  |  | 4580 | 820 | 178, 179, 181 |  |
| 181 | Jiuquan | MNG | town |  |  | 4540 | 802 | 152, 180 |  |
| 182 | Hanzhong | MNG | town |  |  | 4737 | 952 | 160, 161, 171, 178, 211, 212 |  |
| 183 | Xiangyang | MNG | town |  |  | 4837 | 976 | 162, 202, 211, 215 |  |
| 184 | Luoyang | MNG | town |  |  | 4826 | 917 | 159, 160, 213, 214, 215 |  |
| 185 | Anqing | MNG | town |  |  | 4937 | 1009 | 156, 162, 186, 189, 200 |  |
| 186 | Huizhou | MNG | town |  |  | 4967 | 1024 | 156, 157, 164, 185, 189, 216 |  |
| 187 | Ningbo | MNG | town | port |  | 5025 | 1024 | 157, 188, 216 |  |
| 188 | Wenzhou | MNG | town | port |  | 5020 | 1066 | 165, 187, 216 |  |
| 189 | Jiujiang | MNG | town |  |  | 4923 | 1028 | 162, 164, 185, 186, 201 |  |
| 190 | Ganzhou | MNG | town |  |  | 4924 | 1115 | 164, 165, 166, 167, 191, 192, 203 |  |
| 191 | Chaozhou | MNG | town | port |  | 4966 | 1164 | 166, 167, 190 |  |
| 192 | Wuzhou | MNG | town |  |  | 4866 | 1168 | 167, 168, 190, 193, 204 |  |
| 193 | Nanning | MNG | town |  |  | 4813 | 1183 | 168, 170, 192, 204, 235 |  |
| 194 | Dali | MNG | town |  |  | 4650 | 1121 | 161, 169, 210, 249, 250, 299 |  |
| 195 | Yulin | MNG | town |  |  | 4751 | 835 | 172, 173, 179, 212 |  |
| 196 | Linqing | MNG | town |  |  | 4870 | 867 | 174, 176, 206, 207, 214 |  |
| 197 | Huai'an | MNG | town |  |  | 4956 | 942 | 156, 198, 199 |  |
| 198 | Xuzhou | MNG | town |  |  | 4915 | 925 | 159, 174, 175, 197, 199, 215 |  |
| 199 | Fengyang | MNG | town |  |  | 4932 | 957 | 156, 162, 197, 198, 200 |  |
| 200 | Hefei | MNG | town |  |  | 4933 | 980 | 156, 162, 185, 199 |  |
| 201 | Yueyang | MNG | town |  |  | 4871 | 1036 | 162, 163, 189, 202 |  |
| 202 | Changde | MNG | town |  |  | 4847 | 1043 | 163, 168, 170, 183, 201, 203, 211 |  |
| 203 | Hengyang | MNG | town |  |  | 4875 | 1091 | 163, 164, 168, 190, 202 |  |
| 204 | Leizhou | MNG | town | port |  | 4855 | 1226 | 167, 192, 193 | 205 |
| 205 | Qiongzhou | MNG | town | port |  | 4862 | 1250 |  | 204 |
| 206 | Baoding | MNG | town |  |  | 4850 | 822 | 155, 176, 196, 207, 208 |  |
| 207 | Zhengding | MNG | town |  |  | 4839 | 838 | 172, 173, 196, 206, 214 |  |
| 208 | Xuanfu | MNG | town |  |  | 4828 | 783 | 151, 155, 173, 206 |  |
| 209 | Shanhaiguan | MNG | town | port |  | 4915 | 794 | 155, 176, 177 |  |
| 210 | Luzhou | MNG | town |  |  | 4731 | 1047 | 161, 169, 170, 171, 194 |  |
| 211 | Kuizhou | MNG | town |  |  | 4795 | 998 | 160, 171, 182, 183, 202, 215 |  |
| 212 | Yan'an | MNG | town |  |  | 4759 | 873 | 160, 172, 178, 179, 182, 195, 213 |  |
| 213 | Pingyang | MNG | town |  |  | 4799 | 884 | 160, 172, 184, 212, 214 |  |
| 214 | Zhangde | MNG | town |  |  | 4851 | 884 | 159, 172, 184, 196, 207, 213 |  |
| 215 | Nanyang | MNG | town |  |  | 4839 | 954 | 159, 160, 162, 183, 184, 198, 211 |  |
| 216 | Jinhua | MNG | town |  |  | 4994 | 1042 | 157, 164, 165, 186, 187, 188 |  |
| 217 | Hanseong | JOS | city |  |  | 5068 | 851 | 218, 220, 221 |  |
| 218 | Pyongyang | JOS | town |  |  | 5033 | 818 | 217, 221, 222 |  |
| 219 | Gyeongju | JOS | town |  |  | 5123 | 890 | 220 | 233 |
| 220 | Jeonju | JOS | town |  |  | 5085 | 890 | 217, 219 |  |
| 221 | Hamhung | JOS | town |  |  | 5057 | 798 | 217, 218, 222 |  |
| 222 | Jianzhou | JIA | town |  |  | 4995 | 758 | 177, 218, 221 |  |
| 223 | Kyoto | JPN | city |  |  | 5249 | 908 | 224, 227, 230, 231 |  |
| 224 | Kiyosu | JPN | town |  |  | 5267 | 904 | 223, 225, 226, 227 |  |
| 225 | Kamakura | JPN | town | port |  | 5315 | 901 | 224, 226, 228 |  |
| 226 | Kasugayama | JPN | town |  |  | 5275 | 860 | 224, 225, 227, 228 |  |
| 227 | Kanazawa | JPN | town |  |  | 5255 | 873 | 223, 224, 226 |  |
| 228 | Hiraizumi | JPN | town |  |  | 5309 | 819 | 225, 226, 229 |  |
| 229 | Tosaminato | JPN | town | port |  | 5276 | 773 | 228 |  |
| 230 | Okayama | JPN | town |  |  | 5218 | 916 | 223, 231, 232 |  |
| 231 | Kochi | JPN | town | port |  | 5220 | 941 | 223, 230 |  |
| 232 | Yamaguchi | OUC | town |  |  | 5177 | 927 | 230 |  |
| 233 | Hakata | OUC | town | port |  | 5165 | 943 | 234 | 219 |
| 234 | Kagoshima | SHM | town | port |  | 5180 | 985 | 233 |  |
| 235 | Thăng Long | DVT | city |  |  | 4773 | 1224 | 169, 193, 236, 246 |  |
| 236 | Thanh Hóa | DVT | town |  |  | 4773 | 1251 | 235, 237, 246, 247 |  |
| 237 | Vinh | DVT | town | port |  | 4778 | 1276 | 236, 238, 241, 247 |  |
| 238 | Vijaya | CHA | town | port |  | 4855 | 1384 | 237, 239, 240, 241 |  |
| 239 | Panduranga | CHA | town | port |  | 4855 | 1436 | 238, 240 |  |
| 240 | Phnom Penh | KHM | town |  |  | 4782 | 1436 | 238, 239, 241 |  |
| 241 | Angkor | KHM | town |  |  | 4758 | 1395 | 237, 238, 240, 242, 247 |  |
| 242 | Ayutthaya | AYU | city |  |  | 4693 | 1374 | 241, 243, 244, 247, 253 |  |
| 243 | Phitsanulok | AYU | town |  |  | 4680 | 1318 | 242, 245, 247, 253 |  |
| 244 | Nakhon Si Thammarat | AYU | town | port |  | 4690 | 1507 | 242, 255 |  |
| 245 | Chiang Mai | LNA | town |  |  | 4650 | 1274 | 243, 246, 248, 249, 251, 252, 253 |  |
| 246 | Luang Prabang | LXA | town |  |  | 4707 | 1249 | 169, 235, 236, 245, 247, 249 |  |
| 247 | Vientiane | LXA | town |  |  | 4722 | 1292 | 236, 237, 241, 242, 243, 246 |  |
| 248 | Ava | AVA | town |  |  | 4583 | 1205 | 245, 249, 250, 251, 254, 270 |  |
| 249 | Möng Mao | MMO | town |  |  | 4611 | 1157 | 169, 194, 245, 246, 248, 250 |  |
| 250 | Möng Yang | MMO | town |  |  | 4580 | 1139 | 194, 248, 249, 269, 270, 299 |  |
| 251 | Prome | AVA | town |  |  | 4579 | 1273 | 245, 248, 252, 254 |  |
| 252 | Pegu | HAN | town |  |  | 4607 | 1307 | 245, 251, 253 |  |
| 253 | Martaban | HAN | town | port |  | 4630 | 1325 | 242, 243, 245, 252 |  |
| 254 | Mrauk U | ARK | town |  |  | 4535 | 1233 | 248, 251, 270 |  |
| 255 | Malacca | MLC | town | port |  | 4743 | 1643 | 244 | 256, 260 |
| 256 | Samudera | SAM | town | port |  | 4641 | 1582 | 258 | 255 |
| 257 | Trowulan | MJP | city |  |  | 4933 | 1865 | 259 | 262 |
| 258 | Palembang | MJP | town | port |  | 4789 | 1762 | 256 | 259 |
| 259 | Pakuan | SUN | town |  |  | 4826 | 1843 | 257 | 258 |
| 260 | Brunei | BRN | town | port |  | 4986 | 1590 |  | 255 |
| 261 | Tondo | TON | town | port |  | 5083 | 1368 |  | 166 |
| 262 | Malangke | LUW | town | port |  | 5098 | 1757 |  | 257 |
| 263 | Delhi | DEL | city |  |  | 4207 | 1053 | 264, 267, 294, 295, 296 |  |
| 264 | Lahore | DEL | city |  |  | 4143 | 986 | 263, 265, 297 |  |
| 265 | Multan | DEL | town |  |  | 4095 | 1017 | 135, 137, 264, 295, 297, 298 |  |
| 266 | Jaunpur | JAU | city |  |  | 4320 | 1117 | 267, 268, 272, 300, 301 |  |
| 267 | Kannauj | JAU | town |  |  | 4263 | 1088 | 263, 266, 275, 296, 300 |  |
| 268 | Gaur | BEN | city |  |  | 4425 | 1137 | 266, 269, 271, 300, 302 |  |
| 269 | Sonargaon | BEN | town |  |  | 4476 | 1165 | 250, 268, 270, 271, 299, 302 |  |
| 270 | Chittagong | BEN | town | port |  | 4504 | 1191 | 248, 250, 254, 269 |  |
| 271 | Satgaon | BEN | town | port |  | 4436 | 1180 | 268, 269, 272 |  |
| 272 | Cuttack | ORI | town |  |  | 4396 | 1236 | 266, 271, 273, 301 |  |
| 273 | Rajahmundry | ORI | town |  |  | 4327 | 1314 | 272, 281, 285, 301 |  |
| 274 | Mandu | MLW | town |  |  | 4192 | 1194 | 275, 276, 278, 280, 294 |  |
| 275 | Chanderi | MLW | town |  |  | 4237 | 1140 | 267, 274, 278, 294, 296, 301 |  |
| 276 | Ahmedabad | GUJ | city |  |  | 4137 | 1179 | 274, 277, 280, 294, 295, 298 |  |
| 277 | Diu | GUJ | town | port |  | 4115 | 1222 | 276 |  |
| 278 | Burhanpur | KHA | town |  |  | 4211 | 1217 | 274, 275, 279, 280, 301 |  |
| 279 | Bidar | BAH | city |  |  | 4244 | 1294 | 278, 280, 281, 282, 283, 301 |  |
| 280 | Daulatabad | BAH | town |  |  | 4195 | 1248 | 274, 276, 278, 279, 282 |  |
| 281 | Golconda | BAH | town |  |  | 4261 | 1306 | 273, 279, 283, 284, 285 |  |
| 282 | Dabhol | BAH | town | port |  | 4165 | 1299 | 279, 280, 283, 289 |  |
| 283 | Vijayanagara | VIJ | city |  |  | 4228 | 1352 | 279, 281, 282, 284, 289 |  |
| 284 | Penukonda | VIJ | town |  |  | 4253 | 1380 | 281, 283, 285, 287, 288 |  |
| 285 | Chandragiri | VIJ | town |  |  | 4286 | 1391 | 273, 281, 284, 286, 287 |  |
| 286 | Madurai | VIJ | town |  |  | 4269 | 1473 | 285, 287, 290, 291 | 293 |
| 287 | Srirangapatna | VIJ | town |  |  | 4237 | 1417 | 284, 285, 286, 288, 290 |  |
| 288 | Mangalore | VIJ | town | port |  | 4204 | 1404 | 284, 287, 289, 290 |  |
| 289 | Honavar | VIJ | town | port |  | 4193 | 1374 | 282, 283, 288 |  |
| 290 | Calicut | CLT | town | port |  | 4225 | 1441 | 286, 287, 288, 291 |  |
| 291 | Kollam | VND | town | port |  | 4243 | 1495 | 286, 290 |  |
| 292 | Kotte | KOT | town | port |  | 4309 | 1539 | 293 |  |
| 293 | Jaffna | JAF | town | port |  | 4311 | 1487 | 292 | 286 |
| 294 | Chittor | MEW | town |  |  | 4171 | 1137 | 263, 274, 275, 276, 295, 296 |  |
| 295 | Mandore | MAR | town |  |  | 4137 | 1104 | 263, 265, 276, 294, 298 |  |
| 296 | Gwalior | GWA | town |  |  | 4233 | 1107 | 263, 267, 275, 294 |  |
| 297 | Srinagar | KSH | town |  |  | 4141 | 929 | 135, 146, 152, 264, 265 |  |
| 298 | Thatta | SND | town | port |  | 4045 | 1140 | 119, 137, 265, 276, 295 |  |
| 299 | Charaideo | AHO | town |  |  | 4540 | 1089 | 153, 161, 178, 194, 250, 269, 302 |  |
| 300 | Kathmandu | NEP | town |  |  | 4362 | 1073 | 154, 266, 267, 268, 302 |  |
| 301 | Garha | GON | town |  |  | 4276 | 1176 | 266, 272, 273, 275, 278, 279 |  |
| 302 | Kamatapur | KMT | town |  |  | 4444 | 1105 | 153, 154, 268, 269, 299, 300 |  |
| 303 | Soba | ALW | town |  |  | 3390 | 1348 | 107, 305, 306, 318, 329 |  |
| 304 | Debre Berhan | ETH | town |  |  | 3525 | 1479 | 306, 307, 308, 318 |  |
| 305 | Aksum | ETH | town |  |  | 3507 | 1379 | 303, 306 |  |
| 306 | Lalibela | ETH | town |  |  | 3514 | 1426 | 303, 304, 305, 308 |  |
| 307 | Harar | ADA | town |  |  | 3575 | 1487 | 304, 308, 309 |  |
| 308 | Zeila | ADA | town | port |  | 3598 | 1446 | 304, 306, 307 | 115 |
| 309 | Mogadishu | AJU | town | port |  | 3638 | 1648 | 307, 311, 318 |  |
| 310 | Mombasa | MOM | town | port |  | 3527 | 1783 | 311, 312, 318 |  |
| 311 | Malindi | MLN | town | port |  | 3538 | 1768 | 309, 310 |  |
| 312 | Kilwa | KIL | town | port |  | 3521 | 1896 | 310, 313, 315, 318 |  |
| 313 | Sofala | KIL | town | port |  | 3426 | 2148 | 312, 314, 315 |  |
| 314 | Great Zimbabwe | ZIM | town |  |  | 3353 | 2150 | 313, 315, 317 |  |
| 315 | Zvongombe | ZIM | town |  |  | 3363 | 2061 | 312, 313, 314, 317, 318 |  |
| 316 | Mbanza Kongo | KON | town |  |  | 3037 | 1836 | 317, 332 |  |
| 317 | Kabasa | KON | town |  |  | 3067 | 1902 | 314, 315, 316, 318 |  |
| 318 | Mubende | KIT | town |  |  | 3370 | 1683 | 303, 304, 309, 310, 312, 315, 317, 319, 329 |  |
| 319 | Ngazargamu | KNB | town |  |  | 3007 | 1402 | 318, 320, 329, 330, 332 |  |
| 320 | Kano | HAU | town |  |  | 2927 | 1427 | 319, 321, 327, 328, 330 |  |
| 321 | Gao | SON | town |  |  | 2764 | 1331 | 320, 322, 325, 328, 330 |  |
| 322 | Timbuktu | TUA | town |  |  | 2707 | 1319 | 321, 324 |  |
| 323 | Niani | MAL | town |  |  | 2601 | 1440 | 324, 326, 331 |  |
| 324 | Djenné | MAL | town |  |  | 2676 | 1384 | 322, 323, 325, 326 |  |
| 325 | Ouagadougou | MSI | town |  |  | 2734 | 1418 | 321, 324, 328, 331 |  |
| 326 | Linguère | JOL | town |  |  | 2475 | 1350 | 323, 324 |  |
| 327 | Benin | EDO | town |  |  | 2871 | 1554 | 320, 328, 332 |  |
| 328 | Oyo-Ile | OYO | town |  |  | 2845 | 1494 | 320, 321, 325, 327, 331 |  |
| 329 | Ain Farah | DAR | town |  |  | 3216 | 1359 | 303, 318, 319 |  |
| 330 | Agadez | AIR | town |  |  | 2917 | 1315 | 319, 320, 321 |  |
| 331 | Bono Manso | BON | town |  |  | 2727 | 1520 | 323, 325, 328 |  |
| 332 | Loango | LOA | town | port |  | 2991 | 1798 | 316, 319, 327 |  |
| 333 | Tenochtitlan | AZT | city |  |  | 880 | 1260 | 335, 336, 338, 340 |  |
| 334 | Tochtepec | AZT | town |  |  | 932 | 1290 | 335, 339, 342, 343 |  |
| 335 | Tlaxcala | TLX | town |  |  | 896 | 1262 | 333, 334, 339, 340 |  |
| 336 | Tzintzuntzan | PUR | town |  |  | 834 | 1255 | 333, 337, 338, 340 |  |
| 337 | Zacatecas | ZCT | town |  |  | 829 | 1184 | 336, 340, 367 |  |
| 338 | Tututepec | MIX | town |  |  | 898 | 1332 | 333, 336, 339 |  |
| 339 | Zaachila | ZAP | town |  |  | 916 | 1315 | 334, 335, 338, 342 |  |
| 340 | Tamuín | HUA | town |  |  | 897 | 1202 | 333, 335, 336, 337, 366, 367 |  |
| 341 | Mayapan | MAY | town |  |  | 1068 | 1233 | 343 |  |
| 342 | Q'umarkaj | QUI | town |  |  | 1017 | 1359 | 334, 339, 343, 344 |  |
| 343 | Nojpetén | ITZ | town |  |  | 1047 | 1316 | 334, 341, 342, 344 |  |
| 344 | Cuzcatlán | PIP | town |  |  | 1051 | 1388 | 342, 343, 345 |  |
| 345 | Bacatá | MUI | town |  |  | 1329 | 1590 | 344, 346, 355 |  |
| 346 | Hunza | MUI | town |  |  | 1344 | 1572 | 345, 359 |  |
| 347 | Cusco | INC | city |  |  | 1382 | 1999 | 348, 349 |  |
| 348 | Vilcashuamán | INC | town |  |  | 1344 | 2002 | 347, 349, 354 |  |
| 349 | Hatuncolla | COA | town |  |  | 1421 | 2046 | 347, 348, 350 |  |
| 350 | Potosí | CRC | town |  |  | 1515 | 2135 | 349, 357, 360 |  |
| 351 | Chan Chan | CHM | town | port |  | 1242 | 1876 | 352, 354 |  |
| 352 | Lambayeque | CHM | town | port |  | 1221 | 1845 | 351, 353, 356 |  |
| 353 | Tumbes | CHM | town | port |  | 1205 | 1776 | 352, 356 |  |
| 354 | Chincha | CHI | town | port |  | 1302 | 1996 | 348, 351 |  |
| 355 | Quito | QTO | town |  |  | 1242 | 1700 | 345, 356 |  |
| 356 | Tomebamba | CNR | town |  |  | 1233 | 1761 | 352, 353, 355 |  |
| 357 | Copiapó | DIA | town |  |  | 1456 | 2310 | 350, 358, 360 |  |
| 358 | Arauco | MAP | town | port |  | 1458 | 2533 | 357 |  |
| 359 | Guanabara | TUP | town | port |  | 1949 | 2207 | 346, 360 |  |
| 360 | Lambaré | GUA | town |  |  | 1686 | 2264 | 350, 357, 359 |  |
| 361 | Jaragua | TAI | town | port |  | 1388 | 1281 |  | 362 |
| 362 | Baracoa | TAI | town | port |  | 1348 | 1241 |  | 361 |
| 363 | Onondaga | IRO | town |  |  | 1439 | 729 | 364 |  |
| 364 | Werowocomoco | POW | town |  |  | 1389 | 855 | 363, 365 |  |
| 365 | Coosa | COS | town |  |  | 1224 | 918 | 364, 366, 368 |  |
| 366 | Natchez | NAT | town |  |  | 1086 | 986 | 340, 365, 367 |  |
| 367 | Pecos | PUE | town |  |  | 853 | 896 | 337, 340, 366 |  |
| 368 | Mound Key | CAL | town | port |  | 1238 | 1101 | 365 |  |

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

## Route bends

A route is drawn straight, and the script bends it by itself only where the straight line would leave its
countries' land. List a route here to bend it through points of your own. *All columns are data.* Points are x,y
in map units, in order from the lower-numbered settlement; the route's length (and so its marching time) follows
the bend.

| Route | Through | Why |
|---|---|---|

## Mountains

Decoration only — mountains have no rules effect outside the passes. Apex positions (x,y in map units);
`node tools/map.js scenarios/world-1440 mountains` moves any that touch something else.

```
```

## Overview

<!-- generated:overview -->
**Cities (20K):** 11, 15, 27, 32, 33, 39, 41, 43, 44, 45, 48, 49, 50, 52, 57, 59, 65, 67, 70, 76, 80, 84, 94, 97, 100, 103, 105, 109, 111, 120, 121, 127, 128, 131, 132, 155, 156, 157, 158, 159, 160, 161, 162, 167, 217, 223, 235, 242, 257, 263, 264, 266, 268, 276, 279, 283, 333, 347 — all other settlements are towns (10K).

**HRE settlements (17):** 27, 28, 31, 44, 57–69 — held by 15 of the 168 countries.

**Ports (102):** 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 20, 23, 24, 25, 28, 29, 30, 33, 39, 40, 41, 42, 45, 47, 48, 52, 53, 54, 55, 56, 57, 82, 84, 88, 91, 99, 103, 104, 106, 110, 115, 118, 119, 122, 157, 165, 166, 167, 175, 176, 187, 188, 191, 204, 205, 209, 225, 229, 231, 233, 234, 237, 238, 239, 244, 253, 255, 256, 258, 260, 261, 262, 270, 271, 277, 282, 288, 289, 290, 291, 292, 293, 298, 308, 309, 310, 311, 312, 313, 332, 351, 352, 353, 354, 358, 359, 361, 362, 368 — on the coast; grow +0.5% more (RULES.md §2).

**On a river (121):** 7, 9, 10, 11, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 35, 36, 38, 41, 42, 43, 44, 45, 46, 48, 51, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 70, 71, 72, 73, 74, 75, 76, 79, 86, 92, 99, 105, 106, 107, 111, 121, 122, 123, 143, 144, 145, 153, 154, 156, 158, 159, 160, 162, 164, 171, 178, 179, 184, 185, 189, 194, 195, 197, 198, 199, 201, 210, 211, 212, 213, 240, 246, 247, 248, 250, 251, 265, 266, 267, 268, 269, 270, 271, 298, 299, 302, 303, 315, 316, 321, 322, 323, 324, 326, 327, 328, 345, 346, 366, 367 — within 24px of a river on the map; grow +0.5% more (RULES.md §2).

**Routes crossing a river (218):** 7-8, 7-10, 7-97, 9-10, 10-70, 10-73, 15-16, 15-24, 16-17, 16-18, 17-19, 17-21, 17-26, 18-19, 18-25, 18-29, 19-20, 19-25, 19-39, 20-30, 21-30, 21-31, 22-62, 23-24, 26-62, 27-28, 27-59, 27-62, 28-56, 28-59, 30-31, 31-44, 31-48, 32-33, 32-34, 32-35, 32-36, 32-38, 32-40, 32-43, 33-43, 35-42, 36-38, 37-42, 38-40, 41-42, 44-48, 45-51, 46-51, 56-59, 57-58, 57-59, 57-63, 58-60, 58-71, 59-62, 60-66, 60-71, 61-65, 61-70, 61-71, 62-63, 62-64, 63-64, 64-66, 64-68, 65-66, 65-69, 66-68, 67-69, 67-70, 67-76, 70-72, 70-76, 72-77, 72-86, 73-97, 74-75, 74-94, 74-97, 75-86, 75-94, 75-99, 76-77, 76-79, 78-79, 79-81, 79-83, 80-85, 81-85, 92-111, 94-96, 94-97, 94-99, 95-96, 95-99, 95-143, 95-144, 99-144, 105-107, 105-108, 107-303, 109-121, 109-123, 111-123, 121-122, 121-123, 121-124, 122-124, 122-131, 122-132, 125-144, 135-265, 135-297, 137-265, 138-145, 142-145, 143-144, 143-145, 144-145, 146-297, 152-297, 153-299, 153-302, 156-158, 156-186, 156-197, 159-184, 159-215, 160-213, 161-178, 161-194, 161-299, 162-201, 164-189, 169-210, 169-249, 170-171, 170-210, 172-195, 172-212, 173-195, 178-179, 178-182, 178-212, 178-299, 179-195, 179-212, 183-202, 184-213, 184-214, 185-186, 186-189, 189-201, 194-210, 194-249, 194-250, 194-299, 197-199, 198-199, 198-215, 202-211, 212-213, 237-241, 238-240, 238-241, 239-240, 241-247, 242-247, 243-247, 245-246, 245-248, 246-247, 246-249, 248-249, 248-251, 249-250, 251-254, 265-298, 266-267, 266-268, 266-272, 266-301, 267-300, 268-269, 268-271, 269-271, 269-302, 276-298, 295-298, 299-302, 303-318, 303-329, 304-318, 309-318, 312-313, 312-315, 314-317, 315-317, 315-318, 316-332, 317-318, 320-327, 320-328, 321-325, 321-328, 322-324, 323-326, 324-326, 327-332, 337-367, 340-366, 340-367, 344-345, 345-355, 346-359, 359-360, 365-366 — +1 month to march for each crossing (RULES.md §8).

**Marching** at 101 map units a year, +1 month per river crossing, +2 per leg to or from a pass: a route takes 0.16–10.01 years (median 0.68); through a pass 0.52–0.99.

| Pop | Countries |
|---|---|
| 710K | 1: MNG Ming |
| 100K | 2: MAM Mamluk Sultanate · JPN Ashikaga Japan |
| 90K | 1: FRA France |
| 80K | 3: CAS Castile · OTT Ottoman Empire · VIJ Vijayanagara |
| 70K | 3: ENG England · QAR Qara Qoyunlu · TIM Timurid Empire |
| 60K | 3: ARA Aragon · FRS Fars · JOS Joseon |
| 50K | 5: HUN Hungary · TRX Transoxiana · DEL Delhi Sultanate · BEN Bengal Sultanate · BAH Bahmani Sultanate |
| 40K | 6: BUR Burgundy · VEN Venice · POL Poland · MOS Muscovy · DVT Đại Việt · AYU Ayutthaya |
| 30K | 18: DEN Denmark · POR Portugal · PAP Papal States · NAP Naples · BOH Bohemia · LIT Lithuania · NOV Novgorod · GHO Great Horde · MRC Morocco · TUN Tunis · MOG Moghulistan · MJP Majapahit · JAU Jaunpur · GUJ Gujarat Sultanate · ETH Ethiopia · AZT Triple Alliance · INC Inca · CHM Chimor |
| 20K | 34: NOR Norway · SWE Sweden · LIV Livonian Order · TEU Teutonic Order · GRA Granada · MIL Milan · GEN Genoa · FLO Florence · LUB Lübeck · COL Cologne · AUS Austria · BYZ Byzantium · AQQ Aq Qoyunlu · HEJ Sharifate of Mecca · YEM Tahirid Yemen · OMN Imamate of Oman · OIR Oirats · TIB Tibet · OUC Ōuchi · CHA Champa · KHM Khmer Empire · LXA Lan Xang · AVA Ava · MMO Möng Mao · HAN Hanthawaddy · ORI Gajapati Orissa · MLW Malwa · ADA Adal · KIL Kilwa · ZIM Zimbabwe · KON Kongo · MAL Mali · MUI Muisca · TAI Taíno |
| 10K | 92: SCO Scotland · BRI Brittany · ANJ Anjou · SAV Savoy · BRA Brandenburg · SAX Saxony · TRI Trier · MAI Mainz · PAL Palatinate · BMU Bavaria · SWI Swiss Confederacy · STY Inner Austria · WAL Wallachia · MOL Moldavia · KAR Karaman · TRE Trebizond · TLE Tlemcen · ZAY Zaydi Imamate · HOR Hormuz · GEO Georgia · SHI Shirvan · UZB Uzbek Khanate · SIB Khanate of Sibir · KAZ Khanate of Kazan · NYU Northern Yuan · KDL Kara Del · JIA Jianzhou Jurchens · SHM Shimazu · LNA Lan Na · ARK Arakan · MLC Malacca · SAM Samudera Pasai · SUN Sunda · BRN Brunei · TON Tondo · LUW Luwu · KHA Khandesh · CLT Calicut · VND Venad · KOT Kotte · JAF Jaffna · MEW Mewar · MAR Marwar · GWA Gwalior · KSH Kashmir · SND Sindh · AHO Ahom · NEP Nepal · GON Gondwana · KMT Kamata · ALW Alodia · AJU Ajuran · MOM Mombasa · MLN Malindi · KIT Kitara · KNB Kanem-Bornu · HAU Kano · SON Songhai · TUA Timbuktu · MSI Mossi · JOL Jolof · EDO Benin · OYO Oyo · DAR Darfur · AIR Aïr · BON Bono · LOA Loango · TLX Tlaxcala · PUR Purépecha · ZCT Zacatecos · MIX Tututepec · ZAP Zaachila · HUA Huastec · MAY Mayapan · QUI K'iche' · ITZ Itza · PIP Cuzcatlan · COA Colla · CRC Charka · CHI Chincha · QTO Quito · CNR Cañari · DIA Diaguita · MAP Mapuche · TUP Tupinambá · GUA Guaraní · IRO Haudenosaunee · POW Powhatan · COS Coosa · NAT Natchez · PUE Pueblo · CAL Calusa |

**Sailing:** 2 months to a neighbouring sea zone (RULES.md §8); the furthest apart, Gulf of Riga and Eastern Black Sea, are 17 hops (34 months).

**Naval powers:** 56 countries, 740 ships. Crossing a strait needs 10 ships (10 × x) in the sea zone the strait lies in (RULES.md §8), so at the start a country can only cross the straits of its own ports' zones; for any other it must first sail 10 ships there. A voyage by sea lane, to a port up to three zones off, needs 10 at each end, and no enemy fleet at sea on the way.

| Country | Ports held | Home zones | Ships | Can cross straits? |
|---|---|---|---|---|
| VEN Venice | 45, 47 | Adriatic Sea, Levantine Sea | 60 | no — no strait in its zones |
| GEN Genoa | 48 | Ligurian Sea | 40 | yes: 48-55 |
| CAS Castile | 33 | Gulf of Cádiz | 35 | yes: 33-100 |
| ARA Aragon | 39, 40, 54, 55 | Western Mediterranean, Tyrrhenian Sea | 35 | yes: 52-54 |
| QAR Qara Qoyunlu | 122 | Persian Gulf | 35 | no — no strait in its zones |
| ENG England | 11, 13, 23, 24, 25 | North Sea, English Channel, Irish Sea, Bay of Biscay | 25 | yes: 11-23, 12-13 |
| BUR Burgundy | 28 | North Sea | 25 | yes: 11-23 |
| BAH Bahmani Sultanate | 282 | Arabian Sea | 25 | yes: 115-308 |
| DEN Denmark | 5, 6, 56 | Kattegat, Belt Sea | 20 | yes: 5-6 |
| POR Portugal | 41, 42 | Atlantic | 20 | no — no strait in its zones |
| LUB Lübeck | 57 | Belt Sea | 20 | no — no strait in its zones |
| OTT Ottoman Empire | 82, 88 | Aegean Sea | 20 | yes: 47-88 |
| MAM Mamluk Sultanate | 106, 110 | Levantine Sea | 20 | no — no strait in its zones |
| JPN Ashikaga Japan | 225, 229, 231 | Western Pacific, Sea of Japan | 20 | yes: 219-233 |
| MNG Ming | 157, 165, 166, 167, 175, 176, 187, 188, 191, 204, 205, 209 | East China Sea, Yellow Sea, South China Sea | 15 | yes: 166-261, 204-205, 255-260 |
| GUJ Gujarat Sultanate | 277 | Arabian Sea | 15 | yes: 115-308 |
| NOR Norway | 1, 2 | North Sea, Skagerrak | 10 | **exactly**: 11-23 |
| SWE Sweden | 3, 4 | Northern Baltic | 10 | no — no strait in its zones |
| TEU Teutonic Order | 9, 10 | Baltic Sea | 10 | no — no strait in its zones |
| FRA France | 20 | Western Mediterranean | 10 | no — no strait in its zones |
| NAP Naples | 52, 53 | Tyrrhenian Sea, Adriatic Sea | 10 | **exactly**: 52-54 |
| BYZ Byzantium | 84 | Western Black Sea | 10 | no — no strait in its zones |
| TUN Tunis | 103, 104 | Tyrrhenian Sea, Strait of Sicily | 10 | **exactly**: 52-54 |
| YEM Tahirid Yemen | 115 | Arabian Sea | 10 | **exactly**: 115-308 |
| OMN Imamate of Oman | 118 | Arabian Sea | 10 | **exactly**: 115-308 |
| HOR Hormuz | 119 | Persian Gulf | 10 | no — no strait in its zones |
| OUC Ōuchi | 233 | East China Sea | 10 | no — no strait in its zones |
| DVT Đại Việt | 237 | South China Sea | 10 | **exactly**: 166-261, 204-205, 255-260 |
| CHA Champa | 238, 239 | South China Sea | 10 | **exactly**: 166-261, 204-205, 255-260 |
| AYU Ayutthaya | 244 | South China Sea | 10 | **exactly**: 166-261, 204-205, 255-260 |
| HAN Hanthawaddy | 253 | Bay of Bengal | 10 | **exactly**: 255-256, 286-293 |
| MLC Malacca | 255 | Bay of Bengal | 10 | **exactly**: 255-256, 286-293 |
| MJP Majapahit | 258 | South China Sea | 10 | **exactly**: 166-261, 204-205, 255-260 |
| BEN Bengal Sultanate | 270, 271 | Bay of Bengal | 10 | **exactly**: 255-256, 286-293 |
| VIJ Vijayanagara | 288, 289 | Arabian Sea | 10 | **exactly**: 115-308 |
| CLT Calicut | 290 | Arabian Sea | 10 | **exactly**: 115-308 |
| ADA Adal | 308 | Arabian Sea | 10 | **exactly**: 115-308 |
| KIL Kilwa | 312, 313 | Indian Ocean | 10 | no — no strait in its zones |
| LIV Livonian Order | 7, 8 | Gulf of Riga, Gulf of Finland | 5 | no — no strait in its zones |
| SCO Scotland | 14 | North Sea | 5 | no — too few ships for 11-23 |
| BRI Brittany | 29 | Bay of Biscay | 5 | no — no strait in its zones |
| ANJ Anjou | 30 | Western Mediterranean | 5 | no — no strait in its zones |
| TRE Trebizond | 91 | Eastern Black Sea | 5 | no — no strait in its zones |
| SHM Shimazu | 234 | East China Sea | 5 | no — no strait in its zones |
| SAM Samudera Pasai | 256 | Bay of Bengal | 5 | no — too few ships for 255-256, 286-293 |
| BRN Brunei | 260 | South China Sea | 5 | no — too few ships for 166-261, 204-205, 255-260 |
| TON Tondo | 261 | South China Sea | 5 | no — too few ships for 166-261, 204-205, 255-260 |
| LUW Luwu | 262 | Banda Sea | 5 | no — no strait in its zones |
| VND Venad | 291 | Arabian Sea | 5 | no — too few ships for 115-308 |
| KOT Kotte | 292 | Indian Ocean | 5 | no — no strait in its zones |
| JAF Jaffna | 293 | Bay of Bengal | 5 | no — too few ships for 255-256, 286-293 |
| SND Sindh | 298 | Arabian Sea | 5 | no — too few ships for 115-308 |
| AJU Ajuran | 309 | Indian Ocean | 5 | no — no strait in its zones |
| MOM Mombasa | 310 | Indian Ocean | 5 | no — no strait in its zones |
| MLN Malindi | 311 | Indian Ocean | 5 | no — no strait in its zones |
| LOA Loango | 332 | South Atlantic | 5 | no — no strait in its zones |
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
left out), and the great states the rest of the world made in the age.

| Formable | What it was | Settlements | Count | Needs | Becomes |
|---|---|---|---|---|---|
| **Kalmar Union** | the three northern crowns under one king | 1–6, 56 | 7 | — | Kalmar Union, KAL, #4f7fc0 |
| **Spain** | the crowns of Castile and Aragon and Granada (1512) | 32–40, 43, 54, 55 | 12 | — | Spain, SPA, #f0b030 |
| **Great Britain** | England and Scotland under one crown (1603) | 11, 12, 14 | 3 | — | Great Britain, GBR, #b03040 |
| **Kingdom of France** | the realm whole again: the apanages and the great fiefs under the king | 15–22, 29, 30 | 10 | — | — |
| **Italian League** | the five powers of the Peace of Lodi (1454) | 44–46, 49–53 | 8 | — | — |
| **Danubian Monarchy** | the three crowns Ferdinand of Habsburg gathered in 1526 | 61, 65, 67, 69, 76–79 | 8 | — | Habsburg Monarchy, HAB, #c8b820 |
| **Hanseatic League** | its leading towns, under Lübeck | 7–9, 57, 59 | 5 | — | Hanseatic League, HSL, #a07850 |
| **Crown of Poland** | Poland and Royal Prussia (1466) | 9, 70–72 | 4 | — | — |
| **Polish-Lithuanian Commonwealth** | Poland and Lithuania joined at Lublin (1569) | 7–10, 70–75 | 10 | — | Poland-Lithuania, PLC, #e05aa0 |
| **Tsardom of Russia** | the Russian lands gathered by Moscow (1547) | 94–98 | 5 | — | Russia, RUS, #6fb07a |
| **Rum** | Anatolia whole under the house of Osman (1515) | 87–90 | 4 | — | — |
| **Restored Empire** | the Empire of the Romans as the Palaiologoi dreamt it: Thrace, Macedonia and Greece | 80, 82–84 | 4 | — | Eastern Roman Empire, ERE, #7a5c9e |
| **The Maghreb** | North Africa from the Atlantic to Tripoli, as the Almohads held it | 100–104 | 5 | — | Maghreb, MGH, #c89050 |
| **Electoral Rhine** | the four electors on the Rhine: Cologne, Mainz, Trier and the Palatine | 59, 62–64 | 4 | — | — |
| **Germany** | the German lands of the Empire as one realm | 56–60, 62–64, 66 | 9 | — | Germany, GER, #6e7f99 |
| **Kaiserreich** | the Empire made one realm under a hereditary Kaiser — what Maximilian's reforms reached for and never won | 27, 28, 31, 57–69 | 16 | Cologne, Mainz and 8 in all; the Emperor, authority 75 | Kaiserreich, KSR, #8a6d1f |
| **Iberian Union** | Spain and Portugal under one king (1580) | 32–43, 54, 55 | 14 | — | Iberian Union, IBR, #b9862a |
| **Kingdom of Italy** | the peninsula and its islands as one realm, the dream of the age's Italians | 31, 44–46, 48–55 | 12 | — | Italy, ITA, #4e9a7a |
| **Swedish Empire** | the Baltic dominion of the Vasas (1561–1648): Finland, Livonia and Estonia, Pomerania | 3, 4, 7, 8 | 4 | — | Swedish Empire, SVE, #2f5f9f |
| **Tawantinsuyu** | the four quarters of the Inca, from Quito to the Maule (1530) | 347–357 | 11 | — | — |
| **Anahuac** | the Valley of Mexico and the lands around it — Tlaxcala and the Purépecha too, who never bowed | 333–336, 338–340 | 7 | — | Mexico, MEX, #77a09a |
| **Hindustan** | the Mughal empire at Akbar's death (1605): the Indus, the Ganges and Rajputana | 135, 263–269, 271, 274–276, 278, 294–298, 301 | 19 | — | Mughal Empire, MUG, #649e5e |
| **Iran** | the Safavid shahs' realm (1510), from Tabriz to Herat | 120, 121, 124, 126, 127, 130–134, 140 | 11 | — | Safavid Persia, SAF, #2f877f |
| **Japan** | the islands under one ruler, as Hideyoshi made them (1590) | 223–234 | 12 | — | Tokugawa Shogunate, TKG, #d07a82 |
| **Toungoo Empire** | Bayinnaung's empire (1565): Burma, the Shan hills, Lan Na, Lan Xang and Siam | 242, 245–253 | 10 | — | Toungoo Empire, TGU, #a8985a |
| **Songhai Empire** | the Niger bend under the Askias (1500): Gao, Timbuktu, Djenné and the road to Aïr | 321, 322, 324, 330 | 4 | — | Songhai Empire, SGH, #c0b850 |

## Sea zones

63 zones, split by the dashed lines in the sea. A fleet operates in one zone at a time (RULES.md §7). A port
belongs to the zone its coast faces; crossing a strait needs 10 ships in the zone the strait lies in (RULES.md
§8). *Zone, X and Y are data — X, Y is where the name is drawn, and the zone it names is the one around that
point; the other columns are generated from the map.*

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
| Gulf of Cádiz | 2640 | 873 | 33 | 33-100 | Alboran Sea, Atlantic |
| Alboran Sea | 2711 | 886 | — | — | Gulf of Cádiz, Western Mediterranean |
| Western Mediterranean | 2858 | 807 | 20, 30, 39, 40 | — | Alboran Sea, Ligurian Sea, Tyrrhenian Sea |
| Ligurian Sea | 2936 | 716 | 48 | 48-55 | Western Mediterranean, Tyrrhenian Sea |
| Tyrrhenian Sea | 3002 | 796 | 52, 54, 55, 103 | 52-54 | Western Mediterranean, Ligurian Sea, Strait of Sicily, Ionian Sea |
| Strait of Sicily | 3002 | 897 | 104 | — | Tyrrhenian Sea, Ionian Sea |
| Ionian Sea | 3110 | 852 | — | — | Tyrrhenian Sea, Strait of Sicily, Adriatic Sea, Aegean Sea, Levantine Sea |
| Adriatic Sea | 3054 | 729 | 45, 53 | — | Ionian Sea |
| Aegean Sea | 3226 | 823 | 82, 88 | 47-88 | Ionian Sea, Levantine Sea, Sea of Marmara |
| Levantine Sea | 3322 | 931 | 47, 106, 110 | — | Ionian Sea, Aegean Sea |
| Sea of Marmara | 3281 | 780 | — | 84-87 | Aegean Sea, Western Black Sea |
| Western Black Sea | 3317 | 718 | 84 | — | Sea of Marmara, Eastern Black Sea |
| Eastern Black Sea | 3433 | 734 | 91 | — | Western Black Sea |
| Sea of Azov | 3422 | 656 | 99 | — | — |
| Atlantic | 2430 | 1134 | 41, 42 | — | North Atlantic, Gulf of Cádiz, Mid-Atlantic Ocean |
| South Atlantic | 2580 | 2257 | 332 | — | Mid-Atlantic Ocean, South Atlantic Ocean, Indian Ocean |
| North Atlantic Ocean | 2279 | 576 | — | — | North Atlantic, Mid-Atlantic Ocean, Western North Atlantic |
| Mid-Atlantic Ocean | 2242 | 1134 | — | — | Atlantic, South Atlantic, North Atlantic Ocean, South Atlantic Ocean, Sargasso Sea |
| South Atlantic Ocean | 2329 | 2144 | — | — | South Atlantic, Mid-Atlantic Ocean, Western South Atlantic |
| Western North Atlantic | 2008 | 641 | — | — | North Atlantic Ocean, Sargasso Sea, Labrador Sea |
| Sargasso Sea | 1651 | 1066 | — | — | Mid-Atlantic Ocean, Western North Atlantic, Western South Atlantic, Caribbean Sea, Gulf of Mexico |
| Western South Atlantic | 2016 | 2257 | 359 | — | South Atlantic Ocean, Sargasso Sea, Eastern Pacific |
| Caribbean Sea | 1327 | 1359 | 361, 362 | 361-362 | Sargasso Sea, Gulf of Mexico |
| Gulf of Mexico | 1077 | 1134 | 368 | — | Sargasso Sea, Caribbean Sea |
| Labrador Sea | 1925 | 334 | — | — | Western North Atlantic, Hudson Bay, Arctic Ocean |
| Hudson Bay | 1453 | 365 | — | — | Labrador Sea, Arctic Ocean |
| Arctic Ocean | 1176 | 59 | — | — | Labrador Sea, Hudson Bay, Eastern Bering Sea |
| Barents Sea | 3386 | 112 | — | — | Norwegian Sea, White Sea, Siberian Sea |
| Siberian Sea | 4609 | 59 | — | — | Barents Sea, Bering Sea |
| Bering Sea | 5646 | 406 | — | — | Siberian Sea, Western Pacific |
| Eastern Bering Sea | 121 | 365 | — | — | Arctic Ocean, Eastern Pacific |
| Western Pacific | 5616 | 1247 | 225, 231 | — | Bering Sea, Sea of Okhotsk, Sea of Japan, East China Sea, South China Sea, Celebes Sea, Banda Sea, Indian Ocean |
| Eastern Pacific | 632 | 1696 | 351, 352, 353, 354, 358 | — | Western South Atlantic, Eastern Bering Sea, Gulf of California |
| Gulf of California | 694 | 1089 | — | — | Eastern Pacific |
| Sea of Okhotsk | 5227 | 468 | — | — | Western Pacific, Sea of Japan |
| Sea of Japan | 5190 | 796 | 229 | 219-233 | Western Pacific, Sea of Okhotsk, East China Sea |
| East China Sea | 5104 | 1044 | 157, 165, 187, 188, 233, 234 | — | Western Pacific, Sea of Japan, Yellow Sea, South China Sea |
| Yellow Sea | 5021 | 897 | 175, 176, 209 | — | East China Sea |
| South China Sea | 4937 | 1427 | 166, 167, 191, 204, 205, 237, 238, 239, 244, 258, 260, 261 | 166-261, 204-205, 255-260 | Western Pacific, East China Sea, Celebes Sea, Java Sea, Bay of Bengal |
| Celebes Sea | 5114 | 1628 | — | — | Western Pacific, South China Sea, Java Sea |
| Java Sea | 4909 | 1808 | — | 257-262, 258-259 | South China Sea, Celebes Sea, Banda Sea, Indian Ocean |
| Banda Sea | 5218 | 1808 | 262 | — | Western Pacific, Java Sea, Indian Ocean |
| Bay of Bengal | 4450 | 1359 | 253, 255, 256, 270, 271, 293 | 255-256, 286-293 | South China Sea, Indian Ocean |
| Indian Ocean | 4191 | 2144 | 292, 309, 310, 311, 312, 313 | — | South Atlantic, Western Pacific, Java Sea, Banda Sea, Bay of Bengal, Arabian Sea |
| Arabian Sea | 3971 | 1359 | 115, 118, 277, 282, 288, 289, 290, 291, 298, 308 | 115-308 | Indian Ocean, Persian Gulf, Red Sea |
| Persian Gulf | 3723 | 1089 | 119, 122 | — | Arabian Sea |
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

## The situation in 1440

The game opens in the middle of thirteen wars, with the alliances of 1440 already signed and some countries already others'
subjects: Europe Compact's, less those of the states left out, and the rest of the world's. They count exactly as if declared and
signed in play (RULES.md §10): the sides below are at war from the first day, the agreements are in force, and every warmonger score
still starts at 0. War score in these wars counts populations as they were at the start. Allies are **not** in these wars unless
listed — a military alliance only calls an ally into wars declared from now on.

### Wars

| War | Attacking side | Defending side | What happened |
|---|---|---|---|
| **Hundred Years' War** (since 1337) | ENG England | FRA France | England held Normandy and Guyenne; Paris had been French again since 1436. Normandy fell in 1450, Bordeaux in 1453. |
| **Dutch–Hanseatic War** (since 1438) | LUB Lübeck | BUR Burgundy | The Wendish towns of the Hansa fought Holland's ships out of the Baltic trade; peace at Copenhagen in 1441. |
| **Wars in Lombardy** (since 1438) | MIL Milan | VEN Venice, FLO Florence, PAP Papal States | The Visconti against Venice and her allies for the Lombard plain — Anghiari was fought in 1440; peace at Cremona in 1441. |
| **War of the Neapolitan Succession** (since 1435) | ARA Aragon | NAP Naples, GEN Genoa | Alfonso V of Aragon against René of Anjou for Naples, with Genoa on René's side; Alfonso took the city in 1442. |
| **Ottoman–Hungarian war** (since 1437) | OTT Ottoman Empire | HUN Hungary | Murad II had taken Smederevo in 1439 and besieged Belgrade in 1440. Varna, 1444 — where Władysław III fought as king of Hungary: Poland stays out, Hungary's military ally. |
| **Kazan's war on Moscow** (since 1439) | KAZ Khanate of Kazan | MOS Muscovy | Ulugh Muhammad, who had founded the khanate of Kazan, besieged Moscow in 1439; in 1445 he took Vasily II prisoner at Suzdal. |
| **Oirat raids** (1440) | OIR Oirats | MNG Ming | Toghon's Oirats ruled the steppe from Hami to Manchuria; his son Esen captured the Zhengtong Emperor at Tumu in 1449 and rode to the walls of Beijing. |
| **Luchuan–Pingmian campaigns** (since 1436) | MNG Ming | MMO Möng Mao | Si Renfa of Möng Mao rose against Ming; three campaigns of a hundred thousand men each, 1441–49, and the Shan never quite beaten. |
| **Mewar–Malwa war** (since 1437) | MEW Mewar | MLW Malwa | Rana Kumbha beat Mahmud Khalji and raised a tower of victory at Chittor; Malwa came back again and again. |
| **Vijayanagara–Bahmani wars** (since 1350) | VIJ Vijayanagara | BAH Bahmani Sultanate | A century of wars for the Raichur Doab; Deva Raya II struck again in 1443. |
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
| Military alliance | ANJ Anjou – NAP Naples | René is duke of Anjou, count of Provence — and king of Naples. |
| Military alliance | VEN Venice – FLO Florence | The league against the Visconti. |
| Defensive alliance | FRA France – SCO Scotland | The Auld Alliance (1295). |
| Defensive alliance | FRA France – CAS Castile | The Franco-Castilian alliance of the Trastámaras. |
| Defensive alliance | ENG England – POR Portugal | The Treaty of Windsor (1386). |
| Non-aggression pact, 5 years left | TEU Teutonic Order – POL Poland | The Peace of Brest (1435). |
| Non-aggression pact, 7 years left | ENG England – SCO Scotland | The truce of 1438. |
| Non-aggression pact, 3 years left | CAS Castile – GRA Granada | The truce of 1439. |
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
| NAP Naples | 10 | René's galleys. |
| SWE Sweden | 10 | Few ships of its own under the Union. |
| TUN Tunis | 10 | The Hafsid corsairs. |
| LIV Livonian Order | 5 | The ports of Riga and Reval. |
| GHO Great Horde | 0 | No fleet. |
| MNG Ming | 15 | Zheng He's treasure fleets were laid up after 1433 and the sea ban kept the junks at home: a giant's coast with hardly a navy. |
| JPN Ashikaga Japan | 20 | The shogun's lords' ships, and the wakō pirates who raided China and Korea. |
| MAM Mamluk Sultanate | 20 | The galleys that took Cyprus's king prisoner in 1426 and besieged Rhodes in 1440. |
| GUJ Gujarat Sultanate | 15 | Diu's fleet, which beat the Portuguese at Chaul in 1508. |
| CLT Calicut | 10 | The Zamorin's ships of the pepper coast. |
| BEN Bengal Sultanate | 10 | River boats more than sea-going ships. |
| VIJ Vijayanagara | 10 | Its western ports' merchantmen. |
| HOR Hormuz | 10 | The kingdom of the Gulf's trade. |
| OMN Imamate of Oman | 10 | Muscat's ships, the Indian Ocean's later masters. |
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

### Revenue

A country whose treasury saw only part of what its people paid (RULES.md §2, *Tax*): its tax brings in this share. Workshops and the
capital's own money are paid in full.

| Country | Share | Why |
|---|---|---|
| MNG Ming | 0.6 | The land tax was light and fixed by the founder, and collected in kind; much of it was spent where it was raised and never reached Beijing — the Ming state was poor for its size (Ray Huang). |

### Arms

The peoples of the Americas fought without steel, horses or gunpowder, and had no ships for the open sea (RULES.md §5, *Arms*): their
men fight at the share below until they have learnt steel, and they start without horses, cannons or cogs — each learnt only from a
neighbour or an enemy who has it, before any other technology.

| Countries | Fight at | Without | Why |
|---|---|---|---|
| AZT, TLX, PUR, ZCT, MIX, ZAP, HUA, MAY, QUI, ITZ, PIP, MUI, INC, COA, CRC, CHM, CHI, QTO, CNR, DIA | 0.6 | cavalry, cannons, cogs | The empires and kingdoms of Mexico and the Andes: obsidian blades, bronze maces, quilted cotton armour, slings — no match for steel, horses and guns, as Cortés and Pizarro found. |
| MAP, TUP, GUA, TAI, IRO, POW, COS, NAT, PUE, CAL | 0.5 | cavalry, cannons, cogs | The peoples of the forests, plains and islands: stone, wood and bows. |

### No immunity

The peoples of the Americas had never met smallpox, measles or influenza (RULES.md §11, *The Great Dying*): the first time an outsider
takes one of their towns, their towns lose 4% of their people each year for thirty years, whoever holds them. Mexico lost perhaps
nine in ten of its people in the century after 1519.

| Countries | Why |
|---|---|
| AZT, TLX, PUR, ZCT, MIX, ZAP, HUA, MAY, QUI, ITZ, PIP, MUI, INC, COA, CRC, CHM, CHI, QTO, CNR, DIA, MAP, TUP, GUA, TAI, IRO, POW, COS, NAT, PUE, CAL | Every people of the Americas. |

### Walls

The great fortresses of 1440 begin with **Walls** (RULES.md §3 and §6: ×1.8 in defence, a siege twice as long — both worn down by
cannons), as if built in play. Every other settlement begins without.

| Settlements | Why |
|---|---|
| 84 Constantinople | The Theodosian Walls, unbroken for a thousand years until the cannons of 1453. |
| 67 Vienna | The walls that held against Suleiman in 1529. |
| 45 Venice | The lagoon itself: no enemy took the city in a thousand years. |
| 74 Smolensk | Lithuania's fortress on the Dnieper, fought over by Moscow for a century. |
| 43 Granada | The Alhambra: Granada fell only after the ten years' war of 1482–1492. |
| 23 Calais | England's fortress in France, held until 1558. |
| 155 Beijing | The walls of 1419 that Esen's Oirats could not break in 1449. |
| 173 Datong, 208 Xuanfu, 195 Yulin, 209 Shanhaiguan | The garrisons of the Great Wall, the nine frontier commands; Shanhaiguan held until 1644. |
| 280 Daulatabad | Devagiri, the fortress on a rock that was never stormed. |
| 294 Chittor, 296 Gwalior | The great Rajput hill forts. |
| 283 Vijayanagara | Seven rings of walls, as the travellers counted them. |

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
| 105 Cairo | Al-Azhar, of 970. |
| 100 Fez | Al-Qarawiyyin, of 859. |
| 322 Timbuktu | The Sankore mosque's scholars. |
| 128 Samarkand | Ulugh Beg's madrasa and observatory, of 1420. |
| 156 Nanjing | The Guozijian, the empire's college for its officials (Beijing's was the other). |
| 217 Hanseong | The Sungkyunkwan, of 1398. |

### Treasure

The gold the conquistadors came for (RULES.md §6, *Treasure*): whoever takes one of these towns **by force** from the country that
held it in 1440 gets its treasure at once — each time those lords lose it, never in a peace. The silver mines pay their holder their
yield a year from the year they were opened, whoever that is.

| Settlement | Treasure | Silver | From | Why |
|---|---|---|---|---|
| 333 Tenochtitlan | 300,000 | — | — | Moctezuma's treasure, which Cortés took in 1520 and lost on the Noche Triste. |
| 347 Cusco | 300,000 | — | — | The gold of the Coricancha and Atahualpa's ransom, 1533. |
| 345 Bacatá | 100,000 | — | — | The Muisca gold Jiménez de Quesada took in 1537 — the land of El Dorado. |
| 351 Chan Chan | 100,000 | — | — | Chimor's gold, which the Inca carried off to Cusco around 1470. |
| 336 Tzintzuntzan | 50,000 | — | — | The Purépecha's silver and copper, given up to Olid in 1522. |
| 350 Potosí | — | 100,000 | 1545 | The Cerro Rico, found in 1545: for a century the world's greatest silver mine. |
| 337 Zacatecas | — | 50,000 | 1548 | The silver veins found in 1546, worked from 1548. |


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
## Victory

> **Control or vassalize 184 settlements.** Protectorates count as half — unless you demand one become a vassal
> and it agrees.

**End date: 1650.** The game ends when a player reaches 184 — half the map, as on the other maps — or at the start of **1650** —
210 years, about 2 hours 8 minutes of play. At the end date the player with the most settlements wins, counted the same way:
controlled and vassalized settlements count 1, protectorates ½. A tie goes to the larger total population (own settlements and
subjects).

---

## Achievements

This scenario's own achievements, beside the ones every scenario has (docs/design.md, *Achievements*): the great states of the age
outside Europe, and the riches of the Indies. The **Goal** is for `tools/map.js` and the server: clauses joined by `;`, all met by
your country in one game — `as` the countries you may play, `win`, `survive` (still in at the end), `proclaim` a region by its id
(*Special coring*), `hold` settlements all at once, `keep` settlements held at the end, `eliminate` a country (take its last
settlement), `by` a year (everything else done before it begins).

| Achievement | Icon | Goal | Description |
|---|---|---|---|
| Two Empires | 🐴 | `hold 333 347` | Hold Tenochtitlan and Cusco at once — what Spain had done by 1533. |
| Silver Fleet | 🪙 | `keep 350 337` | Hold Potosí and Zacatecas at the end, the silver of the Indies yours. |
| Sapa Inca | 🦙 | `as INC; proclaim tawantinsuyu` | As the Inca, proclaim Tawantinsuyu, the four quarters from Quito to the Maule. |
| One Sun over Anahuac | 🐆 | `as AZT; proclaim anahuac` | As the Triple Alliance, proclaim Anahuac — Tlaxcala and the Purépecha bowing at last. |
| The Great Mughal | 🐘 | `proclaim hindustan` | Proclaim Hindustan, the Indus and the Ganges under one throne, as Akbar ruled them. |
| Shahanshah | 🧶 | `proclaim iran` | Proclaim Iran, the realm Ismail I gathered in ten years. |
| Tenka Fubu | 🏯 | `proclaim japan` | Proclaim Japan, every island under one ruler — Nobunaga's motto, Hideyoshi's work. |
| Conqueror of the Ten Directions | 🐅 | `proclaim toungoo-empire` | Proclaim the Toungoo Empire, Bayinnaung's, from the Shan hills to Ayutthaya. |
| Askia | 🐪 | `as SON; proclaim songhai-empire` | As Songhai, proclaim the Songhai Empire on the Niger bend. |
| Mandate of Heaven | 🐉 | `as OIR NYU JIA MOG KDL; hold 155 156` | As a people of the steppe or the forests, hold Beijing and Nanjing at once — as the Manchus did by 1645. |
| Prester John | 🕯️ | `as ETH; eliminate ADA` | As Ethiopia, take Adal's last town: the realm the West dreamt of, triumphant. |
| Albuquerque's Keys | 🌶️ | `as POR; hold 255 119 290` | As Portugal, hold Malacca, Hormuz and Calicut at once, the keys of the Indian Ocean. |

## Religions

*Each country's faith (RULES.md §2, Religion): every country not listed here is **Catholic** — 35 of them, Europe's. A
faith is the ruler's; a settlement's people have the faith of the country that held it in 1440. Data: `node tools/map.js` reads the
table.*

| Religion | Countries | Why |
|---|---|---|
| Orthodox | BYZ, WAL, MOL, MOS, NOV, TRE, GEO, ETH, ALW | Byzantium and the Romanian principalities, the Russian lands, Trebizond and Georgia. The churches of Ethiopia and Nubia, Miaphysite: of the Orthodox on this map. |
| Hussite | BOH | Utraquist Bohemia between kings, the Compacts of Basel only four years old. |
| Sunni | OTT, KAR, AQQ, GHO, KAZ, SIB, UZB, MOG, TIM, TRX, FRS, SHI, GRA, MRC, TLE, TUN, MAM, HEJ, YEM, HOR, OMN, DEL, JAU, BEN, MLW, GUJ, KHA, BAH, KSH, SND, MLC, SAM, BRN, ADA, AJU, MOM, MLN, KIL, MAL, SON, TUA, KNB, HAU, AIR | The Ottomans and the Turkmen, the Horde's khanates, the Timurids, the Maghreb, Egypt and Arabia. The Ibadi imams of Oman, of neither branch: counted with the Sunni. The sultans of India, most of their people Hindu (below). The new Muslim ports of the Indies. Adal and the Swahili towns. The Sahel's rulers; their peoples mostly kept the old faiths (below). |
| Shia | QAR, ZAY | The Black Sheep Turkmen, and the Zaydi imams of Yemen's highlands. |
| Hindu | VIJ, ORI, CLT, VND, JAF, MEW, MAR, GWA, NEP, GON, KMT, MJP, SUN, CHA | The kingdoms of India and of the Hindu Indies. |
| Buddhist | TIB, KDL, KHM, AYU, LNA, LXA, AVA, MMO, HAN, ARK, KOT, JPN, OUC, SHM | Tibet and Hami, the Theravada kingdoms of Southeast Asia and Lanka, and Japan. |
| Confucian | MNG, JOS, DVT | The courts of China, Korea and Vietnam, Neo-Confucian in their rites and schools. |
| Traditional | OIR, NYU, JIA, AHO, TON, LUW, ZIM, KON, KIT, MSI, JOL, EDO, OYO, DAR, BON, LOA, AZT, TLX, PUR, ZCT, MIX, ZAP, HUA, MAY, QUI, ITZ, PIP, MUI, INC, COA, CRC, CHM, CHI, QTO, CNR, DIA, MAP, TUP, GUA, TAI, IRO, POW, COS, NAT, PUE, CAL | The steppe's shamans and the Jurchens', the Ahom, the old faiths of Africa, and every people of the Americas. |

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
| Catholic | 61 | Breslau, the Silesian city that held out against the Hussites. |
| Hindu | 263, 266–271, 274–282 | India's Hindus under its sultans. |
| Traditional | 320, 321, 323 | The Sahel's farmers, who kept the old faiths under Muslim kings. |

**Lean to the Reformation:** SWE, DEN, NOR, ENG, SCO, LIV, TEU, LUB, BRA, SAX, PAL, SWI, BOH

**Bulwarks of the Church:** PAP, CAS, ARA, POR, FRA, AUS, STY, BMU, POL, LIT, MIL, VEN, GEN, FLO, NAP, SAV, COL, MAI, TRI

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
| ENG | Conqueror | A century of war in France, and Henry VI's council not yet ready to give it up. |
| SCO | Defender | A small kingdom whose wars were to keep England out. |
| FRA | Conqueror | Charles VII's France, with a standing army from 1445, taking its lands back one by one. |
| BUR | Diplomat | Philip the Good, who gathered the Low Countries by marriage, purchase and treaty. |
| BRI | Defender | The dukes of Brittany, keeping out of the war between France and England. |
| ANJ | Diplomat | René of Anjou, a prince of many crowns and few victories. |
| SAV | Diplomat | Its dukes, princes of the Empire and of France, playing one against the other — Amadeus VIII was pope in 1440. |
| CAS | Zealot | The crown of the Reconquista, its eyes on Granada. |
| ARA | Conqueror | Alfonso V, who spent his reign conquering Naples and left Aragon to his queen. |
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
| BOH | Zealot | The Hussite crown, its knights and preachers still armed. |
| BMU | Defender | The Munich dukes, holding their share. |
| AUS | Diplomat | Frederick III, who outlasted his enemies. |
| SWI | Conqueror | The cantons, who beat every army sent against them. |
| STY | Diplomat | Frederick III's own lands, ruled with patience. |
| POL | Diplomat | The Jagiellon kingdom, which grew by union and marriage. |
| LIT | Conqueror | Casimir Jagiellon's Lithuania, still reaching east. |
| HUN | Conqueror | A kingdom at war with the Ottomans and with itself. |
| OTT | Conqueror | Murad II, who took the Balkans back after Ankara and pushed on to Hungary. |
| BYZ | Diplomat | The last of the Romans, living on diplomacy and appeals to the West. |
| WAL | Opportunist | Vlad Dracul, between Hungary and the Sultan. |
| MOL | Defender | A principality defending itself between greater neighbours. |
| KAR | Opportunist | The beylik of Karaman, the Ottomans' rival in Anatolia, ready to strike when they were busy. |
| TRE | Diplomat | The Grand Komnenoi, who lived by marrying their daughters to their neighbours. |
| AQQ | Conqueror | The White Sheep Turkmen, whose Uzun Hasan took Tabriz and Baghdad from the Black Sheep. |
| MOS | Conqueror | Vasily II's Muscovy, which gathered the Russian lands. |
| NOV | Merchant | Lord Novgorod the Great, a republic of the fur trade. |
| GHO | Opportunist | Küchük Muhammad's horde, raiding north and west. |
| MRC | Zealot | The Marinids and their Wattasid viziers, at war with Portugal for Tangier. |
| TLE | Defender | The Zayyanids of Tlemcen, holding on between Fez and Tunis. |
| TUN | Merchant | The Hafsids of Tunis, a power of trade and of the sea. |
| MAM | Defender | The Mamluk sultans, holding Egypt and Syria with a slave-soldier elite that no longer marched far. |
| HEJ | Defender | The sharifs, guardians of the holy cities. |
| YEM | Merchant | The Tahirids of Aden, rich on the Red Sea trade. |
| ZAY | Zealot | The Zaydi imams of the highlands, at war with every lowland dynasty. |
| OMN | Merchant | Muscat's sea trade, the Ibadi imams inland. |
| HOR | Merchant | The emporium of the Gulf. |
| QAR | Conqueror | Jahan Shah, who took Baghdad, Fars and, for a while, Herat. |
| GEO | Defender | A Christian kingdom between Turks and Persians, splitting in three. |
| SHI | Diplomat | The Shirvanshahs, who kept their throne by bowing to each conqueror in turn. |
| TIM | Defender | Shah Rukh in old age, holding Herat and Khorasan while his sons and grandsons ruled the rest; after him, in 1447, the empire fell apart. |
| TRX | Merchant | Ulugh Beg's Samarkand, a city of scholars and the Silk Road, its prince no general. |
| FRS | Opportunist | The princes of Fars and Isfahan, ready to rise when Herat looked weak. |
| UZB | Conqueror | Abu'l-Khayr Khan, who led the Uzbeks south to the Syr Darya. |
| SIB | Defender | The khans of the Irtysh forests. |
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
| TON | Merchant | Tondo's trade with China. |
| LUW | Defender | The oldest kingdom of Sulawesi. |
| DEL | Defender | The Sayyids, who ruled little more than Delhi. |
| JAU | Opportunist | The Sharqi sultans, who marched on Delhi again and again. |
| BEN | Merchant | The Bengal Sultanate, rich on muslin and rice. |
| ORI | Conqueror | Kapilendra Deva, who seized the throne in 1434 and conquered from the Ganges to the Kaveri. |
| MLW | Conqueror | Mahmud Khalji, at war with every neighbour. |
| GUJ | Merchant | The sultans of Gujarat and their port of Diu. |
| KHA | Defender | The Faruqi sultans, a buffer between Malwa and the Deccan. |
| BAH | Zealot | The Bahmani sultans and their holy wars on Vijayanagara. |
| VIJ | Conqueror | Deva Raya II's Vijayanagara, the empire of the south. |
| CLT | Merchant | The Zamorins of Calicut and the pepper trade. |
| VND | Merchant | The pepper and the pearls of Kollam. |
| KOT | Opportunist | Parakramabahu VI, who made Lanka one under Kotte. |
| JAF | Defender | The Tamil kings of the north of Lanka. |
| MEW | Defender | Rana Kumbha of Mewar, builder of thirty-two forts. |
| MAR | Opportunist | Rao Jodha's Rathores, who founded Jodhpur in 1459. |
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
| ZIM | Merchant | Great Zimbabwe's gold trade. |
| KON | Diplomat | The manikongos, who chose to welcome the Portuguese in 1491. |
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
| MUI | Merchant | The Muisca, traders of salt and emeralds — and the gold of the El Dorado tales. |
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
| POW | Opportunist | The Algonquian towns of the Chesapeake. |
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
| AZT Triple Alliance – TLX Tlaxcala | The flower wars. |
| AZT Triple Alliance – PUR Purépecha | The Purépecha's victory over the Triple Alliance in 1478. |
| INC Inca – CHM Chimor | The Inca conquest of Chimor (c. 1470). |
| INC Inca – COA Colla | The Inca conquest of the Collao. |
| POR Portugal – CLT Calicut | Calicut, where da Gama landed in 1498 and Cabral fought in 1500. |

---

## Design notes

*Hand-written. Unlike everything above it is not checked by the script, so re-read it after changing countries
or borders.*

### How the map was made

[data.js](data.js) holds it all: Europe's coasts, rivers and towns imported from Europe 1440 and its sea zones from Europe Compact,
the rest typed by hand — the coast of Asia and Africa spliced into Europe's mainland between Kanin and Cape Juby, the Americas and
the great islands, the Caspian a lake inside the land, the deserts, steppes and forests nobody held drawn as grey land.
`tools/make-base.js` drew map-base.svg from it on a Natural Earth projection, 5 km a map unit; from then on the map is edited by
hand and rebuilt with `tools/map.js` alone.

**China held back.** Ming has a sixth of the world's people and would win most games unchecked. The brakes are 1440's own: a
Defender's character, so it keeps to its borders unless provoked; only 60% of its tax (*Revenue*); fifteen ships, not the rule's 355; walls on the Great Wall's
garrisons; and two wars from the first day, the Oirats in the north and Möng Mao in the south-west.

**The Timurids divided.** The empire of 1440 was Shah Rukh's in name and his family's in fact: Herat and Khorasan his own,
Transoxiana his son Ulugh Beg's, Fars and Isfahan his grandsons'. Played whole, its 180,000 people among one-town neighbours made it
a second giant, gathering them as subjects; here Herat, Samarkand and Shiraz start apart, Herat a Defender. (As Herat's protectorates
they — and the Black Sheep, Shah Rukh's vassals in name — broke free within four months, the moment they armed their men.)

**The Americas apart.** No ship crosses the three ocean zones of the Atlantic before 1492, and then only a country with carracks
(RULES.md §8, *The open ocean*); the Americas have no ships. What a European finds there is the treasure of the first taking of
Tenochtitlan and Cusco and, later, the silver of Potosí and Zacatecas (*Treasure*), peoples who fight without steel, horses or guns
until they learn them from the newcomers (*Arms*), and the epidemics the newcomers bring (*No immunity*).
