// One game day (design.md, "One game, one loop") — the engine's only way forward in time. The server calls it
// every 100 ms; tests and simulations call it as fast as they like. Commands are applied between days, never
// inside one. Returns the day's events.

import { YEAR_DAYS, isMonthStart } from "./calendar.js";
import { diplomacyDay } from "./diplomacy-day.js";
import { monthly } from "./economy.js";
import { endUprisings, rebelOrders, rebelRecruits, rebelStates, rebelWars, worldWars, yearly } from "./events.js";
import { arrive, meetings, placeBattles, settle, surrenders } from "./fighting.js";
import { forcesDay } from "./forces.js";
import { liftBlockades, navalDay, oceanDay } from "./naval.js";
import { armyList, isAlive, isRebel, withPlacesIndexed } from "./state.js";
import { attrition } from "./supply.js";
import { checkVictory, scoreMonth } from "./victory.js";
import { researchMonth } from "./research.js";
import { postsMonth } from "./trade.js";
import { nomadsMonth } from "./nomads.js";
import { historyYear } from "./history.js";
import { conversionsYear, missionsDay } from "./missions.js";
import { atlanticYear } from "./atlantic.js";
import { eliminations } from "./elimination.js";

export function advanceDay(game) {
    const st = game.state, events = [];
    if (st.winner) return events;                         // the game is over
    st.day += 1;
    for (const k of Object.keys(st.cooldowns)) if (st.cooldowns[k] <= st.day) delete st.cooldowns[k];
    // the tax in force today, for the year's average (RULES.md §2)
    for (const c of Object.values(st.countries)) if (!isRebel(st, c.code)) c.taxSum += c.tax;
    forcesDay(game, events);
    navalDay(game, events);
    oceanDay(game, events);
    // armies meet on the road before they get anywhere
    meetings(game, events);
    // arrivals, earliest first; at the same moment an army falling back to its refuge gets in first
    const due = armyList(st).filter((a) => a.march && a.march.end <= st.day)
        .sort((x, y) => x.march.end - y.march.end || Number(Boolean(y.retreating)) - Number(Boolean(x.retreating)) || x.id - y.id);
    for (const a of due) {
        if (!isAlive(st, a) || !a.march || a.march.end > st.day) continue;     // turned round or beaten by an earlier arrival
        a.at = a.march.to;
        a.arrived = a.march.end;
        if (a.march.sea) a.landed = st.day;                                     // ashore from the sea today (battle.js, LANDING)
        a.march = null;
        arrive(game, a, events);
    }
    withPlacesIndexed(st, () => placeBattles(game, events));                  // battles: armies leave or die, none arrives
    surrenders(game, events);
    rebelOrders(game, events);
    if (isMonthStart(st.day)) {
        attrition(game, events);
        if (st.day % YEAR_DAYS === 0) { yearly(game, events); historyYear(game, events); conversionsYear(game, events); atlanticYear(game, events); }
        researchMonth(game);
        postsMonth(game, events);
        nomadsMonth(game, events);
        monthly(game, events);
        scoreMonth(game);
        rebelRecruits(game);
        rebelStates(game, events);
        endUprisings(game, events);
    }
    missionsDay(game, events);
    diplomacyDay(game, events);
    checkVictory(game, events);
    const occupied = new Set(armyList(st).map((a) => a.at));
    // the armies of each place gathered once: in the settling no army arrives anywhere (state.js, withPlacesIndexed)
    withPlacesIndexed(st, () => { for (const s of Object.values(st.settlements)) if (s.siege || occupied.has(String(s.id))) settle(game, String(s.id), events); });
    eliminations(game, events);
    worldWars(game, events);             // (the Peasant Republic of the World's, with any country new today: before the rebels', who follow)
    rebelWars(game, events);
    liftBlockades(game, events);
    return events;
}
