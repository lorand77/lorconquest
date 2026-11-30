// A commercial economy (RULES.md §2, A commercial economy), where a scenario's Society says it may be adopted (World 1440): the end
// of serfdom and of the feudal levy — the peasants' dues turned into rents and wages, land and labour bought and sold — as the Low
// Countries, England and northern Italy went over to it. From 1500, by a country with a market in a quarter of its settlements; for
// good, and never by a people without steel (RULES.md §5, Arms). Its tax yields 2% more for each year since, up to 50%; the Feudal
// levy is no longer a law it may have; for 10 years the peasants and the lords who lost their dues are likelier to rise. The day it was adopted is kept on the country (`commerce`), public.
import { dayOf, YEAR_DAYS } from "./calendar.js";
import { settlementsOf } from "./state.js";
import { lacksSteel } from "./arms.js";

export const COMMERCE_FROM = 1500, COMMERCE_MARKETS = 0.25, COMMERCE_GROWTH = 0.02, COMMERCE_MAX = 0.5, COMMERCE_UNREST = 0.10, COMMERCE_UNREST_YEARS = 10;

// the scenario's choice
export const commerceAllowed = (game) => Boolean(game.map.scenario.commerce);
// the markets it needs: a quarter of its settlements, rounded up
export const marketsNeeded = (state, code) => Math.ceil(COMMERCE_MARKETS * settlementsOf(state, code).length);

// why `code` may not adopt it today, or null if it may
export function commerceError(game, code) {
    const st = game.state, c = st.countries[code];
    if (!commerceAllowed(game)) return "this map has no commercial economy";
    if (c.commerce != null) return "a commercial economy is adopted already";
    if (lacksSteel(st, code)) return "a people without steel has no commercial economy: it must learn steel first";
    if (st.day < dayOf(COMMERCE_FROM)) return `a commercial economy may be adopted from ${COMMERCE_FROM}`;
    const have = settlementsOf(st, code).filter((s) => s.market).length, need = marketsNeeded(st, code);
    if (have < need) return `a commercial economy needs a market in a quarter of your settlements: ${need}, and you have ${have}`;
    return null;
}

// what it adds to its tax (0-0.5): 2% for each whole year since it was adopted
export const commerceBonus = (state, c) => (c?.commerce == null ? 0 : Math.min(COMMERCE_MAX, COMMERCE_GROWTH * Math.floor((state.day - c.commerce) / YEAR_DAYS)));
// what it adds to the chance of an uprising a year: 10% for 10 years
export const commerceUnrest = (state, c) => (c?.commerce != null && state.day - c.commerce < COMMERCE_UNREST_YEARS * YEAR_DAYS ? COMMERCE_UNREST : 0);
// the Feudal levy is gone under it
export const lawAllowed = (c, law) => !(law === "feudal" && c.commerce != null);
