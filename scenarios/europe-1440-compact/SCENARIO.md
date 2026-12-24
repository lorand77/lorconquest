# SCENARIO: EUROPE 1440: COMPACT

*Everything here is specific to this map; the general rules are in [RULES.md](../../docs/RULES.md).*

The Europe 1440 map ([scenarios/europe-1440](../europe-1440/SCENARIO.md)) made smaller: the same towns where they really are, but one
for about every 550,000 people — 133 instead of 445 — and 53 states instead of 118, the smallest folded into their neighbours. The
Empire keeps its seven electors, and faith still matters.

This file is the **only** place the map's facts are written down. The map's shapes — one per settlement's land,
plus the rivers and the sea zone dividers — are in [map-base.svg](map-base.svg). From the two, a script builds
[map.svg](map.svg), the map the game shows, and [scenario.json](scenario.json), this scenario as data for the
game. After changing either, run:

```
node tools/map.js scenarios/europe-1440-compact              # check everything, rebuild map.svg and scenario.json, refresh this file
node tools/map.js scenarios/europe-1440-compact mountains    # the same, but first move any mountain that touches something
```

map-base.svg and the data tables here were first made by
[tools/make-base.js](../../tools/make-base.js) from real latitudes and longitudes ([data.js](data.js)); running it again
**overwrites** map-base.svg and the tables, so once you edit them by hand, use tools/map.js only.

Columns and blocks marked *generated* are rewritten by the script — edit the rest.

**x = 1** (see the scenario scaling note in RULES.md)

**Army speed:** 168 map units per year — a route takes its length on the map ÷ this (RULES.md §8). One map unit
is about 3.0 km, so an army covers about 500 km a year, as on the Mitteleuropa map.

<!-- generated:summary -->
133 settlements (26 cities, 107 towns) · 53 countries · 1,590,000 people · 264 land routes, 10 straits, 7 mountain passes
<!-- /generated -->

![Map](map.svg)

## About

*For players: shown on the Rules page with the rest of this scenario's facts.*

All of Europe in 1440 on a smaller map: 133 settlements and 53 countries, from Ireland and Portugal to Muscovy and Anatolia, from
Norway to the Maghreb. France and England are still at war, the Ottomans hold land on both sides of the straits, Granada is the last
Muslim kingdom in Iberia, and the Empire's seven electors choose its Emperor. Faith matters: Catholic, Orthodox, Hussite and Sunni.

## Countries

*Code, Country and Capital are data (Capital is a settlement ID; the script adds the name); the other columns are generated. A country that owns a city must have one as its capital (RULES.md §2).*

| Code | Country | Capital | Colour | Settlements | Pop | Army | Ships | HRE |
|---|---|---|---|---|---|---|---|---|
| NOR | Norway | 2 Bergen | #e6bcd4 | 1, 2 | 20K | 800 | 10 | — |
| SWE | Sweden | 3 Stockholm | #a8c4ec | 3, 4, 5 | 30K | 1,200 | 10 | — |
| DEN | Denmark | 6 Copenhagen | #f0a8a0 | 6, 7, 68 | 30K | 1,200 | 20 | — |
| LIV | Livonian Order | 8 Riga | #c4cce0 | 8, 9 | 20K | 800 | 5 | — |
| TEU | Teutonic Order | 10 Danzig | #d4d4d4 | 10, 11 | 20K | 800 | 10 | — |
| ENG | England | 12 London | #ea9999 | 12, 13, 14, 15, 28, 29, 30 | 80K | 3,200 | 25 | — |
| SCO | Scotland | 16 Edinburgh | #b8d8f0 | 16, 17 | 20K | 800 | 10 | — |
| FRA | France | 18 Paris | #8fb4ea | 18, 19, 20, 21, 22, 23, 24, 25, 26, 27 | 110K | 4,400 | 10 | — |
| BUR | Burgundy | 33 Brussels | #c4a0d8 | 31, 32, 33, 34 | 50K | 2,000 | 25 | part |
| BRI | Brittany | 36 Nantes | #d8d8cc | 35, 36 | 20K | 800 | 10 | — |
| ANJ | Anjou | 38 Marseille | #f2c7a6 | 37, 38 | 20K | 800 | 10 | — |
| BOU | Bourbon | 39 Clermont | #d6e39c | 39 | 10K | 400 | — | — |
| SAV | Savoy | 40 Chambéry | #9fd6c4 | 40, 41 | 20K | 800 | — | ✓ |
| CAS | Castile | 42 Toledo | #f2d06b | 42, 43, 44, 45, 46, 47 | 80K | 3,200 | 35 | — |
| ARA | Aragon | 49 Barcelona | #f4b073 | 48, 49, 50, 66, 67 | 60K | 2,400 | 35 | — |
| POR | Portugal | 51 Lisbon | #9fd29a | 51, 52 | 30K | 1,200 | 20 | — |
| GRA | Granada | 53 Granada | #d4e8a0 | 53 | 20K | 800 | — | — |
| MIL | Milan | 54 Milan | #f0aaaa | 54, 55 | 30K | 1,200 | — | ✓ |
| VEN | Venice | 56 Venice | #8fd4d4 | 56, 57, 58 | 40K | 1,600 | 60 | — |
| GEN | Genoa | 59 Genoa | #c8c8e8 | 59 | 20K | 800 | 40 | — |
| FLO | Florence | 60 Florence | #f6cf9e | 60 | 20K | 800 | — | — |
| PAP | Papal States | 61 Rome | #f4eba0 | 61, 62 | 30K | 1,200 | — | — |
| NAP | Naples | 63 Naples | #cdb4e6 | 63, 64, 65 | 40K | 1,600 | 10 | — |
| LUB | Lübeck | 69 Lübeck |  | 69 | 20K | 800 | 20 | ✓ |
| POM | Pomerania | 70 Stettin |  | 70 | 10K | 400 | 5 | ✓ |
| BRU | Brunswick-Lüneburg | 72 Brunswick |  | 71, 72 | 20K | 800 | — | ✓ |
| BRA | Brandenburg | 73 Brandenburg | #cfc4b0 | 73, 74 | 20K | 800 | — | ✓ |
| COL | Cologne | 75 Cologne |  | 75 | 20K | 800 | — | ✓ |
| SAX | Saxony | 76 Wittenberg | #b8dca8 | 76, 77 | 20K | 800 | — | ✓ |
| TRI | Trier | 79 Trier |  | 79 | 10K | 400 | — | ✓ |
| MAI | Mainz | 80 Mainz |  | 80 | 10K | 400 | — | ✓ |
| NUR | Nuremberg | 81 Nuremberg |  | 81 | 10K | 400 | — | ✓ |
| PAL | Palatinate | 82 Heidelberg |  | 82 | 10K | 400 | — | ✓ |
| BOH | Bohemia | 83 Prague | #e8b0a0 | 78, 83, 84 | 40K | 1,600 | — | ✓ |
| WRT | Württemberg | 85 Stuttgart |  | 85, 86 | 20K | 800 | — | ✓ |
| BMU | Bavaria | 88 Munich |  | 87, 88 | 20K | 800 | — | ✓ |
| AUS | Austria | 89 Vienna | #f0e0b8 | 89, 90, 91 | 40K | 1,600 | — | ✓ |
| SWI | Swiss Confederacy | 93 Bern |  | 92, 93 | 20K | 800 | — | ✓ |
| STY | Inner Austria | 94 Graz |  | 94, 95 | 20K | 800 | — | ✓ |
| POL | Poland | 96 Kraków | #f2b0c0 | 96, 97, 98 | 40K | 1,600 | — | — |
| LIT | Lithuania | 99 Vilnius | #b8a4dc | 99, 100, 101, 102 | 40K | 1,600 | — | — |
| HUN | Hungary | 103 Buda | #e2b88a | 103, 104, 105, 106, 107 | 60K | 2,400 | — | — |
| OTT | Ottoman Empire | 108 Edirne | #8cc68c | 108, 109, 110, 111, 112, 117, 118, 119 | 90K | 3,600 | 20 | — |
| BYZ | Byzantium | 113 Constantinople | #b89ad8 | 113, 114 | 30K | 1,200 | 15 | — |
| WAL | Wallachia | 115 Târgoviște | #a8d0e8 | 115 | 10K | 400 | — | — |
| MOL | Moldavia | 116 Suceava | #c8e8d0 | 116 | 10K | 400 | — | — |
| KAR | Karaman | 120 Konya | #e8c49a | 120, 121 | 20K | 800 | — | — |
| MOS | Muscovy | 122 Moscow | #b0dca0 | 122, 123, 124 | 40K | 1,600 | — | — |
| NOV | Novgorod | 125 Novgorod | #dcc090 | 125, 126 | 30K | 1,200 | — | — |
| GHO | Great Horde | 127 Azak | #e8de9c | 127 | 10K | 400 | — | — |
| MRC | Morocco | 128 Fez | #e0a888 | 128, 129 | 30K | 1,200 | — | — |
| TLE | Tlemcen | 130 Tlemcen | #d8cc9c | 130, 131 | 20K | 800 | 10 | — |
| TUN | Tunis | 132 Tunis | #b8d8b0 | 132, 133 | 30K | 1,200 | 10 | — |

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
| 1 | Oslo | NOR | town | port |  | 685 | 498 | 2, 3, 4 |  |
| 2 | Bergen | NOR | town | port |  | 590 | 471 | 1 |  |
| 3 | Stockholm | SWE | town | port |  | 821 | 520 | 1, 4 | 5 |
| 4 | Linköping | SWE | town |  |  | 776 | 555 | 1, 3 | 6 |
| 5 | Åbo | SWE | town | port |  | 896 | 474 | 125, 126 | 3 |
| 6 | Copenhagen | DEN | town | port |  | 708 | 654 |  | 4, 7 |
| 7 | Aarhus | DEN | town | port |  | 667 | 632 | 68 | 6 |
| 8 | Riga | LIV | town | port |  | 947 | 598 | 9, 99, 101, 125 |  |
| 9 | Reval | LIV | town | port |  | 947 | 509 | 8, 125 |  |
| 10 | Danzig | TEU | town | port |  | 840 | 704 | 11, 70, 97 |  |
| 11 | Königsberg | TEU | town | port |  | 879 | 686 | 10, 96, 99, 100 |  |
| 12 | London | ENG | city | port |  | 425 | 772 | 13, 14 | 28 |
| 13 | York | ENG | town |  |  | 423 | 680 | 12, 14, 16 |  |
| 14 | Bristol | ENG | town | port |  | 370 | 762 | 12, 13 | 15 |
| 15 | Dublin | ENG | town | port |  | 307 | 674 |  | 14 |
| 16 | Edinburgh | SCO | town | port |  | 397 | 602 | 13, 17 |  |
| 17 | Inverness | SCO | town | port |  | 389 | 543 | 16 |  |
| 18 | Paris | FRA | city |  |  | 463 | 877 | 19, 27, 29, 32 |  |
| 19 | Orléans | FRA | town |  |  | 447 | 909 | 18, 20, 21, 29, 31 |  |
| 20 | Bourges | FRA | town |  |  | 454 | 941 | 19, 21, 22, 23, 31, 39 |  |
| 21 | Tours | FRA | town |  |  | 414 | 922 | 19, 20, 22, 29, 37 |  |
| 22 | Poitiers | FRA | town |  |  | 400 | 949 | 20, 21, 23, 30, 36, 37 |  |
| 23 | Limoges | FRA | town |  |  | 418 | 980 | 20, 22, 24, 30, 39 |  |
| 24 | Toulouse | FRA | town |  |  | 407 | 1061 | 23, 25, 30, 39, 48, 49 |  |
| 25 | Montpellier | FRA | town | port |  | 471 | 1071 | 24, 26, 38, 49 |  |
| 26 | Lyon | FRA | town |  |  | 507 | 997 | 25, 31, 38, 39, 40 |  |
| 27 | Reims | FRA | town |  |  | 505 | 869 | 18, 31, 32, 33, 79 |  |
| 28 | Calais | ENG | town | port |  | 467 | 805 | 32 | 12 |
| 29 | Rouen | ENG | town | port |  | 438 | 851 | 18, 19, 21, 32, 35, 37 |  |
| 30 | Bordeaux | ENG | town | port |  | 364 | 1006 | 22, 23, 24, 46, 48 |  |
| 31 | Dijon | BUR | town |  |  | 519 | 942 | 19, 20, 26, 27, 39, 40, 79, 93 |  |
| 32 | Bruges | BUR | town | port |  | 497 | 796 | 18, 27, 28, 29, 33 |  |
| 33 | Brussels | BUR | city |  | HRE | 521 | 813 | 27, 32, 34, 75, 79 |  |
| 34 | Amsterdam | BUR | town | port | HRE | 539 | 760 | 33, 71, 75 |  |
| 35 | Rennes | BRI | town |  |  | 363 | 884 | 29, 36, 37 |  |
| 36 | Nantes | BRI | town | port |  | 359 | 917 | 22, 35, 37 |  |
| 37 | Angers | ANJ | town |  |  | 385 | 913 | 21, 22, 29, 35, 36 |  |
| 38 | Marseille | ANJ | town | port |  | 509 | 1084 | 25, 26, 41 |  |
| 39 | Clermont | BOU | town |  |  | 463 | 990 | 20, 23, 24, 26, 31 |  |
| 40 | Chambéry | SAV | town |  | HRE | 533 | 1008 | 26, 31, 41, 93 |  |
| 41 | Turin | SAV | town |  | HRE | 576 | 1031 | 38, 40, 54, 59, 93 |  |
| 42 | Toledo | CAS | city |  |  | 232 | 1162 | 43, 44, 45, 46, 48, 50, 51, 52, 53 |  |
| 43 | Seville | CAS | city | port |  | 153 | 1235 | 42, 51, 53 | 128 |
| 44 | Murcia | CAS | town |  |  | 296 | 1249 | 42, 50, 53 |  |
| 45 | Valladolid | CAS | town |  |  | 230 | 1094 | 42, 46, 47, 52 |  |
| 46 | Burgos | CAS | town |  |  | 263 | 1076 | 30, 42, 45, 47, 48 |  |
| 47 | Santiago | CAS | town |  |  | 144 | 1021 | 45, 46, 52 |  |
| 48 | Zaragoza | ARA | town |  |  | 332 | 1119 | 24, 30, 42, 46, 49, 50 |  |
| 49 | Barcelona | ARA | city | port |  | 412 | 1141 | 24, 25, 48, 50 |  |
| 50 | Valencia | ARA | town | port |  | 327 | 1200 | 42, 44, 48, 49 |  |
| 51 | Lisbon | POR | city | port |  | 80 | 1161 | 42, 43, 52 |  |
| 52 | Porto | POR | town | port |  | 125 | 1080 | 42, 45, 47, 51 |  |
| 53 | Granada | GRA | city |  |  | 219 | 1261 | 42, 43, 44 |  |
| 54 | Milan | MIL | city |  | HRE | 616 | 1020 | 41, 55, 57, 59, 91, 92, 93 |  |
| 55 | Parma | MIL | town |  | HRE | 643 | 1046 | 54, 57, 59, 60, 62 |  |
| 56 | Venice | VEN | city | port |  | 695 | 1023 | 57, 62, 91, 95 |  |
| 57 | Verona | VEN | town |  |  | 661 | 1024 | 54, 55, 56, 62, 91 |  |
| 58 | Candia | VEN | town | port |  | 1074 | 1383 |  | 114 |
| 59 | Genoa | GEN | city | port |  | 610 | 1056 | 41, 54, 55 | 67 |
| 60 | Florence | FLO | city |  |  | 665 | 1085 | 55, 61, 62 |  |
| 61 | Rome | PAP | city |  |  | 696 | 1155 | 60, 63 |  |
| 62 | Bologna | PAP | town |  |  | 669 | 1059 | 55, 56, 57, 60 |  |
| 63 | Naples | NAP | city | port |  | 746 | 1192 | 61, 64 |  |
| 64 | Bari | NAP | town | port |  | 815 | 1188 | 63, 65 |  |
| 65 | Reggio | NAP | town | port |  | 789 | 1293 | 64 | 66 |
| 66 | Palermo | ARA | town | port |  | 715 | 1300 |  | 65 |
| 67 | Cagliari | ARA | town | port |  | 596 | 1245 |  | 59 |
| 68 | Schleswig | DEN | town | port |  | 649 | 693 | 7, 69 |  |
| 69 | Lübeck | LUB | city | port | HRE | 672 | 718 | 68, 70, 71, 73 |  |
| 70 | Stettin | POM | town | port | HRE | 754 | 737 | 10, 69, 73, 74, 97 |  |
| 71 | Lüneburg | BRU | town |  | HRE | 664 | 740 | 34, 69, 72, 73 |  |
| 72 | Brunswick | BRU | town |  | HRE | 664 | 776 | 71, 73, 75, 76 |  |
| 73 | Brandenburg | BRA | town |  | HRE | 707 | 770 | 69, 70, 71, 72, 74, 76 |  |
| 74 | Frankfurt (Oder) | BRA | town |  | HRE | 754 | 776 | 70, 73, 76, 77, 78, 97 |  |
| 75 | Cologne | COL | city |  | HRE | 581 | 817 | 33, 34, 72, 77, 79, 80 |  |
| 76 | Wittenberg | SAX | town |  | HRE | 712 | 796 | 72, 73, 74, 77 |  |
| 77 | Dresden | SAX | town |  | HRE | 735 | 823 | 74, 75, 76, 78, 80, 81, 83 |  |
| 78 | Breslau | BOH | town |  | HRE | 810 | 820 | 74, 77, 83, 84, 96, 97 |  |
| 79 | Trier | TRI | town |  | HRE | 568 | 859 | 27, 31, 33, 75, 80, 82, 92 |  |
| 80 | Mainz | MAI | town |  | HRE | 607 | 854 | 75, 77, 79, 82 |  |
| 81 | Nuremberg | NUR | town |  | HRE | 671 | 879 | 77, 82, 85, 86, 87, 88 |  |
| 82 | Heidelberg | PAL | town |  | HRE | 615 | 876 | 79, 80, 81, 85 |  |
| 83 | Prague | BOH | city |  | HRE | 750 | 858 | 77, 78, 84, 87, 90 |  |
| 84 | Brno | BOH | town |  | HRE | 802 | 890 | 78, 83, 89, 90, 96, 103 |  |
| 85 | Stuttgart | WRT | town |  | HRE | 625 | 900 | 81, 82, 86, 92 |  |
| 86 | Ulm | WRT | town |  | HRE | 643 | 915 | 81, 85, 88, 91, 92 |  |
| 87 | Regensburg | BMU | town |  | HRE | 695 | 895 | 81, 83, 88, 90 |  |
| 88 | Munich | BMU | town |  | HRE | 681 | 927 | 81, 86, 87, 90, 91 |  |
| 89 | Vienna | AUS | city |  | HRE | 797 | 926 | 84, 90, 94, 103 |  |
| 90 | Linz | AUS | town |  | HRE | 747 | 922 | 83, 84, 87, 88, 89, 91, 94 |  |
| 91 | Innsbruck | AUS | town |  | HRE | 675 | 958 | 54, 56, 57, 86, 88, 90, 92, 95 |  |
| 92 | Zürich | SWI | town |  | HRE | 605 | 950 | 54, 79, 85, 86, 91, 93 |  |
| 93 | Bern | SWI | town |  | HRE | 577 | 962 | 31, 40, 41, 54, 92 |  |
| 94 | Graz | STY | town |  | HRE | 775 | 967 | 89, 90, 95, 103, 106 |  |
| 95 | Ljubljana | STY | town |  | HRE | 751 | 1004 | 56, 91, 94, 106 |  |
| 96 | Kraków | POL | city |  |  | 879 | 855 | 11, 78, 84, 97, 98, 100, 103, 105 |  |
| 97 | Poznań | POL | town |  |  | 806 | 773 | 10, 70, 74, 78, 96 |  |
| 98 | Lwów | POL | town |  |  | 974 | 854 | 96, 100, 102, 105, 116 |  |
| 99 | Vilnius | LIT | town |  |  | 979 | 676 | 8, 11, 100, 101, 102 |  |
| 100 | Brest-Litovsk | LIT | town |  |  | 957 | 774 | 11, 96, 98, 99, 102 |  |
| 101 | Smolensk | LIT | town |  |  | 1118 | 647 | 8, 99, 102, 122, 125, 127 |  |
| 102 | Kiev | LIT | town |  |  | 1119 | 807 | 98, 99, 100, 101, 116, 127 |  |
| 103 | Buda | HUN | city |  |  | 863 | 949 | 84, 89, 94, 96, 104, 105, 106, 107 |  |
| 104 | Temesvár | HUN | town |  |  | 922 | 1009 | 103, 105, 107, 109, 115 |  |
| 105 | Kolozsvár | HUN | town |  |  | 977 | 966 | 96, 98, 103, 104, 115, 116 |  |
| 106 | Zagreb | HUN | town |  |  | 789 | 1013 | 94, 95, 103, 107 |  |
| 107 | Belgrade | HUN | town |  |  | 905 | 1044 | 103, 104, 106, 109, 112 |  |
| 108 | Edirne | OTT | city |  |  | 1079 | 1139 | 109, 110, 111, 113 |  |
| 109 | Sofia | OTT | town |  |  | 987 | 1114 | 104, 107, 108, 110, 111, 112, 115 |  |
| 110 | Tarnovo | OTT | town |  |  | 1047 | 1092 | 108, 109, 115 |  |
| 111 | Salonica | OTT | town | port |  | 985 | 1188 | 108, 109, 112, 114 |  |
| 112 | Skopje | OTT | town |  |  | 939 | 1145 | 107, 109, 111 |  |
| 113 | Constantinople | BYZ | city | port |  | 1146 | 1149 | 108 | 117 |
| 114 | Mistra | BYZ | town |  |  | 982 | 1323 | 111 | 58 |
| 115 | Târgoviște | WAL | town |  |  | 1032 | 1026 | 104, 105, 109, 110, 116 |  |
| 116 | Suceava | MOL | town |  |  | 1038 | 925 | 98, 102, 105, 115, 127 |  |
| 117 | Bursa | OTT | town |  |  | 1157 | 1182 | 118, 119 | 113 |
| 118 | Smyrna | OTT | town | port |  | 1116 | 1253 | 117, 120 |  |
| 119 | Ankara | OTT | town |  |  | 1263 | 1168 | 117, 120, 121 |  |
| 120 | Konya | KAR | town |  |  | 1271 | 1244 | 118, 119, 121 |  |
| 121 | Kayseri | KAR | town |  |  | 1347 | 1191 | 119, 120 |  |
| 122 | Moscow | MOS | city |  |  | 1220 | 582 | 101, 123, 124, 125, 127 |  |
| 123 | Vladimir | MOS | town |  |  | 1270 | 551 | 122, 124, 127 |  |
| 124 | Vologda | MOS | town |  |  | 1223 | 448 | 122, 123, 125, 126 |  |
| 125 | Novgorod | NOV | city |  |  | 1073 | 517 | 5, 8, 9, 101, 122, 124, 126 |  |
| 126 | Kholmogory | NOV | town |  |  | 1189 | 263 | 5, 124, 125 |  |
| 127 | Azak | GHO | town | port |  | 1357 | 868 | 101, 102, 116, 122, 123 |  |
| 128 | Fez | MRC | city |  |  | 147 | 1364 | 129, 130 | 43 |
| 129 | Marrakesh | MRC | town |  |  | 30 | 1424 | 128 |  |
| 130 | Tlemcen | TLE | town |  |  | 266 | 1361 | 128, 131 |  |
| 131 | Algiers | TLE | town | port |  | 409 | 1321 | 130, 132 |  |
| 132 | Tunis | TUN | city | port |  | 620 | 1339 | 131, 133 |  |
| 133 | Tripoli | TUN | town | port |  | 705 | 1494 | 132 |  |

## Mountain passes

Yellow triangles on the map. Every route listed runs settlement → pass → settlement. A pass belongs to whoever
owns the settlement whose land it lies in (RULES.md §8). *Pass, X, Y and Routes are data; the other columns are
generated from where the pass lies.*

| Pass | X | Y | Routes | In the land of | Owner at start |
|---|---|---|---|---|---|
| P1 | 646 | 961 | 91-92 | 91 Innsbruck | AUS Austria |
| P2 | 784 | 947 | 89-94 | 94 Graz | STY Inner Austria |
| P3 | 740 | 835 | 77-83 | 77 Dresden | SAX Saxony |
| P4 | 792 | 846 | 78-83 | 78 Breslau | BOH Bohemia |
| P5 | 557 | 1022 | 40-41 | 41 Turin | SAV Savoy |
| P6 | 350 | 1079 | 24-48 | 48 Zaragoza | ARA Aragon |
| P7 | 666 | 1073 | 60-62 | 60 Florence | FLO Florence |

## Route bends

A route is drawn straight, and the script bends it by itself only where the straight line would leave its
countries' land. List a route here to bend it through points of your own. *All columns are data.* Points are x,y
in map units, in order from the lower-numbered settlement; the route's length (and so its marching time) follows
the bend.

| Route | Through | Why |
|---|---|---|

## Mountains

Decoration only — mountains have no rules effect outside the passes. Apex positions (x,y in map units);
`node tools/map.js scenarios/europe-1440-compact mountains` moves any that touch something else.

```
813,177  804,235  758,292  731,356  666,404  649,437  608,488  638,502
372,559  937,867  1024,965  962,985  1059,1017  791,1045  819,1064  1079,1071
847,1082  703,1093  209,1112  735,1136  909,1139  940,1218  1363,1220  1318,1243
1289,1264  398,1374  475,1378  334,1382  270,1388  188,1401  150,1413  92,1424
```

## Overview

<!-- generated:overview -->
**Cities (20K):** 12, 18, 33, 42, 43, 49, 51, 53, 54, 56, 59, 60, 61, 63, 69, 75, 83, 89, 96, 103, 108, 113, 122, 125, 128, 132 — all other settlements are towns (10K).

**HRE settlements (33):** 33, 34, 40, 41, 54, 55, 69–95 — held by 19 of the 53 countries.

**Ports (46):** 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 25, 28, 29, 30, 32, 34, 36, 38, 43, 49, 50, 51, 52, 56, 58, 59, 63, 64, 65, 66, 67, 68, 69, 70, 111, 113, 118, 127, 131, 132, 133 — on the coast; grow +0.5% more (RULES.md §2).

**On a river (61):** 8, 10, 12, 14, 18, 19, 20, 21, 24, 25, 26, 29, 30, 31, 33, 34, 36, 37, 38, 40, 41, 42, 43, 45, 46, 48, 51, 52, 54, 55, 56, 57, 59, 62, 69, 70, 71, 73, 74, 75, 76, 77, 78, 80, 82, 83, 85, 86, 87, 88, 89, 90, 92, 93, 96, 101, 102, 103, 107, 110, 127 — within 24px of a river on the map; grow +0.5% more (RULES.md §2).

**Routes crossing a river (126):** 8-99, 8-101, 10-11, 10-70, 11-96, 11-99, 12-14, 18-27, 18-29, 18-32, 19-20, 20-21, 20-31, 21-22, 22-30, 22-37, 23-24, 23-30, 24-25, 24-39, 24-48, 24-49, 25-26, 25-38, 26-38, 26-39, 26-40, 27-79, 29-32, 30-46, 30-48, 31-39, 31-40, 33-34, 33-75, 33-79, 34-71, 34-75, 35-36, 36-37, 38-41, 40-93, 41-54, 41-59, 42-43, 42-44, 42-45, 42-46, 42-50, 42-51, 42-52, 42-53, 43-53, 45-52, 48-49, 49-50, 51-52, 54-55, 54-59, 54-92, 55-57, 56-62, 57-62, 69-71, 70-74, 70-97, 71-73, 72-73, 72-75, 73-76, 74-76, 74-77, 74-78, 74-97, 75-77, 75-79, 76-77, 77-78, 78-83, 78-84, 79-80, 79-82, 79-92, 80-82, 81-88, 84-96, 84-103, 85-92, 86-88, 86-91, 86-92, 87-88, 87-90, 88-90, 89-90, 89-94, 89-103, 90-91, 90-94, 91-92, 96-98, 96-100, 96-103, 96-105, 98-105, 98-116, 101-102, 101-122, 101-125, 101-127, 102-116, 102-127, 103-104, 103-105, 103-107, 104-109, 106-107, 107-109, 107-112, 109-115, 110-115, 116-127, 122-124, 122-125, 123-124, 123-127 — +1 month to march for each crossing (RULES.md §8).

**Marching** at 168 map units a year, +1 month per river crossing, +2 per leg to or from a pass: a route takes 0.14–2.18 years (median 0.48); through a pass 0.49–1.03.

| Pop | Countries |
|---|---|
| 110K | 1: FRA France |
| 90K | 1: OTT Ottoman Empire |
| 80K | 2: ENG England · CAS Castile |
| 60K | 2: ARA Aragon · HUN Hungary |
| 50K | 1: BUR Burgundy |
| 40K | 7: VEN Venice · NAP Naples · BOH Bohemia · AUS Austria · POL Poland · LIT Lithuania · MOS Muscovy |
| 30K | 9: SWE Sweden · DEN Denmark · POR Portugal · MIL Milan · PAP Papal States · BYZ Byzantium · NOV Novgorod · MRC Morocco · TUN Tunis |
| 20K | 21: NOR Norway · LIV Livonian Order · TEU Teutonic Order · SCO Scotland · BRI Brittany · ANJ Anjou · SAV Savoy · GRA Granada · GEN Genoa · FLO Florence · LUB Lübeck · BRU Brunswick-Lüneburg · BRA Brandenburg · COL Cologne · SAX Saxony · WRT Württemberg · BMU Bavaria · SWI Swiss Confederacy · STY Inner Austria · KAR Karaman · TLE Tlemcen |
| 10K | 9: BOU Bourbon · POM Pomerania · TRI Trier · MAI Mainz · NUR Nuremberg · PAL Palatinate · WAL Wallachia · MOL Moldavia · GHO Great Horde |

**Sailing:** 2 months to a neighbouring sea zone (RULES.md §8); the furthest apart, Gulf of Riga and Eastern Black Sea, are 16 hops (32 months).

**Naval powers:** 23 countries, 425 ships. Crossing a strait needs 10 ships (10 × x) in the sea zone the strait lies in (RULES.md §8), so at the start a country can only cross the straits of its own ports' zones; for any other it must first sail 10 ships there. A voyage by sea lane, to a port up to three zones off, needs 10 at each end, and no enemy fleet at sea on the way.

| Country | Ports held | Home zones | Ships | Can cross straits? |
|---|---|---|---|---|
| VEN Venice | 56, 58 | Adriatic Sea, Aegean Sea | 60 | yes: 58-114 |
| GEN Genoa | 59 | Ligurian Sea | 40 | yes: 59-67 |
| CAS Castile | 43 | Gulf of Cádiz | 35 | yes: 43-128 |
| ARA Aragon | 49, 50, 66, 67 | Western Mediterranean, Tyrrhenian Sea | 35 | yes: 65-66 |
| ENG England | 12, 14, 15, 28, 29, 30 | North Sea, English Channel, Irish Sea, Atlantic, Bay of Biscay | 25 | yes: 12-28, 14-15 |
| BUR Burgundy | 32, 34 | North Sea | 25 | yes: 12-28 |
| DEN Denmark | 6, 7, 68 | Kattegat, Belt Sea | 20 | yes: 4-6, 6-7 |
| POR Portugal | 51, 52 | Gulf of Cádiz | 20 | yes: 43-128 |
| LUB Lübeck | 69 | Belt Sea | 20 | no — no strait in its zones |
| OTT Ottoman Empire | 111, 118 | Aegean Sea | 20 | yes: 58-114 |
| BYZ Byzantium | 113 | Sea of Marmara | 15 | yes: 113-117 |
| NOR Norway | 1, 2 | North Sea, Skagerrak | 10 | **exactly**: 12-28 |
| SWE Sweden | 3, 5 | Northern Baltic | 10 | **exactly**: 3-5 |
| TEU Teutonic Order | 10, 11 | Baltic Sea | 10 | no — no strait in its zones |
| SCO Scotland | 16, 17 | North Sea | 10 | **exactly**: 12-28 |
| FRA France | 25 | Western Mediterranean | 10 | no — no strait in its zones |
| BRI Brittany | 36 | Bay of Biscay | 10 | no — no strait in its zones |
| ANJ Anjou | 38 | Western Mediterranean | 10 | no — no strait in its zones |
| NAP Naples | 63, 64, 65 | Tyrrhenian Sea, Ionian Sea, Adriatic Sea | 10 | **exactly**: 65-66 |
| TLE Tlemcen | 131 | Western Mediterranean | 10 | no — no strait in its zones |
| TUN Tunis | 132, 133 | Tyrrhenian Sea, Strait of Sicily | 10 | **exactly**: 65-66 |
| LIV Livonian Order | 8, 9 | Gulf of Riga, Gulf of Finland | 5 | no — no strait in its zones |
| POM Pomerania | 70 | Baltic Sea | 5 | no — no strait in its zones |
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

The large map's regions, less those a single country of this one already holds whole (Bohemia, Hungary, the Swiss, Bavaria, Ireland).

| Formable | What it was | Settlements | Count | Needs | Becomes |
|---|---|---|---|---|---|
| **Kalmar Union** | the three northern crowns under one king | 1–7, 68 | 8 | — | Kalmar Union, KAL, #4f7fc0 |
| **Spain** | the crowns of Castile and Aragon and Granada (1512) | 42–50, 53, 66, 67 | 12 | — | Spain, SPA, #f0b030 |
| **Great Britain** | England and Scotland under one crown (1603) | 12–14, 16, 17 | 5 | — | Great Britain, GBR, #b03040 |
| **Kingdom of France** | the realm whole again: the apanages and the great fiefs under the king | 18–27, 35–39 | 15 | — | — |
| **Italian League** | the five powers of the Peace of Lodi (1454) | 54–57, 60–65 | 10 | — | — |
| **Habsburg Austria** | the hereditary lands of the house of Habsburg | 89–91, 94, 95 | 5 | — | — |
| **Danubian Monarchy** | the three crowns Ferdinand of Habsburg gathered in 1526 | 78, 83, 84, 89–91, 94, 95, 103–107 | 13 | — | Habsburg Monarchy, HAB, #c8b820 |
| **Hanseatic League** | its leading towns, under Lübeck | 8–10, 69, 70, 75 | 6 | — | Hanseatic League, HSL, #a07850 |
| **Brandenburg-Prussia** | the Hohenzollern lands of 1618 | 11, 73, 74 | 3 | — | Brandenburg-Prussia, BPR, #a0a0a0 |
| **Crown of Poland** | Poland and Royal Prussia (1466) | 10, 96–98 | 4 | — | — |
| **Polish-Lithuanian Commonwealth** | Poland and Lithuania joined at Lublin (1569) | 8–11, 96–102 | 11 | — | Poland-Lithuania, PLC, #e05aa0 |
| **Tsardom of Russia** | the Russian lands gathered by Moscow (1547) | 122–126 | 5 | — | Russia, RUS, #6fb07a |
| **Rum** | Anatolia whole under the house of Osman (1515) | 117–121 | 5 | — | — |
| **Restored Empire** | the Empire of the Romans as the Palaiologoi dreamt it: Thrace, Macedonia and Greece | 108, 111–114 | 5 | — | Eastern Roman Empire, ERE, #7a5c9e |
| **The Maghreb** | North Africa from the Atlantic to Tripoli, as the Almohads held it | 128–133 | 6 | — | Maghreb, MGH, #c89050 |
| **Electoral Rhine** | the four electors on the Rhine: Cologne, Mainz, Trier and the Palatine | 75, 79, 80, 82 | 4 | — | — |
| **Germany** | the German lands of the Empire as one realm | 68–77, 79–82, 85–88, 91 | 19 | — | Germany, GER, #6e7f99 |
| **Kaiserreich** | the Empire made one realm under a hereditary Kaiser — what Maximilian's reforms reached for and never won | 33, 34, 40, 41, 69–95 | 31 | Cologne, Mainz and 16 in all; the Emperor, authority 75 | Kaiserreich, KSR, #8a6d1f |
| **Iberian Union** | Spain and Portugal under one king (1580) | 42–53, 66, 67 | 14 | — | Iberian Union, IBR, #b9862a |
| **Kingdom of Italy** | the peninsula and its islands as one realm, the dream of the age's Italians | 41, 54–57, 59–67 | 14 | — | Italy, ITA, #4e9a7a |
| **Swedish Empire** | the Baltic dominion of the Vasas (1561–1648): Finland, Livonia and Estonia, Pomerania | 3–5, 8, 9, 70 | 6 | — | Swedish Empire, SVE, #2f5f9f |

## Sea zones

Seven zones, split by the dashed lines in the sea. A fleet operates in one zone at a time (RULES.md §7). A port
belongs to the zone its coast faces; crossing a strait needs 10 ships in the zone the strait lies in (RULES.md
§8). *Zone, X and Y are data — X, Y is where the name is drawn, and the zone it names is the one around that
point; the other columns are generated from the map.*

| Zone | X | Y | Ports | Straits | Next to |
|---|---|---|---|---|---|
| Norwegian Sea | 610 | 263 | — | — | White Sea, North Sea, Atlantic |
| White Sea | 1116 | 257 | — | — | Norwegian Sea |
| North Sea | 525 | 661 | 2, 12, 16, 17, 28, 32, 34 | 12-28 | Norwegian Sea, Skagerrak, English Channel |
| Skagerrak | 651 | 566 | 1 | — | North Sea, Kattegat |
| Kattegat | 690 | 605 | 6, 7 | 4-6, 6-7 | Skagerrak, Belt Sea, Baltic Sea |
| Belt Sea | 674 | 686 | 68, 69 | — | Kattegat, Baltic Sea |
| Baltic Sea | 805 | 665 | 10, 11, 70 | — | Kattegat, Belt Sea, Northern Baltic |
| Northern Baltic | 859 | 545 | 3, 5 | 3-5 | Baltic Sea, Gulf of Riga, Gulf of Bothnia, Gulf of Finland |
| Gulf of Riga | 932 | 575 | 8 | — | Northern Baltic |
| Gulf of Bothnia | 848 | 383 | — | — | Northern Baltic |
| Gulf of Finland | 967 | 489 | 9 | — | Northern Baltic |
| English Channel | 372 | 812 | 29 | — | North Sea, Atlantic |
| Irish Sea | 338 | 673 | 15 | 14-15 | Atlantic |
| Atlantic | 231 | 796 | 14 | — | Norwegian Sea, English Channel, Irish Sea, Bay of Biscay, Gulf of Cádiz |
| Bay of Biscay | 297 | 966 | 30, 36 | — | Atlantic |
| Gulf of Cádiz | 101 | 1250 | 43, 51, 52 | 43-128 | Atlantic, Alboran Sea |
| Alboran Sea | 211 | 1305 | — | — | Gulf of Cádiz, Western Mediterranean |
| Western Mediterranean | 466 | 1223 | 25, 38, 49, 50, 131 | — | Alboran Sea, Ligurian Sea, Tyrrhenian Sea |
| Ligurian Sea | 600 | 1087 | 59 | 59-67 | Western Mediterranean, Tyrrhenian Sea |
| Tyrrhenian Sea | 693 | 1224 | 63, 66, 67, 132 | 65-66 | Western Mediterranean, Ligurian Sea, Strait of Sicily, Ionian Sea |
| Strait of Sicily | 688 | 1391 | 133 | — | Tyrrhenian Sea, Ionian Sea |
| Ionian Sea | 867 | 1316 | 65 | — | Tyrrhenian Sea, Strait of Sicily, Adriatic Sea, Aegean Sea, Levantine Sea |
| Adriatic Sea | 777 | 1115 | 56, 64 | — | Ionian Sea |
| Aegean Sea | 1051 | 1250 | 58, 111, 118 | 58-114 | Ionian Sea, Levantine Sea, Sea of Marmara |
| Levantine Sea | 1229 | 1402 | — | — | Ionian Sea, Aegean Sea |
| Sea of Marmara | 1129 | 1165 | 113 | 113-117 | Aegean Sea, Western Black Sea |
| Western Black Sea | 1171 | 1055 | — | — | Sea of Marmara, Eastern Black Sea |
| Eastern Black Sea | 1345 | 1036 | — | — | Western Black Sea |
| Sea of Azov | 1303 | 915 | 127 | — | — |

## The situation in 1440

The game opens in the middle of six wars, with the alliances of 1440 already signed and four countries already others' subjects:
the large map's, less those of the states folded away. They count exactly as if declared and signed in play (RULES.md §10): the
sides below are at war from the first day, the agreements are in force, and every warmonger score still starts at 0. War score in
these wars counts populations as they were at the start. Allies are **not** in these wars unless listed — a military alliance only
calls an ally into wars declared from now on.

### Wars

| War | Attacking side | Defending side | What happened |
|---|---|---|---|
| **Hundred Years' War** (since 1337) | ENG England | FRA France | England held Normandy and Guyenne; Paris had been French again since 1436. Normandy fell in 1450, Bordeaux in 1453. |
| **Praguerie** (1440) | BOU Bourbon | FRA France | The duke of Bourbon and the Dauphin rose against Charles VII and his new standing army; it was over by July. |
| **Dutch–Hanseatic War** (since 1438) | LUB Lübeck | BUR Burgundy | The Wendish towns of the Hansa fought Holland's ships out of the Baltic trade; peace at Copenhagen in 1441. |
| **Wars in Lombardy** (since 1438) | MIL Milan | VEN Venice, FLO Florence, PAP Papal States | The Visconti against Venice and her allies for the Lombard plain — Anghiari was fought in 1440; peace at Cremona in 1441. |
| **War of the Neapolitan Succession** (since 1435) | ARA Aragon | NAP Naples, GEN Genoa | Alfonso V of Aragon against René of Anjou for Naples, with Genoa on René's side; Alfonso took the city in 1442. |
| **Ottoman–Hungarian war** (since 1437) | OTT Ottoman Empire | HUN Hungary | Murad II had taken Smederevo in 1439 and besieged Belgrade in 1440. Varna, 1444 — where Władysław III fought as king of Hungary: Poland stays out, Hungary's military ally. |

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

### Subjects

Subjects from the first day, as if made so in play (RULES.md §10, Subjects): a protectorate keeps its own diplomacy and pays 10%.

| Subject | Overlord | Kind | Why |
|---|---|---|---|
| WAL Wallachia | OTT Ottoman Empire | protectorate | Vlad II Dracul paid the Sultan tribute, and sent him his sons. |
| MOL Moldavia | POL Poland | protectorate | Its voivodes had sworn fealty to the Polish king since 1387. |
| LIV Livonian Order | TEU Teutonic Order | protectorate | The Order's Livonian branch: it chose its own master and kept its own policy, owing the Grand Master obedience in name and help in war. |
| BYZ Byzantium | OTT Ottoman Empire | protectorate | John VIII paid the Sultan tribute from 1424, and went west in 1438 to beg a crusade. |

### Fleets

What each sea power had afloat, in place of the rule's people ÷ 2000 ships (RULES.md §2) — the large map's, scaled to this map's
people: Venice and Genoa, Aragon and Castile far above the rule, the inland realms with a coast below. A country given more
than the rule has its navy cap raised in the same proportion for the whole game (RULES.md §9). Every coastal country not listed has
the rule's; Granada, Florence, the Pope and Morocco have no port on this map, their coastal towns folded into others.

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

### Walls

The great fortresses of 1440 begin with **Walls** (RULES.md §3 and §6: ×1.8 in defence, a siege twice as long — both worn down by
cannons), as if built in play. Every other settlement begins without.

| Settlements | Why |
|---|---|
| 113 Constantinople | The Theodosian Walls, unbroken for a thousand years until the cannons of 1453. |
| 89 Vienna | The walls that held against Suleiman in 1529. |
| 56 Venice | The lagoon itself: no enemy took the city in a thousand years. |
| 101 Smolensk | Lithuania's fortress on the Dnieper, fought over by Moscow for a century. |
| 53 Granada | The Alhambra: Granada fell only after the ten years' war of 1482–1492. |
| 28 Calais | England's fortress in France, held until 1558. |

### Universities

The universities of 1440 begin with a **University** and its **Library** (RULES.md §3 and §4), as if founded in play — three a
country at most.

| Settlements | Why |
|---|---|
| 83 Prague | The Charles University, of 1348. |
| 89 Vienna | Rudolf IV's, of 1365. |
| 96 Kraków | Of 1364, refounded in 1400. |
| 82 Heidelberg | Of 1386. |
| 75 Cologne | Of 1388. |
| 18 Paris | The Sorbonne, the mother of the northern universities. |
| 24 Toulouse | Of 1229. |
| 62 Bologna | The oldest, from 1088. |
| 61 Rome | The Sapienza, of 1303. |
| 63 Naples | Frederick II's, of 1224. |
| 60 Florence | The Studium, of 1321. |
| 41 Turin | Of 1404. |
| 51 Lisbon | Portugal's, in Lisbon from 1377 to 1537. |
| 45 Valladolid | Castile's second. |

## The Holy Roman Empire

The Empire is every settlement marked **HRE** above. A **German state** is a country with a capital inside it (RULES.md §10, *The
Emperor*): Savoy and Burgundy are German states, Milan (in Imperial Italy) is not, and an outsider taking a town of the Empire stays
one. The Empire is a **crown**, worn for life by one German state and won by election; the whole of RULES.md §10's crown is played —
the Emperor and his electors, Imperial Authority, Defender of the Empire, the free cities' dues, the imperial ban, and the estates'
four reforms put to the Diet. Two German states think 10 better of each other, and every German state thinks the crown's authority
÷ 5 better of the Emperor.

**Imperial Authority** starts at **20**, Frederick III being the Empire's "arch-sleepyhead", and moves as RULES.md §10 has it.

**What the crown gives.** **Defender of the Empire**: an outsider attacking a German state calls the Emperor into the war on its
side. **The imperial cities pay their dues**: every free city — LUB and NUR — pays the Emperor 5% of its yearly money, when positive,
while the two are not at war. The large map's other free cities are folded into their neighbours here.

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
| Archbishop of Mainz | 80 Mainz | MAI Mainz |
| Archbishop of Trier | 79 Trier | TRI Trier |
| Archbishop of Cologne | 75 Cologne | COL Electorate of Cologne |
| King of Bohemia | 83 Prague | BOH Bohemia |
| Count Palatine of the Rhine | 82 Heidelberg | PAL Palatinate |
| Duke of Saxony | 76 Wittenberg | SAX Saxony |
| Margrave of Brandenburg | 73 Brandenburg | BRA Brandenburg |

### Elections

**Candidates:** the reigning or late Emperor's country and every German state of 40,000 people or more — never an outsider — none
of them anyone's vassal, and **only Catholics**, Protestants too after 1517: no Sultan, Tsar or Hussite king wears this crown, nor
the King of France. A person's electors vote as the person chooses; a computer's for the candidate it scores highest — its opinion of it,
+20 for the reigning or late Emperor's country, +1 for each 2,000 money promised (2,000 × x) up to +30, −20 for a candidate of
150,000 people or more, −50 for one at war with it, and −20 for one of another faith — or for itself if it is that country or the
greater. Promises are paid when the votes are cast, whoever they go to. A majority of the votes cast wins; without one, the
electors vote again between the two leaders. A tie goes to the reigning or late Emperor's country, then the larger people.

## Victory

> **Control or vassalize 67 settlements.** Protectorates count as half — unless you demand one become a vassal
> and it agrees.

**End date: 1650.** The game ends when a player reaches 67 — half the map, as on the other maps — or at the start of **1650** —
210 years, about 2 hours 8 minutes of play. At the end date the player with the most settlements wins, counted the same way:
controlled and vassalized settlements count 1, protectorates ½. A tie goes to the larger total population (own settlements and
subjects).

---

## Achievements

This scenario's own achievements, beside the ones every scenario has (docs/design.md, *Achievements*): the forming of the great
states of the age, which this map's regions are for. The **Goal** is for `tools/map.js` and the server: clauses joined by `;`, all
met by your country in one game — `as` the countries you may play, `win`, `survive` (still in at the end), `proclaim` a region by its
id (*Special coring*), `hold` settlements all at once, `keep` settlements held at the end, `eliminate` a country (take its last
settlement), `by` a year (everything else done before it begins). **Hard** marks the hard ones, drawn in a colour of their own on the profile.

| Achievement | Icon | Goal | Description | Hard |
|---|---|---|---|---|
| The Most Christian King | 🌞 | `as FRA; proclaim kingdom-of-france` | As France, proclaim the Kingdom of France: the apanages and the great fiefs under the king. |  |
| Rule, Britannia | 🫖 | `proclaim great-britain` | Proclaim Great Britain, England and Scotland under one crown — as in 1603. |  |
| Plus Ultra | 🧭 | `proclaim iberian-union` | Proclaim the Iberian Union: Spain and Portugal under one king, as in 1580. |  |
| Tu Felix Austria | 💒 | `proclaim danubian-monarchy` | Proclaim the Danubian Monarchy — Austria, Bohemia and Hungary, the crowns Ferdinand gathered in 1526. |  |
| The Great Elector | 🏹 | `as BRA; proclaim brandenburg-prussia` | As Brandenburg, proclaim Brandenburg-Prussia. |  |
| Golden Freedom | 🪽 | `proclaim polish-lithuanian-commonwealth` | Proclaim the Polish-Lithuanian Commonwealth, as at Lublin in 1569. |  |
| Gatherer of the Russian Lands | 🐻 | `proclaim tsardom-of-russia` | Proclaim the Tsardom of Russia. |  |
| The Last Romans | 🏺 | `as BYZ; proclaim restored-empire` | As Byzantium, proclaim the Restored Empire: Thrace, Macedonia and Greece the Palaiologoi's again. | yes |
| Dominium Maris Baltici | 🦌 | `proclaim swedish-empire` | Proclaim the Swedish Empire, the Baltic a Swedish lake. |  |
| Blitzkrieg of the Renaissance | ⏱️ | `win; by 1550` | Win before 1550. | yes |

## Religions

*Each country's faith (RULES.md §2, Religion): every country not listed here is **Catholic**. A faith is the ruler's; a
settlement's people have the faith of the country that held it in 1440. Data: `node tools/map.js` reads the table.*

| Religion | Countries | Why |
|---|---|---|
| Orthodox | BYZ, WAL, MOL, MOS, NOV | The Greek and Slavonic churches: Byzantium and the Morea, the Romanian principalities, the Russian lands. |
| Hussite | BOH | Utraquist Bohemia between kings, the Compacts of Basel only four years old |
| Sunni | OTT, KAR, GHO, GRA, MRC, TLE, TUN | The Ottomans and Karaman, the Great Horde, Granada and the Maghreb |

From 31 October 1517 a Catholic or Hussite country may adopt the Reformation and turn Protestant (RULES.md §2, Religion). The
computer does only where it did: in the lands of the countries leaning to it below, a country most of whose core land lay in them in
1440, until 1600; never a bulwark of the Church.

### The people's faith

Where a land's people were not of their ruler's faith, their own (RULES.md §2, Religion). Every settlement not listed has the faith of
the country that held it in 1440.

| Faith | Settlements | Why |
|---|---|---|
| Orthodox | 109, 110, 111, 112 | The Ottoman Balkans: Bulgarians, Serbs and Greeks under the Sultan. Edirne, settled by Turks, is Sunni. |
| Orthodox | 101, 102 | Lithuania's Ruthenian lands, Orthodox under a Catholic grand duke. |
| Orthodox | 98 | Poland's Red Ruthenia. |
| Orthodox | 107 | Belgrade, its people largely Serbian under the Hungarian crown. |
| Orthodox | 58 | The Greeks of Crete under Venice. |
| Catholic | 78, 84 | Breslau, Silesia's, and Brno, a Moravian royal town that held out against the Hussites. |

**Lean to the Reformation:** SWE, DEN, NOR, ENG, SCO, LIV, TEU, LUB, POM, BRU, BRA, SAX, NUR, PAL, WRT, SWI, BOH

**Bulwarks of the Church:** PAP, CAS, ARA, POR, FRA, AUS, STY, BMU, POL, LIT, MIL, VEN, GEN, FLO, NAP, SAV, COL, MAI, TRI

## Characters

*How the computer plays each country when no person does (docs/design.md, *Characters and rivalries*). Data: every country
needs one of six characters — conqueror, zealot, opportunist, diplomat, defender, merchant — and `node tools/map.js` refuses a
lopsided spread: no character for more than 30% of the countries, every one for at least two, conqueror and zealot together
for no more than 30%. Each game varies a character a little, so a country keeps its nature without being scripted.*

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
| BOU | Opportunist | A great vassal ready to rise against the king — the Praguerie of 1440. |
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
| POM | Defender | Its dukes, holding the coast against Brandenburg. |
| BRU | Defender | The Guelph dukes, heirs of Henry the Lion, keeping what was left. |
| BRA | Opportunist | The Hohenzollern margraves, who made the most of every chance. |
| COL | Merchant | The free city of the Rhine trade, which had thrown out its archbishop. |
| SAX | Diplomat | The Wettin electors, who grew by marriage and inheritance. |
| TRI | Diplomat | An elector-archbishop, whose weapon was his vote. |
| MAI | Diplomat | The archbishop-elector of Mainz, Arch-Chancellor of the Empire. |
| NUR | Merchant | The richest city of the Empire's south. |
| PAL | Opportunist | The electors Palatine, who rose by every feud they could win. |
| BOH | Zealot | The Hussite crown, its knights and preachers still armed. |
| WRT | Opportunist | Its counts, who rose to dukes by taking what they could. |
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
| MOS | Conqueror | Vasily II's Muscovy, which gathered the Russian lands. |
| NOV | Merchant | Lord Novgorod the Great, a republic of the fur trade. |
| GHO | Opportunist | Küchük Muhammad's horde, raiding north and west. |
| MRC | Zealot | The Marinids and their Wattasid viziers, at war with Portugal for Tangier. |
| TLE | Defender | The Zayyanids of Tlemcen, holding on between Fez and Tunis. |
| TUN | Merchant | The Hafsids of Tunis, a power of trade and of the sea. |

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
| BRA Brandenburg – POM Pomerania | The Hohenzollern margraves' claim to Pomerania. |
| POR Portugal – MRC Morocco | Ceuta (1415), Tangier (1437), and the wars for the Moroccan coast. |
| MRC Morocco – TLE Tlemcen | The Marinids and the Zayyanids, for the central Maghreb. |
| TLE Tlemcen – TUN Tunis | The Zayyanids and the Hafsids. |

---

## Design notes

*Hand-written. Unlike everything above it is not checked by the script, so re-read it after changing countries
or borders.*

### How the map was made

- **The towns** are the large map's ([data.js](data.js) lists the ones kept, by name), so many for each country that its share of
  the map's people is about its share of Europe's in 1440 — one for about 550,000 people — and no two are much nearer than 70 km. The
  seven electors' seats are all kept, Brandenburg's and Saxony's moved apart a little. The map is drawn at 3 km a map unit instead
  of 1.6: 1387 by 1644 units.
- **Cities** are only the great towns of 1440, some 40,000 people or more, and the capitals of a few great realms: 26 of the 133.
  With the large map's cities, nearly half the towns kept were cities, and a country's weight followed its cities, not its people —
  England outweighed France, Aragon equalled Castile.
- **The states** are the large map's 53 that matter most — Bourbon among them, in Clermont, so that France begins with the Praguerie
  on its hands, as it did (with Clermont France's, France won 10 of 20 computer games) — and the 65 others are folded into their
  neighbours, whose land takes theirs
  (data.js names them). A town of a state folded away that is kept goes to the state its lords were bound to: Breslau to Bohemia,
  Regensburg to Bavaria, Innsbruck to Austria, Mistra to Byzantium, Zürich to the Swiss, Ulm to Württemberg,
  Schleswig to Denmark and Inverness to Scotland. Scania is Sweden's here, not Denmark's: Lund is too near Copenhagen to keep.
- **Borders**: with a settlement for every 550,000 people, the land between went to whichever great town was nearest, not to its
  lord of 1440 — Perugia to Florence, Kalisz to Bohemia. Seeds at some fifty large-map towns pull it back: of the large map's towns
  whose country is on this one, 25 of 235 lie in another's land, 15 of them overseas or cut off (Venice's Dalmatia and Greek ports,
  Genoa's colonies, Ceuta, Lorraine and Bar, Avignon), against 58 before (experiments/README.md, 34).
- **Coasts, rivers, seas and mountains** are the large map's, but three sea dividers are moved: the Skagerrak's, which at this scale
  missed the thin point of Skagen and ran on across the North Sea, is aimed into Jutland; and the Strait of Dover's and Gibraltar's
  are drawn at the straits' far ends, so that London–Calais lies in the North Sea and Seville–Fez in the Gulf of Cádiz — each in the
  sea of its own port. Across the middle of the straits, both crossings lay in a sea neither end's port faced, and no fleet could
  carry an army over unless sailed there first, which the computer does not do (TODO.md #57). Stockholm and Åbo, over the sea of
  Åland, are a strait, not a road.
- **Balance**, in 20 computer games to 1650 (experiments/README.md, 34): France 7, England 6, Burgundy 4, Savoy, Poland and
  Austria 1 — one won by reaching 67, the rest on time. France leads, as on the large map, but less than before Bourbon was its own (10
  of 20); the west wins most games, the east seldom.
- **Achievements**: its own ten, on the forming of the great states, not the large map's — an achievement's name and icon are one
  map's alone.

### Known warnings from tools/map.js

- Eleven of the small German states and Milan have no room for their country code on the map.
