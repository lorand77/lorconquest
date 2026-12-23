// Rivals and the spread of ideas (RULES.md §4), where a scenario's Research says so (World 1440): research driven by competition and
// carried between neighbours, as Europe's crowded states drove each other on while an empire without a peer did not. A country's
// rivals — its neighbours by land or strait and its enemies in war, of a military power between half and twice its own — add 10%
// each to its R a year, up to 50%; a technology costs 10% less for each of its contacts — neighbours, and the owners of ports on a
// sea zone it has a port on — that has it already, down to half. Worked out on the first of every month (day.js, before the month's
// research) and kept on the country (`rivals`, `known`), private to it as its techs are.
//
// The same Research may say two more things (World 1440): that libraries count by the share of a country's land that has one — a
// library in every settlement +50%, so learning is a matter of how thick it lies, not of how much land there is to put it in — and the
// years before which a technology may not be researched, beside the trace italienne's own (costs.js, TECHS: from). And where gunpowder's
// handguns were made (World 1440: Europe and the Ottomans): every other country may research arquebuses and muskets only once one of its
// contacts has them — they travelled by war, trade and neighbours, to Persia after Chaldiran, India with Babur, Ming and Japan from the
// Portuguese. A country's contacts: its neighbours by land or strait, the countries with ports on its seas or ships sailing them, and
// its enemies in war.
//
// And a scenario may have technologies of its own (costs.js, TECHS: `own`; World 1440's field artillery, reiters, cuirassiers, quarantine, silver smelting and navigation),
// listed in its Research: the game's tree is the regular one and those (techsFor).
import { militaryPowerOf } from "./opinion.js";
import { TECHS } from "./costs.js";
import { isRebel, settlementsOf } from "./state.js";
import { withMemo } from "./memo.js";

export const RIVAL_BONUS = 0.10, RIVAL_MAX = 0.5, RIVAL_RANGE = 2;
export const SPREAD_SHARE = 0.10, SPREAD_FLOOR = 0.5;

// the scenario's choice: { rivals, spread }, or null on a map without them
export const researchRules = (game) => game.map.scenario.research ?? null;
// whether libraries count by the share of the land that has one (economy.js, learning)
export const librariesByShare = (game) => Boolean(game.map.scenario.research?.libraryShare);
// the technologies of a scenario's games: the regular ones and its own that its Research lists, in the order of TECHS
const TREES = new WeakMap();
export function techsFor(scenario) {
    if (!TREES.has(scenario)) {
        const own = scenario.research?.techs ?? [];
        TREES.set(scenario, Object.fromEntries(Object.entries(TECHS).filter(([k, t]) => !t.own || own.includes(k))));
    }
    return TREES.get(scenario);
}
export const techsIn = (game) => techsFor(game.map.scenario);
// whether a country holding `owned` has what `tech` needs (a scenario's own may need nothing)
export const needsMet = (owned, tech) => !TECHS[tech]?.needs || owned.includes(TECHS[tech].needs);
// the year from which `tech` may be researched, or null: the scenario's, else the tech's own
export const techFrom = (game, tech) => game.map.scenario.research?.from?.[tech] ?? TECHS[tech]?.from ?? null;
// the tech tree with this game's years in it, for the screen's lists and the computer's choice
// — for `code`, a gun it may not yet learn for want of a contact who has it marked closed (gunClosed)
export const techsOf = (game, code = null) => Object.fromEntries(Object.entries(techsIn(game)).map(([k, t]) => [k, { ...t, ...(techFrom(game, k) ? { from: techFrom(game, k) } : {}),
    ...(code && gunClosed(game, code, k) ? { closed: gunClosed(game, code, k) } : {}) }]));

const inGame = (st, c) => st.countries[c] && !isRebel(st, c) && st.countries[c].out == null;

// the countries whose settlements share a land route or a strait with its own, sorted
function borderingOf(game, code) {
    const st = game.state, out = new Set();
    for (const r of game.map.scenario.routes) {
        const a = st.settlements[r.from]?.owner, b = st.settlements[r.to]?.owner;            // (a colony site not yet founded: no one's)
        if (!a || !b) continue;
        if (a === code && b !== code) out.add(b);
        else if (b === code && a !== code) out.add(a);
    }
    return out;
}

// its rivals today: neighbours by land or strait and enemies in war — not its own subjects or overlord — whose military power is
// between half and twice its own; sorted
export function rivalsOf(game, code) {
    const st = game.state, mine = militaryPowerOf(st, code), c = st.countries[code];
    if (mine <= 0) return [];
    const near = borderingOf(game, code);
    for (const k of st.wars) { const [a, b] = k.split("|"); if (a === code) near.add(b); else if (b === code) near.add(a); }
    return [...near].filter((o) => inGame(st, o) && o !== c.overlord && st.countries[o].overlord !== code)
        .filter((o) => { const p = militaryPowerOf(st, o); return p * RIVAL_RANGE >= mine && p <= mine * RIVAL_RANGE; }).sort();
}

// its contacts: neighbours by land or strait, and the owners of ports on any sea zone it has a port on; sorted
export function contactsOf(game, code) {
    const st = game.state, out = borderingOf(game, code), zones = new Set();
    for (const s of settlementsOf(st, code)) { const n = game.map.nodes.get(String(s.id)); if (n.port) zones.add(n.zone); }
    if (zones.size) for (const s of Object.values(st.settlements)) {
        if (s.owner === code) continue;
        const n = game.map.nodes.get(String(s.id));
        if (n.port && zones.has(n.zone)) out.add(s.owner);
    }
    // the ships of others in its seas — at sea or in a port there (the Portuguese at Canton and Tanegashima) — and its enemies in war
    if (zones.size) for (const f of Object.values(st.fleets)) if (f.owner !== code && zones.has(f.zone)) out.add(f.owner);
    for (const k of st.wars) { const [a, b] = k.split("|"); if (a === code) out.add(b); else if (b === code) out.add(a); }
    // and a trading post makes its owner and the port's holder contacts (trade.js)
    for (const [id, list] of Object.entries(st.tradePosts ?? {})) for (const p of list) { const holder = st.settlements[id]?.owner; if (p.owner === code && holder) out.add(holder); else if (holder === code) out.add(p.owner); }
    out.delete(code);
    return [...out].filter((o) => inGame(st, o)).sort();
}

// where the scenario says gunpowder's handguns were made: { home: [codes], techs: [the techs] }, or null
export const gunpowder = (game) => game.map.scenario.research?.gunpowder ?? null;
// why `code` may not research `tech` for want of a contact who has it (as of the month's count, `known`), or null
export function gunClosed(game, code, tech) {
    const g = gunpowder(game), c = game.state.countries[code];
    if (!g || !g.techs.includes(tech) || g.home.includes(code) || c?.known?.[tech]) return null;
    return `${TECHS[tech] ? tech : "it"} must be learnt from those who have it: none of your neighbours, trading partners or enemies has it yet`;
}

// the month's rivals and spread, for every country in the game
export function researchMonth(game) {
    if (researchRules(game)) withMemo(() => researchMonthNow(game));
}
// (each country's power asked once, though it is every neighbour's rival or not: memo.js — what is written here, the rivals and what
// the contacts know, is read by nothing asked in it)
function researchMonthNow(game) {
    const rules = researchRules(game), st = game.state, trees = techsIn(game);
    for (const code of Object.keys(st.countries).sort()) {
        const c = st.countries[code];
        if (!inGame(st, code)) continue;
        if (rules.rivals) c.rivals = rivalsOf(game, code);
        if (rules.spread || rules.gunpowder) {
            const contacts = contactsOf(game, code), known = {};
            for (const t of Object.keys(trees)) {
                if (c.techs.includes(t)) continue;
                const n = contacts.filter((o) => st.countries[o].techs.includes(t)).length;
                if (n) known[t] = n;
            }
            c.known = known;
        }
    }
}

// what its rivals add to its R a year (0-0.5), from the month's count
export const rivalBonus = (c) => Math.min(RIVAL_MAX, RIVAL_BONUS * (c?.rivals?.length ?? 0));
// the share of a technology's cost it pays (0.5-1): 10% off for each contact that has it
export const spreadShare = (c, tech) => (TECHS[tech] ? Math.max(SPREAD_FLOOR, 1 - SPREAD_SHARE * (c?.known?.[tech] ?? 0)) : 1);
