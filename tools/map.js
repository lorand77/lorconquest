#!/usr/bin/env node
// Build the map and game data from a scenario folder's SCENARIO.md (map facts) and map-base.svg (map geometry):
//   map.svg         the map, every part addressable by id/class for the web game
//   scenario.json   the scenario as data for the game
// and refresh the generated parts of SCENARIO.md. The folder is scenarios/mitteleuropa, the default scenario, unless another
// is given; the rules are always docs/RULES.md.
//
//   node tools/map.js [folder]              check the data, rebuild map.svg and scenario.json, refresh SCENARIO.md
//   node tools/map.js [folder] mountains    the same, but first move any mountain that touches something
//
// Node built-ins only. Pixel grids are typed arrays indexed y * W + x.
import fs from "node:fs";
import { CHARACTERS, WARLIKE } from "../src/ai/characters.js";
import { RELIGIONS } from "../src/engine/religion.js";
import { TECHS } from "../src/engine/costs.js";
import { abbreviate } from "./abbreviations.js";
import { WASTE_COLOURS, wastePatterns } from "../public/js/wastes.js";
import path from "node:path";

const ROOT = path.dirname(import.meta.dirname);
function die(msg) { process.stderr.write(msg.endsWith("\n") ? msg : msg + "\n"); process.exit(1); }
function warn(msg) { process.stderr.write(msg + "\n"); }
const abs = (p) => (p.startsWith("/") ? p : path.join(ROOT, p));
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const num = (a, b) => a - b;
// "a-b" route keys, by first then second settlement
const byKey = (x, y) => { const a = x.split("-").map(Number), b = y.split("-").map(Number); return a[0] - b[0] || a[1] - b[1]; };

let MODE = "draw";
const DEFAULT_DIR = "scenarios/mitteleuropa";
let DIR = DEFAULT_DIR;
for (const a of process.argv.slice(2)) {
    if (/^(draw|mountains)$/.test(a)) MODE = a;
    else if (isDir(abs(a))) DIR = a.replace(/\/+$/, "");
    else die("usage: node tools/map.js [folder] [mountains]");
}
const [DOC, BASE, SVG, JSONF] = ["SCENARIO.md", "map-base.svg", "map.svg", "scenario.json"].map((f) => abs(DIR) + "/" + f);

// ---------- look (sizes in map units = pixels at 100%) ----------
const STYLE = `.land.site{fill:#ece6d6}
.settlement.site .marker{fill:none;stroke-dasharray:2 1.5}
.sea{fill:#99d9ea}
.landmass{fill:#fff}
.land{fill:#fff}
.coast{fill:none;stroke:#000;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.frame{fill:none;stroke:#7f7f7f;stroke-width:4}
.edge{fill:none;stroke-linejoin:round;stroke-linecap:round}
.border{stroke:#7f7f7f;stroke-width:2.5}
.province{stroke:none}
.river{fill:none;stroke:#00a2e8;stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.route{fill:none;stroke:#bebebe;stroke-width:1.4}
.strait{stroke-dasharray:3.5 3.5}
.mtn-lit{fill:#c4aa88}
.mtn-shade{fill:#967656}
.mtn-snow{fill:#fcfcfc}
.mtn-snow-shade{fill:#d6dce4}
.mtn-outline{fill:none;stroke:#5f4128;stroke-width:1.4;stroke-linejoin:round}
.pass{fill:#ffe600;stroke:#282828;stroke-width:1.5;stroke-linejoin:round}
.marker{fill:#c9161f}
.abbr{fill:#fff;font-size:8px;font-weight:bold;text-anchor:middle}
.name{display:none;fill:#1e1e1e;font-size:9px;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:2.5px;stroke-linejoin:round}
.label{fill:#464646;font-size:15px;text-anchor:middle}
.label.small{font-size:10px}
.sea-divider{fill:none;stroke:#3d7f9c;stroke-width:1.5;stroke-dasharray:6 4}
.sea-label{fill:#3d7f9c;font-size:11px;font-style:italic;text-anchor:middle}
`;
const PASS_SIDE = 20;
// a settlement's marker is a red pill with its short form in it (tools/abbreviations.js): rounded for a town, square-cornered
// and taller for a city; its name, shown on the game page only when zoomed in, goes beside it where nothing else is
const [TOWN_H, CITY_H, ABBR_CHAR, NAME_SIZE, NAME_CHAR] = [14, 16, 5, 9, 0.56];
const markerW = (abbr) => 6 + ABBR_CHAR * [...abbr].length;
const [MTN_W, MTN_H] = [30, 26];
const [MTN_GAP, MTN_REACH] = [5, 40];     // clear space around a mountain; how far `mountains` may move one
const RIVER_NEAR = 24;                    // a settlement this close to a river is "on a river" (RULES.md §2)
const CHAR_W = 0.72;                      // rough width of a capital letter, in em, for placing labels
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

// =====================================================================================
// SCENARIO.md
// =====================================================================================
const doc = fs.readFileSync(DOC, "utf8").split("\n");
if (doc.length && doc[doc.length - 1] === "") doc.pop();
const ERR = [];
const err = (msg) => ERR.push(msg);
function check(what) { if (ERR.length) die(`${what} has errors:\n` + ERR.map((e) => `  ${e}\n`).join("")); }

function section(t) {
    const s = doc.findIndex((l) => l.startsWith("## " + t) && /^\s*$/.test(l.slice(3 + t.length)));
    if (s < 0) die(`SCENARIO.md: no '## ${t}' section`);
    let e = s + 1;
    while (e < doc.length && !/^#{1,2} /.test(doc[e])) e++;
    return [s, e - 1];
}
function cells(l) {
    l = l.replace(/^\s*\|/, "").replace(/\|\s*$/, "");
    return l.split("|").map((c) => c.replace(/\*\*/g, "").replace(/^\s+|\s+$/g, ""));
}
// table(section) -> [header, rows as objects, first line, last line]
function table(name) {
    const [s, e] = section(name);
    let i = s;
    while (i <= e && !doc[i].startsWith("|")) i++;
    if (i > e) die(`SCENARIO.md: no table under '${doc[s]}'`);
    const h = cells(doc[i]);
    let j = i + 2;
    const rows = [];
    while (j < doc.length && doc[j].startsWith("|")) {
        const c = cells(doc[j]);
        const r = {};
        h.forEach((k, n) => { r[k] = c[n] ?? ""; });
        r._line = j + 1;
        rows.push(r);
        j++;
    }
    return [h, rows, i, j - 1];
}
const ids = (s) => (s ?? "").split(/\s*,\s*/).filter((x) => /\S/.test(x));
const whole = (x, y) => /^\d+ \d+$/.test(`${x} ${y}`);

const CN = new Map(), CAP = new Map(), CORDER = [];   // country code -> name, capital settlement id; codes in table order
const COLOUR = new Map();                             // country code -> colour from the optional Colour column
let HAS_COLOUR = false;
{
    const [h, rows] = table("Countries");
    HAS_COLOUR = h.includes("Colour");
    for (const r of rows) {
        const c = r.Code;
        if (CN.has(c)) err(`Countries line ${r._line}: duplicate code ${c}`);
        if (!/^[A-Z]+$/.test(c)) err(`Countries line ${r._line}: code '${c}' must be capital letters`);
        CN.set(c, r.Country);
        CORDER.push(c);
        const m = /^(\d+)\b/.exec(r.Capital);
        if (m) CAP.set(c, Number(m[1]));
        else err(`country ${c}: Capital must be a settlement ID`);
        if (r.Colour) {
            if (/^#[0-9a-fA-F]{6}$/.test(r.Colour)) COLOUR.set(c, r.Colour.toLowerCase());
            else err(`country ${c}: Colour must be like #3a7bd5`);
        }
    }
}

const S = new Map();                                  // id -> { name country city port hre x y nb[] st[] }
{
    const [, rows] = table("Settlements");
    for (const r of rows) {
        const l = r._line;
        if (!/^\d+$/.test(r.ID)) { err(`Settlements line ${l}: bad ID '${r.ID}'`); continue; }
        const id = Number(r.ID);
        if (S.has(id)) err(`Settlements line ${l}: duplicate ID ${id}`);
        // a colony site (RULES.md §2, Colonies): type "site", no one's ("—") — an empty place a country may found as a town
        const site = r.Type === "site";
        if (site && r.Country !== "—") err(`settlement ${id}: a site is no one's: its Country is —`);
        if (!site && !CN.has(r.Country)) err(`settlement ${id}: unknown country '${r.Country}'`);
        if (!/^(town|city|site)$/.test(r.Type)) err(`settlement ${id}: Type must be town, city or site`);
        // (founded from the sea, a port — or by land, from a town on a road to it: an inland site with a border, Siberia's)
        if (site && r.Port !== "port" && !ids(r.Borders).length) err(`settlement ${id}: a site is a port or has a road: it is founded from the sea or by land`);
        if (!/^(port|)$/.test(r.Port)) err(`settlement ${id}: Port must be 'port' or empty`);
        // 'Italy': Imperial Italy — land of the Empire, whose holders are no German states for the crown (RULES.md §10, The Emperor)
        if (!/^(HRE|Italy|)$/.test(r.HRE)) err(`settlement ${id}: HRE must be 'HRE', 'Italy' or empty`);
        if (!whole(r.X, r.Y)) err(`settlement ${id}: X and Y must be whole numbers`);
        S.set(id, { name: r.Name, country: site ? "—" : r.Country, city: r.Type === "city", ...(site ? { site: true } : {}), port: r.Port === "port", hre: r.HRE === "HRE" || r.HRE === "Italy", italy: r.HRE === "Italy",
            x: Number(r.X), y: Number(r.Y), nb: ids(r.Borders), st: ids(r.Straits) });
    }
}
const SIDS = [...S.keys()].sort(num);
const ekey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const LAND = new Set(), STRAIT = new Set();           // "a-b" with a < b
for (const a of SIDS) {
    for (const [k, set, col] of [["nb", LAND, "Borders"], ["st", STRAIT, "Straits"]]) {
        for (const bs of S.get(a)[k]) {
            const b = Number(bs);
            if (!/^\d+$/.test(bs) || !S.has(b)) { err(`settlement ${a} ${col}: unknown settlement '${bs}'`); continue; }
            if (!S.get(b)[k].some((x) => Number(x) === a)) err(`settlement ${a} ${col} lists ${b}, but ${b} does not list ${a}`);
            set.add(ekey(a, b));
        }
    }
}
for (const c of CORDER) if (![...S.values()].some((s) => s.country === c)) err(`country ${c} has no settlements`);
// the capital is one of the country's own settlements, and a city if it owns one (RULES.md §2)
for (const c of CORDER.filter((c) => CAP.has(c))) {
    const s = S.get(CAP.get(c));
    if (!s) { err(`country ${c}: capital ${CAP.get(c)} is not a settlement`); continue; }
    if (s.country !== c) { err(`country ${c}: capital ${CAP.get(c)} ${s.name} belongs to ${s.country}`); continue; }
    if (!s.city && [...S.values()].some((o) => o.country === c && o.city)) err(`country ${c}: capital ${CAP.get(c)} ${s.name} is a town, but the country owns a city`);
}

const PASSES = [];
{
    const [, rows] = table("Mountain passes");
    for (const r of rows) {
        const routes = ids(r.Routes).map((s) => { const [a, b] = s.split("-").sort(num); return `${a}-${b}`; });
        if (!whole(r.X, r.Y)) err(`pass ${r.Pass}: X and Y must be whole numbers`);
        for (const e of routes) if (!LAND.has(e)) err(`pass ${r.Pass}: route ${e} is not in Borders`);
        PASSES.push({ id: r.Pass, x: Number(r.X), y: Number(r.Y), routes });
    }
}
const VIA = new Map();
for (const p of PASSES) for (const e of p.routes) { if (VIA.has(e)) err(`route ${e} goes through two passes`); VIA.set(e, p); }
const BEND = new Map();                               // route -> points it is bent through, from the lower-numbered end
{
    const [, rows] = table("Route bends");
    for (const r of rows) {
        const [a, b] = r.Route.split("-").sort(num);
        const e = `${a}-${b}`, l = r._line;
        if (!LAND.has(e)) { err(`Route bends line ${l}: route ${r.Route} is not in Borders`); continue; }
        if (VIA.has(e)) { err(`Route bends line ${l}: route ${e} goes through a pass`); continue; }
        if (BEND.has(e)) { err(`Route bends line ${l}: route ${e} is listed twice`); continue; }
        const p = r.Through.trim().split(/\s+/).filter(Boolean).map((t) => t.split(","));
        if (!p.length || p.some((q) => !/^\d+ \d+$/.test(q.join(" ")))) { err(`Route bends line ${l}: Through must be x,y points in whole map units`); continue; }
        BEND.set(e, p.map((q) => q.map(Number)));
    }
}

const PEAKS = [];                                     // the ``` block under ## Mountains
{
    const [s, e] = section("Mountains");
    const f = [];
    for (let i = s; i <= e; i++) if (/^```/.test(doc[i])) f.push(i);
    if (f.length < 2) die("SCENARIO.md: no ``` block under ## Mountains");
    for (let i = f[0] + 1; i < f[1]; i++) for (const m of doc[i].matchAll(/(\d+),(\d+)/g)) PEAKS.push([Number(m[1]), Number(m[2])]);
}
const firstMatch = (re) => { for (const l of doc) { const m = re.exec(l); if (m) return m[1]; } return undefined; };
const SPEED = firstMatch(/^\*\*Army speed:\*\*\s*(\d+(?:\.\d+)?)/);   // army speed, map units per year
const XS = firstMatch(/^\*\*x = (\d+(?:\.\d+)?)\*\*/);                 // scenario scaling x (RULES.md, top)
if (!XS) err("SCENARIO.md: no '**x = N**' line");
// how much a settlement taken or integrated adds to the warmonger score, if not 1 (RULES.md §10, Warmongers): a larger map,
// where winning takes more of them, scales it down — "**Warmonger scale:** 0.25"
const WSCALE = firstMatch(/^\*\*Warmonger scale:\*\* (\d+(?:\.\d+)?)/);
if (WSCALE !== null && WSCALE !== undefined && !(Number(WSCALE) > 0 && Number(WSCALE) <= 1)) err(`SCENARIO.md: the warmonger scale must be more than 0 and at most 1, not ${WSCALE}`);
// ships needed to cross a strait or for a sea lane: at least 10 × x (RULES.md §8), so rounded up — or the scenario's own number, where x
// was raised for research and not for the sea (World 1440: "**Ships to cross:** 10")
const SHIPSN = firstMatch(/^\*\*Ships to cross:\*\* (\d+)/);
if (SHIPSN !== null && SHIPSN !== undefined && !(Number(SHIPSN) >= 1)) err(`SCENARIO.md: ships to cross must be a whole number of 1 or more, not ${SHIPSN}`);
const STRAITN = SHIPSN ? Number(SHIPSN) : Math.ceil(Number((10 * Number(XS ?? 1)).toFixed(6)));
if (!SPEED) err("SCENARIO.md: no '**Army speed:** N map units per year' line");
const SPEEDN = Number(SPEED);
const DELAY = {};                                     // months from RULES.md §8: crossing a river, each leg to or from a pass, a fleet's hop between zones
for (const l of fs.readFileSync(path.join(ROOT, "docs/RULES.md"), "utf8").split("\n")) {
    let m;
    if ((m = /^\| River crossing \| \+(\d+) months?[^|]*\|/.exec(l))) DELAY.river = Number(m[1]);
    if ((m = /^\| Leg to or from a mountain pass \| \+(\d+) months? \|/.exec(l))) DELAY.pass = Number(m[1]);
    if ((m = /^\| Fleet, to a neighbouring sea zone \| (\d+) months? \|/.exec(l))) DELAY.fleet = Number(m[1]);
}
if (DELAY.river === undefined) err("RULES.md: no '| River crossing | +N months |' row in the movement table");
if (DELAY.pass === undefined) err("RULES.md: no '| Leg to or from a mountain pass | +N months |' row in the movement table");
if (DELAY.fleet === undefined) err("RULES.md: no '| Fleet, to a neighbouring sea zone | N months |' row in the movement table");
// a scenario of wide seas may sail faster than RULES.md's months a zone — "**Fleet speed:** 1 month to a neighbouring sea zone" — and
// cap any one march, the few long ways round over grey land — "**Longest march:** 12 months" (RULES.md §8)
const FLEETN = firstMatch(/^\*\*Fleet speed:\*\*\s*(\d+) months?/);
if (FLEETN !== undefined) { if (!(Number(FLEETN) >= 1)) err(`SCENARIO.md: the fleet speed is a whole number of months, at least 1, not ${FLEETN}`); else DELAY.fleet = Number(FLEETN); }
const LONGEST = firstMatch(/^\*\*Longest march:\*\*\s*(\d+) months?/);
const capYears = (y) => (LONGEST ? Math.min(y, Number(LONGEST) / 12) : y);

const ZONES = [];                                     // sea zones: name, and a point inside it (where the name is drawn)
{
    const [, rows] = table("Sea zones");
    const seen = new Set();
    for (const r of rows) {
        if (!whole(r.X, r.Y)) err(`Sea zones line ${r._line}: X and Y must be whole numbers`);
        if (seen.has(r.Zone)) err(`Sea zones line ${r._line}: duplicate zone ${r.Zone}`);
        seen.add(r.Zone);
        ZONES.push({ name: r.Zone, id: r.Zone.toLowerCase().replace(/[^a-z0-9]+/g, "-"), x: Number(r.X), y: Number(r.Y), next: new Set() });
    }
}

// special coring: regions a country may proclaim (SCENARIO.md, Special coring). A region's settlements are listed
// as numbers and ranges (32, 33, 79–88), and may start from another region by name (Modern Poland + 17, 18). A "Needs"
// column, if there, lets a region be proclaimed with part of it: "Rome, Constantinople and 100 in all" — the settlements it
// names (by name or number) and how many of its settlements in all, those named among them; "—" or nothing is all of them.
const FORMABLES = [];
{
    const [, rows] = table("Special coring");
    const slug = (n) => n.toLowerCase().replace(/\(.*?\)/g, "").trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const plain = (n) => n.replace(/\s*\(.*\)\s*$/, "").trim();
    for (const r of rows) {
        const name = r.Formable, ids = new Set();
        for (const raw of (r.Settlements ?? "").split(/[,+]/).map((t) => t.trim()).filter(Boolean)) {
            let m;
            if (/^\d+$/.test(raw)) ids.add(Number(raw));
            else if ((m = /^(\d+)\s*[–-]\s*(\d+)$/.exec(raw))) for (let i = Number(m[1]); i <= Number(m[2]); i++) ids.add(i);
            else {
                const base = FORMABLES.find((f) => f.name === raw || plain(f.name) === raw);
                if (base) base.settlements.forEach((i) => ids.add(i));
                else err(`Special coring line ${r._line}: '${raw}' is neither a settlement number nor a region listed above it`);
            }
        }
        for (const i of ids) if (!S.has(i)) err(`Special coring line ${r._line}: no settlement ${i}`);
        if (r.Count && Number(r.Count) !== ids.size) err(`Special coring line ${r._line}: ${name} lists ${ids.size} settlements, but Count says ${r.Count}`);
        // a new state, if the region makes one: "Becomes" is its name, the code on the map and its colour ("Germany, GER, #e0b040")
        let becomes;
        if (r.Becomes && r.Becomes !== "—") {
            const [title, code, colour] = r.Becomes.split(",").map((t) => t.trim());
            if (!title || !/^[A-Z]{3}$/.test(code ?? "") || !/^#[0-9a-f]{6}$/.test(colour ?? "")) err(`Special coring line ${r._line}: Becomes must be like "Germany, GER, #e0b040"`);
            else becomes = { name: title, code, colour };
        }
        // what it needs: some of its settlements — "Rome, Constantinople and 100 in all" — and, after a semicolon, that only the Emperor may
        // proclaim it, with the crown's authority at least so high: "…; the Emperor, authority 75" (or "all; the Emperor" for every settlement)
        let needs, emperor;
        const [what, who] = (r.Needs ?? "").split(";").map((t) => t.trim());
        if (who !== undefined) {
            const e = /^the Emperor(?:, authority (\d+))?$/.exec(who);
            if (!e) err(`Special coring line ${r._line}: after the semicolon, Needs must be like "the Emperor, authority 75"`);
            else emperor = { authority: Number(e[1] ?? 0) };
        }
        if (what && what !== "—" && what !== "all") {
            const m = /^(.*?)\s*(?:,\s*|\band\s+)?(\d+) in all$/.exec(what);
            if (!m) err(`Special coring line ${r._line}: Needs must be like "Rome, Constantinople and 100 in all"`);
            else {
                const byName = (t) => [...S].find(([, x]) => x.name === t)?.[0];
                const named = m[1].split(/,|\band\b/).map((t) => t.trim()).filter(Boolean).map((t) => (/^\d+$/.test(t) ? Number(t) : byName(t)));
                const count = Number(m[2]);
                if (named.some((id) => id === undefined || !ids.has(id))) err(`Special coring line ${r._line}: Needs names a settlement that is not in ${name}`);
                if (count < named.length || count > ids.size) err(`Special coring line ${r._line}: Needs ${count} in all, of ${ids.size}, with ${named.length} named`);
                needs = { settlements: named.filter((id) => id !== undefined).sort(num), count };
            }
        }
        // who takes its new name ("Heirs", if the table has the column): countries by code, faiths by name — "OIR, NYU, GHO" or "Sunni, Shia";
        // anyone else who proclaims it gains the cores and keeps its own name (RULES.md §2, Special coring). Nothing or "—": everyone
        let heirs;
        if (r.Heirs && r.Heirs !== "—") {
            const words = r.Heirs.split(",").map((t) => t.trim()).filter(Boolean), codes = [], faiths = [];
            for (const w of words) {
                if (CN.has(w)) codes.push(w);
                else if (RELIGIONS.includes(w.toLowerCase())) faiths.push(w.toLowerCase());
                else err(`Special coring line ${r._line}: Heirs '${w}' is neither a country nor a faith (${RELIGIONS.join(", ")})`);
            }
            if (!becomes) err(`Special coring line ${r._line}: Heirs, but ${name} becomes no new state`);
            heirs = { ...(codes.length ? { codes: codes.sort() } : {}), ...(faiths.length ? { faiths: faiths.sort() } : {}) };
        }
        FORMABLES.push({ id: slug(name), name, settlements: [...ids].sort(num), ...(needs ? { needs } : {}), ...(emperor ? { emperor } : {}), ...(becomes ? { becomes } : {}), ...(heirs ? { heirs } : {}) });
    }
    if (new Set(FORMABLES.map((f) => f.id)).size !== FORMABLES.length) err("Special coring: two regions have the same name");
}

// the rules of winning and of the Empire, from the prose: how many settlements win, the end year, and how many
// settlements in the Holy Roman Empire its proposal needs, if the scenario has that plain proposal (RULES.md §10;
// SCENARIO.md, Victory and The Holy Roman Empire)
const PROSE = doc.join(" ").replace(/\*\*/g, "").replace(/\s+/g, " ");
const VICTORY = {}, EMPIRE = {};
{
    const w = /Control or vassalize (\d+) settlements/.exec(PROSE), y = /End date: (\d{4})/.exec(PROSE), h = /at least (\d+) settlements inside the HRE/.exec(PROSE);
    if (w) VICTORY.settlements = Number(w[1]); else err("SCENARIO.md: no 'Control or vassalize N settlements' line under Victory");
    if (y) VICTORY.endYear = Number(y[1]); else err("SCENARIO.md: no 'End date: YEAR' under Victory");
    if (h) EMPIRE.needed = Number(h[1]);                  // a scenario without it has no plain Empire proposal
    // at the end date the highest score wins, not the most settlements (RULES.md, Victory, The score: victory.js)
    if (/At the end date the highest score wins/.test(PROSE)) VICTORY.score = true;
    // a region held whole by one as large as victory would already have won: its coring could never be worth anything
    // (a region with Needs: the number it needs)
    for (const f of FORMABLES) if (w && (f.needs?.count ?? f.settlements.length) >= VICTORY.settlements - 1) err(`Special coring: ${f.name} needs ${f.needs?.count ?? f.settlements.length} settlements; victory is ${VICTORY.settlements}, so it could only be proclaimed as the game is won`);
}
// "## Research" (RULES.md §4, Rivals and the spread of ideas): "Rivals drive research" and "Ideas spread", each a switch
const RESEARCH = {};
if (/[Rr]ivals drive research/.test(PROSE)) RESEARCH.rivals = true;
if (/[Ii]deas spread/.test(PROSE)) RESEARCH.spread = true;
// "Libraries count by the share of your land": a library in every settlement +50%, not +5% for each up to 10 (RULES.md §4)
if (/[Ll]ibraries count by the share of your land/.test(PROSE)) RESEARCH.libraryShare = true;
// "## Society" (RULES.md §2, A commercial economy): "A commercial economy may be adopted", with the countries where it took hold first
const COMMERCE = /A commercial economy may be adopted/.test(PROSE);
// "Trading posts may be founded" (RULES.md §10, Trading posts: src/engine/trade.js)
const TRADE_POSTS = /Trading posts may be founded/.test(PROSE);
// "Uprisings rise by region" (RULES.md §11): a town and those within two roads, 3% of each one's people (src/engine/events.js)
const REGIONAL_UPRISINGS = /Uprisings rise by region/.test(PROSE);

// how the game opens (RULES.md §10), if the scenario says: "### Wars", "### Agreements" and "### Subjects" tables under "## The
// situation in …". Wars list the countries of each side; an agreement between several countries is one between each pair; a
// subject is a country, its overlord and the kind (vassal or protectorate), subjects from the first day. "### Walls" (Settlements,
// Why) lists the settlements that begin walled: the great fortresses of the day, not every town with a wall round it. "### Fleets"
// (Country, Ships, Why) gives a coastal country its own fleet in place of people ÷ 2000 — the sea powers their navies, the rest
// what they really had — and one given more than the formula a navy cap raised in the same proportion (RULES.md §9).
// "### Universities" (Settlements, Why) lists the universities of the day, each with its library — three a country at most (RULES.md §3).
// "### The open ocean" (Zone, Why) under the sea zones: the zones no ship enters before 1492, and then only with carracks (RULES.md §8)
// "### Arms" (Countries, Fight at, Without, Why): peoples who fight at that share until they learn steel, and start without the arms
// named (cavalry, cannons, cogs); "### No immunity" (Countries, Why): the peoples the Great Dying strikes (RULES.md §5, Arms; §11)
// "### Revenue" (Country, Share, Why): a country whose treasury saw only that share of its people's tax (RULES.md §2, Tax)
// "### Where commerce took hold" (Countries, Why) under "## Society": the countries a computer player takes a commercial economy in as
// soon as it may (RULES.md §2, A commercial economy; src/ai/economy.js)
// "### Treasure" (Settlement, Treasure, Silver, From, Why): a town's gold, taken once by force from its lords of the start, and a silver
// mine's yield a year from the year it opened (RULES.md §6, Treasure)
const START = { wars: [], agreements: [] }, WALLS = new Set(), FLEETS = new Map(), UNIVERSITIES = new Set(), OCEAN = new Set(), TREASURE = new Map(), REVENUE = new Map(), ARMS = new Map(), DYING = [], INDIES = new Set(), EDGE = [], COMMERCE_LEANS = new Set(), SEA_BANS = {}, INDIES_FIRST = {}, NOMADS = new Set(), TRIBUTARIES = {}, CONTENT = new Set(), EVENTS = [], INQUISITION = {}, NAMES = {}, ATLANTIC = [], TOLERANT = new Set(), NEVER_SUBJECT = new Set(), CONTENT_UNTIL = {}, CONTENT_FROM = {}, OVERSEAS_FROM = {}, SITE_FOR = [], NO_DEMANDS = {}, OUT_OF_REACH = {}, GROWTH_CEILING = {};
// "A voyage by sea lane reaches **N zones**" in the prose: the map's own reach of a voyage (RULES.md §8, Sea lanes), else 3
const SEA_LANES = Number(/A voyage by sea lane reaches (\d+) zones/.exec(PROSE)?.[1]) || null;
// "Rebels rise as a state after N years" in the prose: the years rebels must hold land to become a country (RULES.md §11), else 5
const RISE_YEARS = Number(/Rebels rise as a state after (\d+) years/.exec(PROSE)?.[1]) || null;
// "The computer keeps its vassals" in the prose: it integrates none (src/ai/economy.js) — a person still may
const KEEP_VASSALS = /The computer keeps its vassals/.test(PROSE);
// "**Tordesillas:** CAS, ARA — POR, PRT" in the prose: two sides that leave each other's colony sites alone while any of their founders is in
// the game (src/ai/util.js, keptFor): World 1440's, the line of 1494
const TORDESILLAS = (() => { const m = /Tordesillas: ([A-Z, ]+) — ([A-Z, ]+)\./.exec(PROSE); return m ? [m[1], m[2]].map((s) => s.split(",").map((x) => x.trim()).filter(Boolean)) : null; })();
// "A subject gained on demand is no neighbour to demand of for N years" in the prose (src/engine/diplomacy.js, demandReach), and "A default
// hands the treasury to the bankers" (src/engine/commands-country.js, defaultOnLoans): World 1440's, after Ming's first day
const DEMAND_BRIDGE_YEARS = Number(/A subject gained on demand is no neighbour to demand of for (\d+) years/.exec(PROSE)?.[1]) || null;
const DEFAULT_SEIZES = /A default hands the treasury to the bankers/.test(PROSE);
{
    const codesIn = (text) => [...new Set([...text.matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]).filter((c) => CN.has(c)))];
    const sub = (heading) => {
        const at = doc.findIndex((l) => l.trim() === `### ${heading}`);
        if (at < 0) return [];
        let i = at + 1;
        while (i < doc.length && !doc[i].startsWith("|")) i++;
        const h = cells(doc[i]);
        const rows = [];
        for (let j = i + 2; j < doc.length && doc[j].startsWith("|"); j++) { const c = cells(doc[j]), r = { _line: j + 1 }; h.forEach((k, n) => { r[k] = c[n] ?? ""; }); rows.push(r); }
        return rows;
    };
    for (const r of sub("Wars")) {
        const attackers = codesIn(r["Attacking side"] ?? ""), defenders = codesIn(r["Defending side"] ?? "");
        if (!attackers.length || !defenders.length) { err(`Wars line ${r._line}: both sides need countries`); continue; }
        START.wars.push({ name: r.War.replace(/\s*\(.*\)\s*$/, ""), attackers, defenders });
    }
    for (const r of sub("Agreements")) {
        const kind = /military alliance/i.test(r.Agreement) ? "military" : /defensive alliance/i.test(r.Agreement) ? "defensive" : /guarantee/i.test(r.Agreement) ? "guarantee" : /non-aggression/i.test(r.Agreement) ? "pact" : null;
        const codes = codesIn(r.Between ?? "");
        if (!kind) { err(`Agreements line ${r._line}: don't know '${r.Agreement}'`); continue; }
        if (codes.length < 2) { err(`Agreements line ${r._line}: needs two countries`); continue; }
        const yearsLeft = /(\d+) years? left/.exec(r.Agreement)?.[1];
        if (kind === "guarantee") START.agreements.push({ kind, a: codes[0], b: codes[1] });          // the guarantor, then the guaranteed
        else for (let i = 0; i < codes.length; i++) for (let j = i + 1; j < codes.length; j++) START.agreements.push({ kind, a: codes[i], b: codes[j], ...(yearsLeft ? { yearsLeft: Number(yearsLeft) } : {}) });
    }
    const subjects = [];
    for (const r of sub("Subjects")) {
        const [subject] = codesIn(r.Subject ?? ""), [overlord] = codesIn(r.Overlord ?? ""), kind = (r.Kind ?? "").toLowerCase();
        if (!subject || !overlord || subject === overlord) { err(`Subjects line ${r._line}: needs a subject and its overlord, by code`); continue; }
        if (!["vassal", "protectorate"].includes(kind)) { err(`Subjects line ${r._line}: the kind is vassal or protectorate, not '${r.Kind}'`); continue; }
        if (subjects.some((x) => x.subject === subject)) err(`Subjects line ${r._line}: ${subject} has two overlords`);
        if (START.wars.some((w) => (w.attackers.includes(subject) && w.defenders.includes(overlord)) || (w.attackers.includes(overlord) && w.defenders.includes(subject)))) err(`Subjects line ${r._line}: ${subject} and ${overlord} are at war at the start`);
        subjects.push({ subject, overlord, kind });
    }
    for (const x of subjects) if (subjects.some((y) => y.subject === x.overlord && y.overlord === x.subject)) err(`Subjects: ${x.subject} and ${x.overlord} are each other's subjects`);
    if (subjects.length) START.subjects = subjects;
    // the Empire's crown (SCENARIO.md, The Holy Roman Empire): "At the start the Emperor is **CODE …**" and a "### The electors"
    // table (Vote, Settlement, Holder at start) — the votes, each cast by whoever holds its settlement but an archbishop's, by its see
    // alone (src/engine/empire.js)
    const electors = sub("The electors");
    if (electors.length) {
        EMPIRE.electors = [];
        for (const r of electors) {
            const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]);
            if (!S.has(id)) { err(`The electors line ${r._line}: '${r.Settlement}' is no settlement number`); continue; }
            if (!S.get(id).hre) err(`The electors line ${r._line}: ${id} is not in the Empire`);
            if (EMPIRE.electors.some((e) => e.settlement === id)) err(`The electors line ${r._line}: ${id} casts two votes`);
            // an archbishop's vote is the church's: cast only by its see, the country holding its settlement at the start (src/engine/
            // empire.js); the Archbishop of Mainz is the arch-chancellor, who may propose the estates' reforms
            const church = /^Archbishop\b/.test(r.Vote ?? "");
            EMPIRE.electors.push({ vote: r.Vote, settlement: id, ...(church ? { church: true, see: S.get(id).country } : {}), ...(church && /Mainz/.test(r.Vote) ? { chancellor: true } : {}) });
        }
        const emperor = /At the start the Emperor is ([A-Z]{2,4})\b/.exec(PROSE)?.[1];
        if (!emperor || !CN.has(emperor)) err("The Holy Roman Empire: no 'At the start the Emperor is CODE' naming a country");
        else if (![...S.values()].some((x) => x.country === emperor && x.hre)) err(`The Holy Roman Empire: the Emperor ${emperor} holds no settlement in the Empire`);
        else EMPIRE.emperor = emperor;
        // the free cities that pay the Emperor their dues: "Every free city — CODE, CODE … and CODE — pays"
        const cities = /every free city — ([^—]+) — pays/i.exec(PROSE)?.[1];
        EMPIRE.freeCities = cities ? [...new Set([...cities.matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]))].sort() : [];
        for (const c of EMPIRE.freeCities) if (!CN.has(c)) err(`The Holy Roman Empire: no free city ${c}`);
    }
    for (const r of sub("Treasure")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]);
        if (!S.has(id)) { err(`Treasure line ${r._line}: '${r.Settlement}' is no settlement number`); continue; }
        const num = (t) => (t && t !== "—" ? Number(t.replace(/,/g, "")) : 0), treasure = num(r.Treasure), silver = num(r.Silver), from = num(r.From);
        if (![treasure, silver, from].every(Number.isFinite) || (!treasure && !silver)) { err(`Treasure line ${r._line}: a treasure or a silver yield, in whole numbers`); continue; }
        if (silver && !from) err(`Treasure line ${r._line}: a silver mine needs the year it opened`);
        TREASURE.set(id, { ...(treasure ? { treasure } : {}), ...(silver ? { silver, silverFrom: from } : {}) });
    }
    // "### Spices" (Settlement, Spice, Money, Why): a port whose spice trade pays its holder — or whoever blockades it — a sum a year
    // (RULES.md §6, Spices); twice that to a country that sails for the Indies
    for (const r of sub("Spices")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]), money = Number((r.Money ?? "").replace(/,/g, "")), kind = (r.Spice ?? "").trim().toLowerCase();
        if (!S.has(id)) { err(`Spices line ${r._line}: '${r.Settlement}' is no settlement number`); continue; }
        if (!S.get(id).port) err(`Spices line ${r._line}: ${S.get(id).name} is no port: a spice port must be one, to be blockaded`);
        if (!(money > 0)) { err(`Spices line ${r._line}: a yearly sum, in whole numbers, not '${r.Money}'`); continue; }
        TREASURE.set(id, { ...(TREASURE.get(id) ?? {}), spice: money, spiceKind: kind || "spices" });
    }
    // "### Colony sites" (Site, Not before, Founded, For, Why): the year from which each colony site may be founded (RULES.md §2, Colonies);
    // and where For names who founded it in history — countries of 1440 or of its events (checked below) — the year they did, till which
    // the computer of any other country leaves it to them (src/ai/util.js, keptFor)
    for (const r of sub("Colony sites")) {
        const id = Number(/^\d+/.exec(r.Site ?? "")?.[0]), from = Number(r["Not before"]);
        if (!S.has(id) || !S.get(id).site) { err(`Colony sites line ${r._line}: '${r.Site}' is no colony site`); continue; }
        if (!Number.isInteger(from)) { err(`Colony sites line ${r._line}: Not before must be a year, not '${r["Not before"]}'`); continue; }
        const codes = [...(r.For ?? "").matchAll(/\b([A-Z]{3})\b/g)].map((m) => m[1]), founded = Number(r.Founded);
        if (codes.length && !Number.isInteger(founded)) { err(`Colony sites line ${r._line}: Founded must be a year, not '${r.Founded}'`); continue; }
        if (codes.length) SITE_FOR.push({ line: r._line, codes });
        TREASURE.set(id, { ...(TREASURE.get(id) ?? {}), siteFrom: from, ...(codes.length ? { siteFor: codes, siteFounded: founded } : {}) });
    }
    // "### Cores" (Settlement, Cores, Held since, Why): a settlement whose cores at the start are not only its owner's — a conquest not
    // yet made core (Rouen, England's since 1419, France's core alone), or one core for two (RULES.md §2, Conquest); and since when its
    // owner has held it, for its compliance
    for (const r of sub("Cores")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]), cores = codesIn(r.Cores ?? ""), since = Number(r["Held since"]);
        if (!S.has(id) || S.get(id).site) { err(`Cores line ${r._line}: '${r.Settlement}' is no town`); continue; }
        if (!cores.length) { err(`Cores line ${r._line}: no country among its cores`); continue; }
        if (!Number.isInteger(since) || since > 1440) { err(`Cores line ${r._line}: Held since must be a year before the start, not '${r["Held since"]}'`); continue; }
        TREASURE.set(id, { ...(TREASURE.get(id) ?? {}), cores, heldFrom: since });
    }
    // "### Plantations" (Settlement, Crop, Money, From, Why): a town whose sugar or tobacco pays its holder a sum a year from the year given —
    // only a holder that sails for the Indies or has a commercial economy, who runs plantations for Europe's markets (RULES.md §6, Plantations)
    for (const r of sub("Plantations")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]), money = Number((r.Money ?? "").replace(/,/g, "")), from = Number(r.From), crop = (r.Crop ?? "").trim().toLowerCase();
        if (!S.has(id)) { err(`Plantations line ${r._line}: '${r.Settlement}' is no settlement number`); continue; }
        if (!(money > 0) || !Number.isInteger(from) || !crop) { err(`Plantations line ${r._line}: a crop, a yearly sum and the year it begins`); continue; }
        TREASURE.set(id, { ...(TREASURE.get(id) ?? {}), crop, cropMoney: money, cropFrom: from });
    }
    // "### Furs" (Settlement, Money, Why): a town — or a colony site, once founded — whose furs pay its holder a sum a year (RULES.md §6, Furs)
    for (const r of sub("Furs")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]), money = Number((r.Money ?? "").replace(/,/g, ""));
        if (!S.has(id)) { err(`Furs line ${r._line}: '${r.Settlement}' is no settlement number`); continue; }
        if (!(money > 0)) { err(`Furs line ${r._line}: a yearly sum, in whole numbers, not '${r.Money}'`); continue; }
        TREASURE.set(id, { ...(TREASURE.get(id) ?? {}), fur: money });
    }
    // "### Tributaries" (Country, Tributaries, Why): the countries a country's computer never declares war on, nor joins a war against
    // (src/ai/diplomacy.js, bound) — Ming's tribute system, which after Vietnam (1427) it never turned on
    for (const r of sub("Tributaries")) {
        const code = codesIn(r.Country ?? "")[0], under = codesIn(r.Tributaries ?? "").filter((c) => c !== code);
        if (!code) { err(`Tributaries line ${r._line}: no country`); continue; }
        if (!under.length) { err(`Tributaries line ${r._line}: no tributary`); continue; }
        if (TRIBUTARIES[code]) err(`Tributaries: ${code} is listed twice`);
        TRIBUTARIES[code] = [...new Set(under)].sort();
    }
    // "### Events" (Event, Year, Country, Happens, If, Relief, Why): what history did on a date, if the game looks like it then (RULES.md
    // §11, History; src/engine/history.js). Happens: "rising in 147, 199: 25% as Shun, band Li Zicheng's rebels" · "strengthen: 8000 men,
    // 100000 money, cores 164, renamed Later Jin" · "war on MNG" or "war on the holder of 269" · "state in 116, 120: 25% as Safavid Persia
    // (SAF, #2f877f), Shia" · "split: 286 as Ahmadnagar Sultanate (AHM, #a8b860); 287, 262 as …[, truces][, for good]" · "inherited by AUS" · "cede 26 to FRA" (or "… for good": its own core goes) ·
    // "notice". Country:
    // a code, or "the holder of 116". If: clauses joined by "or" — "fewer towns", "debt", "JIA holds its towns", "OTT holds HUN's towns",
    // "weaker than OTT", "stronger than MAM" — or "—" for always. Relief: "yes" or "no" (it cannot be bought off)
    {
        const idList = (t) => t.split(",").flatMap((x) => { const m = /^\s*(\d+)\s*(?:[–-]\s*(\d+))?\s*$/.exec(x); if (!m) return [NaN]; const a = Number(m[1]), b = Number(m[2] ?? m[1]); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
        const made = new Set();                       // the countries events make, which later events may name
        const known = (c) => CN.has(c) || made.has(c);
        const stateOf = (text, at) => {               // "Safavid Persia (SAF, #2f877f)" → { name, code, colour }
            const m = /^(.+?) \(([A-Z]{3}), (#[0-9a-f]{6})\)$/.exec(text.trim());
            if (!m) { err(`${at}: '${text}' is not like "Safavid Persia (SAF, #2f877f)"`); return null; }
            if (known(m[2])) err(`${at}: ${m[2]} is a country already`);
            made.add(m[2]);
            return { name: m[1], code: m[2], colour: m[3] };
        };
        const slugOf = (n) => n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        for (const r of sub("Events")) {
            const at = `Events line ${r._line}`, name = (r.Event ?? "").replace(/\*\*/g, "").trim(), year = Number(r.Year), what = (r.Happens ?? "").trim();
            const holder = /^the holder of (\d+)$/.exec((r.Country ?? "").trim()), code = holder ? null : /\b([A-Z]{2,4})\b/.exec(r.Country ?? "")?.[1];
            if (!name) { err(`${at}: no name`); continue; }
            if (!(year > 1440 && year <= 1700)) { err(`${at}: the year is '${r.Year}'`); continue; }
            if (holder ? !S.has(Number(holder[1])) : !code || !known(code)) { err(`${at}: no country '${r.Country}'`); continue; }
            const ev = { id: slugOf(name), name, year, ...(holder ? { holderOf: Number(holder[1]) } : { country: code }) };
            let m;
            if ((m = /^rising in ([\d,\s–-]+): (\d+)%(?: as ([^,]+?))?(?:, band (.+))?$/.exec(what))) {
                Object.assign(ev, { kind: "rising", towns: idList(m[1]), share: Number(m[2]) / 100, ...(m[3] ? { as: m[3].trim() } : {}), ...(m[4] ? { band: m[4].trim() } : {}) });
                for (const id of ev.towns) if (!S.has(id) || S.get(id).site) err(`${at}: no town ${id}`);
            } else if ((m = /^strengthen: (.+)$/.exec(what))) {
                ev.kind = "strengthen";
                for (const part of m[1].split(/,\s*(?=\d+ men|\d+ money|cores|renamed)/)) {
                    let p;
                    if ((p = /^(\d+) men$/.exec(part.trim()))) ev.men = Number(p[1]);
                    // "40000 men at 196": raised in that town if the country holds it then, else in its capital
                    else if ((p = /^(\d+) men at (\d+)$/.exec(part.trim()))) { ev.men = Number(p[1]); ev.at = Number(p[2]); if (!S.has(ev.at)) err(`${at}: no town ${p[2]}`); }
                    else if ((p = /^(\d+) money$/.exec(part.trim()))) ev.money = Number(p[1]);
                    else if ((p = /^cores (.+)$/.exec(part.trim()))) { ev.cores = idList(p[1]); for (const id of ev.cores) if (!S.has(id)) err(`${at}: no town ${id}`); }
                    else if ((p = /^renamed (.+)$/.exec(part.trim()))) ev.rename = p[1].trim();
                    else err(`${at}: '${part}' is none of "N men", "N money", "cores …", "renamed …"`);
                }
            } else if ((m = /^war on the holder of (\d+)(, to the end)?$/.exec(what))) {
                Object.assign(ev, { kind: "war", targetHolderOf: Number(m[1]), ...(m[2] ? { toEnd: true } : {}) });
                if (!S.has(ev.targetHolderOf)) err(`${at}: no town ${m[1]}`);
            } else if ((m = /^war on ([A-Z]{2,4})(, to the end)?$/.exec(what))) {
                // "to the end": the declarer's computer makes no peace in it (RULES.md §11, History — Cortés, Pizarro)
                Object.assign(ev, { kind: "war", target: m[1], ...(m[2] ? { toEnd: true } : {}) });
                if (!known(m[1])) err(`${at}: no country ${m[1]}`);
            } else if ((m = /^state in ([\d,\s–-]+): (\d+)% as (.+?\))((?:, [^,]+)*)$/.exec(what))) {
                // after the name: a faith, and what else it has — "commerce", "indies", "30 ships", "navy ×2"
                const s = stateOf(m[3], at);
                Object.assign(ev, { kind: "state", towns: idList(m[1]), share: Number(m[2]) / 100, ...(s ? { as: s.name, code: s.code, colour: s.colour } : {}) });
                for (const extra of m[4].split(",").map((x) => x.trim()).filter(Boolean)) {
                    let p;
                    if (RELIGIONS.includes(extra.toLowerCase())) ev.faith = extra.toLowerCase();
                    else if (extra === "commerce") ev.commerce = true;
                    else if (extra === "indies") ev.indies = true;
                    else if (extra === "walls") ev.walls = true;
                    else if (extra === "fortress") ev.fortress = true;
                    else if (extra === "truces") ev.truces = true;
                    else if ((p = /^guarded by ([A-Z]{3})$/.exec(extra))) { ev.guard = p[1]; if (!CN.has(p[1])) err(`${at}: no country ${p[1]}`); }
                    else if ((p = /^(\d+) ships$/.exec(extra))) ev.ships = Number(p[1]);
                    else if ((p = /^navy ×(\d+(?:\.\d+)?)$/.exec(extra))) ev.navy = Number(p[1]);
                    // the colonies a country founded that the event's country holds then, wherever they are (the Dutch Revolt: Burgundy's)
                    else if ((p = /^with the colonies ([A-Z]{3}) founded$/.exec(extra))) { ev.colonies = [...(ev.colonies ?? []), p[1]]; if (!CN.has(p[1])) err(`${at}: no country ${p[1]}`); }
                    else err(`${at}: '${extra}' is none of a faith, "commerce", "indies", "walls", "fortress", "truces", "guarded by CODE", "N ships", "navy ×N", "with the colonies CODE founded"`);
                }
                // (a colony site may be named: it is a town of the new state if founded by then and held by the event's country — history.js)
                for (const id of ev.towns) if (!S.has(id)) err(`${at}: no town ${id}`);
            } else if ((m = /^split: (.+?)((?:, (?:truces|for good))*)$/.exec(what))) {
                ev.kind = "split";
                if (m[2].includes("truces")) ev.truces = true;       // ten years' truce for each with its neighbours, the country it split from too
                if (m[2].includes("for good")) ev.forGood = true;    // the country's claim given up: no core left for a war to take them back
                ev.groups = m[1].split(";").map((g) => { const p = /^\s*([\d,\s–-]+?) as (.+)$/.exec(g); if (!p) { err(`${at}: '${g}' is not like "287, 262 as Golconda Sultanate (GLK, #7fa0c8)"`); return null; } const s = stateOf(p[2], at); return s ? { towns: idList(p[1]), ...s } : null; }).filter(Boolean);
                for (const id of ev.groups.flatMap((g) => g.towns)) if (!S.has(id) || S.get(id).site) err(`${at}: no town ${id}`);
            } else if ((m = /^cede ([\d,\s–-]+?) to ([A-Z]{2,4})( for good)?$/.exec(what))) {
                Object.assign(ev, { kind: "cede", towns: idList(m[1]), to: m[2] });
                if (m[3]) ev.forGood = true;                         // its claim given up too: no core left for a war to take them back
                if (!known(m[2])) err(`${at}: no country ${m[2]}`);
                for (const id of ev.towns) if (!S.has(id) || S.get(id).site) err(`${at}: no town ${id}`);
            } else if ((m = /^inherited by ([A-Z]{2,4})$/.exec(what))) {
                Object.assign(ev, { kind: "inherit", by: m[1] });
                if (!known(m[1])) err(`${at}: no country ${m[1]}`);
            } else if (what === "notice") ev.kind = "notice";
            else { err(`${at}: Happens '${what}' is no rising, strengthen, war, state, split, inheritance, cession or notice`); continue; }
            const test = [];
            // "for a person: …" — the test only where a person plays the country; a computer's always meets it (src/engine/history.js)
            const forPeople = /^for a person:\s*/i.test((r.If ?? "").trim());
            if (forPeople) { ev.forPeople = true; r.If = r.If.trim().replace(/^for a person:\s*/i, ""); }
            for (const clause of (r.If ?? "—").trim() === "—" ? [] : r.If.split(/\s+or\s+/)) {
                let p;
                if (/^fewer towns$/.test(clause.trim())) test.push({ kind: "fewer" });
                else if (/^debt$/.test(clause.trim())) test.push({ kind: "debt" });
                else if ((p = /^([A-Z]{2,4}) holds its towns$/.exec(clause.trim()))) test.push({ kind: "holds", by: p[1] });
                else if ((p = /^([A-Z]{2,4}) holds ([A-Z]{2,4})'s towns$/.exec(clause.trim()))) test.push({ kind: "holds", by: p[1], of: p[2] });
                else if ((p = /^weaker than ([A-Z]{2,4})$/.exec(clause.trim()))) test.push({ kind: "weaker", than: p[1] });
                else if ((p = /^stronger than ([A-Z]{2,4})$/.exec(clause.trim()))) test.push({ kind: "stronger", than: p[1] });
                else if (RELIGIONS.includes(clause.trim().toLowerCase())) test.push({ kind: "faith", faith: clause.trim().toLowerCase() });
                else if ((p = /^at war with ([A-Z]{2,4})$/.exec(clause.trim()))) test.push({ kind: "war", with: p[1] });
                else if ((p = /^([A-Z]{2,4}) lost (\d+)$/.exec(clause.trim()))) { test.push({ kind: "lost", who: p[1], town: Number(p[2]) }); if (!S.has(Number(p[2]))) err(`${at}: no town ${p[2]}`); }
                else err(`${at}: If '${clause}' is none of "fewer towns", "debt", "CODE holds its towns", "CODE holds CODE's towns", "weaker than CODE", "stronger than CODE", a faith, "at war with CODE", "CODE lost N"`);
            }
            if (test.length) ev.test = test;
            if (/^no$/i.test((r.Relief ?? "").trim())) ev.noRelief = true;
            if (r.Why) ev.why = r.Why.trim();
            if (EVENTS.some((e) => e.id === ev.id)) err(`${at}: two events named ${name}`);
            EVENTS.push(ev);
        }
    }
    // (a colony site's founders, For: a country of 1440's or one an event makes — the Dutch Republic, the restored Portugal)
    for (const x of SITE_FOR) for (const c of x.codes) if (!CN.has(c) && !EVENTS.some((e) => e.code === c)) err(`Colony sites line ${x.line}: no country ${c}`);
    // "### The Inquisition" (Country, From, Why): the countries that may set the Inquisition on a town of theirs of another faith, from the
    // year given (RULES.md §2, Converting; src/engine/missions.js)
    for (const r of sub("The Inquisition")) {
        const code = codesIn(r.Country ?? "")[0], from = Number(r.From);
        if (!code) { err(`The Inquisition line ${r._line}: no country`); continue; }
        if (!(from >= 1440 && from <= 1700)) { err(`The Inquisition line ${r._line}: the year is '${r.From}'`); continue; }
        INQUISITION[code] = from;
    }
    // "### Never subjects" (Country, Why): countries that never become another's subject, by demand or peace (src/engine/diplomacy.js,
    // neverSubject) — a country of the scenario or one its events make (a new state, or one of a split's)
    for (const r of sub("Never subjects")) {
        const code = /\b([A-Z]{3})\b/.exec(r.Country ?? "")?.[1];
        if (!code || !(CN.has(code) || EVENTS.some((e) => e.code === code || e.groups?.some((g) => g.code === code)))) { err(`Never subjects line ${r._line}: no country`); continue; }
        NEVER_SUBJECT.add(code);
    }
    // "### Tolerance" (Country, Why): the countries whose people of another faith rise half as often (src/engine/religion.js, faithUnrest)
    for (const r of sub("Tolerance")) {
        const code = codesIn(r.Country ?? "")[0];
        if (!code) { err(`Tolerance line ${r._line}: no country`); continue; }
        TOLERANT.add(code);
    }
    // "### The Atlantic trade" (Settlement, Why): the towns of West and Central Africa the slave trade took people from (RULES.md §6,
    // The Atlantic trade; src/engine/atlantic.js)
    for (const r of sub("The Atlantic trade")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]);
        if (!S.has(id) || S.get(id).site) { err(`The Atlantic trade line ${r._line}: '${r.Settlement}' is no town`); continue; }
        ATLANTIC.push(id);
    }
    // "### Names" (Settlement, Holders, Name, From, Why): a town's name under the countries given — Constantinople as Istanbul under the
    // Ottomans, Tenochtitlan as Mexico under Castile — from the year given, if one is (src/engine/text.js, settlementName). A holder may be a
    // country of the scenario or one its events make; the first line that fits wins
    const madeCodes = new Set(EVENTS.map((e) => e.code).filter(Boolean));
    for (const r of sub("Names")) {
        const id = Number(/^\d+/.exec(r.Settlement ?? "")?.[0]), name = (r.Name ?? "").trim(), from = (r.From ?? "").trim();
        const holders = [...new Set([...(r.Holders ?? "").matchAll(/\b([A-Z]{3})\b/g)].map((m) => m[1]))];
        if (!S.has(id)) { err(`Names line ${r._line}: '${r.Settlement}' is no settlement number`); continue; }
        const unknown = holders.filter((c) => !CN.has(c) && !madeCodes.has(c));
        if (!holders.length || unknown.length) { err(`Names line ${r._line}: no holder, or one that is no country: ${unknown.join(", ") || r.Holders}`); continue; }
        if (!name) { err(`Names line ${r._line}: no name`); continue; }
        if (from && !(Number(from) >= 1440 && Number(from) <= 1700)) { err(`Names line ${r._line}: the year is '${from}'`); continue; }
        (NAMES[id] ??= []).push({ holders: holders.sort(), name, ...(from ? { from: Number(from) } : {}) });
    }
    // "### No wars of choice" (Countries, Why): countries whose computer declares no war but to take back its own core towns, and makes
    // peace for its cores and money, not land (src/ai/util.js, content) — Ming after Tumu
    // — till the year in Until, where there is one (Castile's civil wars, till 1474)
    for (const r of sub("No wars of choice")) {
        const codes = codesIn(r.Countries ?? ""), until = Number((r.Until ?? "").trim()) || null, from = Number((r.From ?? "").trim()) || null;
        if (!codes.length) err(`No wars of choice line ${r._line}: no country`);
        for (const c of codes) { CONTENT.add(c); if (until) CONTENT_UNTIL[c] = until; if (from) CONTENT_FROM[c] = from; }
    }
    // "### No demands" (Countries, Until, Why): a computer that asks no neighbour to become its subject before the year (src/ai/util.js,
    // demandsYet); "### Out of reach" (Country, Towns, Why): towns a computer never wants (util.js, barred) — World 1440's Spain and Amsterdam
    for (const r of sub("No demands")) {
        const codes = codesIn(r.Countries ?? ""), until = Number((r.Until ?? "").trim());
        if (!codes.length || !(until >= 1440 && until <= 1700)) { err(`No demands line ${r._line}: countries and a year`); continue; }
        for (const c of codes) NO_DEMANDS[c] = until;
    }
    for (const r of sub("Out of reach")) {
        const code = codesIn(r.Country ?? "")[0], ids = [...(r.Towns ?? "").matchAll(/\d+/g)].map((m) => Number(m[0]));
        if (!code || !ids.length) { err(`Out of reach line ${r._line}: a country and towns`); continue; }
        for (const id of ids) if (!S.has(id)) err(`Out of reach line ${r._line}: no town ${id}`);
        OUT_OF_REACH[code] = [...(OUT_OF_REACH[code] ?? []), ...ids];
    }
    // "### First to the Indies" (Country, From, Why), with "Every other country that sails for the Indies: from YEAR": when the computer
    // of each goes after the spice ports (src/ai/util.js, spicePortsFor)
    for (const r of sub("First to the Indies")) {
        const code = codesIn(r.Country ?? "")[0], from = Number(r.From);
        if (!code || !(from >= 1440 && from <= 1700)) { err(`First to the Indies line ${r._line}: a country and a year`); continue; }
        (INDIES_FIRST.countries ??= {})[code] = from;
    }
    {
        const rest = /Every other country that sails for the Indies:\*?\*? from (\d{4})/.exec(PROSE);
        if (INDIES_FIRST.countries && !rest) err("First to the Indies: no 'Every other country that sails for the Indies: from YEAR' line");
        if (rest) INDIES_FIRST.rest = Number(rest[1]);
    }
    // "### Across the ocean" (Country, From, Why), with "Every other country: from YEAR": the year the computer of each first goes to war
    // with a country across the open ocean (src/ai/diplomacy.js, overseasOf) — Castile from 1492, England from 1585
    for (const r of sub("Across the ocean")) {
        // (a country of the scenario, or one its events make: the Dutch Republic)
        const made = /\b([A-Z]{3})\b/.exec(r.Country ?? "")?.[1];
        const code = codesIn(r.Country ?? "")[0] ?? (made && EVENTS.some((e) => e.code === made) ? made : undefined), from = Number(r.From);
        if (!code || !(from >= 1440 && from <= 1700)) { err(`Across the ocean line ${r._line}: a country and a year`); continue; }
        (OVERSEAS_FROM.countries ??= {})[code] = from;
    }
    {
        const rest = /Every other country across the ocean:\*?\*? from (\d{4})/.exec(PROSE);
        if (OVERSEAS_FROM.countries && !rest) err("Across the ocean: no 'Every other country across the ocean: from YEAR' line");
        if (rest) OVERSEAS_FROM.rest = Number(rest[1]);
    }
    // "### Across the map's edge" (Right edge, Left edge, Why) under the sea zones: zones on the map's right edge next to zones on its left, the
    // Pacific one sea across the seam of a world map (TODO.md #63) — the map then wraps round on screen (public/js/mapview.js)
    for (const r of sub("Across the map's edge")) {
        const a = ZONES.find((z) => z.name === r["Right edge"]), b = ZONES.find((z) => z.name === r["Left edge"]);
        if (!a || !b || a === b) { err(`Across the map's edge line ${r._line}: two sea zones of the table, not '${r["Right edge"]}', '${r["Left edge"]}'`); continue; }
        EDGE.push([a, b]);
    }
    for (const r of sub("The open ocean")) {
        const z = ZONES.find((x) => x.name === r.Zone);
        if (!z) err(`The open ocean line ${r._line}: no sea zone '${r.Zone}'`);
        else if (OCEAN.has(z.name)) err(`The open ocean line ${r._line}: ${z.name} is listed twice`);
        else OCEAN.add(z.name);
    }
    // "**Sail for the Indies:** CODE, CODE…" under The open ocean: the countries whose computer looks for wars across it (TODO.md #43);
    // without the line, every one with a port on it does
    const indies = doc.find((l) => /^\*\*Sail for the Indies:\*\*/.test(l));
    for (const code of indies ? [...indies.matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]) : []) {
        if (!CN.has(code)) err(`The open ocean: no country ${code} to sail for the Indies`);
        else INDIES.add(code);
    }
    if (INDIES.size && !OCEAN.size) err("The open ocean: countries sail for the Indies, but no sea zone is the open ocean");
    for (const r of sub("Fleets")) {
        const code = codesIn(r.Country ?? "")[0], ships = Number(r.Ships);
        if (!code) { err(`Fleets line ${r._line}: no country`); continue; }
        if (!Number.isInteger(ships) || ships < 0) { err(`Fleets line ${r._line}: ${code}'s ships are a whole number, not '${r.Ships}'`); continue; }
        if (FLEETS.has(code)) err(`Fleets line ${r._line}: ${code} is listed twice`);
        FLEETS.set(code, ships);
    }
    for (const r of sub("Arms")) {
        const codes = codesIn(r.Countries ?? ""), at = Number(r["Fight at"]);
        const without = (r.Without ?? "").split(",").map((x) => x.trim()).filter((x) => x && x !== "—");
        if (!codes.length) { err(`Arms line ${r._line}: no countries`); continue; }
        if (!(at > 0 && at <= 1)) { err(`Arms line ${r._line}: they fight at a share over 0 and at most 1, not '${r["Fight at"]}'`); continue; }
        for (const w of without) if (!["swords", "pikes", "cavalry", "cannons", "cogs"].includes(w)) err(`Arms line ${r._line}: '${w}' is none of swords, pikes, cavalry, cannons, cogs`);
        for (const c of codes) { if (ARMS.has(c)) err(`Arms line ${r._line}: ${c} is listed twice`); ARMS.set(c, { arms: at, without }); }
    }
    // "### No immunity" (Region, Countries, First two years, Then, Spreads from, Why): each region's peoples, the shares of their people
    // they lose each year, and the regions whose epidemic reaches them after so many years — "Mexico (5), the Caribbean (3)" (RULES.md §11)
    const share = (t) => { const m = /^(\d+(?:\.\d+)?)%$/.exec((t ?? "").trim()); return m ? Number(m[1]) / 100 : NaN; };
    for (const r of sub("No immunity")) {
        const name = (r.Region ?? "").trim(), peoples = codesIn(r.Countries ?? ""), first = share(r["First two years"]), then = share(r.Then);
        if (!name || !peoples.length || !(first > 0 && first < 1) || !(then > 0 && then < 1)) { err(`No immunity line ${r._line}: a region, its countries, and shares a year like 15% and 3%`); continue; }
        const spread = (r["Spreads from"] ?? "").trim();
        const from = spread && spread !== "—" ? spread.split(",").map((t) => /^(.+?)\s*\((\d+)\)$/.exec(t.trim())).map((m, i) => (m ? { region: m[1].trim(), years: Number(m[2]) } : (err(`No immunity line ${r._line}: '${spread.split(",")[i].trim()}' is not like "Mexico (5)"`), null))).filter(Boolean) : [];
        DYING.push({ name, peoples, first, then, from });
    }
    for (const g of DYING) for (const f of g.from) if (!DYING.some((x) => x.name === f.region)) err(`No immunity: ${g.name} spreads from '${f.region}', no region of the table`);
    if (new Set(DYING.map((g) => g.name)).size !== DYING.length) err("No immunity: two regions have the same name");
    const dyingAll = DYING.flatMap((g) => g.peoples);
    if (new Set(dyingAll).size !== dyingAll.length) err("No immunity: a country is listed twice");
    // "### Nomads" (Countries, Why): the peoples of the herds (RULES.md §2, Nomads; nomads.js)
    for (const r of sub("Nomads")) {
        const codes = codesIn(r.Countries ?? "");
        if (!codes.length) err(`Nomads line ${r._line}: no country`);
        for (const code of codes) { if (NOMADS.has(code)) err(`Nomads: ${code} is listed twice`); NOMADS.add(code); }
    }
    for (const r of sub("Revenue")) {
        const code = codesIn(r.Country ?? "")[0], share = Number(r.Share);
        if (!code) { err(`Revenue line ${r._line}: no country`); continue; }
        if (!(share > 0 && share < 1)) { err(`Revenue line ${r._line}: ${code}'s share is between 0 and 1, not '${r.Share}'`); continue; }
        if (REVENUE.has(code)) err(`Revenue line ${r._line}: ${code} is listed twice`);
        REVENUE.set(code, share);
    }
    // "### Growth" (Towns, Ceiling, Why): how far a town's people grow, as a multiple of its people of the start — one row for inland
    // towns, one for those on a river or the coast — and, if the scenario says, colonies' own number of people ("5,000 people") and the
    // towns the Great Dying strikes ("what the epidemic leaves") (RULES.md §2, Pop growth; economy.js, growthCeiling): World 1440's
    for (const r of sub("Growth")) {
        const towns = (r.Towns ?? "").trim().toLowerCase(), ceiling = (r.Ceiling ?? "").trim();
        if (towns.startsWith("colon")) {
            const n = Number(ceiling.replace(/ people$/, "").replace(/,/g, ""));
            if (!(n >= 1000 && n <= 100000)) err(`Growth line ${r._line}: colonies' ceiling is a number of people, not '${r.Ceiling}'`);
            else GROWTH_CEILING.colony = n;
            continue;
        }
        if (towns.startsWith("struck")) {
            if (ceiling !== "what the epidemic leaves") err(`Growth line ${r._line}: the struck towns' ceiling is "what the epidemic leaves"`);
            else GROWTH_CEILING.dying = true;
            continue;
        }
        // a region of its own ("In India: 252–308"): its towns' multiple, inland or not
        const region = /^in (.+?):\s*([\d,\s–-]+)$/i.exec((r.Towns ?? "").trim());
        if (region) {
            const times = Number(ceiling), list = region[2].split(",").flatMap((x) => { const m = /^\s*(\d+)\s*(?:[–-]\s*(\d+))?\s*$/.exec(x); if (!m) return [NaN]; const a = Number(m[1]), b = Number(m[2] ?? m[1]); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
            const known = new Set(S.keys()), taken = new Set((GROWTH_CEILING.regions ?? []).flatMap((x) => x.towns));
            if (!(times > 1 && times <= 20)) err(`Growth line ${r._line}: the ceiling is a multiple over 1, not '${r.Ceiling}'`);
            else if (list.some((id) => !known.has(id))) err(`Growth line ${r._line}: '${region[2]}' names a town the map has not`);
            else if (list.some((id) => taken.has(id))) err(`Growth line ${r._line}: a town of ${region[1]} is in another region's row already`);
            else (GROWTH_CEILING.regions ??= []).push({ name: region[1], towns: list, times });
            continue;
        }
        const key = towns.startsWith("inland") ? "inland" : towns.startsWith("on a river") ? "water" : null, times = Number(ceiling);
        if (!key) { err(`Growth line ${r._line}: the towns are "Inland", "On a river or the coast", "In <a region>: <towns>", "Colonies" or "Struck by the Great Dying", not '${r.Towns}'`); continue; }
        if (!(times > 1 && times <= 20)) { err(`Growth line ${r._line}: the ceiling is a multiple over 1, not '${r.Ceiling}'`); continue; }
        GROWTH_CEILING[key] = times;
    }
    if (Object.keys(GROWTH_CEILING).length && !(GROWTH_CEILING.inland && GROWTH_CEILING.water)) err(`Growth: both rows, inland and on a river or the coast`);
    // "### Gunpowder" (Countries, Why) under Research: the countries that may research arquebuses and muskets on their own; every other
    // learns each once a contact of its has it (RULES.md §4; research.js, gunClosed)
    for (const r of sub("Gunpowder")) {
        const codes = codesIn(r.Countries ?? "");
        if (!codes.length) { err(`Gunpowder line ${r._line}: no country`); continue; }
        (RESEARCH.gunpowder ??= { home: [], techs: ["arquebuses", "muskets"] }).home.push(...codes);
    }
    if (RESEARCH.gunpowder) RESEARCH.gunpowder.home = [...new Set(RESEARCH.gunpowder.home)].sort();
    // "### Not before" (Technology, From, Why) under Research: the year from which a technology may be researched (RULES.md §4)
    for (const r of sub("Not before")) {
        const tech = /\b([a-zA-Z]+)\b/.exec(r.Technology ?? "")?.[1], from = Number(r.From);
        if (!TECHS[tech]) { err(`Not before line ${r._line}: no technology '${r.Technology}' (${Object.keys(TECHS).join(", ")})`); continue; }
        if (!(from >= 1440 && from <= 1700)) { err(`Not before line ${r._line}: ${tech}'s year is '${r.From}'`); continue; }
        (RESEARCH.from ??= {})[tech] = from;
    }
    // "### Technologies of its own" (Technology, Why) under Research: the scenario's own technologies, in its games' tree beside the regular
    // ones (costs.js, TECHS: own; research.js, techsFor)
    for (const r of sub("Technologies of its own")) {
        const tech = /\b([a-zA-Z]+)\b/.exec(r.Technology ?? "")?.[1];
        if (!TECHS[tech]?.own) { err(`Technologies of its own line ${r._line}: no technology of a scenario's own '${r.Technology}' (${Object.keys(TECHS).filter((t) => TECHS[t].own).join(", ")})`); continue; }
        (RESEARCH.techs ??= []).push(tech);
    }
    // "### Sea bans" (Country, Until, Why): a country whose computer buys no ships until the year (src/ai/util.js, seaBanned)
    for (const r of sub("Sea bans")) {
        const code = codesIn(r.Country ?? "")[0], until = Number(r.Until);
        if (!code) { err(`Sea bans line ${r._line}: no country`); continue; }
        if (!(until > 1440 && until <= 1700)) { err(`Sea bans line ${r._line}: ${code}'s year is '${r.Until}'`); continue; }
        SEA_BANS[code] = until;
    }
    for (const r of sub("Where commerce took hold")) {
        const codes = codesIn(r.Countries ?? "");
        if (!codes.length) err(`Where commerce took hold line ${r._line}: no country`);
        for (const c of codes) COMMERCE_LEANS.add(c);
    }
    if (!COMMERCE && COMMERCE_LEANS.size) err("Where commerce took hold: the map has no commercial economy ('A commercial economy may be adopted')");
    for (const r of sub("Walls")) {
        for (const raw of (r.Settlements ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
            const id = Number(/^\d+/.exec(raw)?.[0]);
            if (!S.has(id)) err(`Walls line ${r._line}: '${raw}' is no settlement number`);
            else if (WALLS.has(id)) err(`Walls line ${r._line}: settlement ${id} is listed twice`);
            else WALLS.add(id);
        }
    }
    for (const r of sub("Universities")) {
        for (const raw of (r.Settlements ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
            const id = Number(/^\d+/.exec(raw)?.[0]);
            if (!S.has(id)) err(`Universities line ${r._line}: '${raw}' is no settlement number`);
            else if (UNIVERSITIES.has(id)) err(`Universities line ${r._line}: settlement ${id} is listed twice`);
            else UNIVERSITIES.add(id);
        }
    }
    const perCountry = new Map();
    for (const id of UNIVERSITIES) { const c = S.get(id)?.country; perCountry.set(c, (perCountry.get(c) ?? 0) + 1); }
    for (const [c, n] of perCountry) if (n > 3) err(`Universities: ${c} has ${n}, and three is the most that count`);
}

// how the computer plays each country, and whom it holds a grudge against (design.md, Characters and rivalries), if the
// scenario says: a "## Characters" table (Code, Character, Why) with a "### Rivalries" table (Rivals, Why) under it. Every
// country needs a character, from the list in src/ai/characters.js, and the spread must stay varied.
const CHARACTER = new Map(), RIVALRIES = [];
if (doc.some((l) => /^## Characters\s*$/.test(l))) {
    const [s, e] = section("Characters");
    const [, rows] = table("Characters");
    for (const r of rows) {
        const code = r.Code, ch = (r.Character ?? "").toLowerCase();
        if (!CN.has(code)) { err(`Characters line ${r._line}: no country ${code}`); continue; }
        if (!CHARACTERS[ch]) { err(`Characters line ${r._line}: '${r.Character}' is none of ${Object.keys(CHARACTERS).join(", ")}`); continue; }
        if (CHARACTER.has(code)) err(`Characters line ${r._line}: ${code} is listed twice`);
        CHARACTER.set(code, ch);
    }
    const missing = CORDER.filter((c) => !CHARACTER.has(c));
    if (missing.length) err(`Characters: no character for ${missing.join(", ")}`);
    const n = CORDER.length, count = (ch) => [...CHARACTER.values()].filter((x) => x === ch).length;
    for (const ch of Object.keys(CHARACTERS)) {
        if (count(ch) < 2) err(`Characters: ${ch} is given to ${count(ch)} countries; every character to at least 2, so the spread stays varied`);
        if (count(ch) > 0.3 * n) err(`Characters: ${ch} is given to ${count(ch)} of ${n} countries; no character to more than 30%`);
    }
    const warlike = WARLIKE.reduce((t, ch) => t + count(ch), 0);
    if (warlike > 0.3 * n) err(`Characters: ${warlike} of ${n} countries are ${WARLIKE.join(" or ")}; no more than 30%`);
    // the rivalries: two countries each, by code, once each pair — a country of the scenario or one its events make (Castile and the
    // Dutch Republic)
    const at = doc.findIndex((l, i) => i > s && i <= e && l.trim() === "### Rivalries");
    if (at >= 0) {
        let i = at + 1;
        while (i <= e && !doc[i].startsWith("|")) i++;
        const seen = new Set();
        const made = new Set(EVENTS.flatMap((ev) => [ev.code, ...(ev.groups ?? []).map((g) => g.code)]).filter(Boolean));
        for (let j = i + 2; j <= e && doc[j].startsWith("|"); j++) {
            const codes = [...new Set([...cells(doc[j])[0].matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]).filter((c) => CN.has(c) || made.has(c)))];
            if (codes.length !== 2) { err(`Rivalries line ${j + 1}: needs two countries, by code`); continue; }
            const key = [...codes].sort().join("|");
            if (seen.has(key)) err(`Rivalries line ${j + 1}: ${codes.join(" and ")} are listed twice`);
            seen.add(key);
            RIVALRIES.push(codes);
        }
    }
}
// what the scenario is about, for players (the Rules page, public/js/scenarioinfo.js): the text of an "## About" section, if any
let ABOUT = null;
if (doc.some((l) => /^## About\s*$/.test(l))) {
    const [s, e] = section("About");
    // without its notes to whoever edits this file: paragraphs wholly in italics
    ABOUT = doc.slice(s + 1, e + 1).join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^\*[^*][\s\S]*\*$/.test(p)).join("\n\n") || null;
}

// each country's faith (RULES.md §2, Religion), if the scenario has a "## Religions" table (Religion, Countries, Why): every
// country not in it is Catholic, and none may be listed twice. Without the section the scenario has no religions at all. A line
// "**Lean to the Reformation:** SWE, DEN, …" in it names the countries whose land the computer may make Protestant, and one
// "**Bulwarks of the Church:** PAP, CAS, …" those it never does (src/ai/economy.js).
const RELIGION = new Map(), LEANS = new Set(), BULWARKS = new Set(), FAITH = new Map();     // FAITH: settlement -> its people's own
if (doc.some((l) => /^## Religions\s*$/.test(l))) {
    for (const code of CORDER) RELIGION.set(code, "catholic");
    const listed = new Set();
    for (const r of table("Religions")[1]) {
        const faith = (r.Religion ?? "").toLowerCase();
        if (!RELIGIONS.includes(faith)) { err(`Religions line ${r._line}: '${r.Religion}' is none of ${RELIGIONS.join(", ")}`); continue; }
        const codes = [...(r.Countries ?? "").matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]);
        for (const code of codes) {
            if (!CN.has(code)) { err(`Religions line ${r._line}: no country ${code}`); continue; }
            if (listed.has(code)) err(`Religions line ${r._line}: ${code} is listed twice`);
            listed.add(code);
            RELIGION.set(code, faith);
        }
    }
    const [s, e] = section("Religions");
    // "### The people's faith": settlements whose people are not of their ruler's faith (Faith, Settlements, Why)
    const at = doc.findIndex((l, i) => i > s && i <= e && l.trim() === "### The people's faith");
    if (at >= 0) {
        let i = at + 1;
        while (i <= e && !doc[i].startsWith("|")) i++;
        const h = cells(doc[i]);
        for (let j = i + 2; j <= e && doc[j].startsWith("|"); j++) {
            const c = cells(doc[j]), r = {};
            h.forEach((k, n) => { r[k] = c[n] ?? ""; });
            const faith = (r.Faith ?? "").toLowerCase();
            if (!RELIGIONS.includes(faith)) { err(`The people's faith line ${j + 1}: '${r.Faith}' is none of ${RELIGIONS.join(", ")}`); continue; }
            for (const raw of (r.Settlements ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
                const m = /^(\d+)(?:\s*[–-]\s*(\d+))?$/.exec(raw);
                if (!m) { err(`The people's faith line ${j + 1}: '${raw}' is not a settlement number or range`); continue; }
                for (let id = Number(m[1]); id <= Number(m[2] ?? m[1]); id++) {
                    if (!S.has(id)) err(`The people's faith line ${j + 1}: no settlement ${id}`);
                    else if (FAITH.has(id)) err(`The people's faith line ${j + 1}: settlement ${id} is listed twice`);
                    else FAITH.set(id, faith);
                }
            }
        }
    }
    const lean = doc.slice(s, e + 1).find((l) => /^\*\*Lean to the Reformation:\*\*/.test(l));
    for (const code of lean ? [...lean.matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]) : []) {
        if (!CN.has(code)) err(`Religions: no country ${code} to lean to the Reformation`);
        else if (!["catholic", "hussite"].includes(RELIGION.get(code))) err(`Religions: ${code} is ${RELIGION.get(code)}: only a Catholic or Hussite country leans to the Reformation`);
        else LEANS.add(code);
    }
    const bulwark = doc.slice(s, e + 1).find((l) => /^\*\*Bulwarks of the Church:\*\*/.test(l));
    for (const code of bulwark ? [...bulwark.matchAll(/\b([A-Z]{2,4})\b/g)].map((m) => m[1]) : []) {
        if (!CN.has(code)) err(`Religions: no country ${code} to be a bulwark of the Church`);
        else if (RELIGION.get(code) !== "catholic") err(`Religions: ${code} is ${RELIGION.get(code)}: only a Catholic country is a bulwark of the Church`);
        else if (LEANS.has(code)) err(`Religions: ${code} both leans to the Reformation and is a bulwark of the Church`);
        else BULWARKS.add(code);
    }
}

// the scenario's own achievements (design.md, Achievements), if it has an "## Achievements" table: Achievement, Icon, Goal,
// Description. The goal is clauses joined by ";", all of which a person's country must meet in one game: "as" codes (the
// country played), "win", "survive" (still in at the end), "proclaim" a region (its id under Special coring), "hold" settlement
// ids (all at once, at some moment), "keep" settlement ids (all held at the end), "eliminate" codes (take each one's last settlement), "empire" n (demand the Empire and have at least n
// German states join), "by" a year (every clause met before it begins); on a map with religions "reform" (adopt the
// Reformation), "faith" a religion (yours at the end), "none" a religion (no country of it left at the end — one there during
// the game: a faith that never appeared counts for nothing). An optional Hard column: "yes" marks one of the hard ones, drawn in a
// colour of their own on the profile (TODO.md #115). src/achievements/catalogue.js reads them. Its id, which the awards are
// stored by, is made from its name; one renamed keeps the old: "Mistress of the Baltic (was Queen of the Hanse)" is shown by its new
// name, its id still queen-of-the-hanse, so nobody loses it.
const ACHIEVEMENTS = [];
if (doc.some((l) => /^## Achievements\s*$/.test(l))) {
    const [, rows] = table("Achievements");
    const slugOf = (n) => n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    for (const r of rows) {
        const renamed = /^(.*?)\s*\(was (.+)\)$/.exec(r.Achievement ?? "");
        const name = renamed ? renamed[1] : r.Achievement, at = `Achievements line ${r._line}`, goal = {};
        if (!name || !r.Icon || !r.Description) { err(`${at}: needs a name, an icon and a description`); continue; }
        for (const clause of (r.Goal ?? "").split(";").map((x) => x.replace(/`/g, "").trim()).filter(Boolean)) {
            const [word, ...rest] = clause.split(/\s+/);
            if (word === "win" || word === "survive") goal[word] = true;
            else if (word === "as" || word === "eliminate") {
                for (const code of rest) if (!CN.has(code)) err(`${at}: no country ${code}`);
                goal[word] = rest;
            } else if (word === "hold" || word === "keep") {
                const ids = rest.map(Number);
                for (const id of ids) if (!S.has(id)) err(`${at}: no settlement ${id}`);
                goal[word] = ids;
            } else if (word === "proclaim") {
                if (!FORMABLES.some((f) => f.id === rest[0])) err(`${at}: no region '${rest[0]}' under Special coring (${FORMABLES.map((f) => f.id).join(", ")})`);
                goal.proclaim = rest[0];
            } else if (word === "empire") {
                if (!EMPIRE.needed) err(`${at}: this scenario has no demand of the Empire`);
                goal.empire = Number(rest[0]);
            } else if (word === "by") goal.by = Number(rest[0]);
            else if (word === "reform") goal.reform = true;
            else if (word === "faith" || word === "none") {
                if (!RELIGIONS.includes(rest[0])) err(`${at}: '${rest[0]}' is none of ${RELIGIONS.join(", ")}`);
                if (!RELIGION.size) err(`${at}: this scenario has no religions`);
                goal[word] = rest[0];
            } else err(`${at}: don't know '${clause}'`);
            if (["empire", "by"].includes(word) && !Number.isInteger(goal[word])) err(`${at}: '${clause}' needs a whole number`);
        }
        if (!Object.keys(goal).some((k) => k !== "as" && k !== "by" && k !== "faith")) err(`${at}: the goal needs something to do, not only who and by when`);
        const id = slugOf(renamed ? renamed[2] : name);
        if (ACHIEVEMENTS.some((a) => a.id === id)) err(`${at}: two achievements are called '${name}'`);
        if (renamed && ACHIEVEMENTS.some((a) => a.name === name)) err(`${at}: two achievements are called '${name}'`);
        const hard = (r.Hard ?? "").trim();
        if (hard && hard !== "yes") err(`${at}: Hard is "yes" or empty, not '${hard}'`);
        ACHIEVEMENTS.push({ id, name, icon: r.Icon, desc: r.Description, goal, ...(hard ? { hard: true } : {}) });
    }
}
check("SCENARIO.md");

// =====================================================================================
// map-base.svg: one shape per settlement's land, and the rivers
// =====================================================================================
const base = fs.readFileSync(BASE, "utf8").replace(/<!--[\s\S]*?-->/g, "");
const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(base);
if (!vb) die("map-base.svg: no viewBox");
const W = Number(vb[1]), H = Number(vb[2]);
if (!Number.isInteger(W) || !Number.isInteger(H)) die("map-base.svg: the viewBox width and height must be whole numbers");
if (/transform=/.test(base)) die("map-base.svg: transforms are not supported (in Inkscape: Edit > Preferences > Behavior > Transforms > Store transformation: optimized, then nudge the item)");
// path data -> [rings, the last open run] (straight segments only)
function parseD(d, what) {
    if (/[CcSsQqTtAa]/.test(d)) die(`map-base.svg: ${what} uses curves; only straight segments are allowed`);
    const tok = [...d.matchAll(/([MmLlHhVvZz])|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g)].map((m) => m[1] ?? m[2]);
    const rings = [];
    let cur = [], cx, cy, sx, sy, cmd;
    const close = () => { if (cur.length >= 3) rings.push(cur); cur = []; };
    let i = 0;
    while (i < tok.length) {
        if (/^[A-Za-z]$/.test(tok[i])) {
            cmd = tok[i++];
            if (/[Zz]/.test(cmd)) { close(); cx = sx; cy = sy; continue; }
        }
        if (cmd === undefined) die(`map-base.svg: ${what}: bad path data`);
        if (/[MmLl]/.test(cmd)) {
            let x = Number(tok[i]), y = Number(tok[i + 1]);
            i += 2;
            if (/[ml]/.test(cmd) && cx !== undefined) { x += cx; y += cy; }
            if (/[Mm]/.test(cmd)) { close(); sx = x; sy = y; cmd = cmd === "m" ? "l" : "L"; }
            cx = x; cy = y;
            cur.push([x, y]);
        } else if (cmd === "H") { cx = Number(tok[i++]); cur.push([cx, cy]); }
        else if (cmd === "h") { cx += Number(tok[i++]); cur.push([cx, cy]); }
        else if (cmd === "V") { cy = Number(tok[i++]); cur.push([cx, cy]); }
        else if (cmd === "v") { cy += Number(tok[i++]); cur.push([cx, cy]); }
        else die(`map-base.svg: ${what}: bad path data`);
    }
    const open = cur;
    close();
    return [rings, open];
}
const rnd = (v) => Number(v.toFixed(2));
const attr = (a, name) => new RegExp(`\\b${name}="([^"]*)"`).exec(a)?.[1];
const LANDS = new Map(), RIVERS = [], DIVIDERS = [];
// land nobody holds (tools/make-base.js, WASTE): the paths with id "waste", or "waste-<kind>" for a kind of it (desert, jungle,
// mountain, steppe, taiga: painted in its own colour and texture, public/js/wastes.js); on the pixel grid it is all land under an id of its own, WASTE_ID — not sea,
// and no settlement's: no road, port or border of a land comes from it
// (and a colony site's hinterland, "hinter-<site>": waste on the grid like the rest, drawn on its own — as the waste it lies in until the
// site is founded, then in the founder's colour: public/js/mapview.js)
const WASTES = [], WASTE_KIND = new Map(), WASTE_ID = 1e6, isWaste = (id) => id >= WASTE_ID, HINTERS = new Map();
// (for the edges alone, below: the waste less the hinterlands, and each hinterland under an id of its own, HINTER_ID + its site)
const PLAIN_WASTES = [], HINTER_ID = 2e6, isHinter = (id) => id >= HINTER_ID;
for (const m of base.matchAll(/<path\b([^>]*)>/g)) {
    const id = attr(m[1], "id"), d = attr(m[1], "d");
    if (d === undefined) continue;
    const hm = id !== undefined && /^hinter-(\d+)$/.exec(id);
    if (hm) {
        const rings = parseD(d, id)[0].map((ring) => ring.map((p) => [rnd(p[0]), rnd(p[1])])), kind = attr(m[1], "data-kind") ?? "";
        WASTES.push(...rings);
        HINTERS.set(Number(hm[1]), { rings, kind });
        continue;
    }
    const wm = id !== undefined && /^waste(?:-([a-z]+))?$/.exec(id);
    if (wm) {
        const rings = parseD(d, id)[0].map((ring) => ring.map((p) => [rnd(p[0]), rnd(p[1])]));
        WASTES.push(...rings);
        PLAIN_WASTES.push(...rings);
        if (wm[1]) {
            if (!WASTE_COLOURS[wm[1]]) err(`map-base.svg: no colour for the waste's kind '${wm[1]}' (${Object.keys(WASTE_COLOURS).join(", ")})`);
            WASTE_KIND.set(wm[1], [...(WASTE_KIND.get(wm[1]) ?? []), ...rings]);
        }
        continue;
    }
    const lm = id !== undefined && /^land-(\d+)$/.exec(id);
    if (lm) {
        const [r] = parseD(d, id);
        LANDS.set(Number(lm[1]), r.map((ring) => ring.map((p) => [rnd(p[0]), rnd(p[1])])));
        if (!r.length) err(`map-base.svg: ${id} has no closed shape`);
    }
}
// rivers: the paths in the group with id "rivers"; sea zone dividers: the paths in the group with id "sea-zones"
for (const [gid, list, what] of [["rivers", RIVERS, "a river"], ["sea-zones", DIVIDERS, "a sea zone divider"]]) {
    const g = new RegExp(`<g\\b[^>]*\\bid="${gid}"[^>]*>([\\s\\S]*?)</g>`).exec(base)?.[1] ?? "";
    for (const m of g.matchAll(/<path\b([^>]*)>/g)) {
        const d = attr(m[1], "d");
        if (d === undefined) continue;
        const [, open] = parseD(d, what);
        if (open.length >= 2) list.push(open);
    }
}
for (const id of SIDS) if (!LANDS.has(id)) err(`map-base.svg: no land-${id} for settlement ${id}`);
const LIDS = [...LANDS.keys()].sort(num);
for (const id of LIDS) if (!S.has(id)) err(`map-base.svg: land-${id} has no settlement in SCENARIO.md`);
check("map-base.svg");
const LC = [];                                        // land id -> country
for (const [id, s] of S) LC[id] = s.site ? "site" : s.country;
for (const id of HINTERS.keys()) if (!S.get(id)?.site) err(`map-base.svg: hinter-${id} is no colony site's hinterland`);

function inside(x, y, rings) {
    let inn = false;
    for (const r of rings) {
        for (let i = 0; i < r.length; i++) {
            const a = r[i], b = r[(i - 1 + r.length) % r.length];
            if ((a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) inn = !inn;
        }
    }
    return inn;
}
function landAt(x, y) { for (const id of LIDS) if (inside(x, y, LANDS.get(id))) return id; return 0; }
for (const id of SIDS) { const s = S.get(id); if (!inside(s.x, s.y, LANDS.get(id))) err(`settlement ${id} (${s.x},${s.y}) is not inside land-${id}`); }
for (const p of PASSES) { p.owner = landAt(p.x, p.y); if (!p.owner) err(`pass ${p.id} (${p.x},${p.y}) is not on land`); }

// edges: every side of every land is shared with exactly one neighbour, or is coast, or lies on the frame
const SEG = new Map(), PK = new Map();
const pk = (p) => `${p[0]},${p[1]}`;
for (const [id, rings] of [...LIDS.map((x) => [x, LANDS.get(x)]), ...(PLAIN_WASTES.length ? [[WASTE_ID, PLAIN_WASTES]] : []), ...[...HINTERS].map(([s, h]) => [HINTER_ID + s, h.rings])]) {
    for (const r of rings) {
        for (let i = 0; i < r.length; i++) {
            const a = r[i], b = r[(i + 1) % r.length];
            if (pk(a) === pk(b)) continue;
            const k = pk(a) < pk(b) ? pk(a) + "|" + pk(b) : pk(b) + "|" + pk(a);
            PK.set(pk(a), a); PK.set(pk(b), b);
            if (!SEG.has(k)) SEG.set(k, []);
            SEG.get(k).push(id);
        }
    }
}
const PAIR = new Map(), COAST = [], FRAME = [], WASTEDGE = [];       // "a-b" -> segments; segment = [p, q]; a land's edge with the waste
// a colony site's hinterland's edges (TODO.md #112), for the map alone — not PAIR, which makes neighbours: "a-382" with land a, "382-w"
// with the rest of the waste, "382-395" with another's. The page draws each as a border where its two ends' holders differ (mapview.js),
// as between lands: none round an empty site, the founder's all round a colony — and none between its own land and its hinterland
const HPAIR = new Map(), endOf = (id) => (isHinter(id) ? String(id - HINTER_ID) : id === WASTE_ID ? "w" : String(id));
const hkey = (x, y) => [x, y].sort((a, b) => (a === "w") - (b === "w") || Number(a) - Number(b)).join("-");
for (const k of [...SEG.keys()].sort()) {
    const own = SEG.get(k);
    const [p, q] = k.split("|").map((s) => PK.get(s));
    if (own.length > 2) { err(`edge ${k} is shared by more than two lands (${own.map((x) => "land-" + x).join(", ")})`); continue; }
    if (own.length === 2 && own.some(isHinter)) {
        const [x, y] = own.map(endOf);
        if (x !== y) { const k = hkey(x, y); if (!HPAIR.has(k)) HPAIR.set(k, []); HPAIR.get(k).push([p, q]); }
        continue;
    }
    if (own.length === 2 && own.some(isWaste)) { if (!own.every(isWaste)) WASTEDGE.push([p, q]); continue; }
    if (own.length === 2) {
        const [a, b] = [...own].sort(num);
        if (a === b) err(`land-${a} overlaps itself at ${k}`);
        if (!PAIR.has(`${a}-${b}`)) PAIR.set(`${a}-${b}`, []);
        PAIR.get(`${a}-${b}`).push([p, q]);
        continue;
    }
    if ((p[0] === 0 && q[0] === 0) || (p[0] === W && q[0] === W) || (p[1] === 0 && q[1] === 0) || (p[1] === H && q[1] === H)) { FRAME.push([p, q]); continue; }
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    let nx = q[1] - p[1], ny = p[0] - q[0];
    const nl = Math.sqrt(nx * nx + ny * ny) || 1;
    nx = nx / nl * 0.75; ny = ny / nl * 0.75;
    if (landAt(mx + nx, my + ny) && landAt(mx - nx, my - ny)) { err(`land-${own[0]}: its edge near ${mx.toFixed(0)},${my.toFixed(0)} does not match its neighbour's points exactly`); continue; }
    COAST.push([p, q]);
}
check("map-base.svg");
// a river that reaches the sea must end exactly on the coastline
for (const r of RIVERS) {
    for (const p of [r[0], r[r.length - 1]]) {
        const d = Math.min(...COAST.map((s) => segDist(p[0], p[1], s[0], s[1])));
        if (d > 0.3 && d < 12) warn(`map-base.svg: a river ends ${d.toFixed(1)} from the coast near ${p[0].toFixed(0)},${p[1].toFixed(0)} -- move its end onto the coastline`);
    }
}
// a sea zone divider must run from coast (or the map edge) to coast
for (const r of DIVIDERS) {
    for (const p of [r[0], r[r.length - 1]]) {
        const d = Math.min(...COAST.map((s) => segDist(p[0], p[1], s[0], s[1])));
        const edge = Math.min(p[0], p[1], W - p[0], H - p[1]);
        if (d > 0.5 && edge > 0.5) warn(`map-base.svg: a sea zone divider ends ${d.toFixed(1)} from the coast near ${p[0].toFixed(0)},${p[1].toFixed(0)} -- move its end onto the coastline`);
    }
}
// join segments into as few polylines as possible
function chains(segs) {
    const adj = new Map();
    segs.forEach((s, i) => { for (const p of [s[0], s[1]]) { const k = pk(p); if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); } });
    const used = new Set(), out = [];
    const walk = (start, i) => {
        const pts = [PK.get(start)];
        let cur = start;
        while (i !== undefined && !used.has(i)) {
            used.add(i);
            const [a, b] = segs[i].map(pk);
            cur = a === cur ? b : a;
            pts.push(PK.get(cur));
            i = adj.get(cur).find((j) => !used.has(j));
            if (adj.get(cur).length !== 2) break;
        }
        out.push(pts);
    };
    for (const v of [...adj.keys()].filter((k) => adj.get(k).length !== 2).sort()) for (const i of adj.get(v)) if (!used.has(i)) walk(v, i);
    segs.forEach((s, i) => { if (!used.has(i)) walk(pk(s[0]), i); });
    return out;
}

// =====================================================================================
// layout on a pixel grid: which land each pixel is in, what is already drawn there
// =====================================================================================
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const REG = new Int32Array(W * H);
const OVER = new Map();
for (const id of LIDS) {
    const e = [];
    for (const r of LANDS.get(id)) for (let i = 0; i < r.length; i++) e.push([r[i], r[(i - 1 + r.length) % r.length]]);
    let y0 = 1e9, y1 = -1;
    for (const s of e) for (const p of s) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const yEnd = y1 >= H ? H - 1 : Math.trunc(y1);
    for (let y = y0 < 0 ? 0 : Math.trunc(y0); y <= yEnd; y++) {
        const py = y + 0.5;
        const xs = [];
        for (const [a, b] of e) if ((a[1] > py) !== (b[1] > py)) xs.push(a[0] + (py - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        xs.sort(num);
        for (let k = 0; k + 1 < xs.length; k += 2) {
            const xEnd = Math.trunc(xs[k + 1] + 0.5) - 1;
            for (let x = Math.trunc(xs[k] + 0.5); x <= xEnd; x++) {
                if (x < 0 || x >= W) continue;
                const i = y * W + x, o = REG[i];
                if (o) { const key = o < id ? `${o}-${id}` : `${id}-${o}`; OVER.set(key, (OVER.get(key) || 0) + 1); }
                REG[i] = id;
            }
        }
    }
}
if (WASTES.length) {
    const e = [];
    for (const r of WASTES) for (let i = 0; i < r.length; i++) e.push([r[i], r[(i - 1 + r.length) % r.length]]);
    for (let y = 0; y < H; y++) {
        const py = y + 0.5, xs = [];
        for (const [a, b] of e) if ((a[1] > py) !== (b[1] > py)) xs.push(a[0] + (py - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        xs.sort(num);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.trunc(xs[k] + 0.5)); x <= Math.min(W - 1, Math.trunc(xs[k + 1] + 0.5) - 1); x++) if (!REG[y * W + x]) REG[y * W + x] = WASTE_ID;
    }
}
for (const k of [...OVER.keys()].sort()) { const [a, b] = k.split("-"); if (OVER.get(k) > 3) err(`land-${a} and land-${b} overlap (${OVER.get(k)} px)`); }
{ // anything that is not land must be sea: a small patch of it is a gap between lands
    const seen = new Uint8Array(W * H);
    const gaps = [];
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const i0 = y * W + x;
            if (REG[i0] || seen[i0]) continue;
            const st = [i0];
            seen[i0] = 1;
            let n = 0;
            while (st.length) {
                const p = st.pop();
                n++;
                const px = p % W, py = (p - px) / W;
                for (const [dx, dy] of N4) {
                    const u = px + dx, v = py + dy;
                    if (!inb(u, v)) continue;
                    const j = v * W + u;
                    if (REG[j] || seen[j]) continue;
                    seen[j] = 1;
                    st.push(j);
                }
            }
            if (n < 2000) gaps.push(`${x},${y}`);
        }
    }
    if (gaps.length) err(`${gaps.length} gap(s) between lands, first near ${gaps.slice(0, 3).join(" ")}: neighbouring lands must share exactly the same points`);
}
check("map-base.svg");

// sea zones: the sea split by the dividers, each stretch named by the label point inside it
const ZG = new Int32Array(W * H);                     // pixel -> stretch of sea (1, 2, ...)
const ZOFC = new Map();                               // stretch -> zone
{
    const bar = new Set();
    for (const r of DIVIDERS) {
        for (let i = 1; i < r.length; i++) {
            const a = r[i - 1], b = r[i];
            const L = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
            for (let k = 0; k <= Math.trunc(L * 2); k++) {
                const t = L ? k / (L * 2) : 0;
                const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
                for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) bar.add(`${Math.trunc(x + dx * 0.75)},${Math.trunc(y + dy * 0.75)}`);
            }
        }
    }
    const barGrid = new Uint8Array(W * H);
    for (const k of bar) { const [x, y] = k.split(",").map(Number); if (inb(x, y)) barGrid[y * W + x] = 1; }
    let n = 0;
    const size = [], first = [];
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const i0 = y * W + x;
            if (REG[i0] || ZG[i0] || barGrid[i0]) continue;
            n++;
            const st = [i0];
            ZG[i0] = n; first[n] = `${x},${y}`; size[n] = 0;
            while (st.length) {
                const p = st.pop();
                size[n]++;
                const px = p % W, py = (p - px) / W;
                for (const [dx, dy] of N4) {
                    const u = px + dx, v = py + dy;
                    if (!inb(u, v)) continue;
                    const j = v * W + u;
                    if (REG[j] || ZG[j] || barGrid[j]) continue;
                    ZG[j] = n;
                    st.push(j);
                }
            }
        }
    }
    // divider pixels join a neighbouring stretch
    let q = [...bar].sort().map((k) => k.split(",").map(Number)).filter(([x, y]) => inb(x, y) && !REG[y * W + x]);
    while (q.length) {
        const rest = [];
        for (const p of q) {
            let z = 0;
            for (const [dx, dy] of N4) { const u = p[0] + dx, v = p[1] + dy; const zz = inb(u, v) ? ZG[v * W + u] : 0; if (zz) { z = zz; break; } }
            if (z) ZG[p[1] * W + p[0]] = z;
            else rest.push(p);
        }
        if (rest.length === q.length) break;
        q = rest;
    }
    for (const z of ZONES) {
        const c = inb(z.x, z.y) ? ZG[z.y * W + z.x] : 0;
        if (!c) { err(`sea zone ${z.name}: ${z.x},${z.y} is not in the sea`); continue; }
        if (ZOFC.has(c)) { err(`sea zones ${ZOFC.get(c).name} and ${z.name} are one stretch of sea: a divider is missing or does not reach the coast`); continue; }
        ZOFC.set(c, z);
    }
    for (let c = 1; c <= n; c++) if (!ZOFC.has(c) && size[c] > 2000) err(`the stretch of sea around ${first[c]} has no name in the Sea zones table`);
}
function zoneAt(x, y) {
    x = Math.trunc(x); y = Math.trunc(y);
    return inb(x, y) && ZG[y * W + x] ? ZOFC.get(ZG[y * W + x]) : undefined;
}
for (const id of SIDS) {                              // a port faces the nearest sea
    const s = S.get(id);
    if (!s.port) continue;
    let z, bd;
    for (let dy = -40; dy <= 40; dy++) {
        for (let dx = -40; dx <= 40; dx++) {
            const zz = zoneAt(s.x + dx, s.y + dy);
            if (!zz) continue;
            const d = dx * dx + dy * dy;
            if (bd === undefined || d < bd) { z = zz; bd = d; }
        }
    }
    if (z) s.zone = z;
    else err(`port ${id} ${s.name} has no sea within 40 of it`);
}
const SZ = new Map();                                 // strait -> zone it lies in
for (const e of [...STRAIT].sort()) {
    const [p, q] = e.split("-").map((x) => S.get(Number(x)));
    const L = Math.sqrt((q.x - p.x) ** 2 + (q.y - p.y) ** 2);
    const cnt = new Map();
    // the markers at either end left out — 12 units of it, or a quarter of a short crossing (a map at a coarser scale)
    const skip = Math.min(12, Math.trunc(L / 4));
    for (let i = skip; i <= Math.trunc(L) - skip; i++) {
        const z = zoneAt(p.x + (q.x - p.x) * i / L, p.y + (q.y - p.y) * i / L);
        if (z) cnt.set(z.name, (cnt.get(z.name) || 0) + 1);
    }
    const zs = [...cnt.keys()].sort((a, b) => cnt.get(b) - cnt.get(a) || (a < b ? -1 : a > b ? 1 : 0));
    if (!zs.length) { err(`strait ${e} does not cross the sea`); continue; }
    if (zs.length > 1) warn(`strait ${e} crosses several sea zones (${zs.join(", ")}); it counts as ${zs[0]}`);
    SZ.set(e, ZONES.find((z) => z.name === zs[0]));
    // a strait between two ports lies in the sea of one of them: the route search may take the sea lane between the two, open to the
    // ships in their seas, and the engine sets out across the strait, which only the ships in its own sea may carry — an army refused
    // again and again (src/engine/movement.js, mayDepart; TODO.md #57: London–Calais in the English Channel, both ports on the North Sea)
    if (p.zone && q.zone && p.zone.name !== zs[0] && q.zone.name !== zs[0]) err(`strait ${e} lies in ${zs[0]}, but its ports are on ${p.zone.name} and ${q.zone.name}: move a divider so that it lies in the sea of one of them`);
}
for (const r of DIVIDERS) {                           // zones either side of a divider
    for (let i = 1; i < r.length; i++) {
        const a = r[i - 1], b = r[i];
        let nx = b[1] - a[1], ny = a[0] - b[0];
        const nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx = nx / nl * 4; ny = ny / nl * 4;
        // at its middle, and every 25 units along it: a long divider (the world's oceans) may part several pairs of zones
        const steps = Math.max(1, Math.round(nl / 25));
        for (let k = 0; k < steps; k++) {
            const f = (k + 0.5) / steps, mx = a[0] + (b[0] - a[0]) * f, my = a[1] + (b[1] - a[1]) * f;
            const p = zoneAt(mx + nx, my + ny), q = zoneAt(mx - nx, my - ny);
            if (!(p && q && p !== q)) continue;
            p.next.add(q.name); q.next.add(p.name);
        }
    }
}
check("map-base.svg");
const seaLabelBox = (z) => { const w = z.name.length * 6.2; return [z.x - w / 2, z.y - 9, z.x + w / 2, z.y + 2]; };
const OCC = new Uint8Array(W * H);
function occSeg(x1, y1, x2, y2, hw) {
    const dx = x2 - x1, dy = y2 - y1;
    const L2 = dx * dx + dy * dy;
    const yEnd = Math.trunc((y1 > y2 ? y1 : y2) + hw) + 1, xEnd = Math.trunc((x1 > x2 ? x1 : x2) + hw) + 1;
    for (let y = Math.trunc((y1 < y2 ? y1 : y2) - hw) - 1; y <= yEnd; y++) {
        for (let x = Math.trunc((x1 < x2 ? x1 : x2) - hw) - 1; x <= xEnd; x++) {
            if (!inb(x, y)) continue;
            const px = x + 0.5, py = y + 0.5;
            let t = L2 ? ((px - x1) * dx + (py - y1) * dy) / L2 : 0;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            if ((px - x1 - t * dx) ** 2 + (py - y1 - t * dy) ** 2 <= (hw + 0.5) ** 2) OCC[y * W + x] = 1;
        }
    }
}
const occLine = (pts, hw) => { for (let i = 1; i < pts.length; i++) occSeg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], hw); };
function occBox(x0, y0, x1, y1) {
    for (let y = Math.trunc(y0); y <= Math.trunc(y1); y++) for (let x = Math.trunc(x0); x <= Math.trunc(x1); x++) if (inb(x, y)) OCC[y * W + x] = 1;
}

// routes as polylines: settlement -> [pass ->] settlement. A land route may only cross land of the countries it
// joins (and of its pass). One whose straight line leaves that land - out to sea or through a third country - is
// bent: the shortest way over the allowed land, kept off the shore and other countries, pulled as straight as it allows.
const SEAD = new Uint8Array(W * H).fill(99);          // distance to the sea, up to 12
{
    let q = [];
    for (let i = 0; i < W * H; i++) if (!REG[i]) { SEAD[i] = 0; q.push(i); }
    for (let d = 1; d <= 12; d++) {
        const nq = [];
        for (const c of q) {
            const cx = c % W, cy = (c - cx) / W;
            for (const [dx, dy] of N4) {
                const u = cx + dx, v = cy + dy;
                if (!inb(u, v)) continue;
                const j = v * W + u;
                if (SEAD[j] <= d) continue;
                SEAD[j] = d;
                nq.push(j);
            }
        }
        q = nq;
    }
}
const [ROUTE_SHORE, ROUTE_MARGIN] = [8, 6];           // a bent route keeps this far from the sea / from other countries where it can
const NEARC = new Array(W * H);                       // pixels within ROUTE_MARGIN of another country: every country that close
{
    let q = [];
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const id = REG[y * W + x];
            if (!id || isWaste(id)) continue;
            if (N4.some(([dx, dy]) => { const u = x + dx, v = y + dy; return inb(u, v) && REG[v * W + u] && !isWaste(REG[v * W + u]) && LC[REG[v * W + u]] !== LC[id]; })) q.push(y * W + x);
        }
    }
    const near = new Uint8Array(W * H);
    for (const i of q) near[i] = 1;
    for (let k = 1; k <= ROUTE_MARGIN; k++) {
        const nq = [];
        for (const c of q) {
            const cx = c % W, cy = (c - cx) / W;
            for (const [dx, dy] of N4) {
                const u = cx + dx, v = cy + dy;
                if (!inb(u, v)) continue;
                const j = v * W + u;
                if (near[j]) continue;
                near[j] = 1;
                nq.push(j);
            }
        }
        q = nq;
    }
    const disc = [];
    for (let dy = -ROUTE_MARGIN; dy <= ROUTE_MARGIN; dy++) for (let dx = -ROUTE_MARGIN; dx <= ROUTE_MARGIN; dx++) if (dx ** 2 + dy ** 2 <= ROUTE_MARGIN ** 2) disc.push([dx, dy]);
    for (let i = 0; i < W * H; i++) {
        if (!near[i]) continue;
        const x = i % W, y = (i - x) / W;
        const cs = new Set();
        for (const [dx, dy] of disc) { const u = x + dx, v = y + dy; if (inb(u, v) && REG[v * W + u] && !isWaste(REG[v * W + u])) cs.add(LC[REG[v * W + u]]); }
        if (cs.size > 1) NEARC[i] = [...cs];
    }
}
const NEARL = new Array(W * H);                       // pixels within ROUTE_MARGIN of another land: every land that close
{
    const disc = [];
    for (let dy = -ROUTE_MARGIN; dy <= ROUTE_MARGIN; dy++) for (let dx = -ROUTE_MARGIN; dx <= ROUTE_MARGIN; dx++) if (dx ** 2 + dy ** 2 <= ROUTE_MARGIN ** 2) disc.push([dx, dy]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const id = REG[y * W + x];
        if (!id || isWaste(id)) continue;
        let near = null;
        for (const [dx, dy] of disc) {
            const u = x + dx, v = y + dy, o = inb(u, v) ? REG[v * W + u] : 0;
            if (o && o !== id) (near ??= new Set([id])).add(o);
        }
        if (near) NEARL[y * W + x] = [...near];
    }
}
// may a route pass this pixel? land at least `clear` from the sea, in an allowed country — or, `byLand`, an allowed land — and
// (with margin) not near any other country, or land
function pixOk(x, y, clear, allow, margin, byLand = false) {
    if (!inb(x, y)) return false;
    const i = y * W + x;
    if (SEAD[i] < clear || !allow.has(byLand ? REG[i] : LC[REG[i]])) return false;
    const near = byLand ? NEARL[i] : NEARC[i];
    if (margin && near && near.some((c) => !allow.has(c))) return false;
    return true;
}
// does the straight leg a-b only pass such pixels? the part under a marker at either end does not count
function legOk(a, b, clear, margin, allow, skipa, skipb, byLand = false) {
    const L = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
    for (let i = 0; i <= Math.trunc(L); i++) {
        if ((skipa && i < 12) || (skipb && L - i < 12)) continue;
        const t = L ? i / L : 0;
        if (!pixOk(Math.trunc(a[0] + (b[0] - a[0]) * t), Math.trunc(a[1] + (b[1] - a[1]) * t), clear, allow, margin, byLand)) return false;
    }
    return true;
}
function landPath(a, b, allow, margin, byLand = false) {
    const [sx, sy, tx, ty] = [a[0], a[1], b[0], b[1]].map(Math.trunc);
    const x0 = Math.min(sx, tx) - 200, x1 = Math.max(sx, tx) + 200, y0 = Math.min(sy, ty) - 200, y1 = Math.max(sy, ty) + 200;
    const start = sy * W + sx, target = ty * W + tx;
    const cost = new Map([[start, 0]]), par = new Map(), bucket = [[start]];
    let found = false;
    B: for (let c = 0; c < bucket.length; c++) {
        if (!bucket[c]) continue;
        for (const k of bucket[c]) {
            if (cost.get(k) < c) continue;
            if (k === target) { found = true; break B; }
            const x = k % W, y = (k - x) / W;
            for (const [dx, dy, step] of N8) {
                const u = x + dx, v = y + dy;
                if (u < x0 || u > x1 || v < y0 || v > y1 || !inb(u, v)) continue;
                const under = (u - sx) ** 2 + (v - sy) ** 2 < 144 || (u - tx) ** 2 + (v - ty) ** 2 < 144;
                if (!under && !pixOk(u, v, 1, allow, margin, byLand)) continue;
                const sd = SEAD[v * W + u];
                const nc = c + step + (under || sd >= 11 ? 0 : (11 - sd) * 6);
                const kk = v * W + u;
                if (cost.has(kk) && cost.get(kk) <= nc) continue;
                cost.set(kk, nc);
                par.set(kk, k);
                (bucket[nc] ||= []).push(kk);
            }
        }
    }
    if (!found) return undefined;
    const p = [];
    for (let k = target; k !== undefined; k = par.get(k)) { const x = k % W; p.unshift([x + 0.5, (k - x) / W + 0.5]); }
    p[0] = [...a];
    p[p.length - 1] = [...b];
    const out = [p[0]];
    let i = 0;
    while (i < p.length - 1) {
        let j = p.length - 1;
        while (j > i + 1 && !legOk(p[i], p[j], ROUTE_SHORE, margin, allow, i === 0, j === p.length - 1, byLand)) j--;
        out.push(p[j]);
        i = j;
    }
    for (let k = 1; k < out.length - 1; k++) {                       // merge corners closer than 8
        if ((out[k][0] - out[k - 1][0]) ** 2 + (out[k][1] - out[k - 1][1]) ** 2 >= 64) continue;
        out.splice(k, 1);
        k--;
    }
    return out;
}
const RPATH = new Map();
const BENT = { sea: new Set(), country: new Set(), tight: new Set() };
const ANY = new Set(CORDER);
for (const e of [...LAND].sort()) {
    const [a, b] = e.split("-").map(Number);
    const via = VIA.get(e), sa = S.get(a), sb = S.get(b);
    const stops = [[sa.x, sa.y], ...(via ? [[via.x, via.y]] : []), ...(BEND.get(e) ?? []), [sb.x, sb.y]];
    const allow = new Set([sa.country, sb.country, ...(via ? [LC[via.owner]] : [])]);
    const allowed = [...allow].sort().join("/");
    for (const bp of BEND.get(e) ?? []) { const id = landAt(bp[0], bp[1]); if (!(id && allow.has(LC[id]))) err(`route ${e}: bend point ${bp[0]},${bp[1]} is not on land of ${allowed}`); }
    const pts = [stops[0]];
    for (let i = 1; i < stops.length; i++) {
        const p = stops[i - 1], q = stops[i];
        if (legOk(p, q, 1, 0, allow, true, true)) { pts.push(q); continue; }
        const why = legOk(p, q, 1, 0, ANY, true, true) ? "country" : "sea";
        let bent = landPath(p, q, allow, ROUTE_MARGIN);
        if (!bent && (bent = landPath(p, q, allow, 0))) BENT.tight.add(e);
        if (!bent) { warn(`route ${e}: no way over land of ${allowed} only; drawn straight`); pts.push(q); continue; }
        pts.push(...bent.slice(1));
        BENT[why].add(e);
    }
    for (let i = 1; i < pts.length; i++) if (!legOk(pts[i - 1], pts[i], 1, 0, allow, true, true)) warn(`route ${e} still leaves its countries near ${pts[i].map(Math.trunc).join(",")}`);
    RPATH.set(e, pts);
}
// the line a road is drawn along, and armies are drawn marching on (scenario.json, routes[].points): through the two settlements'
// own lands only, and the pass's on the way — so whoever comes to own the lands about it, a road crosses only the two it joins.
// Its length, and so its days and whether it crosses a river (the rules), come from the line above, through the two countries'
// land, as they always have: the drawn line only shows the way. A bend point (Route bends) outside the two lands is left out of it.
const DPATH = new Map(), DRAWN = { bent: new Set(), tight: new Set() };
for (const e of [...LAND].sort()) {
    const [a, b] = e.split("-").map(Number);
    const via = VIA.get(e), sa = S.get(a), sb = S.get(b);
    const lands = new Set([a, b, ...(via ? [via.owner] : [])]);
    const bends = (BEND.get(e) ?? []).filter((bp) => lands.has(landAt(bp[0], bp[1])));
    const stops = [[sa.x, sa.y], ...(via ? [[via.x, via.y]] : []), ...bends, [sb.x, sb.y]];
    const pts = [stops[0]];
    for (let i = 1; i < stops.length; i++) {
        const p = stops[i - 1], q = stops[i];
        if (legOk(p, q, 1, 0, lands, true, true, true)) { pts.push(q); continue; }
        let bent = landPath(p, q, lands, ROUTE_MARGIN, true);
        if (!bent && (bent = landPath(p, q, lands, 0, true))) DRAWN.tight.add(e);
        if (!bent) { warn(`route ${e}: no way over its two lands only; drawn as measured`); pts.length = 0; break; }
        pts.push(...bent.slice(1));
        DRAWN.bent.add(e);
    }
    DPATH.set(e, pts.length ? pts : RPATH.get(e));
}
check("SCENARIO.md");
for (const e of STRAIT) RPATH.set(e, e.split("-").map((id) => [S.get(Number(id)).x, S.get(Number(id)).y]));
for (const e of STRAIT) DPATH.set(e, RPATH.get(e));
// route segments: [x1, y1, x2, y2, key, strait]
const ROUTESEG = [];
for (const e of [...RPATH.keys()].sort()) { const p = RPATH.get(e); for (let i = 1; i < p.length; i++) ROUTESEG.push([p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], e, STRAIT.has(e)]); }
const plen = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.sqrt((p[i][0] - p[i - 1][0]) ** 2 + (p[i][1] - p[i - 1][1]) ** 2); return l; };
const RLEN = new Map(), RLEGS = new Map(), RLEGPTS = new Map();   // route length on the map; for a route through a pass, each leg's length and points
for (const [e, p] of RPATH) {
    RLEN.set(e, plen(p));
    const v = VIA.get(e);
    if (!v) continue;
    let k;
    for (let i = 1; i <= p.length - 2; i++) if (p[i][0] === v.x && p[i][1] === v.y) { k = i; break; }
    if (!k) continue;
    const legs = [p.slice(0, k + 1), p.slice(k)];
    RLEGPTS.set(e, legs);
    RLEGS.set(e, legs.map(plen));
}

for (const c of chains(COAST)) occLine(c, 1.0);
for (const [k, segs] of PAIR) { const [a, b] = k.split("-").map(Number); if (LC[a] !== LC[b]) for (const c of chains(segs)) occLine(c, 1.25); }
for (const r of RIVERS) occLine(r, 1.25);
for (const [, p] of DPATH) for (let i = 1; i < p.length; i++) occSeg(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], 1.0);
for (const r of DIVIDERS) occLine(r, 1.0);
for (const z of ZONES) occBox(...seaLabelBox(z));
for (const s of S.values()) occBox(s.x - 11, s.y - 11, s.x + 10, s.y + 10);
for (const p of PASSES) occBox(p.x - 11, p.y - 13, p.x + 11, p.y + 7);
occBox(0, 0, W - 1, 1); occBox(0, H - 2, W - 1, H - 1); occBox(0, 0, 1, H - 1); occBox(W - 2, 0, W - 1, H - 1);

// ---------- mountains: each needs clear space all round, inside its starting country ----------
const DIST = new Int32Array(W * H).fill(1e9);
let DQ = [];
function obstacle(x, y) { if (!inb(x, y)) return; const i = y * W + x; if (!DIST[i]) return; DIST[i] = 0; DQ.push(i); }
function spread() {
    while (DQ.length) {
        const nq = [];
        for (const c of DQ) {
            const d = DIST[c] + 1;
            if (d > 12) continue;
            const cx = c % W, cy = (c - cx) / W;
            for (const [dx, dy] of N4) {
                const u = cx + dx, v = cy + dy;
                if (!inb(u, v)) continue;
                const j = v * W + u;
                if (DIST[j] <= d) continue;
                DIST[j] = d;
                nq.push(j);
            }
        }
        DQ = nq;
    }
}
// the waste of the mountain kind (the Tibetan plateau, the Rockies…: WASTE_KIND): mountains may stand on it, the rest of the waste
// is as the sea to them
const MTN_WASTE = new Uint8Array(W * H);
if (WASTE_KIND.has("mountain")) {
    const e = [];
    for (const r of WASTE_KIND.get("mountain")) for (let i = 0; i < r.length; i++) e.push([r[i], r[(i + 1) % r.length]]);
    for (let y = 0; y < H; y++) {
        const py = y + 0.5, xs = [];
        for (const [a, b] of e) if ((a[1] > py) !== (b[1] > py)) xs.push(a[0] + (py - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        xs.sort(num);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.trunc(xs[k] + 0.5)); x <= Math.min(W - 1, Math.trunc(xs[k + 1] + 0.5) - 1); x++) MTN_WASTE[y * W + x] = 1;
    }
}
for (let i = 0; i < W * H; i++) if (OCC[i] || !REG[i] || (isWaste(REG[i]) && !MTN_WASTE[i])) { const x = i % W; obstacle(x, (i - x) / W); }
spread();
function mtnInside(ax, ay, x, y, grow) {
    const hw = MTN_W / 2, h = MTN_H;
    if (y > ay + h + grow || y < ay - grow * 2) return false;
    return Math.abs(x - ax) <= hw * (y - ay) / h + grow * (1 + hw / h);
}
const OUTLINE = [];                                   // sample points just outside the symbol, relative to the apex
{
    const hw = MTN_W / 2, h = MTN_H;
    const v = [[0, -1.5], [-hw - 1.5, h + 1.2], [hw + 1.5, h + 1.2]];
    for (let i = 0; i < 3; i++) {
        const a = v[i], b = v[(i + 1) % 3];
        const n = Math.trunc(Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2));
        for (let k = 0; k < n; k++) OUTLINE.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    OUTLINE.push([0, h * 0.66], [-hw / 2, h * 0.85], [hw / 2, h * 0.85], [0, h * 0.3]);
}
const mtnClear = (ax, ay) => OUTLINE.every((s) => { const x = Math.trunc(ax + s[0]), y = Math.trunc(ay + s[1]); return inb(x, y) && DIST[y * W + x] >= MTN_GAP; });
function countryAt(x, y) {
    x = Math.trunc(x); y = Math.trunc(y);
    if (!inb(x, y)) return "";
    const id = REG[y * W + x];
    if (MTN_WASTE[y * W + x]) return "~mountain";                 // the mountain waste: its own peaks keep to it
    return id && !isWaste(id) ? LC[id] : "";
}
let offsets = [[0, 0, 0]];
if (MODE === "mountains") {
    offsets = [];
    for (let dy = -MTN_REACH; dy <= MTN_REACH; dy++) for (let dx = -MTN_REACH; dx <= MTN_REACH; dx++) if (dx * dx + dy * dy <= MTN_REACH ** 2) offsets.push([dx, dy, dx * dx + dy * dy]);
    offsets.sort((a, b) => a[2] - b[2]);
}
const placed = [], touching = [], dropped = [];
for (const peak of [...PEAKS].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    const [px, py] = peak;
    const home = countryAt(px, py + MTN_H * 0.66);
    const off = offsets.find(([dx, dy]) => countryAt(px + dx, py + dy + MTN_H * 0.66) === home && mtnClear(px + dx, py + dy));
    let spot = off && [px + off[0], py + off[1]];
    if (!spot) {
        if (MODE === "mountains") { dropped.push(peak); continue; }
        touching.push(peak);
        spot = peak;
    }
    placed.push(spot);
    const [ax, ay] = spot;
    for (let y = Math.trunc(ay) - 3; y <= Math.trunc(ay + MTN_H) + 3; y++) {
        for (let x = Math.trunc(ax - MTN_W / 2) - 3; x <= Math.trunc(ax + MTN_W / 2) + 3; x++) {
            if (!inb(x, y) || !mtnInside(ax, ay, x + 0.5, y + 0.5, 1.0)) continue;
            obstacle(x, y);
            OCC[y * W + x] = 1;
        }
    }
    spread();
}
placed.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
// the mountain waste filled with peaks of its own, scattered: a spot in every cell of a grid MTN_STEP across and down, moved about
// in its cell by a hash of where it is, the spots tried in an order the hash sets too, each kept if a whole peak stands clear inside the
// mountain — three rounds of it, the later ones filling the gaps. No two builds of the same map differ; the peaks are worked out afresh
// at every build, not kept in SCENARIO.md's block.
const MTN_STEP = [40, 32], MTN_ROUNDS = 3, wastePeaks = [];
const hashOf = (...v) => { let h = 2166136261; for (const n of v) { h = Math.imul(h ^ (Math.trunc(n) & 0xffff), 16777619); h = Math.imul(h ^ (Math.trunc(n) >>> 16), 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
if (WASTE_KIND.has("mountain")) {
    const inMtn = (x, y) => countryAt(x, y + MTN_H * 0.66) === "~mountain" && countryAt(x - MTN_W / 2, y + MTN_H) === "~mountain" && countryAt(x + MTN_W / 2, y + MTN_H) === "~mountain";
    const [sx, sy] = MTN_STEP;
    for (let round = 0; round < MTN_ROUNDS; round++) {
        const spots = [];
        for (let cy = 0; cy * sy < H - MTN_H; cy++) for (let cx = 0; cx * sx < W; cx++) {
            const x = cx * sx + (hashOf(cx, cy, round, 1) % 1000) / 1000 * sx, y = cy * sy + (hashOf(cx, cy, round, 2) % 1000) / 1000 * sy;
            if (inMtn(x, y)) spots.push([hashOf(cx, cy, round, 3), x, y]);
        }
        spots.sort((a, b) => a[0] - b[0]);
        for (const [, x, y] of spots) {
            if (!mtnClear(x, y)) continue;
            wastePeaks.push([x, y]);
            for (let v = Math.trunc(y) - 3; v <= Math.trunc(y + MTN_H) + 3; v++) for (let u = Math.trunc(x - MTN_W / 2) - 3; u <= Math.trunc(x + MTN_W / 2) + 3; u++) {
                if (!inb(u, v) || !mtnInside(x, y, u + 0.5, v + 0.5, 1.0)) continue;
                obstacle(u, v);
                OCC[v * W + u] = 1;
            }
            spread();
        }
    }
}

// ---------- country codes, each in the clearest spot of its land (or the sea next to it) ----------
// each settlement's short form (tools/abbreviations.js): cities first, then the larger, then by number
const PLACE_ORDER = [...SIDS].sort((a, b) => S.get(b).city - S.get(a).city || S.get(b).pop - S.get(a).pop || a - b);
let ABBR;
try { ABBR = abbreviate(PLACE_ORDER.map((id) => ({ id, name: S.get(id).name }))); } catch (e) { die(`SCENARIO.md: ${e.message}`); }
const LABELS = [];                                    // [x0, y0, x1, y1, size, room, x, y, height, code]
{
    const W1 = W + 1;
    const sat = (f) => {                                // summed-area table
        const t = new Int32Array(W1 * (H + 1));
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) t[(y + 1) * W1 + x + 1] = f(y * W + x) + t[y * W1 + x + 1] + t[(y + 1) * W1 + x] - t[y * W1 + x];
        return t;
    };
    const onland = sat((i) => (OCC[i] || !REG[i] || isWaste(REG[i]) ? 1 : 0));
    const anywhere = sat((i) => OCC[i]);
    const busy = (t, x0, y0, x1, y1) => {
        [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.trunc);
        if (x0 < 0 || y0 < 0 || x1 >= W || y1 >= H) return 1;
        return t[(y1 + 1) * W1 + x1 + 1] - t[y0 * W1 + x1 + 1] - t[(y1 + 1) * W1 + x0] + t[y0 * W1 + x0];
    };
    const land = new Map(), near = new Map();
    const add = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const id = REG[y * W + x]; if (id && !isWaste(id)) add(land, LC[id], [x, y]); }
    for (const id of SIDS) {
        const s = S.get(id);
        if (s.site) continue;
        for (let y = s.y - 40; y <= s.y + 40; y += 2) for (let x = s.x - 40; x <= s.x + 40; x += 2) add(near, s.country, [x, y]);
    }
    for (const c of CORDER) {
        let best;
        for (const [size, pts, t] of [[15, land, onland], [10, land, onland], [15, near, anywhere], [10, near, anywhere]]) {
            const tw = CHAR_W * size * c.length, th = CHAR_W * size, m = size / 5;
            for (const pt of pts.get(c) ?? []) {
                const x0 = pt[0] - tw / 2 - m, y0 = pt[1] - th / 2 - m, x1 = pt[0] + tw / 2 + m, y1 = pt[1] + th / 2 + m;
                if (busy(t, x0, y0, x1, y1) || LABELS.some((l) => x0 <= l[2] && x1 >= l[0] && y0 <= l[3] && y1 >= l[1])) continue;
                let room = 0;
                while (room < 40 && !busy(t, x0 - room, y0 - room, x1 + room, y1 + room)) room++;
                if (!best || room > best[5]) best = [x0, y0, x1, y1, size, room, pt[0], pt[1], th];
            }
            if (best) break;
        }
        if (best) LABELS.push([...best, c]);
        else warn(`no room for the label of country ${c}`);
    }
}

// ---------- rivers and routes ----------
function cross(a, b, c, d) {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return (d1 > 0) !== (d2 > 0) && (d3 > 0) !== (d4 > 0);
}
function segDist(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy;
    let t = L2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / L2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.sqrt((px - a[0] - t * dx) ** 2 + (py - a[1] - t * dy) ** 2);
}
const RSEG = [];
for (const r of RIVERS) for (let i = 1; i < r.length; i++) RSEG.push([r[i - 1], r[i]]);
const CROSS = new Map();                              // route -> how many times it crosses a river
for (const s of ROUTESEG) {
    if (s[5]) continue;
    CROSS.set(s[4], (CROSS.get(s[4]) || 0) + RSEG.filter((r) => cross([s[0], s[1]], [s[2], s[3]], r[0], r[1])).length);
}
// marching time in years (RULES.md §8): distance at army speed, plus the delay of every river crossing and of the pass
const crossings = (p) => { let n = 0; for (let i = 1; i < p.length; i++) n += RSEG.filter((r) => cross(p[i - 1], p[i], r[0], r[1])).length; return n; };
const YEARS = new Map(), LEGYEARS = new Map();
for (const e of LAND) {
    if (RLEGPTS.has(e)) {
        const ly = RLEGPTS.get(e).map((p) => plen(p) / SPEEDN + DELAY.pass / 12 + crossings(p) * DELAY.river / 12);
        const capped = capYears(ly[0] + ly[1]) / (ly[0] + ly[1]);              // a march over a pass capped as a whole, its legs alike
        LEGYEARS.set(e, ly.map((y) => y * capped));
        YEARS.set(e, (ly[0] + ly[1]) * capped);
    } else YEARS.set(e, capYears(RLEN.get(e) / SPEEDN + (CROSS.get(e) ?? 0) * DELAY.river / 12));
}
for (const s of S.values()) s.river = RSEG.some((r) => segDist(s.x, s.y, r[0], r[1]) <= RIVER_NEAR);

// =====================================================================================
// map.svg
// =====================================================================================
function n(v) { const s = v.toFixed(2).replace(/\.?0+$/, ""); return s === "-0" ? "0" : s; }
const dLine = (pts) => "M" + pts.map((p) => n(p[0]) + " " + n(p[1])).join(" L");
const dRings = (rings) => rings.map((r) => dLine(r) + " Z").join(" ");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const o = [];
o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"${EDGE.length ? ' data-wrap="true"' : ""} font-family="Arial, Helvetica, sans-serif">`,
    `<!-- Generated by tools/map.js from ${DIR}/SCENARIO.md and ${DIR}/map-base.svg. Do not edit: change those and rerun. -->`, `<style>\n${STYLE}${WASTES.length ? ".waste{fill:#d6d0c2}\n" : ""}${[...WASTE_KIND.keys()].map((k) => `.waste.${k}{fill:url(#tex-${k})}\n`).join("")}</style>`,
    // each kind's texture: its colour under dunes, trees, grass or scree (public/js/wastes.js)
    ...(WASTE_KIND.size ? [`<defs>${wastePatterns([...WASTE_KIND.keys()].sort())}</defs>`] : []),
    `<rect id="sea" class="sea" width="${W}" height="${H}"/>`,
    ...(WASTES.length ? [`<path id="waste" class="waste" d="${dRings(WASTES)}"/>`] : []),                  // land nobody holds, grey
    // and over it each kind of it in its own colour: the desert sand, the jungle green…
    ...[...WASTE_KIND.keys()].sort().map((k) => `<path id="waste-${k}" class="waste ${k}" data-kind="${k}" d="${dRings(WASTE_KIND.get(k))}"/>`),
    // the colony sites' hinterlands, as the waste they lie in until founded (mapview.js recolours them)
    ...(HINTERS.size ? ['<g id="hinterlands">', ...[...HINTERS.keys()].sort((a, b) => a - b).map((id) => { const h = HINTERS.get(id); return `  <path id="hinter-${id}" class="waste hinterland${h.kind ? ` ${h.kind}` : ""}"${h.kind ? ` data-kind="${h.kind}"` : ""} d="${dRings(h.rings)}"/>`; }), "</g>"] : []),
    `<path id="landmass" class="landmass" d="${LIDS.map((id) => dRings(LANDS.get(id))).join(" ")}"/>`,   // under the lands: hides hairline seams between them
    '<g id="lands">');
for (const id of LIDS) o.push(`  <path id="land-${id}" class="land ${LC[id]}" d="${dRings(LANDS.get(id))}"/>`);
o.push("</g>", '<g id="edges">', `  <path id="frame" class="frame" d="${chains(FRAME).map(dLine).join(" ")}"/>`,
    `  <path id="coast" class="coast" d="${chains(COAST).map(dLine).join(" ")}"/>`);
if (WASTEDGE.length) o.push(`  <path id="waste-edge" class="edge border" d="${chains(WASTEDGE).map(dLine).join(" ")}"/>`);   // where the lands meet nobody's
// the lands' edges, and the hinterlands' with them (an edge of a land with a site's land and with its hinterland, one path); a
// hinterland's holder at the start is nobody, as the waste's
const EDGES = new Map([...PAIR].map(([k, s]) => [k, [...s]]));
for (const [k, s] of HPAIR) EDGES.set(k, [...(EDGES.get(k) ?? []), ...s]);
const startOf = (end) => (end === "w" || HINTERS.has(Number(end)) ? "" : LC[Number(end)]);
for (const k of [...EDGES.keys()].sort((x, y) => byKey(x.replace("w", "1e9"), y.replace("w", "1e9")))) {
    const [a, b] = k.split("-");
    o.push(`  <path id="edge-${k}" class="edge ${startOf(a) === startOf(b) ? "province" : "border"}" d="${chains(EDGES.get(k)).map(dLine).join(" ")}"/>`);
}
// on a map that wraps round (Across the map's edge), its edge is a divider too: the zones on its right meet other zones on its left, and
// the screen shows the map side by side with itself (mapview.js), where nothing else would mark the line. Drawn down the right edge
// wherever both edges are sea — the copies side by side put it at each seam
const SEAM = [];
if (EDGE.length) {
    for (let y = 0; y < H; y++) {
        const sea = !REG[y * W + W - 1] && !REG[y * W];
        if (sea && (!SEAM.length || SEAM.at(-1)[1][1] !== y)) SEAM.push([[W, y], [W, y + 1]]);
        else if (sea) SEAM.at(-1)[1][1] = y + 1;
    }
}
o.push("</g>", '<g id="rivers">', ...RIVERS.map((r) => `  <path class="river" d="${dLine(r)}"/>`), "</g>", '<g id="sea-zones">',
    ...DIVIDERS.map((r) => `  <path class="sea-divider" d="${dLine(r)}"/>`),
    ...SEAM.map((r) => `  <path class="sea-divider seam" d="${dLine(r)}"/>`),
    ...ZONES.map((z) => `  <text id="sea-${z.id}" class="sea-label" x="${z.x}" y="${z.y}">${esc(z.name)}</text>`), "</g>", '<g id="routes">');
for (const e of [...LAND, ...STRAIT].sort(byKey)) o.push(`  <path id="route-${e}" class="route${STRAIT.has(e) ? " strait" : ""}" d="${dLine(DPATH.get(e))}"/>`);
o.push("</g>", '<g id="mountains">');
for (const [ax, ay] of [...placed, ...wastePeaks]) {
    const hw = MTN_W / 2, h = MTN_H, sx = ax + MTN_W * 0.06, sy = ay + h * 0.34, sw = hw * 0.34;
    const pts = (...ps) => ps.map((p) => n(p[0]) + "," + n(p[1])).join(" ");
    o.push('  <g class="mountain">',
        `    <polygon class="mtn-lit" points="${pts([ax, ay], [ax - hw, ay + h], [sx, ay + h])}"/>`,
        `    <polygon class="mtn-shade" points="${pts([ax, ay], [sx, ay + h], [ax + hw, ay + h])}"/>`,
        `    <polygon class="mtn-snow" points="${pts([ax, ay], [ax - sw, sy], [ax - sw * 0.5, sy + 1.5], [ax + 0.6, sy + 0.2])}"/>`,
        `    <polygon class="mtn-snow-shade" points="${pts([ax, ay], [ax + 0.6, sy + 0.2], [ax + sw * 0.55, sy + 1.3], [ax + sw, sy])}"/>`,
        `    <polygon class="mtn-outline" points="${pts([ax, ay], [ax - hw, ay + h], [ax + hw, ay + h])}"/>`, "  </g>");
}
o.push("</g>", '<g id="passes">');
for (const p of PASSES) {
    const h = PASS_SIDE * Math.sqrt(3) / 2, { x, y } = p;
    o.push(`  <polygon id="pass-${p.id}" class="pass" points="${n(x)},${n(y - 2 * h / 3)} ${n(x - PASS_SIDE / 2)},${n(y + h / 3)} ${n(x + PASS_SIDE / 2)},${n(y + h / 3)}"/>`);
}
o.push("</g>", '<g id="settlements">');
const CROWDED = [];                                   // names that found no free spot beside their marker
{
    // every marker's box first, then each name placed — cities first — below, above, left or right of its marker, wherever
    // it overlaps no marker, no name placed before it and no country label (below, if nowhere is free)
    const boxes = SIDS.map((id) => { const s = S.get(id), w = markerW(ABBR.get(id)), h = s.city ? CITY_H : TOWN_H; return [s.x - w / 2, s.y - h / 2, s.x + w / 2, s.y + h / 2]; });
    for (const l of LABELS) boxes.push([l[0], l[1], l[2], l[3]]);
    const free = (b) => !boxes.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]);
    const NAMEPOS = new Map();
    for (const id of PLACE_ORDER) {
        const s = S.get(id), w = markerW(ABBR.get(id)) / 2, h = (s.city ? CITY_H : TOWN_H) / 2;
        const tw = [...s.name].length * NAME_SIZE * NAME_CHAR, th = NAME_SIZE;
        const spots = [
            { x: s.x, y: s.y + h + th, anchor: "middle", box: [s.x - tw / 2, s.y + h + 1, s.x + tw / 2, s.y + h + 1 + th] },
            { x: s.x, y: s.y - h - 2, anchor: "middle", box: [s.x - tw / 2, s.y - h - 2 - th, s.x + tw / 2, s.y - h - 2] },
            { x: s.x - w - 2, y: s.y + 3, anchor: "end", box: [s.x - w - 2 - tw, s.y - th / 2, s.x - w - 2, s.y + th / 2] },
            { x: s.x + w + 2, y: s.y + 3, anchor: "start", box: [s.x + w + 2, s.y - th / 2, s.x + w + 2 + tw, s.y + th / 2] },
        ];
        const at = spots.find((p) => free(p.box)) ?? (CROWDED.push(s.name), spots[0]);
        boxes.push(at.box);
        NAMEPOS.set(id, at);
    }
    for (const id of SIDS) {
        const s = S.get(id), { x, y } = s, ab = ABBR.get(id), w = markerW(ab), h = s.city ? CITY_H : TOWN_H, nm = NAMEPOS.get(id);
        const marker = `<rect class="marker" x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${w}" height="${h}" rx="${s.city ? 2 : h / 2}"/>`;
        o.push(`  <g id="settlement-${id}" class="settlement ${s.site ? "town site" : s.city ? "city" : "town"}${s.site ? "" : " " + s.country}">${marker}<text class="abbr" x="${x}" y="${n(y + 3)}">${ab}</text>`
            + `<text class="name" x="${n(nm.x)}" y="${n(nm.y)}" text-anchor="${nm.anchor}">${s.name}</text></g>`);
    }
}
o.push("</g>", '<g id="labels">');
for (const l of LABELS) o.push(`  <text id="label-${l[9]}" class="label${l[4] < 15 ? " small" : ""}" x="${n(l[6])}" y="${n(l[7] + l[8] / 2)}">${l[9]}</text>`);
o.push("</g>", "</svg>");
fs.writeFileSync(SVG, o.map((l) => l + "\n").join(""));

// ---------- where a country's code may go in each land, for the game to label countries as their borders change ----------
// Each land gets its area, and the clearest spot inside it — clear of everything drawn and of other land — for a three-letter
// code at the large size (15) and at the small (10), or null where it does not fit; and, for a land too small for either, the
// clearest spot near its settlement (within 40), over whatever is there but clear of everything drawn, as the map's own labels
// may. The game puts a country's code on the spot of the most central land it holds (public/js/mapdraw.js, countryLabels).
const LANDLABEL = new Map();                          // land id -> { area, big: [x, y] | null, small: [x, y] | null, near: [x, y] | null }
{
    const W1 = W + 1, drawn = new Int32Array(W1 * (H + 1));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawn[(y + 1) * W1 + x + 1] = OCC[y * W + x] + drawn[y * W1 + x + 1] + drawn[(y + 1) * W1 + x] - drawn[y * W1 + x];
    const drawnIn = (x0, y0, x1, y1) => {
        [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.trunc);
        if (x0 < 0 || y0 < 0 || x1 >= W || y1 >= H) return 1;
        return drawn[(y1 + 1) * W1 + x1 + 1] - drawn[y0 * W1 + x1 + 1] - drawn[(y1 + 1) * W1 + x0] + drawn[y0 * W1 + x0];
    };
    const nearSpot = (s) => {
        const size = 10, tw = CHAR_W * size * 3, th = CHAR_W * size, m = size / 5;
        let best = null;
        for (let y = s.y - 40; y <= s.y + 40; y += 2) for (let x = s.x - 40; x <= s.x + 40; x += 2) {
            const x0 = x - tw / 2 - m, y0 = y - th / 2 - m, x1 = x + tw / 2 + m, y1 = y + th / 2 + m;
            if (drawnIn(x0, y0, x1, y1)) continue;
            let room = 0;
            while (room < 8 && !drawnIn(x0 - room, y0 - room, x1 + room, y1 + room)) room++;
            const d = (x - s.x) ** 2 + (y - s.y) ** 2;
            if (!best || room > best.room || (room === best.room && d < best.d)) best = { x, y, room, d };
        }
        return best ? [best.x, best.y] : null;
    };
    const bbox = new Map();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const id = REG[y * W + x];
        if (!id || isWaste(id)) continue;
        const b = bbox.get(id) ?? { x0: x, y0: y, x1: x, y1: y, n: 0, sx: 0, sy: 0 };
        if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
        b.n++; b.sx += x; b.sy += y;
        bbox.set(id, b);
    }
    for (const id of SIDS) {
        const b = bbox.get(id);
        if (!b) { LANDLABEL.set(id, { area: 0, big: null, small: null, near: nearSpot(S.get(id)) }); continue; }
        const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, B1 = bw + 1;
        const t = new Int32Array(B1 * (bh + 1));             // summed-area table of what is in the way, inside the land's box
        for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
            const i = (b.y0 + y) * W + b.x0 + x, blocked = OCC[i] || REG[i] !== id ? 1 : 0;
            t[(y + 1) * B1 + x + 1] = blocked + t[y * B1 + x + 1] + t[(y + 1) * B1 + x] - t[y * B1 + x];
        }
        const busy = (x0, y0, x1, y1) => {
            [x0, y0, x1, y1] = [x0 - b.x0, y0 - b.y0, x1 - b.x0, y1 - b.y0].map(Math.trunc);
            if (x0 < 0 || y0 < 0 || x1 >= bw || y1 >= bh) return 1;
            return t[(y1 + 1) * B1 + x1 + 1] - t[y0 * B1 + x1 + 1] - t[(y1 + 1) * B1 + x0] + t[y0 * B1 + x0];
        };
        const cx = b.sx / b.n, cy = b.sy / b.n, spot = {};
        for (const [name, size] of [["big", 15], ["small", 10]]) {
            const tw = CHAR_W * size * 3, th = CHAR_W * size, m = size / 5;
            let best = null;
            for (let y = b.y0; y <= b.y1; y += 2) for (let x = b.x0; x <= b.x1; x += 2) {
                const x0 = x - tw / 2 - m, y0 = y - th / 2 - m, x1 = x + tw / 2 + m, y1 = y + th / 2 + m;
                if (busy(x0, y0, x1, y1)) continue;
                let room = 0;
                while (room < 12 && !busy(x0 - room, y0 - room, x1 + room, y1 + room)) room++;
                const d = (x - cx) ** 2 + (y - cy) ** 2;
                if (!best || room > best.room || (room === best.room && d < best.d)) best = { x, y, room, d };
            }
            spot[name] = best ? [best.x, best.y] : null;
        }
        LANDLABEL.set(id, { area: b.n, ...spot, near: spot.small ? null : nearSpot(S.get(id)) });
    }
}

// =====================================================================================
// derived numbers, scenario.json, SCENARIO.md
// =====================================================================================
function fmt(v) { let s = String(v); while (/^(\d+)(\d{3})/.test(s)) s = s.replace(/^(\d+)(\d{3})/, "$1,$2"); return s; }
function ranges(list) {
    const ns = [...list].sort(num), r = [];
    while (ns.length) {
        const a = ns.shift();
        let b = a;
        while (ns.length && ns[0] === b + 1) b = ns.shift();
        r.push(b === a ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`);
    }
    return r.join(", ");
}
const C = new Map();                                  // country -> { ids pop ports hre army ships hrestate }
for (const id of SIDS) {
    const s = S.get(id);
    if (s.site) { s.pop = 0; continue; }                // a site: no one's, and no people until it is founded
    if (!C.has(s.country)) C.set(s.country, { ids: [], pop: 0, ports: [], hre: 0 });
    const c = C.get(s.country);
    s.pop = s.city ? 20000 : 10000;
    c.ids.push(id);
    c.pop += s.pop;
    if (s.port) c.ports.push(id);
    if (s.hre) c.hre++;
}
for (const [code, c] of C) {
    c.army = c.pop / 25;
    c.ships = c.ports.length ? c.pop / 2000 : 0;
    if (FLEETS.has(code)) {
        if (!c.ports.length) err(`Fleets: ${code} has no port for a fleet`);
        else { if (FLEETS.get(code) > c.ships) c.navy = FLEETS.get(code) / c.ships; c.ships = FLEETS.get(code); }
    }
    // a people that starts without cogs (Arms, RULES.md §5) starts without ships too: canoes are no fleet
    if (ARMS.get(code)?.without.includes("cogs")) {
        if (FLEETS.get(code) > 0) err(`Fleets: ${code} starts without cogs (Arms), so with no ships`);
        c.ships = 0;
    }
    c.hrestate = c.hre === c.ids.length ? "all" : c.hre ? "part" : "none";
}
const cname = (c) => `${c} ${CN.get(c)}`;

// ---------- country colours: neighbours never share one ----------
// Every country gets a colour for its land on the map. A Colour in SCENARIO.md is kept; the rest are picked,
// largest country first, from a palette of light colours (the map's markers and labels are dark): never one a
// neighbour has — countries whose lands touch or are joined by a route or strait — and of the rest the one
// used least so far. Where every colour of the palette is a neighbour's already, the one whose neighbour holding it is the
// smallest: two large neighbours never share one, at worst a small country shares with a large one.
const PALETTE = ["#e8b4a0", "#a9c8e8", "#b7d9a8", "#f2d58c", "#d5b3dc", "#9fd6c9", "#f3a9a9", "#cdcda4", "#a7b9f0",
    "#e9c4e2", "#c6e3a4", "#f1c69d", "#b4abdb", "#dcd2a2", "#acdbea", "#e2abbb", "#bfd8c6", "#e5d3b3"];
const NEAR = new Map(CORDER.map((c) => [c, new Set()]));
for (const k of [...PAIR.keys(), ...LAND, ...STRAIT]) {
    const [a, b] = k.split("-").map((x) => S.get(Number(x)).country);
    if (a !== b && NEAR.has(a) && NEAR.has(b)) { NEAR.get(a).add(b); NEAR.get(b).add(a); }
}
{
    const uses = new Map(PALETTE.map((p) => [p, 0]));
    for (const c of COLOUR.values()) if (uses.has(c)) uses.set(c, uses.get(c) + 1);
    const ord = new Map(CORDER.map((c, i) => [c, i]));
    for (const c of [...CORDER].filter((x) => !COLOUR.has(x)).sort((a, b) => C.get(b).pop - C.get(a).pop || ord.get(a) - ord.get(b))) {
        const taken = new Set([...NEAR.get(c)].map((x) => COLOUR.get(x)));
        const free = PALETTE.filter((p) => !taken.has(p));
        const biggest = (p) => Math.max(0, ...[...NEAR.get(c)].filter((x) => COLOUR.get(x) === p).map((x) => C.get(x).pop));
        const pick = free.length ? free.reduce((best, p) => (uses.get(p) < uses.get(best) ? p : best))
            : PALETTE.reduce((best, p) => (biggest(p) < biggest(best) || (biggest(p) === biggest(best) && uses.get(p) < uses.get(best)) ? p : best));
        COLOUR.set(c, pick);
        uses.set(pick, uses.get(pick) + 1);
    }
}
{
    const same = [];
    for (const a of CORDER) for (const b of NEAR.get(a)) if (a < b && COLOUR.get(a) === COLOUR.get(b)) same.push(`${a}-${b} (${Math.trunc(C.get(a).pop / 1000)}K, ${Math.trunc(C.get(b).pop / 1000)}K)`);
    if (same.length) warn(`neighbours sharing a colour: ${same.join(", ")}`);
}
// a new state's colour stands out from every country's (at least 40 apart, red, green and blue as a distance) and from the other
// new states' (30), and its code is no country's: a state formed is never mistaken for another
{
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const apart = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i]));
    for (const f of FORMABLES) if (f.emperor && !EMPIRE.electors?.length) err(`Special coring: only the Emperor may proclaim ${f.name}, but the scenario has no electors`);
    const made = FORMABLES.filter((f) => f.becomes);
    for (const f of made) {
        const { code, colour } = f.becomes;
        if (C.has(code)) err(`Special coring: ${f.name} becomes ${code}, which is a country's code`);
        for (const [c, col] of COLOUR) if (apart(colour, col) < 40) err(`Special coring: ${f.name}'s colour ${colour} is too like ${cname(c)}'s ${col}`);
        for (const g of made) {
            if (g === f) continue;
            if (g.becomes.code === code && (g.becomes.name !== f.becomes.name || g.becomes.colour !== colour)) err(`Special coring: ${f.name} and ${g.name} become ${code} with different names or colours`);
            if (g.becomes.code !== code && apart(colour, g.becomes.colour) < 30) err(`Special coring: ${f.name} and ${g.name} have colours too alike`);
        }
    }
}
check("SCENARIO.md");
const zonePorts = (z) => SIDS.filter((id) => S.get(id).zone === z);
const zoneStraits = (z) => [...SZ.keys()].filter((e) => SZ.get(e) === z).sort(byKey);
const zoneNext = (z) => ZONES.filter((x) => z.next.has(x.name));

// sea lanes: for each pair of neighbouring zones, a way through the water from the one's fleet mark (its name, 14 below: where
// public/js/mirror.js, fleetPoints, draws a fleet at sea) to the other's, kept off the coast where it can — what a fleet sailing
// from the one to the other is drawn along, so that it never crosses land. The shortest way over the two zones' water (the
// ends free within 14 of the marks), pulled as straight as the water allows.
const LANDD = new Uint8Array(W * H).fill(99);         // for the sea, the distance to land, up to 10
{
    const q = [];
    for (let i = 0; i < W * H; i++) if (REG[i]) { LANDD[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) {
        const c = q[h], cx = c % W, cy = (c - cx) / W, d = LANDD[c] + 1;
        if (d > 10) continue;
        for (const [dx, dy] of N4) {
            const u = cx + dx, v = cy + dy;
            if (!inb(u, v)) continue;
            const j = v * W + u;
            if (LANDD[j] <= d) continue;
            LANDD[j] = d;
            q.push(j);
        }
    }
}
const STRETCH = new Map([...ZOFC].map(([c, z]) => [z.name, c]));
function seaPath(a, b, stretches) {
    const [sx, sy, tx, ty] = [a[0], a[1], b[0], b[1]].map(Math.trunc);
    const near = (u, v) => (u - sx) ** 2 + (v - sy) ** 2 < 196 || (u - tx) ** 2 + (v - ty) ** 2 < 196;
    const water = (u, v) => inb(u, v) && !REG[v * W + u] && stretches.has(ZG[v * W + u]);
    const start = sy * W + sx, target = ty * W + tx;
    const cost = new Map([[start, 0]]), par = new Map(), bucket = [[start]];
    let found = false;
    B: for (let c = 0; c < bucket.length; c++) {
        if (!bucket[c]) continue;
        for (const k of bucket[c]) {
            if (cost.get(k) < c) continue;
            if (k === target) { found = true; break B; }
            const x = k % W, y = (k - x) / W;
            for (const [dx, dy, step] of N8) {
                const u = x + dx, v = y + dy;
                if (!inb(u, v) || (!near(u, v) && !water(u, v))) continue;
                const ld = LANDD[v * W + u];
                const nc = c + step + (ld >= 10 ? 0 : (10 - ld) * 4);
                const kk = v * W + u;
                if (cost.has(kk) && cost.get(kk) <= nc) continue;
                cost.set(kk, nc);
                par.set(kk, k);
                (bucket[nc] ||= []).push(kk);
            }
        }
    }
    if (!found) return undefined;
    const p = [];
    for (let k = target; k !== undefined; k = par.get(k)) { const x = k % W; p.unshift([x + 0.5, (k - x) / W + 0.5]); }
    p[0] = [...a];
    p[p.length - 1] = [...b];
    // as straight as the water allows: a leg may not touch land (nor come within 3 of it), but for the ends near the marks
    const legWet = (pa, pb) => {
        const L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
        for (let i = 0; i <= Math.trunc(L); i++) {
            const t = L ? i / L : 0, u = Math.trunc(pa[0] + (pb[0] - pa[0]) * t), v = Math.trunc(pa[1] + (pb[1] - pa[1]) * t);
            if (near(u, v)) continue;
            if (!water(u, v) || LANDD[v * W + u] < 3) return false;
        }
        return true;
    };
    const out = [p[0]];
    for (let i = 0; i < p.length - 1;) {
        let j = p.length - 1;
        while (j > i + 1 && !legWet(p[i], p[j])) j--;
        out.push(p[j]);
        i = j;
    }
    return out;
}
// where fleets standing still are drawn (public/js/mirror.js, fleetPoints) — never on land: in a port, a column out into the
// water it faces, from the nearest water of its zone clear of the coast (the marker below the town's, as before, falls inland on
// a southern coast); at sea, the column below the zone's name, a spot that falls on land or by the coast moved to the nearest
// clear water of the zone. FLEET_SPOTS a place; more fleets than that are drawn on the last spot's line, beyond.
const FLEET_SPOTS = 4, FLEET_GAP = 16, CLEAR = 6;
// the nearest water of sea stretch `stretch` at least `clear` from land and FLEET_GAP from every spot in `taken`, within 80
function wetNear(x, y, stretch, taken = [], clear = CLEAR) {
    const sx = Math.trunc(x), sy = Math.trunc(y), ok = (u, v) => {
        if (!inb(u, v)) return false;
        const k = v * W + u;
        return !REG[k] && ZG[k] === stretch && LANDD[k] >= clear && taken.every((q) => Math.hypot(q[0] - u - 0.5, q[1] - v - 0.5) >= FLEET_GAP);
    };
    for (let r = 0; r <= 80; r++) {
        let best = null, bd = Infinity;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !ok(sx + dx, sy + dy)) continue;
            const d = dx * dx + dy * dy;
            if (d < bd) { bd = d; best = [sx + dx + 0.5, sy + dy + 0.5]; }
        }
        if (best) return best;
    }
    return null;
}
const spot = (q) => q.map((v) => Number(n(v)));
const ZONE_SPOTS = new Map(), HARBOURS = new Map(ZONES.map((z) => [z.name, {}]));
for (const z of ZONES) {
    const c = STRETCH.get(z.name), out = [];
    if (c === undefined) continue;
    for (let i = 0; i < FLEET_SPOTS; i++) {
        const want = [z.x, z.y + 14 + i * FLEET_GAP], k = Math.trunc(want[1]) * W + Math.trunc(want[0]);
        const clearHere = inb(Math.trunc(want[0]), Math.trunc(want[1])) && !REG[k] && ZG[k] === c && LANDD[k] >= CLEAR && out.every((q) => Math.hypot(q[0] - want[0], q[1] - want[1]) >= FLEET_GAP);
        const at = clearHere ? want : wetNear(want[0], want[1], c, out);
        if (at) out.push(at);
    }
    if (!out.length) warn(`sea zone ${z.name}: no clear water below its name for its fleets`);
    ZONE_SPOTS.set(z.name, out.map(spot));
}
for (const id of SIDS) {
    const st = S.get(id);
    if (!st.zone) continue;
    const c = STRETCH.get(st.zone.name), first = c === undefined ? null : wetNear(st.x, st.y, c);
    if (!first) { warn(`port ${id} ${st.name}: no clear water of ${st.zone.name} near it for its fleets`); continue; }
    // outward from the town: each next spot a gap further along the line from the town through the first, or the nearest clear water
    const len = Math.hypot(first[0] - st.x, first[1] - st.y) || 1, dir = [(first[0] - st.x) / len, (first[1] - st.y) / len], out = [first];
    for (let i = 1; i < FLEET_SPOTS; i++) {
        const want = [first[0] + dir[0] * FLEET_GAP * i, first[1] + dir[1] * FLEET_GAP * i];
        const at = wetNear(want[0], want[1], c, out, 3);
        if (at) out.push(at);
    }
    HARBOURS.get(st.zone.name)[id] = out.map(spot);
}

const LANES = new Map(ZONES.map((z) => [z.name, {}]));
// across the map's edge: neighbours, and a lane that runs off the one edge into the next copy of the map (the screen draws the map
// three wide when it wraps), straight from one fleet mark to the other
for (const [a, b] of EDGE) {
    a.next.add(b.name); b.next.add(a.name);
    const pa = ZONE_SPOTS.get(a.name)?.[0] ?? [a.x, a.y + 14], pb = ZONE_SPOTS.get(b.name)?.[0] ?? [b.x, b.y + 14];
    const shift = pa[0] > pb[0] ? W : -W;                                   // a on the right edge: b lies one map further right
    LANES.get(a.name)[b.id] = [pa, [pb[0] + shift, pb[1]]].map((q) => q.map((v) => Number(n(v))));
    LANES.get(b.name)[a.id] = [pb, [pa[0] - shift, pa[1]]].map((q) => q.map((v) => Number(n(v))));
}
for (const z of ZONES) for (const o of zoneNext(z)) {
    if (LANES.get(z.name)[o.id] || !STRETCH.has(z.name) || !STRETCH.has(o.name)) continue;
    // from the one zone's first fleet spot to the other's: where a fleet at sea in each is drawn
    const from = ZONE_SPOTS.get(z.name)?.[0] ?? [z.x, z.y + 14], to = ZONE_SPOTS.get(o.name)?.[0] ?? [o.x, o.y + 14];
    const path = seaPath(from, to, new Set([STRETCH.get(z.name), STRETCH.get(o.name)]));
    if (!path) { warn(`no way by sea from ${z.name} to ${o.name}: a fleet between them is drawn in a straight line`); continue; }
    const pts = path.map((q) => q.map((v) => Number(n(v))));
    LANES.get(z.name)[o.id] = pts;
    LANES.get(o.name)[z.id] = [...pts].reverse();
}

// which sea zone each square of SEA_CELL pixels is — its middle pixel's — for the game page to tell which zone a click on the sea
// is in (public/js/mirror.js, seaZoneAt): the zones' index in seaZones plus one, 0 for land or unnamed water, row by row, as
// runs, one string to keep scenario.json short: "zone,how many,zone,how many,…"
const SEA_CELL = 4, SEA_GRID = { cell: SEA_CELL, cols: Math.ceil(W / SEA_CELL), rows: Math.ceil(H / SEA_CELL), runs: [] }, ZONE_CELLS = new Map();
{
    const index = new Map(ZONES.map((z, i) => [z, i + 1]));
    let last = -1, count = 0;
    for (let r = 0; r < SEA_GRID.rows; r++) for (let c = 0; c < SEA_GRID.cols; c++) {
        const x = Math.min(W - 1, c * SEA_CELL + SEA_CELL / 2), y = Math.min(H - 1, r * SEA_CELL + SEA_CELL / 2), i = y * W + x;
        const zone = REG[i] ? 0 : index.get(ZOFC.get(ZG[i])) ?? 0;
        if (zone === last) count++;
        else { if (count) SEA_GRID.runs.push(last, count); last = zone; count = 1; }
    }
    if (count) SEA_GRID.runs.push(last, count);
    // (each zone's squares, for its size below)
    for (let i = 0; i < SEA_GRID.runs.length; i += 2) if (SEA_GRID.runs[i] > 0) ZONE_CELLS.set(ZONES[SEA_GRID.runs[i] - 1].name, (ZONE_CELLS.get(ZONES[SEA_GRID.runs[i] - 1].name) ?? 0) + SEA_GRID.runs[i + 1]);
    SEA_GRID.runs = SEA_GRID.runs.join(",");
}
// "Sea zones take time by their size" (RULES.md §8; TODO.md #67): a fleet's or an army's hop into a zone takes the scenario's months a zone
// times the zone's breadth against the middling zone's — the square root of its area against the median's — between half and three times
// that, to a quarter of a month: the Ligurian Sea crossed in weeks, the Indian Ocean in a season. Without the line, every zone the same
const SIZED = /[Ss]ea zones take time by their size/.test(doc.join(" ")), ZONE_MONTHS = new Map();
if (SIZED) {
    const cells = ZONES.map((z) => ZONE_CELLS.get(z.name) ?? 0).filter((n) => n > 0).sort((a, b) => a - b), median = cells[Math.floor(cells.length / 2)] || 1;
    for (const z of ZONES) {
        const k = Math.sqrt((ZONE_CELLS.get(z.name) ?? median) / median);
        ZONE_MONTHS.set(z.name, Math.round(4 * DELAY.fleet * Math.min(3, Math.max(0.5, k))) / 4);
    }
}

const json = {
    source: `Generated by tools/map.js from ${DIR}/SCENARIO.md and ${DIR}/map-base.svg. Do not edit.`,
    ...(ABOUT ? { about: ABOUT } : {}),
    scaleX: Number(XS), ...(WSCALE ? { warmongerScale: Number(WSCALE) } : {}), armySpeed: SPEEDN, fleetHopMonths: DELAY.fleet, straitShips: STRAITN,
    map: { svg: "map.svg", width: W, height: H },
    countries: CORDER.map((code) => {
        const c = C.get(code);
        return { code, name: CN.get(code), capital: CAP.get(code), colour: COLOUR.get(code), settlements: c.ids, pop: c.pop, army: c.army, ships: c.ships, ...(c.navy ? { navy: c.navy } : {}), hre: c.hrestate,
            ...(CHARACTER.has(code) ? { character: CHARACTER.get(code) } : {}), ...(RELIGION.has(code) ? { religion: RELIGION.get(code) } : {}), ...(LEANS.has(code) ? { leans: true } : {}), ...(BULWARKS.has(code) ? { bulwark: true } : {}), ...(REVENUE.has(code) ? { revenue: REVENUE.get(code) } : {}),
            ...(ARMS.has(code) ? { arms: ARMS.get(code).arms, without: ARMS.get(code).without } : {}),
            ...(INDIES.has(code) ? { indies: true } : {}), ...(NOMADS.has(code) ? { nomad: true } : {}) };
    }),
    settlements: SIDS.map((id) => {
        const s = S.get(id);
        return { id, name: s.name, abbr: ABBR.get(id), label: LANDLABEL.get(id), country: s.site ? null : s.country, type: s.site ? "site" : s.city ? "city" : "town", pop: s.pop, ...(s.site ? { site: true } : {}), port: s.port, river: s.river, hre: s.hre, ...(s.italy ? { italy: true } : {}),
            x: s.x, y: s.y, land: `land-${id}`, seaZone: s.zone ? s.zone.id : null, borders: s.nb.map(Number).sort(num), straits: s.st.map(Number).sort(num),
            ...(FAITH.has(id) ? { faith: FAITH.get(id) } : {}), ...(WALLS.has(id) ? { walls: true } : {}), ...(UNIVERSITIES.has(id) ? { university: true } : {}), ...(TREASURE.get(id) ?? {}) };
    }),
    routes: [...LAND, ...STRAIT].sort(byKey).map((e) => {
        const [a, b] = e.split("-").map(Number), strait = STRAIT.has(e), legs = RLEGS.get(e);
        return { id: `route-${e}`, from: a, to: b, type: strait ? "strait" : "land", length: Number(n(RLEN.get(e))),
            years: strait ? null : Number(YEARS.get(e).toFixed(2)),
            legs: legs ? [0, 1].map((i) => ({ length: Number(n(legs[i])), years: Number(LEGYEARS.get(e)[i].toFixed(2)) })) : null,
            pass: VIA.has(e) ? VIA.get(e).id : null, seaZone: SZ.has(e) ? SZ.get(e).id : null, crossesRiver: Boolean(CROSS.get(e)),
            points: DPATH.get(e).map((p) => p.map((v) => Number(n(v)))) };
    }),
    passes: PASSES.map((p) => ({ id: p.id, x: p.x, y: p.y, land: p.owner, routes: p.routes })),
    formables: FORMABLES,
    rivalries: RIVALRIES,
    achievements: ACHIEVEMENTS,
    ...(EDGE.length ? { wrap: true } : {}),
    ...(SEA_LANES ? { seaLanes: SEA_LANES } : {}), ...(RISE_YEARS ? { riseYears: RISE_YEARS } : {}), ...(KEEP_VASSALS ? { keepVassals: true } : {}), ...(TORDESILLAS ? { tordesillas: TORDESILLAS } : {}), ...(Object.keys(NO_DEMANDS).length ? { noDemandsUntil: NO_DEMANDS } : {}), ...(Object.keys(OUT_OF_REACH).length ? { outOfReach: OUT_OF_REACH } : {}), ...(DEMAND_BRIDGE_YEARS ? { demandBridgeYears: DEMAND_BRIDGE_YEARS } : {}), ...(DEFAULT_SEIZES ? { defaultSeizes: true } : {}), victory: VICTORY, ...(Object.keys(RESEARCH).length ? { research: RESEARCH } : {}), ...(COMMERCE ? { commerce: { leans: [...COMMERCE_LEANS].sort() } } : {}), ...(TRADE_POSTS ? { tradePosts: true } : {}), ...(REGIONAL_UPRISINGS ? { regionalUprisings: true } : {}), ...(Object.keys(SEA_BANS).length ? { seaBans: SEA_BANS } : {}), ...(Object.keys(TRIBUTARIES).length ? { tributaries: TRIBUTARIES } : {}), ...(CONTENT.size ? { content: [...CONTENT].sort() } : {}), ...(Object.keys(CONTENT_UNTIL).length ? { contentUntil: CONTENT_UNTIL } : {}), ...(Object.keys(CONTENT_FROM).length ? { contentFrom: CONTENT_FROM } : {}), ...(EVENTS.length ? { events: EVENTS } : {}), ...(Object.keys(INQUISITION).length ? { inquisition: INQUISITION } : {}), ...(Object.keys(NAMES).length ? { names: NAMES } : {}), ...(ATLANTIC.length ? { atlantic: ATLANTIC.sort((a, b) => a - b) } : {}), ...(TOLERANT.size ? { tolerant: [...TOLERANT].sort() } : {}), ...(NEVER_SUBJECT.size ? { neverSubject: [...NEVER_SUBJECT].sort() } : {}), ...(GROWTH_CEILING.inland ? { growthCeiling: GROWTH_CEILING } : {}),
    // "Missionaries may be sent" (RULES.md §2, Converting): missions, and traditional towns converting by themselves
    ...(/Missionaries may be sent/.test(PROSE) ? { missions: true } : {}), ...(INDIES_FIRST.countries ? { indiesFirst: INDIES_FIRST } : {}), ...(OVERSEAS_FROM.countries ? { overseasFrom: OVERSEAS_FROM } : {}), empire: EMPIRE, start: START, ...(DYING.length ? { dying: DYING.map((g) => ({ ...g, peoples: [...g.peoples].sort() })) } : {}),
    seaZones: ZONES.map((z) => ({ id: z.id, name: z.name, label: { x: z.x, y: z.y }, ports: zonePorts(z), straits: zoneStraits(z), next: zoneNext(z).map((x) => x.id), lanes: LANES.get(z.name),
        fleets: ZONE_SPOTS.get(z.name) ?? [], harbours: HARBOURS.get(z.name), ...(OCEAN.has(z.name) ? { ocean: true } : {}), ...(ZONE_MONTHS.has(z.name) ? { months: ZONE_MONTHS.get(z.name) } : {}) })),
    seaGrid: SEA_GRID,
};
fs.writeFileSync(JSONF, JSON.stringify(json, null, 1) + "\n");

// roads that make no sense, as drawn: a road A–C passing close by a settlement B that has roads to both A and C, the way
// through B hardly longer (take A–C out of Borders: the way leads through B); the longest side of a thin triangle of roads (an
// angle under 25°) when the way round by the third is at most 10% longer; a road over water (6 units or more off every land);
// and two roads crossing with no settlement there
{
    const land = json.routes.filter((r) => r.type === "land"), at = (id) => [S.get(id).x, S.get(id).y];
    const road = new Set(land.map((r) => ekey(r.from, r.to)));
    const line = (r) => (r.points?.length ? r.points : [at(r.from), at(r.to)]);
    const near = (p, a, b) => {
        const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1)));
        return { d: Math.hypot(a[0] + t * vx - p[0], a[1] + t * vy - p[1]), t };
    };
    for (const r of land) {
        const a = at(r.from), c = at(r.to), ac = Math.hypot(a[0] - c[0], a[1] - c[1]), drawn = line(r);
        for (const b of SIDS) {
            if (b === r.from || b === r.to || !road.has(ekey(r.from, b)) || !road.has(ekey(b, r.to))) continue;
            const p = at(b), via = Math.hypot(a[0] - p[0], a[1] - p[1]) + Math.hypot(p[0] - c[0], p[1] - c[1]), { t } = near(p, a, c);
            const d = Math.min(...drawn.slice(1).map((q, i) => near(p, drawn[i], q).d));
            if (t > 0.15 && t < 0.85 && d < Math.max(18, 0.2 * ac) && via <= 1.15 * ac) warn(`road ${ekey(r.from, r.to)} passes ${Math.round(d)} from ${b} ${S.get(b).name}, whose roads to both ends are hardly longer -- take it out of Borders`);
        }
    }
    const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const angleAt = (v, p, q) => Math.acos(Math.max(-1, Math.min(1, ((p[0] - v[0]) * (q[0] - v[0]) + (p[1] - v[1]) * (q[1] - v[1])) / (len(v, p) * len(v, q) || 1)))) * 180 / Math.PI;
    const nbOf = new Map(SIDS.map((id) => [id, new Set()]));
    for (const r of land) { nbOf.get(r.from).add(r.to); nbOf.get(r.to).add(r.from); }
    const thin = new Set();
    for (const a of SIDS) for (const b of nbOf.get(a)) for (const c of nbOf.get(a)) {
        if (!(a < b && b < c) || !nbOf.get(b).has(c)) continue;
        const [pa, pb, pc] = [at(a), at(b), at(c)];
        if (Math.min(angleAt(pa, pb, pc), angleAt(pb, pa, pc), angleAt(pc, pa, pb)) >= 25) continue;
        const sides = [[a, b, c], [b, c, a], [a, c, b]].map(([p, q, o]) => ({ p, q, o, l: len(at(p), at(q)) })).sort((x, y) => y.l - x.l);
        const [L] = sides;
        if (VIA.has(ekey(L.p, L.q))) continue;                     // a road through a pass goes by the pass, not the straight line
        if (sides[1].l + sides[2].l <= 1.1 * L.l && !thin.has(ekey(L.p, L.q))) {
            thin.add(ekey(L.p, L.q));
            warn(`road ${ekey(L.p, L.q)} is the long side of a thin triangle: by ${L.o} ${S.get(L.o).name} it is hardly longer -- take it out of Borders`);
        }
    }
    // over water: points of the drawn line 2 units apart, on no land and no waste
    const rings = [...[...LANDS.values()].flat(), ...WASTES].map((ring) => {
        const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
        return { ring, box: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] };
    });
    const inRing = (p, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
    const dry = (p) => rings.some((g) => p[0] >= g.box[0] && p[0] <= g.box[2] && p[1] >= g.box[1] && p[1] <= g.box[3] && inRing(p, g.ring));
    for (const r of land) {
        const l = line(r);
        let run = 0, worst = 0;
        for (let i = 1; i < l.length; i++) {
            const n = Math.max(1, Math.ceil(len(l[i - 1], l[i]) / 2)), step = len(l[i - 1], l[i]) / n;
            for (let k = 0; k <= n; k++) {
                const p = [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / n, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / n];
                if (dry(p)) run = 0; else worst = Math.max(worst, run += step);
            }
        }
        if (worst >= 6) warn(`road ${ekey(r.from, r.to)} crosses ${Math.round(worst)} units of water -- take it out of Borders, or make it a strait`);
    }
    const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    const cross = (p, q, r, s) => side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
    for (let i = 0; i < land.length; i++) for (let j = i + 1; j < land.length; j++) {
        const x = land[i], y = land[j];
        if (new Set([x.from, x.to, y.from, y.to]).size < 4) continue;
        const lx = line(x), ly = line(y);
        if (lx.slice(1).some((p, m) => ly.slice(1).some((q, n) => cross(lx[m], p, ly[n], q)))) warn(`roads ${ekey(x.from, x.to)} and ${ekey(y.from, y.to)} cross with no settlement there -- take one out of Borders`);
    }
}

{
    const [, rows, i, j] = table("Countries");
    // the Colour column stays only if the table has one; what is written in it is kept as it was
    const given = new Map(rows.map((r) => [r.Code, r.Colour ?? ""]));
    const t = HAS_COLOUR
        ? ["| Code | Country | Capital | Colour | Settlements | Pop | Army | Ships | HRE |", "|---|---|---|---|---|---|---|---|---|"]
        : ["| Code | Country | Capital | Settlements | Pop | Army | Ships | HRE |", "|---|---|---|---|---|---|---|---|"];
    for (const k of CORDER) {
        const c = C.get(k);
        t.push(`| ${k} | ${CN.get(k)} | ${CAP.get(k)} ${S.get(CAP.get(k)).name} |${HAS_COLOUR ? ` ${given.get(k)} |` : ""} ${c.ids.join(", ")} | ${Math.trunc(c.pop / 1000)}K | ${fmt(c.army)} | ${c.ships || "—"} | ${{ all: "✓", part: "part", none: "—" }[c.hrestate]} |`);
    }
    doc.splice(i, j - i + 1, ...t);
}
{
    const [, , i, j] = table("Sea zones");
    const t = ["| Zone | X | Y | Ports | Straits | Next to |", "|---|---|---|---|---|---|"];
    for (const z of ZONES) t.push(`| ${z.name} | ${z.x} | ${z.y} | ${zonePorts(z).join(", ") || "—"} | ${zoneStraits(z).join(", ") || "—"} | ${zoneNext(z).map((x) => x.name).join(", ") || "—"} |`);
    doc.splice(i, j - i + 1, ...t);
}
{
    const [, , i, j] = table("Mountain passes");
    const t = ["| Pass | X | Y | Routes | In the land of | Owner at start |", "|---|---|---|---|---|---|"];
    for (const p of PASSES) t.push(`| ${p.id} | ${p.x} | ${p.y} | ${p.routes.join(", ")} | ${p.owner} ${S.get(p.owner).name} | ${cname(LC[p.owner])} |`);
    doc.splice(i, j - i + 1, ...t);
}
if (MODE === "mountains") {
    const [s, e] = section("Mountains");
    const f = [];
    for (let i = s; i <= e; i++) if (/^```/.test(doc[i])) f.push(i);
    const p = [...placed], l = [];
    while (p.length) l.push(p.splice(0, 8).map((q) => `${q[0]},${q[1]}`).join("  "));
    doc.splice(f[0] + 1, f[1] - f[0] - 1, ...l);
}
function generated(name, ...body) {
    const s = doc.indexOf(`<!-- generated:${name} -->`);
    if (s < 0) die(`SCENARIO.md: no <!-- generated:${name} --> marker`);
    let e = s + 1;
    while (e < doc.length && doc[e] !== "<!-- /generated -->") e++;
    if (e >= doc.length) die(`SCENARIO.md: <!-- generated:${name} --> is not closed`);
    doc.splice(s + 1, e - s - 1, ...body);
}
const cities = SIDS.filter((id) => S.get(id).city);
let pop = 0;
for (const c of C.values()) pop += c.pop;
const ord = new Map(CORDER.map((c, i) => [c, i]));
const naval = CORDER.filter((c) => C.get(c).ships).sort((a, b) => C.get(b).ships - C.get(a).ships || ord.get(a) - ord.get(b));
let ships = 0;
for (const c of naval) ships += C.get(c).ships;
generated("summary", `${SIDS.length} settlements (${cities.length} cities, ${SIDS.length - cities.length} towns) · ${CORDER.length} countries · ${fmt(pop)} people · ${LAND.size} land routes, ${STRAIT.size} straits, ${PASSES.length} mountain passes`);
const bypop = new Map();
for (const c of CORDER) { const p = C.get(c).pop; if (!bypop.has(p)) bypop.set(p, []); bypop.get(p).push(c); }
const hre = SIDS.filter((id) => S.get(id).hre), hrec = CORDER.filter((c) => C.get(c).hre), onriver = SIDS.filter((id) => S.get(id).river);
const crossing = [...CROSS.keys()].filter((e) => CROSS.get(e)).sort(byKey);
const ports = SIDS.filter((id) => S.get(id).port);
const months = (k) => (k === 1 ? "" : "s");
const marching = (() => {
    const y = [...LAND].map((e) => YEARS.get(e)).sort(num), p = [...LAND].filter((e) => VIA.has(e)).map((e) => YEARS.get(e)).sort(num);
    const f = (v) => (v ?? 0).toFixed(2);
    return `**Marching** at ${SPEED} map units a year, +${DELAY.river} month${months(DELAY.river)} per river crossing, +${DELAY.pass} per leg to or from a pass: `
        + `a route takes ${f(y[0])}–${f(y[y.length - 1])} years (median ${f(y[Math.trunc((y.length - 1) / 2)])}); through a pass ${f(p[0])}–${f(p[p.length - 1])}.`;
})();
const sailing = (() => {                              // the two sea zones furthest apart, in hops
    let far = 0, pair = ["", ""];
    for (const z of ZONES) {
        const d = new Map([[z.name, 0]]), q = [z];
        while (q.length) {
            const c = q.shift();
            for (const nb of zoneNext(c)) {
                if (d.has(nb.name)) continue;
                d.set(nb.name, d.get(c.name) + 1);
                q.push(nb);
                if (d.get(nb.name) > far) { far = d.get(nb.name); pair = [z.name, nb.name]; }
            }
        }
    }
    if (SIZED) {                                       // by their size: the quickest and slowest zones to enter, and the median
        const m = [...ZONE_MONTHS.values()].sort((x, y) => x - y), name = (v) => [...ZONE_MONTHS].find(([, w]) => w === v)[0];
        return `**Sailing:** by the zones' size (RULES.md §8) — ${m[0]} months to enter the smallest (${name(m[0])}), ${m[m.length - 1]} the largest (${name(m[m.length - 1])}), ${m[Math.floor(m.length / 2)]} the middling; the furthest apart, ${pair[0]} and ${pair[1]}, are ${far} hops.`;
    }
    return `**Sailing:** ${DELAY.fleet} months to a neighbouring sea zone (RULES.md §8); the furthest apart, ${pair[0]} and ${pair[1]}, are ${far} hops (${far * DELAY.fleet} months).`;
})();
const navalRows = naval.map((c) => {
    const home = new Set(C.get(c).ports.map((id) => S.get(id).zone.name)), nn = C.get(c).ships;
    const st = [...SZ.keys()].filter((e) => home.has(SZ.get(e).name)).sort(byKey);
    const zn = new Set(st.map((e) => SZ.get(e).name)).size, sts = st.join(", ");
    const can = !st.length ? "no — no strait in its zones"
        : nn < STRAITN ? `no — too few ships for ${sts}`
            : nn < STRAITN * zn ? (nn === STRAITN ? `**exactly**: ${sts}` : `yes: ${sts}`) + ` — one zone at a time (${STRAITN} ships in each)`
                : nn === STRAITN ? `**exactly**: ${sts}` : `yes: ${sts}`;
    return `| ${cname(c)} | ${C.get(c).ports.join(", ")} | ${ZONES.filter((z) => home.has(z.name)).map((z) => z.name).join(", ")} | ${Math.trunc(nn)} | ${can} |`;
});
generated("overview",
    `**Cities (20K):** ${cities.join(", ")} — all other settlements are towns (10K).`, "",
    `**HRE settlements (${hre.length}):** ${ranges(hre)} — held by ${hrec.length} of the ${CORDER.length} countries.`, "",
    `**Ports (${ports.length}):** ${ports.join(", ")} — on the coast; grow +0.5% more (RULES.md §2).`, "",
    `**On a river (${onriver.length}):** ${onriver.join(", ")} — within ${RIVER_NEAR}px of a river on the map; grow +0.5% more (RULES.md §2).`, "",
    `**Routes crossing a river (${crossing.length}):** ${crossing.join(", ")} — +${DELAY.river} month${months(DELAY.river)} to march for each crossing (RULES.md §8).`, "",
    marching, "",
    "| Pop | Countries |", "|---|---|",
    ...[...bypop.keys()].sort((a, b) => b - a).map((p) => `| ${Math.trunc(p / 1000)}K | ${bypop.get(p).length}: ${bypop.get(p).map(cname).join(" · ")} |`), "",
    sailing, "",
    `**Naval powers:** ${naval.length} countries, ${ships} ships. Crossing a strait needs ${STRAITN} ships (${SHIPSN ? "this map's own number" : "10 × x"}) in the sea zone the strait lies in (RULES.md §8), `
        + `so at the start a country can only cross the straits of its own ports' zones; for any other it must first sail ${STRAITN} ships there. `
        + `A voyage by sea lane, to a port up to ${SEA_LANES ? ["", "one", "two", "three", "four", "five", "six", "seven", "eight"][SEA_LANES] ?? SEA_LANES : "three"} zones off, needs ${STRAITN} at each end, and no enemy fleet at sea on the way.`, "",
    "| Country | Ports held | Home zones | Ships | Can cross straits? |", "|---|---|---|---|---|",
    ...navalRows);
fs.writeFileSync(DOC, doc.map((l) => l + "\n").join(""));

// ---------- report ----------
console.log(`${SIDS.length} settlements, ${CORDER.length} countries, ${LAND.size} land routes (${crossing.length} cross a river), ${STRAIT.size} straits, ${PASSES.length} passes, ${placed.length} mountains, ${RIVERS.length} rivers -> ${DIR}/map.svg, ${DIR}/scenario.json`);
for (const p of PASSES) console.log(`${p.id} at ${p.x},${p.y}: land of ${p.owner} ${S.get(p.owner).name} (${cname(LC[p.owner])})`);
console.log(`names: ${SIDS.length - CROWDED.length} placed clear of everything${CROWDED.length ? `, ${CROWDED.length} touching something (${CROWDED.join(", ")})` : ""}`);
if (BENT.sea.size) console.log(`bent around the sea: ${[...BENT.sea].sort(byKey).join(", ")}`);
if (BENT.country.size) console.log(`bent around other countries: ${[...BENT.country].sort(byKey).join(", ")}`);
if (BENT.tight.size) console.log(`squeezed through a point where the lands barely touch: ${[...BENT.tight].sort(byKey).join(", ")}`);
if (DRAWN.bent.size) console.log(`drawn around third lands: ${DRAWN.bent.size} roads${DRAWN.tight.size ? `, ${DRAWN.tight.size} squeezed through a narrow point` : ""}`);
if (touching.length) warn(`${touching.length} mountain(s) touch something: ${touching.map((p) => `${p[0]},${p[1]}`).join(" ")} -- run \`node tools/map.js ${DIR === DEFAULT_DIR ? "" : DIR + " "}mountains\``);
if (MODE === "mountains") {
    const moved = placed.filter((q) => !PEAKS.some((p) => p[0] === q[0] && p[1] === q[1])).length;
    console.log(`mountains: ${placed.length - moved} kept, ${moved} moved, ${dropped.length} dropped${dropped.length ? " (no clear spot near " + dropped.map((p) => `${p[0]},${p[1]}`).join(" ") + ")" : ""}`);
}
