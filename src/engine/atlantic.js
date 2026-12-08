// The Atlantic slave trade (RULES.md §6, The Atlantic trade), where a scenario lists the towns it took people from (World 1440): the
// largest forced migration of the age, shown by its consequences — no player buys or sells anyone. Each 1 January, while anyone works
// plantations (a crop town whose year has come, held by a country that sails for the Indies or has a commercial economy — the holders
// its crop pays: economy.js), people are taken from the listed towns of West and Central Africa, whoever holds them, in proportion to
// their people: one for every ATLANTIC_MONEY of the worked plantations' yearly money, at most ATLANTIC_MAX of those towns' people a
// year. Of them ATLANTIC_ARRIVE reach the plantations, the rest dying on the crossing — and of those only ATLANTIC_STAY count among a
// plantation town's people, shared among the worked ones by their money: the plantations killed most within a few years, and their
// numbers were kept up by the trade, not by children.
// The demand drove it: no plantation worked, nobody taken.
import { dayOf } from "./calendar.js";
import { isIndies } from "./state.js";

// (a game person stands for about a hundred: some 10,000 people a year by 1600, 0.8–1 million by 1650, as the Slave Voyages estimates
// give — the trade's worst years came after 1700)
export const ATLANTIC_MONEY = 2000, ATLANTIC_MAX = 0.002, ATLANTIC_ARRIVE = 6 / 7, ATLANTIC_STAY = 1 / 3;

// does `code` work its plantations for Europe's markets (economy.js, cropMoney: the same holders)
const works = (game, code) => Boolean(code) && (isIndies(game, code) || game.state.countries[code]?.commerce != null);

// the plantations worked this year: [{ id, money }] in the scenario's order
export function workedPlantations(game) {
    const st = game.state, out = [];
    for (const [id, p] of game.map.crops ?? []) {
        const s = st.settlements[id];
        if (s && st.day >= dayOf(p.from) && works(game, s.owner)) out.push({ id, money: p.money });
    }
    return out;
}

// on 1 January (day.js): the year's people taken and carried
export function atlanticYear(game, events) {
    const towns = game.map.scenario.atlantic;
    if (!towns?.length) return;
    const st = game.state, worked = workedPlantations(game);
    if (!worked.length) return;
    const sources = towns.map((id) => st.settlements[id]).filter((s) => s && s.pop > 0);
    const pool = sources.reduce((n, s) => n + s.pop, 0), money = worked.reduce((n, p) => n + p.money, 0);
    if (pool <= 0 || money <= 0) return;
    const taken = Math.min(money / ATLANTIC_MONEY, ATLANTIC_MAX * pool), arrived = taken * ATLANTIC_ARRIVE;
    for (const s of sources) s.pop -= taken * s.pop / pool;
    for (const p of worked) st.settlements[p.id].pop += ATLANTIC_STAY * arrived * p.money / money;
    const countries = [...new Set([...sources.map((s) => s.owner), ...worked.map((p) => st.settlements[p.id].owner)])].sort();
    events.push({ type: "atlantic", day: st.day, taken: Math.round(taken), arrived: Math.round(arrived), countries });
}
