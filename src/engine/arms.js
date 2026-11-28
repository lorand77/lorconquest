// What a scenario's peoples fight with, and what they die of (RULES.md §5, Arms; §11, The Great Dying): a country a scenario starts
// without steel, horses, cannons or ships — the Americas of 1440 — fights at a share of its men's power until it has learnt steel,
// and learns each of them only from a country that has it, bordering it or at war with it. And the epidemics that came with the
// first outsiders: from the day one first takes a town of the peoples the scenario names, their towns lose people every year,
// whoever holds them. Neither draws on the dice.

import { YEAR_DAYS } from "./calendar.js";
import { DYING_SHARE, DYING_YEARS, START_TECHS } from "./costs.js";
import { neighboursOf } from "./opinion.js";
import { atWar, isRebel } from "./state.js";

// the arms a country still has to learn: steel, then whatever the scenario started it without — none for every other country
export function lackedArms(state, code) {
    const c = state.countries[code];
    return c?.arms ? ["steel", ...START_TECHS].filter((t) => !(c.techs ?? []).includes(t)) : [];      // (another's techs, unknown to a player's copy: none)
}

// the arms it may set out to learn today: those a neighbour by land, or an enemy, already has (rebels teach nothing)
export function learnableArms(game, code) {
    const st = game.state, lacked = lackedArms(st, code);
    if (!lacked.length) return [];
    const teachers = new Set(neighboursOf(game, code));
    for (const w of st.wars) { const [a, b] = w.split("|"); if (a === code) teachers.add(b); else if (b === code) teachers.add(a); }
    const from = [...teachers].filter((x) => st.countries[x] && !isRebel(st, x) && st.countries[x].out === null);
    return lacked.filter((t) => from.some((x) => !lackedArms(st, x).includes(t)));
}

// the Great Dying begins (RULES.md §11): an outsider has taken a town of the peoples without immunity — the first time only
export function firstContact(game, s, taker, events) {
    const st = game.state, map = game.map;
    if (st.dying !== undefined || !map.noImmunity.has(s.id) || map.immune.has(taker) || !st.countries[taker] || isRebel(st, taker)) return;
    st.dying = st.day;
    events.push({ type: "epidemic", day: st.day, country: taker, settlement: s.id });
}

// each 1 January for DYING_YEARS from then: every town of those peoples loses DYING_SHARE of its people, whoever holds it
export function dyingYear(game, events) {
    const st = game.state;
    if (st.dying === undefined || st.day <= st.dying || st.day - st.dying > DYING_YEARS * YEAR_DAYS) return;
    let dead = 0;
    for (const id of game.map.noImmunity) {
        const s = st.settlements[id], n = s.pop * DYING_SHARE;
        s.pop -= n;
        dead += n;
    }
    if (dead > 0) events.push({ type: "dying", day: st.day, dead: Math.round(dead), concern: [] });
}
