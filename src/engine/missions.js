// Missions and the Inquisition (RULES.md §2, Religion: Converting), where a scenario allows them (World 1440): how a settlement's
// people change faith in the age.
//   By themselves  a town of a traditional faith held by a Christian or Muslim country takes its holder's faith after 25 years held,
//                  15 with a library in it — the Americas after the conquest, the Philippines, the Canaries. No dice.
//   Missionaries   sent by a Christian or Muslim country — the orders, the Sufis — or a Buddhist one to a traditional town (the
//                  Mongols' conversion, 1578), on a town of its own of another faith: a year of its tax (20,000 at least), 5 years, then
//                  the dice — 70% into a traditional faith, 35% into another Christian church or the other Islam, 8% into a Hindu or
//                  Buddhist town, 5% between Christianity and Islam, 3% into the Confucian world; +10% with a library or a university, +10%
//                  for a town held 20 years (a traditional one, or of the same family), −10% while at war with a country of its faith, −5% for each mission that failed there. One
//                  mission for every ten towns, one at least; a town that failed may be tried again after 10 years. The country keeps its
//                  missions (`missions`), the town its next chance and its failures (`missionAfter`, `missionFails`): optional keys.
//   The Inquisition  for the countries and years the scenario lists (Castile from 1478…): a town of one's own of another faith takes
//                  the country's at once, for certain — a tenth of its people lost, expelled or fled, the country's peasants likelier
//                  to rise for 10 years (`inquisition`, the day), and every country of the victims' faith thinking the worse of it for 20
//                  (`persecuted`: { faith: day }). Once a year.
import { YEAR_DAYS } from "./calendar.js";
import { economyOf } from "./economy.js";
import { random } from "./random.js";
import { atWar } from "./state.js";

export const CONVERT_YEARS = 25, CONVERT_LIBRARY_YEARS = 15, MISSION_YEARS = 5, MISSION_RETRY_YEARS = 10, MISSION_MIN = 20000, MISSION_FAIL = 0.05;
export const INQUISITION_LOSS = 0.1, INQUISITION_UNREST = 0.05, INQUISITION_YEARS = 10, PERSECUTION_YEARS = 20, PERSECUTION_OPINION = 15;
const CHRISTIAN = new Set(["catholic", "orthodox", "hussite", "protestant"]), MUSLIM = new Set(["sunni", "shia"]);
const family = (f) => (CHRISTIAN.has(f) ? "christian" : MUSLIM.has(f) ? "muslim" : f);

export const missionsAllowed = (game) => Boolean(game.map.scenario.missions);
const inquisitionFrom = (game, code) => game.map.scenario.inquisition?.[code] ?? null;

// ---------- by themselves ----------
// on the first of January (day.js): each town of a traditional faith long held by a Christian or Muslim country takes its faith
export function conversionsYear(game, events) {
    if (!missionsAllowed(game)) return;
    const st = game.state;
    for (const s of Object.values(st.settlements)) {
        if (s.faith !== "traditional") continue;
        const faith = st.countries[s.owner]?.religion;
        if (!faith || !(CHRISTIAN.has(faith) || MUSLIM.has(faith))) continue;
        const years = s.library ? CONVERT_LIBRARY_YEARS : CONVERT_YEARS;
        if (st.day - s.heldSince < years * YEAR_DAYS) continue;
        s.faith = faith;
        events.push({ type: "converted", day: st.day, country: s.owner, settlement: s.id, faith, how: "time" });
    }
}

// ---------- missionaries ----------
// the chance a mission of `code`'s converts town `id` (0–1)
export function missionChance(game, code, id) {
    const st = game.state, s = st.settlements[id], mine = st.countries[code]?.religion, theirs = s?.faith;
    if (!mine || !theirs || mine === theirs) return 0;
    const [a, b] = [family(mine), family(theirs)];
    let p = theirs === "traditional" ? 0.7 : a === b ? 0.35 : theirs === "confucian" ? 0.03 : (a === "christian" && b === "muslim") || (a === "muslim" && b === "christian") ? 0.05 : 0.08;
    if (s.library || s.university) p += 0.1;
    // long rule wins the traditional faiths and another church of one's own family, not the great faiths: centuries of the sultans
    // left India Hindu, of the Ottomans the Balkans mostly Christian
    if ((theirs === "traditional" || a === b) && st.day - s.heldSince >= 20 * YEAR_DAYS) p += 0.1;
    if (Object.keys(st.countries).some((c) => st.countries[c].religion === theirs && atWar(st, code, c))) p -= 0.1;
    p -= MISSION_FAIL * (s.missionFails ?? 0);
    return Math.max(0, Math.min(1, p));
}
// what a mission to town `id` costs: a year of its tax (its share of the country's land money), 20,000 at least
export function missionPrice(game, code, id) {
    const st = game.state, own = Object.values(st.settlements).filter((s) => s.owner === code), pop = own.reduce((n, s) => n + s.pop, 0);
    const share = pop > 0 ? st.settlements[id].pop / pop : 0;
    return Math.max(MISSION_MIN, Math.round(economyOf(game, code).settlementMoney * share));
}
const missionsOf = (c) => c.missions ?? [];
// whether a country of faith `mine` sends missionaries to people of faith `theirs`: the Christian churches and Islam to anyone, the
// Buddhists to the traditional faiths of the steppe and the forest, the Hindu and Confucian worlds to no one
export const sendsMissions = (mine, theirs) => CHRISTIAN.has(mine) || MUSLIM.has(mine) || (mine === "buddhist" && theirs === "traditional");
export const missionSlots = (state, code) => Math.max(1, Math.floor(Object.values(state.settlements).filter((s) => s.owner === code).length / 10));
export function missionError(game, code, id) {
    const st = game.state, c = st.countries[code], s = st.settlements[id];
    if (!missionsAllowed(game)) return "this map has no missions";
    if (!s || s.owner !== code) return "a mission goes to a town of your own";
    if (!c.religion || !s.faith || s.faith === c.religion) return "its people are of your faith already";
    if (!sendsMissions(c.religion, s.faith)) return c.religion === "buddhist" ? "Buddhist missions go to the traditional faiths only" : `a ${c.religion[0].toUpperCase()}${c.religion.slice(1)} country sends no missionaries`;
    if (missionsOf(c).some((m) => m.settlement === s.id)) return "a mission is there already";
    if (missionsOf(c).length >= missionSlots(st, code)) return `one mission for every ten towns: you have ${missionsOf(c).length} going`;
    if (s.missionAfter != null && st.day < s.missionAfter) return `the last mission there failed: not again before ${1440 + Math.ceil(s.missionAfter / YEAR_DAYS)}`;
    if (c.treasury < missionPrice(game, code, id)) return `a mission costs ${missionPrice(game, code, id).toLocaleString("en-GB")}`;
    return null;
}
export function sendMission(game, code, id, events) {
    const st = game.state, c = st.countries[code], price = missionPrice(game, code, id);
    c.treasury -= price;
    c.missions = [...missionsOf(c), { settlement: Number(id), end: st.day + MISSION_YEARS * YEAR_DAYS }];
    events.push({ type: "mission", day: st.day, country: code, settlement: Number(id), money: price });
}
// each day (day.js): the missions whose five years are up, decided by the dice — a town lost or of the country's faith by then ends its
// mission unrolled
export function missionsDay(game, events) {
    if (!missionsAllowed(game)) return;
    const st = game.state;
    for (const code of Object.keys(st.countries)) {
        const c = st.countries[code];
        if (!c.missions?.length || !c.missions.some((m) => m.end <= st.day)) continue;
        const keep = [];
        for (const m of c.missions) {
            if (m.end > st.day) { keep.push(m); continue; }
            const s = st.settlements[m.settlement];
            if (!s || s.owner !== code || s.faith === c.religion) continue;
            const won = random(st) < missionChance(game, code, s.id);
            if (won) {
                s.faith = c.religion;
                events.push({ type: "converted", day: st.day, country: code, settlement: s.id, faith: c.religion, how: "mission" });
            } else {
                s.missionAfter = st.day + MISSION_RETRY_YEARS * YEAR_DAYS;
                s.missionFails = (s.missionFails ?? 0) + 1;
                events.push({ type: "missionFailed", day: st.day, country: code, settlement: s.id });
            }
        }
        if (keep.length) c.missions = keep; else delete c.missions;
    }
}

// ---------- the Inquisition ----------
export function inquisitionError(game, code, id) {
    const st = game.state, c = st.countries[code], s = st.settlements[id], from = inquisitionFrom(game, code);
    if (!missionsAllowed(game) || from == null) return "you have no Inquisition";
    if (st.day < (from - 1440) * YEAR_DAYS) return `your Inquisition begins in ${from}`;
    if (!s || s.owner !== code) return "the Inquisition works in a town of your own";
    if (!c.religion || !s.faith || s.faith === c.religion) return "its people are of your faith already";
    if (c.inquisition != null && st.day - c.inquisition < YEAR_DAYS) return "the Inquisition works in one town a year";
    return null;
}
export function inquisition(game, code, id, events) {
    const st = game.state, c = st.countries[code], s = st.settlements[id], faith = s.faith, lost = s.pop * INQUISITION_LOSS;
    s.pop -= lost;
    s.faith = c.religion;
    c.inquisition = st.day;
    c.persecuted = { ...(c.persecuted ?? {}), [faith]: st.day };
    events.push({ type: "inquisition", day: st.day, country: code, settlement: s.id, faith, lost: Math.round(lost) });
}
// what it adds to the chance of a peasant uprising (events.js): 5% for 10 years after it last worked
export const inquisitionUnrest = (state, c) => (c?.inquisition != null && state.day - c.inquisition < INQUISITION_YEARS * YEAR_DAYS ? INQUISITION_UNREST : 0);
// what it takes off `holder`'s opinion of `other` (opinion.js): 15 where `other` persecuted the holder's faith in the last 20 years
export function persecutionOpinion(state, holder, other) {
    const faith = state.countries[holder]?.religion, day = state.countries[other]?.persecuted?.[faith];
    return faith && day != null && state.day - day < PERSECUTION_YEARS * YEAR_DAYS ? PERSECUTION_OPINION : 0;
}
