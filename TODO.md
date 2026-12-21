# TODO

What is still to do, by priority. Each item has a number that never changes — "do 26 and 31" — and a tag for its area and a
rough size (S, M, L). An item is deleted in the commit that finishes it: git history is the archive. New items take the next free
number. Moved here from GitHub issue #1 (its open items only) on 2026-11-21.

## Now


## Next

- [ ] #97 World 1440 against history — what is left (experiments/, 38 and after; tools/history.js, six games): France about twice
  its 1650 size (32 towns against 17: Burgundy and the Empire before 1562); the Uzbeks gone before 1500; Bengal and the Deccan
  sultanates too big; Muscovy and Portugal a little short — maps, rules, AI, M
- [ ] #114 World 1440: does the world grow about as fast as the real one did? It grew some three times too fast (×2.3 by 1550,
  history ×1.3) — natural growth, not people bought (4% of it). Now a ceiling (SCENARIO.md, *Growth*: 2.5 times a town's people of
  1440, 3 on a river or the coast; colonies 5,000; the Americas' towns no more than the epidemics leave): the world ×1.48 by 1650
  against history's ×1.45, Europe, China, Africa and the Middle East near history, the Americas' native towns at a quarter. Left:
  India and Korea–Japan grow too little (×1.3 against ×2), their wars eating it. Mitteleuropa keeps growth without end, by
  choice — maps, rules, S
- [ ] #111 World 1440: is the New World too easy for a person? An Iberian Union held most of the Americas by 1504 with 20–30,000 men
  and no rival there; to be tried with Hermes — maps, AI, S


- [ ] #30 Hard and normal computer players — AI, L. The ground is laid: a game's level (src/ai/levels.js, games.ai_level, `fl.level`,
  `--level` in simulate.js and strength.js) and the lobby's choice, hidden (lobbylogic.js, AI_LEVEL_CHOICE); the hard level itself with #31
- [ ] #31 Smarter computer players, as the hard level (src/ai/levels.js) — AI, L. Bolder from 1550 and ganging up at 60% are in,
  and measured no stronger; harder peace terms were tried and taken out (experiments/, 30–31). Strength needs better choices —
  which wars, where to march — not bolder settings; the lobby's choice stays hidden till then (#30)

## Later

- [ ] #49 Support games of previous versions: replays (and what else needs them) of games played under an older RULES_VERSION, which are refused now — keep the old engines — replay, L

- [ ] #75 More technologies: a wider tree past the arms and ships (printing, navigation, banking, medicine, agriculture…), and steam
  engines — which came after 1650 (Newcomen 1712), so with a later end year or a later scenario. For the world map: World 1440's own
  techs, listed in its scenario, the other maps' tree unchanged — so only its games break — rules, M

## Ideas

- [ ] #54 An easter egg: play as rebels — start an uprising in a country and lead it — rules, screen, M. Once they hold out, a choice:
  become a regular country (as the computer's risen do), or — the egg — a true Peasant Republic of the World, at war with every country
  for good, no peace with anyone ever, and cores on every town it takes (the computer's never do this). And a person may play a
  country that history's rebels made, one a scenario's event raises (World 1440: the Dutch Republic, the Safavids, the Later Jin,
  Portugal's Restoration): chosen in the lobby, the person waits (or plays another country) until the event fires, then leads it
- [ ] #43 World maps — maps, L: World: Grand (~400 settlements, ± 100) and World (~200, ± 50), each with an Old World map cut from it
  (the Americas left out, as Italy 1440 was first cut from Europe's data). Coastlines typed by hand, Europe's reused. Steps 1–4 are
  done (scenarios/world-1440, a draft), and 5 but its balance runs. The Timurids, split as in 1440, no longer run away. The critic's
  corrections are in, the map redrawn with them (India +17 towns, the Middle East and Central Asia −12, Europe as it was; Ryukyu,
  Ternate, the Uzbeks at Chimgi-Tura; Cempoala on the Gulf): 375 settlements. Without the Oirat war Ming swings — 124 by 1650 in one game, 25 in the next
  (Đại Việt 51); the end is now scored (RULES.md §10, The score), so holding no longer wins it. In this order:
  1. World: Grand's frame: a projection for the globe in tools/make-base.js, the coastlines of the Old World, then the Americas and islands
  2. its settlements and states, tagged for the ~200 map too: Compact's Europe trimmed to ~90, the rest of the world in 1440
  3. grey land (deserts, the far north), sea zones, rivers and passes
  4. rules: more faiths (Shia, Hindu, Buddhist, East Asian, traditional); the ocean that keeps the Americas apart until ~1490
  5. its scenario text and balance: faiths, wars and alliances; China held back by 1440's history — the Ming Defenders behind the Great
     Wall with few ships, at war with the Oirats in the north and Möng Mao (the Luchuan–Pingmian campaigns) in the south-west, the
     Jianzhou Jurchens on their own in Liaodong; the Americas' treasure (the first taking of Tenochtitlan, Cusco... pays their gold once)
     and silver mines (Potosí 1545, Zacatecas 1548); the Americas' own wars and characters; regions, achievements; the balance runs
  6. then Old World: Grand (cut), World (tier 1 only) and Old World (cut)
- [ ] #44 Music — screen, M
- [ ] #68 Buildings and traits that differ by country: a country's or a culture's own buildings (a madrasa, a pagoda, a temple of the
  sun…) and traits (the Ottomans' janissaries, the steppe's horse archers, Venice's arsenal…), given by the scenario. For the world map:
  World 1440's own, switched on in its SCENARIO.md, the other maps' rules unchanged — rules, maps, L

