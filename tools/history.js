// Who does much worse — or much better — than in history (TODO.md #94): computer-only games of a scenario with an "In history"
// table in its SCENARIO.md (World 1440), each great power's land in them on 1 January 1500 and 1550 and at the end (1650) set
// beside what it held then — its own towns and its subjects', every 1440 country of the row counted as one.
//
//   node tools/history.js [--scenario world-1440] [--games 6] [--seed 1] [--jobs 3] [--out file.json]
//
// For each row and year: what history says, the games' mean and their range; a row whose mean is under half of history's is
// "far short", over half again "far over". Then who held most at the end of each game, for the powers history did not foresee, and
// which of the scenario's events befell someone (RULES.md §11, History).
// Games run on worker threads, --jobs at once (a world game takes about 6 minutes; mind the machine's memory: docs/setup.md).
import fs from "node:fs";
import path from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { Game, dayOf } from "../src/engine/index.js";
import { createAI } from "../src/ai/index.js";
import { jobsOf } from "./jobs.js";

const root = path.join(import.meta.dirname, "..");
const YEARS = [1500, 1550, 1650], SHORT = 0.5, OVER = 1.5;

// "80–91, 98" → [80, 81, …, 91, 98]; "—" → []
const idsIn = (text) => text.trim() === "—" ? [] : text.split(",").flatMap((t) => {
    const m = /^\s*(\d+)\s*(?:[–-]\s*(\d+))?\s*$/.exec(t);
    if (!m) throw new Error(`In history: '${t}' is no settlement number or range`);
    const a = Number(m[1]), b = Number(m[2] ?? m[1]);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
});

// the "## In history" table of a scenario's SCENARIO.md: [{ codes, label, held: { 1500: [ids], 1550: […], 1650: […] } }]
export function historyOf(markdown) {
    const lines = markdown.split("\n"), at = lines.findIndex((l) => l.trim() === "## In history");
    if (at < 0) return [];
    const rows = [];
    for (const l of lines.slice(at + 1)) {
        if (/^## /.test(l)) break;
        if (!/^\| [A-Z]/.test(l) || /^\| Countries/.test(l)) continue;
        const cells = l.split("|").slice(1, -1).map((c) => c.trim());
        const codes = cells[0].split(",").map((c) => c.trim());
        rows.push({ codes, label: codes.join("+"), held: Object.fromEntries(YEARS.map((y, i) => [y, idsIn(cells[i + 1])])) });
    }
    return rows;
}

// the towns a set of countries holds today: its own, and those of every country whose chain of overlords reaches it
function heldBy(state, codes) {
    const group = new Set(codes);
    let n = 0;
    for (const s of Object.values(state.settlements)) {
        let c = s.owner;
        for (let guard = 0; c && guard < 16; guard++) {
            if (group.has(c)) { n++; break; }
            c = state.countries[c]?.overlord;
        }
    }
    return n;
}

// one game: each row's land on each of the years, and the five biggest at the end by their own towns
function play({ scenarioName, seed }) {
    const dir = path.join(root, "scenarios", scenarioName);
    const sc = JSON.parse(fs.readFileSync(path.join(dir, "scenario.json"), "utf8"));
    const rows = historyOf(fs.readFileSync(path.join(dir, "SCENARIO.md"), "utf8"));
    const game = Game.create(sc, { seed, humans: [] }), ai = createAI({ seed, humans: [] });
    const at = YEARS.map((y) => dayOf(y)), out = {};
    const take = (y) => { out[y] = rows.map((r) => heldBy(game.state, r.codes)); };
    let pending = [];
    const fired = [];
    while (!game.state.winner) {
        const events = [];
        for (const o of pending) { const r = game.command({ ...o.cmd, country: o.country }); if (r.ok) events.push(...r.events); }
        events.push(...game.advance());
        // the scenario's events that befell someone (RULES.md §11, History), and relief bought
        for (const e of events) if (e.type === "history" || e.type === "relief") fired.push(`${1440 + Math.floor(e.day / 365)} ${e.type === "relief" ? "relief: " : ""}${e.name}`);
        for (let i = 0; i < 2; i++) if (game.state.day === at[i]) take(YEARS[i]);
        pending = game.state.winner ? [] : ai.orders(game, events);
    }
    take(YEARS[2]);
    const st = game.state, own = {};
    for (const s of Object.values(st.settlements)) own[s.owner] = (own[s.owner] ?? 0) + 1;
    const top = Object.entries(own).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5).map(([c, n]) => `${c} ${st.countries[c]?.name ?? c} ${n}`);
    return { seed, winner: st.winner, held: out, top, fired };
}

// run as a command (not imported: its table reader is tested on its own)
if (isMainThread && process.argv[1] === import.meta.filename) {
    const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : dflt; };
    const scenarioName = arg("scenario", "world-1440"), games = Number(arg("games", 6)), first = Number(arg("seed", 1)), jobs = jobsOf(arg("jobs"), 3);
    const rows = historyOf(fs.readFileSync(path.join(root, "scenarios", scenarioName, "SCENARIO.md"), "utf8"));
    if (!rows.length) { console.error(`${scenarioName}: no "## In history" table in its SCENARIO.md`); process.exit(1); }
    const seeds = Array.from({ length: games }, (_, i) => first + i), results = [];
    await new Promise((done) => {
        let next = 0, running = 0;
        const start = () => {
            while (running < jobs && next < seeds.length) {
                const seed = seeds[next++];
                running++;
                const w = new Worker(import.meta.filename, { workerData: { scenarioName, seed } });
                w.on("message", (r) => { results.push(r); console.error(`game ${r.seed}: ${r.winner} wins; biggest ${r.top.slice(0, 3).join(", ")}`); });
                w.on("error", (e) => { console.error(`game ${seed}: ${e.stack ?? e}`); });
                w.on("exit", () => { running--; if (next < seeds.length) start(); else if (!running) done(); });
            }
        };
        start();
    });
    results.sort((a, b) => a.seed - b.seed);
    const verdicts = [];
    console.log(`\n${scenarioName}, ${results.length} games (seeds ${seeds[0]}–${seeds.at(-1)}): towns held, own and subjects' — history | the games' mean (range)\n`);
    console.log(`| Countries | ${YEARS.map((y) => `${y}`).join(" | ")} |`);
    console.log(`|---|${YEARS.map(() => "---").join("|")}|`);
    rows.forEach((r, i) => {
        const cells = YEARS.map((y) => {
            const want = r.held[y].length, got = results.map((g) => g.held[y][i]);
            const mean = got.reduce((n, x) => n + x, 0) / got.length;
            const mark = want > 0 && mean < SHORT * want ? " **short**" : mean > OVER * Math.max(want, 1) && mean - want >= 2 ? " **over**" : "";
            if (mark) verdicts.push({ row: r.label, year: y, want, mean, mark: mark.includes("short") ? "short" : "over" });
            return `${want} \\| ${mean.toFixed(1)} (${Math.min(...got)}–${Math.max(...got)})${mark}`;
        });
        console.log(`| ${r.label} | ${cells.join(" | ")} |`);
    });
    console.log(`\nFar short (under half of history): ${verdicts.filter((v) => v.mark === "short").map((v) => `${v.row} ${v.year} (${v.mean.toFixed(1)} of ${v.want})`).join(", ") || "none"}`);
    console.log(`Far over (half again or more): ${verdicts.filter((v) => v.mark === "over").map((v) => `${v.row} ${v.year} (${v.mean.toFixed(1)} of ${v.want})`).join(", ") || "none"}`);
    console.log(`\nThe biggest at the end, by their own towns:`);
    for (const g of results) console.log(`- game ${g.seed} (${g.winner} wins): ${g.top.join(", ")}${g.fired.length ? `\n  events: ${g.fired.join("; ")}` : ""}`);
    const out = arg("out", null);
    if (out) fs.writeFileSync(out, JSON.stringify({ scenarioName, seeds, rows: rows.map((r) => ({ label: r.label, held: Object.fromEntries(YEARS.map((y) => [y, r.held[y].length])) })), results }, null, 1));
} else if (!isMainThread) {
    parentPort.postMessage(play(workerData));
}
