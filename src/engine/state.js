// The game state and its starting values (RULES.md §2). The state is plain JSON — a snapshot is the state as a
// string — and holds everything that changes; the map (map.js) holds what does not. Also the questions every
// other module asks of it: who owns a place, who is at war, where an army may go.

import { memoTable } from "./memo.js";
import { emptyMen } from "./army.js";
import { MERCENARY_SHARE, PEOPLE_FLOOR, START_TECHS } from "./costs.js";
import { seedRandom } from "./random.js";
import { friendly, grantsAccess } from "./relations.js";
import { dayOf } from "./calendar.js";

// bump when the same commands on the same seed would play out differently, or replays of older games break
export const RULES_VERSION = 100;
// bump when the shape of the state changes
export const FORMAT = 27;

export function emptyReserve() {
    return { stone: 0, swords: 0, pikes: 0, cavalry: 0, handCannons: 0, arquebuses: 0, muskets: 0, cannons: 0 };
}

// a country as the state keeps it: one of the scenario's as the game begins, or one risen from its rebels (events.js, riseAsState)
export function makeCountry({ code, name, capital, religion = null, navy = 1, treasury, techs = START_TECHS, arms = null, nomad = false }) {
    return {
        code, name, capital,
        // the share of its men's power it fights at until it has learnt steel (RULES.md §5, Arms): only for a country a scenario
        // starts without the arms of the rest — no such key for anyone else
        ...(arms ? { arms } : {}),
        // a nomad people (RULES.md §2, Nomads; nomads.js), until it settles down — no such key for anyone else
        ...(nomad ? { nomad: true } : {}),
        // in a union, the capital of each country that joined it, kept as one of its own (RULES.md §10, Union): [{ of: the
        // country that joined, at: the settlement, or null while it has none }] — the first capital is `capital`
        seats: [],
        // its faith (RULES.md §2, Religion), from the scenario, or null on a map without religions; and the day it adopted the
        // Reformation, or null
        religion, reformed: null,
        // its navy cap × this (RULES.md §9): a sea power the scenario gives a fleet larger than people ÷ 2000, in proportion, so
        // that it starts at its cap as every other coastal country does; 1 for everyone else
        navy,
        // treasury x × pop × 2 (RULES.md §2)
        treasury, bank: 0, loans: 0, noBorrowUntil: 0, debtSince: null,
        tax: 2, taxSum: 0, harvest: false, slider: 50, law: "feudal", lawDay: null,
        techs: [...techs], target: null, r: 0, reserve: emptyReserve(), training: [], hires: [],
        warmonger: 0, overlord: null, subjectKind: null, vassalSince: null,
        // the day it lost its last settlement and was out of the game (elimination.js), or null
        out: null,
        // the region it proclaimed that made it a new state (its name, code and colour: SCENARIO.md, Special coring), or null
        formed: null,
        // risen from rebels (RULES.md §11): the code and colour the map shows it by, the country it rose against, and the day; or null
        risen: null,
    };
}

export function initialState(map, seed, humans = []) {
    const sc = map.scenario;
    const state = {
        format: FORMAT, rulesVersion: RULES_VERSION, seed, rng: seedRandom(seed), day: 0, nextId: 1,
        countries: {}, settlements: {}, armies: {}, fleets: {}, posts: {}, wars: [], cooldowns: {}, rebels: 0,
        // the mercenaries for hire in the world (RULES.md §8; economy.js, mercenariesMonth): 1% of its people as the game begins
        mercenaries: MERCENARY_SHARE * sc.settlements.reduce((n, s) => n + s.pop, 0),
        // diplomacy (src/engine/diplomacy.js): who the humans are, agreements, a record of each war, what the world
        // remembers, questions waiting for a human's answer, and the winner once there is one
        humans: [...humans], agreements: [], warInfo: {}, memory: { lastWar: {}, broke: {}, betrayed: {}, refused: {}, proposed: {}, empire: {}, unions: [] },
        offers: [], offerSeq: 0, winner: null,
        // the Holy Roman Empire's crown and its elections, or null on a map without electors: set by Game.create (empire.js)
        empire: null,
        // a long game's victory — { settlements, hold } — or null for the scenario's; and who is holding it, since when (victory.js)
        victory: null, holding: null,
    };
    for (const c of sc.countries) {
        state.countries[c.code] = makeCountry({ code: c.code, name: c.name, capital: c.capital, religion: c.religion ?? null, navy: c.navy ?? 1,
            treasury: sc.scaleX * c.pop * 2, arms: c.arms ?? null, nomad: Boolean(c.nomad),
            // a people without steel — without swords (RULES.md §5, Arms): stone, and of the rest what the scenario does not take away
            techs: [...((c.without ?? []).includes("swords") ? ["stone"] : []), ...START_TECHS.filter((t) => !(c.without ?? []).includes(t))] });
    }
    const faithOf = new Map(sc.countries.map((c) => [c.code, c.religion ?? null]));
    // (a colony site is no settlement until a country founds it: RULES.md §2, Colonies; colony.js)
    for (const s of sc.settlements) {
        state.nextId = Math.max(state.nextId, s.id + 1);         // (a site's id too: it is never another's)
        if (s.site) continue;
        state.settlements[s.id] = {
            // faith: its people's (RULES.md §2, Religion) — the scenario's for them if it gives one, else their 1440 ruler's; changed only
            // by the Reformation of the land's own ruler
            // (a scenario may give other cores, and the year its owner took it: map.js, Cores)
            id: s.id, owner: s.country, pop: s.pop, cores: s.cores ? [...s.cores] : [s.country], heldSince: s.heldFrom ? dayOf(s.heldFrom) : 0, siege: null, faith: s.faith ?? faithOf.get(s.country) ?? null,
            walls: s.walls === true, library: s.university === true, workshop: false, market: false, courthouse: false,
            // a university (with its library: a scenario's of 1440), a star fort (bought over walls: the trace italienne)
            university: s.university === true, starFort: false,
        };
        state.nextId = Math.max(state.nextId, s.id + 1);
    }
    // a sword-armed garrison of pop ÷ 25 in every settlement, numbered like its settlement — armed with stone where its people have
    // no steel (RULES.md §5, Arms)
    const stone = new Set(sc.countries.filter((c) => (c.without ?? []).includes("swords")).map((c) => c.code));
    for (const s of [...sc.settlements].filter((x) => !x.site).sort((a, b) => a.id - b.id)) {
        const men = emptyMen();
        men[stone.has(s.country) ? "stone" : "swords"] = s.pop / 25;
        state.armies[s.id] = makeArmy(s.id, s.country, String(s.id), men);
    }
    // a coastal country's ships, as cogs in one fleet, in its capital's port or else its lowest-numbered port
    for (const c of sc.countries) {
        if (!c.ships) continue;
        const ports = sc.settlements.filter((s) => s.country === c.code && s.port).map((s) => s.id).sort((a, b) => a - b);
        if (!ports.length) continue;
        const port = ports.includes(c.capital) ? c.capital : ports[0];
        const f = makeFleet(state.nextId++, c.code, { cogs: c.ships }, port, map.nodes.get(String(port)).zone, 0);
        state.fleets[f.id] = f;
    }
    return state;
}

function makeArmy(id, owner, at, men, cannons = 0, crew = 0) {
    return { id, owner, men, mercs: 0, cannons, crew, at, march: null, path: [], storm: false, retreating: false, relief: false, arrived: 0 };
}

// a fleet is in a port (port is the settlement), or at sea (port null) in the sea zone `zone`; on its way to the
// next zone it has `moving`, and until it arrives it can neither fight, blockade nor be fought
export function makeFleet(id, owner, ships, port, zone, since) {
    return { id, owner, ships: { cogs: 0, carracks: 0, galleons: 0, menOfWar: 0, ...ships }, port, zone, since, order: null, moving: null };
}

export function newArmy(state, owner, at, men, cannons = 0, crew = 0, mercs = 0) {
    const army = makeArmy(state.nextId++, owner, at, men, cannons, crew);
    army.mercs = mercs;
    state.armies[army.id] = army;
    return army;
}

export function newFleet(state, owner, ships, port, zone) {
    const f = makeFleet(state.nextId++, owner, ships, port, zone, state.day);
    state.fleets[f.id] = f;
    return f;
}

export function removeArmy(state, army) {
    delete state.armies[army.id];
}

export const isAlive = (state, army) => state.armies[army.id] === army;

// every army, in id order (the state's object keys are whole numbers, which JavaScript keeps in order)
export const armyList = (state) => Object.values(state.armies);
export const fleetList = (state) => Object.values(state.fleets);
// the armies, fleets and settlements of one owner, in id order: while the memory is on (memo.js) from a table of every owner's made
// once, asked for again and again by the computer players, each a copy; else by a look through them all
const groupBy = (list, keyOf) => {
    const m = new Map();
    for (const x of list) { const k = keyOf(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
    return m;
};
const ofOwner = (name, list, code) => {
    const t = memoTable(name, () => groupBy(list(), (x) => x.owner));
    return t ? (t.get(code) ?? []).slice() : list().filter((x) => x.owner === code);
};
export const armiesOf = (state, code) => ofOwner("armiesByOwner", () => armyList(state), code);
export const fleetsOf = (state, code) => ofOwner("fleetsByOwner", () => fleetList(state), code);
export const settlementsOf = (state, code) => ofOwner("settlementsByOwner", () => Object.values(state.settlements), code);
// the armies at a place, in id order. Within `withPlacesIndexed` they come from an index of every place made once: for a loop over
// many places in which no army arrives anywhere — the day's battles and settling (day.js), where armies only leave (a retreat is
// a march) or die — each one still checked to be there, and alive, when asked for; while the memory is on (memo.js), from a table made once
let byPlace = null;
export function armiesAt(state, key) {
    if (byPlace?.armies === state.armies) return (byPlace.map.get(key) ?? []).filter((a) => a.at === key && state.armies[a.id] === a);
    const t = memoTable("armiesByPlace", () => groupBy(armyList(state).filter((a) => a.at), (a) => a.at));
    return t ? (t.get(key) ?? []).slice() : armyList(state).filter((a) => a.at === key);
}
export function withPlacesIndexed(state, fn) {
    if (byPlace) return fn();
    const map = new Map();
    for (const a of armyList(state)) if (a.at) { if (!map.has(a.at)) map.set(a.at, []); map.get(a.at).push(a); }
    byPlace = { armies: state.armies, map };
    try { return fn(); } finally { byPlace = null; }
}

export const warKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
// (while the memory is on, memo.js, from a set of the wars made once: asked tens of thousands of times a day by the computer players)
export const atWar = (state, a, b) => {
    if (a === b) return false;
    const set = memoTable("warSet", () => new Set(state.wars));
    return set ? set.has(warKey(a, b)) : state.wars.includes(warKey(a, b));
};

// what a country's men fight at (RULES.md §5, Arms): a scenario's lesser arms until it has learnt steel, 1 for everyone else
// (a player's copy of the game does not know another country's techs: it counts that one as still without)
export const armsOf = (state, code) => { const c = state.countries[code]; return c?.arms && !(c.techs ?? []).includes("steel") ? c.arms : 1; };

// peasant rebels are a country of their own (src/engine/events.js), made of the people of `of`
export const isRebel = (state, code) => Boolean(state.countries[code]?.rebel);

// a person leaves their country for one it gave birth to (RULES.md §11, Leading a revolt; lead.js, history.js): their own peasants'
// revolt, or the state or rebels a scenario's event raised. `from` is the computer's from now on, `to` theirs — a proposal to it waits
// for them, the computer gives it no orders; the "led" event tells the server, which moves their seat (src/game/rooms.js)
export function handOver(state, from, to, events) {
    state.humans = state.humans.map((h) => (h === from ? to : h));
    // (and who was left, for the computer players: a country they were told is a person's, theirs to play now — src/ai/index.js)
    (state.memory.left ??= []).push(from);
    events.push({ type: "led", day: state.day, country: to, from });
}

// a place's owner: a settlement's, or for a pass the owner of the settlement whose land it lies in (RULES.md §8)
// (null for a colony site not yet founded: no one's, and no settlement in the state — colony.js)
export const ownerOf = (game, key) => game.state.settlements[game.map.nodes.get(key).land]?.owner ?? null;

// is the settlement core for the country? Peasant rebels hold cores on everything (RULES.md §11).
// the capitals a country holds (RULES.md §2): its own and, in a union, each joined country's (`seats`) — each still held, once
export function capitalsOf(state, code) {
    const c = state.countries[code];
    if (!c) return [];
    const ids = [c.capital, ...(c.seats ?? []).map((x) => x.at)];
    return ids.filter((id, i) => id !== null && id !== undefined && state.settlements[id]?.owner === code && ids.indexOf(id) === i);
}
export const isCore = (state, s, code) => s.cores.includes(code) || isRebel(state, code);

// neutral land is closed (RULES.md §10): an army may enter land that is its own country's, its subjects' or
// the Empire's reforms in the order the Diet must pass them (empire.js, REFORMS, holds the rest of each): has `key` passed? Asked by
// name, never by how many have passed, so that the order may change
export const REFORM_ORDER = ["landfriede", "court", "penny", "circles"];
export const reformPassed = (st, key) => (st.empire?.reforms ?? 0) > REFORM_ORDER.indexOf(key);

// overlord's, its allies' (either kind), a country's that gives it military access, or an enemy's
export function canEnter(game, country, key) {
    if (!game.state.settlements[game.map.nodes.get(key)?.land]) return false;      // an empty colony site: no one may enter it
    const owner = ownerOf(game, key), st = game.state, post = (st.tradePosts?.[key] ?? []).find((p) => p.owner === country);
    return owner === country || atWar(st, country, owner) || friendly(st, country, owner) || grantsAccess(st, owner, country)
        // a trading post of its own there, open (trade.js): the port, and only the port, as if its own
        || (post?.owner === country && owner !== country && !atWar(st, country, owner))
        // the Imperial Circles: every German state gives the Emperor military access — to each settlement of the Empire's land
        || (reformPassed(st, "circles") && st.empire.emperor === country && game.map.hre.has(game.map.nodes.get(key).land));
}

// is `code` a German state (RULES.md §10, The Emperor): where the scenario has an Emperor, one with a capital inside the Empire and
// outside Imperial Italy — an outsider holding a town of it is no German state, nor is Milan; on a map with only the plain proposal,
// any holder of a settlement in it
export function isGermanState(game, code) {
    const st = game.state;
    if (!st.countries[code] || st.countries[code].rebel) return false;
    if (st.empire) return capitalsOf(st, code).some((id) => game.map.hre.has(id) && !game.map.italy.has(id));
    for (const id in st.settlements) if (st.settlements[id].owner === code && game.map.hre.has(Number(id))) return true;
    return false;
}

// does `code` sail for the Indies (RULES.md §6, Spices): the scenario says so, or an event made it so (history.js: the Dutch Republic)
export const isIndies = (game, code) => game.map.indies.has(code) || Boolean(game.state.countries[code]?.indies);

// is `b` a friend of `a`: the same country, an ally, a subject or an overlord
export const isFriend = (state, a, b) => friendly(state, a, b);

// casualties cost population, spread over the country's settlements by their pop (RULES.md §2). Rebels are people
// of the country they rose against. No settlement goes below PEOPLE_FLOOR: in rounds, each above it its share by pop, down to the floor
// at most, what it could not give shared again among the rest; what none can give is not taken. (Not a number, or none: nothing.)
export function killPeople(state, country, n) {
    if (!(n > 0)) return;
    country = state.countries[country]?.of ?? country;
    let left = n;
    for (let open = Object.values(state.settlements).filter((s) => s.owner === country && s.pop > PEOPLE_FLOOR); left > 1e-6 && open.length;
        open = open.filter((s) => s.pop > PEOPLE_FLOOR + 1e-9)) {
        const total = open.reduce((t, s) => t + s.pop, 0), share = left;
        for (const s of open) {
            const take = Math.min(share * s.pop / total, s.pop - PEOPLE_FLOOR);
            s.pop -= take;
            left -= take;
        }
    }
}
