// The computer player's navy (docs/design.md, "The computer players"). In a war with a real country:
//   straits    10 ships of a country in the sea zone of a strait let its armies cross it (RULES.md §8): for every strait
//              between its land and the enemy's it gets that many there — the smallest fleet of its own that will do, split
//              off a bigger one if need be, sailing a zone at a time; else cogs bought in a port it holds there. But never a
//              squadron weaker than the enemy's ships in that zone and the zones next to it: then the whole fleet goes, if it is a
//              match, or it stays together;
//              And where an army of its own waits to cross, its way starting across a strait or sea lane short of ships — between two
//              of its own settlements too, one cut off by land — that zone is wanted as well (ctx.crossings, from the war's moves:
//              index.js; TODO.md #57);
//   landings   so do 10 ships at each end of a sea lane (RULES.md §8): when no enemy at all is in reach by land or strait — no
//              land front to hold — the two zones of the shortest way by sea from a port of its own to the nearest enemy's are
//              held with the ships it has, never with ships bought for it, and its armies, finding the way open, sail (war.js
//              needs nothing more). A country with a front next door keeps its money and its fleet for that (TODO.md #25:
//              Prussia, buying cogs to land across the Baltic, lost its land war at home);
//              across the open ocean (RULES.md §8) both ends need carracks or better: a fleet with no cogs sails over, never the
//              home end's last ten, and carracks are bought at home for what it lacks — the one landing it buys ships for;
//   at sea     where its side is clearly the stronger (1.3 times the enemy's ships in the zone, in port or at sea) a fleet puts
//              out: it blockades the richest enemy port in the zone (halving its money, RULES.md §7), or, every port there
//              blockaded already, patrols, to fall on whatever comes out; outmatched, or with nothing left to do, it goes back
//              to port (forces.js, fleetsHome, takes home any fleet with nothing to do);
//   spices     at war with the holder of a spice port (RULES.md §6, Spices) — one it sails for the Indies to take: util.js,
//              spicePortsFor — it sends its strongest fleet there that is free and half again the holder's ships in that zone, a zone at a
//              time, to blockade the port and take its money; once there, the port comes first among the ports it blockades;
//   posts      where it wants a trading post (util.js, postWanted) and could pay for it, a fleet of as many ships as the post needs
//              there (trade.js, postShipsError) sails to the port's zone, a zone at a think, and stays — diplomacy.js asks once it is there;
//   ships      against an enemy with more ships than its own where it holds a port, it builds the best kind it has, and only
//              then researches carracks, galleons and men-of-war (navalNeed, economy.js; a country with a port researches them too
//              once its guns are all in hand, economy.js, nextTech) — otherwise cogs only. A country under a sea
//              ban (its scenario's Sea bans: the Ming's haijin until 1567) buys none, and sails what it has.
// Fleets of its own idle at the same place are merged. Fleets in port cannot be fought (RULES.md §7): there is nothing to hunt.
import { CREW_PER_SHIP as CREW, SEA_ZONES_MAX, SHIPS, SHIP_POWER, SHIP_PRICE } from "../engine/costs.js";
import { economyOf, fleetPower, mayEnter, shipCount, shipsIn, withinDemandReach } from "../engine/index.js";
import { maySail, seaDepth } from "../engine/map.js";
import { farOk } from "../engine/naval.js";
import { fleetsHome } from "./forces.js";
import { ownSite, postWanted, seaBanned, siteWanted, spiceFirst, spicePortsFor, threatsOf } from "./util.js";
import { colonyPrice } from "../engine/colony.js";
import { postPrice } from "../engine/trade.js";

// the next zone on the shortest way from `from` to `to` across the sea zones its ships may enter (never the open ocean while it is closed
// to them: engine naval.js, mayEnter), or null (first by id among equals)
function hop(zones, from, to, may = () => true) {
    if (from === to) return null;
    const back = new Map([[from, null]]), queue = [from];
    while (queue.length) {
        const z = queue.shift();
        for (const n of [...zones.get(z).next].sort()) {
            if (back.has(n) || !may(n)) continue;
            back.set(n, z);
            if (n === to) { let k = n; while (back.get(k) !== from) k = back.get(k); return k; }
            queue.push(n);
        }
    }
    return null;
}

const realFoes = (game, code) => threatsOf(game.state, code, game).filter((c) => !game.state.countries[c].rebel);
const powerIn = (st, owners, zone) => Object.values(st.fleets).filter((f) => owners.includes(f.owner) && f.zone === zone && !f.moving).reduce((n, f) => n + fleetPower(f), 0);
const portsOf = (game, code) => Object.values(game.state.settlements).filter((s) => s.owner === code && game.map.nodes.get(String(s.id)).port);

// does the country face, at war, a fleet stronger than its own in a zone where it holds a port? Then it builds and researches
// warships better than cogs
export function navalNeed(game, code) {
    const st = game.state, foes = realFoes(game, code);
    if (!foes.length) return false;
    return portsOf(game, code).some((s) => {
        const z = game.map.nodes.get(String(s.id)).zone;
        return powerIn(st, foes, z) > powerIn(st, [code], z);
    });
}

// the two zones to hold for a landing (RULES.md §8, Sea lanes): when no enemy borders it or its subjects by land or strait, the
// fewest zones from one of its ports' zones to one of the nearest enemy's, at most SEA_ZONES_MAX (beyond the open ocean, as many
// again: engine map.js, seaDepth) — the zone it sets out from and the zone it lands in (one, if the same), and whether the way
// crosses the ocean (`deep`: carracks and better at both ends). None with a land front, or with no enemy in reach by sea
function landingZones(game, code, foes) {
    if (foes.some((foe) => withinDemandReach(game, code, foe))) return { zones: [], deep: false };
    const zonesOf = (c) => new Set(portsOf(game, c).map((s) => game.map.nodes.get(String(s.id)).zone).filter(Boolean));
    const ours = [...zonesOf(code)].sort();
    let best = null;
    // a foe with no port of its own — an inland empire across the ocean — is landed on through a port of ours on its land (taken
    // before), from which the army marches (war.js)
    const reachesFoe = (foe) => (s) => { const seen = new Set([String(s.id)]), queue = [String(s.id)];
        while (queue.length) for (const e of game.map.adj.get(queue.shift()) ?? []) {
            const n = game.map.nodes.get(e.to), owner = n.kind === "settlement" ? game.state.settlements[n.id]?.owner ?? null : null;
            if (owner === foe) return true;
            if (!seen.has(e.to) && (owner === code || n.kind === "pass")) { seen.add(e.to); queue.push(e.to); }
        }
        return false; };
    for (const foe of [...foes].sort()) {
        if (withinDemandReach(game, code, foe)) continue;
        let theirs = zonesOf(foe);
        if (!theirs.size && game.map.scenario.seaZones.some((z) => z.ocean)) theirs = new Set(portsOf(game, code).filter(reachesFoe(foe)).map((s) => game.map.nodes.get(String(s.id)).zone).filter(Boolean));
        for (const from of ours) {
            // a ring of [zone, depth, across the ocean]; a zone seen again only at a lower depth (off the ocean: never)
            const seen = new Map([[from, 1]]), map = game.map;
            for (let ring = [[from, 1, false]], d = 1; ring.length; d++) {
                const hit = ring.filter(([z]) => theirs.has(z)).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))[0];
                if (hit !== undefined) { if (!best || d < best.d) best = { d, zones: [from, hit[0]], deep: hit[2] }; break; }
                // (further than SEA_ZONES_MAX zones only with carracks researched, and then carracks at both ends, as across the ocean:
                // naval.js, farOk)
                ring = ring.flatMap(([z, depth, over]) => (map.sea.next.get(z) ?? []).filter((y) => maySail(map, y, depth))
                    .map((y) => [y, seaDepth(map, y, depth), over || Boolean(map.zones.get(y)?.ocean) || seaDepth(map, y, depth) > SEA_ZONES_MAX]))
                    .filter(([y, depth]) => mayEnter(game, code, y) && farOk(game, code, depth) && !(seen.get(y) <= depth) && seen.set(y, depth));
            }
        }
    }
    return best ? { zones: [...new Set(best.zones)], deep: best.deep } : { zones: [], deep: false };
}

// how many zones apart two zones are by the ways a fleet may sail (`ok`), up to NEAR_ZONES + 1 (further is "too far")
const NEAR_ZONES = 2;
function zonesApart(zones, from, to, ok) {
    if (from === to) return 0;
    const seen = new Set([from]);
    for (let ring = [from], d = 1; ring.length && d <= NEAR_ZONES; d++) {
        const next = [];
        for (const z of ring) for (const y of zones.get(z)?.next ?? []) {
            if (seen.has(y) || !ok(y)) continue;
            if (y === to) return d;
            seen.add(y); next.push(y);
        }
        ring = next;
    }
    return NEAR_ZONES + 1;
}

export function navyOrders(game, code, ctx = { budget: 0 }) {
    const st = game.state, zones = game.map.zones, out = [], keep = new Set();
    const cmd = (type, rest) => out.push({ type, country: code, ...rest });
    const foes = realFoes(game, code);
    // and a war its scenario's events will declare within the year (util.js, foretold): the straits and the landing readied for its
    // target as for an enemy's — the ships there, carracks bought for the ocean — before it is declared (nothing more: no blockade)
    const t = ctx.foretold?.gather ? ctx.foretold.target : null;
    const aims = t && !foes.includes(t) ? [...foes, t] : foes;
    let mine = Object.values(st.fleets).filter((f) => f.owner === code).sort((a, b) => a.id - b.id);
    const ownPort = (z) => (zones.get(z)?.ports ?? []).filter((p) => st.settlements[p]?.owner === code).sort((a, b) => a - b)[0];
    const e = economyOf(game, code), c = st.countries[code];
    // no ship bought under a sea ban (util.js, seaBanned): the money stays for the rest
    const banned = seaBanned(game, code);
    let crewRoom = e.navyCap - e.crewAtSea;                // putting to sea takes crew, within the navy cap
    const putOut = (f) => { const need = shipCount(f) * CREW; if (need > crewRoom) return false; crewRoom -= need; return true; };

    // straits: those between our land and an enemy's, and the ships they need
    const need = game.map.scenario.straitShips;
    const owner = (id) => st.settlements[id]?.owner;
    const straitZones = new Set(!aims.length ? [] : (game.map.scenario.routes ?? []).filter((r) => r.type === "strait" && r.seaZone
        && ((owner(r.from) === code && aims.includes(owner(r.to))) || (owner(r.to) === code && aims.includes(owner(r.from)))))
        .map((r) => r.seaZone).concat(ctx.crossings ?? []));
    const land = aims.length ? landingZones(game, code, aims) : { zones: [], deep: false };
    const wanted = !aims.length ? [] : [...new Set([...straitZones, ...(land.deep ? [] : land.zones)])].sort();
    const mayF = (f) => (z) => mayEnter(game, code, z, f);           // a fleet with cogs keeps off the open ocean
    const short = wanted.some((z) => shipsIn(st, code, z) < need);

    // idle fleets at the same place become one (the lowest-numbered keeps the ships) — but not while a strait is short of
    // ships, when a part split off for it waits a think to sail (it would be merged back before it could)
    const merged = new Set();
    if (!short) for (const f of mine) {
        if (f.moving || f.order || merged.has(f.id)) continue;
        for (const g of mine) {
            if (g === f || g.moving || g.order || merged.has(g.id) || g.zone !== f.zone || g.port !== f.port) continue;
            if (land.deep && (!f.ships.cogs || !g.ships.cogs)) continue;    // carracks kept apart, for the ocean
            cmd("mergeFleet", { fleet: g.id, into: f.id });
            merged.add(g.id);
        }
    }
    mine = mine.filter((f) => !merged.has(f.id));
    // the fleets an army's voyage this think needs, where it boards and lands, stay there (ctx.voyages: util.js, voyageZonesOf) — as
    // many as it needs, the lowest-numbered first: the rest are free to sail on
    for (const z of ctx.voyages ?? []) {
        let held = 0;
        for (const f of mine) if (f.zone === z && !f.moving && held < game.map.scenario.straitShips) { keep.add(f.id); held += shipCount(f); }
    }
    if (!aims.length) return [...out, ...fleetsHome(game, code, keep)];

    // what may fall on a fleet sent to zone z: the enemy's ships in it and in the zones next to it, one hop away — a squadron is not sent
    // where it would be beaten alone (Aragon's tens off Messina and Sardinia, Genoa's forty upon each in turn)
    const danger = (z) => powerIn(st, foes, z) + (game.map.sea.next.get(z) ?? []).reduce((n, y) => n + powerIn(st, foes, y), 0);
    const shipsPower = (ships) => SHIPS.reduce((n, k) => n + (ships[k] ?? 0) * SHIP_POWER[k], 0);
    for (const z of wanted) {
        const have = shipsIn(st, code, z);
        for (const f of mine) if (f.zone === z && !f.moving) keep.add(f.id);               // held there
        if (have >= need) continue;
        const coming = mine.filter((f) => f.moving && f.moving.to === z).reduce((n, f) => n + shipCount(f), 0);
        if (have + coming >= need) { for (const f of mine) if (f.moving) keep.add(f.id); continue; }
        const lack = need - have;
        // (from no further than NEAR_ZONES: a fleet sent from the far side of the world is still on its way at the next think, not counted
        // as coming, and another would be sent after it — TODO.md #105, Castile's carracks piled up in the Indian Ocean for the Irish Sea)
        const able = mine.filter((f) => !f.moving && f.zone !== z && !keep.has(f.id) && shipCount(f) >= lack && hop(zones, f.zone, z, mayF(f)) && zonesApart(zones, f.zone, z, mayF(f)) <= NEAR_ZONES);
        // (a match for what may fall on it there, with ours already in the zone — or not sent at all)
        const ours = powerIn(st, [code], z), threat = danger(z), holds = (p) => p + ours >= threat;
        const fit = able.filter((f) => shipCount(f) < 2 * lack && holds(fleetPower(f))).sort((a, b) => shipCount(a) - shipCount(b) || a.id - b.id)[0];
        const big = able.sort((a, b) => shipCount(b) - shipCount(a) || a.id - b.id)[0];
        if (fit && (!fit.port || putOut(fit))) { cmd("sail", { fleet: fit.id, zone: hop(zones, fit.zone, z, mayF(fit)) }); keep.add(fit.id); continue; }
        if (big && !big.order) {
            // split off what the strait needs, from the weakest ships first: it sails on the next think — where that is a match for
            // the enemy about it; where only the whole fleet is, the whole fleet goes; where not even that, it stays together
            const ships = {};
            let left = lack;
            for (const k of SHIPS) { const n = Math.min(left, big.ships[k]); if (n > 0) { ships[k] = n; left -= n; } }
            // (not all of it: a fleet of just what it needs is not split but goes whole, below — the engine refuses the whole fleet split off)
            if (lack < shipCount(big) && holds(shipsPower(ships))) { cmd("splitFleet", { fleet: big.id, ships }); keep.add(big.id); continue; }
            if (holds(fleetPower(big)) && (!big.port || putOut(big))) { cmd("sail", { fleet: big.id, zone: hop(zones, big.zone, z, mayF(big)) }); keep.add(big.id); continue; }
            keep.add(big.id);
            continue;
        }
        // cogs bought only for a strait: a landing is made with the fleet it has
        const port = ownPort(z), lots = Math.ceil(lack / 10), cost = lots * SHIP_PRICE.cogs;
        if (!banned && port !== undefined && straitZones.has(z) && ctx.budget >= cost + 0.3 * e.settlementMoney) {
            cmd("buyShips", { port, kind: "cogs", lots });
            ctx.budget -= cost;
        }
    }
    // fleets on their way to a zone the straits need, at sea between hops: on to the next
    for (const f of mine) {
        if (f.moving || f.port || f.order || keep.has(f.id)) continue;
        const z = wanted.find((w) => hop(zones, f.zone, w, mayF(f)) && shipsIn(st, code, w) < need && shipCount(f) >= need - shipsIn(st, code, w));
        if (z) { cmd("sail", { fleet: f.id, zone: hop(zones, f.zone, z, mayF(f)) }); keep.add(f.id); }
    }

    // a landing across the open ocean (RULES.md §8): carracks and better at both ends. The far end's sail over, a zone at a time, in a
    // fleet with no cogs — never the home end's last ten; what home lacks, its own ten and ten to send, is bought in a port of its own
    // there, carracks, as the money allows
    if (land.deep) {
        const [home, far] = land.zones, og = (z) => shipsIn(st, code, z, true), deep = (f) => !f.ships.cogs && shipCount(f) >= need;
        for (const f of mine) if (!f.moving && (f.zone === home || f.zone === far) && !f.ships.cogs) keep.add(f.id);
        const under = mine.filter((f) => !f.ships.cogs && f.zone !== home && f.zone !== far && (f.moving || !f.port));   // on the way over
        const across = og(far) + under.reduce((n, f) => n + shipCount(f), 0);
        for (const f of under) {
            if (f.moving) { keep.add(f.id); continue; }
            const next = hop(zones, f.zone, far, mayF(f));
            if (next) { cmd("sail", { fleet: f.id, zone: next }); keep.add(f.id); }
        }
        // carracks bought join the fleet in port, cogs and all: split off what sails the ocean; and from a fleet with more than home
        // needs, the ten to send
        const oceanShips = (f) => Object.fromEntries(SHIPS.filter((k) => k !== "cogs" && f.ships[k] > 0).map((k) => [k, f.ships[k]]));
        const mixed = mine.find((f) => !f.moving && !f.order && f.zone === home && f.ships.cogs && shipCount(f) - f.ships.cogs >= need);
        if (mixed) cmd("splitFleet", { fleet: mixed.id, ships: oceanShips(mixed) });
        else if (across < need) {
            const go = mine.filter((f) => !f.moving && deep(f) && f.zone === home && og(home) - shipCount(f) >= need && hop(zones, f.zone, far, mayF(f)))
                .sort((a, b) => shipCount(a) - shipCount(b) || a.id - b.id)[0];
            const spare = mine.find((f) => !f.moving && !f.order && deep(f) && f.zone === home && shipCount(f) >= 2 * need);
            if (go && (!go.port || putOut(go))) { cmd("sail", { fleet: go.id, zone: hop(zones, go.zone, far, mayF(go)) }); keep.add(go.id); }
            else if (!go && spare) {
                const ships = {};
                let left = need;
                for (const k of ["menOfWar", "galleons", "carracks"]) { const n = Math.min(left, spare.ships[k]); if (n > 0) { ships[k] = n; left -= n; } }
                cmd("splitFleet", { fleet: spare.id, ships });
            }
        }
        const lack = need - og(home) + (across < need ? need : 0), port = ownPort(home), kind = c.techs.includes("carracks") ? "carracks" : null;
        if (!banned && lack > 0 && kind && port !== undefined) {
            const cost = SHIP_PRICE[kind];
            if (ctx.budget >= cost) { cmd("buyShips", { port, kind, lots: 1 }); ctx.budget -= cost; }      // the riches of the Indies: no reserve kept back
        }
    }

    // warships: against more enemy ships than ours where we hold a port, ten of the best kind we have, if the money allows
    const kind = ["menOfWar", "galleons", "carracks", "cogs"].find((k) => c.techs.includes(k));
    for (const s of portsOf(game, code).sort((a, b) => a.id - b.id)) {
        const z = game.map.nodes.get(String(s.id)).zone;
        if (powerIn(st, foes, z) <= powerIn(st, [code], z)) continue;
        if (!banned && ctx.budget >= SHIP_PRICE[kind] + 0.3 * e.settlementMoney) { cmd("buyShips", { port: s.id, kind, lots: 1 }); ctx.budget -= SHIP_PRICE[kind]; }
        break;
    }

    // spices: the richest spice port of an enemy's, where no fleet of ours is yet, the strongest free fleet strong enough sent on its way
    const voyaging = new Set(), spiceIds = new Set(game.map.spice.keys());
    const target = spicePortsFor(game, code).find((p) => foes.includes(p.holder));
    if (target) {
        const zone = game.map.nodes.get(String(target.id)).zone;
        const there = mine.some((f) => f.zone === zone);
        const margin = spiceFirst(game, code) ? 1 : 1.5;
        const free = mine.filter((f) => !keep.has(f.id) && !f.moving && !f.order && f.zone !== zone && fleetPower(f) >= margin * powerIn(st, foes, zone) + 10)
            .sort((a, b) => fleetPower(b) - fleetPower(a) || a.id - b.id);
        // (each think the fleet on its way is the strongest free one again, a zone nearer: it sails on until it is there)
        if (!there && free.length) {
            const f = free[0], next = hop(zones, f.zone, zone, (z) => mayEnter(game, code, z, f));
            if (next) {
                if (f.port && putOut(f)) cmd("sail", { fleet: f.id, zone: f.zone });
                if (!f.port) cmd("sail", { fleet: f.id, zone: next });
                voyaging.add(f.id);
                keep.add(f.id);
            }
        }
    }

    // a trading post: the ships it needs in the port's zone (trade.js, postShipsError), the strongest free fleet big enough sent there
    // — or, wanting none, the colony site it goes to found (util.js, siteWanted): the same fleet, the same way. A site of its own in history
    // (util.js, ownSite) before any post, and the fleet there before the money is: it waits for it
    const own = siteWanted(game, code), first = own && ownSite(game, code, own.id) ? own : null;
    const post = first ? null : postWanted(game, code), site = first ?? (!post || postPrice(game, post.holder, code, post.id) > c.treasury ? own : null);
    const want = first ?? (post && postPrice(game, post.holder, code, post.id) <= c.treasury ? post : site && colonyPrice(st, code) <= c.treasury ? site : null);
    if (want) {
        const zone = game.map.nodes.get(String(want.id)).zone, need = game.map.scenario.straitShips;
        const there = mine.filter((f) => f.zone === zone && !f.moving);
        if (there.reduce((n, f) => n + shipCount(f), 0) >= need) for (const f of there) keep.add(f.id);
        else {
            const f = mine.filter((x) => !keep.has(x.id) && !voyaging.has(x.id) && !x.moving && !x.order && x.zone !== zone && shipCount(x) >= need)
                .sort((a, b) => fleetPower(b) - fleetPower(a) || a.id - b.id)[0];
            const next = f && hop(zones, f.zone, zone, (z) => mayEnter(game, code, z, f));
            if (next) {
                if (f.port && putOut(f)) cmd("sail", { fleet: f.id, zone: f.zone });
                if (!f.port) cmd("sail", { fleet: f.id, zone: next });
                voyaging.add(f.id);
                keep.add(f.id);
            }
        }
    }

    // at sea: blockade, or patrol, where our side is clearly the stronger; back to port where it is not
    const atSea = (f) => !f.port && !f.moving;
    const blockading = new Set(mine.filter((f) => f.order?.type === "blockade").map((f) => f.order.port));
    for (const f of mine) {
        if (f.moving || voyaging.has(f.id)) continue;
        const theirs = powerIn(st, foes, f.zone), ours = powerIn(st, [code], f.zone);
        // (a spice port first: its money is ours while we blockade it)
        const enemyPorts = (zones.get(f.zone)?.ports ?? []).filter((p) => foes.includes(st.settlements[p]?.owner))
            .sort((a, b) => spiceIds.has(b) - spiceIds.has(a) || st.settlements[b].pop - st.settlements[a].pop || a - b);
        const enemyAtSea = Object.values(st.fleets).some((x) => x.zone === f.zone && atSea(x) && foes.includes(x.owner));
        if ((enemyPorts.length || enemyAtSea) && ours >= 1.3 * theirs && ours > 0) {
            if (f.order) { keep.add(f.id); continue; }                       // already at it
            if (f.port && !putOut(f)) continue;
            const port = enemyPorts.find((p) => !blockading.has(p));
            if (f.port) cmd("sail", { fleet: f.id, zone: f.zone });
            if (port !== undefined && !enemyAtSea) { cmd("blockade", { fleet: f.id, port }); blockading.add(port); }
            else cmd("patrol", { fleet: f.id });
            keep.add(f.id);
        } else if (f.order || (atSea(f) && theirs > 0)) {
            const port = ownPort(f.zone);
            if (port !== undefined && port !== f.port) { cmd("sail", { fleet: f.id, port }); keep.add(f.id); }
            else if (f.order) cmd("hold", { fleet: f.id });
        }
    }
    return [...out, ...fleetsHome(game, code, keep)];
}
