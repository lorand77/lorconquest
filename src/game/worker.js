// One running game, in a worker thread of its own (design.md, "Threads" and "One game, one loop"): the engine,
// the loop that advances a day every tick, and the computer players (src/ai). A slow game slows only itself.
//
// A person's command is applied the moment it comes, with any computer orders still queued ahead of it (applyNow), and
// what it changed goes out at once. Each tick: the computer countries' orders queued since the last one are applied, the
// day is advanced, the computer players give their orders for the next tick (hearing the events of the commands applied
// since the last), and the day goes out to the main thread: what changed, its events, the commands to save, and at the
// start of each game year a snapshot. A late tick is caught up, up to 5 days at once; further behind, game time slips
// rather than skips. Paused, the day stands still and commands are still applied as they come. A single-player game may run at
// ½, 2 or 4 days a tick's time (speed): only the wait between days changes, never what a day does.
//
// In:  { type: "command", reqId, country, source, cmd }  { type: "pause", paused }  { type: "speed", speed }  { type: "view", reqId, country }
//      { type: "caretaker", country, mode }  (mode "caretaker", "full" or null: who plays a human's country while away)  { type: "stop" }
//      { type: "end" }   every person gone, some eliminated: finished here, as a game that is won is
// Out: { type: "ready", day }  { type: "tick", day, events, privEvents, pub, priv, commands, snapshot }   (events public, privEvents by country: view.js)
//      { type: "reply", reqId, ok, error, events }  { type: "view", reqId, view }  { type: "paused", paused, day }  { type: "speed", speed }
//      { type: "stats", days, mean, max }  { type: "over", day, winner, why, defeated, scores, hash }  { type: "stopped", day, commands }
// A game is over when a country has won (the engine says so), or when every person's country is out of the game (RULES.md
// §10, Elimination: a single-player game ends as a defeat when the player's does). It is saved one last time, at exactly the
// state a replay must reach, and its loop stops; a command after that is answered "the game is over".
import { parentPort, workerData } from "node:worker_threads";
import { fingerprint, replay, resume, scores } from "../engine/index.js";
import { createAI } from "../ai/index.js";
import { Changes, splitEvents, viewFor } from "./view.js";

const CATCH_UP = 5;
const { scenario, seed, snapshot, log, day, humans, tickMs, statsEvery, aiLevel, aiEmpire, length } = workerData;
let paused = workerData.paused;
let dayMs = tickMs;                                     // the wait between days: tickMs at the usual speed (speed)

const game = snapshot ? resume(scenario, snapshot, log, day) : replay(scenario, seed, log, day, humans, length);
const changes = new Changes(game.state);
const ai = createAI({ seed: game.state.seed, humans, level: aiLevel, empireLevel: aiEmpire });
for (const [country, mode] of workerData.caretakers ?? []) ai.setCaretaker(country, mode);       // players away from the start
const queue = [];
let toSave = [], snap = null, times = [], next = 0, timer = null, stopping = false, finished = false;
let heard = [];            // events of commands applied since the last day, for the computer players to hear with the next
// (the state's humans: a person may have left their country for its rebels — lead.js — and rebels crushed are no country at all)
const isOut = (h) => !game.state.countries[h] || (game.state.countries[h].out ?? null) !== null;
const isOver = () => Boolean(game.state.winner) || (game.state.humans.length > 0 && game.state.humans.every(isOut));
const post = (m) => parentPort.postMessage(m);

function applyQueue(events) {
    while (queue.length) {
        const q = queue.shift();
        const cmd = { ...q.cmd, country: q.country };
        const r = game.command(cmd);
        if (r.ok) {
            toSave.push({ day: game.day, country: q.country, source: q.source, cmd });
            events.push(...r.events);
        }
        if (q.reqId !== undefined) post({ type: "reply", reqId: q.reqId, ok: r.ok, error: r.error, events: r.events ?? [] });
    }
}

function publish(events) {
    const { pub, priv } = changes.next(game.state), split = splitEvents(events);
    post({ type: "tick", day: game.day, events: split.pub, privEvents: split.priv, pub, priv, commands: toSave, snapshot: snap });
    toSave = [];
    snap = null;
}

// the end: who won (or that every person lost), how every country stands, and the fingerprint of the final state a replay
// must come to (design.md, "Replays")
function finish(events, ended = null) {
    snap = { day: game.day, state: game.snapshot() };
    const hash = fingerprint(snap.state);
    publish(events);
    // how it was won, for the victory screen: by reaching the scenario's number of settlements, or on time — or "left": every
    // person gone, some of them eliminated (rooms.js, checkEnd)
    const why = ended ?? events.find((e) => e.type === "victory")?.why ?? null;
    // the countries that ended under another name, having proclaimed a new state (RULES.md §2) or risen from rebels (§11): kept with the
    // game, for its lists
    const names = Object.fromEntries(Object.values(game.state.countries).filter((c) => c.formed || c.risen || c.named != null).map((c) => [c.code, c.name]));
    post({ type: "over", day: game.day, winner: game.state.winner ?? null, why, defeated: !game.state.winner, scores: scores(game.state), hash, names });
    stopping = finished = true;
}

// a person's command is applied as it comes, not at the start of the next day: nothing changes between days, and the queue
// keeps its order (the computer's orders of the last day first), so the outcome is the same — but the answer is not kept
// waiting for the tick, up to 100 ms on every click. Its changes go out at once; the computer players hear its events with
// the next day's, as they did when it waited for the day.
function applyNow() {
    const events = [];
    applyQueue(events);
    heard.push(...events);
    if (isOver()) finish(events);
    else publish(events);
}

function tick() {
    if (stopping) return;                                   // over (a defeat does not stop the engine's days by itself)
    const t0 = performance.now(), events = [];
    applyQueue(events);
    if (isOver()) { finish(events); return; }               // a command put the last person's country out
    events.push(...game.advance());
    if (isOver()) { finish(events); return; }
    for (const o of ai.orders(game, [...heard, ...events])) queue.push({ country: o.country, source: o.source, cmd: o.cmd });
    heard = [];
    if (game.day % 365 === 0) snap = { day: game.day, state: game.snapshot() };
    publish(events);
    times.push(performance.now() - t0);
    if (times.length >= statsEvery) {
        post({ type: "stats", days: times.length, mean: times.reduce((a, b) => a + b, 0) / times.length, max: Math.max(...times) });
        times = [];
    }
}

function loop() {
    timer = null;
    if (stopping) return;
    if (paused) {
        if (queue.length) applyNow();
        timer = setTimeout(loop, dayMs);
        return;
    }
    const now = performance.now();
    for (let n = 0; now >= next && n < CATCH_UP; n++) { tick(); next += dayMs; }
    if (now - next > dayMs * CATCH_UP) next = now + dayMs;        // too far behind: game time slips
    timer = setTimeout(loop, Math.max(0, next - performance.now()));
}

parentPort.on("message", (m) => {
    switch (m.type) {
        case "command":
            queue.push({ reqId: m.reqId, country: m.country, source: m.source, cmd: m.cmd });
            // a finished game has no loop: it answers at once, "the game is over"
            if (finished) while (queue.length) { const q = queue.shift(); if (q.reqId !== undefined) post({ type: "reply", reqId: q.reqId, ok: false, error: "the game is over" }); }
            else if (!stopping) applyNow();
            break;
        case "caretaker":
            ai.setCaretaker(m.country, m.mode);
            break;
        case "pause":
            if (paused !== m.paused) {
                paused = m.paused;
                if (!paused) next = performance.now() + dayMs;
            }
            post({ type: "paused", paused, day: game.day });
            break;
        case "speed":
            dayMs = tickMs / m.speed;
            next = performance.now() + dayMs;
            post({ type: "speed", speed: m.speed });
            break;
        case "view":
            post({ type: "view", reqId: m.reqId, view: viewFor(game.state, m.country) });
            break;
        // every person has gone from a game in which some were eliminated: it ends here, finished, and is ranked (rooms.js)
        case "end": {
            if (finished) break;
            if (timer) clearTimeout(timer);
            const events = [];
            applyQueue(events);
            finish(events, "left");
            break;
        }
        case "stop": {
            stopping = true;
            if (timer) clearTimeout(timer);
            const events = [];
            applyQueue(events);
            post({ type: "stopped", day: game.day, commands: toSave });
            parentPort.close();
            break;
        }
    }
});

post({ type: "ready", day: game.day });
next = performance.now() + tickMs;
loop();
