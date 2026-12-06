# TODO

What is still to do, by priority. Each item has a number that never changes — "do 26 and 31" — and a tag for its area and a
rough size (S, M, L). An item is deleted in the commit that finishes it: git history is the archive. New items take the next free
number. Moved here from GitHub issue #1 (its open items only) on 2026-11-21.

## Now


## Next

- [ ] #97 History events that do not take yet (experiments/, 38 and after): **the Qing** — their 40,000 men appear at Jianzhou, far from
  Beijing: put them at Shanhaiguan; cede Liaodong to the Later Jin even after a peace between them; raise a share of Beijing's region
  for the Qing. **The Dutch** — the Republic rises in Amsterdam alone, about 2,500 men, and is crushed every time: Brussels too or a
  bigger share, walls on Amsterdam (its water defences), an English alliance (the Treaty of Nonsuch, 1585). **The Ottomans** — short
  again since the navy keeps squadrons from straits it is outmatched about: a probe of whether that leaves the Bosporus unheld.
  **Portugal** — gone in four of six games (experiments, run after 38), swallowed early, Castile over its 1500 size. **Peasant
  republics** — a common uprising's rebels taking all China (Nanjing, Xi'an: 89–124 towns by 1500), outside the history events. To do
  once most of the rules are in — maps, rules, AI, M


- [ ] #101 Armies by sea further: a voyage reaches a port at most three sea zones away (RULES.md §8, Sea lanes), and a longer one lands
  on the way and sails again — more zones in one voyage, on the world map at least (its oceans are wide), with the ships needed on the
  way — rules, M
- [ ] #102 The critic's notes on World 1440 (2026-12-06): the Crimean Khanate splits off in 1502, but Hacı Giray made it independent
  in 1441 (recognised by 1449) — 1502 is the sack of Sarai; *In history* gives England Scotland by 1650, but no Union of the Crowns
  (1603) event makes it, nor is there an Iberian Union (1580, broken 1640): two inheritance events; no Ōnin War — the Ashikaga stay
  one country through the Sengoku: a split into great lords in 1467 (optional); the Calusa sit in the Caribbean's Great Dying (95%
  in 30 years) but held out into the 1700s: North America's; the Inquisition's mechanic is the forced baptisms and expulsions of
  1492–1609 more than the Inquisition itself — only the name is debatable — maps, rules, S
- [ ] #104 The computer players think faster: less time a game day on the world map (dozens of countries, wide searches for roads
  and targets), so that 4× keeps up and a day's tick stays within its time — profile src/ai (simulate.js times a day), cache what
  does not change from day to day, spread the heavy thinking — AI, M
- [ ] #30 Hard and normal computer players — AI, L. The ground is laid: a game's level (src/ai/levels.js, games.ai_level, `fl.level`,
  `--level` in simulate.js and strength.js) and the lobby's choice, hidden (lobbylogic.js, AI_LEVEL_CHOICE); the hard level itself with #31
- [ ] #31 Smarter computer players, as the hard level (src/ai/levels.js) — AI, L. Bolder from 1550 and ganging up at 60% are in,
  and measured no stronger; harder peace terms were tried and taken out (experiments/, 30–31). Strength needs better choices —
  which wars, where to march — not bolder settings; the lobby's choice stays hidden till then (#30)

## Later

- [ ] #49 Support games of previous versions: replays (and what else needs them) of games played under an older RULES_VERSION, which are refused now — keep the old engines — replay, L

- [ ] #75 More technologies: a wider tree past the arms and ships (printing, navigation, banking, medicine, agriculture…), and steam
  engines — which came after 1650 (Newcomen 1712), so with a later end year or a later scenario — rules, M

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
- [ ] #89 The Atlantic slave trade (critic): the largest forced migration of the age, shaping West and Central Africa and the Americas
  after 1500 — not modelled; to be decided whether and how a game should show it — rules, M
- [ ] #68 Buildings and traits that differ by country: a country's or a culture's own buildings (a madrasa, a pagoda, a temple of the
  sun…) and traits (the Ottomans' janissaries, the steppe's horse archers, Venice's arsenal…), given by the scenario — rules, maps, L

