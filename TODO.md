# TODO

What is still to do, by priority. Each item has a number that never changes — "do 26 and 31" — and a tag for its area and a
rough size (S, M, L). An item is deleted in the commit that finishes it: git history is the archive. New items take the next free
number. Moved here from GitHub issue #1 (its open items only) on 2026-11-21.

## Now


## Next

- [ ] #115 Achievements: how rare each is — the share of players who have it (of the accounts with a finished game), under each
  achievement on the profile; and a colour of its own for the rare and hard ones (by that share, or marked by hand in catalogue.js) —
  achievements, S

## Later

- [ ] #49 Support games of previous versions: replays (and what else needs them) of games played under an older RULES_VERSION, which are refused now — keep the old engines — replay, L

- [ ] #75 More technologies: World 1440 has six of its own (field artillery, reiters, cuirassiers, quarantine, silver smelting, navigation: RULES.md §4, a scenario's own in
  costs.js); more to come — printing, banking, navigation — and perhaps the other maps' too, whose leaders finish the
  tree in the 1520s; steam engines came after 1650 (Newcomen 1712), so with a later end year or a later scenario — rules, M

## Ideas

- [ ] #97 World 1440 against history — good enough for now (2026-12-23); what is left (experiments/, 43–47; tools/history.js, six games, last run 2026-12-22, towns by
  1650, the games' mean against history): too big — England 16.8 against 5, Austria 16.3 against 5, Vijayanagara 16.3 and Bengal 13
  where both were gone, Songhai 11.8 (gone), Đại Việt 8 against 5, the Timurids 3.2 (gone); Muscovy early (20.8 against 11 in 1550).
  Too small — Portugal 4.3 against 10, the Dutch 1 against 5, Sweden 1.2 against 4, Venice 1 against 3, Ethiopia 0.8 against 3, the
  Uzbeks gone before 1500 (0.2 against 3); the Bahmanis and the Lodis short in 1500. Near history: the Ottomans (28 against 27),
  Castile and Aragon (52 against 46), France (24 against 17, from 32), the Qing (62 against 59), Japan and Korea — maps, rules, AI, M
- [ ] #30 Hard and normal computer players — AI, L, shelved. The ground is laid: a game's level (src/ai/levels.js, games.ai_level,
  `fl.level`, `--level` in simulate.js and strength.js) and the lobby's choice, hidden (lobbylogic.js, AI_LEVEL_CHOICE); the hard level
  itself with #31
- [ ] #31 Smarter computer players, as the hard level (src/ai/levels.js) — AI, L, shelved. Bolder from 1550 and ganging up at 60% are in;
  none of what was tried measured stronger — harder peace terms, cavalry, detachments, siege forces, armies on every border
  (experiments/, 30, 31, 48). Strength needs better choices — which wars, where to march — not other settings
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

