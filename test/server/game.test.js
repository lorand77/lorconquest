// The live game (docs/plan.md, milestone 2): a game created over REST, played over sockets in its worker, its
// changes kept in step on the client, saved, and resumed exactly after a restart.
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import scenario from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };
import { replay } from "../../src/engine/index.js";
import { openDb } from "../../src/db.js";
import { viewFor } from "../../src/game/view.js";
import { applyChanges, applyPrivate } from "../../public/js/mirror.js";
import { api, connect, emitAck, newGame, runUntil, startServer, tempDb, waitFor } from "./helpers.js";

test("scenarios, and starting a game", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const scenarios = (await api(server, "GET", "/api/scenarios")).body;
        assert.deepEqual(scenarios.map((s) => [s.id, s.name]), [["mitteleuropa", "Central Europe: Balanced"], ["europe-1440", "Europe 1440"], ["europe-1440-compact", "Europe 1440: Compact"], ["historical-1440", "Central Europe 1440"], ["italy-1440", "Italy 1440"], ["world-1440", "World 1440: Grand"]]);
        assert.equal(scenarios[0].countries.length, 45);
        // and how many settlements each map has, shown beside its name in the lobby
        assert.deepEqual(scenarios.map((s) => s.settlements), [87, 445, 133, 168, 71, 381]);              // (the towns: not the colony sites, which no one holds yet)
        // a scenario still being made (a DRAFT file in its folder) is offered only with DRAFT_SCENARIOS=1: two of them, one a draft
        const { loadScenarios } = await import("../../src/game/scenarios.js");
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "lc-drafts-"));
        for (const id of ["ready", "made"]) {
            fs.mkdirSync(path.join(root, "scenarios", id), { recursive: true });
            fs.writeFileSync(path.join(root, "scenarios", id, "scenario.json"), JSON.stringify(scenario));
        }
        fs.writeFileSync(path.join(root, "scenarios", "made", "DRAFT"), "still being made\n");
        assert.deepEqual([...loadScenarios(root).keys()], ["ready"]);
        assert.deepEqual([...loadScenarios(root, { drafts: true }).keys()].sort(), ["made", "ready"]);
        assert.equal((await api(server, "POST", "/api/tables", { scenario: "nowhere", country: "BAV" })).status, 400);
        assert.equal((await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "XXX" })).status, 400);
        assert.equal((await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "BAV", seed: -1 })).status, 400);
        const id = await newGame(server);
        const games = (await api(server, "GET", "/api/games")).body;
        assert.deepEqual(games.map((g) => [g.id, g.scenario, g.country, g.day, g.paused, g.live]), [[id, "mitteleuropa", "BAV", 0, true, true]]);
    } finally {
        await server.close();
    }
});

test("the pages come with every module their script needs to preload, so the browser asks for them all at once", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const page = await (await fetch(server.baseUrl + "/game.html")).text();
        const preloads = [...page.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]);
        // the page's own script, the screen's modules and the whole engine, each of them there to be had
        for (const u of ["/js/game.js", "/js/mirror.js", "/js/panels.js", "/engine/index.js", "/engine/state.js", "/engine/calendar.js"]) assert.ok(preloads.includes(u), u);
        assert.ok(preloads.length >= 30, `${preloads.length} modules`);
        for (const u of preloads) assert.equal((await fetch(server.baseUrl + u)).status, 200, u);
        assert.ok(page.indexOf("modulepreload") < page.indexOf("</head>"));
        // / is the lobby, which no longer needs the engine; a page without a module script is left as it is
        const lobby = await (await fetch(server.baseUrl + "/")).text();
        assert.match(lobby, /<link rel="modulepreload" href="\/js\/lobby\.js">/);
        assert.doesNotMatch(lobby, /href="\/engine\/index\.js"/);
        assert.doesNotMatch(await (await fetch(server.baseUrl + "/terms.html")).text(), /modulepreload/);
        assert.equal((await fetch(server.baseUrl + "/nothing.html")).status, 404);
        // the Rules page, and the two files of docs/ it reads — no others
        const rules = await (await fetch(server.baseUrl + "/rules.html")).text();
        for (const u of ["/js/rules.js", "/js/markdown.js", "/js/scenarioinfo.js", "/engine/index.js"]) assert.match(rules, new RegExp(`modulepreload" href="${u.replace(/\./g, "\\.")}"`), u);
        for (const doc of ["RULES.md", "STARTER.md"]) {
            const r = await fetch(server.baseUrl + "/docs/" + doc);
            assert.equal(r.status, 200, doc);
            assert.match(r.headers.get("content-type"), /markdown/);
        }
        assert.match(await (await fetch(server.baseUrl + "/docs/STARTER.md")).text(), /^# Start here/);
        for (const other of ["design.md", "setup.md", "..%2Fpackage.json"]) assert.equal((await fetch(server.baseUrl + "/docs/" + other)).status, 404, other);
    } finally {
        await server.close();
    }
});

test("a command is applied and answered at once, not at the next day, paused or running", async () => {
    // days 5 s apart: an answer that waited for the day would come after the next one (orders, not timings, so a busy machine
    // running the whole suite cannot fail it)
    const server = await startServer({ dbPath: tempDb(), tickMs: 5000 });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        const days = [];
        s.on("tick", (m) => days.push(m.day));
        // paused (a new game alone starts paused): answered, and its change sent, with no day gone by
        const seen = waitFor(s, "private", () => true);
        const r1 = await emitAck(s, "command", { cmd: { type: "setTax", tax: 2.7 } });
        assert.equal(r1.ok, true);
        assert.equal(((await seen).changes.$p ?? (await seen).changes).tax, 2.7);
        // running: just after a day, the answer comes before the next
        await emitAck(s, "pause", { paused: false });
        await waitFor(s, "tick", () => true, 15000);
        const before = days.length;
        const r2 = await emitAck(s, "command", { cmd: { type: "setTax", tax: 2.2 } });
        assert.equal(r2.ok, true);
        assert.equal(new Set(days.slice(before)).size <= 1 && days.slice(before).every((d) => d === days[before - 1]), true, `days went by: ${days.slice(before - 1)}`);
        const r3 = await emitAck(s, "command", { cmd: { type: "setTax", tax: 9 } });
        assert.equal(r3.ok, false);                                                // refused at once too, with the reason
    } finally {
        await server.close();
    }
});

test("anyone may watch a game being played: the public view and the days, never a private part, and no orders", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);                                         // tester's, as Bavaria
        const p = await connect(server);
        await emitAck(p, "join", { gameId: id });
        // carol sees it among the live games, not hers; tester sees it as his
        const live = (await api(server, "GET", "/api/live", null, "carol")).body;
        assert.deepEqual(live.map((g) => [g.id, g.mine, g.people.map((x) => x.username)]), [[id, false, ["tester"]]]);
        assert.equal((await api(server, "GET", "/api/live")).body[0].mine, true);
        const w = await connect(server, "carol");
        const watched = await emitAck(w, "watch", { gameId: id });
        assert.equal(watched.ok, true);
        assert.equal(watched.me, undefined);
        assert.equal(watched.view.countries.BAV.treasury, undefined);             // the public view only
        assert.equal(watched.view.countries.BAV.name, "Bavaria");
        let privates = 0;
        w.on("private", () => privates++);
        const tick = waitFor(w, "tick", (m) => m.day > watched.view.day);
        await emitAck(p, "pause", { paused: false });
        await tick;                                                               // the days come to the watcher
        assert.equal((await emitAck(w, "command", { cmd: { type: "setTax", tax: 2.5 } })).error, "join a game first");
        assert.equal((await emitAck(w, "pause", { paused: true })).ok, false);
        await emitAck(p, "command", { cmd: { type: "setTax", tax: 2.6 } });       // the player's private change...
        await new Promise((r) => setTimeout(r, 100));
        assert.equal(privates, 0);                                                // ...never reaches the watcher
        assert.equal((await emitAck(w, "watch", { gameId: 999 })).ok, false);
    } finally {
        await server.close();
    }
});

test("a player sees the game without its dice and without other countries' treasuries", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        assert.equal((await emitAck(s, "join", { gameId: 999 })).ok, false);
        const j = await emitAck(s, "join", { gameId: id });
        assert.deepEqual([j.ok, j.me, j.paused, j.scenario, j.tickMs, j.view.day], [true, "BAV", true, "mitteleuropa", 2, 0]);
        assert.deepEqual(Object.keys(j.view).sort(), ["agreements", "armies", "countries", "day", "dying", "empire", "fleets", "history", "holding", "humans", "memory", "mercenaries", "posts", "score", "settlements", "tradePosts", "victory", "warInfo", "wars", "winner"]);
        assert.equal(j.view.countries.BAV.treasury, 100000);
        assert.equal(j.view.countries.ULM.treasury, undefined);
        assert.equal(Object.keys(j.view.armies).length, 87);
    } finally {
        await server.close();
    }
});

test("commands are always the player's country's, whatever the client says", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        assert.equal((await emitAck(s, "command", { cmd: { type: "stop", army: 37 } })).error, "join a game first");
        await emitAck(s, "join", { gameId: id });
        assert.equal((await emitAck(s, "command", { cmd: "move" })).error, "no command");
        const theirs = await emitAck(s, "command", { cmd: { type: "move", country: "ULM", army: 48, to: 49 } });
        assert.deepEqual([theirs.ok, theirs.error], [false, "army 48 is not BAV's"]);
        const ok = await emitAck(s, "command", { cmd: { type: "move", army: 37, to: 36 } });
        assert.equal(ok.ok, true);
    } finally {
        await server.close();
    }
});

test("each day's changes keep the client's copy exactly in step with the game", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        const j = await emitAck(s, "join", { gameId: id });
        const copy = j.view;
        s.on("tick", (t) => applyChanges(copy, t.changes));
        s.on("private", (p) => applyPrivate(copy, j.me, p.changes));
        await emitAck(s, "command", { cmd: { type: "move", army: 37, to: 36 } });
        const day = await runUntil(s, 200);
        await new Promise((r) => setTimeout(r, 50));                       // the last tick's messages
        const fresh = (await emitAck(s, "join", { gameId: id })).view;
        assert.equal(copy.day, day);
        assert.deepEqual(copy, fresh);
        assert.equal(fresh.armies[37].at, "36");                          // Munich's garrison went to Passau
    } finally {
        await server.close();
    }
});

test("leaving pauses a single-player game", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        await emitAck(s, "pause", { paused: false });
        await waitFor(s, "tick", (t) => t.day >= 20);
        s.close();
        await new Promise((r) => setTimeout(r, 200));
        const room = server.app.rooms.get(id);
        assert.equal(room.paused, true);
        const day = room.day;
        await new Promise((r) => setTimeout(r, 100));
        assert.equal(room.day, day);
    } finally {
        await server.close();
    }
});

test("a person who stages a revolt leads its band from then on: the seat moves, the order is logged and replays", async () => {
    const dbPath = tempDb(), server = await startServer({ dbPath });
    let id, band;
    try {
        id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        assert.equal((await emitAck(s, "command", { cmd: { type: "leadUprising" } })).ok, false);      // tax 2: content peasants
        await emitAck(s, "command", { cmd: { type: "setTax", tax: 3 } });
        const r = await emitAck(s, "command", { cmd: { type: "leadUprising" } });
        assert.equal(r.ok, true);
        band = r.events.find((e) => e.type === "led").country;
        const j = await emitAck(s, "join", { gameId: id });                     // the page joins again, as the band
        assert.equal(j.me, band);
        assert.equal(j.view.countries[band].rebel, true);
        assert.match((await emitAck(s, "command", { cmd: { type: "setTax", tax: 2 } })).error, /only march/);
        await runUntil(s, 40);
    } finally {
        await server.close();
    }
    const db = openDb(dbPath);
    assert.deepEqual(db.q.seats.all(id).map((x) => [x.country, x.plays]), [["BAV", band]], "the seat keeps BAV and plays the band");
    const rows = db.db.prepare("SELECT day, cmd FROM commands WHERE game_id = ? ORDER BY seq").all(id);
    const game = db.q.game.get(id);
    const rebuilt = replay(scenario, game.seed, rows.map((x) => ({ day: x.day, cmd: JSON.parse(x.cmd) })), game.day, ["BAV"]);
    assert.deepEqual(rebuilt.state.humans, [band], "the log moves the person again");
    db.close();
});

test("a restarted server resumes the game exactly, and its log replays it from the seed", async () => {
    const dbPath = tempDb();
    let server = await startServer({ dbPath });
    let before, id;
    try {
        id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        await emitAck(s, "command", { cmd: { type: "move", army: 37, to: 48 } });   // refused: Ulm is neutral
        await emitAck(s, "command", { cmd: { type: "declareWar", target: "ULM" } });
        await emitAck(s, "command", { cmd: { type: "move", army: 37, to: 48 } });
        await runUntil(s, 450);                                            // past the snapshot of day 365
        before = (await emitAck(s, "join", { gameId: id })).view;
    } finally {
        await server.close();
    }

    // what was saved: the commands, human and computer, and the snapshot of 1 January 1441
    const db = openDb(dbPath);
    const rows = db.db.prepare("SELECT day, country, source, cmd FROM commands WHERE game_id = ? ORDER BY seq").all(id);
    assert.deepEqual(rows.slice(0, 2).map((r) => [r.day, r.country, r.source, JSON.parse(r.cmd).type]), [[0, "BAV", "human", "declareWar"], [0, "BAV", "human", "move"]]);
    assert.ok(rows.some((r) => r.source === "computer"));
    assert.equal(db.q.snapshot.get(id).day, 365);
    const game = db.q.game.get(id);
    assert.equal(game.day, before.day);
    // the log alone rebuilds the game from its seed
    const rebuilt = replay(scenario, game.seed, rows.map((r) => ({ day: r.day, cmd: JSON.parse(r.cmd) })), game.day, ["BAV"]);
    assert.deepEqual(JSON.parse(JSON.stringify(viewFor(rebuilt.state, "BAV"))), before);
    db.close();

    server = await startServer({ dbPath });
    try {
        const s = await connect(server);
        const j = await emitAck(s, "join", { gameId: id });
        assert.equal(j.paused, true);
        assert.deepEqual(j.view, before);
    } finally {
        await server.close();
    }
});

test("each game logs how long its days take", async () => {
    const lines = [];
    const server = await startServer({ dbPath: tempDb(), statsEvery: 50, lines });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        await runUntil(s, 120);
        const timing = lines.filter((l) => l.includes("game.timing"));
        assert.ok(timing.length >= 2);
        assert.match(timing[0], new RegExp(`game=${id} days=50 mean_ms=[\\d.]+ max_ms=[\\d.]+ budget_ms=2`));
    } finally {
        await server.close();
    }
});

test("money orders go through the worker; a country's private part reaches only its player", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        const j = await emitAck(s, "join", { gameId: id });
        assert.deepEqual([j.view.countries.BAV.tax, j.view.countries.BAV.law, j.view.countries.BAV.techs.length, j.view.countries.BAV.slider], [2, "feudal", 5, 50]);
        assert.equal(j.view.countries.ULM.tax, undefined);
        assert.equal(j.view.countries.ULM.reserve, undefined);
        const seen = [];
        s.on("tick", (t) => seen.push(t.changes));
        const mine = waitFor(s, "private", (p) => (p.changes?.$p ?? p.changes)?.tax === 2.5);
        const ok = await emitAck(s, "command", { cmd: { type: "setTax", tax: 2.5 } });
        assert.equal(ok.ok, true);
        const got = await mine;
        assert.equal((got.changes.$p ?? got.changes).tax, 2.5);
        const refused = await emitAck(s, "command", { cmd: { type: "setTax", tax: 9 } });
        assert.deepEqual([refused.ok, refused.error], [false, "the tax is from 2 to 3 in steps of 0.1"]);
        const bought = await emitAck(s, "command", { cmd: { type: "buyBuilding", building: "workshop", settlement: 37 } });
        assert.equal(bought.ok, true);
        await runUntil(s, 70);
        for (const c of seen) for (const sent of Object.values(c.countries ?? {})) {
            const country = sent?.$p ?? sent ?? {};          // whole, or a patch of what changed (public/js/patch.js)
            for (const secret of ["treasury", "tax", "law", "bank", "loans", "reserve", "techs"]) assert.equal(secret in country, false, `${secret} was sent to everyone`);
        }
        const fresh = (await emitAck(s, "join", { gameId: id })).view;
        assert.equal(fresh.settlements[37].workshop, true);
        assert.equal(fresh.countries.BAV.tax, 2.5);
        assert.ok(Object.keys(fresh.fleets).length >= 14);
    } finally {
        await server.close();
    }
});

test("a player's country is played by the computer while it is handed over, and by nobody once it is handed back", async () => {
    const dbPath = tempDb();
    const server = await startServer({ dbPath });
    let id, from, back;
    try {
        id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        const room = server.app.rooms.get(id);
        // handed over and back while the game stands paused, on the days it stopped at — not the days asked for, which a busy
        // machine overshoots (TODO.md #29); and each stretch 300 days from where the last one stopped, so an overshoot past 400 leaves
        // the computer its 300 days all the same
        from = await runUntil(s, 100);                                     // the player's country does nothing by itself
        server.app.rooms.setCaretaker(room, "BAV", "full");
        back = await runUntil(s, from + 300);
        server.app.rooms.setCaretaker(room, "BAV", null);
        await runUntil(s, back + 300);
    } finally {
        await server.close();
    }
    const db = openDb(dbPath);
    const rows = db.db.prepare("SELECT day, source, cmd FROM commands WHERE game_id = ? AND country = 'BAV' ORDER BY seq").all(id);
    db.close();
    assert.ok(rows.length > 0 && rows.every((r) => r.source === "caretaker"), "BAV's only commands are the computer's");
    assert.ok(rows.every((r) => r.day > from && r.day <= back + 1), `from the day it was handed over (${from}) to the day it was handed back (${back}): ${rows.map((r) => r.day).slice(-3)}`);
});

test("a game going on under rules the server no longer plays ends as outdated at start-up; a table starts under today's", async () => {
    const dbPath = tempDb();
    let server = await startServer({ dbPath }), id, table;
    try {
        id = await newGame(server);
        table = (await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "BAV", seed: 3 })).body.id;
    } finally {
        await server.close();
    }
    let db = openDb(dbPath);
    db.db.prepare("UPDATE games SET rules_version = rules_version - 1").run();             // both made under the rules before
    db.close();
    server = await startServer({ dbPath });
    try {
        const game = server.app.db.q.game.get(id);
        assert.equal(game.status, "outdated");
        const mine = (await api(server, "GET", "/api/games")).body;
        assert.deepEqual(mine.find((g) => g.id === id)?.status, "outdated", "still among its player's games");
        const s = await connect(server);
        assert.match((await emitAck(s, "join", { gameId: id })).error, /ended unfinished when the rules \(now version \d+\) or its map changed/, "it says why");
        s.close();
        const r = await api(server, "GET", `/api/games/${id}/replay`);
        assert.deepEqual([r.status, r.body.error], [409, "that game ended unfinished when the rules or its map changed: it has no replay"]);
        assert.equal((await api(server, "POST", `/api/tables/${table}/start`, {})).status, 200);
        const started = server.app.db.q.game.get(table);
        assert.deepEqual([started.status, started.rules_version], ["active", game.rules_version + 1], "the table's game plays today's rules");
    } finally {
        await server.close();
    }
});

test("a game alone runs at ½, 1, 2 or 4 days a tick's time: the player chooses, the page and those watching hear it", async () => {
    const server = await startServer({ dbPath: tempDb(), tickMs: 5000 });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        assert.equal((await emitAck(s, "join", { gameId: id })).speed, 1);
        const heard = waitFor(s, "speed");
        assert.deepEqual(await emitAck(s, "speed", { speed: 4 }), { ok: true });
        assert.deepEqual(await heard, { speed: 4 });
        assert.equal((await emitAck(s, "join", { gameId: id })).speed, 4, "a page joining again is told");
        assert.equal(server.app.rooms.get(id).speed, 4);
        assert.match((await emitAck(s, "speed", { speed: 3 })).error, /the speeds are 0.5, 1, 2, 4/);
        assert.match((await emitAck(s, "speed", { speed: "4" })).error, /the speeds are/);
        s.close();
    } finally {
        await server.close();
    }
});

test("a game keeps how strong its computer players are, and the Empire's members', chosen as the table is made: normal unless asked", async () => {
    const dbPath = tempDb(), server = await startServer({ dbPath });
    try {
        const hard = await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "BAV", seed: 5, solo: true, ai: "hard", aiEmpire: "hard", length: "long" });
        assert.equal(hard.status, 201);
        const plain = await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "SAX", seed: 5 });
        const wrong = await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "AUS", seed: 5, ai: "godlike" });
        assert.match(wrong.body.error, /the computer players are normal or hard/);
        const wrongEmpire = await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "AUS", seed: 5, aiEmpire: "godlike" });
        assert.match(wrongEmpire.body.error, /the Empire's members' computer players/);
        const db = openDb(dbPath);
        assert.deepEqual([db.q.game.get(hard.body.id).ai_level, db.q.game.get(hard.body.id).ai_empire, db.q.game.get(plain.body.id).ai_level, db.q.game.get(plain.body.id).ai_empire], ["hard", "hard", "normal", null]);
        // and its length: a long game's state plays to 60% of the map, held 2 years; the room list says so
        assert.deepEqual([db.q.game.get(hard.body.id).game_length, db.q.game.get(plain.body.id).game_length], ["long", "normal"]);
        const s = await connect(server);
        const joined = await emitAck(s, "join", { gameId: hard.body.id });
        assert.deepEqual(joined.view.victory, { settlements: Math.ceil(0.6 * scenario.settlements.length), hold: 730 });
        s.disconnect();
        assert.equal((await api(server, "GET", "/api/tables")).body.find((t) => t.id === plain.body.id).length, "normal");
        assert.match((await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "PRU", seed: 5, length: "forever" })).body.error, /a game is normal, long or short/);
        // a short one plays to a third of the map, won at once, and the room list says so — on a map of 300 settlements or more only
        assert.match((await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "PRU", seed: 5, length: "short" })).body.error, /a short game is for a map of 300 settlements or more/);
        const offered = (await api(server, "GET", "/api/scenarios")).body;
        assert.deepEqual(["mitteleuropa", "europe-1440"].map((id) => offered.find((x) => x.id === id).lengths), [["normal", "long"], ["normal", "long", "short"]]);
        const short = await api(server, "POST", "/api/tables", { scenario: "europe-1440", country: "FRA", seed: 5, length: "short" });
        assert.equal(db.q.game.get(short.body.id).game_length, "short");
        assert.equal((await api(server, "GET", "/api/tables")).body.find((t) => t.id === short.body.id).length, "short");
        db.close?.();
    } finally {
        await server.close();
    }
});

test("a town's or a country's new name: an offensive one is turned away by the server, a fair one reaches the game and everyone's view", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server);
        const s = await connect(server);
        await emitAck(s, "join", { gameId: id });
        const bad = await emitAck(s, "command", { cmd: { type: "renameSettlement", settlement: 37, name: "Shit Town" } });
        assert.deepEqual([bad.ok, bad.error], [false, "that name is not allowed"]);
        const good = await emitAck(s, "command", { cmd: { type: "renameSettlement", settlement: 37, name: "München" } });
        assert.equal(good.ok, true);
        const j = await emitAck(s, "join", { gameId: id });
        assert.deepEqual(j.view.settlements[37].named, { by: "BAV", name: "München", day: 0 });
        // and a country's (TODO.md #106) alike
        const rude = await emitAck(s, "command", { cmd: { type: "renameCountry", name: "Shit Land" } });
        assert.deepEqual([rude.ok, rude.error], [false, "that name is not allowed"]);
        assert.equal((await emitAck(s, "command", { cmd: { type: "renameCountry", name: "Bayern" } })).ok, true);
        assert.equal((await emitAck(s, "join", { gameId: id })).view.countries.BAV.name, "Bayern");
    } finally {
        await server.close();
    }
});
