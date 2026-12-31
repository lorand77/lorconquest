// The tables and the running games (design.md, "Threads", "Players"). A game starts as a *table* in the lobby: people take
// seats — a country each, first come — and the host starts it, with seats still open if they like; the computer plays
// every country nobody took. The seats then are the game's humans for good.
//
// A started game has one worker thread (src/game/worker.js). The main thread owns the database: it saves the commands,
// snapshots and progress each worker sends, and passes each day's changes on to the sockets in the game's room — the
// public part to everyone in "game:<id>", each country's private part to "game:<id>:<code>".
//
// With one person a game is single-player: free pause, and it pauses when they leave and waits for them. With two or
// more it is multiplayer (RULES.md §1): the clock stands still for the first minute, and after that only when its players vote
// for it — more than half of those here, the one asking counted — until any one of them continues it; and
//   * a player who is away — no socket in the game — has a caretaker at once, and the full computer player after AWAY_MS;
//   * one who comes back has their country back at once, whichever of the two had it;
//   * one who quits gives it to the full computer player for good;
//   * when nobody is in it (all away, or a restart) it pauses and waits EMPTY_MS (10 minutes) for one of them: the first back
//     sets it going; nobody back in time, or every player quit, and it is over: finished and ranked if any of them had been
//     eliminated (the last to leave counts as still in: results.js), abandoned otherwise;
//   * a player whose country is eliminated (RULES.md §10) is out: they may watch to the end, but give no orders, and are placed
//     after everyone still in. When every player's country is out the worker ends the game as a defeat, as it ends a
//     single-player game when its player's country falls.
// Nothing about who is away is saved: a game resumed after a restart begins with every player away, from that moment.
//
// A single-player game is not kept in memory for nothing: when its player has been gone for IDLE_MS its worker stops, the
// game saved where it stood, and it is brought back from its snapshot and log when they open it again — as after a restart,
// which is why a restart brings back only the games with several people.
import { Worker } from "node:worker_threads";
import { GAME_LENGTHS, RULES_VERSION, SHORT_FROM, lengthsFor } from "../engine/index.js";
import { AI_LEVELS } from "../ai/levels.js";
import { rankHumans } from "./results.js";

const WORKER = new URL("./worker.js", import.meta.url);
// progress (the day reached) is saved at least this often, in days, and whenever there is something else to save
const PROGRESS_EVERY = 10;
// a save that failed is tried again this often, and named in the log this often while it goes on (save)
const SAVE_RETRY_MS = 1000, SAVE_LOG_MS = 60 * 1000;
const CHAT_MAX = 300;
// what one person may have at once: rooms waiting in the lobby, and games running (each is a worker thread)
const MAX_TABLES = 3, MAX_RUNNING = 6;

// the names a finished game's countries ended under, where a new state renamed them: { code: name }, empty if none
const namesOf = (g) => (g.final_names ? JSON.parse(g.final_names) : {});

export function createRooms({ db, scenarios, io, log, tickMs, statsEvery, setupMs, awayMs, emptyMs = 10 * 60 * 1000, maxHumans, idleMs, achievements,
    pauseVoteMs = 10 * 1000, resumeMs = 3 * 1000, pauseRetryMs = 60 * 1000 }) {
    // a game's players ("game:<id>") and those watching it ("watch:<id>", socket.js): both hear the days, pauses, presence and
    // the end; only the players hear the chat, and each player alone their country's private part ("game:<id>:<country>")
    const everyone = (room) => io.to([`game:${room.id}`, `watch:${room.id}`]);
    const live = new Map();
    let closing = false;
    // the games going on under rules this server no longer plays cannot be brought back (resume): ended at once, as "outdated" —
    // kept in their people's games, with no replay and in nobody's numbers
    const outdated = db.q.outdateGames.all(RULES_VERSION).map((r) => r.id);
    if (outdated.length) log.info("game.outdated", { games: outdated, rulesVersion: RULES_VERSION });
    // and those whose map has changed since they began: their saved towns, by number, would be other towns (scenarios.js, fp)
    for (const s of scenarios.values()) {
        const changed = db.q.outdateChangedMaps.all(s.id, s.fp).map((r) => r.id);
        if (changed.length) log.info("game.outdated", { games: changed, scenario: s.id, why: "map changed" });
    }

    function launch(row, { snapshot = null, commands = [] } = {}) {
        const scenario = scenarios.get(row.scenario);
        if (!scenario) throw new Error(`game ${row.id}: no scenario ${row.scenario}`);
        const seatRows = db.q.seats.all(row.id);
        if (!seatRows.length) throw new Error(`game ${row.id} has no seats`);
        const multi = seatRows.length > 1;
        const humans = seatRows.map((s) => s.country);
        const worker = new Worker(WORKER, {
            workerData: {
                scenario: scenario.data, seed: row.seed, snapshot, log: commands, day: row.day, humans, tickMs, statsEvery, paused: true, aiLevel: row.ai_level ?? "normal", aiEmpire: row.ai_empire ?? null, length: row.game_length ?? "normal",
                // a multiplayer game begins with every player away
                caretakers: multi ? humans.map((c) => [c, "caretaker"]) : [],
            },
        });
        const room = {
            id: row.id, host: row.host_id, scenario: row.scenario, visibility: row.visibility ?? "public", worker, paused: true, speed: 1, day: row.day, multi,
            seq: db.q.lastSeq.get(row.id).seq, savedDay: row.day, pending: new Map(), nextReq: 1,
            // each seat by the country it took; `plays`, the country it rules now — another after a union (RULES.md §10)
            seats: new Map(seatRows.map((s) => [s.country, { country: s.country, plays: s.plays ?? s.country, userId: s.user_id, username: s.username, sockets: new Set(), state: multi ? "away" : "idle", timer: null }])),
            setupUntil: 0, timers: new Set(), lastTick: performance.now(),
            waiting: { commands: [], snapshot: null }, unsaved: null,       // what is to be written; while saves fail, { since, logged, timer } (save)
            consents: new Map(),            // "<country>|<what>" -> the user ids that have agreed (consent): not saved
            vote: null, hold: null, resuming: null, retry: new Map(),       // a pause its players ask for (askPause): not saved
        };
        room.gone = new Promise((resolve) => { room.onGone = resolve; });
        room.ready = new Promise((resolve, reject) => { room.onReady = resolve; room.onFail = reject; });
        room.ready.catch(() => {});
        worker.on("message", (m) => {
            // a write that fails (a locked or full disk) is logged; it must not take every other game down with it
            try { onMessage(room, m); } catch (err) { log.error("game.message_failed", { game: room.id, type: m.type, err }); }
        });
        worker.on("error", (err) => {
            room.dead = true;
            log.error("game.worker_failed", { game: room.id, err });
            room.onFail(err);
            for (const p of room.pending.values()) p({ ok: false, error: "the game stopped" });
            clearTimers(room);
            live.delete(room.id);
            everyone(room).emit("failed", { error: "the game stopped" });
        });
        live.set(row.id, room);
        // the players of a multiplayer game are away until they join; the two minutes run from when the game is running.
        // A single-player game nobody opens is let go after a while.
        room.ready.then(() => {
            room.lastTick = performance.now();
            if (multi) { for (const seat of room.seats.values()) if (seat.state === "away" && !seat.timer) seat.timer = later(room, awayMs, () => becomeFull(room, seat)); }
            else room.idleTimer = later(room, idleMs, () => unload(room));
        }, () => {});
        return room;
    }

    // a timer of the room's, cleared with it and never holding the process open
    function later(room, ms, fn) {
        if (closing) return null;
        const t = setTimeout(() => { room.timers.delete(t); fn(); }, ms);
        t.unref();
        room.timers.add(t);
        return t;
    }

    function clearTimers(room) {
        for (const t of room.timers) clearTimeout(t);
        room.timers.clear();
    }

    // Writes what a day brings: its orders, a snapshot, how far the game is. A save that fails (a locked or full disk) loses
    // nothing: what it should have written is kept, in order, and tried again every second until it is in the database, while
    // the game and its players go on. Only a server that stops before that loses it, and the game is then as at its last save.
    function save(room, { day, commands = [], snapshot = null }, force = false) {
        room.day = day;
        const waiting = room.waiting;
        for (const c of commands) waiting.commands.push(c);
        if (snapshot) waiting.snapshot = snapshot;
        if (!force && (room.unsaved || (!commands.length && !snapshot && day - room.savedDay < PROGRESS_EVERY))) return;
        let seq = room.seq;
        try {
            db.tx(() => {
                for (const c of waiting.commands) db.q.insertCommand.run(room.id, ++seq, c.day, c.country, c.source, JSON.stringify(c.cmd));
                if (waiting.snapshot) db.q.saveSnapshot.run(room.id, waiting.snapshot.day, waiting.snapshot.state);
                db.q.saveProgress.run(day, room.paused ? 1 : 0, room.id);
            });
        } catch (err) {
            const now = performance.now(), u = room.unsaved ??= { since: now, logged: -Infinity, timer: null };
            if (now - u.logged >= SAVE_LOG_MS) { u.logged = now; log.error("game.save_failed", { game: room.id, day, waiting: waiting.commands.length, err }); }
            stop(room, u.timer);
            u.timer = room.dead ? null : later(room, SAVE_RETRY_MS, () => save(room, { day: room.day }, true));     // (a room let go must not write once it may be back)
            return;
        }
        if (room.unsaved) {
            stop(room, room.unsaved.timer);
            log.info("game.saved_again", { game: room.id, day, commands: waiting.commands.length, after_ms: Math.round(performance.now() - room.unsaved.since) });
        }
        room.unsaved = null;
        room.waiting = { commands: [], snapshot: null };
        room.seq = seq;
        room.savedDay = day;
    }

    function onMessage(room, m) {
        switch (m.type) {
            case "ready":
                room.day = m.day;
                room.onReady();
                break;
            case "tick":
                room.lastTick = performance.now();
                save(room, m);
                for (const e of m.events) {
                    const gone = e.type === "eliminated" ? e.country : e.type === "integrated" ? e.subject : null;     // out of the game either way
                    if (gone) for (const seat of rulers(room, gone)) seatOut(room, seat, e.day);
                    if (e.type === "union") united(room, e.country, e.with);
                    if (e.type === "led") led(room, e.country, e.from);
                }
                everyone(room).emit("tick", { day: m.day, events: m.events, changes: m.pub });
                // each country's private part: what changed of it, and the events only it may see (view.js, splitEvents)
                for (const code of new Set([...Object.keys(m.priv), ...Object.keys(m.privEvents ?? {})])) {
                    io.to(`game:${room.id}:${code}`).emit("private", { day: m.day, changes: m.priv[code] ?? null, events: m.privEvents?.[code] ?? [] });
                }
                break;
            case "reply":
            case "view": {
                const resolve = room.pending.get(m.reqId);
                room.pending.delete(m.reqId);
                if (resolve) resolve(m);
                break;
            }
            case "paused":
                room.paused = m.paused;
                room.lastTick = performance.now();
                save(room, { day: m.day }, true);
                everyone(room).emit("paused", { paused: m.paused, day: m.day });
                break;
            case "speed":
                room.speed = m.speed;
                everyone(room).emit("speed", { speed: m.speed });
                break;
            case "over":
                // the game is won (SCENARIO.md, Victory): saved as finished, and never resumed
                // or every person's country is out: a defeat for all of them, finished with no winner
                if (room.unsaved) save(room, { day: m.day }, true);              // its replay needs every order
                db.q.finishGame.run(m.day, m.winner, m.hash ?? null, m.names && Object.keys(m.names).length ? JSON.stringify(m.names) : null, room.id);
                recordResult(room, m.scores);
                achievements?.gameEnded(room.id);                 // played over in the achievements' worker (src/achievements/)
                room.paused = true;
                room.over = m.winner ?? "defeat";
                clearTimers(room);
                everyone(room).emit("over", { day: m.day, winner: m.winner, why: m.why, defeated: Boolean(m.defeated) });
                retireIfEmpty(room);
                log.info("game.over", { game: room.id, winner: m.winner, defeated: Boolean(m.defeated), humans: [...room.seats.keys()], day: m.day });
                break;
            case "stats":
                log.info("game.timing", { game: room.id, days: m.days, mean_ms: Number(m.mean.toFixed(3)), max_ms: Number(m.max.toFixed(3)), budget_ms: tickMs / room.speed });
                break;
            case "stopped":
                save(room, m, true);
                if (room.onStopped) room.onStopped();
                break;
        }
    }

    // ask the worker something and wait for its answer
    function ask(room, message) {
        // a game whose worker died, or is being stopped, has nobody to answer: say so rather than leave the caller waiting
        if (room.dead) return Promise.resolve({ ok: false, error: "the game stopped", view: null });
        return new Promise((resolve) => {
            const reqId = room.nextReq++;
            room.pending.set(reqId, resolve);
            room.worker.postMessage({ ...message, reqId });
        });
    }

    // ---------- people in a game ----------

    const seatView = (seat) => ({ country: seat.plays, username: seat.username, state: seat.state });
    // who is here, as it changes — and so who votes on a pause asked for
    const tell = (room, seat) => { everyone(room).emit("presence", seatView(seat)); tally(room); };
    const caretaker = (room, country, mode) => room.worker.postMessage({ type: "caretaker", country, mode });
    // the seats that rule a country — two or more after a union (RULES.md §10) — and who plays it, as they stand: its people if
    // any of them is here; the caretaker if one is away but not yet two minutes; the full computer player once every one of them
    // is away longer, or has quit
    const rulers = (room, country) => [...room.seats.values()].filter((s) => s.plays === country);
    function control(room, country) {
        const seats = rulers(room, country).filter((s) => s.state !== "out");
        if (seats.some((s) => s.state === "present")) return null;
        return seats.some((s) => s.state === "away") ? "caretaker" : "full";
    }
    const hand = (room, country) => caretaker(room, country, control(room, country));

    // A union that grows needs every ruler's yes (RULES.md §10): a country ruled by two people or more proposes a union, or
    // accepts one, only once each of its rulers still in the game has given the same order. The orders are collected here, by
    // what they are ("propose:<country>", "answer:<question id>"), and the last one goes to the engine; until then each ruler is
    // told who has agreed ("consents"). A no to a union goes at once. Not saved: after a restart the rulers agree again.
    const deciding = (room, country) => rulers(room, country).filter((s) => s.state !== "quit" && s.state !== "out");
    function consentsOf(room, country) {
        const name = new Map([...room.seats.values()].map((s) => [s.userId, s.username]));
        return [...room.consents].filter(([k]) => k.startsWith(country + "|")).map(([k, ids]) => ({ what: k.slice(country.length + 1), yes: [...ids].map((id) => name.get(id)) }));
    }
    const tellConsents = (room, country) => io.to(`game:${room.id}:${country}`).emit("consents", consentsOf(room, country));
    // what of a ruler's order needs the others' yes too, or null
    async function needsAll(room, seat, cmd) {
        if (deciding(room, seat.plays).length < 2) return null;
        if (cmd?.type === "proposeUnion") return `propose:${cmd.with}`;
        if (cmd?.type !== "answerOffer" || !cmd.accept) return null;
        const view = await ask(room, { type: "view", country: seat.plays });
        return view.view?.countries[seat.plays]?.offers?.some((o) => o.id === cmd.id && o.kind === "union" && o.to === seat.plays) ? `answer:${cmd.id}` : null;
    }
    async function command(room, seat, cmd) {
        if (seat.state === "quit") return { ok: false, error: "you left this game" };
        const country = seat.plays, what = await needsAll(room, seat, cmd);
        if (what) {
            const key = `${country}|${what}`, yes = room.consents.get(key) ?? new Set();
            yes.add(seat.userId);
            room.consents.set(key, yes);
            const waiting = deciding(room, country).filter((s) => !yes.has(s.userId));
            if (waiting.length) { tellConsents(room, country); return { ok: true, events: [], waiting: waiting.map((s) => s.username) }; }
            room.consents.delete(key);
            tellConsents(room, country);
        } else if (cmd?.type === "answerOffer" && !cmd.accept && room.consents.delete(`${country}|answer:${cmd.id}`)) tellConsents(room, country);
        return ask(room, { type: "command", country, source: "human", cmd });
    }

    // a union (RULES.md §10): the seats that ruled `from` rule `into` with its own, at once — their pages join again as `into`
    function united(room, into, from) {
        for (const seat of rulers(room, from)) {
            seat.plays = into;
            db.q.setPlays.run(into, room.id, seat.country);
            tell(room, seat);
            log.info("game.seat_united", { game: room.id, country: seat.country, into });
        }
        hand(room, into);
    }
    // a person who left their country to lead what it gave birth to (RULES.md §11, Leading a revolt; the engine's "led"): their seat
    // rules the new one — their page joins again as it — and the country they left is the computer's
    function led(room, to, from) {
        for (const seat of rulers(room, from)) {
            seat.plays = to;
            db.q.setPlays.run(to, room.id, seat.country);
            tell(room, seat);
            log.info("game.seat_led", { game: room.id, country: seat.country, from, to });
        }
        hand(room, to);
        hand(room, from);
    }
    const setPaused = (room, paused) => room.worker.postMessage({ type: "pause", paused });
    // a single-player game's speed (socket.js checks it is one of SPEEDS); not saved: a game brought back runs at 1
    const setSpeed = (room, speed) => room.worker.postMessage({ type: "speed", speed });

    // A pause with other people (RULES.md §1). One asks; the game runs on while those here vote, PAUSE_VOTE_MS at most; it stands
    // still once more than half of them say yes (the one asking is a yes), and the request is lost once that can no longer be, or
    // the time is up — and its asker may not ask again for PAUSE_RETRY_MS. Paused, any one of them continues it, unasked: the
    // clock starts again RESUME_MS later, so that nobody is caught mid-order. Orders are taken all the while, as in the setup
    // minute. `room.vote` { userId, by, yes, no, until, timer } while a request is open; `room.hold` { by } while the players hold
    // the game; `room.resuming` { by, at, timer } in the seconds before it goes on. None of it is saved: a game brought back runs.
    const voters = (room) => [...new Set([...room.seats.values()].filter((s) => s.state === "present").map((s) => s.userId))];
    const nameOf = (room, userId) => [...room.seats.values()].find((s) => s.userId === userId)?.username ?? null;
    const majority = (n) => Math.floor(n / 2) + 1;
    const stop = (room, t) => { if (t) { clearTimeout(t); room.timers.delete(t); } };
    function holdView(room) {
        const v = room.vote, here = voters(room), now = Date.now();
        return {
            by: room.hold?.by ?? null,
            vote: v ? { by: v.by, yes: here.filter((u) => v.yes.has(u)).map((u) => nameOf(room, u)), no: here.filter((u) => v.no.has(u)).map((u) => nameOf(room, u)),
                needed: majority(here.length), voters: here.length, endsIn: Math.max(0, v.until - now) } : null,
            resumeBy: room.resuming?.by ?? null, resumeIn: room.resuming ? Math.max(0, room.resuming.at - now) : null,
        };
    }
    const tellHold = (room) => everyone(room).emit("hold", holdView(room));
    // where a request stands, as votes come in and people come and go
    function tally(room) {
        const v = room.vote;
        if (!v) return;
        const here = voters(room), yes = here.filter((u) => v.yes.has(u)).length, no = here.filter((u) => v.no.has(u)).length;
        if (here.length && yes >= majority(here.length)) closeVote(room, true);
        else if (!here.length || here.length - no < majority(here.length)) closeVote(room, false);
        else tellHold(room);
    }
    function closeVote(room, carried) {
        const v = room.vote;
        stop(room, v.timer);
        room.vote = null;
        if (carried) { room.hold = { by: v.by }; setPaused(room, true); }
        else room.retry.set(v.userId, Date.now() + pauseRetryMs);
        log.info("game.pause_vote", { game: room.id, carried, yes: v.yes.size, no: v.no.size, day: room.day });
        tellHold(room);
    }
    // nobody is left here: no request stands, and nothing holds the game but the wait for its players (waitForPlayers)
    function dropHold(room) {
        if (!room.vote && !room.hold && !room.resuming) return;
        if (room.vote) stop(room, room.vote.timer);
        if (room.resuming) stop(room, room.resuming.timer);
        room.vote = room.hold = room.resuming = null;
        tellHold(room);
    }
    // who may ask, vote and continue: a player here, in a game with other people that is going on
    function voterError(room, userId) {
        if (!room.multi) return "a single-player game pauses at once";
        if (room.over || room.ending) return "the game is over";
        if (!voters(room).includes(userId)) return "only a player in the game may do that";
        return null;
    }
    function askPause(room, userId) {
        const bad = voterError(room, userId);
        if (bad) return { ok: false, error: bad };
        if (room.setupUntil > Date.now()) return { ok: false, error: "the clock has not started yet" };
        if (room.hold || room.paused) return { ok: false, error: "the game is paused already" };
        if (room.vote) return { ok: false, error: "a pause has been asked for already: vote on it" };
        const wait = (room.retry.get(userId) ?? 0) - Date.now();
        if (wait > 0) return { ok: false, error: `your last request was turned down: ask again in ${Math.ceil(wait / 1000)} s` };
        room.vote = { userId, by: nameOf(room, userId), yes: new Set([userId]), no: new Set(), until: Date.now() + pauseVoteMs, timer: null };
        room.vote.timer = later(room, pauseVoteMs, () => { if (room.vote) closeVote(room, false); });
        log.info("game.pause_asked", { game: room.id, day: room.day });
        tally(room);                                                // alone here, or with one other who is away: paused at once
        return { ok: true };
    }
    function votePause(room, userId, yes) {
        const bad = voterError(room, userId);
        if (bad) return { ok: false, error: bad };
        if (!room.vote) return { ok: false, error: "no pause is being asked for" };
        room.vote.yes.delete(userId);
        room.vote.no.delete(userId);
        (yes ? room.vote.yes : room.vote.no).add(userId);
        tally(room);
        return { ok: true };
    }
    function continueGame(room, userId) {
        const bad = voterError(room, userId);
        if (bad) return { ok: false, error: bad };
        if (!room.hold) return { ok: false, error: "the game is not paused by its players" };
        if (room.resuming) return { ok: true };
        const at = Date.now() + resumeMs;
        room.resuming = { by: nameOf(room, userId), at, timer: later(room, resumeMs, () => {
            room.resuming = room.hold = null;
            if (!room.emptyTimer && !room.over && !room.ending) setPaused(room, false);
            tellHold(room);
        }) };
        log.info("game.pause_ended", { game: room.id, day: room.day });
        tellHold(room);
        return { ok: true };
    }

    // the player has been away too long: the full computer player takes the country
    function becomeFull(room, seat) {
        seat.timer = null;
        seat.state = "full";
        hand(room, seat.plays);
        tell(room, seat);
        log.info("game.seat_full", { game: room.id, country: seat.country });
        checkEnd(room);
    }

    // a player's country is eliminated: they are out, and may watch to the end. (In a single-player game the worker ends the game.)
    function seatOut(room, seat, day) {
        db.q.markOut.run(day, room.id, seat.country);
        if (!room.multi || seat.state === "out") return;
        if (seat.timer) { clearTimeout(seat.timer); room.timers.delete(seat.timer); seat.timer = null; }
        seat.state = "out";
        tell(room, seat);
        log.info("game.seat_out", { game: room.id, country: seat.country, day });
        checkEnd(room);
    }

    // a multiplayer game with nobody left playing in it ends: finished and ranked if some of its people were eliminated (they
    // keep their places, and the last to leave ranks as still in: results.js) — otherwise abandoned. Every country out: the
    // worker ends it as a defeat
    function checkEnd(room) {
        if (!room.multi || room.over || room.ending) return;
        const seats = [...room.seats.values()];
        if (seats.every((s) => s.state === "out")) return;
        if (seats.some((s) => s.state === "present")) return;
        // nobody in it, but some may come back (away, or played by the computer meanwhile): it pauses and waits EMPTY_MS
        if (seats.some((s) => s.state === "away" || s.state === "full")) { waitForPlayers(room); return; }
        endGame(room);
    }

    // a game with nobody in it stands still and waits for one of its players; the first back sets it going (attach)
    function waitForPlayers(room) {
        if (room.emptyTimer) return;
        dropHold(room);
        setPaused(room, true);
        room.emptyUntil = Date.now() + emptyMs;
        room.emptyTimer = later(room, emptyMs, () => {
            room.emptyTimer = null;
            room.emptyUntil = 0;
            if (![...room.seats.values()].some((s) => s.state === "present")) endGame(room);
        });
        log.info("game.empty", { game: room.id, day: room.day, wait_ms: emptyMs });
        tellLobby();
    }
    function stopWaiting(room) {
        if (!room.emptyTimer) return;
        clearTimeout(room.emptyTimer);
        room.timers.delete(room.emptyTimer);
        room.emptyTimer = null;
        room.emptyUntil = 0;
        if (!room.setupUntil || room.setupUntil <= Date.now()) setPaused(room, false);         // (the setup minute keeps its own clock)
        tellLobby();
    }

    // no player left to come back: finished and ranked if some were eliminated, abandoned otherwise
    function endGame(room) {
        if (room.over || room.ending) return;
        const seats = [...room.seats.values()];
        room.ending = true;
        if (seats.some((s) => s.state === "out")) {
            log.info("game.left", { game: room.id, day: room.day });
            room.worker.postMessage({ type: "end" });          // finished in the worker, which answers "over" (saved as any end)
            return;
        }
        db.q.abandonGame.run(room.day, room.id);
        everyone(room).emit("over", { day: room.day, winner: null, abandoned: true });
        log.info("game.abandoned", { game: room.id, day: room.day });
        retire(room);
    }

    // each person's standing in a game that is over, among the people (results.js), kept for the leaderboard
    function recordResult(room, table) {
        if (!table) return;
        const rows = new Map(db.q.seatQuits.all(room.id).map((r) => [r.country, r]));
        const seats = [...room.seats.values()].map(({ country, plays }) => ({ country, plays, quitDay: rows.get(country)?.quit_day ?? null, outDay: rows.get(country)?.out_day ?? null }));
        db.tx(() => { for (const r of rankHumans(seats, table)) db.q.setResult.run(r.place, r.settlements, r.pop, room.id, r.country); });
    }

    // let a single-player game go from memory: saved where it stands, and brought back when its player opens it again
    function unload(room) {
        if (room.over || room.ending || room.unloading || closing) return;
        if (room.unsaved) { room.idleTimer = later(room, idleMs, () => unload(room)); return; }      // what waits to be saved is only here
        room.unloading = true;
        log.info("game.unloaded", { game: room.id, day: room.day });
        retire(room);
    }

    // stop a game's worker for good, saving where it got to
    function retire(room) {
        if (room.dead) return;
        room.dead = true;
        clearTimers(room);
        const done = () => { room.worker.terminate().catch(() => {}); live.delete(room.id); room.onGone(); };
        const timer = setTimeout(done, 3000);
        timer.unref();
        room.onStopped = () => { clearTimeout(timer); done(); };
        room.worker.postMessage({ type: "stop" });
    }

    // a socket of the player's joins the game: they have their country back, at once
    function attach(room, userId, socketId) {
        const seat = [...room.seats.values()].find((s) => s.userId === userId);
        if (!seat) return { error: "you have no seat in this game" };
        if (seat.state === "quit") return { error: "you left this game" };
        if (room.ending) return { error: "this game is over: nobody was left" };
        seat.sockets.add(socketId);
        if (seat.state === "out") return { seat };              // watching: their country is no more
        if (room.idleTimer) { clearTimeout(room.idleTimer); room.timers.delete(room.idleTimer); room.idleTimer = null; }
        if (seat.state !== "present") {
            if (seat.timer) { clearTimeout(seat.timer); room.timers.delete(seat.timer); seat.timer = null; }
            seat.state = "present";
            if (room.multi) hand(room, seat.plays);
            tell(room, seat);
            log.info("game.seat_back", { game: room.id, country: seat.country });
            if (room.multi) stopWaiting(room);
        }
        return { seat };
    }

    // a game that is over has nothing left to run: its worker goes once none of its players has it open (its replay remains)
    function retireIfEmpty(room) {
        if (room.over && [...room.seats.values()].every((s) => !s.sockets.size)) retire(room);
    }

    // a socket of the player's leaves (or is lost)
    function detach(room, userId, socketId) {
        if (closing) return;
        const seat = [...room.seats.values()].find((s) => s.userId === userId);
        if (!seat || !seat.sockets.delete(socketId)) return;
        if (room.over) { retireIfEmpty(room); return; }
        if (seat.sockets.size || seat.state !== "present") return;          // (one who is out only watched)
        if (!room.multi) {
            // leaving a single-player game pauses it; it waits for the player to come back
            seat.state = "idle";
            setPaused(room, true);
            if (!room.over) room.idleTimer = later(room, idleMs, () => unload(room));
            return;
        }
        if (room.over || room.ending) return;                       // nothing is left to look after
        seat.state = "away";
        hand(room, seat.plays);
        seat.timer = later(room, awayMs, () => becomeFull(room, seat));
        tell(room, seat);
        log.info("game.seat_away", { game: room.id, country: seat.country });
        checkEnd(room);                                             // the last one here gone: the game waits for them
    }

    // a player gives their country to the computer for good
    function quit(room, userId) {
        const seat = [...room.seats.values()].find((s) => s.userId === userId);
        if (!seat) return { ok: false, error: "you have no seat in this game" };
        if (!room.multi) return { ok: false, error: "a single-player game just waits for you: close the page" };
        if (seat.state === "quit" || seat.state === "out") return { ok: true };
        db.q.markQuit.run(room.day, room.id, userId);
        if (seat.timer) { clearTimeout(seat.timer); room.timers.delete(seat.timer); seat.timer = null; }
        seat.state = "quit";
        seat.sockets.clear();
        hand(room, seat.plays);
        tell(room, seat);
        log.info("game.seat_quit", { game: room.id, country: seat.country });
        checkEnd(room);
        return { ok: true };
    }

    // an active game from its latest snapshot and the commands after it
    function resume(row) {
        try {
            if (row.rules_version !== RULES_VERSION) throw new Error("played under rules version " + row.rules_version + ", this server plays " + RULES_VERSION);
            const snap = db.q.snapshot.get(row.id);
            const commands = db.q.commandsFrom.all(row.id, snap ? snap.day : 0).map((c) => ({ day: c.day, cmd: JSON.parse(c.cmd) }));
            const room = launch(row, { snapshot: snap ? snap.state : null, commands });
            // a multiplayer game comes back with every player away: it waits for them (EMPTY_MS), and runs again when one is back
            room.ready.then(() => {
                log.info("game.resumed", { game: row.id, day: row.day, from: snap ? snap.day : 0, commands: commands.length });
                if (room.multi) checkEnd(room);
            }, () => {});
            return room;
        } catch (err) {
            log.error("game.resume_failed", { game: row.id, err });
            return null;
        }
    }

    // ---------- tables ----------

    const table = (id) => {
        const row = db.q.game.get(Number(id));
        return row && row.status === "lobby" ? row : null;
    };
    const tellLobby = () => io.to("lobby").emit("lobby:changed");
    // who may see a room, take a seat at it and watch its game: anyone if it is public; if it is the host's friends', the host,
    // the host's friends and whoever has a seat (a friendship ended since does not take a seat away)
    const friends = (a, b) => Boolean(db.q.areFriends.get(a, b, b, a));
    // why a game has no replay (a 404 or a 409, as replayOf answers), or null: it must be over, and played under today's rules
    const unreplayable = (g) => {
        if (!g) return { status: 404, error: "no such game" };
        if (g.status === "outdated") return { status: 409, error: "that game ended unfinished when the rules or its map changed: it has no replay" };
        if (g.map_fp && scenarios.get(g.scenario)?.fp !== g.map_fp) return { status: 409, error: "that game's map has changed since it was played, so it cannot be played over" };
        if (g.status !== "finished" && g.status !== "abandoned") return { status: 409, error: "that game is still being played" };
        if (g.rules_version !== RULES_VERSION) return { status: 409, error: "that game was played under rules version " + g.rules_version + ", and this server plays " + RULES_VERSION + ", so it cannot be replayed exactly" };
        return null;
    };
    const mayFollow = (visibility, hostId, userId, seated = false) => visibility !== "friends" || userId === hostId || seated || friends(hostId, userId);
    const mayWatch = (room, userId) => mayFollow(room.visibility, room.host, userId, [...room.seats.values()].some((s) => s.userId === userId));

    function seatsOf(id) {
        return db.q.seats.all(id).map((s) => ({ country: s.country, username: s.username, userId: s.user_id }));
    }

    function validCountry(scenario, country) {
        return scenarios.get(scenario)?.data.countries.some((c) => c.code === country);
    }

    return {
        get: (id) => live.get(Number(id)),
        // why a game cannot be opened, for the page to say (socket.js, join): ended as outdated when the rules or its map changed, or
        // over; null for one that is not there at all
        closedWhy(id) {
            const g = db.q.game.get(Number(id));
            if (!g) return null;
            if (g.status === "outdated") return `this game ended unfinished when the rules (now version ${RULES_VERSION}) or its map changed: start a new one`;
            if (g.status === "finished") return "this game is over: its replay is in your games";
            return null;
        },
        mayWatch: (room, userId) => mayWatch(room, userId),

        // a new table, the host in the seat of `country`
        createTable({ userId, scenario, country, seed, visibility = "public", ai = "normal", aiEmpire = null, length = "normal" }) {
            if (!GAME_LENGTHS.includes(length)) return { error: `a game is ${GAME_LENGTHS.slice(0, -1).join(", ")} or ${GAME_LENGTHS.at(-1)}` };
            if (!["public", "friends"].includes(visibility)) return { error: "a room is public or for your friends" };
            if (!AI_LEVELS.includes(ai)) return { error: `the computer players are ${AI_LEVELS.join(" or ")}` };
            if (aiEmpire !== null && !AI_LEVELS.includes(aiEmpire)) return { error: `the Empire's members' computer players are ${AI_LEVELS.join(" or ")}, or as the others'` };
            if (!scenarios.has(scenario)) return { error: `no scenario ${scenario}` };
            if (!lengthsFor(scenarios.get(scenario).data).includes(length)) return { error: `a short game is for a map of ${SHORT_FROM} settlements or more` };
            // every game started is a thread: one person cannot open them without end
            if (db.q.tablesHostedBy.all(userId).length >= MAX_TABLES) return { error: `you have ${MAX_TABLES} rooms open already: start or cancel one` };
            const running = [...live.values()].filter((r) => !r.over && !r.ending && [...r.seats.values()].some((x) => x.userId === userId)).length;
            if (running >= MAX_RUNNING) return { error: `you have ${MAX_RUNNING} games running: finish or leave one first` };
            if (!validCountry(scenario, country)) return { error: `no country ${country} in ${scenario}` };
            const id = db.tx(() => {
                const { lastInsertRowid } = db.q.insertGame.run(scenario, seed, RULES_VERSION, country, "lobby", userId, visibility, ai, aiEmpire, length);
                db.q.insertSeat.run(lastInsertRowid, country, userId);
                return Number(lastInsertRowid);
            });
            log.info("table.created", { game: id, scenario, host: userId, country, visibility, ai, aiEmpire, length });
            tellLobby();
            return { id };
        },

        // the tables waiting for people, each with who sits where
        tables: (userId) => db.q.tables.all().map((t) => ({ t, seats: seatsOf(t.id) }))
            .filter(({ t, seats }) => mayFollow(t.visibility, t.host_id, userId, seats.some((s) => s.userId === userId)))
            .map(({ t, seats }) => ({ id: t.id, scenario: t.scenario, host: t.host, hostId: t.host_id, createdAt: t.created_at, visibility: t.visibility, length: t.game_length ?? "normal", seats: seats.map(({ country, username }) => ({ country, username })) })),

        // the host makes a waiting room public or their friends' (seats already taken stay taken)
        setVisibility(id, userId, visibility) {
            const row = table(id);
            if (!row) return { error: "that room is gone or its game has started" };
            if (row.host_id !== userId) return { error: "only the host decides who may join" };
            if (!["public", "friends"].includes(visibility)) return { error: "a room is public or for your friends" };
            db.q.setVisibility.run(visibility, row.id);
            tellLobby();
            return { ok: true };
        },

        joinTable(id, userId, country) {
            const row = table(id);
            if (!row) return { error: "that room is gone or its game has started" };
            if (!validCountry(row.scenario, country)) return { error: `no country ${country} in ${row.scenario}` };
            if (!mayFollow(row.visibility, row.host_id, userId)) return { error: "that room is for the host's friends" };
            const seats = seatsOf(row.id);
            if (seats.some((s) => s.userId === userId)) return { error: "you already have a seat in this room" };
            if (seats.length >= maxHumans) return { error: `a game has at most ${maxHumans} people` };
            if (seats.some((s) => s.country === country)) return { error: `${country} is taken` };
            db.q.insertSeat.run(row.id, country, userId);
            log.info("table.joined", { game: row.id, user: userId, country });
            tellLobby();
            return { ok: true };
        },

        leaveTable(id, userId) {
            const row = table(id);
            if (!row) return { error: "that room is gone or its game has started" };
            if (row.host_id === userId) return { error: "the host cancels the room instead" };
            if (!db.q.seatOfUser.get(row.id, userId)) return { error: "you have no seat in this room" };
            db.q.deleteSeat.run(row.id, userId);
            log.info("table.left", { game: row.id, user: userId });
            tellLobby();
            return { ok: true };
        },

        cancelTable(id, userId) {
            const row = table(id);
            if (!row) return { error: "that room is gone or its game has started" };
            if (row.host_id !== userId) return { error: "only the host cancels a room" };
            db.q.setStatus.run("aborted", row.id);
            log.info("table.cancelled", { game: row.id, host: userId });
            for (const s of seatsOf(row.id)) io.to(`user:${s.userId}`).emit("table:cancelled", { id: row.id });
            tellLobby();
            return { ok: true };
        },

        // the host starts the game, with seats still open if they like: the computer takes them. Resolves once it runs.
        async startTable(id, userId) {
            const row = table(id);
            if (!row) return { error: "that room is gone or its game has started" };
            if (row.host_id !== userId) return { error: "only the host starts a game" };
            db.q.startGame.run(RULES_VERSION, scenarios.get(row.scenario)?.fp ?? null, row.id);
            const room = launch(db.q.game.get(row.id));
            try {
                await room.ready;
            } catch (err) {
                db.q.setStatus.run("aborted", row.id);
                return { error: "the game could not be started" };
            }
            // two or more people: the clock stands still for a minute (RULES.md §1), then runs for good
            if (room.multi) {
                room.setupUntil = Date.now() + setupMs;
                later(room, setupMs, () => {
                    room.setupUntil = 0;
                    if (room.over || room.ending) return;
                    if ([...room.seats.values()].some((s) => s.state === "present")) setPaused(room, false);
                    else checkEnd(room);                            // nobody has opened it yet: it waits for them
                });
            }
            log.info("game.started", { game: row.id, scenario: row.scenario, humans: [...room.seats.keys()], multi: room.multi });
            for (const s of room.seats.values()) io.to(`user:${s.userId}`).emit("table:started", { id: row.id });
            tellLobby();
            return { ok: true, id: row.id };
        },

        // a game in memory, or brought back from its snapshot and the commands after it — for someone with a seat in it, so
        // that nobody can make the server load other people's games: null if there is no such game going
        async open(id, userId) {
            id = Number(id);
            let room = live.get(id);
            while (room?.unloading) { await room.gone; room = live.get(id); }     // one being let go is let go first
            if (room) return room;
            const row = db.q.game.get(id);
            return row?.status === "active" && db.q.seatOfUser.get(id, userId) ? resume(row) : null;
        },

        // after a restart, the games with several people are brought back at once — they run on without waiting for anyone;
        // a single-player game waits to be opened (open)
        resumeAll() {
            for (const row of db.q.activeGames.all()) {
                if (db.q.seats.all(row.id).length > 1) resume(row);
            }
        },

        // a replay: everything a browser needs to play a finished game over with the engine it already has
        replayOf(id) {
            const g = db.q.replayGame.get(Number(id)), why = unreplayable(g);
            if (why) return why;
            const seats = db.q.seats.all(g.id);
            return {
                status: 200, replay: {
                    id: g.id, scenario: g.scenario, seed: g.seed, rulesVersion: g.rules_version, endDay: g.day, winner: g.winner, resultHash: g.result_hash, length: g.game_length ?? "normal",
                    humans: seats.map((x) => ({ country: x.country, username: x.username.startsWith("deleted-") ? "deleted" : x.username })),
                    log: db.q.allCommands.all(g.id).map((c) => ({ day: c.day, country: c.country, source: c.source, cmd: JSON.parse(c.cmd) })),
                },
            };
        },

        // where a replay may go at once (the replay page's To the end): the game's last snapshot — for a finished game its final state,
        // every command in it (worker.js, finish); for an abandoned one the last kept, a start of a year, from which the page plays on
        finalOf(id) {
            const g = db.q.replayGame.get(Number(id)), why = unreplayable(g);
            if (why) return why;
            const snap = db.q.snapshot.get(g.id);
            if (!snap) return { status: 404, error: "that game has no saved state" };
            return { status: 200, final: { day: snap.day, final: g.status === "finished" && snap.day === g.day, state: snap.state } };
        },

        // a picture of a game that has no replay — played under older rules, or ended unfinished when they changed (TODO.md #81): who
        // held what in its last saved state (a finished game's final one, else the start of its last year), only what the map needs —
        // owners, people, capitals and subjects — whatever rules it was played under. Not of a game still going, nor of one whose
        // map has changed since (its settlements no longer the map's). A finished or abandoned game's is anyone's, as its replay would
        // be; one cut off unfinished (outdated) only its players', for it may have been kept for the host's friends
        pictureOf(id, userId) {
            const g = db.q.game.get(Number(id));
            if (!g || g.status === "lobby") return { status: 404, error: "no such game" };
            if (g.status === "outdated" && !seatsOf(g.id).some((s) => s.userId === userId)) return { status: 403, error: "only its players may see a game that ended unfinished" };
            if (g.status === "active" || g.status === "aborted") return { status: 409, error: g.status === "active" ? "that game is still being played" : "that game never began" };
            const snap = db.q.snapshot.get(g.id), sc = scenarios.get(g.scenario)?.data;
            if (!snap || !sc) return { status: 404, error: "that game has no saved state" };
            const st = JSON.parse(snap.state), ids = new Set(sc.settlements.map((s) => s.id));
            if (!Object.values(st.settlements ?? {}).every((s) => ids.has(s.id) || s.founded !== undefined)) return { status: 409, error: "that game's map has changed since it was played: no picture of it can be drawn" };
            const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
            return { status: 200, picture: {
                id: g.id, scenario: g.scenario, status: g.status, rulesVersion: g.rules_version, winner: g.winner, day: snap.day, final: g.status === "finished" && snap.day === g.day,
                humans: seatsOf(g.id).map((s) => ({ country: s.country, username: s.username })),
                state: { day: snap.day,
                    settlements: Object.fromEntries(Object.entries(st.settlements).map(([k, s]) => [k, pick(s, ["id", "owner", "pop", "founded"])])),
                    countries: Object.fromEntries(Object.entries(st.countries).map(([k, c]) => [k, pick(c, ["code", "name", "capital", "seats", "overlord", "subjectKind", "rebel", "out", "formed", "risen"])])),
                    memory: { unions: st.memory?.unions ?? [] } },
            } };
        },

        // everyone, ranked over the games they finished: most firsts among people, then victories, the best average place,
        // the most games; those who have finished none come last, by name
        leaderboard: () => db.q.leaderboard.all().map(boardRow).sort((x, y) => y.firsts - x.firsts || y.victories - x.victories || (x.averagePlace ?? 99) - (y.averagePlace ?? 99) || y.games - x.games || (x.username < y.username ? -1 : 1)),

        // games that should be ticking and have not for this long (in ms): the loop is stuck (src/health.js)
        stalled: (ms) => [...live.values()].filter((r) => !r.paused && !r.over && !r.ending && !r.unloading && performance.now() - r.lastTick > ms).map((r) => r.id),

        // games whose saves have failed for this long (in ms), and still do: `stalled` does not see them, for they tick on
        saveFailing: (ms) => [...live.values()].filter((r) => r.unsaved && performance.now() - r.unsaved.since > ms).map((r) => r.id),

        // housekeeping, run daily by the server (src/retention.js)
        sweepTables(hours) {
            const stale = db.q.staleTables.all("-" + hours + " hours");
            for (const t of stale) {
                db.q.setStatus.run("aborted", t.id);
                for (const x of seatsOf(t.id)) io.to("user:" + x.userId).emit("table:cancelled", { id: t.id });
            }
            if (stale.length) { log.info("table.expired", { tables: stale.length, hours }); tellLobby(); }
            return stale.length;
        },
        sweepChat(days) {
            const removed = days < 0 ? 0 : db.q.deleteOldChat.run("-" + days + " days").changes;
            if (removed) log.info("chat.retention", { removed, days });
            return removed;
        },

        // another person's profile, as anyone signed in may see it: their name, when they joined, their leaderboard row and the
        // games of theirs that are over (finished or abandoned, whose replays anyone may watch) — not the ones still going.
        // Null for no such account, or one deleted.
        player(name) {
            const u = typeof name === "string" ? db.q.visibleUserByName.get(name) : null;
            if (!u) return null;                                    // no such account, or a deleted or deactivated one
            const row = db.q.leaderboard.all().find((r) => r.username === u.username);
            const games = db.q.gamesOf.all(u.id).filter((g) => g.status === "finished" || g.status === "abandoned")
                .map((g) => ({ id: g.id, scenario: g.scenario, status: g.status, winner: g.winner, day: g.day, country: g.country, people: g.seated, place: g.place, out: g.out_day !== null, names: namesOf(g) }));
            return { username: u.username, joined: u.created_at, row: row ? boardRow(row) : null, games };
        },

        // the games being played now that anyone signed in may watch (socket.js, watch): live, going, not ending; with their
        // people and whether `userId` has a seat in one (then it plays it rather than watches)
        liveGames: (userId) => [...live.values()].filter((r) => !r.over && !r.ending && !r.unloading && mayWatch(r, userId)).map((r) => ({
            id: r.id, scenario: r.scenario, day: r.day, multi: r.multi, paused: r.paused,
            people: [...r.seats.values()].map((s) => ({ country: s.plays, username: s.username.startsWith("deleted-") ? "deleted" : s.username, state: s.state })),
            mine: [...r.seats.values()].some((s) => s.userId === userId),
        })).sort((a, b) => b.people.length - a.people.length || b.id - a.id),

        // the games a person has a seat in
        gamesOf: (userId) => db.q.gamesOf.all(userId).map((g) => ({
            id: g.id, scenario: g.scenario, status: g.status, winner: g.winner, day: g.day, country: g.country, people: g.seated,
            place: g.place, out: g.out_day !== null, live: live.has(g.id), paused: Boolean(g.paused), names: namesOf(g),
            // a game with nobody in it, waiting for its players: the milliseconds left before it ends
            waiting: live.get(g.id)?.emptyUntil ? Math.max(0, live.get(g.id).emptyUntil - Date.now()) : null,
        })),

        seatOf: (id, userId) => db.q.seatOfUser.get(Number(id), userId)?.country ?? null,
        seatList: (room) => [...room.seats.values()].map(seatView),
        chatOf: (room, limit = 50) => db.q.chatOf.all(room.id, limit).reverse().map(chatView),
        say(room, userId, text) {
            if ([...room.seats.values()].some((x) => x.userId === userId && x.state === "quit")) return { ok: false, error: "you left this game" };
            text = typeof text === "string" ? text.trim() : "";
            if (!text || text.length > CHAT_MAX) return { ok: false, error: `a message is 1 to ${CHAT_MAX} characters` };
            const { lastInsertRowid } = db.q.insertChat.run(room.id, userId, text);
            const msg = chatView(db.q.chatById.get(Number(lastInsertRowid)));
            io.to(`game:${room.id}`).emit("chat", msg);
            return { ok: true };
        },
        attach, detach, quit,

        // a person's command, in the country their seat rules — a union's, once every ruler has given it (consent)
        command,
        consentsOf,
        view: (room, country) => ask(room, { type: "view", country }).then((m) => m.view),
        setPaused,
        setSpeed,
        askPause, votePause, continueGame, holdOf: holdView,
        setCaretaker: caretaker,

        // stop every game, saving where each got to
        async close() {
            closing = true;
            await Promise.all([...live.values()].map((room) => new Promise((resolve) => {
                clearTimers(room);
                const done = () => { clearTimeout(timer); room.worker.terminate().then(resolve, resolve); };
                const timer = setTimeout(done, 3000);
                room.onStopped = done;
                room.worker.postMessage({ type: "stop" });
            })));
            live.clear();
        },
    };
}

// a person's row of the leaderboard, from the query's sums
const boardRow = (r) => ({
    username: r.username, games: r.games, shared: r.shared, firsts: r.firsts, victories: r.victories,
    averagePlace: r.shared ? Math.round(r.place_sum / r.shared * 100) / 100 : null,
    // victories in % of the finished games — not counting those everyone left with nobody winning, which this person left last
    winRate: r.games - (r.unrated ?? 0) ? Math.round(r.victories / (r.games - (r.unrated ?? 0)) * 100) : null,
});
const chatView = (m) => ({ id: m.id, userId: m.user_id, username: m.username, text: m.text, at: m.created_at });
