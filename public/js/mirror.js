// The browser's copy of the game and the geometry of drawing it: the state kept up to date from each day's
// changes (src/game/view.js), where an army stands or marches on the map, the roads an order would take.
// Pure functions, no DOM, so the tests run them in Node.
import { apply as applyPatch, applyList, isList, isPatch } from "./patch.js";

// one day's public changes into the mirrored state: a thing new to the page whole, one it has as a patch of what changed of it
// (patch.js), one gone as null; the blobs whole or patched
export function applyChanges(state, changes) {
    state.day = changes.day;
    for (const name of ["armies", "fleets", "settlements", "posts"]) {
        for (const [id, x] of Object.entries(changes[name] ?? {})) {
            if (x === null) delete state[name][id];
            else if (isPatch(x)) state[name][id] = applyPatch(state[name][id] ?? {}, x.$p);
            else state[name][id] = x;
        }
    }
    for (const [code, c] of Object.entries(changes.countries ?? {})) {
        if (c === null) delete state.countries[code];               // an uprising that is over
        else if (isPatch(c)) state.countries[code] = applyPatch(state.countries[code] ?? {}, c.$p);
        else state.countries[code] = { ...state.countries[code], ...c };
    }
    if (changes.wars) state.wars = changes.wars;
    const blob = (name) => (isPatch(changes[name]) ? applyPatch(state[name] ?? {}, changes[name].$p) : isList(changes[name]) ? applyList(state[name] ?? [], changes[name]) : changes[name]);
    for (const name of ["agreements", "warInfo", "memory", "empire"]) if (changes[name]) state[name] = blob(name);
    for (const name of ["winner", "mercenaries", "victory", "holding", "score"]) if (name in changes) state[name] = blob(name);
    for (const name of ["tradePosts", "history", "dying"]) if (name in changes) state[name] = blob(name) ?? undefined;
}

// one's own country's private changes (its treasury)
export function applyPrivate(state, code, changes) {
    if (isPatch(changes)) applyPatch(state.countries[code] ??= {}, changes.$p);
    else state.countries[code] = { ...state.countries[code], ...changes };
}

// every leg's line on the map, both ways: "37>48" -> [[x, y], ...]. A route through a pass is split at the pass.
export function buildLegs(scenario) {
    const legs = new Map(), passes = new Map(scenario.passes.map((p) => [p.id, p]));
    const xy = new Map(scenario.settlements.map((s) => [String(s.id), [s.x, s.y]]));
    for (const p of scenario.passes) xy.set(p.id, [p.x, p.y]);
    const add = (a, b, pts) => {
        if (legs.has(`${a}>${b}`)) return;
        legs.set(`${a}>${b}`, pts);
        legs.set(`${b}>${a}`, [...pts].reverse());
    };
    for (const r of scenario.routes) {
        if (r.type !== "land") continue;
        const a = String(r.from), b = String(r.to);
        if (r.pass) {
            const p = passes.get(r.pass), i = r.points.findIndex((q) => q[0] === p.x && q[1] === p.y);
            if (i > 0) {
                add(a, r.pass, r.points.slice(0, i + 1));
                add(r.pass, b, r.points.slice(i));
            } else {
                add(a, r.pass, [xy.get(a), xy.get(r.pass)]);
                add(r.pass, b, [xy.get(r.pass), xy.get(b)]);
            }
        } else add(a, b, r.points);
    }
    // a voyage by sea lane (RULES.md §8): from the port out to its zone, along the lanes fleets sail between the zones of the way,
    // and in to the port it lands at — through the zones given (a march's), or the fewest (a route planned)
    const zones = new Map((scenario.seaZones ?? []).map((z) => [z.id, z])), zoneOf = new Map(scenario.settlements.map((s) => [String(s.id), s.seaZone]));
    legs.voyage = (a, b, way = null) => {
        const path = way ?? shortestZones(zones, zoneOf.get(a), zoneOf.get(b));
        const pts = [xy.get(a)];
        if (!path?.length) return [...pts, xy.get(b)];
        const label = (z) => [zones.get(z).label.x, zones.get(z).label.y];
        pts.push(label(path[0]));
        for (let i = 0; i + 1 < path.length; i++) pts.push(...(zones.get(path[i]).lanes?.[path[i + 1]]?.slice(1) ?? [label(path[i + 1])]));
        return [...pts, xy.get(b)];
    };
    return legs;
}

// the fewest zones from one sea zone to another, both counted, by the zones next to each (first by id among equals); null if none
function shortestZones(zones, from, to) {
    if (!from || !to) return null;
    const back = new Map([[from, null]]);
    for (let ring = [from]; ring.length && !back.has(to);) {
        const next = [];
        for (const z of ring) for (const n of [...(zones.get(z)?.next ?? [])].sort()) if (!back.has(n)) { back.set(n, z); next.push(n); }
        ring = next;
    }
    if (!back.has(to)) return null;
    const out = [];
    for (let z = to; z !== null; z = back.get(z)) out.unshift(z);
    return out;
}

const clamp01 = (f) => Math.min(1, Math.max(0, f));
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

// the point a fraction `f` of the way along a line, and the line from there on
export function along(points, f) {
    const lengths = points.slice(1).map((p, i) => dist(points[i], p));
    let left = clamp01(f) * lengths.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lengths.length; i++) {
        if (left <= lengths[i] || i === lengths.length - 1) {
            const t = lengths[i] ? Math.min(1, left / lengths[i]) : 0;
            const at = [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t];
            return { at, rest: [at, ...points.slice(i + 1)] };
        }
        left -= lengths[i];
    }
    return { at: points[0], rest: points };
}

export const progress = (march, day) => clamp01((day - march.start) / (march.end - march.start));

// where an army is drawn on `day` (a fraction of a day between ticks): its place, or along its leg
export function armyPoint(army, day, legs, nodes) {
    if (army.at) { const n = nodes.get(army.at); return [n.x, n.y]; }
    const pts = army.march.sea ? legs.voyage?.(army.march.from, army.march.to, army.march.sea) : legs.get(`${army.march.from}>${army.march.to}`);
    return pts ? along(pts, progress(army.march, day)).at : [nodes.get(army.march.to).x, nodes.get(army.march.to).y];
}

// the line of a route from where an army is now along `path` (the places it will reach, as the engine's route
// finding gives them): from a place, or from a point on its leg — onwards, or back the way it came
export function routeLine(army, path, day, legs, nodes) {
    const pts = [];
    let from;
    if (army.at) {
        from = army.at;
        pts.push([nodes.get(from).x, nodes.get(from).y]);
    } else {
        const m = army.march, f = progress(m, day);
        const back = path[0] === m.from;
        const leg = m.sea ? (back ? legs.voyage(m.to, m.from, [...m.sea].reverse()) : legs.voyage(m.from, m.to, m.sea))
            : back ? legs.get(`${m.to}>${m.from}`) : legs.get(`${m.from}>${m.to}`);
        pts.push(...along(leg, back ? 1 - f : f).rest);
        from = path[0];
        path = path.slice(1);
    }
    for (const k of path) {
        // no leg between two ports: a voyage, drawn by sea (buildLegs)
        const leg = legs.get(`${from}>${k}`) ?? (nodes.get(from).port && nodes.get(k).port && legs.voyage?.(from, k))
            ?? [[nodes.get(from).x, nodes.get(from).y], [nodes.get(k).x, nodes.get(k).y]];
        pts.push(...leg.slice(1));
        from = k;
    }
    return pts;
}

// "750", "1.2k", "12k"
export function formatMen(n) {
    if (n < 1000) return String(n);
    if (n < 10000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
    return `${Math.round(n / 1000)}k`;
}

// an army or a fleet as a player tells it from another: by what it is, not by the number the game keeps it under (the merge
// buttons) — "12k men, 40 cannons"; "24 ships: 12 cogs, 12 carracks"
export function armyStrength(a) {
    const men = Object.values(a.men).reduce((n, x) => n + x, 0);                // mercenaries among them
    return `${formatMen(Math.round(men))} men${a.cannons ? `, ${formatNumber(a.cannons)} cannon${a.cannons === 1 ? "" : "s"}` : ""}`;
}
const SHIP_WORDS = { cogs: ["cog", "cogs"], carracks: ["carrack", "carracks"], galleons: ["galleon", "galleons"], menOfWar: ["man-of-war", "men-of-war"] };
export function fleetStrength(f) {
    const kinds = Object.entries(f.ships).filter(([, n]) => n > 0);
    const total = kinds.reduce((n, [, k]) => n + k, 0);
    const word = ([kind, n]) => `${n} ${SHIP_WORDS[kind]?.[n === 1 ? 0 : 1] ?? kind}`;
    return `${total} ship${total === 1 ? "" : "s"}${kinds.length > 1 ? `: ${kinds.map(word).join(", ")}` : kinds.length ? ` (${SHIP_WORDS[kinds[0][0]]?.[1] ?? kinds[0][0]})` : ""}`;
}

// a whole number with thousands separated: "1,060,000"
export const formatNumber = (n) => Math.round(n).toLocaleString("en-GB");

// money in a few characters, for a phone's slim bar: 980, 12K, 123K, 1.2M, 12M — a minus sign before a debt
export function shortMoney(n) {
    const a = Math.abs(n), sign = n < 0 ? "−" : "";
    if (a < 1000) return sign + Math.round(a);
    if (a < 1e6) return sign + (a < 1e4 ? (Math.floor(a / 100) / 10).toFixed(1).replace(/\.0$/, "") : Math.floor(a / 1000)) + "K";
    return sign + (a < 1e7 ? (Math.floor(a / 1e5) / 10).toFixed(1).replace(/\.0$/, "") : Math.floor(a / 1e6)) + "M";
}

// a date in few characters: "3 Mar 1452"
export const shortDate = (longText) => longText.replace(/^(\d+) (\w{3})\w* (\d+)$/, "$1 $2 $3");

// where each fleet is drawn on `day`: in a port, a column out into the water it faces (scenario.json, seaZones[].harbours); at
// sea, a column below its zone's name, kept off land (seaZones[].fleets) — or, blockading, off the port it shuts; on its way, along the sea lane between the two zones'
// first spots (seaZones[].lanes) — a Map from fleet id to [x, y]. tools/map.js finds the spots in clear water; a map without them
// gets the old ones, below the port's marker and the zone's name. More fleets than spots go on along the column's line.
const column = (spots, i) => {
    if (i < spots.length) return spots[i];
    const last = spots[spots.length - 1], prev = spots[spots.length - 2] ?? [last[0], last[1] - 16], k = i - spots.length + 1;
    return [last[0] + (last[0] - prev[0]) * k, last[1] + (last[1] - prev[1]) * k];
};
export function fleetPoints(state, nodes, zones, day) {
    const out = new Map(), slots = new Map();
    const slot = (key) => { const i = slots.get(key) ?? 0; slots.set(key, i + 1); return i; };
    const zoneAt = (id, i) => {
        const z = zones.get(id);
        return z.fleets?.length ? column(z.fleets, i) : [z.label.x, z.label.y + 14 + i * 16];
    };
    for (const f of Object.values(state.fleets)) {
        if (f.moving) {
            // along the sea lane between the two zones (tools/map.js: through the water, never across land), or straight
            const from = zoneAt(f.zone, 0), to = zoneAt(f.moving.to, 0), t = clamp01((day - f.moving.start) / (f.moving.end - f.moving.start));
            const lane = zones.get(f.zone).lanes?.[f.moving.to];
            out.set(f.id, lane?.length >= 2 ? along(lane, t).at : [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
        } else if (f.port) {
            const n = nodes.get(String(f.port)), spots = zones.get(n.zone)?.harbours?.[f.port], i = slot(`p${f.port}`);
            out.set(f.id, spots?.length ? column(spots, i) : [n.x - 8, n.y + 20 + i * 16]);
        } else if (f.order?.type === "blockade" && zones.get(f.zone).harbours?.[f.order.port]?.length) {
            // blockading: off the port it shuts, on the outer spots of the port's column (its own fleets take the inner ones)
            out.set(f.id, column(zones.get(f.zone).harbours[f.order.port].slice(2), slot(`b${f.order.port}`)));
        } else out.set(f.id, zoneAt(f.zone, slot(`z${f.zone}`)));
    }
    return out;
}

// the tab a selection on the map opens (design.md, "The game screen"): an army or a fleet its panel on the Map tab, one of the
// player's own settlements the Shop (to build there), anyone else's settlement or a pass the Map tab, the player's own land the
// Country tab, another country's land the Diplomacy tab (to deal with it) — peasant rebels', with whom there is no dealing,
// the Map tab. Nothing selected (a click on the sea) keeps the tab there is. `place` is the clicked place's map node, if any.
// The game page's keys (design.md, "The game screen"): the table the ? card shows, and what a key press asks for (hotkey).
// Arrow keys pan; W A S D are plain letters. A key with Ctrl, Alt or ⌘ is the browser's, never the game's.
export const HOTKEYS = [
    ["Space", "play / pause (alone)"], [",  .", "slower / faster: ½×, 1×, 2×, 4× (alone)"], ["1 – 6", "the tabs: Map, Country, Shop, Research, Diplomacy, Events"], ["D", "the Diplomacy tab"],
    ["+  −", "zoom in / out"], ["arrows", "pan the map"], ["W", "the whole map"],
    ["A or Tab", "your next army (Shift: the one before)"], ["F", "your next fleet"],
    ["Enter", "march, once a destination is picked"], ["Shift+Enter", "march and storm"], ["T", "storm"], ["B", "sortie"],
    ["S", "split the army…"], ["M", "merge it into another of yours there"], ["I", "integrate the vassal selected on the map"],
    ["C", "chat (with other people)"], ["N", "which notices pop up"], ["P", "save a picture of the map"],
    ["?", "this card"], ["Escape", "close, cancel a march, let go of what is selected"],
];
const TABS = ["selection", "country", "shop", "research", "diplomacy", "events"];
// what a key press asks for, or null: "pause", "slower", "faster", "tab:<tab>", "zoomIn", "zoomOut", "pan:<dx>,<dy>", "whole", "army:<±1>",
// "fleet", "march", "marchStorm", "storm", "sortie", "split", "merge", "integrate", "chat", "notices", "picture", "help", "escape"
export function hotkey({ key, shiftKey = false, ctrlKey = false, altKey = false, metaKey = false }) {
    if (ctrlKey || altKey || metaKey) return null;
    const k = key.length === 1 ? key.toLowerCase() : key;
    if (/^[1-6]$/.test(k)) return `tab:${TABS[Number(k) - 1]}`;
    const arrows = { ArrowLeft: "pan:-1,0", ArrowRight: "pan:1,0", ArrowUp: "pan:0,-1", ArrowDown: "pan:0,1" };
    if (arrows[k]) return arrows[k];
    switch (k) {
        case " ": return "pause";
        case ",": case "<": return "slower";
        case ".": case ">": return "faster";
        case "+": case "=": return "zoomIn";
        case "-": case "_": return "zoomOut";
        case "w": return "whole";
        case "a": case "Tab": return shiftKey ? "army:-1" : "army:1";
        case "f": return "fleet";
        case "Enter": return shiftKey ? "marchStorm" : "march";
        case "t": return "storm";
        case "b": return "sortie";
        case "s": return "split";
        case "m": return "merge";
        case "i": return "integrate";
        case "d": return "tab:diplomacy";
        case "c": return "chat";
        case "n": return "notices";
        case "p": return "picture";
        case "?": return "help";
        case "Escape": return "escape";
        default: return null;
    }
}

// the vassal the I key integrates: the country whose land is selected, or the owner of the settlement selected — if it is a vassal
// of `me`'s; else null (`nodes`: the map's, for a settlement's land)
export function integrateTarget(sel, state, nodes, me) {
    const code = sel?.kind === "country" ? sel.code : sel?.kind === "place" ? state.settlements[nodes.get(sel.key)?.land]?.owner : null;
    const c = code ? state.countries[code] : null;
    return c && c.overlord === me && c.subjectKind === "vassal" ? code : null;
}

// The speeds a game alone may run at (RULES.md §1; socket.js's SPEEDS): days in the time one usually takes. speedAfter: the next
// one "slower" or "faster", no further than the ends; "cycle" (the phone bar's one button) goes round from 4× back to ½×.
export const SPEEDS = [0.5, 1, 2, 4];
export const speedName = (speed) => `${speed === 0.5 ? "½" : speed}×`;
// the pause button (RULES.md §1): alone, play and pause; with other people, ask for a pause, or continue one the players hold —
// nothing to press while a request is open, while the game is going on again, or while the clock stands still for another reason
// (the setup minute, a game waiting for its players). `hold` is the server's (rooms.js): { by, vote, resumeBy, resumeIn }
export function pauseButton({ multi, paused, hold, over }) {
    if (over) return { text: "Game over", short: "▶", disabled: true };
    if (!multi) return { text: paused ? "▶ Play" : "⏸ Pause", short: paused ? "▶" : "⏸", disabled: false };
    if (hold?.resumeIn != null) return { text: "▶ Continuing…", short: "…", disabled: true };
    if (hold?.by) return { text: "▶ Continue", short: "▶", disabled: false };
    if (hold?.vote) return { text: "⏸ Pause asked…", short: "…", disabled: true };
    if (paused) return { text: "⏸ Paused", short: "⏸", disabled: true };
    return { text: "⏸ Ask to pause", short: "⏸", disabled: false };
}

// the line under the clock while a pause is asked for, held or ending, `elapsed` ms after the server said so: { text, vote } —
// `vote`, whether `me` (a username) has yet to answer — or null
export function holdLine(hold, me, elapsed = 0) {
    if (!hold) return null;
    const secs = (ms) => Math.max(0, Math.ceil((ms - elapsed) / 1000));
    if (hold.resumeIn != null) return { text: `${hold.resumeBy} continues the game: ${secs(hold.resumeIn)}…`, vote: false };
    if (hold.by) return { text: `Paused for ${hold.by} — anyone may continue`, vote: false };
    const v = hold.vote;
    if (!v) return null;
    const answered = v.yes.includes(me) || v.no.includes(me);
    return { text: `${v.by === me ? "You ask" : `${v.by} asks`} for a pause: ${v.yes.length} of the ${v.needed} needed say yes (${secs(v.endsIn)} s)`, vote: Boolean(me) && !answered };
}

export function speedAfter(speed, step) {
    const i = Math.max(0, SPEEDS.indexOf(speed));
    if (step === "slower") return SPEEDS[Math.max(0, i - 1)];
    if (step === "faster") return SPEEDS[Math.min(SPEEDS.length - 1, i + 1)];
    return SPEEDS[(i + 1) % SPEEDS.length];
}

// The panel as a sheet over the map on a phone held upright (design.md, "The game screen"; game.css, body[data-sheet]): collapsed
// to the tabs and a line of status, half the screen, or nearly all of it. What a gesture or a click makes of it:
//   "tap" the handle: collapsed → half → full → collapsed;  "up" / "down": a swipe on the handle, one step, no further;
//   "select" something on the map, or "tab" a tab: at least half, to show it;  "deselect": as it is.
export const SHEETS = ["collapsed", "half", "full"];
export function sheetAfter(sheet, action) {
    const i = Math.max(0, SHEETS.indexOf(sheet));
    if (action === "tap") return SHEETS[(i + 1) % SHEETS.length];
    if (action === "up") return SHEETS[Math.min(SHEETS.length - 1, i + 1)];
    if (action === "down") return SHEETS[Math.max(0, i - 1)];
    if (action === "select" || action === "tab") return i === 0 ? "half" : SHEETS[i];
    return SHEETS[i];
}

export function tabForSelection(sel, me, { place = null, owner = null, rebel = false } = {}) {
    if (!sel) return null;
    if (sel.kind === "army" || sel.kind === "fleet") return "selection";
    if (sel.kind === "place") return place?.kind === "settlement" && owner === me ? "shop" : "selection";
    if (sel.kind === "country") return sel.code === me ? "country" : rebel ? "selection" : "diplomacy";
    return "selection";
}

// the part of the map in view, kept on the map (design.md, "The map on screen"): shaped like the box it is shown in (its width
// over its height, `aspect`), no wider than the map nor taller, and never past an edge — so nothing beyond the map shows.
// Zoomed in at most to a twelfth of the map's width. `view` is { x, y, w } (the height follows); returns { x, y, w, h }.
// the closest a view comes: a twelfth of the map's width — on a big map (the world's, Europe's) closer, down to 150 of its units, for
// the crowded places: the Low Countries, the Rhine, India's coasts (TODO.md #73: the super zoom)
export const CLOSEST = 150;
export function fitView(view, W, H, aspect, wrap = false) {
    const most = Math.min(W, H * aspect), least = Math.min(W / 12, Math.max(W / 40, CLOSEST), most);
    const w = Math.min(most, Math.max(least, view.w)), h = w / aspect;
    // a map that wraps round (a world map: tools/map.js, "Across the map's edge") goes on past its sides: the view's left edge is
    // kept within one map's width, the copies on either side (mapview.js) showing what lies past it
    const x = wrap ? ((view.x % W) + W) % W : Math.min(W - w, Math.max(0, view.x)), y = Math.min(H - h, Math.max(0, view.y));
    return { x, y, w, h };
}

// which copies of a map that wraps round (mapview.js) a view needs: { left, right } — the one beyond the left edge while the view reaches
// past it, the right likewise; neither when the wrapped view is off
export const wrapCopies = (view, W, wrap) => ({ left: Boolean(wrap) && view.x < 0, right: Boolean(wrap) && view.x + view.w > W });

// the weapons the screen offers first, the best first
export const BEST_FIRST = ["muskets", "arquebuses", "cavalry", "handCannons", "pikes", "swords", "stone"];

// what arming `n` men with `weapon` costs (RULES.md §8, Raising forces): the reserve first, then whole lots of 1000 at `price` a
// lot — or, for cannons, one for every 10 men, in lots of 100; raising by the hundred (`hundreds`), in lots a tenth of those,
// at a tenth of the price
export function armingCost(reserve, weapon, n, price, hundreds = false) {
    if (weapon === "unarmed" || n <= 0) return { lots: 0, cost: 0 };
    const part = hundreds ? 10 : 1;
    const [need, lot] = weapon === "cannons" ? [n / 10, 100 / part] : [n, 1000 / part];
    const lots = Math.ceil(Math.max(0, need - (reserve[weapon] ?? 0)) / lot);
    return { lots, cost: lots * price / part };
}

// the one-click arming of `n` men: the best weapon `country` has unlocked whose missing lots its treasury can pay, or null
export function bestArming(country, n, prices) {
    if (n <= 0) return null;
    for (const weapon of BEST_FIRST) {
        if (!country.techs.includes(weapon)) continue;
        const { lots, cost } = armingCost(country.reserve, weapon, n, prices[weapon]);
        if (cost <= country.treasury) return { weapon, n, lots, cost };
    }
    return null;
}

// Researching a gun arms nobody (RULES.md §4): the men keep what they carry until re-equipped. Modernising is that re-equipping
// at one click: the swords and the older guns an army carries, and once there are muskets its cavalry — ×1.4 in field battles
// only, and none against an army half muskets (§5) — given the best gun `country` has unlocked, the worst-armed first, as many
// as the reserve and the treasury (in whole lots of 1000) allow; never its pikes, which make guns stronger in pike and shot
// (pikesToMuskets, below, does those). Their old weapons go to the reserve. Null if there is nothing to do.
export const GUNS = ["muskets", "arquebuses", "handCannons"];
const BY_RANK = ["stone", "swords", "handCannons", "cavalry", "arquebuses", "muskets"];     // worst first
export function modernising(country, men, prices) {
    const best = GUNS.find((w) => country.techs.includes(w));
    if (!best) return null;
    const old = BY_RANK.slice(0, BY_RANK.indexOf(best)).filter((w) => men[w] > 0 && (w !== "cavalry" || best === "muskets"));
    const want = old.reduce((n, w) => n + men[w], 0);
    if (!want) return null;
    const have = country.reserve[best] ?? 0, price = prices[best];
    const lots = Math.max(0, Math.min(Math.ceil(Math.max(0, want - have) / 1000), Math.floor(Math.max(0, country.treasury) / price)));
    let left = Math.min(want, have + lots * 1000);
    if (left < 1) return { weapon: best, want, n: 0, lots: 0, cost: 0, jobs: [] };
    const jobs = [];
    for (const w of old) { const k = Math.min(men[w], left); if (k > 0) { jobs.push({ from: w, n: k }); left -= k; } }
    return { weapon: best, want, n: jobs.reduce((n, j) => n + j.n, 0), lots, cost: lots * price, jobs };
}

// An army's pikes made muskets, once muskets are researched: all of them or none — some only would leave the army under a third
// pikes, its guns without their +20% (RULES.md §5). Man for man a third pikes ties all muskets in battle; all muskets cost more but
// count more on paper (military power) and cannot fall under the third. { n, lots, cost, affordable } — the lots of 1000 muskets
// the reserve lacks — or null with no muskets or no pikes.
export function pikesToMuskets(country, men, prices) {
    if (!country.techs.includes("muskets") || !(men.pikes >= 1)) return null;
    const lots = Math.ceil(Math.max(0, men.pikes - (country.reserve.muskets ?? 0)) / 1000), cost = lots * prices.muskets;
    return { n: men.pikes, lots, cost, affordable: cost <= Math.max(0, country.treasury) };
}

// the men of `me`'s armies carrying weapons older than `weapon`, just researched — what a notice says modernising would reach
export function outdatedMen(state, me, weapon) {
    if (!GUNS.includes(weapon)) return 0;
    const country = { techs: [weapon], reserve: {}, treasury: 0 };
    return Object.values(state.armies).filter((a) => a.owner === me).reduce((n, a) => n + (modernising(country, a.men, { [weapon]: 1 })?.want ?? 0), 0);
}

// is the click on the army or fleet that is selected already? Then it deselects it (design.md, "The game screen")
export const isSelected = (sel, hit) => Boolean(sel) && (hit.kind === "army" || hit.kind === "fleet") && sel.kind === hit.kind && sel.id === hit.id;

// The screen at the end (design.md, "The game screen"): what `me` sees when the game is over, or when their country falls in
// a game that goes on. `end` is the server's word — { winner, why ("reached" or "end"), defeated, abandoned } — or { out: true }
// for a country fallen while the others play on (`me` null for someone watching); `table` is the engine's scores (victory.js); `names` and `players` give each
// country's name and its person, if it has one; `target` the scenario's number of settlements and `endYear` its last year.
// Returns { kind: "victory" | "defeat" | "over", title, subtitle, final, rows }: the ten countries ahead (and `me` after them if
// not among them), each { rank, code, name, player, settlements, pop, you, winner }.
export function endScreen({ me, end, table, names, players = {}, target, endYear }) {
    const name = (c) => names[c] ?? c;
    // where the end is scored (victory.js), by score after the winner
    const scored = Object.values(table).some((r) => r.points !== undefined), points = (c) => (scored ? table[c].points ?? 0 : 0);
    const order = Object.keys(table).sort((a, b) => (b === end.winner) - (a === end.winner) || points(b) - points(a) || table[b].settlements - table[a].settlements || table[b].pop - table[a].pop || (a < b ? -1 : 1));
    const row = (code) => ({ rank: order.indexOf(code) + 1, code, name: name(code), player: players[code] ?? null, settlements: table[code].settlements, pop: table[code].pop,
        ...(scored ? { points: table[code].points ?? 0 } : {}), you: code === me, winner: code === end.winner });
    const rows = order.slice(0, 10).map(row);
    if (table[me] && !rows.some((r) => r.you)) rows.push(row(me));
    const how = (c) => (end.why === "end" && scored ? `with the highest score when ${endYear} came, ${(table[c]?.points ?? 0).toFixed(1)}`
        : end.why === "end" ? `holding the most settlements when ${endYear} came, ${table[c]?.settlements ?? 0}`
        : `holding ${table[c]?.settlements ?? 0} settlements of the ${target} needed`);
    const who = (c) => `${name(c)}${players[c] && c !== me ? ` (${players[c]})` : ""}`;
    if (end.abandoned) return { kind: "over", title: "Game over", subtitle: "Everyone has left the game.", final: true, rows };
    // every person gone, some eliminated before: finished, the people ranked by how long they lasted (rooms.js, checkEnd)
    if (end.why === "left") return { kind: "over", title: "Game over", subtitle: "Everyone has left. The people are ranked by how long they lasted; nobody won.", final: true, rows };
    // someone watching (no country): who won, neither a victory nor a defeat of theirs
    if (!me) return { kind: "over", title: "Game over", subtitle: end.winner ? `${who(end.winner)} wins, ${how(end.winner)}.` : "Every player's country has fallen.", final: true, rows };
    if (end.out) return { kind: "defeat", title: "Defeat", subtitle: `${name(me)} is no more: its last settlement has fallen. The others play on; you may watch to the end.`, final: false, rows };
    if (end.defeated || !end.winner) {
        const many = Object.keys(players).length > 1;
        return { kind: "defeat", title: "Defeat", subtitle: many ? "Every player's country has fallen." : `${name(me)} is no more: its last settlement has fallen.`, final: true, rows };
    }
    if (end.winner === me) return { kind: "victory", title: "Victory!", subtitle: `${name(me)} wins, ${how(me)}.`, final: true, rows };
    return { kind: "defeat", title: "Defeat", subtitle: `${who(end.winner)} wins, ${how(end.winner)}.`, final: true, rows };
}

// A war declared on `me`, from one day's events, for the war banner (design.md, "The game screen"): who declared, who joins
// them against `me`, and who joins `me` against them (the countries that join a war against a declarer). Null if none was
// declared on `me` that day. `wars` carries over what an open banner already shows, so later joiners add to it.
export function warAlert(events, me, wars = { attackers: [], against: [], allies: [] }) {
    const out = { attackers: [...wars.attackers], against: [...wars.against], allies: [...wars.allies] };
    const add = (list, c) => { if (!list.includes(c)) list.push(c); };
    let any = false;
    for (const e of events) if (e.type === "war" && e.target === me) { add(out.attackers, e.country); any = true; }
    if (!any && !out.attackers.length) return null;
    for (const e of events) {
        if (e.type !== "joins" || e.country === me) continue;
        if (e.enemy === me) add(out.against, e.country);
        else if (out.attackers.includes(e.enemy)) add(out.allies, e.country);
    }
    return any || out.against.length > wars.against.length || out.allies.length > wars.allies.length ? out : null;
}

// A protectorate's wars (RULES.md §10, joining by choice), from one day's events, as the notices that tell `me` of them: "may",
// `me`'s protectorate — or, `me` a protectorate, its overlord — gone to war with `enemy`, which `me` may join on its side (the
// Diplomacy tab has the button), as a call to arms from an ally pops up; "joined", it joining `me`'s war, as an ally answering
// one. [{ what, ally, enemy, ours }], `ours` true for `me`'s protectorate, false for its overlord; each pair once.
export function protectorateNews(events, state, me) {
    const c = state.countries, mine = c[me];
    if (!me || !mine || (mine.out ?? null) !== null) return [];
    const at = (a, b) => state.wars.includes(a < b ? `${a}|${b}` : `${b}|${a}`);
    const ours = (x) => c[x]?.overlord === me && c[x]?.subjectKind === "protectorate";
    const theirs = (x) => mine.overlord === x && mine.subjectKind === "protectorate";
    const out = [], seen = new Set();
    const add = (what, ally, enemy) => {
        const key = `${what}|${ally}|${enemy}`;
        if (!seen.has(key)) { seen.add(key); out.push({ what, ally, enemy, ours: ours(ally) }); }
    };
    for (const e of events) {
        if (e.type === "joins" && (ours(e.country) || theirs(e.country)) && at(me, e.enemy)) { add("joined", e.country, e.enemy); continue; }
        // a war begun, or joined, by the protectorate or the overlord: the other side, unless we are in it already
        const pairs = e.type === "war" ? [[e.country, e.target], [e.target, e.country]] : e.type === "joins" ? [[e.country, e.enemy]] : [];
        for (const [ally, enemy] of pairs) {
            if (!(ours(ally) || theirs(ally)) || enemy === me || c[enemy]?.rebel || !at(ally, enemy) || at(me, enemy)) continue;
            if (c[enemy]?.overlord === me || mine.overlord === enemy) continue;
            add("may", ally, enemy);
        }
    }
    return out;
}

// the tech a country is offered at one click when it researches nothing: the cheapest it may research now (its prerequisite
// held, if it has one; itself not), by `costOf(id)`; null if there is none. `techs` is the game's tree (techsOf), `owned` the country's techs.
// (`year`: today's — a tech with a year `from` opens only then)
export function cheapestOpenTech(techs, owned, costOf, year = Infinity) {
    const open = Object.entries(techs).filter(([id, t]) => !owned.includes(id) && (!t.needs || owned.includes(t.needs)) && !(t.from > year) && !t.closed).map(([id]) => id);
    return open.sort((a, b) => costOf(a) - costOf(b))[0] ?? null;
}

// Whether a hand is pressing in the panel, which the days' rebuilds of it must not replace (a click is a press and a release
// on the same button: a button rebuilt between them swallows it). The click itself ends the press, before the button's own
// handler runs (game.js listens for it in the capture phase), so what a click asks to redraw is redrawn at once; a press
// released without a click (a drag) ends just after the release. `later(fn)` defers, setTimeout in the browser.
export function pressGuard(later) {
    let pressed = false;
    return {
        get pressed() { return pressed; },
        down() { pressed = true; },
        click() { pressed = false; },
        up() { if (pressed) later(() => { pressed = false; }); },
    };
}

// The live scoreboard (design.md, "The game screen"): the five countries ahead by `key` — "settlements" (as victory counts
// them: vassals' 1, protectorates' ½, ties to the most people), "people" (their own and their subjects'), "military" (the
// power diplomacy weighs) or "score" (where the scenario scores the end: victory.js) — and `me` after them if not among them. `table` is the engine's scores, `power` each country's
// military power, `alive` the countries still in the game. Rows: { rank, code, value, you }.
export function scoreboard({ table, power, alive, me = null, key = "settlements", n = 5 }) {
    const value = (c) => (key === "people" ? table[c].pop : key === "military" ? power[c] ?? 0 : key === "score" ? table[c].points ?? 0 : table[c].settlements);
    const order = alive.filter((c) => table[c]).sort((a, b) => value(b) - value(a) || table[b].pop - table[a].pop || (a < b ? -1 : 1));
    const row = (c, i) => ({ rank: i + 1, code: c, value: value(c), you: c === me });
    const rows = order.slice(0, n).map(row);
    const mine = order.indexOf(me);
    if (mine >= n) rows.push(row(me, mine));
    return rows;
}

// a value on the scoreboard as shown: settlements whole or to a half, score to a tenth, the rest as men are
export const scoreText = (key, v) => (key === "settlements" ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : key === "score" ? v.toFixed(1) : formatMen(Math.round(v)));
// the note under the scoreboard for `key`; `victory` the line for settlements (victoryNote), `mine` one's own score's parts (the
// engine's state.score row, sent privately: view.js), `endYear` the year the score decides
export function scoreNote(key, { victory = "", mine = null, endYear } = {}) {
    if (key === "settlements") return victory;
    if (key === "people") return "their own and their subjects'";
    if (key === "military") return "the strength of their armies";
    const how = `share of the world now, plus the gain since the start, the highest in ${endYear} wins`;
    if (!mine) return how;
    const pct = (x) => `${(x * 100).toFixed(1)}%`;
    return `${how}. Yours: ${mine.standing.toFixed(1)} now, ${mine.start.toFixed(1)} at the start — land ${pct(mine.land)}, people ${pct(mine.people)}, `
        + `wealth ${pct(mine.wealth)}, research ${pct(mine.research)}, army ${pct(mine.army)}, navy ${pct(mine.navy)}, × ${mine.prosperity.toFixed(2)} for wealth a head`;
}

// Two fingers on the map (mapview.js): the view zoomed by how far apart they are now against when they touched down (`from`,
// `to`, in pixels), keeping the map point that was under their midpoint (`anchor`) under it now (`at`, pixels from the box's
// top left); `width` is the box's width in pixels. Kept on the map and within its zoom as fitView keeps any view.
export function pinchView(start, { from, to, anchor, at, width }, W, H, aspect, wrap = false) {
    const w = fitView({ ...start, w: start.w * from / Math.max(1, to) }, W, H, aspect, wrap).w, k = w / width;
    return fitView({ x: anchor.x - at.x * k, y: anchor.y - at.y * k, w }, W, H, aspect, wrap);
}

// how compliant a settlement's people are with its owner (RULES.md §2): the share of the 20 years held after which a courthouse
// may be bought, making it core. { core } for a settlement core for its owner already; else { pct (0-100), daysLeft, ready }.
export function compliance(s, day, coringDays) {
    if (s.cores.includes(s.owner)) return { core: true };
    const held = Math.max(0, day - (s.heldSince ?? 0));
    return { core: false, pct: Math.min(100, Math.floor(held / coringDays * 100)), daysLeft: Math.max(0, Math.ceil(coringDays - held)), ready: held >= coringDays };
}

// ---------- fleets by a click ----------
// the sea zone at a point of the map, from scenario.json's seaGrid (tools/map.js: squares of a few pixels, as runs) — or null on
// land or open water no zone names. Decoded once for each scenario.
const seaGrids = new WeakMap();
export function seaZoneAt(scenario, x, y) {
    const g = scenario.seaGrid;
    if (!g) return null;
    let cells = seaGrids.get(scenario);
    if (!cells) {
        cells = new Uint8Array(g.cols * g.rows);
        const runs = g.runs.split(",").map(Number);
        for (let i = 0, at = 0; i < runs.length; i += 2) { cells.fill(runs[i], at, at + runs[i + 1]); at += runs[i + 1]; }
        seaGrids.set(scenario, cells);
    }
    const c = Math.floor(x / g.cell), r = Math.floor(y / g.cell);
    if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return null;
    const z = cells[r * g.cols + c];
    return z ? scenario.seaZones[z - 1].id : null;
}

// the zones a fleet sails through from one zone to another, the first hop first (the fewest hops; ties by the zones' order), or null
export function zonePath(zones, from, to) {
    if (from === to) return [];
    const back = new Map([[from, null]]), queue = [from];
    while (queue.length) {
        const z = queue.shift();
        for (const n of zones.get(z)?.next ?? []) {
            if (back.has(n)) continue;
            back.set(n, z);
            if (n === to) { const path = [n]; for (let p = z; p !== from; p = back.get(p)) path.unshift(p); return path; }
            queue.push(n);
        }
    }
    return null;
}

// what a click on `target` — { zone } on the sea, or { port } on a port — asks of fleet `f` of `me`: { cmd } to send now, with
// { goal } to go on with when it arrives (a fleet sails one zone at a time: RULES.md §7), or { error }. A zone: sail there (put to
// sea, in its own); one of our ports: enter it; an enemy's: blockade it, from the sea in its zone. A fleet on its way gets the goal
// only, and its next order when it arrives.
export function fleetOrder(state, zones, nodes, me, f, target) {
    let zone = target.zone, port = null, blockade = false;
    if (target.port !== undefined) {
        const s = state.settlements[target.port], owner = s?.owner, key = owner < me ? `${owner}|${me}` : `${me}|${owner}`;
        zone = nodes.get(String(target.port))?.zone;
        if (owner === me) port = target.port;
        else if (owner && state.wars.includes(key)) blockade = true;
        else return { error: "a port of yours to enter, or an enemy's to blockade" };
    }
    if (!zones.has(zone)) return { error: "no sea zone there" };
    const name = zones.get(zone).name;
    if (f.moving) return { cmd: null, goal: target };
    if (zone === f.zone) {
        if (port !== null) return f.port === port ? { error: `fleet ${f.id} is in that port already` } : { cmd: { type: "sail", fleet: f.id, port }, goal: null };
        if (blockade) return f.port ? { cmd: { type: "sail", fleet: f.id, zone }, goal: target } : { cmd: { type: "blockade", fleet: f.id, port: target.port }, goal: null };
        return f.port ? { cmd: { type: "sail", fleet: f.id, zone }, goal: null } : { error: `fleet ${f.id} is at sea in ${name} already` };
    }
    const path = zonePath(zones, f.zone, zone);
    if (!path) return { error: `no way by sea to ${name}` };
    return { cmd: { type: "sail", fleet: f.id, zone: path[0] }, goal: path.length > 1 || port !== null || blockade ? target : null };
}

// ---------- marches planned before a war ----------
// the way `army` would march to `to` were its country at war with `target` — the land of a country it is at peace with is closed
// (RULES.md §10), so the march is planned now and sent when the war breaks out (game.js, premoves). Anyone else's closed land stays
// closed. `routeFor` is the engine's; the game is given as at war, all else itself.
export function routeAsAtWar(game, army, to, target, routeFor) {
    const st = game.state, key = army.owner < target ? `${army.owner}|${target}` : `${target}|${army.owner}`;
    const asIf = Object.create(game, { state: { value: { ...st, wars: st.wars.includes(key) ? st.wars : [...st.wars, key] } } });
    return routeFor(asIf, army, to);
}

// the planned marches (army id -> { to, storm, target }) whose war has come: those against a country `me` is now at war with
export function premovesDue(premoves, state, me) {
    const war = (t) => state.wars.includes(me < t ? `${me}|${t}` : `${t}|${me}`);
    return [...premoves].filter(([, p]) => war(p.target)).map(([id, p]) => ({ army: id, ...p }));
}

// ---------- battle signs (design.md, "The game screen") ----------
// a sign over the map for a moment where a battle was fought: red crossed swords, ringed in the winner's colour, 1 to 3 in size by
// the men (or ships) in it. Several in one place on the same day are one sign; at most 12 are up at once, 6 on a phone, the oldest
// that are not the player's own going first.
export const BATTLE_MS = 3000, BATTLE_MAX = 12, BATTLE_MAX_PHONE = 6;

// where on the map: on a road where the armies met (the battle's `along`), a sea zone's name, a settlement or pass; null if unknown
export function battlePoint(e, nodes, zones, legs) {
    if (e.along) {
        const line = legs.get(`${e.along.from}>${e.along.to}`);
        if (line) return along(line, e.along.f).at;
    }
    if (zones.has(e.place)) { const z = zones.get(e.place); return [z.label.x, z.label.y]; }
    const n = nodes.get(String(e.place));
    if (n) return [n.x, n.y];
    const [a, b] = String(e.place).split("|"), line = b !== undefined ? legs.get(`${a}>${b}`) : null;
    return line ? along(line, 0.5).at : null;
}

// 1 to 3: under 3,000 men in all, under 15,000, or more — at sea under 20 ships, under 60, or more
export function battleSize(e) {
    const n = e.a.men + e.b.men, [small, large] = e.kind === "naval" ? [20, 60] : [3000, 15000];
    return n < small ? 1 : n < large ? 2 : 3;
}

// the signs up at `now` (ms): those still within BATTLE_MS, with the day's battles added. `mine(e)`: the player's or a friend's
// battle, drawn at full size (the rest smaller and faded). Signs are new objects; the list given is not changed.
export function addBattleSigns(signs, events, now, { nodes, zones, legs, colourOf, mine = () => true, max = BATTLE_MAX }) {
    const out = signs.filter((s) => now - s.born < BATTLE_MS).map((s) => ({ ...s }));
    for (const e of events) {
        if (e.type !== "battle") continue;
        const p = battlePoint(e, nodes, zones, legs);
        if (!p) continue;
        const id = `${e.day}|${e.place}`, win = e.winner === "a" ? e.a : e.b;
        const sign = { id, x: p[0], y: p[1], size: battleSize(e), colour: colourOf(win.countries[0]), mine: Boolean(mine(e)), born: now };
        const same = out.find((s) => s.id === id);
        if (same) Object.assign(same, { size: Math.max(same.size, sign.size), colour: sign.colour, mine: same.mine || sign.mine, born: now });
        else out.push(sign);
    }
    while (out.length > max) {
        const i = out.findIndex((s) => !s.mine);
        out.splice(i >= 0 ? i : 0, 1);
    }
    return out;
}

// ---------- raising and hiring everywhere at once (the Shop's Recruit all and Hire all) ----------
// the orders that raise the most soldiers there is room for in every settlement given, in its order: each as many as its own room
// (`rooms`, by id) allows, within the room left under the army cap and in civilians (`raiseRoom`), armed with `weapon` — from the
// reserve, the missing lots bought (`price` a lot) while the treasury pays. By the thousand, and by the hundred where fewer than
// 1000 are left, in the settlement or under the cap, as the engine takes them (RULES.md §8)
export function recruitAll({ settlements, rooms, raiseRoom, weapon, reserve, treasury, price }) {
    const out = [], stock = { ...reserve };
    let left = raiseRoom, money = treasury;
    const arm = (n, hundreds) => {
        const { lots, cost } = armingCost(stock, weapon, n, price, hundreds);
        if (cost > money) return false;
        money -= cost;
        if (weapon !== "unarmed") stock[weapon] = (stock[weapon] ?? 0) + lots * (weapon === "cannons" ? 100 : 1000) / (hundreds ? 10 : 1) - (weapon === "cannons" ? n / 10 : n);
        left -= n;
        return true;
    };
    for (const id of settlements) {
        let room = rooms.get(id) ?? 0;
        for (let k = Math.floor(Math.min(room, left) / 1000); k > 0; k--) {
            if (!arm(k * 1000, false)) continue;
            out.push({ type: "raise", settlement: id, kind: "soldiers", lots: k, weapon });
            room -= k * 1000;
            break;
        }
        if (Math.min(room, left) >= 1000) continue;                 // the thousands it could not pay for: no hundreds either
        for (let h = Math.floor(Math.min(room, left) / 100); h > 0; h--) {
            if (!arm(h * 100, true)) continue;
            out.push({ type: "raise", settlement: id, kind: "soldiers", hundreds: h, weapon });
            break;
        }
    }
    return out;
}

// the orders that hire the most mercenaries: as many lots of 1000 as the cap leaves (`capLeft`), the world has for hire (`forHire`)
// and the treasury pays for (`price` a lot), spread over the settlements given, in order, each up to its room (`rooms`, by id)
export function hireAll({ settlements, rooms, capLeft, forHire, treasury, price }) {
    const out = [];
    let lots = Math.max(0, Math.min(Math.floor(capLeft / 1000), Math.floor(forHire / 1000), Math.floor(treasury / price)));
    for (const id of settlements) {
        const k = Math.min(lots, Math.floor((rooms.get(id) ?? 0) / 1000));
        if (k <= 0) continue;
        out.push({ type: "hireMercenaries", settlement: id, lots: k });
        lots -= k;
    }
    return out;
}

// ---------- splitting in half (the army's and the fleet's Split in half) ----------
// the half to split off, each kind's number halved (rounded down), or one of the most numerous kind if that leaves nothing
const halve = (counts) => {
    const out = Object.fromEntries(Object.entries(counts).filter(([, n]) => n >= 2).map(([k, n]) => [k, Math.floor(n / 2)]));
    if (!Object.keys(out).length) {
        const [most] = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
        if (most) out[most[0]] = 1;
    }
    return out;
};
// the split order that takes half an army away: half its men of every weapon and half its cannons, each cannon with its 10 crew and
// half the crew left over — so that both halves keep 10 for every cannon (RULES.md §8); null if it cannot be split
export function halfArmy(a, crewPerCannon = 10) {
    const men = Object.fromEntries(Object.entries(a.men).filter(([, n]) => n > 0));
    const total = Object.values(men).reduce((k, n) => k + n, 0) + a.cannons;
    if (total < 2) return null;
    const cannons = Math.floor(a.cannons / 2), spare = Math.max(0, a.crew - a.cannons * crewPerCannon);
    const crew = Math.min(a.crew, cannons * crewPerCannon + Math.floor(spare / 2));
    return { type: "split", army: a.id, men: halve(men), cannons, crew };
}
// the split order that takes half a fleet away: half its ships of every kind; null if it cannot be split
export function halfFleet(f) {
    const ships = Object.fromEntries(Object.entries(f.ships).filter(([, n]) => n > 0));
    if (Object.values(ships).reduce((k, n) => k + n, 0) < 2) return null;
    return { type: "splitFleet", fleet: f.id, ships: halve(ships) };
}

// the scores' line under settlements (the game page, the replay): what wins, and in a long game who holds it now and until when —
// `v` the victory played to (victoryOf), `holding` the state's, `name` and `date` to write a country and a day
export function victoryNote(v, holding, name, date) {
    if (!v) return "";
    const held = v.hold ? `, held ${Math.round(v.hold / 365)} years` : "";
    const now = v.hold && holding ? ` — ${name(holding.country)} holds it: it wins on ${date(holding.since + v.hold)} if it still does` : "";
    return `${v.settlements} to win${held}; at the start of ${v.endYear} ${v.score ? "the highest score wins" : "the most win"}${now}`;
}

// ---------- the riches and the Great Dying of a settlement (RULES.md §6, Treasure; §11, The Great Dying) ----------
// `map` is the engine's (buildMap): its treasures, silver mines, spice ports, first owners and the regions without immunity
const yearOfDay = (day) => 1440 + Math.floor(day / 365);
const pct = (share) => `${Math.round(share * 100)}%`;
// a settlement's treasure — waiting while the lords who held it at the start still do, gone once they have lost it — and its silver
// mine, open from its year, and its spice trade (RULES.md §6, Spices) — `takerOf(id)` says who takes it now, its holder or an enemy
// blockading it (the engine's spiceTaker): { treasure: { money, lords, waiting } | null, silver: { money, from, open } | null,
// spice: { money, kind, taker, blockaded } | null, fur: money | null } (RULES.md §6, Furs), or null for none
const worker = (map, state, owner) => Boolean(owner) && (Boolean(map.indies?.has(owner)) || Boolean(state.countries?.[owner]?.indies) || state.countries?.[owner]?.commerce != null);
export function richesOf(map, state, id, takerOf = () => state.settlements[id]?.owner) {
    const t = map.treasure?.get(id), m = map.silver?.get(id), sp = map.spice?.get(id), fur = map.fur?.get(id), crop = map.crops?.get(id);
    if (!t && !m && !sp && !fur && !crop) return null;
    const lords = map.startOwner?.get(id), taker = sp ? takerOf(id) : null;
    return { treasure: t ? { money: t, lords, waiting: state.settlements[id]?.owner === lords } : null,
        silver: m ? { money: m.money, from: m.from, open: yearOfDay(state.day) >= m.from } : null,
        spice: sp ? { money: sp.money, kind: sp.kind, taker, blockaded: taker !== state.settlements[id]?.owner } : null, fur: fur ?? null,
        // a plantation (RULES.md §6, Plantations): open from its year, worked by a holder that sails for the Indies or has a commercial economy
        crop: crop ? { ...crop, open: yearOfDay(state.day) >= crop.from, worked: worker(map, state, state.settlements[id]?.owner) } : null };
}
// the map's marks for them: [{ id, x, y, kind: "gold" | "silver" | "spice" | "fur" | "crop", dim }] — a spice port's, else gold while a treasure waits,
// else silver for a mine (dim before it opens), else fur for a fur town (dim while a site not yet founded), else a dim gold for a treasure gone
export function richesMarks(map, state, nodes) {
    const ids = [...new Set([...(map.treasure?.keys() ?? []), ...(map.silver?.keys() ?? []), ...(map.spice?.keys() ?? []), ...(map.fur?.keys() ?? []), ...(map.crops?.keys() ?? [])])].sort((a, b) => a - b);
    return ids.map((id) => {
        const r = richesOf(map, state, id), n = nodes.get(String(id));
        if (r.spice) return { id, x: n.x, y: n.y, kind: "spice", dim: false };
        if (r.fur && !r.silver && !r.treasure?.waiting) return { id, x: n.x, y: n.y, kind: "fur", dim: !state.settlements[id] };
        if (r.crop && !r.silver && !r.treasure?.waiting) return { id, x: n.x, y: n.y, kind: "crop", dim: !r.crop.open || !r.crop.worked };
        const kind = r.treasure?.waiting || !r.silver ? "gold" : "silver";
        return { id, x: n.x, y: n.y, kind, dim: kind === "gold" ? !r.treasure.waiting : !r.silver.open };
    });
}
// what a town's panel says of its riches: lines of text (`name` gives a country's name; `takerOf` as for richesOf)
export function richesLines(map, state, id, name, takerOf) {
    const r = richesOf(map, state, id, takerOf), out = [];
    if (r?.treasure) out.push(r.treasure.waiting ? `Treasure ${formatNumber(r.treasure.money)}: the first newcomer to take it by force from ${name(r.treasure.lords)} gets it.`
        : `Treasure ${formatNumber(r.treasure.money)}: taken — ${name(r.treasure.lords)} no longer hold it.`);
    if (r?.silver) out.push(r.silver.open ? `Silver mine: ${formatNumber(r.silver.money)} a year to whoever holds it.`
        : `Silver mine: ${formatNumber(r.silver.money)} a year to whoever holds it from ${r.silver.from} (in ${r.silver.from - yearOfDay(state.day)} years).`);
    if (r?.crop) out.push(`Plantation (${r.crop.crop}): ${formatNumber(r.crop.money)} a year from ${r.crop.from} to a holder that sails for the Indies or has a commercial economy${!r.crop.open ? ` (in ${r.crop.from - yearOfDay(state.day)} years)` : !r.crop.worked ? " — not worked by its holder now" : ""}.`);
    if (r?.fur) out.push(`Furs: ${formatNumber(r.fur)} a year to whoever holds it${state.settlements[id] ? "" : ", once founded"}.`);
    if (r?.spice) {
        const sp = r.spice, double = map.indies?.has(sp.taker) || Boolean(state.countries?.[sp.taker]?.indies);
        out.push(`Spice port (${sp.kind}): ${formatNumber(sp.money)} a year to whoever holds it — or to an enemy blockading it — twice that to a country that sails for the Indies.`);
        out.push(sp.blockaded ? `Blockaded by ${name(sp.taker)}, who takes ${formatNumber(sp.money * (double ? 2 : 1))} a year of it.`
            : `${name(sp.taker)} takes ${formatNumber(sp.money * (double ? 2 : 1))} a year of it.`);
    }
    return out;
}
// the trading posts (RULES.md §10; the engine's trade.js), for the map: [{ id, x, y, owner, open, n }] — a flag of each owner's beside
// the port, the n-th of the port's set a little to the right, dim while the two are at war (`atWar(a, b)`)
export function tradePostMarks(state, nodes, atWar = () => false) {
    return Object.entries(state.tradePosts ?? {}).flatMap(([id, list]) => {
        const node = nodes.get(String(id)), holder = state.settlements[id]?.owner;
        return node ? list.map((p, n) => ({ id: Number(id), x: node.x, y: node.y, owner: p.owner, open: holder !== p.owner && !atWar(p.owner, holder), n })) : [];
    }).sort((a, b) => a.id - b.id || a.n - b.n);
}
// what a town's panel says of the trading posts in it (`name` gives a country's name): a line, or null
export function postLine(state, id, name, atWar = () => false) {
    const list = state.tradePosts?.[id] ?? [];
    if (!list.length) return null;
    const holder = state.settlements[id]?.owner;
    const each = list.map((p) => `${name(p.owner)}'s since ${1440 + Math.floor(p.since / 365)}${atWar(p.owner, holder) ? " (closed: at war)" : ""}`);
    return `Trading post${list.length > 1 ? "s" : ""}: ${each.join(", ")} — their fleets and armies may use the port; each takes 10,000 a year and a share of any spice money (a quarter, half at most together).`;
}

// the Great Dying where a town's people have no immunity: where its region stands — not come yet, raging, or over; null elsewhere
export function dyingNote(map, state, id) {
    const region = map.noImmunity?.get(id)?.region;
    if (!region) return null;
    const since = typeof state.dying === "number" ? state.dying : state.dying?.[region.name];
    if (since === undefined) return `No outsider has reached ${region.name} yet: the first to come brings the Great Dying — ${pct(region.first)} of its people a year for two years, then ${pct(region.then)}.`;
    const y = yearOfDay(since);
    if (state.day - since > 30 * 365) return `The Great Dying in ${region.name} began in ${y} and ended in ${y + 30}.`;
    return `The Great Dying has reached ${region.name} (${y}): its towns lose ${pct(region.first)} of their people a year until ${y + 2}, then ${pct(region.then)} until ${y + 30}.`;
}
