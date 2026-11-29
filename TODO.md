# TODO

What is still to do, by priority. Each item has a number that never changes — "do 26 and 31" — and a tag for its area and a
rough size (S, M, L). An item is deleted in the commit that finishes it: git history is the archive. New items take the next free
number. Moved here from GitHub issue #1 (its open items only) on 2026-11-21.

## Now


## Next

- [ ] #30 Hard and normal computer players — AI, L. The ground is laid: a game's level (src/ai/levels.js, games.ai_level, `fl.level`,
  `--level` in simulate.js and strength.js) and the lobby's choice, hidden (lobbylogic.js, AI_LEVEL_CHOICE); the hard level itself with #31
- [ ] #31 Smarter computer players, as the hard level (src/ai/levels.js) — AI, L. Bolder from 1550 and ganging up at 60% are in,
  and measured no stronger; harder peace terms were tried and taken out (experiments/, 30–31). Strength needs better choices —
  which wars, where to march — not bolder settings; the lobby's choice stays hidden till then (#30)

## Later

- [ ] #49 Support games of previous versions: replays (and what else needs them) of games played under an older RULES_VERSION, which are refused now — keep the old engines — replay, L

- [ ] #62 1492: an event when the open ocean opens — a message that pops up for every player (perhaps a first voyage for whoever
  crosses first) — rules, screen, S
- [ ] #63 A world map that wraps round east to west: the Pacific one sea across the map's edge (its zones next to each other, fleets
  sailing across, the map scrolling round on screen) — maps, screen, L
- [ ] #64 Settlement sites for colonizers: empty places on the world maps' coasts (Havana, Goa, Batavia, the Cape, Manila…) that a
  country may found as new settlements — the command, a price, settlers from a port — rules, maps, M
- [ ] #65 Scenario events, first the fall of the Ming: the Jurchens united as the Later Jin (1616), peasant risings in the north-west
  from 1628 that took Beijing in 1644 — a scenario table of dated events (a state rising, uprisings in named towns) — rules, maps, M
- [ ] #66 No undiscovered holes: small patches of the world map that belong to no settlement (unclaimed slivers between lands, in
  the grey land's edges) given to a neighbour or drawn as land — maps, S
- [ ] #67 The world map's speed: the length of a day of play, and the days armies and fleets take (2 months a sea zone whatever its
  size: the Baltic's as the ocean's) — maps, rules, M

## Ideas

- [ ] #54 An easter egg: play as rebels — start an uprising in a country and lead it — rules, screen, M
- [ ] #43 World maps — maps, L: World: Grand (~400 settlements, ± 100) and World (~200, ± 50), each with an Old World map cut from it
  (the Americas left out, as Italy 1440 was first cut from Europe's data). Coastlines typed by hand, Europe's reused. Steps 1–4 are
  done (scenarios/world-1440, a draft), and 5 but its balance runs. The Timurids, split as in 1440, no longer run away. The critic's
  corrections are in, the map redrawn with them (India +17 towns, the Middle East and Central Asia −12, Europe as it was; Ryukyu,
  Ternate, the Uzbeks at Chimgi-Tura; Cempoala on the Gulf): 375 settlements. Without the Oirat war Ming swings — 124 by 1650 in one game, 25 in the next
  (Đại Việt 51) — and wins on time when it holds: count gains on time? its fall as an event (#65)? In this order:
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

