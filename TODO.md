# TODO

What is still to do, by priority. Each item has a number that never changes — "do 26 and 31" — and a tag for its area and a
rough size (S, M, L). An item is deleted in the commit that finishes it: git history is the archive. New items take the next free
number. Moved here from GitHub issue #1 (its open items only) on 2026-11-21.

## Now


## Next

- [ ] #84 The game freezes and unfreezes every few seconds, or several times a second (World 1440): find the slowdown — probably the
  monthly score (victory.js, scoreMonth) or another change of the same days (research.js's month, the spice ports, commerce) — game, M.
  Measured: the engine and computer take ~5 ms a day, ~40 ms on the first of a month — not it. Likely the wrap view: every army
  moving each frame made the browser copy the whole world twice (mapview.js); split into the map and the live layers — to confirm by
  playing. Besides: ~40 KB a day to each browser, mostly `memory` and `agreements` sent whole (view.js), worth sending as changes

- [ ] #30 Hard and normal computer players — AI, L. The ground is laid: a game's level (src/ai/levels.js, games.ai_level, `fl.level`,
  `--level` in simulate.js and strength.js) and the lobby's choice, hidden (lobbylogic.js, AI_LEVEL_CHOICE); the hard level itself with #31
- [ ] #31 Smarter computer players, as the hard level (src/ai/levels.js) — AI, L. Bolder from 1550 and ganging up at 60% are in,
  and measured no stronger; harder peace terms were tried and taken out (experiments/, 30–31). Strength needs better choices —
  which wars, where to march — not bolder settings; the lobby's choice stays hidden till then (#30)

## Later

- [ ] #49 Support games of previous versions: replays (and what else needs them) of games played under an older RULES_VERSION, which are refused now — keep the old engines — replay, L

- [ ] #64 Settlement sites for colonizers: empty places on the world maps' coasts (Havana, Goa, Batavia, the Cape, Manila…) that a
  country may found as new settlements — the command, a price, settlers from a port — rules, maps, M
- [ ] #65 Scenario events, first the fall of the Ming: the Jurchens united as the Later Jin (1616), peasant risings in the north-west
  from 1628 that took Beijing in 1644 — a scenario table of dated events (a state rising, uprisings in named towns) — rules, maps, M
- [ ] #73 A super zoom: closer than the map's zoom goes now, for the crowded places (the Low Countries, the Rhine, India's coast) — screen, S
- [ ] #74 Missionaries: sent to a settlement of another faith to convert it, as the Jesuits, the Franciscans in the Americas and the
  Sufi orders did — a price, a time, a chance, the owner's leave or not — rules, screen, M
- [ ] #75 More technologies: a wider tree past the arms and ships (printing, navigation, banking, medicine, agriculture…), and steam
  engines — which came after 1650 (Newcomen 1712), so with a later end year or a later scenario — rules, M
- [ ] #77 Sugar and cotton: plantations in the Caribbean, Brazil and India — a yearly income from land that grows them, the cash crops
  that paid for the Atlantic empires — rules, maps, M
- [ ] #78 Nicer pop-ups for the great dates: 1492 (the ocean opens), 1500 (a commercial economy may be adopted) and 31 October 1517 (the
  Reformation) — a card with a picture and a few lines of what it means for the player, not a plain notice — screen, S
- [ ] #79 Achievements during a game: a button that checks which the player has earned so far, rather than only at the end
  (achievements/analyze.js on the game up to today) — screen, achievements, M
- [ ] #80 Better-looking land of no one's on the world map: the desert, jungle, mountain, steppe and taiga drawn with a texture of
  their own (dunes, trees, grass, peaks), not flat colour — maps, screen, S
- [ ] #81 A picture of every game, for those of an older rules version: a cheap stand-in for replaying them (#49) — the map as it
  stood, saved as the game is played or as it ends, shown where the replay is refused — screen, server, S
- [ ] #82 The Ming's sea ban lifted by an event: "1567: the haijin is lifted, Yuegang opens to the sea trade", with a notice, ending
  the computer's ban on Ming ships (SCENARIO.md, Sea bans) — with #65's scenario events — rules, maps, S
- [ ] #83 A spice port given up in a peace: a holder long blockaded may cede the port by sea, beyond the reach a peace's land now
  needs (RULES.md §10: marching or a voyage) — with #64's trading posts — rules, AI, M
- [ ] #67 The world map's speed: the length of a day of play, and the days armies and fleets take (2 months a sea zone whatever its
  size: the Baltic's as the ocean's) — maps, rules, M

## Ideas

- [ ] #54 An easter egg: play as rebels — start an uprising in a country and lead it — rules, screen, M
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
  sun…) and traits (the Ottomans' janissaries, the steppe's horse archers, Venice's arsenal…), given by the scenario — rules, maps, L

