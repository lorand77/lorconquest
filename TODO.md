# TODO

What is still to do, by priority. Each item has a number that never changes — "do 26 and 31" — and a tag for its area and a
rough size (S, M, L). An item is deleted in the commit that finishes it: git history is the archive. New items take the next free
number. Moved here from GitHub issue #1 (its open items only) on 2026-11-21.

## Now


## Next


## Later

- [ ] #49 Support games of previous versions: replays (and what else needs them) of games played under an older RULES_VERSION, which are refused now — keep the old engines — replay, L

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
