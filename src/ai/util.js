// What the computer players share: their own dice, what a force is worth, who the enemies are, how far places are, and
// which settlement an army is best raised in. Everything here only reads the game.
//
// The dice are the AI's own, seeded from the game's seed, the country, the day and a label — never the game's state.rng
// (docs/design.md, "The computer players"): the AI's commands are logged and a replay applies them without running it.
import { combine } from "../engine/army.js";
import { postError, postsAllowed, postsOf } from "../engine/trade.js";
import { findRoute, isVoyage, maySail, seaDepth, stepsOf, waypoint } from "../engine/map.js";
import { contested, farOk, fleetPower, mayEnter, oceanOpen, straitClear } from "../engine/naval.js";
import { YEAR_DAYS, isIndies, armiesOf, armyList, atWar, canEnter, dayOf, fleetsOf, isRebel, power, scores, settlementsOf, victoryOf } from "../engine/index.js";
import { memo } from "../engine/memo.js";
import { bordering } from "../engine/opinion.js";
import { landFounder } from "../engine/colony.js";
import { countryOf, dueYear, eventsOf, pending } from "../engine/history.js";
import { mayDepart, routeFor } from "../engine/movement.js";
import { CHARACTERS, NOISE } from "./characters.js";
import { LATE_FROM } from "./levels.js";

export function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
}

export function dice(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), s | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// a country's character for the game: how eager it is for war, how much it wants friends, how much it builds. The one the
// scenario gives it (characters.js), each number moved by up to NOISE either way by the seed; with none, rolled at random.
export function flavorOf(seed, code, character = null) {
    const r = dice(hash(`flavor:${seed}:${code}`));
    const base = CHARACTERS[character];
    if (!base) return { aggression: 0.25 + 0.75 * r(), friendliness: 0.3 + 0.7 * r(), builder: 0.3 + 0.7 * r(), character: null };
    const vary = (x) => Math.min(1, Math.max(0.1, x + (2 * r() - 1) * NOISE));
    return { aggression: vary(base.aggression), friendliness: vary(base.friendliness), builder: vary(base.builder), character };
}

// the countries a country holds a grudge against, from the scenario (SCENARIO.md, Rivalries): it attacks them sooner and
// allies with them never. A rivalry goes both ways.
export function rivalsOf(game, code) {
    const out = new Set();
    for (const [a, b] of game.map.scenario.rivalries ?? []) {
        if (a === code) out.add(b);
        else if (b === code) out.add(a);
    }
    return out;
}

// what an army or several together are worth in battle with the dice at their average (RULES.md §5)
export const forcePower = (armies) => (armies.length ? power(combine(armies), 1.4) : 0);
export const armyPower = (army) => forcePower([army]);

// the chance that power `a` beats power `b` (defence and walls already in it) on the rules' dice: each side's power × 2d6+4
// (RULES.md §5), `tieToA` deciding equal power — every pair of throws weighed, nothing drawn from the game's dice
const ROLLS = (() => { const n = new Map(); for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) n.set(x + y + 4, (n.get(x + y + 4) ?? 0) + 1); return [...n]; })();
export function winChance(a, b, tieToA = false) {
    if (a <= 0) return 0;
    if (b <= 0) return 1;
    let won = 0;
    for (const [ra, wa] of ROLLS) for (const [rb, wb] of ROLLS) {
        const pa = a * ra, pb = b * rb;
        if (pa > pb || (pa === pb && tieToA)) won += wa * wb;
    }
    return won / 1296;
}

// a front-runner, racing for the win (design.md, "The computer players"): one that holds 60% of the scenario's settlements to
// win, or, in the last 30 years before its end year, one of the two ahead (as victory counts them: SCENARIO.md, Victory)
export function racing(game, code) {
    const v = victoryOf(game), st = game.state;
    if (!v) return false;
    const table = scores(st), mine = table[code];
    if (!mine) return false;
    if (mine.settlements >= 0.6 * v.settlements) return true;
    if (st.day < dayOf(v.endYear) - 30 * YEAR_DAYS) return false;
    const ahead = Object.keys(table).filter((c) => c !== code && st.countries[c].out === null && (table[c].settlements > mine.settlements || (table[c].settlements === mine.settlements && table[c].pop > mine.pop)));
    return ahead.length < 2;
}

// the leader the others gang up on (design.md, "The computer players"): the country with the most settlements as victory
// counts them, once it holds `share` of those to win — 75%, the hard level's 60% (levels.js) — before that a front-runner is let
// run; null if none. Worked out once a think for each share (memo.js): the same for every country that asks
export function leaderOf(game, share = 0.75) { return memo("leader", share, () => leaderNow(game, share)); }
function leaderNow(game, share) {
    const v = victoryOf(game), st = game.state;
    if (!v) return null;
    const table = scores(st);
    const order = Object.keys(table).filter((c) => st.countries[c].out === null).sort((a, b) => table[b].settlements - table[a].settlements || table[b].pop - table[a].pop || (a < b ? -1 : 1));
    if (!order.length) return null;
    return table[order[0]].settlements >= share * v.settlements ? order[0] : null;
}

// how much bolder a country of `level` has grown with the age (levels.js): nothing until LATE_FROM, then up to its
// `lateAggression` at the scenario's end year
export function lateAggression(game, level) {
    const v = victoryOf(game);
    if (!level?.lateAggression || !v || v.endYear <= LATE_FROM) return 0;          // a game over by then has no late age
    const t = (game.state.day - dayOf(LATE_FROM)) / (dayOf(v.endYear) - dayOf(LATE_FROM));
    return level.lateAggression * Math.min(1, Math.max(0, t));
}

// the endgame: the last 25 years before the scenario's end year, when the end-year count decides (SCENARIO.md, Victory)
export function endgame(game) {
    const v = victoryOf(game);
    return Boolean(v) && game.state.day >= dayOf(v.endYear) - 25 * YEAR_DAYS;
}

// the countries still in the game, first by settlements as victory counts them (then people, then code)
export function standings(game) { return memo("standings", "", () => standingsNow(game)); }
function standingsNow(game) {
    const st = game.state, table = scores(st);
    return Object.keys(table).filter((c) => st.countries[c].out === null).sort((a, b) => table[b].settlements - table[a].settlements || table[b].pop - table[a].pop || (a < b ? -1 : 1));
}

// how restless a country at peace has grown, 0 to 1 (design.md, The computer players): nothing in its first 10 years without a war,
// all after 40 — a long peace makes a court look for glory, so it looks for a war more often and takes it at worse odds
// (diplomacy.js). At war it is 0. The last war of each country is worked out once a day from the game's memory of each pair's
// last war (diplomacy.js in the engine, closeWar), so it is the same however it is asked
const LAST_WAR = new WeakMap();
export function restlessOf(game, code) {
    const st = game.state;
    if (enemiesOf(st, code).some((c) => !st.countries[c]?.rebel)) return 0;
    let seen = LAST_WAR.get(st.memory.lastWar);
    if (!seen || seen.day !== st.day) {
        const last = new Map();
        for (const [key, day] of Object.entries(st.memory.lastWar)) for (const c of key.split("|")) if (!st.countries[c]?.rebel && (last.get(c) ?? -1) < day) last.set(c, day);
        seen = { day: st.day, last };
        LAST_WAR.set(st.memory.lastWar, seen);
    }
    const years = (st.day - (seen.last.get(code) ?? 0)) / YEAR_DAYS;
    return Math.min(1, Math.max(0, (years - 10) / 30));
}

// whom `code` gangs up on: the leader (leaderOf) if it is someone else; in the endgame, for the second to the fifth, the first,
// whatever its lead — they go for what closes the gap
export function leaderFor(game, code, fl = null) {
    const leader = leaderOf(game, fl?.level?.leaderShare ?? 0.75);
    if (leader && leader !== code) return leader;
    if (!endgame(game)) return null;
    const order = standings(game), rank = order.indexOf(code);
    return rank >= 1 && rank <= 4 ? order[0] : null;
}

export const enemiesOf = (st, code) => memo("enemies", code, () => Object.keys(st.countries).filter((c) => atWar(st, code, c)));
// the enemies that put a country on a war footing (taxes, spending, raising): real countries, and its own peasants — not other
// countries' peasants, with whom it is at war only as their country's enemy or because their country is gone (RULES.md §11)
// (the Peasant Republic of the World — at war with everyone: events.js, worldWars — is a threat only to its neighbours: the rest of the
// world is at war with it on paper, and goes on as at peace until it comes near)
export const threatsOf = (st, code, game) => enemiesOf(st, code).filter((c) => (!st.countries[c].rebel || st.countries[c].of === code)
    && !(st.countries[c].world && !bordering(game, code, c)));
export const ownSettlements = (st, code) => settlementsOf(st, code);
export const ownArmies = (st, code) => armiesOf(st, code);

// money to keep in hand: a third of a year's income
export const reserveOf = (e) => 0.3 * e.settlementMoney;

// may an army of `country` take this step: a strait or sea lane only with its ships there and no enemy fleet at sea (RULES.md
// §8) — a sea lane's zones between only clear of enemies, as the engine's own route search (movement.js)
export const stepOk = (game, country) => (from, e) => {
    if (e.sea) return e.sea.sail ? !contested(game.state, country, e.sea.sail) && mayEnter(game, country, e.sea.sail) && farOk(game, country, Number(e.to.split("~")[2]))
        : straitClear(game, country, e.sea.board ?? e.sea.land);
    return !e.strait || straitClear(game, country, e.strait);
};

// a move it would be refused at once: an army standing in a place whose way starts across a strait or by sea lane it has not the
// ships for (or with an enemy fleet at sea) — the engine's own test, as the move command makes it (commands.js, move: routeFor, then
// mayDepart). The `crossFailed` event that says where and why, or null for a move that sets out, or that the engine judges otherwise
// (an army on the march, no way at all). Ordered anyway, the move was asked again at every think: an English army in Calais asked
// 2,189 times in one game (TODO.md #57)
// the places a crossing may start from: the ports, and the ends of the straits — kept with the map, which never changes
const shores = new WeakMap();
function shoreOf(map) {
    if (!shores.has(map)) shores.set(map, new Set([...[...map.nodes].filter(([, n]) => n.port).map(([k]) => k), ...[...map.straits.keys()].flatMap((k) => k.split("|"))]));
    return shores.get(map);
}
export function crossingOf(game, cmd) {
    const army = cmd?.type === "move" ? game.state.armies[cmd.army] : null;
    // only from a shore may a way start across the sea: anywhere else no route need be searched
    if (!army?.at || !shoreOf(game.map).has(army.at)) return null;
    const found = routeFor(game, army, String(cmd.to));
    if (!found?.path.length) return null;
    const events = [];
    return mayDepart(game, army, army.at, found.path[0], events) === false ? events.find((e) => e.type === "crossFailed") ?? null : null;
}

// the sea zones a move's voyages by sea lane board and land in (RULES.md §8: the ships it needs are there), for the navy to keep its
// fleets in them till the army has sailed (navy.js) — a fleet sailed off the same tick leaves the move with no way
export function voyageZonesOf(game, cmd) {
    const army = cmd?.type === "move" ? game.state.armies[cmd.army] : null;
    if (!army?.at || !fleetsOf(game.state, army.owner).length) return [];
    const found = routeFor(game, army, String(cmd.to));
    if (!found?.path.length) return [];
    const out = [];
    return voyagesAlong(game, army.at, found.path);
}
// the zones the voyages ahead on a way board and land in: from `start` through `path`, each pair of ports with no leg between them
function voyagesAlong(game, start, path) {
    const out = [];
    for (let i = 0, from = start; i < path.length; from = path[i++]) {
        const to = path[i];
        if (isVoyage(game.map, from, to)) out.push(game.map.nodes.get(from).zone, game.map.nodes.get(to).zone);
    }
    return out;
}
// …and those of the armies of `code` already on their way, ahead on the routes they march (army.path)
export const marchVoyageZones = (game, code) => armiesOf(game.state, code).filter((a) => a.path?.length)
    .flatMap((a) => voyagesAlong(game, a.march?.to ?? a.at, a.path));

// the days an army of `country` takes to march from a place to another, through land it may enter, and by sea where it holds
// both ends; Infinity if it cannot. Remembered for the length of one think.
export function daysFn(game, country) {
    const cache = new Map();
    const ok = (k) => canEnter(game, country, k);
    const edgeOk = stepOk(game, country);
    return (from, to) => {
        if (from === to) return 0;
        const key = `${from}>${to}`;
        if (!cache.has(key)) cache.set(key, findRoute(game.map, { node: from }, to, ok, edgeOk, true)?.days ?? Infinity);
        return cache.get(key);
    };
}

// the places next to a place by one march
export const neighboursOfPlace = (game, key) => game.map.adj.get(key).map((e) => e.to);

// is a settlement next to land of a country at war with `code`, or of rebels
export function nextToEnemy(game, code, key) {
    const st = game.state;
    return neighboursOfPlace(game, key).some((k) => {
        const o = st.settlements[game.map.nodes.get(k).land]?.owner;                    // (none at a colony site not yet founded)
        return Boolean(o) && o !== code && atWar(st, code, o);
    });
}

// is a settlement next to land of anyone who is not its friend: one an enemy could come from
export function exposed(game, code, key) {
    const st = game.state;
    return neighboursOfPlace(game, key).some((k) => {
        const o = st.settlements[game.map.nodes.get(k).land]?.owner;
        return Boolean(o) && o !== code && !isRebel(st, o) && !(st.countries[o].overlord === code || st.countries[code].overlord === o);
    });
}

// a settlement that needs no garrison: every route from it leads to the country's own land (or a subject's or overlord's), it
// is not the capital (where risings form), and no peasants of the country are up in arms (they make for undefended towns)
export function inland(game, code, s) {
    const st = game.state;
    if (st.countries[code].capital === s.id || exposed(game, code, String(s.id))) return false;
    return !enemiesOf(st, code).some((c) => st.countries[c].rebel && st.countries[c].of === code);
}

// the men a settlement's garrison should keep: its starting 4% where an enemy could come from, 1.5% at the capital or with
// peasants up, none inland (inland)
// (an inland one too: a town left empty is walked into by the first peasants to rise — Ming in 1442, its army at Dali against
// Möng Mao, lost the south to one regional rising, the Ottomans their Balkans the same year)
export function garrisonFloor(game, code, s) {
    if (exposed(game, code, String(s.id))) return 0.04 * s.pop;
    return 0.015 * s.pop;
}

// each own settlement's garrison army: the lowest-numbered army of the country standing in it (not outside its walls)
export function garrisons(st, code) {
    const out = new Map();
    for (const a of ownArmies(st, code)) {
        if (!a.at || a.relief || a.retreating) continue;
        // only in a settlement of its own: an army at a pass, or before an enemy's town, is a host in the field (war.js) — taken
        // for a garrison it would never be given another order
        if (st.settlements[a.at]?.owner !== code) continue;
        const cur = out.get(a.at);
        if (!cur || a.id < cur.id) out.set(a.at, a);
    }
    return out;
}

// the settlement a country gathers its hosts in: the core one beside an enemy with the most people, else a town of its own beside
// one (a foothold overseas), else for a war it plans (`toward`, its target: diplomacy.js) its town nearest the target, else where its
// scenario's events foretell it a war or men (foretold), else its capital
export function stagingSettlement(game, code, toward = null) {
    const st = game.state, c = st.countries[code];
    const core = ownSettlements(st, code).filter((s) => s.cores.includes(code));
    const front = core.filter((s) => nextToEnemy(game, code, String(s.id))).sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
    // else a foothold of ours next to a real enemy — a town won overseas, not yet a core (Castile's Peru against the Inca): its armies
    // gather there, not at home across the ocean from every foe (peasants alone make no front)
    // (only with a real enemy, and only the towns not core: those were looked at above — at peace, as a country mostly is, nothing)
    const real = !front && enemiesOf(st, code).some((e) => !st.countries[e].rebel);
    const foothold = !real ? null : ownSettlements(st, code).filter((s) => !s.cores.includes(code) && neighboursOfPlace(game, String(s.id)).some((k) => {
        const o = st.settlements[game.map.nodes.get(k).land]?.owner;
        return Boolean(o) && o !== code && !st.countries[o].rebel && atWar(st, code, o);
    })).sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
    const capital = st.settlements[c.capital]?.owner === code ? st.settlements[c.capital] : null;
    const coming = front || foothold ? null : toward && st.countries[toward] ? memo("nearestTo", `${code}>${toward}`, () => nearestTo(game, code, toward)) : foretold(game, code)?.at;
    return front ?? foothold ?? (coming != null ? st.settlements[coming] : null) ?? capital ?? core.sort((a, b) => b.pop - a.pop || a.id - b.id)[0] ?? null;
}

// has the country gathered for the war it plans on `target` (diplomacy.js declares it only then): its armies that keep no town of
// their own — those on the march and in the field — three quarters of them where it gathers (stagingSettlement), by their men, with
// whatever keeps that town; nothing to wait for if none is away. (Declared after 40 days wherever its host was, the Ottomans began
// their wars on Hungary and Poland with it at Aleppo, a year's march off, and lost the Balkans meanwhile)
export function gathered(game, code, target) {
    const st = game.state, base = stagingSettlement(game, code, target);
    if (!base) return true;
    const key = String(base.id), keep = new Set([...garrisons(st, code).values()].map((a) => a.id));
    let there = 0, away = 0;
    for (const a of ownArmies(st, code)) {
        const n = Object.values(a.men).reduce((x, y) => x + y, 0);
        if (a.at === key) there += n;
        else if (!keep.has(a.id)) away += n;
    }
    return away <= 0.25 * (there + away);
}

// What the scenario's events foretell a country (SCENARIO.md, Events; engine history.js), for its computer to ready itself: a war they
// will declare for it, and men they will raise for it. From PEACE_YEARS before the war's year it makes peace elsewhere and plans no war
// of its own (diplomacy.js); from GATHER_YEARS it raises its soldiers in full, puts its law up (economy.js), buys cannons (forces.js) and
// the ships for the crossing (navy.js), and musters its hosts (war.js) at the town the men are to be raised in (Selim's army at Aleppo,
// the Qing's banners at Shanhaiguan), else at its town nearest the target (nearestTo); in the last MERCENARY_LEAD days it hires
// mercenaries, who come in a month. Men foretold alone, with no war, only move where it gathers what hosts it has. Only before the
// event's year: one whose test failed on 1 January may still fire within its window, but nothing more is readied for it.
// { target, days, gather, hire, at } — target null for men alone, `at` a settlement's id or null; null when nothing is foretold.
export const PEACE_YEARS = 2, GATHER_YEARS = 1, MERCENARY_LEAD = 90;
export function foretold(game, code) { return memo("foretold", code, () => foretoldNow(game, code)); }
function foretoldNow(game, code) {
    const st = game.state, c = st.countries[code];
    let war = null, men = null;
    for (const ev of eventsOf(game)) {
        if (ev.kind !== "war" && !(ev.kind === "strengthen" && ev.men > 0)) continue;
        if (countryOf(st, ev) !== code || !pending(st, ev)) continue;
        const days = dayOf(dueYear(st, ev)) - st.day;
        if (days <= 0 || days > (ev.kind === "war" ? PEACE_YEARS : GATHER_YEARS) * YEAR_DAYS) continue;
        if (ev.kind === "strengthen") {
            // raised in the town the event names if the country holds it, else in its capital (history.js, fire)
            const at = ev.at != null && st.settlements[ev.at]?.owner === code ? ev.at : c.capital;
            if (st.settlements[at]?.owner === code && (!men || days < men.days)) men = { at, days };
            continue;
        }
        // (one the event would not declare: on itself, on a country out of the game, one at war with it already, an overlord or a subject)
        const target = ev.target ?? st.settlements[ev.targetHolderOf]?.owner ?? null, t = st.countries[target];
        if (!t || target === code || t.out != null || t.rebel || atWar(st, code, target) || c.overlord === target || t.overlord === code) continue;
        if (!war || days < war.days) war = { target, days };
    }
    if (!war && !men) return null;
    const gather = war ? war.days <= GATHER_YEARS * YEAR_DAYS : true;
    const at = men?.at ?? (war && gather ? nearestTo(game, code, war.target) : null);
    return { target: war?.target ?? null, days: war?.days ?? men.days, gather, hire: Boolean(war) && war.days <= MERCENARY_LEAD, at };
}

// the countries the scenario's events will declare war on for `code`, those still to come (SCENARIO.md, Events): its computer makes none
// of them its subject meanwhile, by a demand or in a peace (diplomacy.js) — an event declares no war on a subject (history.js), and the
// Inca's protectorates over the Charka and the Chincha in 1445 would have kept Pachacuti's conquests from ever coming
export function eventTargets(game, code) {
    const st = game.state;
    return new Set(eventsOf(game).filter((ev) => ev.kind === "war" && countryOf(st, ev) === code && pending(st, ev))
        .map((ev) => ev.target ?? st.settlements[ev.targetHolderOf]?.owner).filter((t) => t && t !== code));
}

// was the war between `code` and `foe` declared by `code` through one of the scenario's events (SCENARIO.md, Events: kind "war")
// — begun on the very day such an event of its fired, on that foe or on whoever held the event's town
export function eventWar(game, code, foe) {
    const st = game.state, info = st.warInfo[[code, foe].sort().join("|")];
    if (!info || info.attacker !== code) return false;
    return eventsOf(game).some((ev) => ev.kind === "war" && st.history?.[ev.id]?.fired === info.start && (ev.country ?? code) === code && (ev.target ?? foe) === foe);
}

// the id of the country's town nearest a target's land — by land and by sea, who may enter where aside — of those its armies can reach
// from its capital as things stand (reachFrom: the far side of an ocean only once its ships are there); its capital if none is nearer
function nearestTo(game, code, target) {
    const st = game.state, c = st.countries[code];
    const home = st.settlements[c.capital]?.owner === code ? st.settlements[c.capital] : ownSettlements(st, code).sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
    if (!home) return null;
    const reach = reachFrom(game, code, String(home.id));
    // Dijkstra from every town of the target's at once: the first of ours it settles is the nearest
    const dist = new Map(), done = new Set(), heap = new Heap();
    for (const s of ownSettlements(st, target)) { dist.set(String(s.id), 0); heap.push(0, String(s.id)); }
    while (heap.size) {
        const [d, k] = heap.pop();
        if (done.has(k) || d !== dist.get(k)) continue;
        done.add(k);
        const n = game.map.nodes.get(k), s = n?.kind === "settlement" ? st.settlements[n.id] : null;
        if (s?.owner === code && reach.has(k)) return s.id;
        for (const e of stepsOf(game.map, k, true)) {
            const nd = d + e.days;
            if (!done.has(e.to) && nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); heap.push(nd, e.to); }
        }
    }
    return home.id;
}

// the days from a place to every place a country's armies may reach from it, in one sweep (Dijkstra over the legs, and the sea
// lanes where its ships allow — their zones, waypoints, left out of what it returns)
// (the next place to settle comes from a heap of [days, place], the fewest days first, then the lowest key: the same place a look
// through every one found so far would choose, in a fraction of the time on a map of hundreds of places)
export function reachFrom(game, country, from) {
    const dist = new Map([[from, 0]]), done = new Set(), heap = new Heap();
    const ok = (k) => canEnter(game, country, k), edgeOk = stepOk(game, country);
    heap.push(0, from);
    for (;;) {
        let best = null;
        while (heap.size) { const [d, k] = heap.pop(); if (!done.has(k) && d === dist.get(k)) { best = k; break; } }
        if (best === null) { for (const k of [...dist.keys()]) if (waypoint(k)) dist.delete(k); return dist; }
        done.add(best);
        for (const e of stepsOf(game.map, best, true)) {
            if (done.has(e.to) || (!waypoint(e.to) && !ok(e.to)) || !edgeOk(best, e)) continue;
            const d = dist.get(best) + e.days;
            if (!dist.has(e.to) || d < dist.get(e.to)) { dist.set(e.to, d); heap.push(d, e.to); }
        }
    }
}
// a binary heap of [days, key], the least first: fewer days, then the lower key as strings compare
class Heap {
    constructor() { this.a = []; }
    get size() { return this.a.length; }
    static less([d1, k1], [d2, k2]) { return d1 < d2 || (d1 === d2 && k1 < k2); }
    push(d, k) {
        const a = this.a; a.push([d, k]);
        for (let i = a.length - 1; i > 0;) { const p = (i - 1) >> 1; if (!Heap.less(a[i], a[p])) break; [a[i], a[p]] = [a[p], a[i]]; i = p; }
    }
    pop() {
        const a = this.a, top = a[0], last = a.pop();
        if (a.length) {
            a[0] = last;
            for (let i = 0; ;) {
                const l = 2 * i + 1, r = l + 1; let m = i;
                if (l < a.length && Heap.less(a[l], a[m])) m = l;
                if (r < a.length && Heap.less(a[r], a[m])) m = r;
                if (m === i) break;
                [a[i], a[m]] = [a[m], a[i]]; i = m;
            }
        }
        return top;
    }
}

// every country thinks this often, in game days (1.5 s)
export const THINK_DAYS = 15;

// at war, a country also looks at its war — its armies' marches, sieges, threats; not its economy or diplomacy — every LOOK_DAYS
// days, on days of its own (its think days among them, LOOK_DAYS dividing THINK_DAYS): a march on a town of its is met while
// there is time to meet it, not up to fifteen days late
export const LOOK_DAYS = 5;
export function looksOn(country, day, scenario = null) {
    return (day - slotOf(country, scenario)) % LOOK_DAYS === 0;
}

// does `country` think on `day`? Every THINK_DAYS days, on a day of its own — its slot in the cycle — so the countries never all
// think at once. The period is the same for all: a country that thought twice as often would get twice the chances to plan a
// war, ask for peace or answer a threat, and the stagger needs only different days, not different periods.
export function thinksOn(country, day, scenario = null) {
    return day % THINK_DAYS === slotOf(country, scenario);
}

// the slots, from the scenario's map as it begins and never again: a think costs about what a country holds, so the largest
// is placed first, each on the day of the cycle that has the least to think about so far (then the fewest countries, then the
// earliest) — two great powers never think on the same day, and the one-town countries fill the gaps. Without a scenario, or
// for a country not in it, a day from its code
const SLOTS = new WeakMap();
function slotOf(country, scenario) {
    if (!scenario) return hash(`${country}*`) % THINK_DAYS;
    let slots = SLOTS.get(scenario);
    if (!slots) {
        slots = new Map();
        const load = Array(THINK_DAYS).fill(0), count = Array(THINK_DAYS).fill(0);
        const size = (c) => c.settlements?.length ?? 1;
        for (const c of [...scenario.countries].sort((a, b) => size(b) - size(a) || (a.code < b.code ? -1 : 1))) {
            let best = 0;
            for (let d = 1; d < THINK_DAYS; d++) if (load[d] < load[best] || (load[d] === load[best] && count[d] < count[best])) best = d;
            slots.set(c.code, best);
            load[best] += size(c);
            count[best]++;
        }
        SLOTS.set(scenario, slots);
    }
    return slots.get(country) ?? hash(`${country}*`) % THINK_DAYS;
}

// ---------- the open ocean (RULES.md §8; TODO.md #43) ----------
// the sea zones on the far side of the open ocean from `from` — those no voyage reaches without crossing it — that a voyage reaches
// by the engine's count (map.js, seaDepth: three zones to the ocean's edge, three beyond), whether or not the ocean is open yet:
// Map zone → how many zones from `from`
export function overseasZones(map, from) {
    const key = `overseas:${from}`;
    if (map.sea.steps.has(key)) return map.sea.steps.get(key);
    // the seas joined to `from` without the ocean, however far round, are its own side: the far side is the rest (the New World's)
    const near = new Set([from]);
    for (let ring = [from]; ring.length;) ring = ring.flatMap((z) => map.sea.next.get(z) ?? []).filter((z) => !map.zones.get(z)?.ocean && !near.has(z) && near.add(z));
    const best = new Map([[from, 1]]), far = new Map();
    for (let ring = [[from, 1, false]], hops = 0; ring.length; hops++) {
        const next = [];
        for (const [z, depth, crossed] of ring) for (const y of map.sea.next.get(z) ?? []) {
            if (!maySail(map, y, depth)) continue;
            const d = seaDepth(map, y, depth), over = crossed || Boolean(map.zones.get(y)?.ocean);
            if (best.has(y) && best.get(y) <= d) continue;
            best.set(y, d);
            if (over && !map.zones.get(y)?.ocean && !near.has(y) && !far.has(y)) far.set(y, hops + 1);
            next.push([y, d, over]);
        }
        ring = next;
    }
    map.sea.steps.set(key, far);
    return far;
}
// does the computer playing it look across the open ocean: one of the countries a scenario says sail for the Indies (SCENARIO.md, The
// open ocean) — or, where it names none, any
export const sailsForIndies = (game, code) => !game.map.scenario.countries.some((c) => c.indies) || isIndies(game, code);
// the settlements on the far side's land: those a march reaches from a port in the far side's seas (overseasZones) — the Americas,
// inland empires and all, seen from Europe
export function farLand(map, from) {
    const key = `farland:${from}`;
    if (map.sea.steps.has(key)) return map.sea.steps.get(key);
    const far = overseasZones(map, from), seen = new Set();
    const queue = [...map.nodes.values()].filter((n) => n.kind === "settlement" && n.zone && far.has(n.zone)).map((n) => n.key);
    for (const k of queue) seen.add(k);
    while (queue.length) for (const e of map.adj.get(queue.shift()) ?? []) if (!seen.has(e.to)) { seen.add(e.to); queue.push(e.to); }
    const out = new Set([...seen].map((k) => map.nodes.get(k)).filter((n) => n.kind === "settlement").map((n) => n.id));
    map.sea.steps.set(key, out);
    return out;
}
// its ports that look out on the open ocean: a voyage from them may cross it (none on a map without one)
export const oceanPorts = (game, code) => settlementsOf(game.state, code).filter((s) => {
    const z = game.map.nodes.get(String(s.id)).zone;
    return z && overseasZones(game.map, z).size > 0;
});

// the spice ports a country that sails for the Indies sends its ships after (RULES.md §6, Spices; navy.js, diplomacy.js): from 1492 with
// carracks (the ocean open to it) — or, where its scenario names those first to the Indies (SCENARIO.md, First to the Indies), from
// the year it gives one of them, with carracks, and from its year for the rest — every spice port held by another, the richest first:
// [{ id, holder, worth }] — worth what it would take a year, twice the sum (SPICE_EUROPE)
export const spiceFirst = (game, code) => game.map.scenario.indiesFirst?.countries?.[code] ?? null;
export function spicePortsFor(game, code) {
    if (!game.map.spice.size || !sailsForIndies(game, code)) return [];
    const first = game.map.scenario.indiesFirst, year = 1440 + game.state.day / YEAR_DAYS;
    if (first ? !game.state.countries[code].techs.includes("carracks") || year < (spiceFirst(game, code) ?? first.rest) : !oceanOpen(game, code)) return [];
    const st = game.state, double = isIndies(game, code) ? 2 : 1;
    return [...game.map.spice].map(([id, sp]) => ({ id, holder: st.settlements[id].owner, worth: sp.money * double }))
        .filter((p) => p.holder !== code && st.countries[p.holder] && !st.countries[p.holder].rebel).sort((a, b) => b.worth - a.worth || a.id - b.id);
}
// a country's ships at sea and in port, by their power (naval.js, fleetPower): what it could send against another's
export const navyPowerOf = (st, code) => Object.values(st.fleets).filter((f) => f.owner === code).reduce((n, f) => n + fleetPower(f), 0);

// whether a computer country is under its scenario's sea ban today (SCENARIO.md, Sea bans: the Ming's haijin until 1567): it buys no
// ships (navy.js). Only the computer's choice — a person playing the country is free, and so is the computer looking after a person's
// country while they are away
export const seaBanned = (game, code) => {
    const until = game.map.scenario.seaBans?.[code];
    return until !== undefined && !game.state.humans.includes(code) && game.state.day < dayOf(until);
};

// where a country that sails for the Indies wants a trading post (RULES.md §10, trade.js; diplomacy.js): { id, holder } or null. At the
// richest spice port it goes after (spicePortsFor) where it has none, if a voyage from a port of its own or a post of its reaches it —
// its own zone or two beyond; else at a port two zones along the shortest way there, the stepping stone a voyage reaches and sets out
// from again: the biggest such port of another's with no post in it
export function postWanted(game, code) {
    if (!postsAllowed(game)) return null;
    const st = game.state, map = game.map, zoneOf = (id) => map.nodes.get(String(id)).zone;
    // (a full port too, to be outbid: diplomacy.js pays what it takes, if it can)
    // (none past its 2 at spice ports — trade.js, SPICE_POSTS_MAX: then it wants no more)
    const target = spicePortsFor(game, code).find((p) => !postError(game, code, p.id, { full: false }));
    if (!target) return null;
    const home = new Set([...settlementsOf(st, code).filter((s) => map.nodes.get(String(s.id)).port).map((s) => zoneOf(s.id)), ...postsOf(st, code).map(zoneOf)]);
    if (!home.size) return null;
    // the shortest way by sea from the nearest of them to the target's zone
    const to = zoneOf(target.id), back = new Map([...home].map((z) => [z, null])), queue = [...home];
    while (queue.length && !back.has(to)) { const z = queue.shift(); for (const n of [...(map.sea.next.get(z) ?? [])].sort()) if (!back.has(n)) { back.set(n, z); queue.push(n); } }
    if (!back.has(to)) return null;
    const way = [];
    for (let z = to; z !== null; z = back.get(z)) way.unshift(z);
    if (way.length <= 3) return { id: target.id, holder: target.holder };
    // (never in a port of a country that sails for the Indies itself: Europe's Atlantic powers are rivals on the way, not stepping stones)
    const free = (z) => (map.zones.get(z)?.ports ?? []).map((id) => st.settlements[id]).filter((s) => s && !isIndies(game, s.owner) && !postError(game, code, s.id))
        .sort((a, b) => b.pop - a.pop || a.id - b.id);
    for (const z of [way[2], way[1]]) { const s = free(z)[0]; if (s) return { id: s.id, holder: s.owner }; }
    return null;
}

// a colony site history gave others (SCENARIO.md, Colony sites: For): the computer of any other country leaves it to them till the year
// they founded it — unless none of them is in the game (the Dutch Republic not risen, Portugal Castile's); a person is free
export function keptFor(game, code, id) {
    const f = game.map.siteFor?.get(id), st = game.state;
    if (!f || f.codes.includes(code)) return false;
    if (!f.codes.some((c) => st.countries[c] && (st.countries[c].out ?? null) === null)) return false;
    // across the line of Tordesillas (SCENARIO.md): for as long as they are in the game, not only till their year
    const sides = game.map.scenario.tordesillas;
    if (sides?.some((side, i) => side.includes(code) && f.codes.some((c) => sides[1 - i].includes(c)))) return true;
    return st.day < dayOf(f.year);
}

// …and a site history gave this country: its own, which it saves for as for the Indies and sends its fleet to before any trading post
// (diplomacy.js, navy.js) — Portugal's Brazil and Angola, the Dutch Republic's New Amsterdam, which they had never found the money or the
// ships for, Castile first everywhere
export const ownSite = (game, code, id) => Boolean(game.map.siteFor?.get(id)?.codes.includes(code));

// the colony site a country that sails for the Indies goes to found (RULES.md §2, Colonies; colony.js): once it may go after the
// spice ports (spicePortsFor's dates and carracks), the empty site nearest its ports and posts by sea — { id } or null
export function siteWanted(game, code) {
    const st = game.state, map = game.map;
    if (!map.sites.size || !sailsForIndies(game, code) || !isIndies(game, code)) return null;
    const first = map.scenario.indiesFirst, year = 1440 + st.day / YEAR_DAYS;
    if (!st.countries[code].techs.includes("carracks") || (first ? year < (spiceFirst(game, code) ?? first.rest) : !oceanOpen(game, code))) return null;
    // one colony every 5 years (colony.js) — every 10 for a country rich in gold or silver, which conquers and mines rather than settles:
    // Spain's mines and missions against England's and the Dutch farms and factories. Meanwhile it wants none, and its fleet goes home
    const c = st.countries[code], rich = [...map.silver.keys()].some((id) => st.settlements[id]?.owner === code)
        || [...map.treasure.keys()].some((id) => st.settlements[id]?.owner === code && map.startOwner.get(id) !== code);
    if (c.colonyDay != null && st.day - c.colonyDay < (rich ? 10 : 5) * YEAR_DAYS) return null;
    const zoneOf = (id) => map.nodes.get(String(id)).zone;
    const home = new Set([...settlementsOf(st, code).filter((s) => map.nodes.get(String(s.id)).port).map((s) => zoneOf(s.id)), ...postsOf(st, code).map(zoneOf)]);
    if (!home.size) return null;
    // the sea zones by their distance from ours, then the nearest open site, the lowest id of equals — a site of its own in history (ownSite)
    // before any other, however near: England to Plymouth, not to France's Quebec on the way
    const dist = new Map([...home].map((z) => [z, 0])), queue = [...home];
    while (queue.length) { const z = queue.shift(); for (const n of [...(map.sea.next.get(z) ?? [])].sort()) if (!dist.has(n)) { dist.set(n, dist.get(z) + 1); queue.push(n); } }
    const open = [...map.sites].filter((id) => !st.settlements[id] && dist.has(zoneOf(id)) && !(st.day < dayOf(map.siteFrom?.get(id) ?? 0)) && !keptFor(game, code, id)).sort((a, b) => ownSite(game, code, b) - ownSite(game, code, a) || dist.get(zoneOf(a)) - dist.get(zoneOf(b)) || a - b);
    return open.length ? { id: open[0] } : null;
}

// does the country make no wars of choice (SCENARIO.md, No wars of choice: Ming after Tumu): it declares no war but on one holding
// a town that is its core, joins no attack, besieges and storms only its own cores (and marches by no other: war.js), and asks in a peace for them and money, not land.
// The computer's choice only: a person playing it is free
// (from and until the years the scenario gives, if it gives them: Castile till the Catholic Monarchs, 1474; France in its wars of
// religion, 1562–1598)
export const content = (game, code) => (game.map.scenario.content ?? []).includes(code)
    && (game.map.scenario.contentFrom?.[code] == null || game.state.day >= dayOf(game.map.scenario.contentFrom[code]))
    && (game.map.scenario.contentUntil?.[code] == null || game.state.day < dayOf(game.map.scenario.contentUntil[code]));
// …and may it want this town: its own core, or any town for everyone else — and any town of an enemy its scenario's events made it
// declare war on, the war being the scenario's, not its choice (the Inca's conquests, before their own begin) — never one its
// scenario puts out of its reach (SCENARIO.md, Out of reach: World 1440's Spain and Amsterdam, Lisbon after the Restoration)
export const barred = (game, code, id) => game.map.scenario.outOfReach?.[code]?.includes(Number(id)) ?? false;
export const mayWant = (game, code, s) => (!content(game, code) || s.cores.includes(code) || eventWar(game, code, s.owner)) && !barred(game, code, s.id);
// may its computer ask a neighbour to become its subject yet (SCENARIO.md, No demands: France before 1550, the Jagiellons)
export const demandsYet = (game, code) => !(game.state.day < dayOf(game.map.scenario.noDemandsUntil?.[code] ?? 0));

// a colony site on a road from a settlement of its own — for a coastal site, a colony of its own (colony.js, landFounder): founded by land, no fleet — Siberia's river forts
// from Chimgi-Tura on. Any country with steel may want one, not only those that sail for the Indies; the lowest id, { id } or null
export function landSiteWanted(game, code) {
    const st = game.state;
    if (!game.map.sites.size) return null;
    let best = null;
    for (const r of game.map.scenario.routes) {
        if (r.type !== "land") continue;
        const id = game.map.sites.has(r.to) && landFounder(game, code, r.to, r.from) ? r.to : game.map.sites.has(r.from) && landFounder(game, code, r.from, r.to) ? r.from : null;
        // (its own in history first, then the lowest id)
        const better = (x) => best === null || ownSite(game, code, x) - ownSite(game, code, best) || x < best;
        if (id !== null && !st.settlements[id] && !(st.day < dayOf(game.map.siteFrom?.get(id) ?? 0)) && !keptFor(game, code, id) && better(id) > 0) best = id;
    }
    return best === null ? null : { id: best };
}
