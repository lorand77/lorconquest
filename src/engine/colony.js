// Colonies (RULES.md §2, Colonies): a scenario's colony sites (World 1440: Plymouth, New Amsterdam, Bahia, the Cape…) are empty places
// on unheld coasts — on the map, but no settlement and no one's until a country founds one there. Founding takes ships of one's own in
// the site's sea zone, as many as a strait's crossing needs, money — 100,000 more for each colony one holds — and settlers from one's
// own people, and no other colony of one's founded in the last 5 years (the country keeps the day: `colonyDay`); the site becomes a town of the
// founder's at once, core, its people of the founder's faith. Until then no army enters it and no one holds it.
import { killPeople } from "./state.js";
import { shipsIn } from "./naval.js";
import { lacksSteel } from "./arms.js";

export const COLONY_PRICE = 200000, COLONY_SETTLERS = 2000, COLONY_MORE = 100000, COLONY_YEARS = 5;

// the colonies `code` holds (founded at a site, colony.js: `founded`), and what its next costs: 200,000 and 100,000 more for each
export const coloniesOf = (state, code) => Object.values(state.settlements).filter((s) => s.owner === code && s.founded !== undefined).length;
export const colonyPrice = (state, code) => COLONY_PRICE + COLONY_MORE * coloniesOf(state, code);

// whether settlement `id` is a colony site not yet founded
export const isOpenSite = (game, id) => game.map.sites.has(Number(id)) && !game.state.settlements[id];

// why `code` may not found a colony at site `id` today, or null
export function colonyError(game, code, id) {
    const st = game.state, c = st.countries[code], node = game.map.nodes.get(String(id));
    if (!game.map.sites.has(Number(id))) return `${id} is no colony site`;
    if (st.settlements[id]) return `${node?.name ?? id} is founded already, ${st.settlements[id].owner}'s`;
    if (!c || c.rebel || c.out != null) return "only a country in the game founds a colony";
    if (lacksSteel(st, code)) return "a people without steel founds no colony across the sea";
    const need = game.map.scenario.straitShips, have = shipsIn(st, code, node.zone);
    if (have < need) return `a colony is founded from the sea: ${need} ships of yours in ${game.map.zones.get(node.zone)?.name ?? node.zone}, the site's sea zone — you have ${have}`;
    if (c.colonyDay != null && st.day - c.colonyDay < COLONY_YEARS * 365) return `one colony every ${COLONY_YEARS} years: your last was founded ${Math.floor((st.day - c.colonyDay) / 365)} years ago`;
    if (c.treasury < colonyPrice(st, code)) return `a colony costs you ${colonyPrice(st, code).toLocaleString("en-GB")}`;
    const people = Object.values(st.settlements).filter((s) => s.owner === code).reduce((n, s) => n + s.pop, 0);
    if (people < 5 * COLONY_SETTLERS) return `a colony takes ${COLONY_SETTLERS.toLocaleString("en-GB")} of your people as its settlers: you have too few to spare`;
    return null;
}

// a colony founded: paid for, its settlers taken from the founder's people, and a town of its own — core, of its faith
export function foundColony(game, code, id, events) {
    const st = game.state, c = st.countries[code];
    c.treasury -= colonyPrice(st, code);
    c.colonyDay = st.day;
    killPeople(st, code, COLONY_SETTLERS);
    st.settlements[id] = {
        // (founded: the day — a colony's mark, for the map's pictures of it: public/js/mapcanvas.js)
        id: Number(id), owner: code, pop: COLONY_SETTLERS, cores: [code], heldSince: st.day, founded: st.day, siege: null, faith: c.religion ?? null,
        walls: false, library: false, workshop: false, market: false, courthouse: false, university: false, starFort: false,
    };
    events.push({ type: "colony", day: st.day, country: code, settlement: Number(id) });
}
