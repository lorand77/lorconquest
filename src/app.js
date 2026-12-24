// Builds the Express app and the HTTP server with Socket.IO attached, opens the database and brings every active
// game back, but does not listen: src/server.js listens, and the tests boot this very thing on a random port with
// their own database. Taken from LorCiv's app.js.
import crypto from "node:crypto";
import http from "node:http";
import path from "node:path";
import express from "express";
import { Server } from "socket.io";
import config from "./config.js";
import { allowSocketRequest, requireSameOrigin } from "./auth/origin.js";
import { authRoutes } from "./auth/routes.js";
import { createSessions } from "./auth/session.js";
import { createThrottles } from "./auth/throttle.js";
import { openDb } from "./db.js";
import { health } from "./health.js";
import { createRooms } from "./game/rooms.js";
import { gameRoutes } from "./game/routes.js";
import { friendRoutes } from "./friends/routes.js";
import { achievementRoutes } from "./achievements/routes.js";
import { createAchievements } from "./achievements/service.js";
import { loadScenarios } from "./game/scenarios.js";
import { attachSockets } from "./game/socket.js";
import defaultLog from "./log.js";
import { preloadPages } from "./preload.js";

// at or over this, a request is logged as a warning
const SLOW_MS = 1000;

// every response: scripts only from files on this origin (no inline script, no onclick=), no framing, no sniffing
const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join("; ");

function securityHeaders(req, res, next) {
    res.set({
        "Content-Security-Policy": CSP,
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
    });
    next();
}

// `setupMs`, `awayMs` and `emptyMs` are the multiplayer minute, the two minutes and the ten minutes (RULES.md §1), `pauseVoteMs`,
// `resumeMs` and `pauseRetryMs` a pause's vote, countdown and wait after a refusal; `limits` the login throttles (config.js)
export function createApp({
    dbPath = config.DB_PATH, tickMs = config.TICK_MS, statsEvery = config.STATS_EVERY_DAYS, root = config.ROOT, log = defaultLog,
    setupMs = config.SETUP_MS, awayMs = config.AWAY_MS, emptyMs = config.EMPTY_MS,
    pauseVoteMs = config.PAUSE_VOTE_MS, resumeMs = config.RESUME_MS, pauseRetryMs = config.PAUSE_RETRY_MS, maxHumans = config.MAX_HUMANS, idleMs = config.IDLE_MS, production = config.PRODUCTION, limits = {},
    trustProxy = config.TRUST_PROXY, stallMs = config.HEALTH_STALL_MS, drafts = config.DRAFT_SCENARIOS,
} = {}) {
    const db = openDb(dbPath);
    const sessions = createSessions({ db, name: config.SESSION_COOKIE, days: config.SESSION_DAYS, production });
    const throttles = createThrottles({
        windowMs: config.AUTH_WINDOW_MS, loginMax: config.LOGIN_MAX_FAILURES, registerMax: config.REGISTER_MAX, hashMax: config.HASH_MAX_CONCURRENT, ...limits,
    });
    sessions.sweep();
    const sweeper = setInterval(() => sessions.sweep(), 60 * 60 * 1000);
    sweeper.unref();
    const scenarios = loadScenarios(root, { drafts });
    const app = express();
    app.disable("x-powered-by");
    // behind Caddy the client's address is the one it forwards (and https is known from X-Forwarded-Proto)
    if (trustProxy) app.set("trust proxy", trustProxy);
    app.use(securityHeaders);

    // ahead of the log and the session: an uptime check every few minutes needs neither
    app.get("/health", (req, res) => healthCheck(req, res));

    // one line per /api request, with the route's pattern, never the URL
    app.use("/api", (req, res, next) => {
        const started = performance.now();
        req.log = log.child({ req: crypto.randomBytes(4).toString("hex") });
        res.on("close", () => {
            const ms = Math.round(performance.now() - started), status = res.statusCode;
            req.log[status >= 500 ? "error" : ms >= SLOW_MS ? "warn" : "info"]("http.request", {
                method: req.method, route: req.route ? `/api${req.route.path}` : "unmatched", status, ms,
            });
        });
        next();
    });
    app.use(express.json());
    // a page on another site must not act with the user's cookie, and who is asking is known from here on
    app.use("/api", requireSameOrigin(log), (req, res, next) => sessions.middleware(req, res, next));

    const server = http.createServer(app);
    // messages over 512 bytes are compressed (permessage-deflate, which Caddy's encode does not do for a websocket): a day of
    // the historical scenario can be 10 KB or more, ten times a second, and a player's answers queue behind it on a slow line;
    // compressed it is a seventh of that
    // no message from a page needs more than a few KB (a command is at most 8,000 characters, socket.js): 64 KB, not the default 1 MB
    const io = new Server(server, { allowRequest: allowSocketRequest(log), perMessageDeflate: { threshold: 512 }, maxHttpBufferSize: 64 * 1024 });
    const achievements = createAchievements({ db, scenarios, io, log });
    const rooms = createRooms({ db, scenarios, io, log, tickMs, statsEvery, setupMs, awayMs, emptyMs, maxHumans, idleMs, achievements, pauseVoteMs, resumeMs, pauseRetryMs });
    const healthCheck = health({ db, rooms, log, dbPath, stallMs });
    app.use("/api", authRoutes({ db, sessions, throttles, io }));
    app.use("/api", gameRoutes(rooms, scenarios));
    app.use("/api", friendRoutes({ db, io }));
    app.use("/api", achievementRoutes({ db, achievements }));

    // the engine, for the browser's previews: the very files the server runs
    // every page, script and stylesheet is checked with the server each time (a 304 when it has not changed): a phone that kept an
    // old copy of one module and fetched a new copy of another would run neither
    const fresh = { setHeaders: (res) => res.setHeader("Cache-Control", "no-cache") };
    app.use("/engine", express.static(path.join(root, "src", "engine"), fresh));
    // each scenario's map and data
    app.get("/scenario/:id/:file", (req, res) => {
        const s = scenarios.get(req.params.id);
        if (!s || !["map.svg", "scenario.json"].includes(req.params.file)) return res.status(404).end();
        res.sendFile(path.join(s.dir, req.params.file));
    });
    // the rules and the short version for starters, as written, for the Rules page (public/js/rules.js reads the Markdown)
    app.get("/docs/:file", (req, res) => {
        if (!["RULES.md", "STARTER.md"].includes(req.params.file)) return res.status(404).end();
        res.set("Cache-Control", "no-cache").type("text/markdown; charset=utf-8").sendFile(path.join(root, "docs", req.params.file));
    });
    // the music (public/js/music.js), some MB a piece: kept by the browser a month, for a piece never changes under its name
    app.use("/music", express.static(path.join(root, "public", "music"), { maxAge: "30d" }));
    // the pages, each with every module its script needs to load at once (preload.js); then the rest of public/
    app.use(preloadPages(root, production));
    app.use(express.static(path.join(root, "public"), fresh));

    // errors no handler dealt with: logged with their stack, answered with neither
    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        const status = err.status >= 400 && err.status < 500 ? err.status : 500;
        if (status === 500) (req.log || log).error("http.unhandled", { err });
        res.status(status).json({ error: status === 500 ? "Server error." : "Bad request." });
    });

    attachSockets({ io, rooms, sessions, log, tickMs, achievements });
    rooms.resumeAll();
    achievements.start();                                  // the finished games not yet awarded by this version of the awarding

    async function close() {
        clearInterval(sweeper);
        throttles.stop();
        await rooms.close();
        await achievements.stop();
        server.closeAllConnections();
        await new Promise((resolve) => io.close(() => resolve()));
        db.close();
    }

    return { app, server, io, rooms, db, scenarios, sessions, achievements, close };
}
