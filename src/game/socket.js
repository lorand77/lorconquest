// Every Socket.IO event (design.md, "Messages"). A socket belongs to a signed-in user — the handshake carries the same
// session cookie as the REST routes, and is refused without one — and joins rooms: "user:<id>" (everything addressed to
// the person), "session:<hash>" (so signing out drops the session's sockets), "lobby", and a game's rooms.
//
//   lobby:enter                   -> { ok }   the socket then hears "lobby:changed" (the tables or their seats changed),
//                                   "table:started" { id } / "table:cancelled" { id } for tables it has a seat at, and
//                                   "online" [{ username, playing }] — who has the lobby or a game open — at once and on change
//   join    { gameId }            -> { ok, gameId, scenario, me, consents, multi, paused, speed, tickMs, view, seats, setup, chat, hold }
//                                   the user's seat in the game; the socket then receives "tick" { day, events, changes },
//                                   "private" { day, changes }, "paused", "speed" { speed }, "presence" { country, username, state },
//                                   "chat" { id, userId, username, text, at }, "hold" (pause), "over" { day, winner, why?, defeated?, abandoned? }, "failed"
//   watch   { gameId }            -> { ok, gameId, scenario, multi, paused, speed, tickMs, view, seats, setup, hold, over }
//                                   a game being played, watched: the public view (no country's private part, no questions
//                                   waiting); the socket then hears "tick", "paused", "speed", "presence" and "over" — never "private"
//                                   or "chat" — and gives no orders
//   command { cmd }               -> { ok, error, events, waiting? }   the country is always the user's seat's, never the client's;
//                                   in a union, an order that needs every ruler (rooms.js, consent) waits for the others: `waiting`
//                                   names them, and the country's rulers hear "consents" [{ what, yes: [username] }]
//   pause   { paused }            -> { ok, error }           alone, at once; with other people (rooms.js, askPause) true asks the
//                                   others for a pause and false continues one they hold — every socket of the game then hears
//                                   "hold" { by, vote: { by, yes, no, needed, voters, endsIn } | null, resumeBy, resumeIn }
//   pauseVote { yes }             -> { ok, error }           a player's answer to a pause asked for
//   speed   { speed }             -> { ok, error }           single-player games only: ½, 1, 2 or 4 days a tick's time (SPEEDS)
//   chat    { text }              -> { ok, error }
//   quit                          -> { ok, error }           give the country to the computer for good (multiplayer)
//   achievements:progress {}      -> { ok, day, feats, awarded } | { ok: false, error }   what the player has earned so far, awarded (single-player)
//
// Leaving a game — a closed page, a lost connection — is what makes a player "away" (rooms.js).
import { offensiveName } from "../auth/usernamePolicy.js";

const reply = (ack, value) => { if (typeof ack === "function") ack(value); };

// the speeds a single-player game may run at (RULES.md §1): days in the time one usually takes
export const SPEEDS = [0.5, 1, 2, 4];

// a person may send this many chat messages in this many milliseconds, from all their tabs together
const CHAT_BURST = 5, CHAT_WINDOW_MS = 5000;
// the longest command a client may send, as JSON: a peace naming every settlement of the larger map is well under it
const COMMAND_MAX = 8000;
// how often sockets whose session has ended are closed (attachSockets)
const SWEEP_MS = 30 * 1000;

export function attachSockets({ io, rooms, sessions, log, tickMs, achievements = null }) {
    // every half minute, sockets whose session has ended are closed: an account deactivated or deleted by hand (tools/user.js,
    // another process, which cannot reach them) is logged out of the pages it has open, and leaves its games and the lobby
    const sweep = setInterval(() => {
        for (const socket of io.of("/").sockets.values()) if (!sessions.userOf(socket.request.headers)) socket.disconnect(true);
    }, SWEEP_MS);
    sweep.unref();
    io.on("close", () => clearInterval(sweep));
    // who is online — has the lobby or a game open — for the lobby's list: per person, what each of their sockets has open.
    // Kept in memory only; a person is online while any of their sockets is in the lobby or a game, and playing while one
    // is in a game.
    const online = new Map();                               // user id -> { username, sockets: Map(socket id -> "lobby" | "game") }
    const onlineList = () => [...online.values()]
        .map((u) => ({ username: u.username, playing: [...u.sockets.values()].includes("game") }))
        .sort((a, b) => (a.username < b.username ? -1 : 1));
    let told = "";
    const tellOnline = () => {
        const list = onlineList(), json = JSON.stringify(list);
        if (json === told) return;
        told = json;
        io.to("lobby").emit("online", list);
    };
    const mark = (user, socketId, what) => {
        let u = online.get(user.id);
        if (!u) online.set(user.id, (u = { username: user.username, sockets: new Map() }));
        if (what) u.sockets.set(socketId, what);
        else u.sockets.delete(socketId);
        if (!u.sockets.size) online.delete(user.id);
        tellOnline();
    };

    // who is asking: the session of the cookie, or nobody, and then the handshake is refused
    io.use((socket, next) => {
        const user = sessions.userOf(socket.request.headers);
        if (!user) return next(new Error("sign in first"));
        socket.user = user;
        next();
    });

    // the chat's burst limit is a person's, whichever of their tabs they write from
    const saidBy = new Map();

    io.on("connection", (socket) => {
        const { user } = socket;
        let room = null, seat = null, watching = null;
        socket.join([`user:${user.id}`, `session:${user.hash}`]);

        // a handler that fails answers the caller and logs, never takes the server down
        const on = (event, handler) => socket.on(event, async (msg, ack) => {
            // a session that has ended since the handshake ends the socket
            if (!sessions.userOf(socket.request.headers)) { socket.disconnect(true); return; }
            try {
                await handler(msg, ack);
            } catch (err) {
                log.error("socket.handler_failed", { event, err });
                reply(ack, { ok: false, error: "Server error." });
            }
        });

        on("lobby:enter", (msg, ack) => {
            socket.join("lobby");
            mark(user, socket.id, "lobby");
            socket.emit("online", onlineList());
            reply(ack, { ok: true });
        });

        on("join", async (msg, ack) => {
            const r = await rooms.open(msg?.gameId, user.id);
            // (a game ended when the rules or its map changed says so, rather than "no such game")
            if (!r) return reply(ack, { ok: false, error: rooms.closedWhy(msg?.gameId) ?? "no such game" });
            try {
                await r.ready;
            } catch {
                return reply(ack, { ok: false, error: "the game could not be started" });
            }
            // a page closed while the game was being brought back: its socket must not be counted as a player there
            if (socket.disconnected) return;
            if (room !== r) leave();
            const joined = rooms.attach(r, user.id, socket.id);
            if (joined.error) return reply(ack, { ok: false, error: joined.error });
            room = r;
            seat = joined.seat;
            if (watching) { socket.leave(`watch:${watching}`); watching = null; }
            mark(user, socket.id, "game");
            socket.join([`game:${room.id}`, `game:${room.id}:${seat.plays}`]);
            const view = await rooms.view(room, seat.plays);
            log.debug("socket.join", { game: room.id, socket: socket.id, country: seat.plays });
            reply(ack, {
                ok: true, gameId: room.id, scenario: room.scenario, me: seat.plays, consents: rooms.consentsOf(room, seat.plays), multi: room.multi, paused: room.paused, speed: room.speed, tickMs, view,
                seats: rooms.seatList(room), setup: Math.max(0, room.setupUntil - Date.now()), chat: rooms.chatOf(room), hold: rooms.holdOf(room),
                over: room.over ?? null,
            });
        });

        on("watch", async (msg, ack) => {
            const r = rooms.get(msg?.gameId);
            if (!r || r.over || r.ending || r.unloading) return reply(ack, { ok: false, error: "that game is not being played now" });
            if (!rooms.mayWatch(r, user.id)) return reply(ack, { ok: false, error: "that game is for the host's friends" });
            try { await r.ready; } catch { return reply(ack, { ok: false, error: "that game is not being played now" }); }
            if (socket.disconnected) return;
            if (room) leave();
            if (watching) socket.leave(`watch:${watching}`);
            watching = r.id;
            socket.join(`watch:${r.id}`);
            mark(user, socket.id, "lobby");                         // online, not playing
            const view = await rooms.view(r, null);
            reply(ack, {
                ok: true, gameId: r.id, scenario: r.scenario, multi: r.multi, paused: r.paused, speed: r.speed, tickMs, view,
                seats: rooms.seatList(r), setup: Math.max(0, r.setupUntil - Date.now()), hold: rooms.holdOf(r), over: r.over ?? null,
            });
        });

        on("command", async (msg, ack) => {
            if (!room) return reply(ack, { ok: false, error: "join a game first" });
            if (!msg || typeof msg.cmd !== "object" || msg.cmd === null) return reply(ack, { ok: false, error: "no command" });
            // every command is kept in the game's log as it came: one padded with junk would fill the disk
            if (JSON.stringify(msg.cmd).length > COMMAND_MAX) return reply(ack, { ok: false, error: "that command is too long" });
            // a town's or a country's new name is shown to everyone: the offensive ones are turned away here (the engine checks only its shape)
            if ((msg.cmd.type === "renameSettlement" || msg.cmd.type === "renameCountry") && offensiveName(msg.cmd.name)) return reply(ack, { ok: false, error: "that name is not allowed" });
            const r = await rooms.command(room, seat, msg.cmd);
            reply(ack, { ok: r.ok, error: r.error, events: r.events, ...(r.waiting ? { waiting: r.waiting } : {}) });
        });

        // what the player has earned so far in this game (TODO.md #79; achievements/service.js, progress): played over to its last save
        on("achievements:progress", async (msg, ack) => {
            if (!room || !seat) return reply(ack, { ok: false, error: "join a game first" });
            if (!achievements) return reply(ack, { ok: false, error: "no achievements here" });
            // (a game of one's own only: with other people, what each has earned waits for the end)
            if (room.multi) return reply(ack, { ok: false, error: "only in a game of your own: with other people, achievements wait for the end" });
            reply(ack, await achievements.progress(room.id, seat.country ?? seat.plays, user.id));
        });

        on("pause", (msg, ack) => {
            if (!room) return reply(ack, { ok: false, error: "join a game first" });
            if (room.multi) return reply(ack, msg?.paused ? rooms.askPause(room, user.id) : rooms.continueGame(room, user.id));
            rooms.setPaused(room, Boolean(msg?.paused));
            reply(ack, { ok: true });
        });

        on("pauseVote", (msg, ack) => {
            if (!room) return reply(ack, { ok: false, error: "join a game first" });
            reply(ack, rooms.votePause(room, user.id, Boolean(msg?.yes)));
        });

        on("speed", (msg, ack) => {
            if (!room) return reply(ack, { ok: false, error: "join a game first" });
            if (room.multi) return reply(ack, { ok: false, error: "a game with other people runs at one speed" });
            if (!SPEEDS.includes(msg?.speed)) return reply(ack, { ok: false, error: "the speeds are " + SPEEDS.join(", ") });
            rooms.setSpeed(room, msg.speed);
            reply(ack, { ok: true });
        });

        on("chat", (msg, ack) => {
            if (!room) return reply(ack, { ok: false, error: "join a game first" });
            const now = Date.now(), said = saidBy.get(user.id) ?? [];
            saidBy.set(user.id, said);
            while (said.length && now - said[0] > CHAT_WINDOW_MS) said.shift();
            if (said.length >= CHAT_BURST) return reply(ack, { ok: false, error: "slow down" });
            said.push(now);
            reply(ack, rooms.say(room, user.id, msg?.text));
        });

        on("quit", (msg, ack) => {
            if (!room) return reply(ack, { ok: false, error: "join a game first" });
            const r = rooms.quit(room, user.id);
            if (r.ok) leave();
            reply(ack, r);
        });

        function leave() {
            if (!room) return;
            socket.leave(`game:${room.id}`);
            socket.leave(`game:${room.id}:${seat.plays}`);
            rooms.detach(room, user.id, socket.id);
            room = null;
            seat = null;
            mark(user, socket.id, socket.rooms.has("lobby") ? "lobby" : null);
        }
        socket.on("disconnect", () => { leave(); mark(user, socket.id, null); });
    });
}
