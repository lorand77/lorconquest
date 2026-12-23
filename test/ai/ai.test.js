// The computer players (docs/plan.md, milestone 5): what each layer decides on the tiny map, the caretaker's answers, and,
// on the real map, that a game played by computers alone replays from its commands without them, stays sane and
// keeps inside the tick's budget.
import test from "node:test";
import assert from "node:assert/strict";
import docsScenario from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };
import { Game, TECHS, armyCapOf, armyList, armySoldiersOf, atWar, economyOf, replay, scores } from "../../src/engine/index.js";
import { newArmy } from "../../src/engine/state.js";
import { emptyMen } from "../../src/engine/army.js";
import { warKey } from "../../src/engine/state.js";
import { createAI } from "../../src/ai/index.js";
import { answerOffers, callAnswers } from "../../src/ai/caretaker.js";
import { addAgreement } from "../../src/engine/diplomacy.js";
import { bestTarget, diplomacyOrders, protectorateWar, subjectCap } from "../../src/ai/diplomacy.js";
import { CHARACTERS, NOISE } from "../../src/ai/characters.js";
import historical from "../../scenarios/historical-1440/scenario.json" with { type: "json" };
import { economyOrders, lawFor } from "../../src/ai/economy.js";
import { fleetsHome, forceOrders, tidyOrders, MAX_AT_ONCE } from "../../src/ai/forces.js";
import { garrisonFloor, inland, winChance } from "../../src/ai/util.js";
import { garrisonNeed, lastSorties, turnBacks, warOrders } from "../../src/ai/war.js";
import { LOOK_DAYS, THINK_DAYS, dice, flavorOf, hash, looksOn, thinksOn } from "../../src/ai/util.js";
import { isMonthStart } from "../../src/engine/calendar.js";
import { CAPITAL_SOLDIERS } from "../../src/engine/costs.js";
import { check } from "../helpers/invariants.js";
import { giveFleet, refused, setArmy, tinyGame, tinyScenario } from "../helpers/tiny.js";
import { dayOf } from "../../src/engine/calendar.js";
import fs from "node:fs";
import path from "node:path";

const fl = { aggression: 0.5, friendliness: 0.5, builder: 0.5 };

// play `days` days as the worker does: the orders of the last day, then the day, then new orders; returns the refusals
function play(game, ai, days, { onDay } = {}) {
    const refused = [], end = game.day + days;
    let pending = [];
    while (game.day < end && !game.state.winner) {
        const events = [];
        for (const o of pending) {
            const r = game.command({ ...o.cmd, country: o.country });
            if (r.ok) events.push(...r.events);
            else refused.push({ day: game.day, country: o.country, cmd: o.cmd, error: r.error });
        }
        events.push(...game.advance());
        pending = game.state.winner ? [] : ai.orders(game, events);
        onDay?.(game, events);
    }
    return refused;
}

// apply commands in order, as the worker would; all must be accepted
function applyAll(game, orders) {
    for (const o of orders) {
        const r = game.command({ ...(o.cmd ?? o), country: o.country ?? o.cmd.country });
        assert.equal(r.ok, true, `${JSON.stringify(o)}: ${r.error}`);
    }
}

test("the AI's dice and characters depend on the seed and the country alone", () => {
    const a = dice(hash("x")), b = dice(hash("x"));
    assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
    assert.deepEqual(flavorOf(1, "BAV"), flavorOf(1, "BAV"));
    assert.notDeepEqual(flavorOf(1, "BAV"), flavorOf(2, "BAV"));
    for (const code of ["BAV", "AUS", "NOR"]) {
        const f = flavorOf(7, code);
        assert.ok(f.aggression >= 0.25 && f.aggression <= 1 && f.friendliness >= 0.3 && f.builder >= 0.3, code);
    }
});

test("a country's character is its scenario's, varied a little by the seed; one the scenario does not give is rolled", () => {
    for (const [seed, code, ch] of [[1, "AUS", "diplomat"], [2, "BUR", "conqueror"], [3, "LUB", "merchant"], [9, "TEU", "zealot"]]) {
        const f = flavorOf(seed, code, ch), base = CHARACTERS[ch];
        assert.equal(f.character, ch);
        for (const k of ["aggression", "friendliness", "builder"]) assert.ok(Math.abs(f[k] - base[k]) <= NOISE + 1e-9 || f[k] === 1 || f[k] === 0.1, `${code} ${k}: ${f[k]} against ${base[k]}`);
        assert.deepEqual(flavorOf(seed, code, ch), f, "the same seed gives the same");
    }
    assert.notDeepEqual(flavorOf(1, "AUS", "diplomat"), flavorOf(2, "AUS", "diplomat"), "another seed varies it");
    // the noise never turns one character into another: a diplomat stays far less warlike than a conqueror
    for (let seed = 1; seed < 50; seed++) assert.ok(flavorOf(seed, "AUS", "diplomat").aggression < flavorOf(seed, "BUR", "conqueror").aggression);
    assert.equal(flavorOf(1, "AAA", null).character, null);
    // both scenarios give every country one
    for (const sc of [docsScenario, historical]) assert.ok(sc.countries.every((c) => CHARACTERS[c.character]), "every country has a character");
});

test("a scenario's tributaries are never a country's target (SCENARIO.md, Tributaries: Ming's)", () => {
    const strong = { aggression: 0.9, friendliness: 1, builder: 0.5 };
    const setup = (tributaries) => {
        const game = tinyGame(1, (sc) => { if (tributaries) sc.tributaries = tributaries; });
        setArmy(game, 4, { pikes: 20000 });                                 // BBB is far the strongest
        setArmy(game, 6, { swords: 1600 });
        return game;
    };
    assert.equal(bestTarget(setup(null), "BBB", strong).target, "AAA");
    assert.equal(bestTarget(setup({ BBB: ["AAA"] }), "BBB", strong).target, "CCC", "AAA its tributary: the next");
    assert.equal(bestTarget(setup({ BBB: ["AAA", "CCC"] }), "BBB", strong), null, "both: no war at all");
});

test("a country of no wars of choice goes only for one holding its own cores (SCENARIO.md, No wars of choice: Ming)", () => {
    const strong = { aggression: 0.9, friendliness: 1, builder: 0.5 };
    const setup = () => {
        const game = tinyGame(1, (sc) => { sc.content = ["BBB"]; });
        setArmy(game, 4, { pikes: 20000 });                                 // BBB is far the strongest
        setArmy(game, 6, { swords: 1600 });
        return game;
    };
    assert.equal(bestTarget(setup(), "BBB", strong), null, "no war of choice at all");
    const game = setup();
    game.state.settlements[6].cores.push("BBB");                           // Six, CCC's, is BBB's core too
    assert.equal(bestTarget(game, "BBB", strong).target, "CCC", "but a war for its own core");
});

test("a country of no wars of choice marches neither to nor by way of an enemy town not its own, and leaves one it stands at", () => {
    const fl = { aggression: 0.9, friendliness: 1, builder: 0.5 };
    const setup = (content, at) => {
        const game = tinyGame(1, (sc) => { if (content) sc.content = ["BBB"]; });
        game.command({ type: "declareWar", country: "CCC", target: "BBB" });
        newArmy(game.state, "BBB", at, { ...emptyMen(), pikes: 20000 });
        return game;
    };
    const hostOf = (game) => Object.values(game.state.armies).find((a) => a.owner === "BBB" && a.id > 8);
    const ordersOf = (game) => warOrders(game, "BBB", fl).filter((o) => o.army === hostOf(game).id);
    // standing at Six, CCC's: anyone else lays siege or storms; it goes
    assert.ok(ordersOf(setup(false, "6")).some((o) => o.type === "storm" || o.type === "besiege"));
    const leaves = ordersOf(setup(true, "6"));
    assert.equal(leaves.some((o) => o.type === "storm" || o.type === "besiege"), false);
    assert.ok(leaves.some((o) => o.type === "move" && o.to !== "6"), "it goes");
    // Six a core of its own: it may take it
    const core = setup(true, "6");
    core.state.settlements[6].cores.push("BBB");
    assert.ok(ordersOf(core).some((o) => o.type === "storm" || o.type === "besiege"));
    // at Seven, beyond Six, every road home or to CCC's men out in the open at Five by way of Six: anyone else marches; it stays
    const march = (content) => {
        const game = setup(content, "7");
        newArmy(game.state, "CCC", "5", { ...emptyMen(), swords: 500 });
        return ordersOf(game).some((o) => o.type === "move");
    };
    assert.equal(march(false), true);
    assert.equal(march(true), false);
});

test("a rival is the target of choice, and is never proposed anything", () => {
    const strong = { aggression: 0.9, friendliness: 1, builder: 0.5 };
    // BBB borders AAA and CCC, a town of each next to its land, both as strong (1,600 men): alike to it, the tie goes to AAA
    const setup = (rivalries) => {
        const game = tinyGame(1, (sc) => { sc.rivalries = rivalries; });
        setArmy(game, 4, { pikes: 20000 });                                 // BBB is far the strongest
        setArmy(game, 6, { swords: 1600 });
        return game;
    };
    assert.equal(bestTarget(setup([]), "BBB", strong).target, "AAA");
    assert.equal(bestTarget(setup([["BBB", "CCC"]]), "BBB", strong).target, "CCC", "a rival comes first");
    // but a rival is not attacked at worse odds: one too strong to take on is left alone
    const tough = setup([["BBB", "CCC"]]);
    setArmy(tough, 4, { pikes: 1700 });
    setArmy(tough, 6, { swords: 1600, pikes: 1000 });
    assert.notEqual(bestTarget(tough, "BBB", strong)?.target, "CCC");
    // twenty years of peace make AAA and BBB friends enough for a pact, but not if they are rivals
    const proposals = (rivalries) => {
        const game = setup(rivalries);
        game.state.day = 7300;
        const mem = { plans: new Map(), asked: new Map() }, out = [];
        for (let d = 0; d < 200; d++) { game.state.day++; out.push(...diplomacyOrders(game, "AAA", { ...strong, aggression: 0.3 }, mem).orders.filter((o) => o.type === "proposeAgreement")); }
        return out.map((o) => o.with);
    };
    assert.ok(proposals([]).includes("BBB"));
    assert.ok(!proposals([["AAA", "BBB"]]).includes("BBB"));
});

test("every country thinks every 15 days, the same for all, each on days of its own", () => {
    for (const code of ["BAV", "AUS", "NOR", "AAA"]) {
        const days = [];
        for (let d = 0; d < 600; d++) if (thinksOn(code, d)) days.push(d);
        const gaps = days.slice(1).map((d, i) => d - days[i]);
        assert.ok(gaps.length >= 39 && gaps.every((g) => g === THINK_DAYS), `${code}: ${gaps}`);
    }
    // nobody thinks more often than anybody else, and the countries are spread over the days of the cycle, not all at once
    const codes = docsScenario.countries.map((c) => c.code);
    const count = (code) => [...Array(3650).keys()].filter((d) => thinksOn(code, d)).length;
    assert.ok(Math.max(...codes.map(count)) - Math.min(...codes.map(count)) <= 1, "equal, to within the day the span ends on");
    const perDay = [...Array(THINK_DAYS).keys()].map((d) => codes.filter((c) => thinksOn(c, d)).length);
    assert.equal(perDay.reduce((n, k) => n + k, 0), codes.length);
    assert.ok(Math.max(...perDay) <= 8, `the busiest day has ${Math.max(...perDay)} countries thinking: ${perDay}`);
});

test("on a scenario the think days are given by size, once, from the map as it begins: the largest each a day of its own, the load even", () => {
    const europe = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "..", "scenarios", "europe-1440", "scenario.json"), "utf8"));
    for (const sc of [europe, docsScenario]) {
        const size = (c) => c.settlements.length, slot = (c) => [...Array(THINK_DAYS).keys()].find((d) => thinksOn(c.code, d, sc));
        // every country every 15 days still, and its look days among its think days
        for (const c of sc.countries) {
            const days = [...Array(90).keys()].filter((d) => thinksOn(c.code, d, sc));
            assert.deepEqual(days.slice(1).map((d, i) => d - days[i]), Array(days.length - 1).fill(THINK_DAYS), c.code);
            for (const d of days) assert.ok(looksOn(c.code, d, sc), `${c.code}: a think day is a look day`);
        }
        // the six largest on six different days; no day with much more to think about than another (in settlements)
        const largest = [...sc.countries].sort((a, b) => size(b) - size(a)).slice(0, 6);
        assert.equal(new Set(largest.map(slot)).size, 6);
        const load = [...Array(THINK_DAYS).keys()].map((d) => sc.countries.filter((c) => slot(c) === d).reduce((n, c) => n + size(c), 0));
        assert.ok(Math.max(...load) - Math.min(...load) <= Math.max(...sc.countries.map(size)) / 2, `even: ${load}`);
        // from the scenario alone: the same however often it is asked, whatever the game has become
        assert.deepEqual(sc.countries.map(slot), sc.countries.map(slot));
    }
});

test("research: with nothing left it wants, the slider goes to 0 — under 50% it adds to the money — and back up once there is", () => {
    const game = tinyGame(1), c = game.state.countries.AAA;
    c.treasury = 2e6;
    c.techs = Object.keys(TECHS);
    c.target = null;
    let orders = economyOrders(game, "AAA", fl, { budget: 0 });
    assert.deepEqual(orders.filter((o) => o.type === "setSlider" || o.type === "research").map((o) => [o.type, o.slider]), [["setSlider", 0]]);
    applyAll(game, orders);
    c.techs = c.techs.filter((t) => t !== "muskets");
    orders = economyOrders(game, "AAA", fl, { budget: 0 });
    assert.deepEqual(orders.filter((o) => o.type === "setSlider" || o.type === "research").map((o) => [o.type, o.slider ?? o.tech]), [["setSlider", 100], ["research", "muskets"]]);
});

test("research: once its guns are all in hand, a country with a port goes on to the ships; one waiting for a gun's year, or with no port, does not", () => {
    const land = ["swords", "pikes", "cavalry", "cannons", "cogs", "handCannons", "arquebuses", "sharpshooters", "muskets"];
    const asks = (code, techs) => {
        const game = tinyGame(1), c = game.state.countries[code];
        c.treasury = 2e6;
        c.techs = techs;
        c.target = null;
        return economyOrders(game, code, fl, { budget: 0 }).filter((o) => o.type === "setSlider" || o.type === "research").map((o) => o.tech ?? `slider ${o.slider}`);
    };
    assert.deepEqual(asks("AAA", land), ["slider 0"], "the trace italienne waits for 1520: nothing else till then");
    assert.deepEqual(asks("AAA", [...land, "fortifications"]), ["slider 100", "carracks"], "AAA holds the port One");
    assert.deepEqual(asks("AAA", [...land, "fortifications", "carracks", "galleons"]), ["slider 100", "menOfWar"]);
    assert.deepEqual(asks("CCC", [...land, "fortifications"]), ["slider 0"], "CCC has no port");
});

test("subjects on demand: its own protectorate made a vassal first, then a much weaker neighbour, up to its subjectCap", () => {
    const demands = (prepare, flavour = fl) => {
        const game = tinyGame(1), st = game.state;
        st.settlements[1].pop = 1e6;                                            // AAA a giant: a yes is likely from anyone
        setArmy(game, 1, { swords: 20000 });
        prepare(st);
        const mem = { plans: new Map(), asked: new Map() }, out = [];
        for (let d = 0; d < 200; d++) { st.day++; out.push(...diplomacyOrders(game, "AAA", flavour, mem).orders.filter((o) => o.type === "demandSubject")); }
        return out.map((o) => [o.target, o.kind]);
    };
    const subject = (st, c, kind) => Object.assign(st.countries[c], { overlord: "AAA", subjectKind: kind });
    assert.deepEqual(demands((st) => subject(st, "CCC", "protectorate"))[0], ["CCC", "vassal"], "CCC is far away, but it is AAA's");
    assert.deepEqual(demands((st) => { subject(st, "CCC", "vassal"); subject(st, "DDD", "vassal"); })[0], ["BBB", "vassal"], "a neighbour, BBB");
    const three = (st) => { subject(st, "CCC", "vassal"); subject(st, "DDD", "vassal"); subject(st, "EEE", "vassal"); };
    assert.deepEqual(demands(three), [], "three subjects and 6 settlements: enough");
    assert.deepEqual(demands(three, { ...fl, aggression: 0.35, character: "diplomat" })[0], ["BBB", "vassal"], "a diplomat asks for two more, however mild");
    // 3, and one more for every 10 settlements counted toward victory
    const game = tinyGame(1);
    assert.equal(subjectCap(game, "AAA", fl), 3);
    for (const id of [4, 5, 6, 7, 8]) game.state.settlements[id].owner = "AAA";
    for (let id = 9; id <= 10; id++) game.state.settlements[id] = { ...game.state.settlements[1], id, owner: "AAA" };
    assert.deepEqual([subjectCap(game, "AAA", fl), subjectCap(game, "AAA", { ...fl, character: "diplomat" })], [4, 6]);
});

test("economy: light tax in peace, heavier in war, loans only when poor at war, buildings bought from the surplus", () => {
    const game = tinyGame(1);
    const c = game.state.countries.AAA;
    c.treasury = 2e6;
    const ctx = { budget: 2e6 };
    let orders = economyOrders(game, "AAA", fl, ctx);
    assert.ok(!orders.some((o) => o.type === "setTax"), "peace: the tax stays at 2");
    assert.ok(!orders.some((o) => o.type === "borrow"));
    assert.ok(orders.some((o) => o.type === "buyBuilding"), "a rich country builds");
    assert.ok(ctx.budget < 2e6, "and what it buys comes off the budget");
    applyAll(game, orders);
    // at war and poor: a higher tax and a loan
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    c.treasury = 1000;
    orders = economyOrders(game, "AAA", fl, { budget: 0 });
    assert.ok(orders.some((o) => o.type === "setTax" && o.tax > 2), "war: taxes rise");
    assert.ok(orders.some((o) => o.type === "borrow"), "a poor country at war borrows");
    assert.ok(!orders.some((o) => o.type === "buyBuilding"), "and builds nothing");
    applyAll(game, orders);
});

test("distress: in the red and losing money, a country taxes to the limit, sends home the soldiers over its cap, and defaults on loans it cannot carry", () => {
    const game = tinyGame(1);
    const c = game.state.countries.AAA;
    game.state.day = 800;
    c.loans = 1000000;                                 // 80,000 a year of interest: more than the country earns
    c.treasury = -100000;
    c.debtSince = 300;                                 // in debt for 500 days
    setArmy(game, 1, { swords: 1500, unarmed: 1500, pikes: 1000 });
    const e = economyOf(game, "AAA");
    assert.ok(e.moneyPerYear < 0 && armySoldiersOf(game.state, "AAA") > armyCapOf(game.state, "AAA"), "it is in distress");
    const orders = [...economyOrders(game, "AAA", fl, { budget: 0 }), ...forceOrders(game, "AAA", fl, { budget: 0 })];
    assert.ok(orders.some((o) => o.type === "setTax" && o.tax === 3), "the tax goes to its limit");
    assert.ok(orders.some((o) => o.type === "defaultOnLoans"), "the loans are defaulted on");
    assert.ok(!orders.some((o) => o.type === "borrow" || o.type === "raise" || o.type === "buyBuilding"), "and nothing is borrowed, raised or built");
    const sent = orders.filter((o) => o.type === "disband");
    assert.ok(sent.length > 0, "soldiers go home");
    const over = Math.floor(armySoldiersOf(game.state, "AAA") - armyCapOf(game.state, "AAA"));
    assert.equal(sent.reduce((n, o) => n + Object.values(o.men).reduce((x, y) => x + y, 0), 0), over, "exactly the soldiers over the cap");
    assert.ok(sent[0].men.unarmed > 0, "the unarmed go first");
    applyAll(game, orders);
    assert.deepEqual([c.loans, c.tax], [0, 3]);
    assert.ok(c.noBorrowUntil > game.state.day, "and no banker lends for a long time");
    assert.ok(armySoldiersOf(game.state, "AAA") <= armyCapOf(game.state, "AAA") + 1);
    // not in distress — in the red but earning — none of this happens
    const calm = tinyGame(1);
    calm.state.countries.AAA.treasury = -5000;
    const quiet = [...economyOrders(calm, "AAA", fl, { budget: 0 }), ...forceOrders(calm, "AAA", fl, { budget: 0 })];
    assert.ok(!quiet.some((o) => ["defaultOnLoans", "disband"].includes(o.type)) && !quiet.some((o) => o.type === "setTax" && o.tax === 3));
});

test("forces: the last of the law's allowance raised by the hundred; old guns given the best gun when rich, pikes kept before muskets", () => {
    const game = tinyGame(1), c = game.state.countries.AAA;
    c.treasury = 1e6;
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });        // at war: all the law allows
    setArmy(game, 1, { swords: 800 + CAPITAL_SOLDIERS });
    assert.equal(economyOf(game, "AAA").raiseRoom, 400, "feudal: 400 short of the cap");
    const raise = forceOrders(game, "AAA", fl, { budget: 1e6 }).find((o) => o.type === "raise");
    assert.deepEqual([raise.hundreds, raise.lots], [4, undefined]);
    applyAll(game, [raise]);
    assert.equal(game.state.countries.AAA.training[0].n, 400, "and the engine takes it");
    // arquebuses researched: hand cannons become arquebuses, the pikes stay; nothing of the kind when not rich
    c.techs.push("handCannons", "arquebuses");
    setArmy(game, 1, { pikes: 600, handCannons: 500, arquebuses: 700 });
    const orders = forceOrders(game, "AAA", fl, { budget: 1e6 });
    assert.deepEqual(orders.filter((o) => o.type === "equip" && o.army === 1).map((o) => [o.from, o.to, o.n]), [["handCannons", "arquebuses", 500]]);
    applyAll(game, orders);
    assert.deepEqual(["pikes", "handCannons", "arquebuses"].map((w) => game.state.armies[1].men[w]), [600, 0, 1200]);
    setArmy(game, 1, { pikes: 600, handCannons: 700 });
    assert.equal(forceOrders(game, "AAA", fl, { budget: 0 }).some((o) => o.type === "equip" && o.army === 1), false);
});

test("forces: rich and with muskets, muskets alone — raised with them, the unarmed armed with them, an army's pikes all made muskets", () => {
    const game = tinyGame(1), c = game.state.countries.AAA;
    c.techs.push("handCannons", "arquebuses", "muskets");
    c.treasury = 5e6;
    c.law = "mass";
    setArmy(game, 1, { pikes: 600, muskets: 1200, unarmed: 300 });
    const orders = forceOrders(game, "AAA", fl, { budget: 5e6 });
    assert.equal(orders.find((o) => o.type === "raise").weapon, "muskets");
    assert.deepEqual(orders.filter((o) => o.type === "equip" && o.army === 1).map((o) => [o.from, o.to, o.n]), [["unarmed", "muskets", 300], ["pikes", "muskets", 600]]);
    applyAll(game, orders);
    assert.deepEqual([game.state.armies[1].men.pikes, game.state.armies[1].men.muskets], [0, 2100]);
    // without the money: pike and shot as before — the unarmed partly pikes, no pikes given up
    setArmy(game, 1, { pikes: 600, muskets: 1200, unarmed: 300 });
    Object.assign(c, { treasury: 0, reserve: { ...c.reserve, muskets: 0, pikes: 1000 } });
    const poor = forceOrders(game, "AAA", fl, { budget: 0 }).filter((o) => o.type === "equip" && o.army === 1);
    assert.deepEqual(poor.map((o) => [o.from, o.to]), [["unarmed", "pikes"]], "pikes from the reserve for the unarmed, as pike and shot wants");
    assert.equal(poor.some((o) => o.from === "pikes"), false);
});

test("forces: soldiers raised up to the law, the unarmed armed with pikes, mercenaries dismissed in peace", () => {
    const game = tinyGame(1);
    const c = game.state.countries.AAA;
    c.treasury = 1e6;
    c.law = "mass";                                    // 15% of its people may be soldiers: far more than it has
    const ctx = { budget: 1e6 };
    const orders = forceOrders(game, "AAA", fl, ctx);
    assert.ok(orders.some((o) => o.type === "raise" && o.lots >= 1), "AAA's army is below what its law allows");
    applyAll(game, orders);
    // unarmed men in an army are armed from the shop: a third pikes, the rest the best shot researched (none yet: pikes)
    setArmy(game, 1, { swords: 100, unarmed: 600 });
    const arm = forceOrders(game, "AAA", fl, { budget: 1e6 });
    assert.ok(arm.some((o) => o.type === "buyWeapons" && o.weapon === "pikes"));
    const eq = arm.find((o) => o.type === "equip");
    assert.deepEqual([eq.army, eq.from, eq.to, eq.n], [1, "unarmed", "pikes", 600]);
    applyAll(game, arm);
    assert.equal(game.state.armies[1].men.pikes, 600);
    // mercenaries go home in peace
    game.state.armies[1].mercs = 100;
    const home = forceOrders(game, "AAA", fl, { budget: 0 });
    assert.ok(home.some((o) => o.type === "dismissMercenaries" && o.army === 1 && o.n === 100));
});

test("fleets: one at sea with nothing to do goes home — into a port in its zone, else to the next zone with one", () => {
    const game = tinyGame();
    const near = giveFleet(game, "AAA", { cogs: 5 }, null, "north");          // AAA's port 1 is in the north
    const far = giveFleet(game, "AAA", { cogs: 5 }, null, "south");           // none in the south: it sails north
    giveFleet(game, "AAA", { cogs: 5 }, 1, "north");                          // in port already: left alone
    const patrol = giveFleet(game, "AAA", { cogs: 5 }, null, "north");
    patrol.order = { type: "patrol" };                                         // under orders: left alone
    const orders = fleetsHome(game, "AAA");
    assert.deepEqual(orders, [
        { type: "sail", country: "AAA", fleet: near.id, port: 1 },
        { type: "sail", country: "AAA", fleet: far.id, zone: "north" },
    ]);
    for (const o of orders) assert.ok(game.command(o).ok);
    assert.deepEqual(fleetsHome(game, "CCC"), []);                            // no port anywhere: nothing to do
});

test("war: an overwhelming country takes what it is next to, with no command refused", () => {
    const game = tinyGame(3, (s) => { s.victory.settlements = 99; });
    const ai = createAI({ seed: 3, humans: [] });
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    // AAA has the men, and the weapons for them
    setArmy(game, 1, { pikes: 3200 });
    game.state.countries.AAA.treasury = 1e6;
    const refused = play(game, ai, 3 * 365);
    const mine = Object.values(game.state.settlements).filter((s) => s.owner === "AAA").length;
    assert.ok(mine > 3, `AAA holds ${mine} settlements`);
    assert.deepEqual(refused.filter((r) => ["move", "merge", "split", "storm", "besiege", "sortie"].includes(r.cmd.type)), []);
});

test("peace: a country far ahead dictates terms the other will accept; one losing buys peace", () => {
    const game = tinyGame(1);
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    const key = warKey("AAA", "BBB");
    game.state.day = 400;
    game.state.warInfo[key].start = 0;
    const memory = () => ({ plans: new Map(), asked: new Map() });
    // AAA has taken a third of BBB's people: it asks for more, and BBB accepts
    game.state.warInfo[key].taken.AAA = 10000;
    const winning = diplomacyOrders(game, "AAA", fl, memory()).orders.find((o) => o.type === "proposePeace");
    assert.ok(winning, "AAA asks for peace");
    assert.ok(winning.terms.take.length > 0 || winning.terms.money > 0, "on terms of its own");
    applyAll(game, [winning]);
    assert.equal(atWar(game.state, "AAA", "BBB"), false);
    // the other way round: BBB has taken AAA's people and AAA's army is weaker
    const game2 = tinyGame(1);
    game2.command({ type: "declareWar", country: "AAA", target: "BBB" });
    game2.state.day = 1300;
    game2.state.warInfo[key].start = 0;
    game2.state.warInfo[key].taken.BBB = 8000;
    setArmy(game2, 1, { swords: 100 });
    game2.state.countries.AAA.treasury = 100000;
    const losing = diplomacyOrders(game2, "AAA", fl, memory()).orders.find((o) => o.type === "proposePeace");
    assert.ok(losing, "AAA buys its peace");
    assert.ok(losing.terms.money < 0 || losing.terms.give.length > 0);
    applyAll(game2, [losing]);
    assert.equal(atWar(game2.state, "AAA", "BBB"), false);
});

test("diplomacy: it asks once a year of a human, and never something the other side would refuse", () => {
    const game = tinyGame(1, () => {}, ["BBB"]);
    game.state.day = 7300;                             // twenty years of peace: BBB thinks well enough of AAA for a pact
    const mem = { plans: new Map(), asked: new Map() };
    let asked = 0;
    for (let d = 0; d < 400; d++) {
        game.advance();
        const { orders } = diplomacyOrders(game, "AAA", { ...fl, friendliness: 1 }, mem);
        for (const o of orders.filter((x) => x.type === "proposeAgreement" && x.with === "BBB")) { asked++; applyAll(game, [o]); }
    }
    assert.ok(asked >= 1 && asked <= 2, `asked a human ${asked} times in a year and a bit`);
    assert.ok(game.state.offers.every((o) => o.kind === "agreement" && o.to === "BBB"), "as questions, not as agreements made");
});

test("alliances are sought sparingly: only when threatened, only with a neighbour as strong, and not past two", () => {
    // AAA is small beside BBB; BBB in turn is small beside CCC, so it would welcome an ally. Twenty years of peace.
    const setup = (aaa = 100) => {
        const game = tinyGame(1);
        for (const id of [1, 2, 3]) setArmy(game, id, { swords: aaa });
        setArmy(game, 4, { swords: 1000 });
        setArmy(game, 5, { swords: 1000 });
        setArmy(game, 6, { swords: 20000 });
        game.state.day = 7300;
        return game;
    };
    const asks = (game) => {
        const mem = { plans: new Map(), asked: new Map() }, out = [];
        for (let d = 0; d < 200; d++) { game.state.day++; out.push(...diplomacyOrders(game, "AAA", { aggression: 0.3, friendliness: 1, builder: 0.5 }, mem).orders); }
        return out.filter((o) => o.type === "proposeAgreement" && o.kind === "defensive").map((o) => o.with);
    };
    assert.deepEqual([...new Set(asks(setup()))], ["BBB"], "threatened, it asks its strong neighbour");
    assert.deepEqual(asks(setup(5000)), [], "not threatened, it asks nobody");
    const full = setup();
    addAgreement(full, "defensive", "BBB", "DDD");
    addAgreement(full, "defensive", "BBB", "EEE");
    assert.deepEqual(asks(full), [], "nor a neighbour that has two alliances already");
});

test("the caretaker joins the wars its allies call it into and lets everything else wait; the full AI answers it all", () => {
    const game = tinyGame(1, () => {}, ["AAA"]);
    const ai = createAI({ seed: 1, humans: ["AAA"] });
    addAgreement(game, "military", "AAA", "BBB", null);
    game.command({ type: "proposeAgreement", country: "CCC", with: "AAA", kind: "pact" });
    game.command({ type: "declareWar", country: "BBB", target: "CCC" });
    const kinds = game.state.offers.map((o) => o.kind).sort();
    assert.deepEqual(kinds, ["agreement", "call"], "a human is asked both");
    const call = game.state.offers.find((o) => o.kind === "call"), pact = game.state.offers.find((o) => o.kind === "agreement");
    assert.deepEqual(callAnswers(game, "AAA"), [{ type: "answerOffer", country: "AAA", id: call.id, accept: true }]);
    assert.deepEqual(answerOffers(game, "AAA").map((a) => [a.id, typeof a.accept]).sort(), [[call.id, "boolean"], [pact.id, "boolean"]].sort());
    const mine = (orders) => orders.filter((o) => o.country === "AAA");
    // while its player is there the AI does not touch the country; with a caretaker it answers the call on its think day
    const theirs = [];
    for (let d = 0; d < 25; d++) { game.advance(); theirs.push(...mine(ai.orders(game, []))); }
    assert.deepEqual(theirs, []);
    ai.setCaretaker("AAA", "caretaker");
    for (let d = 0; d < 25; d++) { game.advance(); theirs.push(...mine(ai.orders(game, []))); }
    assert.ok(theirs.length > 0 && theirs.every((o) => o.source === "caretaker"));
    assert.deepEqual([...new Set(theirs.filter((o) => o.cmd.type === "answerOffer").map((o) => `${o.cmd.id}:${o.cmd.accept}`))], [`${call.id}:true`], "the pact is left to expire");
    assert.ok(theirs.every((o) => ["answerOffer", "sortie", "move"].includes(o.cmd.type)), "and it buys, declares and proposes nothing");
    ai.setCaretaker("AAA", "full");
    const full = [];
    for (let d = 0; d < 25; d++) { game.advance(); full.push(...mine(ai.orders(game, []))); }
    assert.ok(full.some((o) => o.cmd.type === "answerOffer" && o.cmd.id === pact.id), "the full AI answers the pact too");
    ai.setCaretaker("AAA", null);
    for (let d = 0; d < 25; d++) { game.advance(); assert.deepEqual(mine(ai.orders(game, [])), []); }
});

// AI_SEEDS and AI_YEARS make it bigger, AI_SCENARIO (a folder of scenarios/) plays another map
const SEEDS = Number(process.env.AI_SEEDS ?? 2), YEARS = Number(process.env.AI_YEARS ?? 6);
const scenario = process.env.AI_SCENARIO ? JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "..", "scenarios", process.env.AI_SCENARIO, "scenario.json"), "utf8")) : docsScenario;

test("games of computers alone on the real map: legal, sane every month, and replayed exactly from their commands", { timeout: 3600000 }, () => {
    for (let seed = 5; seed < 5 + SEEDS; seed++) {
        const game = Game.create(scenario, { seed, humans: [] }), ai = createAI({ seed, humans: [] });
        const t0 = performance.now();
        const refused = play(game, ai, YEARS * 365, { onDay: (g) => { if (isMonthStart(g.day)) check(g, `seed ${seed}, day ${g.day}`); } });
        const perDay = (performance.now() - t0) / game.day;                      // the play alone, not the replay below
        const st = game.state;
        // refusals are the odd race between two countries, not a habit
        assert.ok(refused.length < 20 * YEARS, `seed ${seed}: ${refused.length} refused: ${JSON.stringify(refused.slice(0, 3))}`);
        assert.equal(JSON.stringify(st).includes("NaN"), false);
        for (const row of Object.values(scores(st))) assert.ok(Number.isFinite(row.pop));
        // the computers' own dice never touch the game's: the commands alone replay it
        assert.ok(game.log.length > 50 * YEARS / 2, "the computers gave plenty of commands");
        assert.equal(replay(scenario, seed, game.log, game.day, []).snapshot(), game.snapshot(), `seed ${seed}`);
        // the tick's budget is 100 ms: a day takes a small part of it — 20 ms for 45 countries, more on a larger map
        const allowed = 20 * Math.max(1, Object.keys(st.countries).filter((c) => !st.countries[c].rebel).length / 45);
        assert.ok(perDay < allowed, `a day takes far less than its budget: ${perDay.toFixed(1)} ms, allowed ${allowed.toFixed(0)}`);
        assert.ok(st.wars.length >= 0 && armyList(st).length > 0);
    }
});

test("a computer that loses its capital names a new one: its largest city, else its largest settlement", () => {
    const game = tinyGame(), st = game.state;
    st.settlements[1].owner = "BBB";                                           // One, AAA's capital (its only city), falls
    const orders = economyOrders(game, "AAA", flavorOf(game, "AAA"), { budget: 0 });
    assert.deepEqual(orders.filter((o) => o.type === "setCapital").map((o) => o.settlement), [2]);   // Two and Three are towns alike: the first
    assert.equal(game.command(orders.find((o) => o.type === "setCapital")).ok, true);
    assert.equal(economyOrders(game, "AAA", flavorOf(game, "AAA"), { budget: 0 }).some((o) => o.type === "setCapital"), false);
});

test("at war, a computer buys cannons and its host takes them on; at a pass held by an enemy post, a host storms it", async () => {
    const { newArmy } = await import("../../src/engine/state.js");
    const { emptyMen } = await import("../../src/engine/army.js");
    const { warOrders } = await import("../../src/ai/war.js");
    const game = tinyGame(), st = game.state, c = st.countries.AAA;
    game.command({ type: "setLaw", country: "AAA", law: "mass" });             // an army cap of 6,000: a hundred cannons
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    c.treasury = 5000000;
    const buy = forceOrders(game, "AAA", flavorOf(game, "AAA"), { budget: 4000000 }).filter((o) => o.type === "buyWeapons" && o.weapon === "cannons");
    assert.deepEqual(buy.map((o) => o.lots), [1]);
    // a host of 3,000 at One with a hundred cannons in the reserve: it takes on all hundred (a third of its men as crew)
    c.reserve.cannons = 100;
    const host = newArmy(st, "AAA", "1", { ...emptyMen(), swords: 3000 });
    const orders = warOrders(game, "AAA", flavorOf(game, "AAA"));
    assert.deepEqual(orders.filter((o) => o.type === "equipCannons").map((o) => [o.army, o.n]), [[host.id, 100]]);
    assert.equal(game.command(orders.find((o) => o.type === "equipCannons")).ok, true);
    // the host at the pass, where BBB has a post of 100: it storms it
    host.at = "P1";
    st.posts.P1 = { owner: "BBB", n: 100 };
    const atPass = warOrders(game, "AAA", flavorOf(game, "AAA"));
    assert.deepEqual(atPass.filter((o) => o.type === "stormPost").map((o) => o.army), [host.id]);
});

test("a computer's navy: ships in a strait's zone its armies need, bought or sailed there, and a patrol only when the stronger", async () => {
    const { navyOrders } = await import("../../src/ai/navy.js");
    // the strait 3-6 lies in the north: AAA (3) at war with CCC (6) needs 10 ships there
    let game = tinyGame(), st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "CCC" });
    st.countries.AAA.treasury = 5000000;
    let orders = navyOrders(game, "AAA", { budget: 4000000 });
    assert.deepEqual(orders.filter((o) => o.type === "buyShips").map((o) => [o.port, o.kind, o.lots]), [[1, "cogs", 1]]);   // in its port One
    assert.equal(game.command(orders.find((o) => o.type === "buyShips")).ok, true);
    assert.equal(navyOrders(game, "AAA", { budget: 4000000 }).some((o) => o.type === "buyShips"), false);           // 10 there now
    // a fleet of its own in the south sails north rather than buying
    game = tinyGame(); st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "CCC" });
    const south = giveFleet(game, "AAA", { cogs: 12 }, null, "south");
    orders = navyOrders(game, "AAA", { budget: 4000000 });
    assert.deepEqual(orders.filter((o) => o.type === "sail").map((o) => [o.fleet, o.zone]), [[south.id, "north"]]);
    assert.equal(orders.some((o) => o.type === "buyShips"), false);
    // a patrol: AAA\x27s 20 cogs in port in the north against BBB\x27s 5 at sea there — put out and patrol; against 30, stay in
    game = tinyGame(); st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    const home = giveFleet(game, "AAA", { cogs: 20 }, 1, "north");
    const foe = giveFleet(game, "BBB", { cogs: 5 }, null, "north");
    orders = navyOrders(game, "AAA", { budget: 0 });
    assert.deepEqual(orders.filter((o) => o.fleet === home.id).map((o) => o.type), ["sail", "patrol"]);
    foe.ships.cogs = 30;
    assert.equal(navyOrders(game, "AAA", { budget: 0 }).some((o) => o.fleet === home.id && o.type === "patrol"), false);
});

test("economy: a region it can proclaim is proclaimed; spare money goes to the bank in peace, and comes out in war", () => {
    const game = tinyGame(), st = game.state, c = st.countries.AAA, fl = flavorOf(game, "AAA");
    st.settlements[2].cores = [];                                              // AAA lands: One (capital), Two, Three
    let orders = economyOrders(game, "AAA", fl, { budget: 0 });
    assert.deepEqual(orders.filter((o) => o.type === "proclaim").map((o) => o.region), ["aaa-lands"]);
    // in peace, no loans, a fat treasury: the surplus over two reserves goes in
    c.treasury = 2000000;
    orders = economyOrders(game, "AAA", fl, { budget: 1900000, start: 1900000 });
    const dep = orders.find((o) => o.type === "deposit");
    assert.ok(dep && dep.amount > 1000000, JSON.stringify(dep));
    assert.equal(game.command(dep).ok, true);
    // at war with a thin treasury: it comes out
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    c.treasury = 1000;
    orders = economyOrders(game, "AAA", fl, { budget: 0, start: 0 });
    assert.ok(orders.some((o) => o.type === "withdraw" && o.amount > 0));
    assert.equal(orders.some((o) => o.type === "deposit"), false);
});

test("navy: idle fleets in one place merge; a fleet blockades the enemy port of its zone; a big fleet splits off what a strait needs; warships against a stronger fleet", async () => {
    const { navyOrders } = await import("../../src/ai/navy.js");
    let game = tinyGame();
    const a = giveFleet(game, "AAA", { cogs: 5 }, 1, "north"), b = giveFleet(game, "AAA", { cogs: 4 }, 1, "north");
    assert.deepEqual(navyOrders(game, "AAA").filter((o) => o.type === "mergeFleet").map((o) => [o.fleet, o.into]), [[b.id, a.id]]);
    // blockade: AAA at war with BBB, 20 cogs at sea in the south, where BBB\x27s port Four lies and BBB has no ships
    game = tinyGame();
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    const s = giveFleet(game, "AAA", { cogs: 20 }, null, "south");
    assert.deepEqual(navyOrders(game, "AAA").filter((o) => o.fleet === s.id).map((o) => [o.type, o.port]), [["blockade", 4]]);
    // a strait in the north wants 10 ships; a fleet of 30 at sea in the south splits off 10 rather than sailing whole
    game = tinyGame();
    game.command({ type: "declareWar", country: "AAA", target: "CCC" });
    const big = giveFleet(game, "AAA", { cogs: 30 }, null, "south");
    assert.deepEqual(navyOrders(game, "AAA", { budget: 0 }).filter((o) => o.type === "splitFleet").map((o) => [o.fleet, o.ships]), [[big.id, { cogs: 10 }]]);
    // but not where the enemy has more about the strait than the squadron: CCC's 20 in the north — the whole 30 go instead; against
    // CCC's 40, nothing goes, and the fleet stays together
    for (const [theirs, expect] of [[20, [["sail", undefined]]], [40, []]]) {
        game = tinyGame();
        game.command({ type: "declareWar", country: "AAA", target: "CCC" });
        const whole = giveFleet(game, "AAA", { cogs: 30 }, null, "south");
        giveFleet(game, "CCC", { cogs: theirs }, null, "north");
        const orders = navyOrders(game, "AAA", { budget: 0 }).filter((o) => o.fleet === whole.id && ["splitFleet", "sail"].includes(o.type));
        assert.deepEqual(orders.map((o) => [o.type, o.ships]), expect, `against ${theirs}`);
    }
    // BBB has 30 cogs in the north, where AAA\x27s port One is and AAA has none: AAA builds there, and wants warships
    game = tinyGame();
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    giveFleet(game, "BBB", { cogs: 30 }, null, "north");
    game.state.countries.AAA.treasury = 5000000;
    assert.deepEqual(navyOrders(game, "AAA", { budget: 4000000 }).filter((o) => o.type === "buyShips").map((o) => [o.port, o.kind]), [[1, "cogs"]]);
    const { navalNeed } = await import("../../src/ai/navy.js");
    assert.equal(navalNeed(game, "AAA"), true);
});

test("a sea ban: the computer buys no ships for a country its scenario bans until the year, a person may", async () => {
    const { navyOrders } = await import("../../src/ai/navy.js");
    const setup = (humans = []) => {
        const sc = tinyScenario();
        sc.seaBans = { AAA: 1500 };
        const game = Game.create(sc, { humans });
        game.command({ type: "declareWar", country: "AAA", target: "BBB" });
        giveFleet(game, "BBB", { cogs: 30 }, null, "north");
        game.state.countries.AAA.treasury = 5000000;
        return game;
    };
    const buys = (game) => navyOrders(game, "AAA", { budget: 4000000 }).filter((o) => o.type === "buyShips").length;
    const game = setup();
    assert.equal(buys(game), 0);
    game.state.day = dayOf(1500);
    assert.equal(buys(game), 1);                                                    // the ban lifted
    assert.equal(buys(setup(["AAA"])), 1);                                          // a person's country, looked after while away: free
});

test("an army marching on a country it is no longer at war with stops; access given to an enemy of a friend is cancelled", async () => {
    const { warOrders } = await import("../../src/ai/war.js");
    const game = tinyGame(), st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    game.command({ type: "move", country: "AAA", army: 3, to: 5 });
    st.wars = [];                                                             // peace on the way
    assert.ok(warOrders(game, "AAA", flavorOf(game, "AAA")).some((o) => o.type === "stop" && o.army === 3));
    // AAA gives BBB access; BBB goes to war with CCC, AAA\x27s ally
    addAgreement(game, "access", "AAA", "BBB");
    addAgreement(game, "defensive", "AAA", "CCC");
    st.wars = ["BBB|CCC"];
    const orders = diplomacyOrders(game, "AAA", flavorOf(game, "AAA"), { plans: new Map(), asked: new Map() }).orders;
    assert.ok(orders.some((o) => o.type === "cancelAccess" && o.with === "BBB"), JSON.stringify(orders));
});

test("peace far ahead: a small loser becomes its subject; soldiers are raised armed when the money is there", () => {
    // a road from 2 to 7 makes DDD AAA's neighbour: a peace makes a subject only of one
    let game = tinyGame(1, (sc) => { sc.routes.push({ id: "route-2-7", from: 2, to: 7, type: "land", length: 0, crossesRiver: false, seaZone: null, points: [], pass: null, years: 0.2, legs: null }); }), st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "DDD" });          // DDD: one town, AAA four times its size
    st.day = 800;
    st.warInfo["AAA|DDD"].start = 0;
    st.warInfo["AAA|DDD"].taken.AAA = 10000;
    const { orders } = diplomacyOrders(game, "AAA", { aggression: 0.9, friendliness: 0.5, builder: 0.5 }, { plans: new Map(), asked: new Map() });
    const peace = orders.find((o) => o.type === "proposePeace");
    assert.ok(peace && ["vassal", "protectorate"].includes(peace.terms.makeSubject), JSON.stringify(peace));
    assert.equal(game.command(peace).ok, true);
    assert.equal(st.countries.DDD.overlord, "AAA");
    // raised with pikes, bought now, when the budget allows
    game = tinyGame();
    game.command({ type: "setLaw", country: "AAA", law: "mass" });
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    game.state.countries.AAA.treasury = 5000000;
    const raise = forceOrders(game, "AAA", flavorOf(game, "AAA"), { budget: 4000000 }).find((o) => o.type === "raise");
    assert.equal(raise?.weapon, "pikes");
    assert.equal(game.command(raise).ok, true);
});

test("playing to win: in a peace the winner takes the town before the city (cheaper, and counting the same for victory)", () => {
    const game = tinyGame(), st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });          // BBB: Four (a city, 20,000), Five (a town, 10,000)
    st.day = 800;
    st.warInfo["AAA|BBB"].start = 0;
    st.warInfo["AAA|BBB"].taken.AAA = 10000;
    const { orders } = diplomacyOrders(game, "AAA", { aggression: 0.3, friendliness: 0.5, builder: 0.5 }, { plans: new Map(), asked: new Map() });
    const peace = orders.find((o) => o.type === "proposePeace");
    assert.deepEqual(peace?.terms.take, [5]);                                     // a peace leaves BBB one: the town is the one taken
});

test("racing: a country with 60% of the settlements to win, or one of the two ahead in the last 30 years, plays to win", async () => {
    const { racing } = await import("../../src/ai/util.js");
    const game = tinyGame(), st = game.state;                                     // to win: 99 settlements, by 1500
    game.map.scenario.victory = { settlements: 5, endYear: 1500 };
    assert.deepEqual(["AAA", "BBB"].map((c) => racing(game, c)), [true, false]);   // AAA holds 3 of 5; BBB 2
    game.map.scenario.victory = { settlements: 99, endYear: 1500 };
    assert.equal(racing(game, "AAA"), false);                                     // far from it, and far from the end
    st.day = (1500 - 1440 - 20) * 365;                                            // the last 30 years: the two ahead race
    assert.deepEqual(["AAA", "BBB", "CCC"].map((c) => racing(game, c)), [true, true, false]);
});

test("stop the leader: it is a target at odds no one else would be, and nothing is proposed to it", async () => {
    const { leaderOf } = await import("../../src/ai/util.js");
    const game = tinyGame(), st = game.state;
    st.settlements[6].owner = "BBB";                                              // BBB: Four, Five and Six; AAA: One to Three
    st.settlements[7].owner = "BBB";                                              // and Seven: four settlements to AAA\x27s three
    setArmy(game, 3, { swords: 400 });
    game.map.scenario.victory = { settlements: 99, endYear: 1650 };
    assert.equal(leaderOf(game), null);                                           // nobody near the 99 to win
    const fl = { aggression: 0, friendliness: 0.5, builder: 0.5 };
    assert.equal(bestTarget(game, "AAA", fl), null);                              // AAA is not half as strong again as BBB
    game.map.scenario.victory = { settlements: 5, endYear: 1650 };                // BBB holds 4 of 5 (75% or more): the leader
    assert.equal(leaderOf(game), "BBB");
    assert.equal(bestTarget(game, "AAA", fl)?.target, "BBB");                     // now worth the fight
});

test("the endgame: the second to the fifth go for the first, which holds its lead, walls its borders and fights only at long odds", async () => {
    const { endgame, leaderFor } = await import("../../src/ai/util.js");
    const game = tinyGame(), st = game.state;
    game.map.scenario.victory = { settlements: 99, endYear: 1500 };              // nobody near the target: no leader before the end
    assert.deepEqual([endgame(game), leaderFor(game, "BBB")], [false, null]);
    st.day = (1500 - 1440 - 10) * 365;                                            // ten years left
    assert.equal(endgame(game), true);
    assert.deepEqual(["AAA", "BBB", "CCC"].map((c) => leaderFor(game, c)), [null, "AAA", "AAA"]);   // AAA first, with 3 settlements
    // the first, defending: no war but at three to one; it walls its exposed settlement of 10,000 or more
    const fl = { aggression: 0.5, friendliness: 0.5, builder: 0, defending: true };
    assert.equal(bestTarget(game, "AAA", fl), null);
    st.countries.AAA.treasury = 5000000;
    const walls = economyOrders(game, "AAA", fl, { budget: 4000000 }).filter((o) => o.type === "buyBuilding" && o.building === "walls");
    assert.ok(walls.length > 0, "walls on its borders");
});

test("armies piled up in a settlement are merged, the smallest into the largest, down to three — none with an order this think", () => {
    const game = tinyGame();
    const st = game.state;
    // AAA's garrison at 1 (army 1) and five more bands there of different sizes
    const sizes = [300, 2000, 150, 900, 50];
    const ids = sizes.map((n) => { const id = st.nextId++; st.armies[id] = { ...structuredClone(st.armies[1]), id, men: { ...st.armies[1].men, swords: n } }; return id; });
    const orders = tidyOrders(game, "AAA");
    // six there: the three smallest go into the largest (the garrison of 800, or the band of 2,000)
    assert.equal(orders.length, 6 - MAX_AT_ONCE);
    const into = new Set(orders.map((o) => o.into));
    assert.deepEqual([...into], [ids[1]], "into the largest");
    assert.deepEqual(orders.map((o) => o.army).sort((a, b) => a - b), [ids[0], ids[2], ids[4]].sort((a, b) => a - b), "the smallest go");
    for (const o of orders) assert.equal(game.command(o).ok, true);
    assert.equal(Object.values(st.armies).filter((a) => a.owner === "AAA" && a.at === "1").length, MAX_AT_ONCE);
    // an army given an order this think is left alone
    assert.deepEqual(tidyOrders(game, "AAA", new Set(Object.keys(st.armies).map(Number))), []);
});

test("a settlement every route from which leads to the country's own land keeps its garrison: only the other armies there march to the staging settlement", () => {
    const game = tinyGame(), st = game.state;
    st.countries.AAA.capital = 2;                                              // One, AAA's own all round, is not the capital now
    const one = st.settlements[1];
    assert.equal(inland(game, "AAA", one), true);
    assert.equal(garrisonFloor(game, "AAA", one), 0.015 * one.pop, "an inland town keeps a garrison too: an empty one is walked into by rebels");
    assert.equal(tidyOrders(game, "AAA").filter((o) => o.army === 1).length, 0, "its garrison, army 1, stays");
    // a second army standing there marches to the staging settlement
    const extra = newArmy(st, "AAA", "1", { ...emptyMen(), swords: 500 });
    const orders = tidyOrders(game, "AAA");
    assert.deepEqual(orders.filter((o) => o.army === extra.id).map((o) => o.type), ["move"]);
    assert.notEqual(orders.find((o) => o.army === extra.id).to, "1");
});

test("the chance of winning a battle is worked out on the rules' dice, never rolled", () => {
    assert.equal(winChance(100, 100, true) > 0.5 && winChance(100, 100, false) < 0.5, true, "even powers: the tie decides");
    assert.ok(Math.abs(winChance(100, 100, true) + winChance(100, 100, false) - 1) < 1e-12);
    assert.ok(winChance(200, 100) > 0.9 && winChance(100, 300) === 0, "16 × 100 never beats 6 × 300");
    assert.deepEqual([winChance(0, 5), winChance(5, 0)], [0, 1]);
});

test("a garrison whose town falls tomorrow makes a last sortie if the dice give it a fair chance, and not if they do not", () => {
    const setUp = (garrison) => {
        const game = tinyGame(), st = game.state;
        game.command({ type: "declareWar", country: "BBB", target: "AAA" });
        setArmy(game, 2, { swords: garrison });                               // AAA's garrison at Two
        Object.assign(st.armies[4], { at: "2", arrived: st.day });            // BBB's 800 outside it
        st.settlements[2].siege = { by: "BBB", end: st.day + 1 };
        return game;
    };
    const out = (game) => { const o = []; lastSorties(game, "AAA", o); return o; };
    assert.deepEqual(out(setUp(700)), [{ type: "sortie", country: "AAA", army: 2 }], "700 against 800: about even");
    assert.deepEqual(out(setUp(150)), [], "150 against 800: hopeless — they go home when it falls");
    const early = setUp(700);
    early.state.settlements[2].siege.end += 30;
    assert.deepEqual(out(early), [], "not yet: the town does not fall tomorrow");
});

test("a host marching against odds that have turned hopeless turns back to the town it came from", () => {
    const game = tinyGame(), st = game.state;
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    setArmy(game, 2, { swords: 2000 });
    game.command({ type: "move", country: "AAA", army: 2, to: "4" });           // Two to Four, 110 days
    for (let i = 0; i < 10; i++) game.advance();
    const fl = { aggression: 0.5 };
    let out = [];
    turnBacks(game, "AAA", fl, out);
    assert.deepEqual(out, [], "800 in Four: worth going on");
    setArmy(game, 4, { swords: 20000 });                                       // Four is reinforced
    out = [];
    turnBacks(game, "AAA", fl, out);
    assert.deepEqual(out, [{ type: "move", country: "AAA", army: 2, to: "2", storm: false }]);
    assert.equal(game.command(out[0]).ok, true);
    assert.equal(st.armies[2].march.to, "2", "turned round on the road");
});

test("at war a country looks at its war every 5 days, on days of its own, its think days among them", () => {
    for (const code of ["AAA", "BAV", "GDA"]) {
        const looks = Array.from({ length: 60 }, (_, d) => d).filter((d) => looksOn(code, d));
        assert.equal(looks.length, 60 / LOOK_DAYS);
        assert.ok(looks.every((d, i) => i === 0 || d - looks[i - 1] === LOOK_DAYS));
        for (let d = 0; d < 60; d++) if (thinksOn(code, d)) assert.ok(looksOn(code, d), "a think day is a look day");
    }
    assert.equal(THINK_DAYS % LOOK_DAYS, 0);
});

test("a town an enemy force marches on: a host that gets there first and makes it hold goes; one in it stays; else mercenaries", () => {
    const setUp = (host) => {
        const game = tinyGame(), st = game.state;
        st.countries.AAA.treasury = 1e6;
        game.command({ type: "declareWar", country: "BBB", target: "AAA" });
        setArmy(game, 2, { swords: 300 });                                        // Two's garrison
        if (host) {
            setArmy(game, host.from, { swords: 300 + host.men });
            game.command({ type: "split", country: "AAA", army: host.from, men: { swords: host.men } });
        }
        setArmy(game, 4, { swords: 1500 });
        game.command({ type: "move", country: "BBB", army: 4, to: "2" });          // Four to Two: 110 days
        game.advance();
        return game;
    };
    const hostOf = (game) => Object.values(game.state.armies).find((a) => a.owner === "AAA" && a.id > 8);
    // a host at One (73 days to Two) gets there before them, and with the garrison holds it
    const one = setUp({ from: 1, men: 2500 });
    const moves = warOrders(one, "AAA", fl).filter((o) => o.type === "move" && o.army === hostOf(one).id);
    assert.deepEqual(moves.map((o) => o.to), ["2"]);
    // a host already in Two, without which it would fall, stays
    const two = setUp({ from: 2, men: 2500 });
    assert.equal(warOrders(two, "AAA", fl).some((o) => o.army === hostOf(two).id && o.type === "move"), false);
    // no host: Two is a core of AAA's, they are three months off — mercenaries for it
    const none = setUp(null);
    const hire = warOrders(none, "AAA", fl).find((o) => o.type === "hireMercenaries");
    assert.equal(hire?.settlement, 2);
    assert.ok(hire.lots >= 1 && none.command(hire).ok);
    assert.equal(warOrders(none, "AAA", fl).some((o) => o.type === "hireMercenaries" && o.lots >= hire.lots + 1), false, "the hired count: not hired again");
});

test("the harsh laws for a war fought for its life, if the money carries them; down from them when the danger passes, from the milder after a year's peace", () => {
    const atWar = (prepare) => {
        const game = tinyGame(), st = game.state, c = st.countries.AAA;
        c.treasury = 5e6;
        game.command({ type: "declareWar", country: "BBB", target: "AAA" });
        prepare(game, st, c);
        return { game, law: lawFor(game, "AAA", economyOf(game, "AAA"), ["BBB"]) };
    };
    assert.equal(atWar(() => {}).law, "standing", "an even war");
    assert.equal(atWar((g) => setArmy(g, 4, { swords: 6000 })).law, "mass", "an enemy twice its strength");
    assert.equal(atWar((g, st) => { setArmy(g, 4, { swords: 9000 }); st.settlements[1].siege = { by: "BBB", start: st.day, end: st.day + 100 }; }).law, "barrel", "its capital besieged by 2.5 times its strength");
    assert.equal(atWar((g, st) => { st.settlements[2].siege = { by: "BBB", start: st.day, end: st.day + 100 }; }).law, "mass", "a core town besieged");
    // the money check: nothing in the treasury, no loans left — a step down
    assert.equal(atWar((g, st, c) => { setArmy(g, 4, { swords: 6000 }); c.treasury = 0; c.loans = 1e9; }).law, "militarized");
    // stepping down: from Mass levy a year after the change, the danger gone; from Militarized only after a year of peace
    const down = (law, warEnded) => {
        const game = tinyGame(), st = game.state, c = st.countries.AAA;
        game.state.day = 800;
        Object.assign(c, { law, lawDay: 400 });
        st.memory.lastWar["AAA|BBB"] = warEnded;
        return economyOrders(game, "AAA", fl, { budget: 0 }).find((o) => o.type === "setLaw")?.law ?? null;
    };
    assert.equal(down("mass", 700), "feudal", "Mass levy, the war over: down at once (a year since the change)");
    assert.equal(down("militarized", 700), null, "Militarized, peace for 100 days: kept, a war may come back");
    assert.equal(down("militarized", 300), "feudal", "Militarized, peace for 500 days: down");
});

test("a garrison is sized to the threat: the enemy within 60 days no stronger than it behind its walls, little with none near, the floor if hopeless", () => {
    const game = tinyGame(), st = game.state;
    game.command({ type: "declareWar", country: "BBB", target: "AAA" });
    const one = st.settlements[1], g = setArmy(game, 1, { swords: 2000 });
    const enemy = (n, at) => ({ ...st.armies[4], men: { ...st.armies[4].men, swords: n }, at, march: null });
    const base = 0.015 * one.pop;                                                // One: the capital, no border of its own
    assert.equal(garrisonNeed(game, "AAA", one, g, []), base, "no war in the field: the usual floor");
    const need = garrisonNeed(game, "AAA", one, g, [enemy(3000, "3")]);         // 3,000 at Three, 37 days off
    assert.ok(need > base && Math.abs(need - 3000 / 1.2) < 1, `as strong as 3,000 behind its 1.2: ${need}`);
    assert.equal(garrisonNeed(game, "AAA", one, g, [enemy(3000, "4")]), base, "Four is 183 days off: nobody near");
    assert.equal(garrisonNeed(game, "AAA", one, g, [enemy(20000, "3")]), base, "20,000 near: not even all of it would hold — the floor, no men thrown away");
});

test("forces: a war being prepared hires its mercenaries before it is declared, on the target's border, and keeps them meanwhile", () => {
    const game = tinyGame(1), st = game.state;
    st.countries.AAA.treasury = 1e6;
    const orders = (plan) => forceOrders(game, "AAA", fl, { budget: 1e6, plan });
    assert.equal(orders(null).some((o) => o.type === "hireMercenaries"), false, "at peace with nothing planned: none");
    const hire = orders({ target: "BBB", since: 0 }).find((o) => o.type === "hireMercenaries");
    assert.equal(hire?.settlement, 2, "Two: the town of AAA's on BBB's border, where the war will be");
    Object.assign(st.armies[2], { mercs: 500 });
    st.armies[2].men.pikes += 500;
    assert.equal(orders({ target: "BBB", since: 0 }).some((o) => o.type === "dismissMercenaries"), false, "kept for the war to come");
    assert.ok(orders(null).some((o) => o.type === "dismissMercenaries" && o.army === 2), "the plan dropped: sent home, as in any peace");
});

test("a host relieves an ally's town our enemy besieges, if with its garrison it would hold it", () => {
    const game = tinyGame(), st = game.state;
    addAgreement(game, "defensive", "AAA", "CCC");
    game.command({ type: "declareWar", country: "BBB", target: "AAA" });           // CCC, AAA's ally, is in it too
    assert.ok(atWar(st, "CCC", "BBB"));
    setArmy(game, 4, { swords: 21000 });                                          // BBB's towns too strong to attack
    setArmy(game, 5, { swords: 20000 });
    game.command({ type: "split", country: "BBB", army: 4, men: { swords: 1000 } });
    const besiegers = Object.values(st.armies).find((a) => a.owner === "BBB" && a.id > 8);
    Object.assign(besiegers, { at: "6" });
    st.settlements[6].siege = { by: "BBB", start: st.day, end: st.day + 200 };
    setArmy(game, 6, { swords: 300 });                                            // CCC's garrison, shut in
    setArmy(game, 1, { swords: 2300 });
    game.command({ type: "split", country: "AAA", army: 1, men: { swords: 2000 } });
    const host = Object.values(st.armies).find((a) => a.owner === "AAA" && a.id > 8 && a.at === "1");
    const moves = warOrders(game, "AAA", fl).filter((o) => o.type === "move" && o.army === host.id);
    assert.deepEqual(moves.map((o) => o.to), ["6"], "2,000 with Six's 300 against 1,000: to Six");
});

test("an overlord joins the war of a protectorate attacked where its side is the stronger; a protectorate its overlord's next door at twice the odds", () => {
    const attacked = (prepare = () => {}) => {
        const game = tinyGame(), st = game.state;
        Object.assign(st.countries.CCC, { overlord: "BBB", subjectKind: "protectorate" });
        prepare(game, st);
        game.command({ type: "declareWar", country: "DDD", target: "CCC" });
        return game;
    };
    let game = attacked();
    assert.deepEqual(protectorateWar(game, "BBB", fl), { ally: "CCC", enemy: "DDD" }, "1,200 and CCC's 400 against DDD's 400");
    const orders = diplomacyOrders(game, "BBB", fl, { plans: new Map(), asked: new Map() }).orders.filter((o) => o.type === "joinWar");
    assert.deepEqual(orders, [{ type: "joinWar", country: "BBB", ally: "CCC", enemy: "DDD" }]);
    assert.ok(game.command(orders[0]).ok && atWar(game.state, "BBB", "DDD"));
    assert.equal(protectorateWar(game, "BBB", fl), null, "in it already");
    assert.equal(protectorateWar(attacked((g) => setArmy(g, 7, { swords: 20000 })), "BBB", fl), null, "DDD far the stronger");
    assert.equal(protectorateWar(attacked((g) => addAgreement(g, "pact", "BBB", "DDD")), "BBB", fl), null, "a pact it would break");
    assert.equal(protectorateWar(attacked((g, st) => { st.countries.BBB.treasury = -1; }), "BBB", fl), null, "no money");
    // the protectorate: into its overlord's war with the neighbour it borders, if the two of them are twice as strong
    game = tinyGame();
    Object.assign(game.state.countries.CCC, { overlord: "BBB", subjectKind: "protectorate" });
    game.command({ type: "declareWar", country: "BBB", target: "DDD" });
    assert.deepEqual(protectorateWar(game, "CCC", fl), { ally: "BBB", enemy: "DDD" });
    setArmy(game, 7, { swords: 900 });
    assert.equal(protectorateWar(game, "CCC", fl), null, "1,600 against 900: not twice");
    game = tinyGame();
    Object.assign(game.state.countries.CCC, { overlord: "BBB", subjectKind: "protectorate" });
    game.command({ type: "declareWar", country: "BBB", target: "AAA" });
    assert.equal(protectorateWar(game, "CCC", fl), null, "AAA is not next door");
});

test("rebels risen as a state are a computer country: they raise men from their own people", async () => {
    const { riseAsState, uprising } = await import("../../src/engine/events.js");
    const game = tinyGame(3, (s) => { s.victory.settlements = 99; }), st = game.state;
    const ai = createAI({ seed: 3, humans: [] });
    uprising(game, "AAA", []);
    const reb = armyList(st).find((a) => st.countries[a.owner].rebel).owner;
    // they hold Three, with a garrison of 100 and no other army: far below their cap
    for (const a of armyList(st)) if (a.owner === reb || (a.at === "3" && a.id !== 3)) delete st.armies[a.id];
    st.settlements[3].owner = reb;
    setArmy(game, 3, { swords: 100 });
    st.armies[3].owner = reb;
    riseAsState(game, reb, []);
    const raised = [];
    while (game.day < 120) {
        for (const o of ai.orders(game, game.advance())) {
            const r = game.command({ ...o.cmd, country: o.country });
            if (o.country === reb && o.cmd.type === "raise" && r.ok) raised.push(o.cmd);
        }
    }
    assert.ok(raised.length > 0, "it raised soldiers");
    assert.ok(armySoldiersOf(st, reb) > 100);
});

test("the levels: hard grows bolder from 1550 to the end year and gangs up on a leader at 60% of victory; normal as ever", async () => {
    const { AI_LEVELS, levelOf } = await import("../../src/ai/levels.js");
    const { lateAggression, leaderOf } = await import("../../src/ai/util.js");
    const { dayOf } = await import("../../src/engine/calendar.js");
    assert.deepEqual(AI_LEVELS, ["normal", "hard"]);
    assert.equal(levelOf("nonsense").name, "normal");
    const game = Game.create(docsScenario, { seed: 1 }), st = game.state, hard = levelOf("hard"), normal = levelOf("normal");
    const at = (year) => { st.day = dayOf(year); return [lateAggression(game, normal), lateAggression(game, hard)]; };
    assert.deepEqual(at(1540), [0, 0]);
    assert.deepEqual(at(1600).map((x) => Math.round(x * 100) / 100), [0, 0.15]);
    assert.deepEqual(at(1650), [0, 0.3]);
    // a leader at two thirds of the 45 settlements that win: one for the hard level, not yet for the normal
    st.day = 0;
    const lead = Object.keys(st.countries)[0];
    let n = 0;
    for (const s of Object.values(st.settlements)) if (n < 30 && s.owner !== lead) { s.owner = lead; n++; }
    assert.deepEqual([leaderOf(game, 0.75), leaderOf(game, 0.6)], [null, lead]);
    // the tiny map's game ends in 1500: no late age, and hard plays as normal there
    const end = (level) => {
        const g = tinyGame(3, (s) => { s.victory.settlements = 99; }), ai = createAI({ seed: 3, humans: [], level });
        g.command({ type: "declareWar", country: "AAA", target: "BBB" });
        play(g, ai, 2 * 365);
        return g.snapshot();
    };
    assert.equal(end("hard"), end("normal"));
});


test("a crossing short of ships: never ordered (a move refused at once was asked at every think), and the navy sends the ships", async () => {
    const { crossingOf } = await import("../../src/ai/util.js");
    const { navyOrders } = await import("../../src/ai/navy.js");
    // Three and Six made ports on the South, the strait between them still in the North: the route search takes the sea lane, open to
    // ships in the South, and the army sets out across the strait, which only ships in the North carry (TODO.md #57: London–Calais)
    const game = tinyGame(1, (sc) => {
        for (const id of [3, 6]) Object.assign(sc.settlements[id - 1], { port: true, seaZone: "south" });
        sc.seaZones[1].ports.push(3, 6);
    }), st = game.state;
    // Six is AAA's, cut off by land from the rest of it; AAA at war with BBB; an army of AAA's in Six, its ships in the South
    st.settlements[6].owner = "AAA";
    st.armies[6].owner = "AAA";
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    giveFleet(game, "AAA", { cogs: 12 }, null, "south");
    const home = { type: "move", country: "AAA", army: 6, to: "3", storm: false };
    // refused by the engine — and so never ordered: the crossing says where the ships are wanted
    assert.match(refused(game, home), /cannot cross by sea: too few ships/);
    assert.deepEqual([crossingOf(game, home)?.zone, crossingOf(game, home)?.why], ["north", "too few ships"]);
    // a move that sets out, or one the engine judges otherwise (an army on the march, a place with no way), is no crossing of this
    assert.equal(crossingOf(game, { type: "move", country: "AAA", army: 1, to: "2" }), null);
    assert.equal(crossingOf(game, { type: "raise", country: "AAA" }), null);
    // the navy, told of it, wants ships in the North: it buys cogs in its port One there (the fleet in the South guards nothing)
    const orders = navyOrders(game, "AAA", { budget: 4000000, crossings: ["north"] });
    assert.ok(orders.some((o) => (o.type === "buyShips" && o.port === 1) || (o.type === "sail" && o.zone === "north")), JSON.stringify(orders));
    // untold, it wants nothing there: Six and Three are both its own, no enemy's
    assert.equal(navyOrders(game, "AAA", { budget: 4000000 }).some((o) => o.type === "buyShips" || (o.type === "sail" && o.zone === "north")), false);
});

test("No demands and Out of reach: no subject asked of a neighbour before the year; towns out of reach never wanted, nor their holder as a subject", async () => {
    const { barred, demandsYet, mayWant } = await import("../../src/ai/util.js");
    const game = tinyGame(1, (sc) => { sc.noDemandsUntil = { AAA: 1450 }; sc.outOfReach = { AAA: [4] }; }), st = game.state;
    assert.equal(demandsYet(game, "AAA"), false, "before 1450");
    assert.equal(demandsYet(game, "BBB"), true, "anyone else");
    st.day = dayOf(1450);
    assert.equal(demandsYet(game, "AAA"), true, "from 1450");
    // Four, BBB's capital: never wanted by AAA's computer — and Five is
    assert.deepEqual([barred(game, "AAA", 4), mayWant(game, "AAA", st.settlements[4]), mayWant(game, "AAA", st.settlements[5]), mayWant(game, "CCC", st.settlements[4])], [true, false, true, true]);
});

test("war: at the hard level a host far stronger than its goal splits off a detachment, which goes for another town — normal keeps one host", async () => {
    const { levelOf } = await import("../../src/ai/levels.js");
    // AAA's host of 9,000 at One, at war with BBB: Four (800 swords) its goal, Five (400) the next
    const orders = (level) => {
        const game = tinyGame(1), st = game.state, flv = { ...fl, level: levelOf(level) };
        game.command({ type: "declareWar", country: "AAA", target: "BBB" });
        const host = newArmy(st, "AAA", "1", { ...emptyMen(), pikes: 3000, arquebuses: 6000 });
        const first = warOrders(game, "AAA", flv, { muster: false });
        applyAll(game, first);
        return { host: host.id, first, next: warOrders(game, "AAA", flv, { muster: false }) };
    };
    const normal = orders("normal");
    assert.deepEqual(normal.first.map((o) => [o.type, o.to]), [["move", "4"]]);
    assert.deepEqual(normal.next, []);
    const hard = orders("hard");
    // a thousand men, a third of them pikes as in the host; the host goes on to Four
    assert.deepEqual(hard.first.map((o) => [o.type, o.army, o.to ?? o.men]), [["split", hard.host, { pikes: 333, arquebuses: 667 }], ["move", hard.host, "4"]]);
    // the detachment, its own host on the next think, goes for Five: Four is the other's
    assert.deepEqual(hard.next.map((o) => [o.type, o.army, o.to]), [["move", hard.host + 1, "5"]]);
});

test("forces: the weapons the soldiers raised take from the reserve are not given out again to the unarmed", () => {
    const game = tinyGame(1), c = game.state.countries.AAA;
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });        // at war: all the law allows
    c.treasury = 1e6;
    c.reserve.pikes = 1000;
    setArmy(game, 1, { pikes: 300, unarmed: 600 });
    const orders = forceOrders(game, "AAA", fl, { budget: 0.3 * economyOf(game, "AAA").settlementMoney + 1 });
    const raise = orders.find((o) => o.type === "raise"), equip = orders.filter((o) => o.type === "equip");
    assert.equal(raise.weapon, "pikes", "the raised take the reserve's pikes");
    assert.ok(equip.length, "and the unarmed are given what is left");
    applyAll(game, orders);                                                     // every order taken: none asks for pikes gone
});
