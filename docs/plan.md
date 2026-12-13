# LorConquest — Plan

The order in which the game gets built. The rules are in [RULES.md](RULES.md), the map in
[SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md), and how the software works in [design.md](design.md). This file
says what to build when, and how to tell each step is done.

**Status:** all seven milestones are built (2026-10-21). What is left is putting it online and playing it: see milestone 7's *Done*.

## How we work

- **Every milestone ends with something you can run and check.** It is done when its *Check*
  passes and `npm test` is green, not when the code is written.
- **The rules engine comes first, headless.** The server, the screen and the AI are built on an
  engine that already works and is tested without any of them.
- **The risky parts come early.** The real-time loop gets loaded with 44 countries in milestone 2,
  long before the real AI exists.
- **Docs move with the code.** A rule question answered while building goes into RULES.md; a
  design decision goes into design.md, in the same commit.
- **From milestone 2 on, games are saved and replayed from their command log,** so any change
  that makes the same commands play out differently bumps the rules version (design.md, *Saving,
  restarting, replays*).

## Milestones

| # | Milestone | You can… |
|---|---|---|
| 1 | The engine | run a scripted war in the terminal and read what happened |
| 2 | The live game | play armies on the map in the browser, against placeholder countries |
| 3 | Running a country | run a country's money, research, laws and fleets for decades |
| 4 | Diplomacy | declare wars with allies, sign agreements, make peace, take subjects |
| 5 | Computer players | play a whole single-player game against real computer countries |
| 6 | Multiplayer | play with up to 4 people, signed in, from the lobby |
| 7 | Finishing | watch replays, see the leaderboard, play it online |

---

### 1. The engine

The rules for armies, headless: no server, no screen, no AI.

**Delivers**
- **Project setup:** `package.json` with no dependencies, `node --test`, the folder layout, and a
  repo `CLAUDE.md` with the conventions from design.md.
- **Loading the scenario** from `scenario.json`, and the starting state from RULES.md §2:
  treasuries, cores, capitals, a sword-armed garrison in every settlement.
- **Time:** the day counter, the 365-day calendar, month and year boundaries; the seeded random
  numbers kept in the game state.
- **Commands:** the one validator, accept or reject with a reason; the command log.
- **Movement:** finding routes through land the army may enter; march times with river and pass
  delays at an even pace; stopping where an enemy stands; head-on meetings on routes; capturing
  undefended settlements; beginning sieges at defended ones; splitting and merging armies.
- **Battles:** the power formula with every weapon rule (pike and shot, cavalry, cannons and
  crews); defence and walls; losses; ties; armies fighting together; marching retreats; the
  3-month cooldown; the dead taken from population.
- **Sieges:** length, disease, sortie, storm with the d6 roll, surrender.
- **Supply attrition.**
- **War, minimally:** a table of who is at war with whom, set by a `declare war` command. Allies,
  agreements and peace wait for milestone 4.
- **Saving:** a snapshot of the whole game, and loading it back.
- **A runner:** `node tools/run.js <script>` plays a game from a script of commands at given days
  and prints what happened, as fast as the machine allows.

**Check**
- Tests for every formula, against the worked examples in RULES.md.
- A snapshot plus the commands after it gives exactly the state of an unbroken run.
- The runner plays scripted wars that read right, for example Bavaria taking Ulm, and a siege of
  Vienna with a sortie.
- A tick with every country's armies on the move is timed, so the budget is known before the AI.

**Decided at the start:** the engine is ES modules, and men are whole with losses rounded to the
nearest man (design.md, *The engine*).

**Done.** `npm test` checks the formulas against RULES.md on a tiny map with loaded dice, the
starting state, replays from snapshots, and four scripted wars on the real map (`test/wars/`:
Bavaria storming Ulm, a head-on meeting, a pass held at ×2, Vienna relieved and sortieing).
`tools/bench.js` puts a game day with every country at war at about 0.1 ms on average and 3 ms at
worst, against the 100 ms it has in play. The rule readings it needed are in RULES.md: turning back
and stopping, what retreating armies may do, relief forces, the cooldown, arrival ties.

**Not in it:** money, the shop, research, laws, fleets, diplomacy beyond war, the AI.

---

### 2. The live game

The engine running in real time on the server, shown in the browser.

**Started with** a sketch of the game screen, now design.md's *The game screen*.

**Delivers**
- **The server:** Express and Socket.IO, with LorCiv's `config.js`, `log.js`, the
  `app.js`/`server.js` split and test helpers.
- **One worker thread per game:** the 100 ms tick, the catch-up rule, pause; commands in, each
  tick's changes out.
- **Saving:** the command log and a snapshot every game year in SQLite (`node:sqlite`). A restarted server
  resumes every game at the exact day it was on.
- **Country colours:** picked by `tools/map.js` so neighbours differ, with a Colour column in
  SCENARIO.md to override (design.md, *The map on screen*).
- **The screen:** `map.svg` with lands coloured by owner, armies drawn and moving smoothly from
  their march data, the date, pause. Orders: select an army, move it, besiege, storm, sortie,
  split, merge. Previews (march time, whether an order is allowed) from the engine in the browser.
- **Per-player views:** each player gets the public changes and only their own private ones.
- **Placeholder countries:** the 44 others give random legal orders on the staggered schedule of
  the real AI, so the loop carries the real load.
- **No accounts yet:** a development page starts a game as any country.

**Check**
- A single-player game played in the browser: march, fight, besiege, take settlements.
- With 44 placeholder countries the tick stays inside its budget, measured and logged.
- Restarting the server mid-game resumes it at the same day, with nothing lost.

**Depends on:** 1.

**Done.** `npm test` boots the real server on throwaway databases and plays games over sockets: a
player's view holds no dice and no other country's treasury; commands are always the player's
country's; the client's copy, kept from each day's changes, matches the game exactly; leaving
pauses the game; a restarted server resumes it at the same day with the same state, and the saved
log alone rebuilds it from the seed. With 44 placeholder countries a day takes about 0.4 ms in its
worker, logged as `game.timing`, against its 100 ms. Not checked by machine: the screen in a
browser — there is none in the development container — so the first game played by hand is the
real check of the page.

---

### 3. Running a country

Everything a country does apart from fighting and diplomacy.

**Delivers**
- **Money:** settlement money, tax and its uprising chance, upkeep, paid monthly; the bank, loans
  and default; debt and bankruptcy.
- **Research:** the slider, choosing a tech, libraries.
- **The shop:** buildings, weapons and cannons into the reserve, equipping armies, people,
  sharpshooters at passes, ships at ports.
- **Raising forces:** soldiers and cannon crew trained in core settlements (faster in the
  capital); mercenaries; sending men home.
- **Conscription laws** and the army and navy caps.
- **The land:** population growth, coring and courthouses, special coring, losing and naming a
  capital.
- **Random events:** harvest, plague, peasant uprisings with their rebel armies.
- **Fleets:** sailing between zones, ports, crews, blockade, patrol, naval battles, crossing
  straits.
- **Panels on screen** for all of it.

**Check**
- Tests for every formula, against RULES.md's examples and tables.
- A country run for 50 game years in the browser: its money, research and army add up by hand.

**Decided first:** the starting ships are one fleet of cogs in the capital's port (or the lowest-numbered
port); a captured settlement stays core for every country that had it core (both in RULES.md).

**Depends on:** 2.

**Done.** Every rule above is in the engine, with tests worked out by hand on a tiny map with a sea, two
ports, a strait and a region, and a script that runs Bavaria for three years on the real map. The state of
a game with a country running its economy replays exactly from its commands. A random-play fuzz of 40
games of 20 years each found one real bug (a company of mercenaries that all deserted left an empty army
behind), now fixed and tested. A game day with everyone at war and all of this takes about 0.15 ms
against its 100 ms; with 44 placeholder countries a server game takes about 0.5 ms. The Country, Shop and
Research tabs, the fleet panel and an army's equipment are tested against a fake element; as in milestone
2 the page itself has not been opened in a browser.

---

### 4. Diplomacy

All of RULES.md §10, and the end of the game.

**Delivers**
- **War:** declaring it; defensive allies and guarantors joining; calls to arms as questions with
  a deadline (an unanswered human joins after 6 months).
- **Agreements:** both alliances, guarantees, military access, non-aggression pacts, truces;
  breaking them; neutral land closed.
- **Subjects:** vassals and protectorates, tribute, breaking free.
- **Peace:** terms of settlements, money and subjects. Computer countries answer by the formula;
  offers between humans wait with a deadline.
- **The computer countries' side, as rules:** warmonger scores, opinion, accepting proposals,
  coalitions, subject demands.
- **The Empire:** the proposal and the League.
- **Victory:** 45 settlements or the end date.
- **On screen:** the diplomacy panel, offers, notifications.

**Check**
- Tests for every formula and every way into and out of a war.
- A scripted diplomatic run: a war that pulls in allies, a coalition forming against a warmonger,
  a peace, a vassal breaking free, an Empire proposal.

**Depends on:** 3. It comes before the AI so the AI is built once, on the complete rules — the
computer countries' *answers* are rules and work here without it.

**Done.** All of §10 is in the engine except the historical scenario's Emperor machinery (design.md §2): wars between
pairs with their records, calls to arms, peace with terms and the war score, agreements and breaking them, subjects and
tribute, demands, the Empire proposal and the League, opinion, coalitions, the warmonger score, victory and the end of a
game, and the starting wars and agreements of a scenario (the historical one opens with 5 wars and 13 agreements). A
human is asked and has 6 months; a computer answers at once. The Diplomacy tab shows the engine's own formulas as
previews. A random-play fuzz now includes diplomacy on both scenarios (two big sweeps clean); it found four real bugs on
the way — a ghost army left by deserting mercenaries (milestone 3), an army "friendly" with an enemy it joined a war
against, rings of overlords, and a command that hung a finished game — all fixed and tested. As before, the page itself
has not been opened in a browser.

---

### 5. Computer players

The real AI, replacing the placeholders.

**Delivers**
- **The computer player:** reads the state and sends commands like a human, inline in the game's
  worker, on the staggered schedule, within the tick budget.
- **The three layers:** strategy (yearly), operations (every 15 days), reflexes (the tick after
  an event).
- **The caretaker,** for a disconnected human's country.
- **A simulation tool:** many AI-only games, headless, at full speed, with win rates by country —
  and an `experiments/` folder for what we learn from it, as in LorCiv.

**Check**
- AI-only games run 1440 to 1650 without errors, inside the tick budget.
- Computer countries expand, ally against warmongers, make peace and use their money sensibly.
- A single-player game against them is a game.

**Depends on:** 4.

**Done.** `src/ai/` is the computer player: a character per country, and thinking every 15 days on a day of its own, a think that
raises and arms soldiers, hires mercenaries in war, runs the economy from a shared budget, asks for peace on terms the
other side's formula will accept, plans and declares wars it should win, proposes alliances and pacts, and musters,
marches, besieges, storms and sorties; the tick after a siege or a war it looks at its war again. The caretaker defends
and answers calls to arms only; the full AI can be handed a human's country (`rooms.setCaretaker`; who does that when is
milestone 6). `tools/simulate.js` plays AI-only games headless on worker threads and reports wins, wars, peaces, captures,
refused commands and timing; what it showed, and what was changed because of it, is in `experiments/`. The check as run:
games from 1440 to 1650 on both scenarios without an error or a broken invariant (`test/ai/ai.test.js`, and sweeps of
24 and 8 games), about 1 ms a day for 45 computers on the Mitteleuropa map and 3 ms on the historical one against the
100 ms; about 17 wars (and 7 joined), 23 peaces and 34 conquests a game, ten different winners in 24 games, and the commands alone
replay each game exactly. Found on the way, and fixed in the engine: a country with no land left went bankrupt every
month for ever (rules version 4, RULES.md §2). Not checked by machine: whether a game against them is *fun* — that is the
first game played by hand. **Not in it:** fleets and naval war, cannons, and the historical scenario's Emperor.

---

### 6. Multiplayer

Up to 4 people in one game, signed in.

**Delivers**
- **Accounts and sessions** from LorCiv: the database layer, login, the page shell.
- **The lobby:** tables, picking free countries first come, the host starting with seats still
  open for the computer.
- **The game rules for people:** the setup minute; disconnects (caretaker at once, the full AI
  after 2 minutes); taking a country back; the game ending when no human is left; single-player
  games paused and resumed another day.
- **Chat.**

**Check**
- Four browsers play one game.
- One player's connection is cut and restored, before and after the 2 minutes.
- The server restarts mid-game and everyone reconnects to it.

**Depends on:** 5 (the caretaker and the takeover need the AI).

**Done.** Accounts (name and password, scrypt, a session cookie the database knows only by its hash, the same-origin check and
throttles), the lobby (open a table, take a free country, start with the computer in the rest, or play alone), and the rules
for people as RULES.md §1 has them: the setup minute, no pauses (a pause by vote came later), a caretaker the moment a player is away and the full computer
player after two minutes (shortened to a few hundred milliseconds in the tests), the country back at once when they return,
quitting, the game ending when nobody is left, and a restart that leaves every player away until they reconnect. Chat per
game. `npm test` plays these over real sockets with several users: tables and seats, each player seeing only their own
country's private part and commanding only it, the minute, presence in every order, the computer's commands marked as such,
abandonment three ways, and a restart mid-game. The pages (`login.html`, `index.html` as the lobby, `game.html` with the
people, the countdown, chat and a leave button) are tested only for what can be without a browser — their logic, that every
element and import they use exists, and that they obey the content security policy. **Not checked by machine:** four
browsers actually playing; the pages have still never been opened in one. **Not in it:** friends, profiles, spectators, and
the privacy and terms pages (milestone 7).

---

### 7. Finishing

**Delivers**
- **Replays** of finished games from their command log, checked against the rules version.
- **The leaderboard,** ranking the humans of each game.
- **Online:** the deployment, health check and nightly backup from LorCiv's setup; terms and
  privacy pages.

**Check:** the game is online, and a finished game's replay ends exactly as the game did.

**Depends on:** 6.

**Done**, but for the first half of its check. **Replays:** a game that ends stores the fingerprint of its final state and each
person's standing; the server gives a finished game's seed, humans and command log to anyone signed in (409 while it is going,
and under other rules than it was played under), and the replay page plays it over in the browser with the engine it has —
speed, a slider to any day, who is ahead, the events that mattered — and, at the end, says whether it came out exactly as the
game did. `npm test` checks that on real games: the server's rebuild from the log has the stored fingerprint, and the
browser's module reaches the same state from the start, from a seek back to a keyframe and in chunks. **The leaderboard** ranks
people over the games they finished (firsts among the people in a game, average place, victories; someone who quit is placed
last). **Online:** `/health` (database, disk, and a game whose loop has stopped), a daily sweep of old chat and unstarted tables,
`tools/backup.js` and `scripts/backup.sh` for the nightly B2 backup, `tools/user.js` for passwords and account deletion,
`trust proxy` behind Caddy, `.env` support, the terms and privacy pages (with a test that holds what they say about logs and
chat true), and `docs/setup.md`, the whole deployment on the shared EC2 machine. Single-player games are now let go from memory
when their player has been gone ten minutes, and brought back when they return, as the design always said. **Not checked by
machine, and not done:** that the game is *online* — nothing here can deploy it; the domain and the contact address
(`lorconquest@lorand77.dev`) on the legal pages are guesses to confirm — and that four browsers, or any browser, play it.

## After the milestones: Europe 1440

**Released.** A third scenario, all of Europe in 1440 (scenarios/europe-1440): 445 settlements, 118 countries, drawn from real
geography by `tools/make-base.js`; religions and the Reformation, 35 regions to proclaim (the Roman Empire with part of its land),
17 achievements of its own. Balanced by experiment (experiments/README.md, 24): 227 settlements win, about half the map as on
the others, the warmonger scale 0.5, x = 3. Checked by machine: the suite's computer-only games on it (60 years, 6 seeds:
invariants every month, exact replay, the time per day) and simulations of whole games. Not checked by machine: that it plays
well in a browser — played by hand. Since then, on it and the historical map, the Empire's crown in stages (design.md, *Open
questions*), all three stages built: the Emperor, the seven electors and the elections with promises; Imperial Authority, Defender
of the Empire and the free cities' dues; the ban and the five reforms.

## After the milestones: Italy 1440

**Released.** A fourth scenario, a battle of Italy in 1440 (scenarios/italy-1440): 71 settlements and 20 states, every one Italian but
Aragon, on a map smaller than Mitteleuropa's, drawn by `tools/make-base.js` from Europe's coasts with Italy's drawn finer. Won by
reuniting Italy: two thirds of it, 48 — and a long game needs the same, held 2 years (a long game's number is now the larger of 60% and
the scenario's). Two wars of 1440 open it (Lombardy, Naples), 4 regions to proclaim (the Kingdom of Italy with half the peninsula, Rome
and Milan), 9 achievements of its own. A first version of 148 settlements was taken out as too big. Balanced by experiment
(experiments/README.md, 32–33): seven different winners in 20 computer games, none more than 5. Not checked by machine: that it plays
well in a browser — played by hand.

## After the milestones: Europe 1440: Compact

**Released.** A fifth scenario, all of Europe in 1440 on a smaller map (scenarios/europe-1440-compact): 133 settlements and 53 states,
the large map's towns where they really are but one for about 550,000 people, at 3 km a map unit. Made from the large map's data.js:
its 53 states that matter most, the others folded into their neighbours; cities only the great towns of 1440; seeds pulling borders
back to 1440's; the Empire with its seven electors, religions, six wars of 1440, 21 regions to proclaim and 10 achievements of its own.
Two checks guided it (experiments/README.md, 34): whose land each of the large map's 445 towns lies in, and each country's share of the
map's people against its share of Europe's. Balanced by experiment: France 7 of 20, England 6, Burgundy 4. Not checked by machine: that
it plays well in a browser — played by hand.

## After the milestones: World 1440

**Released.** A sixth scenario, the whole world in 1440 (scenarios/world-1440): 381 settlements, 17 colony sites and 183 countries on
a map that wraps round — Europe as on Europe Compact, the rest drawn by `tools/make-base.js`. Won at the end, 1650, by the highest
score (RULES.md §10: the share of the world's land, people, wealth, research, army and navy, times wealth a head, plus the gain since
1440), or at once with 188 settlements. History in it as events of the age, 57, each only if a country has come to look as it did then
(the late Ming's and the Wars of the Roses' for people only: the computer's always); no wars of choice for Ming, the Mamluks, Joseon,
Castile till 1474 and France in its wars of religion; the Atlantic trade, the Great Dying, missions and the Inquisition, conquests
across the ocean by date; 33 regions to proclaim and 22 achievements of its own. Balanced against history (experiments/README.md,
36–42; `tools/history.js`, six games): Castile and Aragon 46 towns in 1650 as in history, the Qing 48 of its 59, the Ottomans 23 of
27; France still about twice its 17 and Portugal short (TODO.md #97). Played by hand in a browser as Ming, Castile, England and France:
a person's chain of vassal demands and a default the day of the loans closed (the scenario's own switches), the play made lighter
for a map of 600 armies.
