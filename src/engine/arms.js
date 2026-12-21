// What a scenario's peoples fight with, and what they die of (RULES.md §5, Arms; §11, The Great Dying): a country a scenario starts
// without steel, pikes, horses, cannons or ships — the Americas of 1440 — fights at a share of its men's power until it has learnt
// steel (and with it pikes), hires no mercenaries till then, and learns each of the rest only from a country that has it, bordering
// it — or, for a people with iron (Africa), reaching it by sea. And the epidemics that came with the first outsiders, region by region: from the day one first reaches a town
// of a region's peoples — or some years after a neighbouring region's began, the disease outrunning the conquerors — its towns lose
// people every year, whoever holds them, hardest in the first years. Neither draws on the dice.

import { YEAR_DAYS } from "./calendar.js";
import { DYING_FIRST_YEARS, DYING_YEARS, START_TECHS } from "./costs.js";
import { neighboursOf } from "./opinion.js";
import { WEAPONS, isEmpty, menOf, shareOut } from "./army.js";
import { armyList, isRebel, removeArmy } from "./state.js";

// the weapon a country's peasants pick up when they rise (events.js): swords — or stone, among a people that has none
export const meleeOf = (c) => (c?.techs && !c.techs.includes("swords") && c.techs.includes("stone") ? "stone" : "swords");

// does a country lack steel: one a scenario starts without swords (the Americas), till it has learnt steel — its stone, its lessons
// before anything else, no mercenary, banker or settler for it. A people the scenario starts only without horses, cannons or ships
// (most of Africa) has iron: those are lessons it may take besides its research
export const lacksSteel = (state, code) => { const c = state.countries[code]; return Boolean(c?.arms) && !(c.techs ?? []).includes("swords"); };
// the arms a country still has to learn: steel if it lacks it, then whatever else the scenario started it without — none for every
// other country. Swords and pikes are no lessons of their own: they come with steel (learnt)
export function lackedArms(state, code) {
    const c = state.countries[code];
    if (!c?.arms) return [];
    return [...(lacksSteel(state, code) ? ["steel"] : []), ...START_TECHS.filter((t) => t !== "pikes" && t !== "swords" && !(c.techs ?? []).includes(t))];      // (another's techs, unknown to a player's copy: none)
}
// a people's steel learnt: swords and pikes with it (RULES.md §5, Arms) — the Inca's in 1536, Lautaro's Mapuche's in the 1550s. Its
// men keep the stone they carry until re-armed
export function learnt(c, tech) {
    if (tech === "steel") for (const w of ["swords", "pikes"]) if (!c.techs.includes(w)) c.techs.push(w);
}
// H1 (RULES.md §4): a people without steel that has nothing it may learn yet banks no research — it would only pile up for the day
// the newcomers came
export const researchIdle = (game, code) => lacksSteel(game.state, code) && learnableArms(game, code).length === 0;

// the arms it may set out to learn today: those a neighbour by land already has — a war declared from across the ocean teaches
// nothing; rebels teach nothing either — steel, cannons
// and ships only from the Old World, a country without a share of its own (no other people the scenario starts without them, nor
// one that has learnt them since); horses from anyone, as they spread from people to people across the Plains. A people with iron
// (most of Africa) learns by sea too (TODO.md #87: Kongo's guns from the Portuguese, Ethiopia's and Adal's from them and the
// Ottomans): from a country with a port in a sea zone of one of its ports, ships there, or a trading post in one of them
export function learnableArms(game, code) {
    const st = game.state, lacked = lackedArms(st, code);
    if (!lacked.length) return [];
    const teachers = new Set(neighboursOf(game, code));
    if (!lacksSteel(st, code)) for (const x of bySea(game, code)) teachers.add(x);
    const from = [...teachers].filter((x) => st.countries[x] && !isRebel(st, x) && st.countries[x].out === null);
    const teaches = (x, t) => !lackedArms(st, x).includes(t) && (t === "cavalry" || !st.countries[x].arms);
    return lacked.filter((t) => from.some((x) => teaches(x, t)));
}

// the countries that reach a country by sea: a port in a sea zone of one of its ports, ships in one, a trading post in one of its ports
function bySea(game, code) {
    const st = game.state, out = new Set(), zones = new Set();
    for (const s of Object.values(st.settlements)) {
        if (s.owner !== code) continue;
        const n = game.map.nodes.get(String(s.id));
        if (!n?.port) continue;
        zones.add(n.zone);
        for (const p of st.tradePosts?.[s.id] ?? []) out.add(p.owner);
    }
    for (const s of Object.values(st.settlements)) if (game.map.nodes.get(String(s.id))?.port && zones.has(game.map.nodes.get(String(s.id)).zone)) out.add(s.owner);
    for (const f of Object.values(st.fleets)) if (zones.has(f.zone)) out.add(f.owner);
    out.delete(code);
    return [...out].sort();
}

// the region of the Great Dying a people belongs to (RULES.md §11; the scenario's No immunity table): its own, or that of the people its
// rebels rose from; null for others
function regionOf(game, code) {
    const st = game.state;
    for (let c = code, guard = 0; c && guard < 16; guard++) {
        const g = (game.map.scenario.dying ?? []).find((x) => x.peoples.includes(c));
        if (g) return g;
        const k = st.countries[c];
        c = k?.of ?? k?.risen?.of;
    }
    return null;
}
// the day a region's epidemic began, or undefined. (A game saved with one date for the whole hemisphere — a number — reads it as
// every region's.)
export const startOf = (st, region) => (typeof st.dying === "number" ? st.dying : st.dying?.[region.name]);
function begin(st, region, day) {
    if (typeof st.dying === "number") return;                         // (the old one date: every region begun already)
    (st.dying ??= {})[region.name] = day;
}
// the share a region's people lose this 1 January: the first share for DYING_FIRST_YEARS, then the other, for DYING_YEARS — 0 before
// it began or after it ended
function shareNow(st, region) {
    const since = startOf(st, region);
    if (since === undefined || st.day <= since || st.day - since > DYING_YEARS * YEAR_DAYS) return 0;
    return Math.ceil((st.day - since) / YEAR_DAYS) <= DYING_FIRST_YEARS ? region.first : region.then;
}

// is the country one of the peoples without immunity (RULES.md §11): one the scenario names, or rebels risen from one of them, or the
// state those rebels became — however far back
export function withoutImmunity(game, code) {
    const st = game.state;
    for (let c = code, guard = 0; c && guard < 16; guard++) {
        if (game.map.immune.has(c)) return true;
        const k = st.countries[c];
        c = k?.of ?? k?.risen?.of;
    }
    return false;
}

// the Great Dying begins in a region (RULES.md §11): an outsider's army has reached a town of its peoples, or taken one — the first
// time only, region by region
export function firstContact(game, s, taker, events) {
    const st = game.state, map = game.map, region = s && map.noImmunity.get(s.id)?.region;
    if (!region || startOf(st, region) !== undefined || !st.countries[taker] || isRebel(st, taker) || withoutImmunity(game, taker)) return;
    begin(st, region, st.day);
    events.push({ type: "epidemic", day: st.day, country: taker, settlement: s.id, region: region.name });
}

// each 1 January: first the disease runs ahead of the conquerors — a region not yet struck catches it the years the scenario says
// after a neighbouring region's began (its "Spreads from"), dated back to that day; then for DYING_YEARS from its start every town of a
// region's peoples loses its share, whoever holds it — the first share for DYING_FIRST_YEARS, then the other
export function dyingYear(game, events) {
    const st = game.state, regions = game.map.scenario.dying ?? [];
    if (st.dying === undefined) return;
    for (let changed = true; changed;) {
        changed = false;
        for (const r of regions) {
            if (startOf(st, r) !== undefined) continue;
            const when = Math.min(...(r.from ?? []).map((f) => { const g = regions.find((x) => x.name === f.region), s = g && startOf(st, g); return s === undefined ? Infinity : s + f.years * YEAR_DAYS; }));
            if (when <= st.day) { begin(st, r, when); events.push({ type: "epidemic", day: st.day, region: r.name, spread: true, concern: [] }); changed = true; }
        }
    }
    let dead = 0;
    for (const [id, rate] of game.map.noImmunity) {
        const s = st.settlements[id], n = s.pop * shareNow(st, rate.region);
        if (n <= 0) continue;
        s.pop -= n;
        dead += n;
    }
    // and the armies of those peoples, wherever they stand, at their people's share — the soldiers died with the rest (they are in its
    // people already: no one dies twice)
    let soldiers = 0;
    for (const a of armyList(st)) {
        const region = regionOf(game, a.owner);
        if (!region) continue;
        const n = Math.round(menOf(a) * shareNow(st, region));
        if (n <= 0) continue;
        const lost = shareOut(a.men, WEAPONS, n);
        for (const w of WEAPONS) a.men[w] -= lost[w];
        soldiers += n;
        if (isEmpty(a)) removeArmy(st, a);
    }
    if (dead > 0) events.push({ type: "dying", day: st.day, dead: Math.round(dead), soldiers, concern: [] });
}
