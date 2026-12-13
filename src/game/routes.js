// The game's REST routes, under /api. Everything but the scenarios needs a signed-in user (src/auth).
//
//   GET  /api/scenarios          the scenarios to play: [{ id, name, settlements, countries: [{ code, name, pop }], lengths }]  settlements:
//                                how many the map has, shown beside its name in the lobby; lengths: the game lengths
//                                it may be played to (a short game only on a large map: src/engine/victory.js)
//   GET  /api/tables             the tables waiting for people you may see: [{ id, scenario, host, hostId, visibility, seats }]
//   POST /api/tables             { scenario, country, seed?, solo?, visibility?, ai?, aiEmpire?, length? } -> { id }   a table with you in the seat of
//                                `country`; with solo, started at once as a single-player game. visibility "public" (anyone sees
//                                it, joins it and watches its game) or "friends" (the host's friends only); a replay is public
//   POST /api/tables/:id/visibility  { visibility } -> { ok }   the host changes it while the room waits
//   POST /api/tables/:id/join    { country } -> { ok }     take a free country at a table
//   POST /api/tables/:id/leave   -> { ok }                 give your seat up (the host cancels instead)
//   POST /api/tables/:id/cancel  -> { ok }                 the host takes the table down
//   POST /api/tables/:id/start   -> { ok, id }             the host starts the game; seats left open are the computer's
//   GET  /api/live               the games being played now, to watch: [{ id, scenario, day, multi, paused, people, mine }]
//   GET  /api/games              the games you have a seat in: [{ id, scenario, status, winner, day, country, people, live }]
//   GET  /api/games/:id/final    its last saved state — a finished game's final one — for the replay to go to the end at once
//   GET  /api/games/:id/picture  a game over (any rules version): its last saved state, owners and subjects only — the replay page's
//                                picture where the replay is refused (rooms.js, pictureOf)
//   GET  /api/games/:id/replay   a finished or abandoned game, to play over in the browser: its seed, humans and every command,
//                                with the fingerprint its final state must have; 409 while it is going on or if it was played
//                                under other rules (src/game/rooms.js, replayOf)
//   GET  /api/leaderboard        every account, ranked over the games it finished (rooms.js, leaderboard)
//   GET  /api/players/:name      another person's profile: { username, joined, row, games } — their leaderboard row and their games
//                                that are over, never the ones still going (rooms.js, player); 404 for no such account
import crypto from "node:crypto";
import express from "express";
import { requireAuth } from "../auth/session.js";
import { lengthsFor } from "../engine/index.js";

export function gameRoutes(rooms, scenarios) {
    const router = express.Router();
    const fail = (res, error) => res.status(400).json({ error });

    router.get("/scenarios", (req, res) => {
        res.json([...scenarios.values()].map((s) => ({
            id: s.id, name: s.name, settlements: s.data.settlements.filter((x) => !x.site).length, countries: s.data.countries.map((c) => ({ code: c.code, name: c.name, pop: c.pop })), lengths: lengthsFor(s.data),
        })));
    });

    router.use(requireAuth);

    router.get("/tables", (req, res) => res.json(rooms.tables(req.user.id)));

    router.post("/tables", async (req, res) => {
        const { scenario, country, solo } = req.body ?? {};
        let seed = req.body?.seed;
        if (seed === undefined || seed === null || seed === "") seed = crypto.randomInt(0, 2 ** 32);
        if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) return fail(res, "the seed must be a whole number from 0 to 4294967295");
        const made = rooms.createTable({ userId: req.user.id, scenario, country, seed, visibility: req.body?.visibility ?? "public", ai: req.body?.ai ?? "normal", aiEmpire: req.body?.aiEmpire ?? null, length: req.body?.length ?? "normal" });
        if (made.error) return fail(res, made.error);
        if (solo) {
            const started = await rooms.startTable(made.id, req.user.id);
            if (started.error) return fail(res, started.error);
        }
        res.status(201).json({ id: made.id, started: Boolean(solo) });
    });

    router.post("/tables/:id/join", (req, res) => {
        const r = rooms.joinTable(req.params.id, req.user.id, req.body?.country);
        if (r.error) return fail(res, r.error);
        res.json({ ok: true });
    });

    router.post("/tables/:id/visibility", (req, res) => {
        const r = rooms.setVisibility(req.params.id, req.user.id, req.body?.visibility);
        if (r.error) return fail(res, r.error);
        res.json({ ok: true });
    });

    router.post("/tables/:id/leave", (req, res) => {
        const r = rooms.leaveTable(req.params.id, req.user.id);
        if (r.error) return fail(res, r.error);
        res.json({ ok: true });
    });

    router.post("/tables/:id/cancel", (req, res) => {
        const r = rooms.cancelTable(req.params.id, req.user.id);
        if (r.error) return fail(res, r.error);
        res.json({ ok: true });
    });

    router.post("/tables/:id/start", async (req, res) => {
        const r = await rooms.startTable(req.params.id, req.user.id);
        if (r.error) return fail(res, r.error);
        res.json({ ok: true, id: r.id });
    });

    router.get("/games", (req, res) => res.json(rooms.gamesOf(req.user.id)));
    router.get("/live", (req, res) => res.json(rooms.liveGames(req.user.id)));

    router.get("/games/:id/replay", (req, res) => {
        const r = rooms.replayOf(req.params.id);
        if (r.error) return res.status(r.status).json({ error: r.error });
        res.json(r.replay);
    });
    // its last saved state, for the replay page to go to the end at once: { day, final, state }
    router.get("/games/:id/final", (req, res) => {
        const r = rooms.finalOf(req.params.id);
        if (r.error) return res.status(r.status).json({ error: r.error });
        res.json(r.final);
    });

    // a picture of a game with no replay (played under older rules): its last saved state, owners and subjects only
    router.get("/games/:id/picture", (req, res) => {
        const r = rooms.pictureOf(req.params.id, req.user.id);
        if (r.error) return res.status(r.status).json({ error: r.error });
        res.json(r.picture);
    });

    router.get("/leaderboard", (req, res) => res.json(rooms.leaderboard()));
    router.get("/players/:name", (req, res) => {
        const p = rooms.player(req.params.name);
        return p ? res.json(p) : res.status(404).json({ error: "no such player" });
    });

    return router;
}
