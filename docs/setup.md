# LorConquest — setup and operations

How to run it on a development machine, and how it is put online and kept running. What the program itself does for
operations (the health check, housekeeping, the owner's tools) is in [design.md](design.md), *Operations*.

The dependencies are Express and Socket.IO, and nothing is compiled: no native module, no build step. So there is no rebuild
step after `npm ci`, as LorCiv has.

---

# Development

LorConquest is developed in an Ubuntu VM; how that is set up (Node, npm, Socket, VS Code, Git, Claude Code) is in
[lorvm](https://github.com/lorand77/lorvm). npm only installs versions that are at least 7 days old; never work around it:
[packages.md](https://github.com/lorand77/lorvm/blob/main/docs/packages.md).

```
# Node 24 (the project's engines field says >=24); nothing else is needed
node --version

npm ci
npm test            # the whole suite (about a minute); TEST_LOG=1 shows the server's logs
npm run dev         # http://localhost:3002/ — restarts on changes; sign in or register, then the lobby
```

- The database is `data/lorconquest.sqlite`, made on first run (gitignored). Delete it to start afresh.
- Settings are environment variables, all declared in `src/config.js`. `npm start` and `npm run dev` read a `.env` file in the
  project folder if there is one (`node --env-file-if-exists=.env`); it is gitignored.
- The tests use no browser, so the pages are checked only for what a test can check
  (`test/client/pages.test.js`): the first game played by hand is the real check.
- Other tools: `node tools/simulate.js` (AI-only games), `node tools/run.js` (scripted wars), `node tools/bench.js`.
- GitHub runs `npm test` too, after every push (`.github/workflows/test.yml`): a green tick or a red cross beside the commit, the
  details under the repo's Actions tab.

---

# Production — an Ubuntu server

LorConquest shares its server with LorChess, LorCiv, LorSpeed and LorCraft, and has its own system user, port, database, `.env`, pm2 daemon
and backups. What the games share comes first and is in [lorgames-server](https://github.com/lorand77/lorgames-server): its
[setup.md](https://github.com/lorand77/lorgames-server/blob/main/docs/setup.md) has the machine, swap, Node, pm2, Caddy, the user
`lorconquest`, the nightly job and log rotation. Here is what LorConquest itself needs (step 7 there).

The domain (`lorconquest.lorand77.dev`) and the contact address (`lorconquest@lorand77.dev`) are written into the terms and privacy
pages: if one changes, change it there too.

## the code

```
sudo -u lorconquest -i
git clone https://github.com/lorand77/lorconquest.git
cd lorconquest
npm ci --omit=dev
```

`lorconquest` owns the code, the database and its pm2 daemon, and has no sudo. Commands starting with `sudo` run as `ubuntu`;
everything else runs as `lorconquest`.

## configure

Create `.env` in the project folder (gitignored; `npm start` loads it):

```
cat > .env <<EOF
NODE_ENV=production
EOF
chmod 600 .env
```

- `NODE_ENV=production` — names the session cookie `__Host-lc_session`, always `Secure` (a page on another `*.lorand77.dev`
  host cannot plant a cookie of that name), and turns `TRUST_PROXY` on (below). The app must then be reached over HTTPS,
  through Caddy: a request straight to port 3002 over plain HTTP gets no session cookie and cannot sign in.

There are no secrets to configure: a session is a random token the database knows only by its hash. Everything else has a
default, read in `src/config.js`; put it in `.env` only to change it:

| Setting | Default | |
|---|---|---|
| `PORT` | 3002 | the HTTP port (LorChess has 3000, LorCiv 3001); Caddy proxies to it |
| `DB_PATH` | `data/lorconquest.sqlite` | the SQLite file |
| `TRUST_PROXY` | 1 in production, else 0 | proxy hops to trust for the client's address; port 3002 **must stay closed** to the world, or the address can be forged |
| `TICK_MS` | 100 | real time per game day (RULES.md §1); do not change it on a live server |
| `SETUP_MS` | 60000 | the clock stands still this long when a game with two or more people starts |
| `AWAY_MS` | 120000 | a player away this long has the full computer player; if every player is, the game ends |
| `IDLE_MS` | 600000 | a single-player game whose player has gone is let go from memory after this long |
| `MAX_HUMANS` | 4 | people in one game |
| `TABLE_HOURS` | 24 | a table nobody started is taken down after this |
| `CHAT_RETENTION_DAYS` | 30 | chat is deleted this long after its game ends (`-1` keeps it); the privacy page says 30 |
| `HEALTH_STALL_MS` | 15000 | `/health` fails when a game that should tick has not for this long |
| `SESSION_DAYS` | 7 | how long a sign-in lasts |
| `LOGIN_MAX_FAILURES`, `REGISTER_MAX`, `AUTH_WINDOW_MS` | 10, 5, 900000 | failed sign-ins and new accounts allowed per client address in the window; past that, 429 |
| `HASH_MAX_CONCURRENT` | 2 | password hashes at once (one per vCPU); more get 503 "busy" |
| `STATS_EVERY_DAYS` | 365 | how often each game logs how long its days take |
| `LOG_LEVEL` | info | `silent`, `error`, `warn`, `info`, `debug` |

## run it under pm2

```
cd ~/lorconquest
# node directly, not `npm start`: npm would stay in memory beside the game.
# The same command as "start" in package.json: when that changes, `pm2 delete` it,
# start it again with the new command, then `pm2 save`.
pm2 start node --name lorconquest --kill-timeout 5000 -- --env-file-if-exists=.env src/server.js     # 5 s to save the games when it stops (pm2 gives 1.6)

pm2 list             # status
pm2 logs lorconquest # live logs
pm2 restart lorconquest
```

After the first start `pm2 save` and `pm2 startup`, so that it comes back after a reboot:
[step 7](https://github.com/lorand77/lorgames-server/blob/main/docs/setup.md#7-each-game).

### log rotation

Logs are kept for 14 days, as the **privacy page promises**: change both together. The number is in `server/logrotate.conf` of
lorgames-server. Don't install pm2-logrotate.

## https with the domain (Caddy)

The site `lorconquest.lorand77.dev` is in `server/Caddyfile` of lorgames-server. In production the app listens on 127.0.0.1 only, and
**port 3002 must stay closed**: Caddy sends `X-Forwarded-For` and `X-Forwarded-Proto`, which `TRUST_PROXY=1` makes the app believe.

Its `encode` line compresses what is sent: the app does not, and uncompressed a game page is about 800 KB with the historical
scenario (its map, its data and the engine), a fifth of that compressed — and about 1.7 MB with Europe 1440 (its map 860 KB and
its data 630 KB), 250 KB of it compressed.

## deploying new code

As `ubuntu`; it shows what is new, asks, and puts the old version back if the install fails
([more](https://github.com/lorand77/lorgames-server/blob/main/docs/operations.md#deploying-the-games)):

```
cd ~/lorgames-server && git pull && bash deploy-games.sh lorconquest
```

By hand, as `lorconquest` (a failed pull or install stops it before the restart):

```
cd ~/lorconquest && git pull && npm ci --omit=dev && pm2 restart lorconquest
```

Never `npm install` on the server: change dependencies in
development, test, commit the lockfile, deploy.

**What a restart does to games.** Every game is saved: its commands as they happen, its day at least every 10 days and when the
server stops. A restart brings back at once the games with several people, which run on without waiting; their players' pages
reconnect by themselves and take their countries back — but the players have `AWAY_MS` (two minutes) to do it, after which the
computer plays them and, if nobody is back, the game is abandoned. So restart quickly, and not mid-game if you can help it
(`pm2 logs` shows `game.*` lines; the lobby shows what is going). A single-player game waits, paused, until its player opens it.
A change to the rules (`RULES_VERSION`) ends the games in progress, which cannot be played on or over: at start-up they are marked
outdated (`game.outdated` in the log), shown to their players as ended by a change of rules. So does a change to a scenario.json:
a game on a map redrawn since it began ends as outdated. Do not deploy one while people are playing.

## monitoring

`/health` answers 200 when the app is up, the database reads, more than 10% of the disk is free, every game that should be
ticking is, and games can be saved; otherwise 503, with the reason in `pm2 logs` (`health.failed`: `disk_low`, `game_stalled`,
`save_failing` or `error`). With `save_failing` the `game.save_failed` lines say why, once a minute. The game goes on and
nothing is lost yet, but what isn't saved is only in memory: put the cause right (a full disk: `df -h /`) and wait for
`game.saved_again` before restarting anything.

- An uptime monitor (Better Stack) on `https://lorconquest.lorand77.dev/health`, every 3 minutes.
- A heartbeat, daily with 2 hours' grace, pinged by the backup job (keep its URL out of the repo; see below).

`game.timing` lines in the log give each game's mean and slowest day against the 100 ms it has: a game that is regularly near
it is too heavy for the machine.

## backing up the database

`tools/backup.js` writes one consistent copy of the database while the server runs (`VACUUM INTO`, the write-ahead log
included) as `~/backups/lorconquest-backup-DATE.sqlite`, and deletes those older than 7 days there. The nightly job below also compresses it
(`.sqlite.gz`, about a quarter of the size). As `lorconquest`:

```
cd ~/lorconquest && node tools/backup.js ~/backups
```

The nightly job, `scripts/backup.sh`, makes the copy, compresses it with gzip, deletes B2 copies older than 30 days — what the privacy
page says — and sends the new one there. The bucket is `lorconquest-backups`; setting up rclone and the nightly cron line:
[step 8](https://github.com/lorand77/lorgames-server/blob/main/docs/setup.md#8-the-nightly-backups). By hand, any time: `scripts/backup.sh`.

### restoring

```
# unless it is in ~/backups already (the last 7 days are):
rclone copy b2:lorconquest-backups/lorconquest-backup-DATE.sqlite.gz ~/backups/
gunzip -k ~/backups/lorconquest-backup-DATE.sqlite.gz     # -k keeps the compressed one; an error here means a damaged file: take another day

pm2 stop lorconquest
cp ~/backups/lorconquest-backup-DATE.sqlite ~/lorconquest/data/lorconquest.sqlite
rm -f ~/lorconquest/data/lorconquest.sqlite-wal ~/lorconquest/data/lorconquest.sqlite-shm
pm2 start lorconquest
rm ~/backups/lorconquest-backup-DATE.sqlite     # the unpacked copy, once the game is well
```

If the whole server is gone: [lorgames-server, "If the server is lost"](https://github.com/lorand77/lorgames-server/blob/main/docs/operations.md#if-the-server-is-lost), then
restore as above.

## accounts, by hand

There is no self-service password reset or deletion, and the site has no email address for anyone. Both are done on the
server, in the project folder, as `lorconquest`; both are safe while the app runs.

```
node tools/user.js password <name>     # asks twice, with echo off; or, with no terminal, reads one line of stdin
node tools/user.js deactivate <name>   # no sign-in, shown nowhere, nothing deleted
node tools/user.js reactivate <name>   # back as it was
node tools/user.js delete <name>       # shows what it will do, asks for the name back; no undo
```

Deactivating takes an account out of the site without deleting anything: it cannot sign in, its sessions end and the server
closes its open pages within half a minute, and it is shown nowhere (leaderboard, friends lists, profiles, online); tables it
hosts are cancelled and its seats at others' released. Its games, friendships and achievements stay, and reactivating brings
it all back. In a game with other people it is away, so the computer plays its country. It is also the first step for deleting
someone who is still in a game with others: deactivate now, delete once those games are over.

A password change leaves the person's sessions signed in. A deletion (the privacy page promises one on request) empties and
renames the account `deleted-<id>`, deletes its chat and sessions, puts away its single-player games and any table it started,
and frees the name; games with other people stay in their records, and in replays, without the name. It **refuses** while the
person is in a game with other people that is still going. Before deleting, make sure the request comes from the account's
owner: there is no email to check, so ask them to prove it from inside the account, for example by sending a chat message you
name in one of their games. Copies in B2 backups expire with the backups (30 days).

## updating Node

For all five games together: [lorgames-server, "Updating Node, pm2 and Caddy"](https://github.com/lorand77/lorgames-server/blob/main/docs/operations.md#updating-node-pm2-and-caddy).
Ubuntu's updates and reboots are there too. Run `npm test` on the new Node in development first: the engine's determinism is
only promised for one engine agreeing with itself, and a finished game's replay is checked against the fingerprint made when it ended.
