// AI-only games, headless, as fast as the machine allows (docs/plan.md, milestone 5): every country is played by the
// computer players of src/ai, as in the live game (orders given at the end of a day are applied at the start of the next).
// Prints for each game who won, when and how (reaching the scenario's number of settlements, or on time: the most at the end
// year), and what happened, then the win rates by country, the commands the game refused, and
// the time a game day took, and how much war and how armed the games were (warstats.js: five measures that do not depend on how
// long a game lasts), and how settlements were lost (losses.js: by storm, siege or peace, and whether the loser's strength was near,
// on another front, or not there at all). Where a scenario scores the end (victory.js), each country's place by its score and by the
// old count — the most settlements, then people — side by side: who the old count would have crowned, and who the score lifts or
// drops the most. What it shows goes into experiments/.
//
//   node tools/simulate.js [--games 8] [--years 210] [--seed 1] [--scenario mitteleuropa] [--jobs 4] [--level hard] [--quiet] [--detail] [--by-era]
//
// --level plays every computer country at that level (src/ai/levels.js; normal if not given); --empire-level the German states' at another.
//
// --slow N times the computer players by country and part (createAI's profile): where the AI's time went, by part and by why a
// country acted (its think, woken by an event, a follow-up, a look at its war), and the N slowest days, each with who cost most.
//
// --detail prints each game's war measures under its line; --by-era gives them for 1440–1499, 1500–1574 and 1575–1650 apart.
//
// --scenario is a folder of scenarios/ (or a path to one). For experiments, --without characters, --without rivalries and/or
// --without religions play the scenario as if it gave none (characters are then rolled at random, as for a scenario without them).
//
// --years stops a game early (the scenario's own end is 1650); --jobs plays games on worker threads at once.
import fs from "node:fs";
import path from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { Game, armyList, formatDate, isRebel, scores } from "../src/engine/index.js";
import { createAI } from "../src/ai/index.js";
import { warLine, warSampler, warSummary } from "./warstats.js";
import { lossSampler, lossSummary } from "./losses.js";
import { jobsOf } from "./jobs.js";

const root = path.join(import.meta.dirname, "..");

// one game to its end; the figures worth keeping
export function simulate(scenario, { seed, years, slow = 0, level = "normal", empireLevel = null }) {
    let today = [];
    const profile = slow ? { now: () => performance.now(), record: (x) => today.push(x) } : null, timing = slow ? { parts: {}, why: {}, days: [] } : null;
    const game = Game.create(scenario, { seed, humans: [] }), ai = createAI({ seed, humans: [], profile, level, empireLevel }), wars = warSampler(game), losses = lossSampler(game);
    const count = { war: 0, joins: 0, peace: 0, capture: 0, battle: 0, uprising: 0, religious: 0, risen: 0, agreement: 0, subject: 0, empire: 0, bankruptcy: 0, eliminated: 0 };
    const refused = {}, starts = {}, aiMs = [], dayMs = [];
    let lastWar = 0, how = null;
    const end = Math.min(years * 365, 1e9);
    let pending = [];
    while (game.day < end && !game.state.winner) {
        // as in the worker's tick: the orders given at the end of the last day, then the day, then the new orders
        const t0 = performance.now(), events = [];
        for (const o of pending) {
            const r = game.command({ ...o.cmd, country: o.country });
            if (r.ok) events.push(...r.events);
            else {
                const k = o.cmd.type;
                if (process.env.SIM_DEBUG) console.log(`day ${game.day} ${o.country} ${JSON.stringify(o.cmd)}: ${r.error}`);
                refused[k] ??= { n: 0, example: r.error };
                refused[k].n++;
            }
        }
        events.push(...game.advance());
        const t1 = performance.now();
        wars.day(events);
        losses.day(events);
        for (const e of events) {
            if (e.type in count) count[e.type]++;
            if (e.type === "uprising" && e.faith) count.religious++;
            if (e.type === "war") { starts[e.country] = (starts[e.country] ?? 0) + 1; lastWar = game.day; }
            if (e.type === "victory") how = e.why === "end" ? "time" : "reached";
        }
        // the computer players' time alone: the measures above (warstats.js samples every country's economy monthly) are not theirs
        today = [];
        const t2 = performance.now();
        pending = game.state.winner ? [] : ai.orders(game, events);
        const t3 = performance.now();
        if (timing) slowDay(timing, today, game.day, t3 - t2, slow);
        dayMs.push(t1 - t0);
        aiMs.push(t3 - t2);
    }
    const st = game.state, table = scores(st);
    const owned = Object.entries(table).map(([code, s]) => ({ code, ...s })).sort((a, b) => b.settlements - a.settlements || b.pop - a.pop);
    const armies = armyList(st);
    // the score against the old count (most settlements, then people): every country still in, its place by each
    const inGame = owned.filter((o) => st.countries[o.code]?.out == null && o.settlements > 0);
    const byScore = [...inGame].sort((a, b) => b.points - a.points || b.settlements - a.settlements || b.pop - a.pop);
    const scored = st.score ? { oldWinner: inGame[0]?.code ?? null, leader: byScore[0]?.code ?? null, places: Object.fromEntries(inGame.map((o, i) => [o.code, { old: i + 1, score: byScore.indexOf(o) + 1, points: o.points, settlements: o.settlements }])) } : null;
    return {
        seed, day: game.day, date: formatDate(game.day), winner: st.winner?.country ?? st.winner ?? null, over: Boolean(st.winner), how,
        count, starts, refused, top: owned.slice(0, 5), scored, alive: owned.filter((o) => o.settlements > 0).length,
        wars: st.wars.length, warsAtEnd: st.wars.filter((w) => !w.split("|").some((c) => isRebel(st, c))).length, armies: armies.length, lastWar,
        aiMean: aiMs.reduce((a, b) => a + b, 0) / aiMs.length, aiMax: Math.max(...aiMs), dayMean: dayMs.reduce((a, b) => a + b, 0) / dayMs.length,
        aiSamples: Float32Array.from(aiMs),                // every day's time, to pool across games for the percentiles
        wars: wars.result(),
        losses: losses.result(),
        ...(timing ? { timing } : {}),
    };
}

// a day of the computer players, timed (--slow): added to the totals by part and by why, and kept if among the `keep` slowest
function slowDay(timing, today, day, ms, keep) {
    for (const x of today) {
        for (const [k, v] of Object.entries(x.parts)) timing.parts[k] = (timing.parts[k] ?? 0) + v;
        const w = (timing.why[x.why ?? "sorties only"] ??= { n: 0, ms: 0 });
        w.n++;
        w.ms += x.ms;
    }
    if (timing.days.length >= keep && ms <= timing.days[timing.days.length - 1].ms) return;
    const acting = today.filter((x) => x.why).length, counted = today.reduce((n, x) => n + x.ms, 0);
    timing.days.push({ date: formatDate(day), ms, acting, outside: ms - counted, top: [...today].sort((a, b) => b.ms - a.ms).slice(0, 6) });
    timing.days.sort((a, b) => b.ms - a.ms);
    timing.days.length = Math.min(timing.days.length, keep);
}

const loadScenario = (name, without = []) => {
    const dir = fs.existsSync(path.join(root, name, "scenario.json")) ? path.join(root, name) : path.join(root, "scenarios", name);
    const sc = JSON.parse(fs.readFileSync(path.join(dir, "scenario.json"), "utf8"));
    if (without.includes("characters")) for (const c of sc.countries) delete c.character;
    if (without.includes("rivalries")) sc.rivalries = [];
    if (without.includes("religions")) for (const c of sc.countries) delete c.religion;
    return sc;
};

if (isMainThread) {
    const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : dflt; };
    if (import.meta.filename === process.argv[1]) {
        const games = Number(arg("games", 8)), years = Number(arg("years", 210)), seed0 = Number(arg("seed", 1)), jobs = jobsOf(arg("jobs"), 1);
        const scenarioName = arg("scenario", "mitteleuropa"), quiet = process.argv.includes("--quiet");
        const slow = Number(arg("slow", 0)), level = arg("level", "normal"), empireLevel = arg("empire-level", null), detail = process.argv.includes("--detail"), byEra = process.argv.includes("--by-era");
        const without = process.argv.flatMap((a, i) => (process.argv[i - 1] === "--without" ? [a] : []));
        const seeds = Array.from({ length: games }, (_, i) => seed0 + i), results = [];
        const t0 = performance.now();
        const run = async () => {
            const lanes = Array.from({ length: Math.max(1, jobs) }, async () => {
                while (seeds.length) {
                    const seed = seeds.shift();
                    const result = jobs > 1
                        ? await new Promise((resolve, reject) => {
                            const w = new Worker(import.meta.filename, { workerData: { seed, years, scenarioName, without, slow, level, empireLevel } });
                            w.once("message", resolve);
                            w.once("error", reject);
                        })
                        : simulate(loadScenario(scenarioName, without), { seed, years, slow, level, empireLevel });
                    results.push(result);
                    if (!quiet) console.log(`seed ${result.seed}: ${result.over ? `${result.winner} won ${result.how === "time" ? "on time" : "by reaching the target"}` : "no winner"} ${result.date} | ${result.count.war} wars, ${result.count.peace} peaces, ${result.count.capture} captures | top ${result.top.slice(0, 3).map((t) => `${t.code} ${t.settlements}`).join(", ")} | ai ${result.aiMean.toFixed(2)} ms/day (max ${result.aiMax.toFixed(0)})`);
                    if (result.scored) console.log(`    score: ${scoreLine(result.scored)}`);
                    if (detail) console.log(`    ${warLine(result.wars)}`);
                    if (result.timing) console.log(timingLines(result.timing));
                }
            });
            await Promise.all(lanes);
        };
        await run();
        report(results.sort((a, b) => a.seed - b.seed), (performance.now() - t0) / 1000);
        console.log(warSummary(results, { byEra }));
        console.log(lossSummary(results));
    }
} else {
    parentPort.postMessage(simulate(loadScenario(workerData.scenarioName, workerData.without), workerData));
}

function report(results, seconds) {
    const n = results.length, sum = (f) => results.reduce((a, r) => a + f(r), 0);
    console.log(`\n${n} games in ${seconds.toFixed(1)} s`);
    const wins = {};
    for (const r of results) if (r.over) wins[r.winner] = (wins[r.winner] ?? 0) + 1;
    console.log(`games with a winner: ${sum((r) => (r.over ? 1 : 0))} of ${n}; wins: ${Object.entries(wins).sort((a, b) => b[1] - a[1]).map(([c, k]) => `${c} ${k}`).join(", ") || "none"}`);
    const reached = results.filter((r) => r.how === "reached"), onTime = results.filter((r) => r.how === "time");
    const list = (rs) => rs.map((r) => `${r.winner} ${r.date.slice(0, 4)}`).join(", ") || "none";
    console.log(`by reaching the target: ${reached.length} (${list(reached)}); on time: ${onTime.length}`);
    const avg = (f) => (sum(f) / n).toFixed(1);
    console.log(`per game: ${avg((r) => r.count.war)} wars declared (+${avg((r) => r.count.joins)} joined), ${avg((r) => r.count.peace)} peaces, ${avg((r) => r.count.capture)} captures, ${avg((r) => r.count.battle)} battles, ${avg((r) => r.count.agreement)} agreements, ${avg((r) => r.count.subject)} subjects, ${avg((r) => r.count.uprising)} uprisings (${avg((r) => r.count.religious ?? 0)} religious), ${avg((r) => r.count.risen ?? 0)} rebel states, ${avg((r) => r.count.bankruptcy)} bankruptcies, ${avg((r) => r.count.eliminated)} countries eliminated, ${avg((r) => r.alive)} left`);
    const starters = {};
    for (const r of results) for (const [c, k] of Object.entries(r.starts)) starters[c] = (starters[c] ?? 0) + k;
    console.log(`wars declared by: ${Object.entries(starters).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([c, k]) => `${c} ${k}`).join(", ")}`);
    const refused = {};
    for (const r of results) for (const [k, v] of Object.entries(r.refused)) { refused[k] ??= { n: 0, example: v.example }; refused[k].n += v.n; }
    const rows = Object.entries(refused).sort((a, b) => b[1].n - a[1].n);
    console.log(rows.length ? `refused commands (per game): ${rows.map(([k, v]) => `${k} ${(v.n / n).toFixed(1)} ("${v.example}")`).join("; ")}` : "no command was refused");
    // the AI's time for a whole day — every country that thinks that day, together — over every day of every game
    const all = Float32Array.from(results.flatMap((r) => [...r.aiSamples])).sort();
    const at = (q) => all[Math.min(all.length - 1, Math.floor(q * all.length))].toFixed(2);
    if (results.some((r) => r.scored)) console.log(scoreSummary(results.filter((r) => r.scored)));
    console.log(`time: AI a day (all countries thinking that day together), over ${all.length} days: mean ${avg((r) => r.aiMean)} ms, median ${at(0.5)}, p95 ${at(0.95)}, p99 ${at(0.99)}, slowest ${all[all.length - 1].toFixed(0)} ms; engine ${avg((r) => r.dayMean)} ms a day (budget 100)`);
}

// one scored game: its top five by score, with each one's place by the old count, and who the old count would have crowned
function scoreLine(sc) {
    const top = Object.entries(sc.places).sort((a, b) => a[1].score - b[1].score).slice(0, 5);
    return `${top.map(([c, p]) => `${c} ${p.points.toFixed(1)} (${p.settlements}s, ${p.old === p.score ? "same place" : `${ordinal(p.old)} by settlements`})`).join(", ")}`
        + (sc.oldWinner === sc.leader ? " | first by settlements too" : ` | first by settlements: ${sc.oldWinner}`);
}
function ordinal(n) { return `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`; }

// over the scored games: how often the old count would have crowned another, and the countries the score moves most — their average
// place by each, among those in the top 20 by either in at least half the games
function scoreSummary(results) {
    // the leader by the score — the winner of a game played to its end on time — against the old count's
    const n = results.length, changed = results.filter((r) => r.scored.oldWinner !== r.scored.leader);
    const by = {};
    for (const r of results) for (const [c, p] of Object.entries(r.scored.places)) {
        const b = (by[c] ??= { n: 0, old: 0, score: 0, near: 0 });
        b.n++; b.old += p.old; b.score += p.score; if (Math.min(p.old, p.score) <= 20) b.near++;
    }
    const rows = Object.entries(by).filter(([, b]) => b.near * 2 >= n).map(([c, b]) => ({ c, old: b.old / b.n, score: b.score / b.n, move: (b.old - b.score) / b.n }));
    const fmt = (r) => `${r.c} ${r.move > 0 ? "+" : ""}${r.move.toFixed(1)} (${r.old.toFixed(1)} → ${r.score.toFixed(1)})`;
    return [`the score against the old count (most settlements): another winner in ${changed.length} of ${n} games${changed.length ? ` (score / settlements: ${changed.map((r) => `${r.scored.leader} / ${r.scored.oldWinner}`).join(", ")})` : ""}`,
        `  lifted most by the score (average place by settlements → by score): ${rows.filter((r) => r.move > 0).sort((a, b) => b.move - a.move).slice(0, 10).map(fmt).join(", ") || "none"}`,
        `  dropped most: ${rows.filter((r) => r.move < 0).sort((a, b) => a.move - b.move).slice(0, 10).map(fmt).join(", ") || "none"}`].join("\n");
}

// what --slow found in one game: the AI's time by part and by why, and its slowest days
function timingLines(t) {
    const total = Object.values(t.parts).reduce((a, b) => a + b, 0), ms = (v) => `${(v / 1000).toFixed(1)} s`;
    const lines = [`    AI time by part: ${Object.entries(t.parts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${ms(v)} (${(100 * v / total).toFixed(0)}%)`).join(", ")}`,
        `    by why: ${Object.entries(t.why).sort((a, b) => b[1].ms - a[1].ms).map(([k, v]) => `${k} ${v.n}× ${ms(v.ms)} (${(v.ms / v.n).toFixed(2)} ms each)`).join(", ")}`,
        "    slowest days:"];
    for (const d of t.days) lines.push(`      ${d.date} ${d.ms.toFixed(0)} ms, ${d.acting} acting, ${d.outside.toFixed(0)} ms outside any country: ${d.top.map((x) => `${x.code} ${x.why ?? "sorties"} ${x.ms.toFixed(0)} [${Object.entries(x.parts).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(" ")}]`).join("; ")}`);
    return lines.join("\n");
}
