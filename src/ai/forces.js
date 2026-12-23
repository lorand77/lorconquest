// The computer player's forces (docs/design.md, "The computer players"): it raises soldiers up to what its law allows
// (all of it at war or under threat, most of it otherwise), arms the unarmed with pikes and the best shot it has
// researched — a third pikes, for pike and shot, till it is rich and has muskets, then muskets alone — replaces old swords and old
// guns with the best gun when rich, and hires mercenaries when a war is going badly, sending them home in
// peace, and buys cannons for its sieges in a war. What it spends comes out of `ctx.budget`, which the economy then shares. Its fleets stay in port — it fights
// no war at sea — and one that ends up at sea, put out of a port that fell, sails home (fleetsHome). Armies piling up in one
// of its settlements — soldiers raised and mercenaries hired come as armies of their own, raiders come home — are merged
// (tidyOrders).
import { menOf } from "../engine/army.js";
import { CANNON_PRICE, MERCENARY_PRICE, MERCENARY_UPKEEP, PEOPLE_PRICE, SHARPSHOOTERS_PER_PASS, SHARPSHOOTER_PRICE, SOLDIER_UPKEEP, WEAPON_PRICE } from "../engine/costs.js";
import { armiesAt, armyCapOf, armySoldiersOf, economyOf, hireRoom, mercenariesOf, mercenaryCapOf, militaryPowerOf, peopleRoom, trainingRoom, lackedArms } from "../engine/index.js";
import { exposed, garrisons, gathered, inland, ownArmies, ownSettlements, stagingSettlement, threatsOf } from "./util.js";
import { routeFor } from "../engine/index.js";
import { threatRatio } from "./economy.js";

const SHOT = ["muskets", "arquebuses", "handCannons"];

// fleets of the country at sea with nothing to do — its port taken from under them (RULES.md §7) — make for a port of its
// own: in their zone if it has one, else they sail to the first neighbouring zone that does (and enter port on a later think).
// At sea they cost crew and count on the navy cap for nothing.
export function fleetsHome(game, code, keep = new Set()) {
    const st = game.state, out = [], zones = game.map.zones;
    const ownPort = (z) => (zones.get(z)?.ports ?? []).filter((p) => st.settlements[p]?.owner === code).sort((a, b) => a - b)[0];
    for (const f of Object.values(st.fleets)) {
        if (f.owner !== code || f.port || f.moving || f.order || keep.has(f.id)) continue;      // (keep: the navy's, navy.js)
        const port = ownPort(f.zone);
        if (port !== undefined) { out.push({ type: "sail", country: code, fleet: f.id, port }); continue; }
        const next = [...zones.get(f.zone).next].sort().find((z) => ownPort(z) !== undefined);
        if (next) out.push({ type: "sail", country: code, fleet: f.id, zone: next });
    }
    return out;
}

export function forceOrders(game, code, fl, ctx) {
    const st = game.state, c = st.countries[code], e = economyOf(game, code), out = [];
    const foes = threatsOf(st, code, game), atWarNow = foes.length > 0;
    const cmd = (type, rest) => out.push({ type, country: code, ...rest });

    // distress: in the red and losing money, soldiers above what the law allows go home (their weapons to the reserve) — as many
    // as stop the loss and pay the debt back within the year, a fifth more for good measure, each saving his upkeep and paying tax
    // again; never more than those above the law — biggest armies first and the least useful men first, never the mercenaries (they
    // are dismissed, not disbanded). (All above the law at once sent an empire's army home for a few months' deficit: the Ottomans
    // after 1465, 26,000 men of 29,000 for $18,000 a year)
    const cap = armyCapOf(st, code), have = armySoldiersOf(st, code);
    if (c.treasury < 0 && e.moneyPerYear < 0 && have > cap) {
        const need = Math.ceil(1.2 * (-e.moneyPerYear - c.treasury) / (SOLDIER_UPKEEP + (c.tax ?? 2)));
        let over = Math.min(Math.floor(have - cap), need);
        for (const a of ownArmies(st, code).sort((x, y) => menOf(y) - menOf(x) || x.id - y.id)) {
            if (over < 1) break;
            if (a.retreating) continue;                    // a retreating army takes no orders
            let free = menOf(a) - a.mercs;
            const men = {};
            for (const w of ["unarmed", "stone", "swords", "pikes", "cavalry", "handCannons", "arquebuses", "muskets"]) {
                const n = Math.min(over, free, w === "pikes" ? Math.max(0, a.men.pikes - a.mercs) : a.men[w]);
                if (n < 1) continue;
                men[w] = n;
                over -= n;
                free -= n;
            }
            if (Object.keys(men).length) cmd("disband", { army: a.id, men });
        }
    }

    // rich and with muskets, it gives up pike and shot for muskets alone: no stronger in battle — a third pikes and the rest muskets
    // ties all muskets, man for man — but no weaker after losses or a split (under a third, the guns lose their +20%) and much
    // the stronger on paper (military power counts pikes ×1.2, muskets ×2: RULES.md §5), which is what neighbours and subjects weigh
    const musketsOnly = c.techs.includes("muskets") && ctx.budget > 3 * 0.3 * e.settlementMoney;
    // the reserve as this think's orders leave it: the soldiers raised take their weapons from it before the arms below are given out
    const stock = { ...c.reserve };

    // soldiers (all the law allows for a war its scenario's events will declare within the year too: util.js, foretold)
    const readying = Boolean(ctx.foretold?.target && ctx.foretold.gather);
    const wantShare = atWarNow || readying || threatRatio(game, code) > 1 ? 1 : 0.6 + 0.2 * fl.aggression;
    let lots = Math.floor((wantShare * cap - have) / 1000);
    lots = Math.max(0, Math.min(lots, 3, Math.floor(e.civilians / 1000)));
    const affords = (n) => e.moneyPerYear - n * SOLDIER_UPKEEP >= (atWarNow ? -0.2 : 0) * e.settlementMoney;
    while (lots > 0 && !affords(1000 * lots)) lots--;
    // by the hundred, once there is room for fewer than 1000 more (RULES.md §8): the last of what the law allows is raised too
    let hundreds = 0;
    if (!lots && e.raiseRoom < 1000) {
        hundreds = Math.max(0, Math.min(9, Math.floor(Math.min(wantShare * cap - have, e.raiseRoom) / 100)));
        while (hundreds > 0 && !affords(100 * hundreds)) hundreds--;
    }
    const raising = lots * 1000 || hundreds * 100;
    if (raising > 0) {
        // where: the capital (twice as quick), then the town its armies gather at, then the largest — each training at most a
        // tenth of its people at once (RULES.md §8), so a large levy is spread over several of them, by the thousand where a
        // settlement has room for it, by the hundred where it has less
        const own = ownSettlements(st, code).filter((s) => s.cores.includes(code));
        const capital = own.find((s) => s.id === c.capital), staging = stagingSettlement(game, code);
        const sites = [capital, staging && own.includes(staging) ? staging : null, ...own.sort((a, b) => b.pop - a.pop || a.id - b.id)]
            .filter((s, i, all) => s && all.indexOf(s) === i);
        // raised armed (RULES.md §8): pikes while they are under a third of the armed men, else the best shot it has — the
        // weapons from the reserve, the lots missing bought now — or unarmed, to be armed later, if the money is not there
        let pikesNow = 0, armedNow = 0;
        for (const a of ownArmies(st, code)) { pikesNow += a.men.pikes; armedNow += menOf(a) - a.men.unarmed; }
        const best = SHOT.find((w) => c.techs.includes(w));
        // (a people without steel has no pikes yet: RULES.md §5, Arms — its men take swords)
        const pike = c.techs.includes("pikes") ? "pikes" : best ?? (c.techs.includes("swords") ? "swords" : "stone");
        const weapon = musketsOnly ? "muskets" : !best || pikesNow < (armedNow + raising) / 3 ? pike : best;
        let left = raising, reserve = c.reserve[weapon];
        for (const site of sites) {
            if (left < 100) break;
            const room = trainingRoom(st, code, site);
            const n = room >= 1000 && left >= 1000 ? 1000 * Math.floor(Math.min(left, room) / 1000)
                : room < 1000 || e.raiseRoom < 1000 ? 100 * Math.min(9, Math.floor(Math.min(left, room) / 100)) : 0;
            if (n < 100) continue;
            // what the reserve lacks is bought by the lot of 1000, or raising by the hundred, by the hundred at a tenth of the price
            const byLots = n >= 1000, lot = byLots ? 1000 : 100, bought = Math.ceil(Math.max(0, n - reserve) / lot) * lot;
            const cost = bought * WEAPON_PRICE[weapon] / 1000, armed = cost <= ctx.budget - 0.3 * e.settlementMoney;
            cmd("raise", { settlement: site.id, kind: "soldiers", ...(byLots ? { lots: n / 1000 } : { hundreds: n / 100 }), ...(armed ? { weapon } : {}) });
            if (armed) { ctx.budget -= cost; reserve += bought - n; stock[weapon] = reserve; }      // (the next site's weapons: what is left of the reserve)
            left -= n;
        }
    }

    // arms: the unarmed first, then old swords if there is money to spare, and old guns — hand cannons and arquebuses — given the
    // best gun researched (researching a gun arms nobody: RULES.md §4); pikes stay, for pike and shot — but for muskets alone
    // (musketsOnly), when the money is there for every pikeman of an army at once
    const rich = ctx.budget > 3 * 0.3 * e.settlementMoney;
    const shot = SHOT.find((w) => c.techs.includes(w));
    const jobs = [];
    let pikes = 0, armed = 0;
    for (const a of ownArmies(st, code)) { pikes += a.men.pikes; armed += menOf(a) - a.men.unarmed; }
    const want = (n) => {
        // a people without steel has no pikes (RULES.md §5, Arms): shot if it has it, else swords
        if (!c.techs.includes("pikes")) return { [shot ?? (c.techs.includes("swords") ? "swords" : "stone")]: n };
        // pikes up to a third of the armed, then shot (or pikes if there is none)
        const toPikes = musketsOnly ? 0 : shot ? Math.max(0, Math.min(n, Math.ceil((armed + n) / 3) - pikes)) : n;
        pikes += toPikes;
        armed += n;
        return shot ? { pikes: toPikes, [shot]: n - toPikes } : { pikes: n };
    };
    const demand = {}, pikemen = [];
    for (const a of ownArmies(st, code).sort((x, y) => x.id - y.id)) {
        if (a.retreating) continue;                       // a retreating army takes no orders
        // stone too, once steel brings swords and pikes (RULES.md §5, Arms): re-armed like the unarmed
        for (const from of [...(rich ? ["unarmed", "swords"] : ["unarmed"]), ...(c.techs.includes("pikes") ? ["stone"] : [])]) {
            const n = Math.min(a.men[from], from === "swords" ? 1500 : a.men[from]);
            if (n < 1 || (from === "swords" && !shot)) continue;
            for (const [to, k] of Object.entries(want(n))) {
                if (k < 1) continue;
                jobs.push({ army: a.id, from, to, n: k });
                demand[to] = (demand[to] ?? 0) + k;
            }
        }
        // guns for guns, so the share of pikes stays as it is — the worst first, which gain the most; up to 1500 an army a think
        for (const from of rich && shot ? SHOT.slice(SHOT.indexOf(shot) + 1).reverse() : []) {
            const n = Math.min(a.men[from], 1500);
            if (n < 1) continue;
            jobs.push({ army: a.id, from, to: shot, n });
            demand[shot] = (demand[shot] ?? 0) + n;
        }
        // an army's pikes all at once or not at all: some of them only would leave it under a third, its guns without their +20%
        if (rich && musketsOnly && a.men.pikes >= 1) {
            pikemen.push({ army: a.id, from: "pikes", to: "muskets", n: a.men.pikes, whole: true });
            demand.muskets = (demand.muskets ?? 0) + a.men.pikes;
        }
    }
    jobs.push(...pikemen);                                // last: what is left of the muskets once the rest are armed
    const bought = {};
    for (const [w, need] of Object.entries(demand)) {
        const short = Math.max(0, need - stock[w]);
        let lotsNeeded = Math.ceil(short / 1000);
        const price = WEAPON_PRICE[w];
        while (lotsNeeded > 0 && lotsNeeded * price > ctx.budget) lotsNeeded--;
        if (lotsNeeded > 0) { cmd("buyWeapons", { weapon: w, lots: lotsNeeded }); ctx.budget -= lotsNeeded * price; }
        bought[w] = stock[w] + lotsNeeded * 1000;
    }
    for (const j of jobs) {
        if (j.whole && (bought[j.to] ?? 0) < j.n) continue;
        const n = Math.min(j.n, Math.floor(bought[j.to] ?? 0));
        if (n < 1) continue;
        bought[j.to] -= n;
        cmd("equip", { army: j.army, from: j.from, to: j.to, n });
    }

    // cannons, in a war with a real country (or one foretold within the year): 100 × x once its law allows 2,000 soldiers, a hundred more for every 4,000, up to
    // three hundreds — each
    // hundred shortens a siege by a fifth and takes 0.3 off the walls in a storm (RULES.md §6). Bought into the reserve a
    // hundred at a time; the main host takes them on (war.js, siege guns).
    // (only once it has them: a people without them — the Aztecs, the Inca — learns them first, RULES.md §5, Arms)
    if (c.techs.includes("cannons") && (readying || foes.some((f) => !st.countries[f].rebel))) {
        const lots = Math.max(1, Math.round(game.map.x)), step = 100 * lots, want = cap < 2000 ? 0 : step * Math.min(3, Math.max(1, Math.floor(cap / 4000)));
        const held = c.reserve.cannons + ownArmies(st, code).reduce((n, a) => n + a.cannons, 0);
        const price = CANNON_PRICE * lots;
        if (held < want && ctx.budget >= price + 0.3 * e.settlementMoney) {
            cmd("buyWeapons", { weapon: "cannons", lots });
            ctx.budget -= price;
        }
    }

    // mercenaries — they come on top of the army cap — in a war, as many as the money allows: more when it is going badly, and
    // all of them sent home in peace. A war being prepared (ctx.plan) counts as one already, against its target, once its hosts have
    // gathered (util.js, gathered: it is declared then): they come in a month, so those hired now are there for its first battles, and
    // are not sent home meanwhile — not paid through the months its hosts march to where they gather — and so does a war its
    // scenario's events will declare, in its last months (util.js, foretold: MERCENARY_LEAD)
    const plan = (ctx.plan && gathered(game, code, ctx.plan.target) ? ctx.plan : null) ?? (ctx.foretold?.hire ? { target: ctx.foretold.target } : null);
    const preparing = Boolean(plan && st.countries[plan.target]);
    const mine = Math.max(1, militaryPowerOf(st, code));
    const strongest = Math.max(0, ...foes.filter((f) => !st.countries[f].rebel).map((f) => militaryPowerOf(st, f)), ...(preparing ? [militaryPowerOf(st, plan.target)] : []));
    const hired = mercenariesOf(st, code) + c.hires.reduce((n, h) => n + h.n, 0);
    const mercCap = mercenaryCapOf(game, code);                   // the army cap — and the Emperor's share of the members'
    // (no company serves a people without steel: RULES.md §5, Arms)
    if ((atWarNow || preparing) && hired + 1000 <= mercCap && e.moneyPerYear > 2 * MERCENARY_UPKEEP * 1000 && !lackedArms(st, code).includes("steel")) {              // 1000 more cost 15 a year each: income must cover it twice over
        const rich = ctx.budget >= 3 * MERCENARY_PRICE, badly = strongest > 1.2 * mine && ctx.budget >= MERCENARY_PRICE;
        // preparing, where the war will be: a core town of ours on the target's border, the largest; else the staging settlement
        const border = preparing ? ownSettlements(st, code).filter((s) => s.cores.includes(code) && game.map.adj.get(String(s.id)).some((e) => st.settlements[game.map.nodes.get(e.to)?.land]?.owner === plan.target))
            .sort((a, b) => b.pop - a.pop || a.id - b.id)[0] : null;
        const site = border ?? stagingSettlement(game, code);
        if ((rich || badly) && site && site.cores.includes(code)) {
            // no more than the world has for hire (what this tick's other hirers have not taken: index.js, market) and the town has room for
            const market = ctx.market ?? { left: st.mercenaries };
            const lotsToHire = Math.min(rich ? 2 : 1, Math.floor((mercCap - hired) / 1000), Math.floor(ctx.budget / MERCENARY_PRICE), Math.floor(market.left / 1000), Math.floor(hireRoom(game, code, site) / 1000));
            if (lotsToHire > 0) { cmd("hireMercenaries", { settlement: site.id, lots: lotsToHire }); ctx.budget -= lotsToHire * MERCENARY_PRICE; market.left -= lotsToHire * 1000; }
        }
    } else if (!atWarNow && !preparing) {
        for (const a of ownArmies(st, code)) if (a.mercs > 0 && a.at && armiesAt(st, a.at).includes(a)) cmd("dismissMercenaries", { army: a.id, n: a.mercs });
    }

    // sharpshooters at the passes of its land that face another country, while its law has room for them
    if (c.techs.includes("sharpshooters")) {
        let room = armyCapOf(st, code) - armySoldiersOf(st, code) - raising;          // what this think raises takes room too
        const most = SHARPSHOOTERS_PER_PASS * game.map.x;
        for (const [key, node] of game.map.nodes) {
            if (node.kind !== "pass" || st.settlements[node.land].owner !== code || room < 100) continue;
            if (!game.map.adj.get(key).some((e) => game.map.nodes.get(e.to).kind === "pass" || st.settlements[game.map.nodes.get(e.to).land].owner !== code)) continue;
            const held = st.posts[key]?.n ?? 0, n = Math.min(most - held, room, Math.floor(ctx.budget / SHARPSHOOTER_PRICE) * 100, 500);
            const lotsOf = Math.floor(n / 100);
            if (lotsOf < 1) continue;
            cmd("buySharpshooters", { pass: key, lots: lotsOf });
            ctx.budget -= lotsOf * SHARPSHOOTER_PRICE;
            room -= lotsOf * 100;
        }
    }

    // people: what is left of a hoard buys population, which pays tax, feeds the army cap and counts in the score
    const reserve = 0.3 * e.settlementMoney;
    // (as many as its settlements have room for: RULES.md §3, a town to 20,000 at most, a city to 40,000)
    const peopleLots = Math.min(3, Math.floor((ctx.budget - 4 * reserve) / PEOPLE_PRICE), Math.floor(peopleRoom(game, code) / 1000));
    if (peopleLots > 0 && c.treasury > 0 && !lackedArms(st, code).includes("steel")) { cmd("buyPeople", { lots: peopleLots }); ctx.budget -= peopleLots * PEOPLE_PRICE; }
    return out;
}

// Armies idle in an inland settlement of the country (util.js, inland: no route from it leads to anyone else's land) march to
// its staging settlement, where they are of use; then, wherever more than MAX_AT_ONCE of the country's idle armies stand in
// one of its own settlements, the smallest are merged into
// the largest until MAX_AT_ONCE are left: a garrison, a host and a raiding party, not a dozen bands. Only armies standing still,
// on the same side of the walls, and given no other order this think (`busy`: their ids) — a merge after a move is refused.
export const MAX_AT_ONCE = 3;
export function tidyOrders(game, code, busy = new Set()) {
    const st = game.state, out = [], places = new Map(), staging = stagingSettlement(game, code);
    // (each town's garrison — its lowest-numbered army — stays, inland or not: the others there go to the staging settlement)
    const garrison = garrisons(st, code);
    for (const a of ownArmies(st, code)) {
        if (!a.at || a.retreating || a.march || a.path.length || busy.has(a.id) || st.settlements[a.at]?.owner !== code) continue;
        const s = st.settlements[a.at];
        if (staging && String(staging.id) !== a.at && !s.siege && !a.relief && inland(game, code, s) && garrison.get(a.at) !== a && routeFor(game, a, String(staging.id))) {
            out.push({ type: "move", country: code, army: a.id, to: String(staging.id), storm: false });
            continue;
        }
        const key = `${a.at}|${a.relief ? 1 : 0}`;
        if (!places.has(key)) places.set(key, []);
        places.get(key).push(a);
    }
    for (const [, armies] of [...places].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
        if (armies.length <= MAX_AT_ONCE) continue;
        armies.sort((x, y) => menOf(y) + y.cannons - (menOf(x) + x.cannons) || x.id - y.id);       // the largest first
        const into = armies[0];
        for (const a of armies.slice(MAX_AT_ONCE).reverse()) out.push({ type: "merge", country: code, army: a.id, into: into.id });
    }
    return out;
}
