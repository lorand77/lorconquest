# LorConquest — Design

How the software will work and why. The game's rules are in [RULES.md](RULES.md), the map in
[SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md) and its data file [scenario.json](../scenarios/mitteleuropa/scenario.json); this file is about
the program that runs them. When a decision changes, change it here.

**Status: built through milestone 6** (see [plan.md](plan.md)); what each part does is in its section
below, written when it was built. LorCiv (a turn-based game on the same stack) was
the reference for the approach and the source of what was reused.

---

## 1. What is decided

### The game in one paragraph

Real-time grand strategy you can pause in single player: one game day every 0.1 s, a game year
in 36.5 s, 1440 to 1650 in about two hours. 45 countries on a map of 87 settlements, up to 4 of
them human, the rest run by the computer. Almost everything takes months — a march about 10 s,
training 9–18 s, a siege longer — so a network delay of 100–200 ms is a day or two of game time
and does not matter. This is not a fast RTS: no client-side prediction, no rollback.

### Stack

LorCiv's, nearly: **Node 24, Express 5, Socket.IO, SQLite through Node's built-in `node:sqlite`,
plain JavaScript in the browser** — no bundler, no framework, no build step. Express and Socket.IO
are the only dependencies.

- The game is small — 87 settlements, 45 countries, a few hundred armies and fleets — so the
  processor is not the limit; keeping the clock steady is. Node does that well with one thread
  per game (below).
- One language on both sides: the browser can use the same rule code for previews (what a
  purchase costs, how long a march takes) without ever deciding anything.
- Socket.IO gives rooms, replies to messages and automatic reconnects, which a live game needs.
- LorCiv's generic parts — accounts, sessions, database layer, logging, page shell, deployment —
  carry over (see *Reuse from LorCiv*).
- `node:sqlite` rather than LorCiv's `better-sqlite3`: the same synchronous prepared statements,
  with no dependency and no native module to compile and rebuild (LorCiv's setup notes warn about
  that twice). It has no transaction helper, so the database layer has its own, and LorCiv's
  session store, made for `better-sqlite3`, is replaced by a small one of our own (milestone 6).
  Node's documentation does not call it stable yet; we pin Node 24.

Considered and not chosen: TypeScript (would need a build step for the browser), Colyseus (a
multiplayer framework that dictates how state is declared and offers nothing for command logs or
replays), a Go or Elixir server (built for far more load than this, and the rules could not be
shared with the browser), and one player's browser hosting the game (the game dies with the tab).

### The server runs the game

The server holds the only real copy of each game: the clock, the rules and the computer players.
Players send **commands** ("move army 12 to Prague", "set tax 2.4"); the server checks each one,
applies it and sends every client what changed. Clients draw the game and send commands — never
more.

Not chosen: clients running the same simulation from the same commands. That needs every
browser to compute bit for bit what the server does, and each slip is a desync that is hard to
find. With the server alone running the rules, only Node has to agree with itself.

### Players

- **Single player:** one human, free pause, four speeds — ½×, 1×, 2× and 4× (RULES.md §1). Leaving pauses the game;
  its snapshot is saved, its worker stops, and it is rebuilt when the player comes back, the
  same way as after a restart.
- **Multiplayer:** up to 4 humans, the computer running every other country. Each player picks
  a free country, first come; the host may start with seats still open, and the computer takes
  them. For the first minute the clock stands still while players look around and give first
  orders; after that it pauses only by vote, and any player continues it (RULES.md §1). Players can chat, as in LorCiv.
- **Disconnects** (multiplayer): a **caretaker** takes the country over at once; after
  **2 minutes** away the full computer player does. A player who comes back takes the country
  back at the next tick. The 2 minutes is a server setting, tunable without touching the engine.
- **A multiplayer game ends when no human is left** — every one has quit, or been away longer
  than 2 minutes.
- **A computer country can win** (SCENARIO.md, *Victory*); then every human loses. The
  leaderboard still ranks the humans of a game among themselves.

**What was built** (milestone 6; `src/auth/`, `src/game/rooms.js`, `socket.js`, `routes.js`, `public/index.html` and `login.html`):

- **Tables** (on the page they are called **rooms**; in the code and the API they stay tables, since `rooms.js` already names
  the games that are running). A game starts as a table: a person opens one on a scenario in the seat of a country; up to three more take a
  free country each, first come; the host starts it whenever they like, and the computer plays every country nobody took.
  A table is a row of `games` with status `lobby`, its seats rows of `game_seats`; starting it makes the seats the
  game's humans for good (the same list a replay is given). One person, one seat per game; a seat can be given up
  until the start (the host cancels instead). "Play alone" opens a table and starts it at once.
- **Single player** (one seat): free pause; the last socket leaving pauses the game and it waits, resumed whenever the
  player opens it again, after a restart too. Its speed (`speed`: ½, 1, 2 or 4) changes only the worker's wait between days,
  never what a day does, so a replay is the same whatever speeds it was played at; it is not saved — a game brought back
  runs at 1×. A day at 4× has 25 ms, still well over the slowest day's cost.
- **Several people:** the clock stands still for `SETUP_MS` (a minute) from the start while orders are accepted, then runs,
  and stops only when its players vote for it. Everyone begins *away*, with a caretaker, until their page joins.
- **A pause by vote** (`rooms.js`, `askPause`): one player asks; the game runs on while those *present* vote, `PAUSE_VOTE_MS`
  (10 seconds) at most. More than half of them, the asker a yes, pause it; the request is lost once that can no longer be, or
  when time is up, and its asker waits `PAUSE_RETRY_MS` (a minute) to ask again. People coming and going count at once — the
  vote is tallied again on every `presence`. Any player present continues the game, unasked, `RESUME_MS` (3 seconds) later.
  The vote, the pause and the countdown are the room's, not the game's: a pause changes when days happen, never what they do,
  so nothing of it is in the state, the log or a replay, and none of it is saved — a game brought back is never held, and
  one everyone leaves drops its pause and waits for its players as any other. `hold` tells everyone where it stands.
- **Away and back.** A player is "present" while any socket of theirs is in the game. The last one leaving makes them
  *away*: a caretaker defends at once and, after `AWAY_MS` (two minutes), the full computer player takes the country
  (*full*). Opening the game again, at either stage, gives the country back at once. `presence` tells the others. The
  worker is told by the message of milestone 5 (`{ type: "caretaker", country, mode }`).
- **Quitting** (`quit`) gives the country to the full computer player for good: that seat cannot be joined again.
- **A union** (RULES.md §10, `proposeUnion`) puts two people on one country. A seat keeps the country it took as its identity
  (`game_seats.country`: its row, its results, the replay's humans) and gains `plays` (`game_seats.plays`), the country it rules
  now; everything that rules or shows — orders, the private view and its socket room, presence, elimination, the result —
  follows `plays`. Who plays a country is worked out from all its rulers (`rooms.js`, `control`): its people while any of them is
  here, the caretaker while one is away and none has passed two minutes, the full computer player once every one has, or
  quit. On the union the absorbed person's page reloads and joins as the country it now rules. A country with several rulers
  proposes or accepts a union only once every ruler still in has given the order (`rooms.js`, `consent`): the orders are
  collected in the room, by what they are, and only the last goes to the engine; the rulers hear `consents` meanwhile. They
  are not saved — after a restart, the rulers agree again. Which country a union keeps is the engine's (`unionInto`), and so is its name, both names joined (`unite`); the map's bands of its
  members' colours come from the engine's record of who united with whom, `state.memory.unions` (`mapdraw.js`, `unionMembers`). The results rank rulers of one
  country together, in one place; achievements follow the country a seat rules (`analyze.js`).
- **Leading a revolt** (RULES.md §11; `src/engine/lead.js`, `history.js` `leadEvent`): a person leaves their country for its peasants'
  band, or for what one of its scenario's events made. The engine changes `state.humans` itself (`state.js`, `handOver`) and says so
  with a `led` event, on which `rooms.js` moves the seat's `plays`, as in a union, and the page reloads as the new country. So the
  state's humans may differ from the seats' first countries: the replay starts from the seats' (`game_seats.country`) and the logged
  order moves them again; the private views (`view.js`, `Changes`) and the game's end (`worker.js`, `isOver`) read `state.humans` as it
  stands, and the computer players skip those and the countries they were told of, but play one a person has left (`memory.left`). A person's rebels take only their armies' orders (`command-util.js`, `REBEL_ORDERS`) and are left
  out of the rebels' own moves; crushed, they are deleted as any rebels are, with an `eliminated` event for the seat. Risen as the
  Peasant Republic of the World (`riseAs`, `events.js` `worldWars`), the country carries `world`: its wars with every other country are
  opened, not declared, at the end of each day and of each order, like the rebels' (`rebelWars`); `commands-diplomacy.js` (`other`) and
  `commands.js` refuse any diplomacy with it; `fighting.js` (`capture`) cores what it takes.
- **Eliminated** (RULES.md §10): a player whose country loses its last settlement is *out*. They may open the game and watch
  to the end; the engine refuses their orders ("your country is no more"); they are placed after everyone still in, the later
  to fall first. When every player's country has fallen — in a single-player game, when the one has — the worker ends the game
  as a defeat: finished, with no winner, its result and fingerprint kept as for a victory, so it has a replay.
- **The game is abandoned** — status `abandoned`, its worker stopped — when every seat has quit or been away longer than
  `AWAY_MS`. A game won by a country is finished as before (a computer can win, and then every human has lost).
- **A change of rules.** A game going on under another `RULES_VERSION` cannot be brought back: at start-up the server
  ends every such game as `outdated` — in its people's games ("ended unfinished: the rules or the map changed"), with no replay and in
  no win rate, place or achievement. A table takes the rules version the server plays when its game starts.
- **A change of map.** A saved game names its towns by number; a scenario.json changed since the game began (a town added
  renumbers the rest) would put its armies, fleets and owners on other towns. A game keeps its map's fingerprint (`games.map_fp`,
  `scenarios.js`) from the day it starts, and at start-up the server ends one whose map has changed as `outdated` too, with no
  replay ("ended unfinished: the rules or the map changed"). The games begun before the fingerprint was kept have none, and go on.
- **Restarts.** Nothing about who is away is saved. A resumed multiplayer game runs on at once, every player away from
  that moment, so players have `AWAY_MS` to reconnect before the computer has their countries and, if none does, the
  game is abandoned. A resumed single-player game waits, paused, as before.
- **Chat** is per game: any seated player, 300 characters, five a few seconds, kept in `chat_messages`, the last 50 sent
  on joining.

**Accounts.** A person registers with a name (3–20 letters, digits, underscore; LorCiv's policy of reserved and offensive
names, converted) and a password (6–128 characters) and is signed in. Passwords are hashed with `scrypt` from
`node:crypto` (parameters stored with each hash). A session is a random 32-byte token in an `HttpOnly`, `SameSite=Lax`
cookie (`Secure` and a `__Host-` name in production); the database holds only its SHA-256, with an expiry of 7 days. REST
reads it from the `Cookie` header, so does the socket handshake. Logging out, or signing in again, ends the old session
and drops its sockets. Every request that changes something, and every socket, must come from the page's own origin;
login failures and sign-ups are throttled per address, and only two passwords hash at once. Games from before accounts
(the development page's) had no owner and are put away (status `aborted`) when the database is first opened by this
version.

**The caretaker** defends with the armies the country already has: it moves them within its own
and friendly land to meet invaders, sorties when the odds favour it, and joins wars its allies
call it into (refusing would end the alliance, which cannot be undone). It buys nothing, borrows
nothing, changes no setting, declares no war, makes no peace, signs no agreement and lets offers
from other humans expire. Nothing it does commits the player to anything they could not have
chosen themselves.

### Time

**One tick is one game day, every 100 ms.** The game day — an integer counted from 1 January
1440 — is the only clock the rules know; the engine never reads the wall clock.

- **The engine has no timer.** It exposes "advance one day"; the server's loop calls it every
  100 ms. Tests and AI-only simulations call it as fast as they like.
- **A late tick** is caught up by running the missed days at once, up to 5 (half a second). If
  the loop falls further behind, the backlog is dropped and game time slips behind wall time
  rather than skipping days.
- **While paused** (single player, the multiplayer setup minute and a pause voted for) the loop keeps applying
  commands, so purchases and orders show at once, but does not advance the day.

### One game, one loop

Every tick, in this order:

1. **Apply queued commands** in the order they arrived — humans, computer players and caretakers
   alike. Each is checked against the state *now*, not when the player clicked, so money spent in
   between is caught. The sender gets an accept or a reject with a reason. A person's command does not
   wait for this step: it is applied the moment it reaches the game, with the computer's orders still
   queued ahead of it, and its changes go out at once (`worker.js`, `applyNow`). Nothing happens between
   days, so the outcome and the log are the same as if it had waited — but a click is answered in a round
   trip, not up to a tick later. The computer players hear its events with the next day's (step 3).
2. **Advance one day:** marches and arrivals, battles, sieges, training. Monthly and yearly steps
   (money, supply, disease, growth, random events) run on their boundaries.
3. **Let the computer countries due this tick think.** Their commands join the queue for the next
   tick, like anyone's.
4. **Send each client one message** with the day's changes — compressed over 512 bytes (permessage-deflate,
   `src/app.js`): on the historical map a day is often several KB, ten times a second.
5. **Log** the commands applied this tick; save a snapshot once per game year.

A game is a single loop, so two commands never run at the same time. Concurrency inside a game is
only ordering: no locks, no races.

### Threads

- **The main thread** runs the web server, sessions, sockets, the lobby and the database.
- **Each running game has its own worker thread** with the engine, the loop and its computer
  players. A slow game slows only itself, a game that crashes does not take the server down, and
  games spread over every processor core.
- They talk by messages. **In:** commands (with the sender's country and a request id), players
  connecting and disconnecting, pause and resume. **Out:** each tick's changes (the main thread
  fans them out to sockets), replies to commands, commands and snapshots to save, game over.
- **The main thread owns the database** — one writer, and a worker never waits on the disk. A
  snapshot is tens of kilobytes once every 36.5 s; the command log is a few rows a second.

If there are ever too many games for one thread each, a fixed pool of workers with several games
each replaces it without touching the engine.

In the code: `src/game/worker.js` is a game's thread, and lists the messages each way at its top;
`src/game/rooms.js` starts the workers, saves what they send and passes it to the sockets
(`src/game/socket.js`). A game always starts paused — a new one waits for its player, a resumed one
for its player to come back.

### The computer players

**They run inside the game's loop, in the game's worker**, a few countries per tick.

- **A game has a level** (`src/ai/levels.js`): normal or hard, chosen by the host as the table is made, kept with the game
  (`games.ai_level`) and handed to `createAI` by its worker — and, if the host chooses, another for the Empire's members
  (`games.ai_empire`): a German state's computer player at that one, worked out at each think, as membership changes. A level is
  switches the layers read from a country's character (`fl.level`), not another AI. **Hard** grows bolder with the age — its aggression up to +0.3 from 1550 to the end
  year (`util.js`, `lateAggression`) — and gangs up on a leader at 60% of the victory target, not 75% (`leaderOf`). Six more tries on 2026-12-23 — cavalry where it is the stronger, detachments, siege forces, field armies on every border (at war, then at peace alone) — measured no stronger and were taken out (experiments/, 48). (A medium level that counted its allies, joined their sieges and fought on their front measured no stronger — allies
  on these maps meet a shared enemy from opposite sides — and was taken out: experiments/, section 30.) The lobby does not offer the
  choices yet (`lobbylogic.js`, `AI_LEVEL_CHOICE`); `tools/simulate.js` and `tools/strength.js` take `--level` and `--empire-level`.
  Commands are logged, so a level changes no replay.
- **Their dice are their own.** A computer player never draws from the game's random state
  (`state.rng`): its commands are logged and a replay applies them without running it, so if it
  drew from the game's dice, a replay's battles would come out differently. It seeds its own from
  the game's seed, its country and the day — and its schedule is a function of the day alone, so
  a restarted game picks it up with nothing saved.

- **A computer player is a player.** It reads the state and sends commands through the same queue
  as a human; it never changes the state directly. That keeps it honest, gives it the same
  checks, and lets it move to a thread of its own later if it grows heavy.
- **Staggered:** every computer country thinks every 15 days (1.5 s), on a day of its own, so that about 3 of the
  45 think in any tick. The days are given by size, once, from the scenario's map as it begins (`util.js`, `slotOf`): the largest
  country first, each on the day of the cycle with the least to think about so far, so two great powers never think on the same
  day and Europe's heaviest day holds about 30 settlements' worth of countries, not 64. Never changed in a game: a country moved
  would think once at a gap of other than 15 days. The period is the same for all, deliberately: with different periods a country would get more chances to
  plan a war or ask for peace than another (it began as 10–20 days, a side effect of the stagger, and was made equal).
- **Answers remembered for the day:** the computer players only read the state and give commands, applied on the next tick, so
  while they think (`createAI().orders`, inside the engine's `withMemo`, `memo.js`) a country's economy, its military power, its
  neighbours and the scores are worked out once and handed out as copies to every country that asks that day. Outside it
  nothing is remembered. The commands are the same, to the hash; on Europe a game runs about a quarter faster (the computer's
  own thinking about 40%).
  Besides answers, tables made once and handed out as they are to the helpers that copy what they give out of them
  (`memoTable`): the armies of each owner and at each place, its fleets and settlements, each overlord's subjects, each country's
  rebels — every one in the order a look through the whole state would give, so nothing comes out otherwise — and the leader and
  standings once for everyone. That halved the computer's time again on Europe (experiments/, section 28).
  Then the set of wars (`atWar`) and the fleets at sea by zone (`contested`), and in a war think each enemy army's place and power
  and each enemy town's situation, once for every host; the search of where its armies reach from a heap — about an eighth off the
  world map's computer, its worst days a sixth of what they were (experiments/, 41). Outside the memory the engine finds the
  blockading fleets once per economy (`blockaders`), and its daily check of subjects breaking free remembers each power for the loop.
- **Three layers**, so the expensive thinking is rare and the reactions are fast:

| Layer | How often | Decides |
|---|---|---|
| Strategy | about once a game year (~36 s), staggered | war targets, alliances, conscription law, tax, research, building plans, loans |
| Operations | every 15 days (1.5 s) | where armies go, sieges, buying men and weapons, peace offers |
| At war | every 5 days, on days of its own (`looksOn`) | its war alone, as a reflex sees it: marches, sieges, threats met in time |
| Reflex | the tick after an event | war declared on it, an enemy army entering its land, a lost battle, a chance to sortie, a call to arms |

- **Answering proposals is rules, not AI.** RULES.md §10 gives the formulas by which a computer
  country accepts peace, alliances, pacts and subject demands; the engine applies them in the
  same tick. The AI decides only what to propose, declare and do.
- **It can rebuild its plans from the game state.** A restart or a takeover from a human
  mid-game then needs nothing extra.
- **Budget:** a tick, rules and computer players together takes about 1 ms on the Mitteleuropa map and
  about 3 ms on the historical one (the slowest day about 15–30 ms), against 100 ms — measured by
  `tools/simulate.js`, which every AI-only game reports.
- Difficulty, and whether it means a slower reaction, is decided later.

**What was built** (`src/ai/`; `index.js` is the entry, `createAI({ seed, humans })`, whose `orders(game, events)`
the worker calls after each day and whose `setCaretaker(country, mode)` it passes on from the server):

- **A character** (`characters.js`, `util.js` `flavorOf`): the one its scenario gives it, varied a little each game — see
  *Characters and rivalries*, below.
- **A think** (`index.js`) is, in order: answer the questions put to it (`caretaker.js`), then the forces
  (`forces.js`), the economy with what is left of the budget (`economy.js`), diplomacy (`diplomacy.js`) and
  war (`war.js`). The forces and the economy share one budget (the treasury less a reserve of a third of a year's
  money, or a tenth at war), so a think never orders what it cannot pay.
- **Economy:** tax 2, a little more at war and 2.5 when in the red (3 when it is also losing money); the research slider by what the treasury
  allows, and 0 once there is nothing left it wants to research (under 50% the slider adds to the money); the research order (guns, sharpshooters, the trace italienne, then a scenario's own — given up for a gun the moment one opens — then ships: at once for a country facing a stronger fleet at its ports, else once the guns and the scenario's own are all in hand, but those still waiting for their year, for a country with a port — the R it would bank idle goes to the whole tree); the law by
  threat (`lawFor`): Standing army at war or under threat, Militarized against a stronger enemy or two, Mass levy for a war
  fought for its life (an enemy side twice its strength, a core town besieged, a quarter of its first towns lost) and Scrape the
  barrel for a last stand (its capital besieged or lost, or half its cores gone, against 2.5 times its strength) — those two only
  if two years of their cost are covered by its treasury and loan room; up when the rules allow, down from those two as soon as
  the danger passes and the rules allow (a year), from the milder ones after a year of peace; loans only in war, repaid when fat. **In distress** — in the red *and* losing money, as a
  country is that borrowed in a war and then lost its land — it sends home soldiers above its law's cap — as many as stop the loss and pay the debt within the year, not all of them — and, after a
  year in debt, defaults on its loans (the rule that allows it once in 20 years), rather than sit in debt until interest eats it; courthouses, then libraries, workshops,
  markets and walls from the surplus.
- **Forces:** soldiers up to the law (most of it in peace, all of it at war or under threat), the last of it by the hundred
  once there is room for fewer than 1000; the unarmed armed with pikes (a third of the armed) and the best shot researched; old
  swords and old guns (hand cannons, arquebuses: the worst first) replaced with the best gun when rich, the pikes kept — till it is
  rich and has muskets: then muskets alone, raised with them, the unarmed armed with them, and an army's pikes all made muskets at
  once when the money is there for every one (some only would leave it under a third: RULES.md §5); mercenaries — which
  stand on top of the army cap — hired in a war as money allows, and already while a war is being prepared, once its hosts have gathered (on the
  target's border: they come in a month, in time for its first battles), and sent home in peace; sharpshooters at the
  passes facing others; and what is left of a hoard buys people, so money is used and not piled up.
- **War:** every settlement keeps a garrison — at war sized to the threat (`garrisonNeed`: the enemy forces within 60 days no
  stronger than it behind its walls — a storm a coin flip at best for them, none from a computer player; 1.5% of its people with none near; the usual floor if even all it has could not hold it), else 4% of
  its people where an enemy could come from and 1.5% inland; the
  armed men over that split off, gather at a staging settlement beside the front — a core town beside an enemy, else a town of its
  own beside a real one (a foothold overseas: Castile's Peru against the Inca), else for a war it plans its town nearest the
  target, else where its scenario's events foretell it a war or men (below), else the capital — and merge into one host. A planned
  war is declared only once three quarters of the men in the field have gathered there (`util.js`, `gathered`), a year at most,
  else the plan is dropped: declared after 40 days wherever the host was, the Ottomans began wars on Hungary with theirs at Aleppo. The
  host marches on the settlement with the best value for its days — by storm if it outmatches the garrison
  ×1.2 (×1.8 behind walls) by a margin, else by siege — or on an enemy army it is much stronger than, or to the
  relief of a besieged settlement of its own (or an ally's our enemy besieges, a little after its own) — an enemy town an ally
  besieges or marches on worth half as much again, so allies at war together fight one siege, not two — or, before any siege, to a town of its own an enemy force is marching on and would
  take, if the host gets there first and makes it hold (a host standing in such a town, which would fall without it, stays; a core
  town no host can reach in time gets mercenaries, if they arrive first and the money and the cap allow). Garrisons sortie when
  they outmatch the besiegers; an army shut in a
  besieged settlement (`besiegedIn`) is never given a march, which the engine refuses. All of it is
  read from the state and nothing is remembered: a split gives an army its id only when applied, so the think
  that splits is followed by one on the next tick (the reflex layer) that moves what was made.
- **Siege guns, posts, the capital, the navy** (`src/ai/forces.js`, `war.js`, `economy.js`, `navy.js`): in a war with a
  real country it buys cannons — a hundred × x once its law allows 2,000 soldiers, up to three hundreds — and a host takes them
  on in whole hundreds (only full hundreds shorten a siege or batter walls), up to 40% of its men as crew; its choice of sieges
  and storms counts them. A host at a pass held by an enemy post storms it when clearly the stronger, and one whose way runs
  through such a pass stops there first to do so. A country that loses its capital names its largest city the new one. At
  sea it builds only cogs, and only for the straits between its land and an enemy's — 10 ships in the strait's zone,
  sailed there a zone at a time or bought in a port it holds there — and for a landing, only when no enemy is in reach by land or
  strait: the two ends of the shortest way by sea from a port of its own to the nearest enemy's are held with the fleet it has,
  never with cogs bought for it, and its armies, finding the route open, sail (its march estimates count voyages wherever its
  ships hold the sea) — and patrols only where enemy ships are at sea and its
  side has 1.3 times their power, going back to port when outmatched or alone; it researches warships it would not build only once its guns are all in hand (`economy.js`, `nextTech`).
  **Across the open ocean** (a world map): a country with ports a voyage across it starts from — one of those its
  scenario says *Sail for the Indies*, where it names any (`util.js`, `sailsForIndies`) — researches carracks
  first from 1460; from 1492 — or the year its scenario gives it, *Across the ocean*: England 1585 — the countries of the far side are targets beside its neighbours — all their land and their riches
  (a treasure still with its first lords, a silver mine at half its yearly yield, counted as people)
  worth half again (`diplomacy.js`, `overseasOf`, `OVERSEAS`) — every country on the far side's land, the inland empires too (`util.js`,
  `farLand`), a treasure at a fifth of its gold; a portless foe is landed on through a port of its own over there, and its armies count a
  treasure still with its first lords in what a town is worth to march on (`war.js`); for such a landing it keeps carracks and cogs in separate
  fleets, sails one with no cogs over, never the home end's last ten, and buys carracks at home for what it lacks (`navy.js`).
  **The spice ports** (RULES.md §6, *Spices*): from 1492, with carracks, a country that sails for the Indies counts the holders of the
  spice ports among its targets — what their ports would bring it a year (`util.js`, `spicePortsFor`), where its navy is half again
  theirs (`diplomacy.js`, `spiceHoldersOf`) — and at war with one sends its strongest free fleet to the richest port, a zone a think,
  to blockade it and take its money; a spice port comes first among the ports a fleet blockades (`navy.js`). Where the scenario names those *First to the
  Indies* (World 1440: Portugal from 1490), they go from their year with a navy as strong as the holder's, the rest from the scenario's
  later year (`util.js`, `spiceFirst`); and none makes peace with a holder while its fleet blockades the holder's spice port, unless the
  war goes badly (`peaceTerms`).
  **A sea ban** (SCENARIO.md, *Sea bans*: the Ming's haijin until 1567): the computer buys no ships for the country before the year, and
  sails what it has (`util.js`, `seaBanned`) — the computer's choice only, not a rule: a person playing it, or the computer looking after
  a person's country while they are away, may build.
  **Tributaries** (SCENARIO.md, *Tributaries*: Ming's Joseon, Đại Việt, Ayutthaya…): the computer never declares war on a country's
  tributaries nor joins a war against them (`diplomacy.js`, `bound`, beside pacts and alliances); attacked by one, it fights back — the
  computer's choice only, as the sea ban is.
  **No wars of choice** (SCENARIO.md: Ming after Tumu; Castile till 1474, France 1562–1598, its *From* and *Until*): the computer declares no war but on a country holding one of its core towns
  (`diplomacy.js`, `bestTarget`), joins no protectorate's attack, besieges and storms only its own cores, and marches neither to nor by way of an enemy town that is not — the march would stop there and take it, by siege or empty; a host standing at one goes home (`war.js`; the Ming chased the Later Jin home to Jianzhou and ended them), and asks in a peace
  for those and money (`peaceTerms`) — `util.js`, `content` and `mayWant`. A war its scenario's events declared is not of its choice: in
  that one it takes any of the enemy's towns, as anyone would (`eventWar`: the Inca, held back till 1463 from wars of their own).
  An army counts as a garrison only in a settlement of its own country: one at a pass or before an enemy town is a host,
  given orders like any (`util.js`, `garrisons`).
- **The rest of what a player can do** (the same modules): a region it can proclaim it proclaims; in peace and free of loans it
  puts what is left above three reserves in the bank, and takes it out in a war or when the treasury runs thin (the bank counts
  towards its research spending); soldiers are raised armed (pikes to a third of the armed, then shot) when the money is
  there; an army marching into the land of a country it is no longer at war with stops. Peace terms: far ahead it asks the
  freedom of the loser's subjects and, twice the loser's size, the loser as vassal or protectorate; losing to a country twice
  its size it offers to be its protectorate before it gives up land — one such offer a think. It asks a neighbour for
  military access when an enemy cannot be reached otherwise; a friendly country guarantees a much weaker neighbour that
  borders its rival; it cancels access it gave to a rival or to the enemy of a friend; a very warlike one may break a pact
  with a rival it would crush, and plans the war — never one its scenario began with (the truces of 1440 held). At sea, at war: it blockades the richest enemy port of a zone where its side
  is 1.3 times the stronger (patrolling once every port there is blockaded, or when enemy ships are at sea), merges idle
  fleets in one place (not while a strait is short of ships), splits off what a strait needs from a big fleet, and only
  against a stronger enemy fleet where it holds a port builds and researches warships better than cogs (`navy.js`,
  `navalNeed`).
- **Readying for what its scenario foretells:** a war a scenario's event will declare for it, or men one will raise for it (`util.js`,
  `foretold`), it readies for as for a war of its own. Two years before the war's year it makes peace with everyone else but a foe of a war its events
  declared, which is not ended for the next (a plain peace
  as soon as it is even, terms as soon as it is losing, no waiting for more when winning), plans no war of its own and seeks no pact
  with the target; from a year before, it raises soldiers to the full law, puts the law up as against an enemy already (short of the
  two harshest, whose unrest only a war for its life is worth), buys cannons, readies the straits and the landing for the target as
  for an enemy (the ships there, carracks bought for the ocean: no blockade before the war), and musters its hosts — where the event's
  men are to be raised (Selim's army at Aleppo, the Qing's banners at Shanhaiguan), else at its town nearest the target's land that
  its armies can reach; in the last 90 days it hires mercenaries, who come in a month. Men foretold with no war, at peace, only move
  what hosts it has to where they are to be raised. A front at war comes first: the staging settlement stays beside it. Nothing is
  readied once the event's year has come: one whose test failed on 1 January may still fire in its window, unreadied. And it makes
  none of the countries its events will declare war on its subject, by a demand or in a peace, before they do (`util.js`,
  `eventTargets`): an event declares no war on a subject, and the Inca's protectorates over the Charka and the Chincha kept
  Pachacuti's conquests from coming.
- **Settlements count:** victory counts settlements, not people, so the computer values each settlement in itself — a border
  settlement weighs its people plus a town's worth (`diplomacy.js`, `TOWN_WORTH`) in choosing whom to fight, a target 10 points
  above its people in choosing where to march — takes the smallest towns first in a peace (the same price buys more), and gives
  one settlement rather than several when one will do.
- **Racing for the win:** a front-runner — 60% of the settlements to win, or one of the two ahead in the last 30 years before
  the end year (`util.js`, `racing`) — plays as if 0.3 more aggressive (wars sooner, two at once if warlike, fewer pacts, more
  warmonger borne) and asks up to 9 towns in a peace, not 6; it looks for its next war at every think and declares without the
  40 days of preparing (but not before its hosts have gathered), and winning a war it fights on three years before it offers terms.
- **Restless after a long peace, zealous against another faith:** a country at peace grows restless from its tenth year without a
  war to its fortieth (`util.js`, `restlessOf`, worked out from the game's memory of each pair's last war): it looks for a war
  up to 0.07 more often a think and takes it at up to a quarter worse odds — so the long peaces of a settled map end. On a map
  with religions a neighbour of a faith it regards badly is worth up to half again as a target (Catholic and Sunni, Catholic and
  Protestant), and a zealot takes it at a sixth worse odds (`diplomacy.js`, `spur`). From 1517 a Catholic or Hussite country no
  person plays may adopt the Reformation — only one most of whose core land lay in 1440 in a country its scenario says leans to
  it, at 10% a year and more as its neighbours turn, falling to nothing by 1600, and never a bulwark of the Church the scenario
  names (`economy.js`): a Protestant north against a Catholic south, as it was, not a cascade that turns everyone.
- **Raiding parties:** a host of 3,000 men or more splits off 600 for an undefended enemy town within 60 days it is not going
  to itself, up to 3 at a time; an army under 800 men is a raiding party, never merged into a host, going only for undefended
  towns and waiting at the staging settlement when none is left (`war.js`).
- **Stopping the leader:** the country with the most settlements, once it holds 75% of those to win (`util.js`, `leaderOf`;
  a person too; before that a front-runner is let run), is everyone else's target of choice — worth twice as much, fought
  at odds of 1.1 down to 0.8 instead of 1.5 down to 1.1 — is proposed nothing, and two countries that both border it ally
  against it even unthreatened (within the cap of two). Computer preferences only: the engine's answers to proposals are
  unchanged, so it is no rules change.
- **The endgame:** in the last 25 years before the end year (`util.js`, `endgame`) the first by settlements, if its lead over the second is under a quarter, holds it (a bigger lead it presses home, racing) —
  aggression 0.3 lower, a new war only at three to one, walls on every exposed settlement of 10,000 or more, no men sent from
  its garrisons to the field, a plain peace as soon as it is even — and the second to the fifth treat it as the leader to
  stop (`leaderFor`), whatever its lead. Between 30 and 25 years out, the two ahead both race.
- **Peasants as enemies:** the computer takes towns held by peasants like any enemy's (its own peasants' back, or others'
  as their country's enemy, or anyone's once that country is gone), but only its real enemies and its own peasants put it
  on a war footing (`src/ai/util.js`, `threatsOf`) — otherwise the peasants of a fallen country, at war with everyone,
  would keep every country taxing for war, and heavy taxes raise more peasants.
- **Diplomacy:** peace is asked for when a war has run its course — dictating terms (settlements next to its land,
  its own cores first) when far ahead and the war gains something, a white peace after two years of stalemate (ten for a
  war it began across the ocean, an inland empire of the far side's land too: the Aztecs, the Inca),
  a war its scenario's events declared fought three years before it offers any peace unless it is losing (`util.js`, `eventWar`:
  one town taken and peace made was how the Mamluks outlived Selim),
  and one its events declared *to the end* never ended by it, nor offered peace by the foe's computer (`peaceAnswer`
  refuses it there, `toTheEnd`: Cortés's and Pizarro's wars, which no ransom bought off),
  money and then settlements to buy it when losing; the computer asks only what the other side's formula (the
  engine's pure `peaceAnswer`, `agreementAnswer`, `subjectChance`) would accept, since the same proposal may be
  made once in 5 years. Wars are *planned*: a neighbour it outmatches, with nothing binding them, gets a 40-day
  muster before the declaration, dropped if it stops being a good idea; a warlike country seeks no pacts. Also
  pacts with neighbours, a defensive alliance only when it feels threatened (need over 15) and only with a neighbour at
  least 80% as strong, military alliances against a common enemy — no alliance of either kind once it or the other holds
  two (`ALLIANCE_CAP`; experiments/README.md, 6), subjects demanded of
  much weaker neighbours (at peace, on 30% of its thinks, where a yes is 35% likely or more; its own protectorates made vassals
  first; up to `subjectCap`: 3, one more per 10 settlements it counts toward victory, two more for a diplomat, which asks
  whatever its aggression), its protectorates' wars joined (`protectorateWar`, one a think: an attacked protectorate at odds
  of 1 − 0.3 × aggression, one that attacked at 1.5 − 0.3 × aggression, our two countries against everyone fighting it, if it
  borders the enemy or the protectorate, has money, breaks no agreement, and is in no more wars than it would start; a
  protectorate joins its overlord's war only with a neighbour, at peace, the two of them twice as strong), the Empire proposed
  once when it holds enough (not at three quarters of victory, where every state would refuse), a bid for the crown where a
  scenario has electors (`src/ai/empire.js`: once an election is called, a candidate that could buy a majority with the cheapest
  promises, for at most 30% of its treasury, promises them — and nothing otherwise, a promise being paid whoever wins), and a vassal of 10 years integrated (one a year, in its economy, when it can pay); its own protectorate turned on — a broken
  agreement — only rarely: at peace, of another faith, on its border and three times weaker, never the one it betrayed last nor within
  20 years of its last breach. Armies piling up in one of its settlements (soldiers raised and mercenaries hired arrive as armies of their own, raiders
  come home) are merged at the end of each think, the smallest into the largest, down to three — none given another order that
  think (`forces.js`, `tidyOrders`). A settlement every route from which leads to its own land (or a subject's or its overlord's) keeps no garrison — not
  the capital, nor while its own peasants are up — and its idle armies march to the staging settlement (`util.js`, `inland`).
  A host on the march re-weighs its odds at every think and look: the enemy armies where it is going, those that get there
  first, and for a storm the garrison behind its walls, against its own — and turns back, to the town it came from or its
  staging settlement, once they are clearly worse than any it would set out at (`war.js`, `turnBacks`: under 0.5–0.7 of the
  enemy's power, by character). And every day, a besieged town of its that falls tomorrow makes a last sortie if the dice give
  its garrison a fair chance, at least 25% (`lastSorties`; `util.js`, `winChance`, which weighs every throw of the rules' dice
  and draws none). To a human it asks once a year, and
  not while a question stands.
- **Reflexes:** the country looks at its war again on the tick after a siege begins or a war is declared or joined
  or a battle is fought involving it.
- **The caretaker** (`caretaker.js`) is exactly what the *Players* section says: it joins the wars its allies call
  it into, sorties, and moves the armies it has against enemy armies in its own and friendly land; it buys, borrows,
  changes, declares, proposes and signs nothing, and lets the other questions expire. `setCaretaker(country, "full")`
  hands the country to the full AI, which also answers peace and agreement offers by formula. Commands from either
  are logged as source `caretaker`; who gives them when is milestone 6's business (a worker message
  `{ type: "caretaker", country, mode }`, and `rooms.setCaretaker`).
- **What it leaves out:** fleets and naval war (it only keeps the starting ships), cannons and crews, the
  historical scenario's Emperor (which the engine does not have either), and any memory of grudges beyond what
  the engine's opinion already keeps.
- **The simulation tool** (`tools/simulate.js`) plays AI-only games headless, in parallel on worker threads,
  and reports wins by country, wars, peaces, captures, the commands the engine refused and the time a day took, how much war
  and how armed (`warstats.js`), and how settlements were lost and where the loser's strength was (`losses.js`).
  What it showed goes in `experiments/`.

### Characters and rivalries

Each computer country plays to a **character** its scenario gives it from history (SCENARIO.md, *Characters*), and holds
**rivalries** with the countries it fought for generations (SCENARIO.md, *Rivalries*). Both are the AI's, not rules: a person
playing the country is free of them, and the engine never reads them — so changing them bumps no rules version, and replays
are untouched (their computer commands are in the log).

- **Six characters** (`src/ai/characters.js`), each three numbers the AI reads: *aggression* (how readily it plans a war, how
  weak a target must be, whether it runs two wars, whether it seeks pacts), *friendliness* (how often it proposes alliances)
  and *builder* (libraries and walls).

  | Character | Aggression | Friendliness | Builder | |
  |---|---|---|---|---|
  | conqueror | 0.90 | 0.40 | 0.45 | expands by war, two at a time when it can, and seeks no pacts |
  | zealot | 0.85 | 0.30 | 0.35 | a crusading order or a cause in arms: fights, and trusts few |
  | opportunist | 0.65 | 0.55 | 0.50 | attacks whoever is weak enough, and keeps its hands free of pacts |
  | diplomat | 0.45 | 0.95 | 0.55 | allies, and gains by marriage and demand more than by war |
  | defender | 0.30 | 0.70 | 0.65 | holds what it has: walls, alliances, rarely a war of its own |
  | merchant | 0.30 | 0.60 | 0.95 | builds and trades, signs pacts, and pays its way |

- **Noise:** each game moves every number by up to 0.12 either way, from the seed — a country keeps its nature without being
  scripted, and a diplomat never becomes as warlike as a conqueror. A country a scenario gives no character (the tiny test map,
  a new scenario) gets one rolled at random, as before.
- **A varied spread, enforced:** `tools/map.js` refuses a scenario where any character has more than 30% of the countries or
  fewer than two, or where conquerors and zealots together are more than 30% — history is full of warlike powers, and a map of
  them would be one war. Mitteleuropa has 11 defenders, 11 merchants, 8 diplomats, 6 opportunists, 5 conquerors and 4 zealots;
  the historical scenario 17, 18, 11, 13, 9 and 6.
- **Rivalries** bend the AI's diplomacy (`diplomacy.js`): of the neighbours a country is strong enough to attack, a rival
  scores half as much again as a target; and it is never proposed anything. A rival's own proposals are still answered by the
  engine's formula, like anyone's, since answers are rules. Mitteleuropa has 16 rivalries, the historical scenario 23. Rivalries
  do *not* make a country attack at worse odds, hold out longer for peace or seek its rival's enemies as allies: all three
  were tried, and turned wars between rivals into wars between alliance blocs that the biggest country won
  (experiments/README.md, 5).

### Questions with a deadline

Some things wait for an answer while the clock runs: a call to arms, an offer from one human to
another, peace terms between humans. Each becomes a **pending question** with a deadline in game
days. Whoever controls the country — human, caretaker or computer — answers with a command; when
the deadline passes, the default applies. Computer players answer on their reflex layer.

- **Calls to arms:** a human who has not answered within 6 months joins (RULES.md §10).
- **Offers between humans** — peace terms, agreements, subject demands: one side proposes, the
  other accepts or refuses; a counter-offer is a new offer, and haggling happens in chat.
  Unanswered, an offer lapses. Its deadline is a server setting, starting at 6 months like calls
  to arms.

### Saving, restarting, replays

- **The command log** holds every applied command — human, computer, caretaker, and the server's
  own (a country changing hands between a human and the computer) — with the day it was applied
  and its place in that day's order.
- **A snapshot** of the whole game is saved at the start of every game year; only the latest is
  kept. The log alone rebuilds a game from its seed; the snapshot makes a restart quick.
- **The database** (`src/db.js`): `games` (scenario, seed, rules version, the human's country, the
  day reached, paused), `commands` (the log: day, country, human or computer, the command as JSON)
  and `snapshots`. Commands and snapshots are written in the tick they happen; the day reached at
  least every 10 days, and whenever the game pauses or the server stops. A save that fails is kept and tried again every
  second, orders first to last, while the game goes on (`save` in `src/game/rooms.js`); a server that stops before one
  works brings the game back as it was at its last save.
- **The engine is deterministic:** its random numbers come from a seeded generator kept in the
  game state, and nothing in it reads the time or iterates in an undefined order. Since only the
  server runs the rules, only Node has to agree with itself.
- **Restart:** each running game loads its last snapshot and re-applies the logged commands after
  it, without running the computer players, to the exact tick. The clock resumes when the first
  human reconnects; if none does within 2 minutes, a multiplayer game ends. A single-player game
  stays paused until its player returns.
- **Replays** of finished games need the rules only — not the AI, because its commands are in the
  log. Changing the AI never breaks an old replay. Changing the rules does: like LorCiv, every
  game records the rules version it was played under. What was built is in *Replays and results*, below.
- **A single-player game is not kept in memory for nothing** (milestone 7): when its player has been away for `IDLE_MS` (10
  minutes) its worker stops, the game saved where it stood, and the next time they open it it is brought back from its
  snapshot and log — as after a restart. So a restart brings back only the games with several people, which run on at once.
  Only someone with a seat in a game can make the server load it.

### Replays and results

A game that ends — won, or the end date — tells the server three things in its last message: who won, how every country
stands (`scores`: settlements, a subject counting for its overlord, then people), and a **fingerprint** of the final state
(FNV-1a over the snapshot's text, `src/engine/hash.js`). The server stores the fingerprint with the game and ranks the people
in it (`src/game/results.js`): by how their country stood, with anyone who quit placed after everyone who stayed, the later
quitter first — except one who quit when no other person was still in: the last to leave counts as still in. A game with
several people that everyone has left ends finished and ranked (with no winner) if any of them had been eliminated — the
worker ends it, so that its final state has a fingerprint a replay must reach — and abandoned otherwise. (An abandoned game
has no result.)

- **The leaderboard** (`GET /api/leaderboard`, `public/leaderboard.html`) counts, per person and over finished games: the games,
  those with other people in them, how often they came first among those people, their average place there, and their
  *victories* — their country winning the whole game, a game alone included (not one they quit) — and the *win %*, victories out of
  games finished — not counting a game everyone left with nobody winning in which they were the last to leave (placed 1st,
  never eliminated): they neither won nor lost it. The profile's Stats lead with the win rate, then alone against the computer and with other people, how often
  first among the people at the table, and a table of the win rate in each scenario played to the end (`lobbylogic.js`, `statsOf`). It lists every account, one that has finished no
  game too (with noughts, after everyone else, by name), and is ordered by firsts, then victories, then the average place,
  then the most games. A deleted account is left off. On the page a click on a column's head sorts by it, a second the other
  way (`lobbylogic.js`, `sortBoard`); each row keeps its overall rank, and the player's own row is marked.
- **A replay** (`GET /api/games/:id/replay`, `public/replay.html`) is, for anyone signed in, a finished or abandoned game's seed,
  humans (a deleted player shows as "deleted"), every command with its day, its last day and its fingerprint — 2 MB of JSON for
  a game of 210 years, a tenth of that compressed. The browser makes the game from the seed with the engine it already has
  and plays the log back (`public/js/replayer.js`): each day its commands, then the day, exactly as the server did. It keeps a
  snapshot every two years to go back to a day quickly, goes forward in chunks so the page stays alive, and at the last day
  compares its own fingerprint with the server's: "This replay ends exactly as the game did", or a warning that it did not. **⏭ End**
  goes there at once: the game's last saved state (`GET /api/games/:id/final` — a finished game's final state, every command in it;
  an abandoned one's from the start of a year, played on to the end), restored rather than played, so it is not checked until the
  game is played through again from before it (`replayer.js`, `jumpTo`). The
  warning matters because the design leans on one engine agreeing with itself: a browser whose arithmetic differs from Node's
  would play the log out differently. The server answers 409 for a game still going, and for one played under another rules
  version, which cannot be replayed exactly. For that one the replay page shows a **picture** instead (`GET /api/games/:id/picture`,
  `rooms.js`, `pictureOf`): its last saved state — a finished game's final one — cut to what the map needs (owners, people,
  capitals, subjects), which reads the same under any rules version; the map coloured as it stood, the twelve ahead and the PNG. Not
  of a game whose map has changed since (its settlements no longer the map's); one cut off unfinished by a change of the rules
  (outdated) only for its players.
- **The map** is drawn by the same code on the game page and the replay page (`public/js/mapdraw.js`, pure functions of a state
  and a day, tested in Node).

### Pictures and timelapses

A picture of the map (PNG) from the game page and the replay page (📷 by the zoom buttons), and a timelapse video of any span
of a finished game from the replay page (*Export*: from and to a year, 1 to 10 years a second, 720p or 1080p). Both are made
in the browser and saved there; the server stores nothing. `public/js/mapcanvas.js` paints a state onto a canvas from the
map's own shapes, read from the SVG the page has loaded (lands as `Path2D`s, borders where owners differ, rivers, the coast),
as the screen does — owners' colours, a subject's stripes (`landFill`), the countries' codes (`countryLabels`), a dot a
settlement — with the date, the game's name and the five with the most settlements on top. A timelapse plays the game over
once on its own replayer (`replayer.js`), keeping of each frame only what the picture needs (`frameOf`: owners, subjects,
leaders, with only the countries that are not as they began; `stateOf` expands one for drawing: a whole historical game at a
year a second is 6,400 frames and about 11 MB), then draws the frames into a canvas recorded by the browser's `MediaRecorder`
at 30 frames a second, the last held two seconds: MP4 where the browser records it (Chrome and Edge from 126, Safari), else WebM
(Firefox). The recording
runs in real time — 210 years at 5 years a second take 42 seconds — and can be stopped, keeping what was recorded. It pauses
while the tab is hidden (the browser slows a hidden page's timers to one a second, which would make the video jerk). A WebM
is given the Duration browsers leave out of it (`withDuration`), or players show no length and cannot seek. The years typed are made
sense of (`exportSpan`: whole years within the game, the earlier first); the replay on screen stops while a video is made, and
an error of the browser's recorder ends the export with a message, not a wait.

### Achievements

As in LorCiv (`src/achievements/`). The **catalogue** (`catalogue.js`) holds the regular ones, the same in every scenario:
Victory (a win; by reaching the number, not on time; within 100 years; with a country of at most 2 settlements; never losing
a settlement; after losing the capital; with 3 people or more; 3 in a row), Conquest (a capital taken; a country's last
settlement; a land battle won outnumbered 2 to 1; a relief battle; a storm with cannons; a sea battle; 20 settlements in a
game), Realm (3 subjects at once; a region proclaimed; a peace taking 3 settlements; 10 courthouse cores in a game; every
technology), Rebellion (RULES.md §11, *Leading a revolt*: one's own peasants' revolt led; rebels led until they rise as a state; risen
as the Peasant Republic of the World; a win as it — the last two **secret**, shown as "???" until earned, and to anyone else never by name) and Milestones, tiered Bronze, Silver and Gold over a person's finished games (games, wins, settlements taken,
battles won). A **scenario's own** are a table in its SCENARIO.md, *Achievements* — a name, an icon, a description and a goal
of clauses (`as` codes, `win`, `survive`, `proclaim` a region, `hold` settlements at once, `keep` them to the end, `eliminate`
a country, `empire` n, `by` a year; on a map with religions `reform`, `faith` at the end, and `none` of a faith left at the end — one
that was there during the game, or it counts for nothing) — which `tools/map.js` checks and writes into scenario.json; keyed `<scenario>:<id>`. The id is made from
the name, so one renamed says what it was — *Mistress of the Baltic (was Queen of the Hanse)* — and keeps its old id, and nobody
loses it. No two achievements on the profile page share a name or an emoji (`test/server/achievements.test.js`).

**How rare** (`service.js`, `listFor`), as in LorChess: under each card, the share of players who hold it — of the accounts, neither
deleted nor deactivated, with a finished game — at the tier the viewer holds, or the first while they hold none ("Gold: 2.5% of
players", a decimal only under 10%, "<0.1%", "No player yet"; its tooltip the count, "3 of 120 players who have finished a game"), and
each tier's goal and share in its pip's tooltip; counted afresh for each profile asked for. A **secret** one not
yet earned shows its share (how rare, not what it takes) but not that it is hard; on someone else's profile it says only whether it is
earned — no name, icon, date, game or share, any of which would tell which, and the earned ones first, whatever the catalogue's order —
and worn as a flair its title is only "Secret achievement", its icon the real one, as in LorChess. The toast of one just earned says its share too, counted then, the person in it. The **hard**
ones are marked by hand: in the catalogue, `hard: true` (from small beginnings, unbroken, three in a row, against the odds, every
technology, the peasant republic, the world revolution) or a tier from which a tiered one is (none now: the milestones only take many games); a scenario's
own in its SCENARIO.md's *Hard* column, which `tools/map.js` reads. Their cards, a Hard tag by the name, their pips from that tier and
their toasts are in a colour of their own (purple); the Rules page's list of a scenario's achievements says *(hard)*.

**Awarding** (`service.js`): when a game finishes, rooms.js queues it; a worker thread (`worker.js`) plays it over from its log
(`analyze.js`: the engine, the seed, the humans and each day's commands, as the replay page does) and watches the events for
each person's country, up to the day they quit — after that the computer played it — and follows the person: after a union
the country theirs became part of, after a `led` event the band or new country they lead. A **union** pools two people's lands for
nothing (RULES.md §10), so a scenario's own goals count only up to its day, for the person who joined and the one joined alike, and
those that need the end (a win, surviving, keeping, a faith) not at all; the regular ones go on. The main thread then awards, in one
transaction: what the replay found, what the result says (the winner — the country the seat rules at the end, `game_seats.plays`, so
every person of a winning union won, as do the leaderboard and the record; the end day, the people, the country's size at the start,
which counts for From Small Beginnings only for a seat never in a union), and the record over the person's finished games; a tier
only ever rises. Only a finished game's people with a place
earn; an abandoned game earns nothing. A game played under another `RULES_VERSION`, or whose replay does not end on the stored
fingerprint, is awarded from its result and record alone (`achievements.replay_failed` in the log). Games are done one at a
time, oldest first; at boot every finished game not yet awarded by `AWARDS_VERSION` is queued, which is the backfill when the
catalogue grows. A 210-year game takes about half a minute to play over. What is new goes to the person's `user:<id>` room as
`achievements:earned`, each fully described, and the lobby and the game page show a toast (`public/js/achievements.js`).

**Kept:** `user_achievements` (person, key, tier, when, the game), `games.awards_version`, and `game_seats.captures` and
`battles` from the replay, which the Milestones count. **Shown** on the profile's Achievements tab (`GET /api/achievements`,
`/api/achievements/user/:name`, built on the server): the regular groups, then a group per scenario, each card greyed until
earned, gold-edged at its top tier, with its date and the replay that earned it. An account's achievements go with it.

**So far in a game still going** (TODO.md #79), in a game of one's own only (with other people it waits for the end): the game page's 🏅 asks the server (`achievements:progress` on the socket), which plays the
game over to its last saved day in a worker of its own (`service.js`, `progress`; `analyze.js` with `progress`, no fingerprint) and
answers what the player has earned so far — none of what needs the end (a win, surviving, keeping, a faith at the end) — keeping the
answer for that day and running one replay at a time for each seat. What it finds is **awarded at once** to the player asking, with the
same toast as the end's (`give`); the counts of finished games (games played, wins, captures, battles) wait for the end.

### Operations

How it is run is in [setup.md](setup.md); the program's parts for it are:

- **`/health`** (`src/health.js`): 200 `{ ok: true }`, or 503 and the reason in the log, when the database does not read, the
  disk holding it is under 10% free, a game that should be ticking (not paused, not over) has not ticked for
  `HEALTH_STALL_MS` (15 s), or a game's saves have failed for as long — failures pm2 cannot see. No sign-in and no log line: it is polled.
- **Housekeeping** (`src/retention.js`, started by `server.js` only): hourly, tables nobody started are taken down after
  `TABLE_HOURS` (24), and the chat of games that ended is deleted `CHAT_RETENTION_DAYS` (30) after they did — the privacy page
  says so. Expired sessions are swept hourly too.
- **The owner's tools:** `tools/backup.js` (a consistent copy of the database with `VACUUM INTO`, taken while the server runs;
  `scripts/backup.sh` sends it to Backblaze B2 and prunes), and `tools/user.js` (set a password; deactivate or reactivate an account —
  `users.deactivated_at`: no sign-in, its sessions ended, shown nowhere, nothing deleted; `socket.js` closes the sockets of
  ended sessions every half minute — or delete one — which empties and renames it `deleted-<id>`, deletes its chat and sessions,
  puts away its single-player games and tables, and refuses while a game with other people is going). The logic is `src/accounts.js`, tested.
- **Behind the proxy** the client's address is the one Caddy forwards (`TRUST_PROXY=1` in production), which the login throttle
  counts; port 3002 must therefore stay closed to the world, or anyone could forge it (in production the server listens on 127.0.0.1 only).
- **The terms and privacy pages** (`public/terms.html`, `public/privacy.html`) state what the code does, and a test holds the
  checkable parts true: no password or chat text in a log, an address only in the line for a throttled request, chat kept 30
  days. A change to what is stored, shown or kept changes the page in the same commit.

### Messages

- **Client to server:** `join`, `command`, `pause` (alone at once; with other people a request or a continue), `pauseVote`, `speed`
  (single-player only), `chat`, `quit` and `lobby:enter`, each
  answered (Socket.IO's acknowledgement stands in for a request id). The country of a command is always that of
  the user's seat, set by the server, never the client's. A socket belongs to a signed-in user: the handshake
  carries the session cookie and is refused without one.
- **Server to client:** the full view on joining (the first load, a reload and a reconnect all
  use it — no separate catch-up; it also carries the seats, the seconds left of the setup minute and the
  recent chat), then `tick` every day with its changes and events, `private`
  when the player's own private part changes, `paused`, `speed`, `presence` (a player here, away, or gone), `hold` (a pause asked
  for, held or ending), `chat`, and
  `over`; in the lobby `lobby:changed`, `table:started` and `table:cancelled`. Each list is in
  `src/game/socket.js`; what changed is worked out in the worker (`src/game/view.js`), entity by
  entity, so a day sends only what moved — and of a thing the page has already, only what changed of it: a patch
  (`public/js/patch.js`: the keys set, `{ $p }` for an object under one changed in part, `$del` for those gone), a town whose people
  grew sending `{ pop }`, not the whole town; the blobs that are objects (memory, the Empire, the score…) and each player's private
  part alike, and the agreements as the places of those the page has with the new ones whole (`{ $a }`). On the world map a day
  came down from about 6 KB to 1 KB before compression, 1.2 KB to 0.4 after (Socket.IO's per-message deflate, over 512 bytes):
  4 KB a second at the usual speed (experiments/, 40).
- **Army positions are not sent each tick.** An army moves at an even pace along a route
  (RULES.md §8), so a march is known from its route, start day and arrival day; the client
  animates it from that. The server finds head-on meetings the same way: two enemy marches on
  the same route in opposite directions meet on the day their positions cross.
- **What each player sees:** the map, every army and fleet, and what RULES.md says is shown to
  everyone (warmonger scores) are public. A country's treasury, research, tax, slider, loans,
  weapons reserve and the computer countries' opinions are private to it. The worker sends
  each tick's public changes to everyone and each country's private changes to its player only;
  the full state on joining is filtered the same way. The day's events are split alike (`view.js`, `splitEvents`): a question
  put to a person and its lapsing, research, a change of law, a default and cancelled training go, with the private changes,
  only to the countries concerned — never to the other players or to watchers.
- **Never a gap:** the page listens for days before it joins, holds what comes while it loads (or joins again after a
  reconnect), and applies only the days newer than the view it was given.
- **Caching:** every page, script, stylesheet and engine file is sent `Cache-Control: no-cache` — checked with the server each
  time, a 304 when unchanged — so a browser never runs an old copy of one module beside a new copy of another after a change.
- **Limits:** a command is at most 8,000 characters as JSON (it is kept in the log as it came), a socket message 64 KB, and
  a person may have 3 rooms waiting and 6 games running at once (each is a thread). Chat's burst limit is per person. A
  finished game's worker stops once none of its players has it open; a page closed while its game was being brought back
  never counts as a player there. One who has quit gives no orders and writes no chat, from any tab.

### The engine

The rules live in one set of files, the **engine**, that runs in two places: inside each game's
worker on the server, where it decides everything, and in the browser, where it only previews —
what a purchase costs, how long a march takes, whether an order is allowed — before the command
is sent. It therefore uses no Node-only and no browser-only APIs, reads no clock and keeps its
random numbers in the game state. It loads `scenario.json` and knows nothing of sockets, the
database or the screen. `test/engine/determinism.test.js` checks the files for anything that
would break that.

- **ES modules,** like all the code (`"type": "module"` in package.json): the browser loads the
  engine's files as they are, with no build step, and the server imports the same files.
- **One entry point,** `index.js`. A game is a `Game` (`game.js`): the map built from the
  scenario, the state, and the log of accepted commands with the day of each. `command(cmd)`
  applies one through the validator (`commands.js`) or refuses it with a reason; `advance()` moves
  one day (`day.js`) and returns its events; `snapshot()` is the state as JSON, `Game.restore` and
  `replay` rebuild a game from a snapshot or from its seed and log.
- **The state is plain JSON:** countries, settlements, armies (by id; the starting garrisons are
  numbered like their settlements), wars, battle cooldowns, the mercenaries for hire in the world (`mercenaries`), a long or short game's victory (`victory`: 60% of the map, held
  2 years, or a third of it — null for the scenario's own; who is holding it, `holding`), the day and the random state
  (mulberry32, one 32-bit word). `RULES_VERSION` and `FORMAT` in `state.js` are stamped on every
  state and checked on restore. A game's length is chosen as it is made (`Game.create(scenario, { seed, humans, length })`), so a
  replay from the seed is given it too (`games.game_length`, the replay data's `length`); every reader of the target asks
  `victoryOf(game)`, never the scenario's number.
- **The score** (`victory.js`; RULES.md §10, *The score*), only where a scenario's Victory says the highest score wins (World 1440):
  `state.score` keeps each country's standing at the start (`start`), the army and navy averages (`army`, `navy`) and the month's
  table (`table`: points, standing, the six shares, the wealth-a-head factor), worked out on the first of each month and at
  `Game.create`. An optional key, absent on every other map, so no `FORMAT` bump: a scored game saved before it had one takes it up
  in `Game.restore`, its start counted from `Game.create` on the same seed. `scores(state)` adds each country's `points` where it
  exists, so the end, the end screen, the standings and `rankHumans` read them from the one table. The view sends every country's
  points to all and the parts to the country's own player alone: its wealth and research would tell its money and techs. The
  computer players still aim for settlements.
- **The map** (`map.js`) is the scenario as a graph: settlements and passes are places, keyed
  `"37"` and `"P3"`; land routes are legs, two either side of a pass, one per pair of places. A
  leg takes its route's years × 365 days, rounded to a whole day.
- **Where an army is:** at a place (`at`), or on a leg (`march`: from, to, start day, end day),
  moving evenly — so its position on any day is arithmetic, and head-on meetings are found from
  the day two marches cross. Start and end may be fractions of a day.
  The day's battles and settling ask for the armies at hundreds of places; they get them from an index made once for the step
  (`state.js`, `withPlacesIndexed`), each checked still to be there when asked for — in those steps armies only leave or die,
  none arrives.
- **Whole numbers:** men, cannons and crews are whole. A loss is a share of the army: the total
  is rounded to the nearest man and spread over its weapons by largest remainder; cannons are
  rounded separately and each takes 10 crew with it. Population, treasury and money keep their
  fractions inside the engine and are only rounded for people.
- **The modules:** `calendar`, `random`, `costs` (prices, techs, laws and durations as data), `army` (what
  an army is worth, losses, mercenaries), `map` (places, legs, straits, sea zones, and the route search — whose sea lanes are
  waypoints of its own, a zone at a depth, never places: a path names only places, and two ports in a row with no leg between
  them are a voyage, `march.sea` its zones), `state`,
  `movement` (marching, turning back, retreats, straits, voyages), `battle` (one battle and the cooldown),
  `fighting` (arrivals, sieges, storms, sorties, relief, passes, head-on meetings), `supply`
  (monthly disease and hunger), `economy` (soldiers, caps, money, the monthly step), `forces`
  (training and hires), `naval` (fleets, patrols, blockades, straits, the way of a voyage), `passes` (sharpshooters),
  `events` (harvest, plague, uprisings and the rebels), `arms` (a scenario's peoples without steel, swords, pikes, horses, cannons or ships: their stone and
  their share in battle, what they may learn and from whom — steel only from the Old World — swords and pikes with steel, no research
  banked while there is nothing to learn, no mercenaries or bankers, their rebels' stone; and the Great Dying, the epidemics region by region from an outsider's first reaching their towns or a
  neighbouring region's some years before, a
  date in the state only once begun), `research` (rivals, the spread of ideas and where gunpowder was made, where a scenario has them —
  a gun not made at home closed until a contact has it, `gunClosed`, from the month's `known`: each country's `rivals` and
  `known` worked out on the first of the month before its research, kept on the country and private to it as its techs are — optional
  keys, absent on the maps without them; `techCost(game, tech, code)` takes the country for its discount; and a scenario's own
  technologies — in costs.js's TECHS, marked `own`, with their effects in the engine where they act, and in a game's tree only where its
  Research lists them, `techsFor(scenario)` / `techsIn(game)`, which everything that walks the tree asks rather than TECHS: World 1440's
  field artillery, reiters, cuirassiers, quarantine, silver smelting and navigation), `colony` (colony sites, where a scenario has them: a site is in the map, `map.sites`, but in the state only once founded —
  `ownerOf` gives null for one, `canEnter` refuses it, and every reader of a map node's settlement in the state asks whether it is
  there; a founded colony carries `founded`, its day; ids after every town's, so the map pictures' frames keep their order; founded from
  the sea, or by land along the scenario's roads — `reachesByLand`, which the computer's `landSiteWanted` reads the same way: an inland
  site, Siberia's, has roads and no port; its hinterland — the unheld land about it, `hinter-<site>` in map-base.svg and map.svg, traced
  by make-base.js — is only a picture: drawn as its waste, then in the founder's fill by mapview.js and mapcanvas.js once founded), `trade` (trading posts, where a scenario has them: `tradePosts` in the state, keyed by the port's id, an optional key; the
  price and the computer's answer, the money and spice share in `economy`, the port as one's own in `state.js`'s `canEnter` and for
  fleets in `sail`, a contact in `research`, a peace's `posts`; the computer of a country that sails for the Indies asks for one at
  the spice port it goes after or at a stepping stone on the way, `util.js`, `postWanted`, and takes them in a peace it wins), `history` (the scenario's events, where it has them: rising, strengthen, war, state, split, inherit, cede, notice; an event's country a code or
  the holder of a town, `countryOf`; `history` in the state, an optional key — what each event has done, `{ id: { fired,
  delay, bought } }`; a state an event makes is keyed by the scenario's code, carries `risen` for its map code and colour, and may carry `indies` (read with
  the scenario's list by `state.js`, `isIndies`), `commerce` and `navy` as any country does, and an
  inheritance is `diplomacy.js`'s `absorb`; tested and fired on 1 January after the year's rolls, in the scenario's order, no dice; `historyFor` gives the
  Country tab its *History*; a rising's band carries `band` and the state name it rises as, `named`, which `riseAsState` takes), `nomads` (the peoples of the herds, where a scenario names them: `nomad` on the country until it settles down, public; three
  quarters of the tax, half again the levy until arquebuses reach half its neighbours by land — `nomadGuns`, the day it lost that, set on the
  first of the month, so that the army cap is read from the state alone — and walls twice as strong against them; the computer settles down as soon as it may), `atlantic` (the Atlantic slave trade, where a scenario lists the towns it took people from: on 1 January after the conversions, while any plantation is worked, people taken from those towns in proportion to the worked plantations' money and six in seven added to the plantation towns — shown by its consequences, never a command; the towns' `pop` alone changes), `missions` (converting, where a scenario says missionaries may be sent: traditional towns taking their holder's faith on 1 January, after `history`; missions — `missions` on the country, private, `[{ settlement, end }]`, and `missionAfter` on a town that failed — thrown on the day they end, with `state.rng`, before diplomacy; the Inquisition — `inquisition` (its day) and `persecuted` (`{ faith: day }`) on the country, public, read by `events` for the uprising roll and by `opinion`; all optional keys), `commerce` (a commercial economy, where a scenario has one: the day a country adopted it, `commerce` on the country, public; its
  yield on the tax in `economy`, its unrest in `events`' yearly roll, no Feudal levy in `setLaw`), `empire` (the Empire's crown: the Emperor, the electors — each vote cast by
  whoever holds its settlement — elections every 25 years or when the throne falls vacant — a majority, or a second round between the two leaders —
  candidates' promises, and how a
  computer elector votes, a formula of the engine's like every computer answer), `relations` (who is allied, guaranteed, subject or
  friend — pure questions over the state), `opinion` (military power, neighbours, opinion, and the formulas by which a
  computer answers), `regions` (whether a country may proclaim a region now — all of it held, or what its Needs say — one
  answer for the command, the computer and the Country tab), `religion` (each country's and settlement's faith, read from the scenario into the state, which the Reformation and `missions` change: what
  two faiths think of each other, and how much longer land of another faith takes to comply and how much likelier it is to rise), `diplomacy` (wars, joining, peace, subjects, the Empire, coalitions), `diplomacy-day`
  (expiries, unanswered questions, subjects breaking free, the yearly step), `victory`, `elimination` (a country with no
  settlement left is out of the game, checked at the end of every day and command), `day`, `command-util`,
  `commands` (war and armies), `commands-country`, `commands-naval`, `commands-diplomacy`, `text` (events in
  English, and a town's name under its holder — `settlementName`, from the scenario's *Names*, `names` in scenario.json; `placeName` and
  `describeEvent` take the state for it, and the map's labels follow through `mapdraw.js`, `renamed`, and `mapview.js`, `setNames`), `game`.
- **Diplomacy in the state:** `agreements` (kind, the two countries, since, until — null for ever: a guarantee, access, a
  coalition's or the League's alliance; an alliance past its `until` stays while the two share an enemy, and `diplomacyDay`
  ends it the first day they do not); each country's `warmonger`,
  `overlord` and `subjectKind`; `wars` (pairs, as before) with `warInfo` — each pair's attacking side, the people
  each had at the start and has taken since; `memory` (when each pair last fought, who broke an agreement, who
  refused whom, which proposal was made when, who has demanded the Empire); `offers`, the questions waiting for a
  human; `humans`, the countries people play — a proposal to one waits for its answer, to every other the computer
  answers at once; and `winner`. All but the offers are public: they are what the world can see.
- **The computer's side is rules, not AI:** `opinion.js` is pure, so a replay agrees with the game, and the browser
  runs the very same functions to tell a player what to expect (the war score and price of a peace, the bar an alliance
  must reach, the chance of a demand). A country's private settings that the browser does not have stand in as the
  starting ones. What a computer *chooses to propose* is the AI of milestone 5.
- **A country** in the state holds its `treasury`, `bank`, `loans`, `tax`, research `slider`, `law`,
  `techs`, the `target` tech and the R in store, its weapon `reserve`, and the queues of men being trained
  and mercenaries on their way. Its `taxSum` adds the tax in force each day, for the year's average. Of
  this the public part is only its name and capital; the rest is private (see *Messages*).
- **A settlement** also holds its buildings, the day it has been held from, and its **cores** — the
  countries it is core for, which a capture does not change. **A fleet** is in a port or at sea in a zone,
  with the ships of each kind, an optional order and, while sailing, `moving`. **Sharpshooter posts** are
  kept by pass: `posts[pass] = { owner, n }`. **Peasant rebels** are a country with `rebel: true` and
  `of`, the country they rose against, `raised`, the men each settlement they have held has given them, and `holding`, the day
  since which they have held what makes them a state in 5 years; casualties among them are casualties of that country's people. Rebels
  who rise as a state (`riseAsState`) are made a country in place, under the same key (`REB3`), so their armies, towns and
  sieges need no renaming: `makeCountry` gives them every field a scenario's country has, and `risen` the code and colour the map
  shows them by — as `formed` does for a proclaimed state — so the screen, the replay and the computer players take them as any country.
- **Money, people and R keep their fractions;** only men, cannons, ships and crews are whole. Every
  yearly amount is paid at the start of each month, a twelfth at a time, from the state that day. The
  browser runs the same `economyOf` on its copy of the state to show a player their own figures.
- **Events that need dice** (the yearly harvest, plague and uprising) draw four numbers from the game's
  random state per country, always, so that what one country rolls never changes what another does.
  The rebels' marches and recruits need none, so they are not logged.
- **A replay needs only the commands:** everything else — rebels, training arriving, fleets sailing,
  the monthly step — follows from the state and the day.

### The map on screen

`map.svg` is shown as it is. Its shapes carry ids — `land-ID` for each settlement's land,
`route-…`, `settlement-…`, `pass-…`, `sea-…` — so the client recolours lands as they change hands
and draws armies and fleets on a layer above. No canvas renderer. The view is kept on the map (`mirror.js`, `fitView`): shaped like the box it is
shown in, zoomed out at most until the map's width or height fills it, and panned no further than the map's edges, so
nothing beyond the map ever shows.

**Settlements show no numbers** — the game never shows a settlement's id. Each marker is a red pill (rounded for a town,
square-cornered for a city) holding a short form of the name, 3 or 4 letters in mixed case ("Vie", "Kön", "FrO" for Frankfurt
(Oder)), generated by `tools/abbreviations.js` and unique within the scenario, the larger places choosing first; there is no
hand-written override. The full name is drawn beside the marker too, where it overlaps no other marker, name or country label
(`tools/map.js` reports any that cannot avoid one), hidden in the file: the game page shows names only when zoomed in to twice
the whole map or more (`mapview.js` adds the class `zoomed`). Ids remain what the SCENARIO.md tables and `tools/run.js`
scripts use.

**Countries' codes follow their borders.** The map drawn for 1440 has each country's code where its land was then; the game
hides those and draws its own (`public/js/mapdraw.js`, `countryLabels`), redrawn whenever a settlement changes hands: each
country still in the game gets its code on the clearest spot of the land it holds that lies nearest the middle of all it holds
— large if it fits, small if not, beside one of its settlements if none of its lands has room — larger countries first, never
over another code. `tools/map.js` works out each land's spots in advance (`label` in `scenario.json`: its area, and the
clearest spot for a large code, a small one, and near its settlement). A country that is out of the game has no code. As on
the map drawn for 1440, a few small countries on a crowded map find no room (58 of the historical scenario's 74).

A **road** is drawn — and an army marching on it — through the two settlements' own lands only, and the pass's on the way
(`tools/map.js`: `routes[].points`), so whoever comes to own the lands about it, it never seems to cross a third party's; its
length, days and river crossing, which are the rules, still come from the line through the two countries' land it was
measured on. A road between lands that do not touch (Balanced's 58-59) keeps that line, and the tool warns of it.

A fleet sailing from one sea zone to the next is drawn along the zones' **sea lane** (`scenario.json`, `seaZones[].lanes`):
`tools/map.js` finds, for each pair of neighbouring zones, a way through their water between the two fleet marks — kept off the
coast, pulled as straight as the water allows — so that no fleet is ever drawn across land (`mirror.js`, `fleetPoints`). Fleets
standing still are kept off land too: a port's fleets in a column out into the water it faces, from the nearest water of its zone
clear of the coast (`seaZones[].harbours`: the spot below the town's marker fell inland on most of the southern coasts), and a
zone's at sea in the column below its name, any spot of it on land or by the coast moved into clear water (`seaZones[].fleets`,
where the lanes start). A fleet blockading a port is drawn off it, on the outer spots of the port's column. `test/tools/map.test.js`
checks every spot and lane of both maps against the land.

Land nobody holds is drawn by its kind — desert, jungle, forest, mountain, steppe, taiga — in its colour under a texture of its own
(dunes, trees, firs, grass, scree): one tile of 20 map units, so that it reads as a grain when the whole world is in view and as
marks close up. `public/js/wastes.js` holds the colours and marks for both drawings: `tools/map.js` writes them into map.svg as
patterns (`tex-<kind>`, the style's `.waste.<kind>` fill), `mapcanvas.js` paints the same tiles for a picture or a timelapse.

A subject's land keeps its own colour, striped at 45° with its overlord's (`mapdraw.js`, `landFill`; `mapview.js` makes one SVG
pattern per pair of colours, in map units so the stripes zoom with the land): broad stripes for a vassal, thin ones for a
protectorate. The scenarios reuse colours (dozens of pairs of countries share one), so a subject coloured like its
overlord — or nearly (`alike`: a redmean distance under 30) — gets its stripes in a darker shade of the overlord's colour, a
lighter one on a dark colour (`shade`). Its label names the overlord, "ULM▸BAV", where that fits, and its own code alone where it does not. The lands
and labels are redrawn when a settlement changes hands or a country becomes, or stops being, a subject (`ownersKey`).
On a map with religions the Country tab's Faith can show the faiths instead: each land in the colour of its people's faith,
borders between faiths (`faithOfLand`, `faithFill`), repainted when a land turns Protestant (`faithsKey`) — as the Diplomacy
tab's Empire dims every land outside it (`markLands`).

### The game screen

Desktop first. Phones are not a priority, but the habits that keep them possible cost nothing and
are kept: pointer events (one path for mouse and touch), orders by click or tap rather than hover or
right-click, nothing shown only on hover. Small-screen layouts are not built. (`public/game.html`,
`public/js/game.js`, `public/js/mapview.js`.)

- **Layout:** as in LorCiv, the map fills the screen but for a sidebar on its right: at its top the name, the Light/Dark
  switch and the way back to the lobby, then the player's country, the date, pause and the speed (alone), the treasury and the other people, then
  the tabs in one row (an icon over each name) and the open tab's panel, and at the bottom Chat and Leave the game when there
  are other people. The replay page has the same sidebar with its controls, the standing — by settlements, people, military power or, where the end is scored, the score, as the game's scores (`mirror.js`, `scoreboard`) — and the events.
- **The signed-in pages** have LorCiv's shell (`public/js/shell.js`): a top bar with the name, who is signed in and Log out,
  and a rail of sections on the left — Play (the lobby: a new game, rooms, games in progress, and in a column on its right, as in LorCiv, who is
  online — has the lobby or a game open, and whether playing, kept in memory by `socket.js` and sent to the lobby as it changes), My Profile with its two tabs
  Stats and My Games (`profile.html`: the numbers worked out by `lobbylogic.js`, `statsOf`, from your games and your
  leaderboard row; every game, the finished ones with their replays, each led by its result in its colour — won green, lost red, even
  amber, playing blue, abandoned or ended grey: `lobbylogic.js`, `gameResult`, `gameRow`), Customize (`customize.html`: the colours) and the
  Leaderboard, where a name opens that player's profile (`profile.html?name=…`, `GET /api/players/:name`): their stats and their
  games that are over, with the replays — what anyone signed in may already watch — never the games they are still playing.
  Each page reserves the shell's room (`body.shell`) so nothing moves when the script builds it. The game, the
  replay, the sign-in page (LorCiv's card) and the legal pages have no shell.
- **Colours:** LorCiv's two schemes, dark by default and light, as two sets of CSS variables at the top of
  `public/css/game.css`. `public/js/theme.js`, a plain script in every page's head so a page paints in its scheme at
  once, applies the choice and wires every Light/Dark switch; the choice is kept in the browser's local storage, the
  only thing the site keeps there besides the sign-in cookie (privacy.html; `test/server/finishing.test.js` holds it).
- **On the map:** lands in their owner's colour, borders redrawn where owners differ, every army
  as a marker in its owner's colour with its men on it — edged in red, as is a fleet's, when its country is at war with the
  player (peasants in arms too; `mapdraw.js`, `enemy`) — a column of them beside a place with
  several. A marker shows on its left what most of the army carries (sword, pike, horseshoe for cavalry, gun; a cannonball if it has
  cannons) and a fleet's best ship by its square sails (one for cogs, two for carracks, three for galleons, three and gun ports for men-of-war);
  on its right what it is doing, only when out of the ordinary — a siege tower besieging,
  a loop on patrol (a blockade is a chain by the port it shuts; a march shows by the marker gliding, a garrison is the usual) — and
  a boat beside an army at sea. A country's armies standing in one place, or fleets lying together, are one marker
  with "×3" over it, their men or ships added up, until a click opens it into its column, or one of them is selected
  (`mapdraw.js`, `armyMarkers`, `fleetMarkers`; `mapview.js`, `chip`); marching armies glide along the roads between ticks; a ring round each besieged
  settlement fills as the siege runs; each capital's marker with a gold border while its country holds it (`mapdraw.js`, `capitalMarks`: capitals move, so the map's file cannot hold them), and in the panels "★ capital"
  by its name. **A battle** shows for 3 s where it was fought — on a road, where the armies met — as a sign that pops up and
  fades: red crossed swords, ringed in the winner's colour, in three sizes by the men
  or ships in it; the player's own and their friends' at full size, the rest smaller and faded; several in one place on a day are
  one sign, and at most 12 are up at once (6 on a phone), the oldest of others' going first (`mirror.js`, `addBattleSigns`;
  `mapview.js`, `setBattles`). The replay shows them too, all at full size, but not at 1,000 days a second and up, where they would
  only flicker. Drag to pan, wheel, +/- or two fingers to zoom (`mirror.js`, `pinchView`); a finger may
  stray 10 pixels in a tap, a mouse 5. With a fleet of the player's selected, a click on the sea sails it there, one on a port
  of theirs takes it in, one on an enemy's in its zone blockades it (`mirror.js`, `fleetOrder`; the zone a point is in from
  scenario.json's `seaGrid`, `seaZoneAt`); a fleet sails one zone at a time, so a click further off sends it the first hop and
  the screen gives the next as it arrives in each zone (`game.js`, `fleetGoals`, ended by any other order to it).
  An army sent into the land of a country the player is at peace with — closed to it — may have the march **planned** instead:
  worked out as if at war with that country (`mirror.js`, `routeAsAtWar`; anyone else's closed land stays closed), drawn dashed in
  red, and sent the moment war with it breaks out — right after the player's own declaration, in the same tick (Declare war says how
  many go with it), or when that country declares or an ally's call brings the war (`game.js`, `premoves`; `premovesDue`). Plans are
  kept by the page while it is open; any other order to the army ends its plan. Planning it — or the panel's *Diplomacy with …* —
  opens that country's Diplomacy, where war is declared; and a click on a country the army could not reach even at war (over the
  sea, say) opens it at once, with a note: declare war, or ask for military access.
- **Orders:** click an army to select it; with one of your own selected, click a settlement, a
  pass or a land, and the route is drawn with its days and arrival date, worked out by the engine in
  the browser; [March] (or Enter) sends it, [March and storm] where the destination is an enemy
  settlement, [Cancel] (or Escape) drops it. The selected army's panel has Stop, Storm, Sortie,
  Split and Merge where they apply — Split in half at a click, as a fleet's panel has too (`mirror.js`, `halfArmy`, `halfFleet`: half of
  every weapon or ship, rounded down, each cannon split off with its 10 crew and half the crew to spare), or Split… for the numbers
  chosen — and, when it has unarmed men, one button that arms them all with the best weapon
  the treasury can buy the missing lots of (`mirror.js`, `bestArming`: a `buyWeapons` and an `equip`, sent one after the
  other), and, when it carries swords or guns older than the best one researched, Modernise (`modernising`: those men
  given the best gun, the worst-armed first, as many as the reserve and whole lots the treasury pays for allow — once there
  are muskets the cavalry too, which they leave no field battle to win; never pikes), and once muskets are researched Pikes to muskets (`pikesToMuskets`: every pikeman of the
  army or none, the player's choice, as a third pikes is as strong in battle and cheaper). Researching a gun arms nobody, so the notice of it says how many men still carry
  older weapons (`outdatedMen`), and with every tech done the Country tab says the slider only costs money now. Its
  equipment form starts with every man of the kind chosen.
- **Letting go of a selection:** an order that sends the army or fleet on its way, once accepted (`game.js`, `dispatch`: March,
  March and storm, Storm, Sortie, Storm the post; Put to sea, Enter port, Sail, Patrol, Blockade — not Stop, Split, Merge,
  Hold or equipping, after which one usually goes on with it); a second click on the selected army or fleet (`mirror.js`, `isSelected`), a right-click
  anywhere on the map (no browser menu there; a long press on a touch screen opens none either, but deselects nothing, or a
  finger held still before a slow drag would drop the selection), the × at the top of the Map tab's panel,
  a click on the sea, or Escape (the first Escape drops a drawn route, the next the selection). A click on land never
  deselects an army of yours: it plans a march there.
- **A click opens the tab that deals with it** (`mirror.js`, `tabForSelection`): an army or a fleet its panel on the Map
  tab; one of your own settlements the Shop, to build there; anyone else's settlement or a pass the Map tab; your own land
  the Country tab; another country's land the Diplomacy tab, with that country picked; a click on the sea leaves the tab
  as it is.
- **Events** have a tab of their own, newest first: while another tab is open it counts the new ones ("Events (4)"), and a
  click on one brings its place to the middle of the map, leaving the list open.
- **Running the country:** tabs above the panel — **Map** (the selection), **Country** (money and its
  parts, tax, the research slider, the law with its caps, the bank and loans, regions to proclaim, a lost
  capital), **Shop** (buildings for the selected settlement, raising soldiers — armed in the same click, with the weapon
  the player last chose, kept while the page is open (at first the best the treasury pays for) — hiring mercenaries, and **Recruit all** and
  **Hire all**, the most there is room for in every core settlement at once, the capitals first, sent as one order a settlement and
  stopped at the first refused (`mirror.js`, `recruitAll`, `hireAll`), weapons by as many lots as asked, people,
  sharpshooters, ships, and what is queued) and **Research** (the tree, the tech
  being researched — or, when none is, a notice saying so, with the R waiting and the cheapest open tech at one click). Fleets are chips on the map — in a port below its marker, at sea below the zone's
  name, gliding between zones when sailing — and their panel has the orders. Sharpshooter posts show
  beside their pass. The panels show the engine's own numbers, worked out in the browser from the
  state it holds; every control sends a command. **A panel is rebuilt only when what it shows has
  changed, and never while a hand is typing, dragging or pressing in it** — a click is a press and a release on the same
  button, and a panel whose numbers change rebuilds ten times a second, which would swallow it. The click ends the press
  before the button's handler runs (`mirror.js`, `pressGuard`), so what a click asks to redraw — the Split… form — shows at once.
- **Watching:** any signed-in person may watch a game being played, from the lobby's Live games (`GET /api/live`):
  `game.html?id=…&watch=1` asks the socket to `watch` rather than `join`. The watcher has no country: the public view (no
  private part, no questions waiting), the days, pauses, presence and the end — never the chat or a player's private changes
  (they go to `game:<id>` and `game:<id>:<country>`, a watcher is in `watch:<id>`) — the Map and Events tabs only (the news of
  the people's countries), no orders, and at the end Game over with who won. Watching counts as online, not playing.
- **Rejoining:** a player may come back to a game going on at any time (the caretaker, then the full computer player, has
  their country meanwhile). A game with nobody in it — every player away, or just resumed after a restart — pauses and waits
  `EMPTY_MS` (10 minutes); the first back sets it going. The lobby shows each game of several people one is in at the top of
  Play, with **Rejoin**, and for one that waits, how long it has left (`/api/games`, `waiting`; `lobby.js`, `drawRejoin`).
- **Rooms for friends:** a room (and the game it becomes) is public or the host's friends' (`games.visibility`, chosen in the
  New game form — "Who can see it" — and switched by the host while the room waits). A friends' room is seen in the lobby, joined
  and its game watched only by the host, the host's friends and whoever has a seat — the server refuses anyone else, not only the
  list (`rooms.js`, `mayFollow`, `mayWatch`); a friendship ended since takes no seat away. The replay, once the game is over, is
  public, as every replay is.
- **Friends** (`src/friends/routes.js`, `public/js/friends.js`), as in LorCiv: one `friendships` row a pair, a request until the
  one asked accepts; asking someone who asked you accepts their request. Only the two people see or touch a row (the one asked
  accepts or declines, the one who asked withdraws, either ends a friendship; anyone else gets a 404); someone else's accepted
  friends show on their profile. People are named by username. Every change sends `friends:changed` to both people's
  `user:<id>` rooms, a nudge to fetch again. The profile has a Friends tab (requests to answer, friends, requests sent; on
  someone else's, their friends, and a control under their name: + Add friend, Requested and Withdraw, Accept and Decline,
  ✓ Friends and Remove), the leaderboard a control on each row, the lobby's online list a ★ for a friend. An account's
  friendships go with it.
- **Compliance:** a settlement not core for its owner shows how far its people comply — a bar from 0% when taken to 100% after
  20 years held (`mirror.js`, `compliance`; `panels.js`, `complianceBlock`) — in its panel and in the Shop's buildings for it;
  the Shop offers the courthouse, which makes it core at once, only at 100%.
- **Scores:** a small board over the map's top right (`mirror.js`, `scoreboard`) — the five countries ahead and the player's
  own after them if not among them — with three tabs: Settlements (as victory counts them, with the target), People (their own
  and their subjects') and Military (the power diplomacy weighs), and a fourth, Score, where the end is scored, which it opens on;
  its note gives the player's own score's parts (`scoreNote`). It folds to its title, and shows the players' names in a game
  with others; watchers have it too.
- **A map that wraps round** (a world map: tools/map.js marks its svg `data-wrap` when its SCENARIO.md pairs zones *Across the map's
  edge*): `mapview.js` shows everything drawn three times side by side, in two groups each with its two copies — the map, which
  changes only when a land changes hands, and the layers over it (armies, fleets, sieges), which change every frame: a browser rebuilds
  a group's copies whenever anything in it changes, and the whole world copied every frame stuttered (TODO.md #84) —
  a copy drawn only while the view reaches past the edge it lies beyond, and none at all where the player turns the wrapped view off
  (`notices.js`, `WRAP_KEY`: kept in the browser; the map then ends at its edges, and fleets and sea lanes still cross the seam) — the view pans on past the sides
  (`mirror.js`, `fitView` with `wrap`), and a click on a copy is hit-tested on the original under a moment's shifted viewBox; a fleet
  sailing across the seam follows a lane that runs off the one edge into the next copy.
- **War on you:** a red banner across the top of the map (`mirror.js`, `warAlert`) — "⚔ War! Austria declares war on you",
  who joins them and who joins you, with those who answer a call later added — and Diplomacy and Close; it stays until closed
  and blocks nothing. Other news stays a notice that fades.
- **Nothing researched:** a banner under the war banner's place, in gold (`mirror.js`, `cheapestOpenTech`): "📚 Choose a research",
  the R waiting, and the cheapest tech open now at one click, the Research tab, or Later — which puts it off until the next tech
  is done. It goes as soon as something is being researched.
- **The end:** a card over the screen (`mirror.js`, `endScreen`) — **Victory!**, **Defeat** or **Game over** — with who won
  and how (the scenario's number of settlements reached, or the most when its last year came: the server's `over` message
  says which), the ten countries ahead with the winner first and the player's own row marked (added after them if it is not
  among them), and Watch the replay, Back to the lobby and Look at the map; Results in the sidebar brings it back. A player
  whose country falls while the others play on gets it as a Defeat, with Keep watching and no replay yet.
- **Loading fast:** the pages are served with a `<link rel="modulepreload">` for every module their script needs
  (`src/preload.js`), so the browser asks for them all at once: the game page's modules import each other 14 deep, and found
  one import at a time each step is a round trip. A page needing only a little of the engine imports that file, not
  `index.js` (the lobby takes `longDate` from `calendar.js`), and a page asks for what it needs side by side, not one
  answer after another. Compression is Caddy's (docs/setup.md).
- **Diplomacy:** a fifth tab — questions waiting for the player (Accept, Refuse; Join a call to arms), wars with their
  war scores, the agreements held (with Break and Cancel), the player's subjects and overlord, and a country to deal
  with, picked from a list or by clicking its land. For it the tab shows who it is at war with and since when, its opinion of the player, who would join each
  side of a war and what a declaration breaks, each agreement with whether the computer is likely to accept and why,
  its rivals (the scenario's, which are a rule in one place: a rival never agrees to be your subject), the chance of a demand
  (`subjectChance`: never from a rival, nor to one at 75% of victory, and why) with the warmonger score a yes adds, for its own vassal an Integrate button (with why not, until it may), and a **peace form**: tick the settlements to take or give, money either way (who pays — they or you — and how much, with a quarter, half or all of
  the treasury at a click), a subject —
  and the computer's own answer shown as you edit. The Empire has a section of its own, whoever is picked: how much of
  it the player holds, a button that dims every land outside it on the map, each demand made and what came of it (the
  proposer's protectorates in it now, the League as it stands), and — once they hold enough of it — the player's own
  demand with how many computer states would join if made now; until then a single line. Where the scenario has electors, it
  shows the crown: the Emperor, the next election, each vote with its holder and whom it would vote for now, the player's own
  vote if they hold one, and — once an election is called and they stand — a promise to each elector. A settlement in the Empire says so. A game that is won shows who won and stops.
- **Looking:** a settlement shows its owner, people, any siege and the armies there; a country's
  land shows the country, its wars and — until diplomacy in milestone 4 — a [Declare war] button.
- **Events:** the player's own and their wars', newest first (and every diplomatic event that concerns them); clicking one shows its place. A war
  declared on the player, or a siege or loss of one of their settlements, also shows as a notice
  over the map. Space pauses.
- **The development page** (`public/index.html`) starts a single-player game on any scenario as any
  country, or reopens one, until accounts and the lobby (milestone 6).
- **Keys** (`mirror.js`, `hotkey`, `HOTKEYS`; none while typing in a box, none with Ctrl, Alt or ⌘): Space play/pause, `,` `.` slower and faster (alone), 1–6 the
  tabs (D Diplomacy), + − zoom, the arrows pan (W A S D are plain letters), W the whole map, A or Tab the next army of one's
  own (Shift: the one before; the map is brought to it), F the next fleet, Enter march and Shift+Enter march and storm, T storm,
  B sortie, S split, M merge, C chat, N the notices menu, P a picture of the map, ? a card of every key (also a ? button where
  there is a mouse), Escape closes, cancels a march, lets go. The replay page: Space, ← → a year (Shift: ten), 1–4 the speed.
- **A click with an army** on a destination does what the player chose (`notices.js`, `marchFor`; kept in the browser,
  `lorconquest.march`, edited on the Customize page and behind ⚙): **ask** — the route, with March and March and storm (the
  default) — or **march** at once, or **march and storm** at once (storming only an enemy settlement; elsewhere it marches).
  The same on a computer and a phone.
- **Music** (`public/js/music.js`, the recordings in `public/music/`): three calm pieces of Vivaldi's while the player's country is at
  peace (a watcher hears those); Holst's Mars, Grieg's Mountain King, Dvořák's New World finale and the march of Tchaikovsky's 6th while
  it is at war with anyone, each cut to its fiercest one to three minutes, for a war may be over before the whole piece had built up. Off
  until turned on, behind ⚙ or on the Customize page (`lorconquest.music` in the browser: on, and how loud, 80 of 100 unless chosen).
  Each mood goes on where it stopped, for a year is half a minute and a piece would seldom be heard to its end; war is heard at once
  (1.5 seconds out, 1.5 in), peace only after 20 seconds of it. It stops while the page is out of sight, and waits for a click where the
  browser allows no sound before one. The recordings are free ones from Wikimedia Commons, credited under the choice and in
  `public/music/CREDITS.md`, which says what was done to each. AAC, which every browser plays, compressed in range and levelled: war at
  −14 LUFS, peace at −15, its slow movement at −16. The originals are not kept. Browsers keep a piece for a month (`src/app.js`): one
  that is changed takes a new file name.
- **Notices** over the map (`public/js/notices.js`): every event of the player's is in the Events tab; what also pops up is
  the player's choice, by kind — war (a siege of theirs, a settlement lost, peasants rising; a war declared on them has its
  own banner), questions waiting for them, refused orders, research, diplomacy, armies, their country — all on by default on
  a computer, the first four only on a phone. The choice is kept in the browser (`lorconquest.notices`, the privacy page says
  so) and edited on the Customize page and behind ⚙ by the zoom buttons. At most 3 notices at once, 2 on a phone; the same one
  again counts up ("×3") rather than stacking; each goes after 6 seconds, 3 on a phone. Messages about the connection always show.
  A protectorate's war (`mirror.js`, `protectorateNews`) — the player's protectorate's, or, the player a protectorate, its
  overlord's — that the player is not in pops up as a question does ("…: you may join it on its side", the Diplomacy tab
  has the button), there being no offer to answer; the protectorate or overlord joining the player's war, as diplomacy.
- **Small screens:** a tablet's panel is 300px. On a phone, either way it is held, the status block gives way to one slim
  **bar** (`renderPhoneBar`): ▶/⏸ (not in a game with others), the country's colour and code (👁 for a watcher), the date short
  (the setup minute's countdown while it runs), the treasury short and what a year brings or takes (`mirror.js`, `shortMoney`,
  `shortDate`); of the status
  block only the list of the people in a game with others stays. Held upright (700px wide or less, taller than 500px) the panel is a **sheet** at the foot of the screen and the map's box ends
  where the sheet begins — refitted as the sheet is raised or lowered (`mapview.js` watches its box), so every edge of the map can
  still be panned into view — (`game.css`, `body[data-sheet]`; `mirror.js`, `sheetAfter`) with the bar as its handle
  (a grip at its middle) and the tabs below it — never on the screen's bottom edge, where an iPhone's browser keeps taps for its
  toolbar: collapsed to those two rows (as tall as they really are, measured, and clear of an iPhone's home indicator:
  `viewport-fit=cover`, `env(safe-area-inset-*)`); half the screen; or nearly all of it, with the brand and the lobby link. A
  tap on the bar steps the sheet up and round, a swipe on it one step (the ▶ in it is only a button); picking something on the
  map or a tab brings it to at least half. The zoom buttons, the scores and the chat sit at the map's foot, just above it. Held sideways (500px
  tall or less, however wide) the bar tops a 280px panel at the side. On a phone either way: tighter spacing, smaller tabs and banners, and
  the scores start folded. The replay page, which has no tabs or bar, gets a half-height panel at the foot.

**Country colours** are picked by `tools/map.js` and written into `scenario.json`: each country gets
one, chosen so that countries sharing a border never look alike. A Colour column in SCENARIO.md's
Countries table overrides it for any country.

**New states.** A region that makes a new state when proclaimed (SCENARIO.md, Special coring: *Becomes* — a name, a code and a
colour, only for the regions that were a new state, like Germany or the Kalmar Union, not a reunion like Bavaria's) is written
into `scenario.json` as the formable's `becomes`. Proclaiming it changes the country's `name` in the state, which every
screen already reads, and sets its `formed` to the region; the map's colour and code for it come from that region
(`mapdraw.js`: `countryColour`, `mapCode`), so the state holds one id, not a second copy of the scenario's colours. The country
keeps its own code everywhere else — commands, events, saved games — so nothing that names countries by code breaks; the map
shows the new one, and so do the event feed and notices, which swap it in as they show an event's line (`mapdraw.js`, `inMapCodes`).
A finished game keeps the names its countries ended under (`games.final_names`, from the worker's last message), so its lists in
the lobby, My Games and a profile say "Germany (formerly Bavaria)" (`lobbylogic.js`, `countryLabel`). `tools/map.js` checks that the code is no country's and that the colour is clear of every
country's (and of the other new states'), since a new state should never be taken for one already on the map.

### Reuse from LorCiv

Copied when a milestone needs it, not up front:

- **From the start:** `config.js`, `log.js`, the `app.js`/`server.js` split, the test helpers.
- **With saving (milestone 2):** the database layer (`src/db/`, raw SQL, `addColumnIfMissing`
  migrations), moved to `node:sqlite`.
- **With the lobby (milestone 6, done):** accounts and sessions (`src/auth/`), the sign-in page, the lobby, chat — converted,
  and without the three packages LorCiv used there (argon2, express-session and its store): see *Accounts*. Not taken: the
  page shell and theme (this game has one page style), friends, achievements.
- **Later:** leaderboard, profiles, friends, achievements, replays page; `health.js`,
  `scripts/backup.sh` and the deployment in `docs/setup.md`.
- **Not reused:** the whole game — `src/shared/`, the turn logic in `src/game/rooms.js`, the
  canvas renderer, the game page.

LorCiv's conventions carry over too: no new dependencies without asking, raw SQL prepared
statements, a comment at the top of every module, never trusting the client. One exception: this
code is ES modules, not CommonJS, so whatever is copied from LorCiv is converted.

### Testing

- `node --test`, as in LorCiv (`npm test`).
- **Engine tests** on a tiny map worked out by hand (`test/helpers/tiny.js`), with the dice loaded
  where a number matters (`rig`), so every power and loss can be checked against RULES.md's
  formulas; the starting state on the real map.
- **Scripted wars** (`test/wars/*.txt`) played by the runner (`tools/run.js`) on the real map,
  checked for their outcome.
- **Replays:** the same script gives the same game to the last die, and a snapshot plus the
  commands after it gives exactly the unbroken game — also for a script that runs a country for three
  years and sees peasants rise.
- **Random play** (`test/engine/fuzz.test.js`): 45 countries giving random commands of every kind, in
  several seeded games, checking every month that nothing is NaN, negative or lost, and that a snapshot
  restores exactly. `FUZZ_SEEDS=40 FUZZ_YEARS=20 node --test test/engine/fuzz.test.js` is the big sweep
  (about 80 seconds); it found a ghost army in its first run.
- **The panels** (`test/client/panels.test.js`) run in Node against a fake element on a real game's
  view: they draw without error, show the engine's numbers, and their controls send the right commands.
  There is no browser in the development container, so the page itself is checked by playing.
- **Golden games:** a fixed seed and command log must end in a known state. A change that breaks
  one either is a bug or needs the rules version bumped. (From milestone 2, when games are saved.)
- **Timing:** `tools/bench.js` plays years of every country at war with armies sent about at
  random and prints the time per game day.
- **AI-only games**, headless and at full speed (no 100 ms wait), many at once, by `tools/simulate.js`:
  for crashes, balance and timing. `test/ai/ai.test.js` plays a few years of them every run, checking the fuzz's
  invariants every month, that the commands alone replay the game exactly (the computers' dice never touch the
  game's), that almost nothing is refused, and that a day costs a small part of its budget; `AI_SEEDS`,
  `AI_YEARS` and `AI_SCENARIO` make it bigger. It also tests each layer on the tiny map: the economy, the forces,
  a war that takes land, peace dictated and bought, asking a human, and the caretaker.
- **Integration tests** boot the server and connect socket clients, as in LorCiv.

### Development environment

Node 24 is installed; nothing is added to `.devcontainer/devcontainer.json`. The map tools are Node too:
`tools/map.js` builds `scenario.json` and `map.svg` from a scenario folder, and `tools/make-base.js <folder>` draws a scenario's
first map — `map-base.svg` and the data tables of its SCENARIO.md — from real geography, the folder's `data.js` (the historical
map's, and Europe's); its projection is the data's (`PROJECTION`). The repo has no Perl.

---

## 2. Open questions

Settled answers move into §1, or into RULES.md where they are rules. Each is needed by the milestone
named (see [plan.md](plan.md)).

1. **The historical scenario's Empire** (in stages). Its SCENARIO.md describes an Emperor, Imperial Authority, electors and
   elections, the imperial ban, dues and reforms. **It is built**, for the historical map and Europe, and was then reworked to fit
   the history better: a German state is one with a capital inside the Empire (`state.js`, `isGermanState`); the Emperor rules
   for life, dying by a yearly roll of the game's dice, an election six months after a death or a vacancy; church votes are silent
   away from their see; only Catholics (and after 1517 Protestants) stand; from 1519 each election costs a capitulation; and the
   reforms are the estates', put to a Diet of three colleges by the Emperor or the Archbishop of Mainz, binding the Emperor too —
   the Public Peace, a Common Penny into a war chest, the Circles and a Chamber Court (RULES.md §10). `empire.js` holds the crown,
   the elections, the Diet's vote and the ban's conditions; `diplomacy.js` what happens in wars and peaces (authority, the
   defender's and the Circles' calls, the war of execution); `economy.js` the dues as tribute and the Penny into the chest, paid out
   to an Emperor at war for the Empire; `state.js` the Circles' access; `opinion.js` the Chamber Court; `fighting.js` the day a
   German state last took land of the Empire from another. The computer as Emperor or Archbishop of Mainz: `src/ai/empire.js`.
2. **A computer navy that seeks battle** (not scheduled). The computer fights at sea only where it is clearly the stronger,
   builds warships only against a stronger enemy fleet, and cannot hunt fleets in port (the rules keep them safe). Going out
   to win command of a sea would be the next thing to teach it.

---

## 3. Commands

Every order and purchase in RULES.md, as commands. Each is checked on the server when applied; the
handlers are in `src/engine/commands*.js`, and each file lists its commands' arguments at its top.

| Group | Command | Rules |
|---|---|---|
| Army | `move` (to a settlement or pass, by a route or a strait; `storm`: on arrival storm; not out of a siege) · `stop` | §6, §8 |
| | `besiege` · `storm` a settlement · `sortie` (garrison only) | §6 |
| | `stormPost`: storm the sharpshooter post at a pass | §5 |
| | `split` · `merge` | §8 |
| | `equip` (change men's weapons from the reserve) · `equipCannons` (10 of the army's soldiers become each cannon's crew) | §3, §8 |
| | `disband` (men or crew home, weapons and cannons to the reserve) · `dismissMercenaries` | §8 |
| Fleet | `sail` (into a port of yours, to sea, or to a neighbouring zone) | §8 |
| | `blockade` · `patrol` · `hold` | §7 |
| | `splitFleet` · `mergeFleet` | §8 |
| Country | `raise` soldiers at a core settlement, unarmed or with a `weapon` (from the reserve, the missing lots bought; `cannons`: one to 10 men, who arrive as its crew) · `hireMercenaries` | §3, §8 |
| | `buyWeapons` (and cannons) to the reserve · `buyPeople` | §3 |
| | `buySharpshooters` at a pass you own · `buyShips` at a port | §3, §8 |
| | `buyBuilding` (walls, library, workshop, market, courthouse) | §3 |
| | `setTax` · `setSlider` (research) · `setLaw` | §2, §4, §9 |
| | `deposit` · `withdraw` · `borrow` · `repay` · `defaultOnLoans` | §2 |
| | `research` (choose the tech) · `setCapital` · `proclaim` (special coring) | §4, §2, SCENARIO |
| | `joinWar` (an overlord into its protectorate's war, or a protectorate into its overlord's, by choice) | §10 |
| Diplomacy | `declareWar` · `proposePeace` (with terms: take, give, money, a subject) | §10 |
| | `proposeAgreement` (defensive, military, guarantee, pact, access) · `breakAgreement` · `cancelAccess` | §10 |
| | `demandSubject` (vassal or protectorate) · `proposeEmpire` (once ever) | §10, SCENARIO |
| | `answerOffer` — a human's answer to a call to arms, a proposal, a demand or the Empire | §10 |
| Game | pause · resume (single player; not engine commands) | §1 |
