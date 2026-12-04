// Nomads (RULES.md §2, Nomads), where a scenario names them (World 1440: the Great Horde, the Uzbeks, Moghulistan, the Oirats, the
// Northern Yuan, the Tuareg): peoples of the herds, not the fields. Their land pays three quarters of the tax (economy.js), they raise
// half again as many men under any law (economy.js, armyCapOf) — until arquebuses are known by half their neighbours by land, when the
// horsemen lose their edge for good (the day kept on the country: `nomadGuns`, worked out on the first of the month), so that the far
// steppe keeps it long after the Volga — and they are poor at taking walls: storming a walled town its defence counts twice, and a
// siege of one lasts twice as long (fighting.js). A nomad country holding 5 settlements may settle down, for good: full tax, the
// levies of everyone else, sieges like anyone's — as the Uzbeks did in Bukhara. The country keeps `nomad: true` until it does.
import { settlementsOf } from "./state.js";

export const NOMAD_TAX = 0.75, NOMAD_LEVY = 1.5, NOMAD_WALLS = 2, NOMAD_GUNS = 0.5, SETTLE_TOWNS = 5;

export const isNomad = (state, code) => Boolean(state.countries[code]?.nomad);

// its neighbours by land: the countries holding a settlement on a road from one of its own, rebels aside, in order
export function landNeighbours(game, code) {
    const st = game.state, out = new Set();
    for (const r of game.map.scenario.routes) {
        if (r.type !== "land") continue;
        const a = st.settlements[r.from]?.owner, b = st.settlements[r.to]?.owner;            // (a colony site not yet founded: no one's)
        if (a === code && b && b !== code) out.add(b);
        else if (b === code && a && a !== code) out.add(a);
    }
    return [...out].filter((c) => !st.countries[c]?.rebel).sort();
}

// are arquebuses known by half its neighbours by land (none: no)
export function gunsAround(game, code) {
    const near = landNeighbours(game, code), guns = near.filter((c) => (game.state.countries[c].techs ?? []).includes("arquebuses")).length;
    return near.length > 0 && guns >= NOMAD_GUNS * near.length;
}

// the first of the month (day.js): each nomad people still with its edge loses it, for good, once the guns are around it
export function nomadsMonth(game, events) {
    const st = game.state;
    for (const code of Object.keys(st.countries)) {
        const c = st.countries[code];
        if (!c.nomad || c.nomadGuns != null || c.out != null || !gunsAround(game, code)) continue;
        c.nomadGuns = st.day;
        events.push({ type: "nomadGuns", day: st.day, country: code });
    }
}

// what a nomad's levy is multiplied by: 1.5 until the guns came, then 1; 1 for anyone else
export const nomadLevy = (state, code) => (isNomad(state, code) && state.countries[code].nomadGuns == null ? NOMAD_LEVY : 1);

// why `code` may not settle down today, or null if it may
export function settleError(game, code) {
    const st = game.state;
    if (!isNomad(st, code)) return "only a nomad people settles down";
    const have = settlementsOf(st, code).length;
    if (have < SETTLE_TOWNS) return `a nomad people settles down once it holds ${SETTLE_TOWNS} settlements: you hold ${have}`;
    return null;
}

// settling down: for good
export function settleDown(game, code, events) {
    delete game.state.countries[code].nomad;
    delete game.state.countries[code].nomadGuns;
    events.push({ type: "settled", day: game.state.day, country: code });
}
