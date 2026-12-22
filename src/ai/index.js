// The computer players (docs/design.md, "The computer players"): one AI for every country that has no person, run inline in
// the game's worker. It reads the state and gives commands like a human would, three ways at three speeds:
//   strategy    every 15 days, on a day of the country's own, the large spread apart (util.js, thinksOn): the economy, forces,
//               diplomacy and war;
//   operations  the same think moves armies — musters, marches, sieges;
//   reflexes    the tick after an event that touches a country (a siege begun, a war declared) it looks at its war again,
//               and the tick after a think that split or equipped anything, so what needed an army's new id can follow.
// Its dice are its own (util.js) and it keeps only what a restart may forget: wars it is preparing and when it last asked a
// human something. `orders` returns what to apply at the start of the next tick, as { country, source, cmd }.
import { economyOf, isGermanState, isVassal, withMemo } from "../engine/index.js";
import { caretakerOrders, answerOffers } from "./caretaker.js";
import { diplomacyOrders } from "./diplomacy.js";
import { economyOrders } from "./economy.js";
import { forceOrders, tidyOrders } from "./forces.js";
import { navyOrders } from "./navy.js";
import { levelOf } from "./levels.js";
import { crossingOf, marchVoyageZones, voyageZonesOf, endgame, flavorOf, foretold, lateAggression, looksOn, racing, reserveOf, standings, thinksOn, threatsOf } from "./util.js";
import { scores } from "../engine/index.js";

// the first by settlements, ahead of the second by less than a quarter: it holds what it has in the endgame; a bigger lead it
// presses home, racing on
function holdsSmallLead(game, code) {
    const order = standings(game);
    if (order[0] !== code) return false;
    const table = scores(game.state), second = order[1] ? table[order[1]].settlements : 0;
    return table[code].settlements < 1.25 * second;
}
import { lastSorties, warOrders } from "./war.js";

// how the war layer readies for what the events foretell (util.js, foretold): a war within the year as one it plans — its hosts mustered
// and gathered; men alone, at peace and planning nothing, only the hosts it has gathered where they will be raised
function readies(coming, prepare, atWarNow) {
    if (prepare || (coming?.target && coming.gather)) return { prepare: true, muster: true };
    if (coming?.at != null && !coming.target && !atWarNow) return { prepare: true, muster: false };
    return { prepare: false, muster: true };
}

// what, from a day's events, a country should look at again at once
function touched(game, events) {
    const st = game.state, out = new Set();
    for (const e of events) {
        if (e.type === "siegeStart") { out.add(st.settlements[e.settlement]?.owner); out.add(e.by); }
        else if (e.type === "war") { out.add(e.country); out.add(e.target); }
        else if (e.type === "joins") out.add(e.country);
        else if (e.type === "battle") for (const c of [...(e.a?.countries ?? []), ...(e.b?.countries ?? [])]) out.add(c);
    }
    return out;
}

// `profile` (tools/simulate.js --slow): { now, record } — a clock, passed in so that nothing here reads one, and what each country
// cost on a day, by part. It changes no order.
// `level`: how strong the computer players are (levels.js), "normal" if not given; `empireLevel`: the German states', if not the game's
export function createAI({ seed, humans = [], profile = null, level = "normal", empireLevel = null }) {
    const strength = levelOf(level), empireStrength = empireLevel ? levelOf(empireLevel) : null;
    let parts = null;
    // the mercenaries for hire in the world, less what the countries thinking earlier in this tick have hired (forces.js, war.js)
    let market = null;
    const lap = (name, f) => {
        if (!profile) return f();
        const t0 = profile.now(), out = f();
        parts[name] = (parts[name] ?? 0) + profile.now() - t0;
        return out;
    };
    const memory = { plans: new Map(), asked: new Map() }, caretaken = new Map(), again = new Set(), flavors = new Map();
    // a country's character: the scenario's for it, varied by the seed (characters.js) — and its level, which every layer may read: the
    // Empire's members', if the game gives them one, else the game's (levels.js), worked out each time, as membership changes
    // (rebels risen as a state — a peasant republic, a league of the faithful — hold what they took: defenders; those a scenario's event
    // names, Li Zicheng's Shun, are played as any country)
    const risenCharacter = (game, code) => {
        const c = game.state.countries[code];
        return c?.risen && !(game.map.scenario.events ?? []).some((e) => e.as === c.name) ? "defender" : null;
    };
    const character = (game, code) => {
        if (!flavors.has(code)) flavors.set(code, flavorOf(seed, code, game.map.scenario.countries.find((c) => c.code === code)?.character ?? risenCharacter(game, code)));
        return flavors.get(code);
    };
    const flavor = (game, code) => {
        const base = character(game, code), level = empireStrength && isGermanState(game, code) ? empireStrength : strength;
        // the hard level grows bolder with the age (util.js, lateAggression); normal adds nothing
        const late = lateAggression(game, level);
        return { ...base, level, ...(late ? { aggression: Math.min(1, base.aggression + late) } : {}) };
    };

    // the country thinks in full: forces first, then the economy with what is left, then diplomacy and the war it leads to
    function think(game, code) {
        const st = game.state, c = st.countries[code], e = economyOf(game, code);
        // a front-runner plays to win: hungrier (aggression +0.3: wars sooner, two at once if warlike, fewer pacts, more warmonger
        // borne) and asking more towns in a peace (util.js, racing)
        // in the endgame the first holds what it has: careful (aggression -0.3, wars only at overwhelming odds), walls on its
        // borders, its men at home, a plain peace as soon as it is even (util.js, endgame)
        const base = flavor(game, code);
        const fl = endgame(game) && holdsSmallLead(game, code) ? { ...base, aggression: Math.max(0, base.aggression - 0.3), defending: true }
            : racing(game, code) ? { ...base, aggression: Math.min(1, base.aggression + 0.3), racing: true } : base;
        const atWarNow = threatsOf(st, code, game).length > 0;
        // `plan`: the war it is preparing, if any (diplomacy.js) — its forces arm for it before it is declared; `foretold`: a war or men its
        // scenario's events foretell it (util.js), which every layer readies for
        const coming = foretold(game, code);
        const ctx = { budget: c.treasury - (atWarNow ? 0.1 : 1) * reserveOf(e), asked: memory.asked, plan: memory.plans.get(code) ?? null, foretold: coming, market }, start = ctx.budget;
        ctx.start = start;                                 // what was there to spend, so the economy knows what is left (the bank)
        const out = [...lap("offers", () => answerOffers(game, code)), ...lap("forces", () => forceOrders(game, code, fl, ctx)), ...lap("economy", () => economyOrders(game, code, fl, ctx))];
        // money offered for peace is what the treasury will hold once this think's spending is applied before it
        const cash = c.treasury - (start - ctx.budget);
        const { orders, prepare } = isVassal(st, code) && !atWarNow ? { orders: [], prepare: false } : lap("diplomacy", () => diplomacyOrders(game, code, fl, memory, cash));
        // armies this think's orders change already (men disbanded, mercenaries dismissed, weapons changed) are not split by the
        // muster: its numbers would be the ones from before — it splits them on the next think
        const thinned = new Set(out.filter((o) => ["disband", "dismissMercenaries", "equip"].includes(o.type)).map((o) => o.army));
        // the war's mercenaries for a threatened town come out of what is left, after this think's own hiring
        const hires = out.filter((o) => o.type === "hireMercenaries"), hired = hires.reduce((n, o) => n + o.lots * 1000, 0);
        const hiredAt = new Map();
        for (const o of hires) hiredAt.set(o.settlement, (hiredAt.get(o.settlement) ?? 0) + o.lots * 1000);
        // (a foretold war musters as a planned one; men foretold alone move what hosts there are where they will be raised, mustering none;
        // a planned war's hosts gather at its town nearest the target: util.js, stagingSettlement)
        const war = lap("war", () => warOrders(game, code, fl, { ...readies(coming, prepare, atWarNow), toward: memory.plans.get(code)?.target ?? null, thinned, cash, hired, hiredAt, market }));
        // a move that cannot set out, its crossing short of ships: the navy sends them there (navy.js), and the move waits for them
        // (ordersNow drops it till then: util.js, crossingOf)
        ctx.crossings = [...new Set(war.map((o) => crossingOf(game, o)).filter((e) => e?.why === "too few ships").map((e) => e.zone))].sort();
        out.push(...orders, ...war);
        // armies piled up in a settlement, merged — those this think left alone (forces.js, tidyOrders); before the navy, which gives no
        // army an order, so that the ships their way home needs are kept too
        const busy = new Set(out.filter((o) => o.army !== undefined).flatMap((o) => [o.army, o.into]).filter((x) => x !== undefined));
        const tidy = lap("tidy", () => tidyOrders(game, code, busy));
        // and the zones the moves' voyages board and land in, where the navy keeps the ships they need (util.js, voyageZonesOf)
        ctx.voyages = [...new Set([...[...war, ...tidy].flatMap((o) => voyageZonesOf(game, o)), ...marchVoyageZones(game, code)])].sort();
        out.push(...tidy, ...lap("navy", () => navyOrders(game, code, ctx)));
        if (out.some((o) => ["split", "merge", "equip", "raise"].includes(o.type))) again.add(code);
        return out;
    }

    return {
        // `mode` null gives the country back to its player; "caretaker" looks after it; "full" plays it as a computer country
        setCaretaker(country, mode) {
            if (mode) caretaken.set(country, mode);
            else caretaken.delete(country);
        },

        // the orders for the end of `game.day`; `events` are the events of the day just advanced
        // — all of it with the engine's memory on (memo.js): the state stands still while they think
        orders(game, events = []) { return withMemo(() => this.ordersNow(game, events)); },
        ordersNow(game, events) {
            const st = game.state, out = [], wake = touched(game, events), followUp = new Set(again);
            market = { left: st.mercenaries };
            again.clear();
            const landed = new Set(Object.values(st.settlements).map((s) => s.owner));
            for (const code of Object.keys(st.countries).sort()) {
                if (st.countries[code].rebel || !landed.has(code)) continue;       // peasants, and countries with no land left, play no more
                // (a person's: one it was told of — or told to leave alone: tools/strength.js — unless the person left it, or one the
                // state says a person leads now: lead.js, state.js handOver)
                const human = st.humans.includes(code) || (humans.includes(code) && !st.memory.left?.includes(code)), mode = human ? caretaken.get(code) : "full";
                if (!mode) continue;
                const source = human ? "caretaker" : "computer";
                // never a move it would be refused at once — a crossing without the ships: asked again at every think (TODO.md #57)
                const give = (cmds) => { for (const cmd of cmds) if (!crossingOf(game, cmd)) out.push({ country: code, source, cmd }); };
                const before = out.length, t0 = profile ? profile.now() : 0;
                let why = null;
                parts = {};
                if (thinksOn(code, st.day, game.map.scenario)) { why = "think"; give(mode === "caretaker" ? caretakerOrders(game, code, flavor(game, code)) : think(game, code)); }
                else if (wake.has(code) || followUp.has(code) || (looksOn(code, st.day, game.map.scenario) && threatsOf(st, code, game).length)) {
                    why = wake.has(code) ? "woken" : followUp.has(code) ? "follow-up" : "look";
                    give(mode === "caretaker" ? caretakerOrders(game, code, flavor(game, code)) : lap("war", () => warOrders(game, code, flavor(game, code), { muster: false, prepare: memory.plans.has(code) || readies(foretold(game, code), false, true).prepare, toward: memory.plans.get(code)?.target ?? null, market })));
                }
                // every day, whether it thinks or not: a besieged town of its about to fall makes a last sortie (war.js, lastSorties)
                const last = [];
                lap("sorties", () => lastSorties(game, code, last));
                give(last.filter((o) => !out.slice(before).some((x) => x.cmd.army === o.army)));
                if (profile) profile.record({ code, why, ms: profile.now() - t0, parts });
            }
            return out;
        },
    };
}
