// Fleets (RULES.md §7, §8): a fleet is in a port or at sea in one sea zone, sails to a neighbouring zone in 2
// months, and while sailing is neither fought nor fights. Patrols engage enemy fleets at sea; a blockade halves
// the money of an enemy port; armies may cross a strait, or sail a sea lane, only where their country has the ships.
//
// Ships need 50 crew at sea (not in port), who are soldiers: they pay upkeep, are not civilians, and count on the
// navy cap. Crew of ships sunk are lost from the population.

import { shareOut } from "./army.js";
import { COOLDOWN_DAYS, damage, mayFight } from "./battle.js";
import { MONTH, dayOf } from "./calendar.js";
import { CREW_PER_SHIP, NAVIGATION, SEA_ZONES_MAX, SHIPS, SHIP_POWER } from "./costs.js";
import { hopInto, maySail, seaDepth } from "./map.js";
import { memoTable } from "./memo.js";
import { battleRoll } from "./random.js";
import { atWar, fleetList, fleetsOf, killPeople } from "./state.js";

export const shipCount = (fleet) => SHIPS.reduce((n, k) => n + fleet.ships[k], 0);
export const fleetPower = (fleet) => SHIPS.reduce((n, k) => n + fleet.ships[k] * SHIP_POWER[k], 0);
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);

// a fleet that can fight and be fought: at sea, not on its way
export const atSea = (f) => !f.port && !f.moving;

// ship crew at sea, for upkeep, civilians and the navy cap
export const crewAtSea = (state, country) => sum(fleetsOf(state, country).filter((f) => !f.port), (f) => shipCount(f) * CREW_PER_SHIP);

// the country's ships in a sea zone, at sea or in its ports, not counting fleets on their way; `oceanGoing`: only those that may
// cross the open ocean (RULES.md §8: carracks and better, not cogs)
export const shipsIn = (state, country, zone, oceanGoing = false) =>
    sum(fleetsOf(state, country).filter((f) => f.zone === zone && !f.moving), (f) => shipCount(f) - (oceanGoing ? f.ships.cogs : 0));

// how much of a voyage's or a hop's days a country's ships take: a quarter less with navigation (RULES.md §8, World 1440's own)
export const pace = (game, country) => (game.state.countries[country]?.techs?.includes("navigation") ? NAVIGATION : 1);
// a fleet's hop into zone `z`: the zone's own days, where the scenario sizes its zones (map.js, hopInto), at its country's pace
export const sailDays = (game, z, country) => hopInto(game.map, z) * pace(game, country);

// the fleets blockading at sea, in id order — a short list, found once by a caller that asks about many ports (economy.js)
export const blockaders = (state) => fleetList(state).filter((f) => f.order?.type === "blockade" && atSea(f));

// the ports under blockade: settlements an enemy fleet blockades at sea in their zone (`fleets`: blockaders(state), if the caller has it)
export function blockaded(game, fleets = blockaders(game.state)) {
    const st = game.state, out = new Set();
    for (const f of fleets) {
        const s = st.settlements[f.order.port];
        if (s && game.map.nodes.get(String(s.id)).zone === f.zone && atWar(st, f.owner, s.owner)) out.add(s.id);
    }
    return out;
}

// who takes a spice port's money this year (RULES.md §6, Spices): a country at war with its holder blockading it — the one with the
// most ships there, then the lowest fleet — or else its holder
export function spiceTaker(game, id, fleets = blockaders(game.state)) {
    const st = game.state, s = st.settlements[id];
    if (!s || !game.map.spice.has(Number(id))) return null;
    const zone = game.map.nodes.get(String(id)).zone;
    const by = fleets.filter((f) => f.order.port === Number(id) && f.zone === zone && atWar(st, f.owner, s.owner))
        .sort((a, b) => shipCount(b) - shipCount(a) || a.id - b.id)[0];
    return by ? by.owner : s.owner;
}

// armies may cross a strait if their country has at least 10 × x ships in its zone (RULES.md §8) — ocean-going ones for a voyage
// across the open ocean
export const crossable = (game, country, zone, oceanGoing = false) => shipsIn(game.state, country, zone, oceanGoing) >= game.map.scenario.straitShips;

// is an enemy fleet at sea in the zone — not in one of its ports, nor on its way somewhere (RULES.md §8): then the zone is not
// the country's to cross, however many ships it has there
// (while the memory is on, memo.js, from a table of the fleets at sea by zone made once)
export const contested = (state, country, zone) => {
    const t = memoTable("fleetsAtSeaByZone", () => { const m = new Map(); for (const f of fleetList(state)) if (atSea(f)) { if (!m.has(f.zone)) m.set(f.zone, []); m.get(f.zone).push(f); } return m; });
    return (t ? t.get(zone) ?? [] : fleetList(state).filter((f) => f.zone === zone && atSea(f))).some((f) => atWar(state, country, f.owner));
};
// the open ocean (RULES.md §8, The open ocean): the zones a scenario marks so — the Atlantic between the Old World and the New on a
// world map — no fleet sails into, nor army crosses by sea lane, before 1492; from then, a country that has researched carracks may,
// with carracks and better: a fleet with cogs in it stays out
export const OCEAN_FROM = dayOf(1492, 1, 1);
export const isOcean = (map, zone) => Boolean(map.zones.get(zone)?.ocean);
export const oceanOpen = (game, country) => game.state.day >= OCEAN_FROM && Boolean(game.state.countries[country]?.techs.includes("carracks"));
// 1 January 1492 on a map with an open ocean: every player is told it is open (TODO.md #62) — news for all, no change to the game
export function oceanDay(game, events) {
    if (game.state.day === OCEAN_FROM && game.map.scenario.seaZones.some((z) => z.ocean)) events.push({ type: "oceanOpen", day: game.state.day, everyone: true, concern: [] });
}
// may the country's ships enter the zone — `fleet` given, that fleet: any but the open ocean, and that once it is open to them, and
// then not a fleet with cogs
export const mayEnter = (game, country, zone, fleet = null) => !isOcean(game.map, zone) || (oceanOpen(game, country) && !(fleet?.ships.cogs > 0));
// may an army of the country set out across a strait in the zone: enough ships of its own there, and no enemy's
export const straitClear = (game, country, zone) => crossable(game, country, zone) && !contested(game.state, country, zone);

// one naval battle between two sides' fleets (RULES.md §7): power (cogs + carracks × 3 + galleons × 5 + men-of-war
// × 8) × (2d6 + 4), losses as on land applied to ships in whole numbers; the crew of sunk ships die. `tie` is the
// side that wins equal power. Fleets with no ships left are removed.
export function fleetBattle(game, { kind, zone, a, b, tie }) {
    const st = game.state;
    const rollA = battleRoll(st), rollB = battleRoll(st);
    const pa = sum(a, fleetPower) * rollA, pb = sum(b, fleetPower) * rollB;
    const winner = pa > pb ? "a" : pb > pa ? "b" : tie;
    const dmg = winner === "a" ? damage(pa, pb) : damage(pb, pa);
    const side = (fleets, p, roll) => ({
        countries: [...new Set(fleets.map((f) => f.owner))], fleets: fleets.map((f) => f.id), men: sum(fleets, shipCount), unit: "ships", cannons: 0,
        power: p, roll, dead: 0,
    });
    const ev = { type: "battle", kind, day: st.day, place: zone, winner, a: side(a, pa, rollA), b: side(b, pb, rollB), destroyed: [] };
    for (const [fleets, pct, s] of [[a, winner === "a" ? dmg.winner : dmg.loser, ev.a], [b, winner === "b" ? dmg.winner : dmg.loser, ev.b]]) {
        for (const f of fleets) {
            const sunk = Math.min(shipCount(f), Math.round(shipCount(f) * pct));
            const lost = shareOut(f.ships, SHIPS, sunk);
            for (const k of SHIPS) f.ships[k] -= lost[k];
            killPeople(st, f.owner, sunk * CREW_PER_SHIP);
            s.dead += sunk;
            if (!shipCount(f)) { delete st.fleets[f.id]; ev.destroyed.push(f.id); }
        }
    }
    for (const x of a) for (const y of b) st.cooldowns[x.id < y.id ? `${x.id}|${y.id}` : `${y.id}|${x.id}`] = st.day + COOLDOWN_DAYS;
    return ev;
}

// the country's port in a zone a fleet makes for — the first by id — or undefined
const homePort = (game, country, zone, except = null) => (game.map.zones.get(zone)?.ports ?? []).filter((p) => p !== except && game.state.settlements[p]?.owner === country).sort((x, y) => x - y)[0];

// the losing side runs for its nearest port in the zone, if it has one, and waits there
function runForPort(game, fleets, zone, events) {
    const st = game.state;
    for (const f of fleets) {
        if (!st.fleets[f.id] || f.port) continue;
        const port = homePort(game, f.owner, zone);
        if (port === undefined) continue;
        f.port = port;
        f.order = null;
        events.push({ type: "fleetInPort", day: st.day, fleet: f.id, owner: f.owner, port });
    }
}

// a port that changes hands (RULES.md §7): the fleets in it that are not the new owner's slip out, to another port of
// their country in the zone, or else to sea there — crew or no crew under the navy cap, since they have no choice
export function leavePort(game, s, events) {
    const st = game.state, zone = game.map.nodes.get(String(s.id)).zone;
    for (const f of fleetList(st)) {
        if (f.port !== s.id || f.owner === s.owner) continue;
        const port = homePort(game, f.owner, zone, s.id);
        f.order = null;
        f.port = port ?? null;
        events.push(port !== undefined ? { type: "fleetInPort", day: st.day, fleet: f.id, owner: f.owner, port, fled: s.id }
            : { type: "fleetAtSea", day: st.day, fleet: f.id, owner: f.owner, zone, fled: s.id });
    }
}

// blockades of ports that are no longer an enemy's (RULES.md §7): taken by the fleet's own side or a friend, or at peace with the
// fleet's country now — the order ends the same day and the fleet stays at sea where it is, free for another
export function liftBlockades(game, events) {
    const st = game.state;
    for (const f of fleetList(st)) {
        if (f.order?.type !== "blockade") continue;
        const s = st.settlements[f.order.port];
        if (s && atWar(st, f.owner, s.owner)) continue;
        f.order = null;
        events.push({ type: "blockadeLifted", day: st.day, fleet: f.id, owner: f.owner, port: s?.id ?? null });
    }
}

// a country that has lost its last port (RULES.md §7) pays off its fleets: with no harbour to come home to, every one of
// them — in port, at sea or sailing — is disbanded, its ships lost and its crew back among the civilians
export function payOffPortless(game, country, events) {
    const st = game.state;
    if (!st.countries[country] || Object.values(st.settlements).some((s) => s.owner === country && game.map.nodes.get(String(s.id)).port)) return;
    for (const f of fleetList(st)) {
        if (f.owner !== country) continue;
        const ships = shipCount(f);
        delete st.fleets[f.id];
        events.push({ type: "fleetPaidOff", day: st.day, fleet: f.id, owner: country, ships, crew: f.port ? 0 : ships * CREW_PER_SHIP });
    }
}

// each day: fleets that have reached the next zone arrive, and patrols engage the enemy fleets at sea in their zone
export function navalDay(game, events) {
    const st = game.state;
    for (const f of fleetList(st)) {
        if (f.moving && f.moving.end <= st.day) {
            f.zone = f.moving.to;
            f.since = f.moving.end;
            f.moving = null;
            events.push({ type: "fleetArrives", day: st.day, fleet: f.id, owner: f.owner, zone: f.zone });
        }
    }
    for (const zone of game.map.zones.keys()) {
        const fleets = fleetList(st).filter((f) => f.zone === zone && atSea(f));
        const owners = [...new Set(fleets.map((f) => f.owner))].sort();
        for (let i = 0; i < owners.length; i++) {
            for (let j = i + 1; j < owners.length; j++) {
                if (!atWar(st, owners[i], owners[j])) continue;
                const live = (o) => fleets.filter((f) => f.owner === o && st.fleets[f.id] === f && atSea(f));
                const A = live(owners[i]), B = live(owners[j]);
                if (!A.length || !B.length) continue;
                const patrolA = A.some((f) => f.order?.type === "patrol"), patrolB = B.some((f) => f.order?.type === "patrol");
                if ((!patrolA && !patrolB) || !mayFight(st, A, B)) continue;
                // the patrolling side attacks; if both patrol, the side that came to the zone later does
                const first = (side) => [Math.min(...side.map((f) => f.since)), Math.min(...side.map((f) => f.id))];
                const aFirst = patrolA && patrolB ? first(A)[0] < first(B)[0] || (first(A)[0] === first(B)[0] && first(A)[1] < first(B)[1]) : !patrolA;
                const [att, def] = aFirst ? [B, A] : [A, B];
                const ev = fleetBattle(game, { kind: "naval", zone, a: att, b: def, tie: "b" });
                events.push(ev);
                runForPort(game, ev.winner === "a" ? def : att, zone, events);
            }
        }
    }
}

// the way by sea from the port `from` to the port `to` for the country's armies (RULES.md §8, Sea lanes): the zones it sails
// through, the first and the last its own to cross (straitClear), none between with an enemy fleet at sea — the fewest, up to
// SEA_ZONES_MAX, the first by id among equals. `clear` false: the way whatever the fleets (for the reach of a peace, the screen).
// Null if there is none.
// Across the open ocean (map.js, seaDepth), up to SEA_ZONES_MAX to its edge and as many beyond: a zone is worth visiting again only
// at a lower depth, so that off the ocean the search is the plain one, ring by ring.
export function voyage(game, country, from, to, clear = true) {
    const map = game.map, a = map.nodes.get(from)?.zone, b = map.nodes.get(to)?.zone;
    if (!a || !b) return null;
    if (clear && (!straitClear(game, country, a) || !straitClear(game, country, b))) return null;
    const start = `${a}~1`, prev = new Map([[start, null]]), best = new Map([[a, 1]]);
    let found = a === b ? start : null;
    for (let ring = [[a, 1]]; ring.length && !found;) {
        const next = [];
        for (const [z, depth] of ring) for (const y of map.sea.next.get(z) ?? []) {
            if (!maySail(map, y, depth)) continue;
            const d = seaDepth(map, y, depth);
            if ((best.has(y) && best.get(y) <= d) || (clear && y !== b && contested(game.state, country, y)) || !mayEnter(game, country, y) || !farOk(game, country, d)) continue;
            best.set(y, d);
            prev.set(`${y}~${d}`, `${z}~${depth}`);
            next.push([y, d]);
            if (y === b && !found) found = `${y}~${d}`;
        }
        ring = next;
    }
    if (!found) return null;
    const zones = [];
    for (let k = found; k !== null; k = prev.get(k)) zones.unshift(k.slice(0, k.lastIndexOf("~")));
    return zones;
}

// does a voyage cross the open ocean
export const oceanic = (game, zones) => zones.some((z) => isOcean(game.map, z));
// a voyage further than SEA_ZONES_MAX zones, where a scenario lets one go so far (map.js, laneZones: World 1440's six): only for a
// country that has researched carracks, and with carracks and better at both ends, as across the open ocean — the long voyages were
// the carracks' (RULES.md §8, Sea lanes). `depth`: how deep into the voyage a zone is (map.js, seaDepth)
export const farOk = (game, country, depth) => depth <= SEA_ZONES_MAX || Boolean(game.state.countries[country]?.techs?.includes("carracks"));
// does a voyage go further than SEA_ZONES_MAX zones somewhere (the open ocean's own not counted, as seaDepth counts)
export function farVoyage(game, zones) {
    let depth = 1;
    for (const z of zones.slice(1)) { depth = seaDepth(game.map, z, depth); if (depth > SEA_ZONES_MAX) return true; }
    return false;
}

// an army is about to set out by sea lane (RULES.md §8): the ships at both ends, no enemy fleet at sea on the way. Returns the
// zones of its voyage, or null with the reason in `events`
export function crossSea(game, army, from, to, events) {
    const st = game.state, owner = army.owner, map = game.map;
    const fail = (zone, why) => { events.push({ type: "crossFailed", day: st.day, army: army.id, owner, zone, why }); return null; };
    // across the open ocean, or further than SEA_ZONES_MAX zones, the ships at both ends must be carracks and better
    const way = voyage(game, owner, from, to, false), deep = Boolean(way && oceanic(game, way)), far = Boolean(way && farVoyage(game, way));
    for (const zone of new Set([map.nodes.get(from).zone, map.nodes.get(to).zone])) {
        if (!crossable(game, owner, zone)) return fail(zone, "too few ships");
        if (deep && !crossable(game, owner, zone, true)) return fail(zone, "too few ships that sail the open ocean: carracks and better");
        if (far && !crossable(game, owner, zone, true)) return fail(zone, `too few ships for a voyage of more than ${SEA_ZONES_MAX} zones: carracks and better`);
        if (contested(st, owner, zone)) return fail(zone, "an enemy fleet is at sea in the zone");
    }
    return voyage(game, owner, from, to) ?? fail(map.nodes.get(to).zone, "an enemy fleet is at sea on the way");
}

// an army is about to set out across a strait (RULES.md §8): the country must have the ships there, and if an enemy
// fleet is at sea in the zone, its fleets there must beat them first. Returns whether the crossing may begin.
export function crossStrait(game, army, zone, events) {
    const st = game.state, owner = army.owner;
    const fail = (why) => {
        events.push({ type: "crossFailed", day: st.day, army: army.id, owner, zone, why });
        return false;
    };
    if (!crossable(game, owner, zone)) return fail("too few ships");
    // the zone's sea must be wholly the country's: an enemy fleet at sea in it, and the army does not set out (no battle is
    // fought for it — the fleets must clear the sea first)
    if (contested(st, owner, zone)) return fail("an enemy fleet is at sea in the zone");
    return true;
}
