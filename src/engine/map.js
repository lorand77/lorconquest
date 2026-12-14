// The map as a graph for marching (RULES.md §8), built once from scenario.json and never changed by play. Every
// settlement and pass is a node, keyed by its settlement id ("37") or pass id ("P3"); every land route is a leg,
// or two legs either side of its pass. A leg takes its route's years in whole days. A strait is a leg of 3 months
// whatever its length, listed in `straits` with the sea zone it lies in: an army may take it only with ships
// (src/engine/naval.js).
//
// Sea lanes (RULES.md §8): an army in a port may sail to any port up to SEA_ZONES_MAX zones off — or as many as its scenario says
// (laneZones: World 1440's six, da Gama's way round the Cape) — a fleet's hop for each zone; and across the open ocean, up to that
// many to its edge and as many beyond it, the ocean's own zones not counted (seaDepth).
// They are not legs: the route search alone steps through the zones, as waypoints ("~<zone>~<depth>") a path never names, and
// only when asked to (`sea`) — so retreats, and everything that walks the legs, never go to sea. Two ports one after the other
// in a path, with no leg between them, are a voyage.

import { MONTH, YEAR_DAYS } from "./calendar.js";
import { SEA_ZONES_MAX, STRAIT_DAYS } from "./costs.js";

export const legKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const byKey = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function buildMap(scenario) {
    const nodes = new Map();
    for (const s of scenario.settlements) {
        nodes.set(String(s.id), { key: String(s.id), kind: "settlement", id: s.id, name: s.name, land: s.id, river: s.river, port: s.port, zone: s.seaZone, x: s.x, y: s.y });
    }
    for (const p of scenario.passes) {
        if (!nodes.has(String(p.land))) throw new Error(`scenario: pass ${p.id} lies in the land of unknown settlement ${p.land}`);
        nodes.set(p.id, { key: p.id, kind: "pass", id: p.id, name: p.id, land: p.land, river: false, x: p.x, y: p.y });
    }
    const adj = new Map([...nodes.keys()].map((k) => [k, []]));
    const legDays = new Map(), straits = new Map();
    // several routes through one pass share their legs to it: one leg per pair of places, the fastest
    const link = (a, b, years, route) => {
        if (!nodes.has(a) || !nodes.has(b)) throw new Error(`scenario: ${route} joins an unknown place`);
        const days = Math.max(1, Math.round(years * YEAR_DAYS)), k = legKey(a, b);
        if (legDays.has(k)) {
            if (days < legDays.get(k)) {
                legDays.set(k, days);
                for (const [x, y] of [[a, b], [b, a]]) adj.get(x).find((e) => e.to === y).days = days;
            }
            return;
        }
        adj.get(a).push({ to: b, days, route });
        adj.get(b).push({ to: a, days, route });
        legDays.set(k, days);
    };
    for (const r of scenario.routes) {
        if (r.type === "strait") {
            const a = String(r.from), b = String(r.to);
            link(a, b, STRAIT_DAYS / YEAR_DAYS, r.id);
            straits.set(legKey(a, b), r.seaZone);
            for (const [x, y] of [[a, b], [b, a]]) adj.get(x).find((e) => e.to === y).strait = r.seaZone;
            continue;
        }
        if (r.type !== "land") continue;
        const a = String(r.from), b = String(r.to);
        if (r.pass) {
            link(a, r.pass, r.legs[0].years, r.id);
            link(r.pass, b, r.legs[1].years, r.id);
        } else link(a, b, r.years, r.id);
    }
    for (const list of adj.values()) list.sort((x, y) => byKey(x.to, y.to));
    const zones = new Map(scenario.seaZones.map((z) => [z.id, z]));
    // the sea's own graph: each zone's ports (by key) and the zones next to it, both in order
    const sea = { hopDays: Math.round((scenario.fleetHopMonths ?? 2) * MONTH), ports: new Map(), next: new Map(), reach: new Map(), steps: new Map(), board: new Map() };
    // each zone's hop, in days: its own months where the scenario sizes them (tools/map.js: Sea zones take time by their size), else the
    // scenario's months a zone
    sea.hop = new Map(scenario.seaZones.map((z) => [z.id, Math.round((z.months ?? scenario.fleetHopMonths ?? 2) * MONTH)]));
    for (const z of scenario.seaZones) {
        sea.ports.set(z.id, (z.ports ?? []).map(String).filter((k) => nodes.has(k)).sort(byKey));
        sea.next.set(z.id, [...(z.next ?? [])].sort(byKey));
    }
    return { scenario, nodes, adj, legDays, straits, zones, sea, keys: [...nodes.keys()].sort(byKey), x: scenario.scaleX,
        // the settlements in the Holy Roman Empire, by id: whoever holds one is a German state (RULES.md §10)
        hre: new Set(scenario.settlements.filter((s) => s.hre).map((s) => s.id)),
        // of them, Imperial Italy's: land of the Empire whose holders are no German states for the crown
        italy: new Set(scenario.settlements.filter((s) => s.italy).map((s) => s.id)),
        // the warmonger score a settlement taken or integrated adds, × this (RULES.md §10, Warmongers): 1 but on a larger map
        warmongerScale: scenario.warmongerScale ?? 1,
        // treasures and silver mines (RULES.md §6, Treasure): the gold a town's 1440 lords lose with it, by id; and the mines that pay their
        // holder a year from the year they opened, by id: { money, from }. Who held each town at the start, for the treasure
        treasure: new Map(scenario.settlements.filter((s) => s.treasure).map((s) => [s.id, s.treasure])),
        silver: new Map(scenario.settlements.filter((s) => s.silver).map((s) => [s.id, { money: s.silver, from: s.silverFrom ?? 0 }])),
        startOwner: new Map(scenario.settlements.map((s) => [s.id, s.country])),
        // the colony sites: empty places a country may found as towns (colony.js), by id
        sites: new Set(scenario.settlements.filter((s) => s.site).map((s) => s.id)),
        // and the year from which each may be founded, where the scenario says (World 1440: 30 years before its founding in history)
        siteFrom: new Map(scenario.settlements.filter((s) => s.site && s.siteFrom).map((s) => [s.id, s.siteFrom])),
        // and who founded it in history and when, where it says: the computer of another country leaves it to them till then (src/ai/util.js)
        siteFor: new Map(scenario.settlements.filter((s) => s.site && s.siteFor).map((s) => [s.id, { codes: s.siteFor, year: s.siteFounded }])),
        // the spice ports (RULES.md §6, Spices): what each pays a year to whoever holds it — or blockades it — by id: { money, kind }; and
        // the countries the scenario says sail for the Indies, to whom it is worth twice as much
        spice: new Map(scenario.settlements.filter((s) => s.spice).map((s) => [s.id, { money: s.spice, kind: s.spiceKind ?? "spices" }])),
        indies: new Set(scenario.countries.filter((c) => c.indies).map((c) => c.code)),
        // the fur towns (RULES.md §6, Furs): what each pays its holder a year, by id — Siberia's sables
        fur: new Map(scenario.settlements.filter((s) => s.fur).map((s) => [s.id, s.fur])),
        // the plantations (RULES.md §6, Plantations): what each pays a year from its year, by id: { crop, money, from }
        crops: new Map(scenario.settlements.filter((s) => s.crop).map((s) => [s.id, { crop: s.crop, money: s.cropMoney, from: s.cropFrom }])),
        // the share of its people's tax a country's treasury sees, by code (RULES.md §2, Tax): 1 but where the scenario says less
        revenue: new Map(scenario.countries.filter((c) => c.revenue).map((c) => [c.code, c.revenue])),
        // the peoples without immunity (RULES.md §11, The Great Dying), and the towns they held at the start, by id, with the shares of
        // their people they lose each year: { first, then }
        immune: new Set((scenario.dying ?? []).flatMap((g) => g.peoples)),
        noImmunity: new Map(scenario.settlements.flatMap((s) => { const g = (scenario.dying ?? []).find((x) => x.peoples.includes(s.country)); return g ? [[s.id, { first: g.first, then: g.then, region: g }]] : []; })) };
}

// the ports a voyage from the port `key` could reach, whatever the fleets: all within SEA_ZONES_MAX zones — never a scenario's
// longer reach (laneZones), which is the carracks' alone — in order (the reach
// of a peace, RULES.md §10) — never across the open ocean (RULES.md §8): no peace hands over land on its far side. Worked out once a
// zone, and kept with the map, which never changes
// how many zones a voyage by sea lane may cross: the scenario's own number (scenario.json, seaLanes), else SEA_ZONES_MAX
export const laneZones = (map) => map.scenario?.seaLanes ?? SEA_ZONES_MAX;

export function portsInReach(map, key) {
    const n = map.nodes.get(key);
    if (!n?.port || !n.zone) return [];
    if (!map.sea.reach.has(n.zone)) {
        const zones = new Set([n.zone]);
        for (let ring = [n.zone], d = 1; d < SEA_ZONES_MAX; d++) ring = ring.flatMap((z) => map.sea.next.get(z) ?? []).filter((z) => !map.zones.get(z)?.ocean && !zones.has(z) && zones.add(z));
        map.sea.reach.set(n.zone, [...zones].flatMap((z) => map.sea.ports.get(z) ?? []).sort(byKey));
    }
    return map.sea.reach.get(n.zone);
}

// how deep into its voyage an army is in zone `z`, coming from a zone at `depth` (the zone it boards in is 1): one more — but the
// open ocean (RULES.md §8) counts none, and beyond it the count starts again; and may it sail on into `z`: while the voyage has
// zones left, and into the ocean at any depth
export const seaDepth = (map, z, depth) => (map.zones.get(z)?.ocean ? 0 : depth + 1);
export const maySail = (map, z, depth) => depth < laneZones(map) || Boolean(map.zones.get(z)?.ocean);

// the days a fleet or an army at sea takes to enter zone `z` (RULES.md §8): the zone's own, by its size, where the scenario says so
export const hopInto = (map, z) => map.sea.hop?.get(z) ?? map.sea.hopDays;
// the days of a voyage through these zones, each entered in turn
export const voyageDays = (map, zones) => zones.reduce((n, z) => n + hopInto(map, z), 0);

// is two places one after the other a voyage by sea lane: both ports, and no leg between them
export const isVoyage = (map, a, b) => !map.legDays.has(legKey(a, b)) && Boolean(map.nodes.get(a)?.port && map.nodes.get(b)?.port);
export const waypoint = (k) => k.charCodeAt(0) === 126;   // "~"

// the steps out of a waypoint, a zone at a depth: to its ports, and on to the zones next to it while the voyage has zones left.
// Each says what it is (`sea`: { board | sail | land: zone }) for `edgeOk` to judge. Kept with the map, which never changes
function seaEdges(map, key) {
    if (map.sea.steps.has(key)) return map.sea.steps.get(key);
    const [, zone, d] = key.split("~"), depth = Number(d), out = [];
    for (const p of map.sea.ports.get(zone) ?? []) out.push({ to: p, days: 0, sea: { land: zone } });
    for (const z of map.sea.next.get(zone) ?? []) if (maySail(map, z, depth)) out.push({ to: `~${z}~${seaDepth(map, z, depth)}`, days: hopInto(map, z), sea: { sail: z } });
    map.sea.steps.set(key, out);
    return out;
}

// the steps out of a place or waypoint: its legs, and with `sea` the sea's (for searches of their own, as the computer's)
export function stepsOf(map, key, sea = false) {
    if (waypoint(key)) return seaEdges(map, key);
    const legs = map.adj.get(key), n = sea && map.nodes.get(key);
    if (!n?.port || !n.zone) return legs;
    if (!map.sea.board.has(key)) map.sea.board.set(key, [...legs, { to: `~${n.zone}~1`, days: hopInto(map, n.zone), sea: { board: n.zone } }]);
    return map.sea.board.get(key);
}

// Dijkstra over the legs, from a place ({ node }) or a point on a leg ({ from, to, f, days }, f the way along
// from `from`). `ok(key)` says which places may be entered. Stops at the first place `goal` accepts (ties go to
// the lower key) and returns { target, days, path }, the path listing every place to reach in order — from a
// point on a leg it starts with the end of the leg the army heads for. Null when no goal can be reached. With `sea`, it may
// also sail by sea lane, as `edgeOk` allows (seaEdges).
function search(map, start, ok, goal, edgeOk = () => true, sea = false) {
    const dist = new Map(), prev = new Map(), done = new Set();
    if (start.node) {
        dist.set(start.node, 0);
        prev.set(start.node, null);
    } else {
        for (const [k, d] of [[start.from, start.f * start.days], [start.to, (1 - start.f) * start.days]]) {
            if (ok(k) && (!dist.has(k) || d < dist.get(k))) { dist.set(k, d); prev.set(k, null); }
        }
    }
    for (;;) {
        let best = null;
        for (const [k, d] of dist) if (!done.has(k) && (best === null || d < dist.get(best) || (d === dist.get(best) && k < best))) best = k;
        if (best === null) return null;
        done.add(best);
        if (best !== start.node && !waypoint(best) && goal(best)) {
            const path = [];
            for (let k = best; k !== null; k = prev.get(k)) if (!waypoint(k)) path.unshift(k);
            if (start.node) path.shift();
            return { target: best, days: dist.get(best), path };
        }
        for (const e of stepsOf(map, best, sea)) {
            if (done.has(e.to) || (!waypoint(e.to) && !ok(e.to)) || !edgeOk(best, e)) continue;
            const d = dist.get(best) + e.days;
            if (!dist.has(e.to) || d < dist.get(e.to)) { dist.set(e.to, d); prev.set(e.to, best); }
        }
    }
}

// the fastest way to `target`; `edgeOk(from, edge)` may close a leg (a strait without the ships)
export const findRoute = (map, start, target, ok, edgeOk, sea = false) => search(map, start, ok, (k) => k === target, edgeOk, sea);

// the nearest place `isGoal` accepts
export const findNearest = (map, start, ok, isGoal, edgeOk, sea = false) => search(map, start, ok, isGoal, edgeOk, sea);
