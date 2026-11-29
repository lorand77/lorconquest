// What a scenario's peoples fight with, and what they die of (RULES.md §5, Arms; §11, The Great Dying): a country a scenario starts
// without steel, pikes, horses, cannons or ships — the Americas of 1440 — fights at a share of its men's power until it has learnt
// steel (and with it pikes), hires no mercenaries till then, and learns each of the rest only from a country that has it, bordering
// it or at war with it. And the epidemics that came with the first outsiders: from the day one first reaches a town of the peoples
// the scenario names, their towns lose people every year, whoever holds them — hardest in the first years. Neither draws on the dice.

import { YEAR_DAYS } from "./calendar.js";
import { DYING_FIRST_YEARS, DYING_YEARS, START_TECHS } from "./costs.js";
import { neighboursOf } from "./opinion.js";
import { WEAPONS, isEmpty, menOf, shareOut } from "./army.js";
import { armyList, isRebel, removeArmy } from "./state.js";

// the weapon a country's peasants pick up when they rise (events.js): swords — or stone, among a people that has none
export const meleeOf = (c) => (c?.techs && !c.techs.includes("swords") && c.techs.includes("stone") ? "stone" : "swords");

// the arms a country still has to learn: steel, then whatever else the scenario started it without — none for every other country.
// Swords and pikes are no lessons of their own: they come with steel (learnt)
export function lackedArms(state, code) {
    const c = state.countries[code];
    return c?.arms ? ["steel", ...START_TECHS.filter((t) => t !== "pikes" && t !== "swords")].filter((t) => !(c.techs ?? []).includes(t)) : [];      // (another's techs, unknown to a player's copy: none)
}
// a people's steel learnt: swords and pikes with it (RULES.md §5, Arms) — the Inca's in 1536, Lautaro's Mapuche's in the 1550s. Its
// men keep the stone they carry until re-armed
export function learnt(c, tech) {
    if (tech === "steel") for (const w of ["swords", "pikes"]) if (!c.techs.includes(w)) c.techs.push(w);
}
// H1 (RULES.md §4): a people without steel that has nothing it may learn yet banks no research — it would only pile up for the day
// the newcomers came
export const researchIdle = (game, code) => lackedArms(game.state, code).length > 0 && learnableArms(game, code).length === 0;

// the arms it may set out to learn today: those a neighbour by land already has — a war declared from across the ocean teaches
// nothing; rebels teach nothing either — steel, cannons
// and ships only from the Old World, a country without a share of its own (no other people the scenario starts without them, nor
// one that has learnt them since); horses from anyone, as they spread from people to people across the Plains
export function learnableArms(game, code) {
    const st = game.state, lacked = lackedArms(st, code);
    if (!lacked.length) return [];
    const teachers = new Set(neighboursOf(game, code));
    const from = [...teachers].filter((x) => st.countries[x] && !isRebel(st, x) && st.countries[x].out === null);
    const teaches = (x, t) => !lackedArms(st, x).includes(t) && (t === "cavalry" || !st.countries[x].arms);
    return lacked.filter((t) => from.some((x) => teaches(x, t)));
}

// the shares a year a people without immunity loses (RULES.md §11): its own, or those of the people its rebels rose from; null for others
function rateOf(game, code) {
    const st = game.state;
    for (let c = code, guard = 0; c && guard < 16; guard++) {
        const g = (game.map.scenario.dying ?? []).find((x) => x.peoples.includes(c));
        if (g) return g;
        const k = st.countries[c];
        c = k?.of ?? k?.risen?.of;
    }
    return null;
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

// the Great Dying begins (RULES.md §11): an outsider's army has reached a town of the peoples without immunity, or taken one — the
// first time only
export function firstContact(game, s, taker, events) {
    const st = game.state, map = game.map;
    if (st.dying !== undefined || !s || !map.noImmunity.has(s.id) || !st.countries[taker] || isRebel(st, taker) || withoutImmunity(game, taker)) return;
    st.dying = st.day;
    events.push({ type: "epidemic", day: st.day, country: taker, settlement: s.id });
}

// each 1 January for DYING_YEARS from then: every town of those peoples loses its people's share, whoever holds it — the first
// share for DYING_FIRST_YEARS, then the other (the scenario's, by people)
export function dyingYear(game, events) {
    const st = game.state;
    if (st.dying === undefined || st.day <= st.dying || st.day - st.dying > DYING_YEARS * YEAR_DAYS) return;
    const year = Math.ceil((st.day - st.dying) / YEAR_DAYS);           // 1 on the first 1 January after it began
    let dead = 0;
    for (const [id, rate] of game.map.noImmunity) {
        const s = st.settlements[id], n = s.pop * (year <= DYING_FIRST_YEARS ? rate.first : rate.then);
        s.pop -= n;
        dead += n;
    }
    // and the armies of those peoples, wherever they stand, at their people's share — the soldiers died with the rest (they are in its
    // people already: no one dies twice)
    let soldiers = 0;
    for (const a of armyList(st)) {
        const rate = rateOf(game, a.owner);
        if (!rate) continue;
        const n = Math.round(menOf(a) * (year <= DYING_FIRST_YEARS ? rate.first : rate.then));
        if (n <= 0) continue;
        const lost = shareOut(a.men, WEAPONS, n);
        for (const w of WEAPONS) a.men[w] -= lost[w];
        soldiers += n;
        if (isEmpty(a)) removeArmy(st, a);
    }
    if (dead > 0) events.push({ type: "dying", day: st.day, dead: Math.round(dead), soldiers, concern: [] });
}
