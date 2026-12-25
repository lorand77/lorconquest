// Achievements (design.md, "Achievements"): what playing a finished game over finds (src/achievements/analyze.js, on the tiny
// map), and the server awarding a finished game — the record, the result, the toast, the profile's list, a game under other
// rules awarded without its replay, and an account's achievements going with it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import scenario from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };
import { Game, REFORMATION_DAY, fingerprint } from "../../src/engine/index.js";
import { analyzeGame } from "../../src/achievements/analyze.js";
import { ACHIEVEMENTS, hardFrom, isHard, scenarioAchievements } from "../../src/achievements/catalogue.js";
import { deleteAccount } from "../../src/accounts.js";
import { tinyScenario } from "../helpers/tiny.js";
import { api, connect, emitAck, newGame, startServer, tempDb, waitFor } from "./helpers.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// CCC, a human with 8,000 men at Six, takes DDD's only settlement, Seven, by storm; the log is what the server would keep
function stormSeven() {
    const sc = tinyScenario();
    sc.settlements.find((s) => s.id === 6).pop = 200000;
    sc.achievements = [
        { id: "seven", name: "Seven", icon: "7", desc: "As CCC, hold Seven in the first year.", goal: { as: ["CCC"], hold: [7], by: 1441 } },
        { id: "too-late", name: "Too Late", icon: "⌛", desc: "Hold Seven before the game begins.", goal: { hold: [7], by: 1440 } },
        { id: "gone", name: "Gone", icon: "💀", desc: "Take DDD's last settlement.", goal: { eliminate: ["DDD"] } },
        { id: "other", name: "Other", icon: "?", desc: "As AAA, hold Seven.", goal: { as: ["AAA"], hold: [7] } },
        { id: "alive", name: "Alive", icon: "♥", desc: "Survive holding Seven.", goal: { survive: true, keep: [7] } },
    ];
    const game = Game.create(sc, { seed: 1, humans: ["CCC"] });
    const log = [];
    const cmd = (c) => { const r = game.command(c); assert.ok(r.ok, r.error); log.push({ day: game.day, cmd: c }); };
    cmd({ type: "declareWar", country: "CCC", target: "DDD" });
    cmd({ type: "move", country: "CCC", army: 6, to: 7 });
    while (game.day < 40) game.advance();
    cmd({ type: "storm", country: "CCC", army: 6 });
    while (game.day < 60) game.advance();
    assert.equal(game.state.settlements[7].owner, "CCC");
    const job = { scenarioId: "tiny", scenario: sc, seed: 1, humans: ["CCC"], log, endDay: game.day, resultHash: fingerprint(game.snapshot()), seats: [{ country: "CCC", quitDay: null }] };
    return { job };
}

test("playing a game over finds what each person did: a capital and a last settlement taken, a battle, the scenario's own goals", () => {
    const { job } = stormSeven();
    const r = analyzeGame(job);
    assert.equal(r.ok, true);
    const ccc = r.seats.CCC;
    assert.equal(ccc.captures, 1);
    assert.ok(ccc.battles >= 1);
    for (const key of ["capital_punishment", "kingslayer", "tiny:seven", "tiny:gone", "tiny:alive"]) assert.ok(ccc.feats.includes(key), key);
    for (const key of ["tiny:too-late", "tiny:other", "thunder", "by_the_sword", "unbroken"]) assert.ok(!ccc.feats.includes(key), key);
    // a person who quit counts only up to that day; a log that does not end as the game did is not trusted
    assert.deepEqual(analyzeGame({ ...job, seats: [{ country: "CCC", quitDay: 10 }] }).seats.CCC.feats, []);
    assert.deepEqual([analyzeGame({ ...job, resultHash: "wrong" }).ok, analyzeGame({ ...job, resultHash: "wrong" }).error], [false, "mismatch"]);
    assert.equal(analyzeGame({ ...job, log: [{ day: 0, cmd: { type: "storm", country: "CCC", army: 6 } }] }).error, "refused");
});

// Leading a revolt (RULES.md §11), on the tiny map with one settlement a country beside AAA's two: AAA, a person, stages its peasants'
// revolt and leads the band, which storms Two and rises as a state — as the Peasant Republic of the World, if asked, which then takes
// Four and Six, three settlements, and wins
function revolt(world) {
    const sc = tinyScenario();
    sc.victory = { settlements: 3, endYear: 1460 };
    sc.riseYears = 0.1;
    const own = { 3: "GGG", 5: "HHH" };
    for (const s of sc.settlements) if (own[s.id]) s.country = own[s.id];
    for (const c of sc.countries) c.settlements = c.settlements.filter((id) => !own[id]);
    for (const [id, code] of Object.entries(own)) sc.countries.push({ ...sc.countries.find((c) => c.code === "CCC"), code, name: code, capital: Number(id), settlements: [Number(id)] });
    sc.settlements.find((s) => s.id === 1).pop = 200000;                // a band of 12,000
    const game = Game.create(sc, { seed: 1, humans: ["AAA"] }), st = game.state, log = [];
    const cmd = (c) => { const r = game.command(c); assert.ok(r.ok, r.error); log.push({ day: game.day, cmd: c }); return r; };
    cmd({ type: "setTax", country: "AAA", tax: 3 });
    const band = cmd({ type: "leadUprising", country: "AAA" }).events.find((e) => e.type === "uprising").rebels;
    const army = Object.values(st.armies).find((a) => a.owner === band).id;
    if (world) cmd({ type: "riseAs", country: band, world: true });
    const take = (to) => {
        cmd({ type: "move", country: band, army, to });
        while (st.armies[army].at !== to || st.armies[army].march) game.advance();
        cmd({ type: "storm", country: band, army });
        assert.equal(st.settlements[to].owner, band);
    };
    take("2");
    while (st.countries[band].rebel) game.advance();
    if (world) { take("4"); take("6"); }
    game.advance();
    assert.equal(Boolean(st.countries[band].world), world);
    const job = { scenarioId: "tiny", scenario: sc, seed: 1, humans: ["AAA"], log, endDay: game.day, resultHash: fingerprint(game.snapshot()), seats: [{ country: "AAA", quitDay: null }] };
    return { game, r: analyzeGame(job) };
}

test("a person who leads their peasants' revolt: Jacquerie; risen, Peasant Republic; of the World, Workers of the World; and its win, World Revolution", () => {
    const rebellion = ["jacquerie", "peasant_republic", "workers_of_the_world", "world_revolution"];
    const plain = revolt(false).r, world = revolt(true);
    assert.equal(plain.ok, true);
    assert.deepEqual(rebellion.filter((k) => plain.seats.AAA.feats.includes(k)), ["jacquerie", "peasant_republic"]);
    assert.equal(world.r.ok, true);
    assert.equal(world.r.why, "reached", "the World Republic won");
    assert.deepEqual(rebellion.filter((k) => world.r.seats.AAA.feats.includes(k)), rebellion);
    // followed to the band: what it took is the person's
    assert.equal(world.r.seats.AAA.captures, 3);
    assert.ok(world.r.seats.AAA.feats.includes("by_the_sword") && world.r.seats.AAA.feats.includes("kingslayer"));
    assert.ok(ACHIEVEMENTS.filter((a) => a.secret).every((a) => ["workers_of_the_world", "world_revolution"].includes(a.key)));
});

// a union (RULES.md §10) on the tiny map: AAA and CCC, both people, unite on day 10 — or, in the control game, do not. The scenario's
// goals: AAA's own Three held, CCC's own Six (both from the start), Three and Six held at once (only the union could), One kept to the end
function unionGame(unite) {
    const sc = tinyScenario();
    sc.victory = { settlements: 6, endYear: 1460 };
    sc.achievements = [
        { id: "own", name: "Own", icon: "🅰", desc: "As AAA, hold Three in the first year.", goal: { as: ["AAA"], hold: [3], by: 1441 } },
        { id: "theirs", name: "Theirs", icon: "🅲", desc: "As CCC, hold Six.", goal: { as: ["CCC"], hold: [6] } },
        { id: "pair", name: "Pair", icon: "👫", desc: "Hold Three and Six at once.", goal: { hold: [3, 6] } },
        { id: "kept", name: "Kept", icon: "🔒", desc: "Survive, holding One at the end.", goal: { survive: true, keep: [1] } },
    ];
    const game = Game.create(sc, { seed: 1, humans: ["AAA", "CCC"] }), log = [];
    const cmd = (c) => { const r = game.command(c); assert.ok(r.ok, r.error); log.push({ day: game.day, cmd: c }); return r; };
    while (game.day < 10) game.advance();
    if (unite) {
        cmd({ type: "proposeUnion", country: "AAA", with: "CCC" });
        cmd({ type: "answerOffer", country: "CCC", id: game.state.offers.find((o) => o.kind === "union").id, accept: true });
        assert.equal(game.state.settlements[6].owner, "AAA");
    }
    while (game.day < 60) game.advance();
    const job = { scenarioId: "tiny", scenario: sc, seed: 1, humans: ["AAA", "CCC"], log, endDay: game.day, resultHash: fingerprint(game.snapshot()), seats: [{ country: "AAA", quitDay: null }, { country: "CCC", quitDay: null }] };
    return analyzeGame(job);
}

test("a union: the scenario's own goals count only up to its day, for both its people, and none that needs the end", () => {
    const mine = (r, seat) => r.seats[seat].feats.filter((k) => k.startsWith("tiny:")).sort();
    const alone = unionGame(false), united = unionGame(true);
    assert.equal(alone.ok && united.ok, true);
    // the control: each holds its own, AAA keeps One to the end; nobody holds Three and Six at once
    assert.deepEqual([mine(alone, "AAA"), mine(alone, "CCC"), alone.seats.AAA.union], [["tiny:kept", "tiny:own"], ["tiny:theirs"], false]);
    // united: what each held before day 10 stays; Three and Six held at once by the union count for neither, nor One kept at the end
    assert.deepEqual([mine(united, "AAA"), mine(united, "CCC")], [["tiny:own"], ["tiny:theirs"]]);
    assert.deepEqual([united.seats.AAA.union, united.seats.CCC.union], [true, true]);
});

// faith goals, on the tiny map with religions and its game running to 1650: AAA and CCC are people; DDD, Protestant from the start,
// is the faith to see gone. AAA adopts the Reformation in 1517 — or, in a second game, does not, and CCC takes DDD's only town
function faithGame(reform) {
    const sc = tinyScenario();
    sc.victory = { settlements: 99, endYear: 1650 };
    sc.settlements.find((s) => s.id === 6).pop = 200000;
    for (const c of sc.countries) c.religion = c.code === "DDD" && !reform ? "protestant" : "catholic";
    sc.achievements = [
        { id: "here", name: "Here I Stand", icon: "🔨", desc: "Adopt the Reformation.", goal: { reform: true } },
        { id: "defender", name: "Defender", icon: "📿", desc: "Survive Catholic, no Protestant left.", goal: { survive: true, faith: "catholic", none: "protestant" } },
        { id: "no-sunni", name: "No Sunni", icon: "☪", desc: "Survive, no Sunni left.", goal: { survive: true, none: "sunni" } },
    ];
    const game = Game.create(sc, { seed: 1, humans: ["AAA", "CCC"] }), log = [];
    const cmd = (c) => { const r = game.command(c); assert.ok(r.ok, r.error); log.push({ day: game.day, cmd: c }); };
    if (reform) {
        while (game.day < REFORMATION_DAY) game.advance();
        cmd({ type: "adoptReformation", country: "AAA" });
    } else {
        cmd({ type: "declareWar", country: "CCC", target: "DDD" });
        cmd({ type: "move", country: "CCC", army: 6, to: 7 });
        while (game.day < 40) game.advance();
        cmd({ type: "storm", country: "CCC", army: 6 });
    }
    const end = game.day + 60;
    while (game.day < end) game.advance();
    const job = { scenarioId: "tiny", scenario: sc, seed: 1, humans: ["AAA", "CCC"], log, endDay: game.day, resultHash: fingerprint(game.snapshot()), seats: [{ country: "AAA", quitDay: null }, { country: "CCC", quitDay: null }] };
    return { game, r: analyzeGame(job) };
}

test("faith goals: the Reformation adopted; a faith at the end; none of a faith left, counting only a faith that was there", () => {
    // AAA turns Protestant and is still in: Here I Stand is AAA's; no Defender while a Protestant stands; no Sunni ever, so no "none sunni"
    let { r } = faithGame(true);
    assert.equal(r.ok, true);
    assert.ok(r.seats.AAA.feats.includes("tiny:here"));
    assert.ok(!r.seats.CCC.feats.includes("tiny:here"));
    assert.ok(!r.seats.CCC.feats.includes("tiny:defender"), "AAA is Protestant still");
    assert.ok(!r.seats.CCC.feats.includes("tiny:no-sunni"), "a faith never there counts for nothing");
    // DDD, the only Protestant, is taken out by CCC: no Protestant is left, and CCC, Catholic and still in, is the Defender
    const second = faithGame(false);
    assert.notEqual(second.game.state.countries.DDD.out, null, "DDD is out");
    assert.equal(second.r.ok, true);
    assert.ok(second.r.seats.CCC.feats.includes("tiny:defender"));
    assert.ok(!second.r.seats.AAA.feats.includes("tiny:here"));
});

// a scenario where 6 settlements win, so a game ends quickly (as in finishing.test.js)
function quickRoot() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "lc-root-"));
    fs.mkdirSync(path.join(root, "scenarios", "mitteleuropa"), { recursive: true });
    fs.writeFileSync(path.join(root, "scenarios", "mitteleuropa", "scenario.json"), JSON.stringify({ ...scenario, victory: { settlements: 6, endYear: 1700 } }));
    fs.writeFileSync(path.join(root, "scenarios", "mitteleuropa", "SCENARIO.md"), "# SCENARIO: MITTELEUROPA\n");
    return root;
}

test("a finished game is played over and awarded: the record, the result, a toast to the person, the profile's list", async () => {
    const server = await startServer({ dbPath: tempDb(), root: quickRoot() });
    const { db, achievements } = server.app;
    try {
        const made = await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "BAV", seed: 5 }, "alice");
        await api(server, "POST", `/api/tables/${made.body.id}/join`, { country: "ULM" }, "bobby");
        await api(server, "POST", `/api/tables/${made.body.id}/start`, {}, "alice");
        const sa = await connect(server, "alice"), sb = await connect(server, "bobby");
        const over = waitFor(sa, "over", () => true, 90000);           // generous: the whole suite runs side by side
        await emitAck(sa, "join", { gameId: made.body.id });
        await emitAck(sb, "join", { gameId: made.body.id });
        await over;
        await achievements.idle();
        const id = made.body.id, g = db.q.game.get(id);
        assert.equal(g.awards_version >= 1, true);
        const seats = db.db.prepare("SELECT country, captures, battles FROM game_seats WHERE game_id = ?").all(id);
        assert.ok(seats.every((s) => s.captures !== null && s.battles !== null), "the replay counted what each seat did");

        // say alice's Bavaria won (as if it had): awarded again, she has the win, Blitz, and a toast saying so
        db.db.prepare("UPDATE games SET winner = 'BAV', awards_version = 0 WHERE id = ?").run(id);
        const toast = waitFor(sa, "achievements:earned", (list) => list.some((a) => a.key === "laurels"));
        achievements.gameEnded(id);
        await achievements.idle();
        const earned = await toast;
        // with how rare it is now, she counted (TODO.md #115): one of the two players
        assert.deepEqual(earned.find((a) => a.key === "laurels"), { key: "laurels", name: "Laurels", icon: "🏆", tier: 1, tierName: null, desc: "Win a game.", upgraded: false, held: 1, players: 2, hard: false });
        assert.ok(earned.some((a) => a.key === "blitz"));

        const mine = (await api(server, "GET", "/api/achievements", null, "alice")).body;
        assert.deepEqual(mine.groups.map((x) => x.title), ["Victory", "Conquest", "Realm", "Rebellion", "Milestones", "Mitteleuropa"]);
        const item = (list, key) => list.groups.flatMap((x) => x.items).find((a) => a.key === key);
        assert.deepEqual([item(mine, "laurels").tier, item(mine, "laurels").gameId], [1, id]);
        assert.deepEqual([item(mine, "games_played").tier, item(mine, "games_played").progress, item(mine, "games_played").desc], [0, 1, "Finish 5 games."]);
        assert.equal(item(mine, "mitteleuropa:north-star").tier, 0);
        // a secret one not yet earned: only that it is there
        assert.deepEqual([item(mine, "world_revolution").name, item(mine, "world_revolution").desc, item(mine, "world_revolution").tier], ["???", "A secret achievement.", 0]);
        assert.equal(item(mine, "jacquerie").name, "Jacquerie");
        // how rare each is (TODO.md #115): of the two who finished a game, alice alone won — half; nobody has five games; a secret
        // one's share shown while it is hidden, not that it is hard; the hard ones marked
        assert.deepEqual([item(mine, "laurels").held, item(mine, "laurels").players, item(mine, "games_played").held, item(mine, "world_revolution").held], [[1], 2, [0, 0, 0], [0]]);
        assert.deepEqual(["world_revolution", "unbroken", "laurels", "wins"].map((k) => item(mine, k).hardFrom), [null, 1, null, null], "a secret one does not say it is hard");
        assert.deepEqual(item(mine, "wins").levels[2], { name: "Gold", desc: "Win 50 games." });
        const theirs = (await api(server, "GET", "/api/achievements/user/ALICE", null, "bobby")).body;
        assert.equal(item(theirs, "laurels").tier, 1);
        assert.equal(item((await api(server, "GET", "/api/achievements", null, "bobby")).body, "laurels").tier, 0);
        assert.equal((await api(server, "GET", "/api/achievements/user/nobody", null, "bobby")).status, 404);

        // say bobby's Ulm had joined Bavaria in a union (RULES.md §10): its win is his too — Laurels, Blitz — but not From Small
        // Beginnings, though Ulm began with one settlement: the union won it, not Ulm alone
        db.db.prepare("UPDATE game_seats SET plays = 'BAV' WHERE game_id = ? AND country = 'ULM'").run(id);
        db.db.prepare("UPDATE games SET awards_version = 0 WHERE id = ?").run(id);
        achievements.gameEnded(id);
        await achievements.idle();
        const bobby = (await api(server, "GET", "/api/achievements", null, "bobby")).body;
        assert.deepEqual(["laurels", "blitz", "small_beginnings"].map((k) => item(bobby, k).tier), [1, 1, 0]);
        assert.equal(db.q.achievementRecord.all({ userId: db.q.userByName.get("bobby").id, gameId: null, at: null })[0].won, 1, "the record counts it won");

        // a game under other rules cannot be played over: awarded from its result and the record alone
        db.db.prepare("UPDATE games SET rules_version = 1, awards_version = 0 WHERE id = ?").run(id);
        achievements.gameEnded(id);
        await achievements.idle();
        assert.equal(db.q.game.get(id).awards_version >= 1, true);

        // an account deleted takes its achievements with it
        deleteAccount(db, "alice");
        assert.equal(db.db.prepare("SELECT COUNT(*) AS n FROM user_achievements WHERE user_id = (SELECT id FROM users WHERE username LIKE 'deleted-%')").get().n, 0);
    } finally {
        await server.close();
    }
});

test("on the profile page every achievement has its own name and its own emoji: the regular ones and every scenario's", () => {
    const strip = (icon) => icon.replace(/️/g, "");                   // ⚔️ and ⚔ are one emoji
    const root = path.join(import.meta.dirname, "..", "..", "scenarios");
    const all = [...ACHIEVEMENTS.map((a) => ({ name: a.name, icon: a.icon, where: "regular" }))];
    for (const id of fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, "scenario.json")))) {
        const sc = JSON.parse(fs.readFileSync(path.join(root, id, "scenario.json"), "utf8"));
        for (const a of sc.achievements ?? []) all.push({ name: a.name, icon: a.icon, where: id });
    }
    const twice = (key) => { const seen = new Map(); for (const a of all) seen.set(key(a), [...(seen.get(key(a)) ?? []), `${a.name} (${a.where})`]); return [...seen.values()].filter((l) => l.length > 1); };
    assert.deepEqual(twice((a) => a.name.toLowerCase()), [], "a name twice");
    assert.deepEqual(twice((a) => strip(a.icon)), [], "an emoji twice");
});

test("the hard ones (TODO.md #115): marked by hand, a tiered one from a tier; every scenario marks some of its own, never all", () => {
    assert.deepEqual(["unbroken", "laurels", "wins"].map((k) => hardFrom(ACHIEVEMENTS.find((a) => a.key === k))), [1, null, null]);
    const wins = { ...ACHIEVEMENTS.find((a) => a.key === "wins"), hard: 3 };
    assert.deepEqual([1, 2, 3].map((t) => isHard(wins, t)), [false, false, true]);
    const own = scenarioAchievements("x", { achievements: [{ id: "a", name: "A", icon: "🅰", desc: "a", goal: { win: true }, hard: true }, { id: "b", name: "B", icon: "🅱", desc: "b", goal: { win: true } }] });
    assert.deepEqual(own.map((a) => hardFrom(a)), [1, null]);
    const root = path.join(import.meta.dirname, "..", "..", "scenarios");
    for (const id of fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, "scenario.json")))) {
        const list = JSON.parse(fs.readFileSync(path.join(root, id, "scenario.json"), "utf8")).achievements ?? [];
        if (!list.length) continue;
        const hard = list.filter((a) => a.hard).length;
        assert.ok(hard > 0 && hard < list.length, `${id}: ${hard} of ${list.length} hard`);
    }
});

test("a game still going is played over to see what a person has earned so far — without what needs the end (TODO.md #79)", () => {
    const { job } = stormSeven();
    const r = analyzeGame({ ...job, progress: true, resultHash: null });
    assert.equal(r.ok, true);
    for (const key of ["capital_punishment", "kingslayer", "tiny:seven", "tiny:gone"]) assert.ok(r.seats.CCC.feats.includes(key), key);
    assert.ok(!r.seats.CCC.feats.includes("tiny:alive"), "surviving and keeping wait for the end");
});

test("the 🏅 button: a player asks, the server plays their game over to its last save, answers what they have earned so far and awards it", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const id = await newGame(server, undefined, "alice");
        const s = await connect(server, "alice");
        assert.equal((await emitAck(s, "achievements:progress", {})).error, "join a game first");
        await emitAck(s, "join", { gameId: id });
        await emitAck(s, "pause", { paused: false });
        await wait(200);
        await emitAck(s, "pause", { paused: true });
        const r = await emitAck(s, "achievements:progress", {});
        assert.equal(r.ok, true, r.error);
        assert.ok(Array.isArray(r.feats) && Number.isInteger(r.day));
        for (const f of r.feats) assert.ok(f.key && f.name && f.icon && f.desc);
        // what it found is hers at once: every key it awarded is in her achievements, and a second ask awards nothing again
        assert.ok(Array.isArray(r.awarded));
        const { db } = server.app, alice = db.db.prepare("SELECT id FROM users WHERE username = ?").get("alice").id;
        const mine = new Set(db.db.prepare("SELECT key FROM user_achievements WHERE user_id = ?").all(alice).map((x) => x.key));
        for (const k of r.awarded) assert.ok(mine.has(k), k);
        for (const f of r.feats) assert.ok(mine.has(f.key), f.key);
    } finally {
        await server.close();
    }
});

test("in a game with other people the 🏅 check is refused: what each has earned waits for the end", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        const made = await api(server, "POST", "/api/tables", { scenario: "mitteleuropa", country: "BAV", seed: 5 }, "alice");
        await api(server, "POST", `/api/tables/${made.body.id}/join`, { country: "ULM" }, "bobby");
        await api(server, "POST", `/api/tables/${made.body.id}/start`, {}, "alice");
        const s = await connect(server, "alice");
        const joined = await emitAck(s, "join", { gameId: made.body.id });
        assert.equal(joined.multi, true);
        assert.match((await emitAck(s, "achievements:progress", {})).error, /only in a game of your own/);
    } finally {
        await server.close();
    }
});

test("a flair by one's name: an achievement one has earned, kept by its key; shown as its icon and title; cleared with none", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        await api(server, "GET", "/api/me", null, "alice");                        // (signed up)
        await api(server, "GET", "/api/me", null, "bobby");
        const db = server.app.db.db, id = db.prepare("SELECT id FROM users WHERE username = 'alice'").get().id;
        assert.equal((await api(server, "PUT", "/api/achievements/flair", { key: "laurels" }, "alice")).status, 403, "not earned");
        assert.equal((await api(server, "PUT", "/api/achievements/flair", { key: "nonsense" }, "alice")).status, 400);
        db.prepare("INSERT INTO user_achievements (user_id, key, tier, earned_at) VALUES (?, 'laurels', 1, '2026-12-13')").run(id);
        const set = await api(server, "PUT", "/api/achievements/flair", { key: "laurels" }, "alice");
        assert.deepEqual([set.status, set.body], [200, { key: "laurels", flair: { icon: "🏆", title: "Laurels: Win a game." } }]);
        assert.equal(db.prepare("SELECT flair FROM users WHERE id = ?").get(id).flair, "laurels", "the key, never the emoji");
        assert.deepEqual((await api(server, "GET", "/api/achievements/flairs", null, "bobby")).body, { alice: { icon: "🏆", title: "Laurels: Win a game." } });
        assert.equal((await api(server, "GET", "/api/achievements", null, "alice")).body.flair, "laurels", "one's own list says which is worn");
        // shown only while the achievement is held: its row gone, no flair
        db.prepare("DELETE FROM user_achievements WHERE user_id = ?").run(id);
        assert.deepEqual((await api(server, "GET", "/api/achievements/flairs", null, "bobby")).body, {});
        db.prepare("INSERT INTO user_achievements (user_id, key, tier, earned_at) VALUES (?, 'laurels', 1, '2026-12-13')").run(id);
        assert.deepEqual((await api(server, "PUT", "/api/achievements/flair", { key: null }, "alice")).body, { key: null, flair: null });
        assert.deepEqual((await api(server, "GET", "/api/achievements/flairs", null, "bobby")).body, {});
    } finally {
        await server.close();
    }
});

test("a secret achievement: its person sees it in full; anyone else only that one is earned — no name, icon, date, game or share — in the flair's title too", async () => {
    const server = await startServer({ dbPath: tempDb() });
    try {
        await api(server, "GET", "/api/me", null, "alice");
        await api(server, "GET", "/api/me", null, "bobby");
        const db = server.app.db.db, id = db.prepare("SELECT id FROM users WHERE username = 'alice'").get().id;
        // the second of the two in the catalogue's order, so that its place would tell
        db.prepare("INSERT INTO user_achievements (user_id, key, tier, earned_at) VALUES (?, 'world_revolution', 1, '2026-12-13')").run(id);
        const rebellion = async (url, who) => (await api(server, "GET", url, null, who)).body.groups.find((g) => g.key === "rebellion").items;
        for (const url of ["/api/achievements", "/api/achievements/user/alice"]) {
            const a = (await rebellion(url, "alice")).find((x) => x.key === "world_revolution");
            assert.deepEqual([a.name, a.icon, a.tier, a.hardFrom, a.earnedAt], ["World Revolution", "🚩", 1, 1, "2026-12-13"], url);
        }
        const seen = await rebellion("/api/achievements/user/alice", "bobby"), secrets = seen.filter((x) => x.secret);
        assert.deepEqual(secrets.map((x) => [x.name, x.tier]), [["Secret achievement (earned)", 1], ["???", 0]], "the earned first");
        for (const x of secrets) assert.deepEqual([x.key, x.icon, x.earnedAt, x.gameId, x.held, x.players, x.hardFrom], [null, "❔", null, null, null, null, null]);
        assert.doesNotMatch(JSON.stringify(seen), /world_revolution|workers_of_the_world|World Revolution|Workers of the World|Republic of the World/);
        await api(server, "PUT", "/api/achievements/flair", { key: "world_revolution" }, "alice");
        assert.deepEqual((await api(server, "GET", "/api/achievements/flairs", null, "bobby")).body, { alice: { icon: "🚩", title: "Secret achievement" } });
        // the page draws both without a share or a Hard tag
        const { card } = await import("../../public/js/achievements.js");
        const text = (n) => (typeof n === "string" ? n : n.children.map(text).join(""));
        const draw = (x) => text(card((tag, props = {}, ...children) => ({ tag, props, children }), x));
        assert.deepEqual(secrets.map(draw), ["❔Secret achievement (earned)Which one is a secret.", "❔???A secret achievement."]);
    } finally {
        await server.close();
    }
});

test("a flair first kept as its emoji is put right at boot: the key of the achievement with that icon", async () => {
    const dbPath = tempDb();
    let server = await startServer({ dbPath });
    await api(server, "GET", "/api/me", null, "alice");
    const id = server.app.db.db.prepare("SELECT id FROM users WHERE username = 'alice'").get().id;
    server.app.db.db.prepare("UPDATE users SET flair = '🏆' WHERE id = ?").run(id);
    await server.close();
    server = await startServer({ dbPath });
    try {
        assert.equal(server.app.db.db.prepare("SELECT flair FROM users WHERE id = ?").get(id).flair, "laurels");
    } finally {
        await server.close();
    }
});
