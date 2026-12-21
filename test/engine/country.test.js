// Running a country by command (RULES.md §2-§4, §8, §9): tax, the slider, the law, the bank and loans, the shop,
// raising and equipping forces, mercenaries, special coring and the capital. On the tiny map: AAA has 1, 2 and 3,
// treasury 80,000, 1,600 soldiers, an army cap of 2,000.
import test from "node:test";
import assert from "node:assert/strict";
import { describeEvent, economyOf, longDate } from "../../src/engine/index.js";
import { random } from "../../src/engine/random.js";
import { yearly } from "../../src/engine/events.js";
import { tinyGame, setArmy, runTo, order, refused } from "../helpers/tiny.js";
import { CAPITAL_SOLDIERS, PEOPLE_FLOOR } from "../../src/engine/costs.js";
import { killPeople } from "../../src/engine/state.js";

const cmd = (type, rest = {}) => ({ type, country: "AAA", ...rest });
const AAA = (game) => game.state.countries.AAA;
const rich = (game) => { AAA(game).treasury = 5000000; };

test("tax is 2 to 3 in steps of 0.1; the slider 0 to 100 in steps of 10", () => {
    const game = tinyGame();
    for (const tax of [1.9, 3.1, 2.25, "2", NaN]) assert.match(refused(game, cmd("setTax", { tax })), /from 2 to 3/);
    order(game, cmd("setTax", { tax: 2.7 }));
    assert.equal(AAA(game).tax, 2.7);
    for (const slider of [55, -10, 110, 0.5]) assert.match(refused(game, cmd("setSlider", { slider })), /0% to 100%/);
    order(game, cmd("setSlider", { slider: 80 }));
    assert.equal(AAA(game).slider, 80);
});

test("the average tax over the year, not the tax on the day, decides the uprising", () => {
    const game = tinyGame();
    order(game, cmd("setTax", { tax: 3 }));
    runTo(game, 100);
    order(game, cmd("setTax", { tax: 2 }));
    runTo(game, 364);
    assert.ok(Math.abs(AAA(game).taxSum / 364 - (3 * 100 + 2 * 264) / 364) < 1e-9);
});

test("the law changes to a harsher one once in five years, to a gentler one after one; and moves the caps", () => {
    const game = tinyGame();
    assert.match(refused(game, cmd("setLaw", { law: "feudal" })), /already/);
    assert.match(refused(game, cmd("setLaw", { law: "tyranny" })), /no law/);
    order(game, cmd("setLaw", { law: "standing" }));
    const e = economyOf(game, "AAA");
    assert.deepEqual([e.armyCap, e.navyCap], [3000 + CAPITAL_SOLDIERS, 1200]);  // 7.5% and the capital's own; 3%
    assert.match(refused(game, cmd("setLaw", { law: "mass" })), new RegExp(`until ${longDate(1825)}`));
    runTo(game, 1825);
    order(game, cmd("setLaw", { law: "mass" }));
    assert.equal(economyOf(game, "AAA").armyCap, 0.15 * game.state.settlements[1].pop + 0.15 * game.state.settlements[2].pop + 0.15 * game.state.settlements[3].pop + CAPITAL_SOLDIERS);
    // an emergency is cheap to leave: a gentler law after a year, a harsher one still after five
    assert.match(refused(game, cmd("setLaw", { law: "feudal" })), new RegExp(`Feudal levy until ${longDate(1825 + 365)}`));
    runTo(game, 1825 + 365);
    assert.match(refused(game, cmd("setLaw", { law: "barrel" })), new RegExp(`Scrape the barrel until ${longDate(1825 + 5 * 365)}`));
    order(game, cmd("setLaw", { law: "militarized" }));
});

test("Mass levy halves the people's growth and Scrape the barrel stops it; with the law's unrest added, peasants rise", () => {
    const grown = (law) => {
        const game = tinyGame();
        AAA(game).law = law;
        const before = game.state.settlements[2].pop;                          // Two: not on a river, not a port — 1% a year
        runTo(game, 31);
        return game.state.settlements[2].pop / before - 1;
    };
    const normal = grown("militarized");
    assert.ok(Math.abs(normal - 0.01 / 12) < 1e-9);
    assert.ok(Math.abs(grown("mass") - normal / 2) < 1e-9);
    assert.equal(grown("barrel"), 0);
    // the yearly roll: harvest, plague, then the rising — at tax 2 a rising roll of 0.10 raises peasants under Scrape the barrel
    // (15%) and not under Mass levy (5%)
    const rose = (law) => {
        const game = tinyGame(), c = AAA(game);
        c.law = law;
        c.taxSum = 2 * 365;
        for (let r = 0; r < 1e6; r++) {
            const st = { rng: r }, draws = [random(st), random(st), random(st)];
            if (draws[0] >= 0.1 && draws[1] >= 0.05 && Math.abs(draws[2] - 0.10) < 0.01) { game.state.rng = r; break; }
        }
        const events = [];
        yearly(game, events);
        return events.some((e) => e.type === "uprising" && e.country === "AAA");
    };
    assert.deepEqual([rose("barrel"), rose("mass"), rose("feudal")], [true, false, false]);
});

test("the bank: nothing that takes the treasury below zero; loans in chunks within two years of money", () => {
    const game = tinyGame(), c = AAA(game);
    assert.match(refused(game, cmd("deposit", { amount: 80001 })), /costs|holds/);
    assert.match(refused(game, cmd("withdraw", { amount: 1 })), /bank holds 0/);
    assert.match(refused(game, cmd("borrow", { chunks: 0 })), /whole number/);
    assert.match(refused(game, cmd("borrow", { chunks: 4 })), /173,600/);       // 4 × 50,000 is over 2 years of 86,800
    order(game, cmd("borrow", { chunks: 3 }));
    assert.deepEqual([c.loans, c.treasury], [150000, 230000]);
    assert.match(refused(game, cmd("borrow", { chunks: 1 })), /173,600/);
    assert.match(refused(game, cmd("repay", { chunks: 4 })), /you owe 150,000/);
    order(game, cmd("repay", { chunks: 1 }));
    assert.deepEqual([c.loans, c.treasury], [100000, 180000]);
    const e = economyOf(game, "AAA");
    assert.equal(e.interest, 8000);                                            // 8% a year
});

test("default: loans cancelled, no loans for 20 years, half the mercenaries desert", () => {
    const game = tinyGame(), c = AAA(game);
    assert.match(refused(game, cmd("defaultOnLoans")), /owe nothing/);
    order(game, cmd("borrow", { chunks: 2 }));
    setArmy(game, 2, { swords: 100, pikes: 300 }).mercs = 300;
    const events = order(game, cmd("defaultOnLoans"));
    assert.equal(c.loans, 0);
    assert.equal(game.state.armies[2].mercs, 150);
    assert.equal(events.find((e) => e.type === "desertion").men, 150);
    assert.match(refused(game, cmd("borrow", { chunks: 1 })), /until/);
    runTo(game, 7300);
    order(game, cmd("borrow", { chunks: 1 }));
});

test("where the scenario says so, a default hands the treasury to the bankers first, up to what is owed", () => {
    const game = tinyGame(1, (sc) => { sc.defaultSeizes = true; }), c = AAA(game);
    c.treasury = 30000;
    order(game, cmd("borrow", { chunks: 2 }));                                   // 100,000 owed, 130,000 in hand
    const events = order(game, cmd("defaultOnLoans"));
    assert.deepEqual([c.loans, c.treasury], [0, 30000], "the morning's loans gained nothing");
    assert.equal(events.find((e) => e.type === "default").seized, 100000);
    assert.match(describeEvent(game.map, events.find((e) => e.type === "default"), game.state), /seizing 100,000/);
    // spent already: what is left goes, the rest of the debt is gone
    const spent = tinyGame(1, (sc) => { sc.defaultSeizes = true; }), s = AAA(spent);
    order(spent, cmd("borrow", { chunks: 2 }));
    s.treasury = 40000;
    order(spent, cmd("defaultOnLoans"));
    assert.deepEqual([s.loans, s.treasury], [0, 0]);
});

test("a company of mercenaries that all desert leaves no empty army behind", () => {
    const game = tinyGame();
    setArmy(game, 2, { pikes: 3 }).mercs = 3;
    order(game, cmd("borrow", { chunks: 1 }));
    order(game, cmd("defaultOnLoans"));                                        // half of 3, rounded up per army: 2 leave
    assert.equal(game.state.armies[2].mercs, 1);
    game.state.countries.AAA.treasury = -1;
    runTo(game, 31);                                                           // 10% of 1, rounded up: the last one leaves
    assert.equal(game.state.armies[2], undefined);
});

test("buildings: one of each a settlement, only in your own, only with the money", () => {
    const game = tinyGame(), c = AAA(game);
    order(game, cmd("buyBuilding", { building: "workshop", settlement: 2 }));
    assert.deepEqual([game.state.settlements[2].workshop, c.treasury], [true, 80000 - 75000]);
    assert.match(refused(game, cmd("buyBuilding", { building: "workshop", settlement: 2 })), /already/);
    assert.match(refused(game, cmd("buyBuilding", { building: "walls", settlement: 2 })), /costs 100,000/);
    assert.match(refused(game, cmd("buyBuilding", { building: "walls", settlement: 4 })), /not AAA's/);
    assert.match(refused(game, cmd("buyBuilding", { building: "moat", settlement: 2 })), /no building/);
    rich(game);
    for (const b of ["walls", "library", "market"]) order(game, cmd("buyBuilding", { building: b, settlement: 3 }));
    // a courthouse only where the settlement is not core already: Three is AAA's core
    assert.match(refused(game, cmd("buyBuilding", { building: "courthouse", settlement: 3 })), /is your core already/);
    // held, but not core: only once its people are compliant, 20 years held — and then it is core at once
    game.state.settlements[3].cores = [];
    game.state.settlements[3].heldSince = 0;
    game.state.day = 10 * 365;
    assert.match(refused(game, cmd("buyBuilding", { building: "courthouse", settlement: 3 })), /not compliant yet: 50%/);
    game.state.day = 20 * 365;
    const [cored] = order(game, cmd("buyBuilding", { building: "courthouse", settlement: 3 }));
    assert.deepEqual([cored.type, game.state.settlements[3].cores], ["cored", ["AAA"]]);
    assert.equal(c.treasury, 5000000 - 100000 - 75000 - 75000 - 50000);
});

test("weapons go to the reserve by the lot, gated by tech", () => {
    const game = tinyGame(), c = AAA(game);
    order(game, cmd("buyWeapons", { weapon: "swords", lots: 2 }));
    assert.deepEqual([c.reserve.swords, c.treasury], [2000, 80000 - 50000]);
    assert.match(refused(game, cmd("buyWeapons", { weapon: "muskets", lots: 1 })), /not unlocked/);
    assert.match(refused(game, cmd("buyWeapons", { weapon: "lances", lots: 1 })), /no weapon/);
    assert.match(refused(game, cmd("buyWeapons", { weapon: "pikes", lots: 2.5 })), /whole number/);
    assert.match(refused(game, cmd("buyWeapons", { weapon: "cavalry", lots: 1 })), /costs 60,000/);
    rich(game);
    order(game, cmd("buyWeapons", { weapon: "cannons", lots: 1 }));            // by the hundred
    assert.equal(c.reserve.cannons, 100);
    c.techs.push("handCannons");
    order(game, cmd("buyWeapons", { weapon: "handCannons", lots: 1 }));
    assert.equal(c.reserve.handCannons, 1000);
});

test("buying people spreads them over the settlements by their pop", () => {
    const game = tinyGame();
    AAA(game).treasury = 40000;
    assert.match(refused(game, cmd("buyPeople", { lots: 1 })), /costs 50,000/);
    rich(game);
    order(game, cmd("buyPeople", { lots: 1 }));
    const pops = [1, 2, 3].map((id) => game.state.settlements[id].pop);
    assert.deepEqual(pops, [20500, 10250, 10250]);
    assert.equal(AAA(game).treasury, 5000000 - 50000);
});

test("people lost come from the settlements by their pop, none below 1,000; what none can give is not taken", () => {
    const game = tinyGame(), st = game.state, pops = () => [1, 2, 3].map((id) => st.settlements[id].pop);
    killPeople(st, "AAA", 4000);
    assert.deepEqual(pops(), [18000, 9000, 9000]);                                  // by pop, as ever, far from the floor
    for (const n of [NaN, undefined, 0, -5]) killPeople(st, "AAA", n);              // not a number, or none: nothing
    assert.deepEqual(pops(), [18000, 9000, 9000]);
    st.settlements[3].pop = PEOPLE_FLOOR + 100;
    killPeople(st, "AAA", 7000);                                                    // Three gives its 100; the rest go to One and Two
    const [one, two, three] = pops();
    assert.equal(three, PEOPLE_FLOOR);
    assert.ok(Math.abs(one + two - (27000 - 6900)) < 1e-6);
    assert.ok(Math.abs((18000 - one) / (9000 - two) - 2) < 1e-9);
    killPeople(st, "AAA", 1e6);                                                     // more than they have: each keeps its thousand
    assert.deepEqual(pops(), [PEOPLE_FLOOR, PEOPLE_FLOOR, PEOPLE_FLOOR]);
});

test("buying people where the only settlements with room have none shares them evenly", () => {
    const game = tinyGame(), st = game.state;
    rich(game);
    [st.settlements[1].pop, st.settlements[2].pop, st.settlements[3].pop] = [40000, 20000, 0];   // One and Two full, Three empty
    order(game, cmd("buyPeople", { lots: 1 }));
    assert.equal(st.settlements[3].pop, 1000);
});

test("buying people brings a town to 20,000 at most and a city to 40,000: what one cannot take goes to the rest", () => {
    const game = tinyGame(), st = game.state;
    rich(game);
    st.settlements[2].pop = 19500;                                                  // Two, a town, nearly full
    order(game, cmd("buyPeople", { lots: 4 }));
    const [one, two, three] = [1, 2, 3].map((id) => st.settlements[id].pop);
    assert.equal(two, 20000);
    assert.ok(Math.abs(one + three - (20000 + 10000 + 3500)) < 1e-6);               // the 3500 Two could not take, shared by pop
    assert.ok(Math.abs((one - 20000) / (three - 10000) - 2) < 1e-9);
    // room now: One to 40,000, Three to 20,000 — no more than that is sold
    assert.match(refused(game, cmd("buyPeople", { lots: 27 })), /room for 26 lots more/);
    order(game, cmd("buyPeople", { lots: 26 }));
    assert.match(refused(game, cmd("buyPeople", { lots: 1 })), /settlements are full/);
    // growth goes on past the ceiling
    for (let d = 0; d < 40; d++) game.advance();                                     // past the first of a month
    assert.ok(st.settlements[2].pop > 20000);
});

test("equipping: new weapons from the reserve, the old back to it; cannons manned by the army's own soldiers", () => {
    const game = tinyGame(), c = AAA(game);
    order(game, cmd("buyWeapons", { weapon: "pikes", lots: 1 }));
    order(game, cmd("equip", { army: 1, from: "swords", to: "pikes", n: 300 }));
    assert.deepEqual([game.state.armies[1].men.swords, game.state.armies[1].men.pikes, c.reserve.pikes, c.reserve.swords], [500, 300, 700, 300]);
    assert.match(refused(game, cmd("equip", { army: 1, from: "swords", to: "pikes", n: 800 })), /has 500 swords/);
    assert.match(refused(game, cmd("equip", { army: 1, from: "swords", to: "pikes", n: 600 })), /reserve holds 700|has 500/);
    assert.match(refused(game, cmd("equip", { army: 1, from: "swords", to: "swords", n: 1 })), /two different/);
    order(game, cmd("equip", { army: 1, from: "pikes", to: "unarmed", n: 100 }));      // disarm
    assert.deepEqual([game.state.armies[1].men.unarmed, c.reserve.pikes], [100, 800]);
    // each cannon takes 10 of the army's men as its crew: the unarmed first, then the weakest weapons, which go to the reserve
    c.reserve.cannons = 3;
    const a = setArmy(game, 2, { unarmed: 10, swords: 15, muskets: 5 });       // 30 men
    assert.match(refused(game, cmd("equipCannons", { army: 2, n: 4 })), /reserve holds 3/);
    const swords = c.reserve.swords;
    order(game, cmd("equipCannons", { army: 2, n: 2 }));
    assert.deepEqual([a.cannons, a.crew, a.men.unarmed, a.men.swords, a.men.muskets, c.reserve.cannons, c.reserve.swords],
        [2, 20, 0, 5, 5, 1, swords + 10]);
    assert.match(refused(game, cmd("equipCannons", { army: 2, n: 2 })), /reserve holds 1/);
    // returned, a cannon's crew are soldiers again, unarmed
    order(game, cmd("equipCannons", { army: 2, n: -1 }));
    assert.deepEqual([a.cannons, a.crew, a.men.unarmed, c.reserve.cannons], [1, 10, 10, 2]);
    assert.match(refused(game, cmd("equipCannons", { army: 2, n: -2 })), /has 1 cannons/);
    // not enough men, or only mercenaries: no crew
    setArmy(game, 3, { pikes: 100 }).mercs = 95;
    assert.match(refused(game, cmd("equipCannons", { army: 3, n: 1 })), /manned by 10 of the army's soldiers; army 3 has 5, not counting mercenaries/);
});

test("disbanding sends men home and weapons to the reserve, but dismisses no mercenary", () => {
    const game = tinyGame(), c = AAA(game);
    setArmy(game, 2, { swords: 300, pikes: 100, cannons: 1, crew: 50 }).mercs = 100;
    assert.match(refused(game, cmd("disband", { army: 2, men: { swords: 301 } })), /has 300 swords/);
    assert.match(refused(game, cmd("disband", { army: 2, men: { swords: 300, pikes: 1 } })), /dismissed/);
    assert.match(refused(game, cmd("disband", { army: 2, crew: 45 })), /10 crew/);
    order(game, cmd("disband", { army: 2, men: { swords: 200 }, crew: 40 }));
    assert.deepEqual([game.state.armies[2].men.swords, game.state.armies[2].crew, c.reserve.swords], [100, 10, 200]);
    order(game, cmd("dismissMercenaries", { army: 2, n: 60 }));
    assert.deepEqual([game.state.armies[2].mercs, game.state.armies[2].men.pikes, c.reserve.pikes], [40, 40, 60]);
    assert.match(refused(game, cmd("dismissMercenaries", { army: 2, n: 41 })), /has 40/);
});

test("soldiers are trained for free in a core settlement: 3 months in the capital, 6 elsewhere, within the cap", () => {
    const game = tinyGame(), c = AAA(game);
    assert.match(refused(game, cmd("raise", { settlement: 1, kind: "soldiers", lots: 2 })), /more soldiers than your law allows/);   // 1,600 + 2,000 > 2,000 and the capital's
    order(game, cmd("setLaw", { law: "mass" }));                               // cap 6,000 and the capital's own
    game.state.settlements[2].cores = [];
    assert.match(refused(game, cmd("raise", { settlement: 2, kind: "soldiers", lots: 1 })), /not core/);
    assert.match(refused(game, cmd("raise", { settlement: 4, kind: "soldiers", lots: 1 })), /not AAA's/);
    game.state.settlements[2].cores = ["AAA"];
    order(game, cmd("raise", { settlement: 1, kind: "soldiers", lots: 1 }));
    order(game, cmd("raise", { settlement: 2, lots: 1 }));                    // soldiers are what is raised
    assert.match(refused(game, cmd("raise", { settlement: 2, kind: "crew", lots: 1 })), /only soldiers are raised/);
    assert.deepEqual(c.training.map((t) => [t.settlement, t.kind, t.n, t.ready]), [[1, "soldiers", 1000, 91], [2, "soldiers", 1000, 183]]);
    assert.equal(economyOf(game, "AAA").soldiers, 3600);                       // training soldiers already pay upkeep
    assert.match(refused(game, cmd("raise", { settlement: 3, kind: "soldiers", lots: 4 })), /more soldiers/);   // 3,600 + 4,000 > 6,000 and the capital's
    runTo(game, 91);
    assert.deepEqual([game.state.armies[1].men.unarmed, game.state.armies[1].men.swords], [1000, 800]);   // joined the garrison
    assert.equal(c.training.length, 1);
    const events = runTo(game, 183);
    assert.equal(game.state.armies[2].men.unarmed, 1000);
    assert.deepEqual(events.filter((e) => e.type === "ready").map((e) => [e.what, e.n, e.army]), [["soldiers", 1000, 2]]);
});

test("soldiers are raised by the hundred only while there is room for fewer than 1000 more", () => {
    const game = tinyGame(), c = AAA(game);
    setArmy(game, 1, { swords: 800 + CAPITAL_SOLDIERS });                       // feudal: 400 short of the cap
    assert.equal(economyOf(game, "AAA").raiseRoom, 400);
    assert.match(refused(game, cmd("raise", { settlement: 1, hundreds: 5 })), /more soldiers than your law allows/);
    assert.match(refused(game, cmd("raise", { settlement: 1, hundreds: 10 })), /100 to 900/);
    assert.match(refused(game, cmd("raise", { settlement: 1, hundreds: 0 })), /100 to 900/);
    c.reserve.swords = 50;
    const before = c.treasury;
    order(game, cmd("raise", { settlement: 1, hundreds: 4, weapon: "swords" }));
    assert.deepEqual(c.training.map((t) => [t.n, t.weapon]), [[400, "swords"]]);
    // 350 missing: bought by the hundred, 4 of them at a tenth of a lot's 25,000 each; the 50 over go to the reserve
    assert.deepEqual([before - c.treasury, c.reserve.swords], [10000, 50]);
    assert.equal(economyOf(game, "AAA").raiseRoom, 0);
    order(game, cmd("setLaw", { law: "mass" }));                               // cap 6,000 and more: room for 1000 again
    assert.match(refused(game, cmd("raise", { settlement: 1, hundreds: 3 })), /raise by the thousand/);
    order(game, cmd("raise", { settlement: 1, lots: 1 }));
});

test("a settlement trains at most a tenth of its people at once, a capital a fifth: room again once they are ready, by the hundred where it has less", async () => {
    const { trainingRoom } = await import("../../src/engine/index.js");
    const game = tinyGame(), st = game.state, c = AAA(game);
    order(game, cmd("setLaw", { law: "barrel" }));                              // the law's cap well out of the way
    assert.deepEqual([trainingRoom(st, "AAA", st.settlements[1]), trainingRoom(st, "AAA", st.settlements[2])], [4000, 1000]);   // the capital city, a town
    order(game, cmd("raise", { settlement: 1, lots: 3 }));
    assert.match(refused(game, cmd("raise", { settlement: 1, lots: 2 })), /1 can train only 1000 more men at once/);
    st.settlements[2].pop = 8500;                                              // room for 850: by the hundred, though the law has room
    assert.match(refused(game, cmd("raise", { settlement: 2, lots: 1 })), /can train only 800 more/);
    order(game, cmd("raise", { settlement: 2, hundreds: 8 }));
    assert.deepEqual(c.training.map((t) => [t.settlement, t.n]), [[1, 3000], [2, 800]]);
    assert.match(refused(game, cmd("raise", { settlement: 3, hundreds: 5 })), /raise by the thousand/);   // a town of 10,000 has room for 1000
    runTo(game, 91);                                                           // the capital's are ready: room again
    order(game, cmd("raise", { settlement: 1, lots: 1 }));
});

test("training in a settlement that falls is cancelled", () => {
    const game = tinyGame();
    order(game, cmd("setLaw", { law: "standing" }));
    order(game, cmd("raise", { settlement: 2, kind: "soldiers", lots: 1 }));
    game.state.settlements[2].owner = "BBB";                                   // captured meanwhile
    const events = runTo(game, 183);
    assert.deepEqual(events.filter((e) => e.type === "cancelled").map((e) => [e.what, e.n]), [["training", 1000]]);
    assert.equal(game.state.armies[2].men.unarmed, 0);
    assert.equal(AAA(game).training.length, 0);
});

test("soldiers raised with a weapon take it from the reserve, buy the lots missing, and arrive carrying it", () => {
    const game = tinyGame(), c = AAA(game);
    order(game, cmd("setLaw", { law: "mass" }));
    rich(game);
    c.reserve.pikes = 300;
    assert.match(refused(game, cmd("raise", { settlement: 1, lots: 1, weapon: "muskets" })), /not unlocked/);
    assert.match(refused(game, cmd("raise", { settlement: 1, lots: 1, weapon: "ships" })), /no weapon/);
    order(game, cmd("raise", { settlement: 1, lots: 1, weapon: "pikes" }));      // 700 missing: one lot of 1000 bought
    assert.deepEqual([c.treasury, c.reserve.pikes], [5000000 - 30000, 300]);
    // a town trains a tenth of its 10,000 at once: two lots are raised in two of them
    assert.match(refused(game, cmd("raise", { settlement: 2, lots: 2, weapon: "swords" })), /2 can train only 1000 more men at once: a tenth of its people/);
    order(game, cmd("raise", { settlement: 2, lots: 1, weapon: "swords" }));     // none in reserve: a lot each
    order(game, cmd("raise", { settlement: 3, lots: 1, weapon: "swords" }));
    assert.deepEqual([c.treasury, c.reserve.swords], [5000000 - 30000 - 50000, 0]);
    c.treasury = 1000;
    assert.match(refused(game, cmd("raise", { settlement: 1, lots: 1, weapon: "cavalry" })), /that costs/);
    assert.match(refused(game, cmd("raise", { settlement: 1, lots: 1, weapon: "pikes" })), /that costs/);   // 300 in reserve, 700 to buy
    assert.equal(c.reserve.pikes, 300);
    runTo(game, 91);
    assert.deepEqual([game.state.armies[1].men.pikes, game.state.armies[1].men.unarmed], [1000, 0]);
    game.state.settlements[2].owner = "BBB";                                    // one swords' settlement falls: its lot goes back
    runTo(game, 183);
    assert.equal(c.reserve.swords, 1000);
});

test("soldiers raised with cannons get one for every 10 of them, and arrive as its crew", () => {
    const game = tinyGame(), c = AAA(game);
    order(game, cmd("setLaw", { law: "mass" }));
    rich(game);
    c.reserve.cannons = 30;
    order(game, cmd("raise", { settlement: 1, lots: 1, weapon: "cannons" }));    // 100 cannons: 30 in reserve, a lot of 100 bought
    assert.deepEqual([c.treasury, c.reserve.cannons], [5000000 - 100000, 30]);
    order(game, cmd("raise", { settlement: 2, lots: 1, weapon: "cannons" }));    // 100 more: 30 in reserve, a lot bought
    assert.deepEqual([c.treasury, c.reserve.cannons], [5000000 - 200000, 30]);
    const before = { ...game.state.armies[1] };
    runTo(game, 91);
    const a = game.state.armies[1];
    assert.deepEqual([a.cannons - before.cannons, a.crew - before.crew, a.men.unarmed], [100, 1000, 0]);
    game.state.settlements[2].owner = "BBB";                                   // the second lot's settlement falls: its cannons go back
    runTo(game, 183);
    assert.equal(c.reserve.cannons, 130);
});

test("mercenaries arrive in a month with pikes, up to the army cap, and add no soldiers", () => {
    const game = tinyGame(), c = AAA(game);
    rich(game);
    game.state.mercenaries = 1e6;                                                   // companies enough in the world
    assert.match(refused(game, cmd("hireMercenaries", { settlement: 1, lots: 3 })), /army cap/);   // 3,000 over 2,000 and the capital's
    order(game, cmd("hireMercenaries", { settlement: 1, lots: 1 }));
    assert.equal(c.treasury, 5000000 - 50000);
    order(game, cmd("hireMercenaries", { settlement: 2, lots: 1 }));
    assert.match(refused(game, cmd("hireMercenaries", { settlement: 3, lots: 1 })), /army cap/);     // already hired 2,000
    const events = runTo(game, 30);
    assert.deepEqual(events.filter((e) => e.type === "ready").map((e) => [e.what, e.army]), [["mercenaries", 1], ["mercenaries", 2]]);
    assert.deepEqual([game.state.armies[1].men.pikes, game.state.armies[1].mercs, game.state.armies[1].men.swords], [1000, 1000, 800]);
    const e = economyOf(game, "AAA");
    assert.deepEqual([e.mercenaries, e.soldiers, e.mercenaryUpkeep], [2000, 1600, 30000]);
});

test("special coring: the capital in the region, all of it held, and every settlement is core at once", () => {
    const game = tinyGame();
    for (const id of [1, 2, 3]) game.state.settlements[id].cores = [];
    assert.match(refused(game, cmd("proclaim", { region: "nowhere" })), /no region/);
    game.state.settlements[3].owner = "BBB";
    assert.match(refused(game, cmd("proclaim", { region: "aaa-lands" })), /control all of AAA lands; 1 settlements/);
    game.state.settlements[3].owner = "AAA";
    const [ev] = order(game, cmd("proclaim", { region: "aaa-lands" }));
    assert.equal(ev.settlements, 3);
    assert.deepEqual([1, 2, 3].map((id) => game.state.settlements[id].cores), [["AAA"], ["AAA"], ["AAA"]]);
    assert.match(refused(game, cmd("proclaim", { region: "aaa-lands" })), /already core/);
    assert.match(refused(game, { type: "proclaim", country: "BBB", region: "aaa-lands" }), /capital must lie/);
});

test("a region that makes a new state renames the country, for good; one that does not leaves the name", () => {
    const game = tinyGame(), st = game.state, c = AAA(game);
    for (const id of [1, 2, 3]) st.settlements[id].cores = [];
    game.map.scenario.formables.push({ id: "aaa-empire", name: "AAA empire", settlements: [1, 2], becomes: { name: "Empire of AAA", code: "EAA", colour: "#e0b040" } });
    const was = c.name;
    assert.equal(c.formed, null);
    const [ev] = order(game, cmd("proclaim", { region: "aaa-empire" }));
    assert.deepEqual([ev.was, ev.becomes, c.name, c.formed, c.code], [was, "Empire of AAA", "Empire of AAA", "aaa-empire", "AAA"], "the same country, renamed");
    assert.equal(describeEvent(game.map, ev), `AAA proclaims aaa-empire: 2 settlements become core; ${was} is now Empire of AAA`);
    order(game, cmd("proclaim", { region: "aaa-lands" }));                      // no new state: the name stays
    assert.deepEqual([c.name, c.formed], ["Empire of AAA", "aaa-empire"]);
});

test("special coring counts a vassal's settlements as held, and makes them core too; a protectorate's do not count", () => {
    const game = tinyGame(), st = game.state;
    for (const id of [1, 2, 3]) st.settlements[id].cores = [];
    st.settlements[3].owner = "BBB";
    Object.assign(st.countries.BBB, { overlord: "AAA", subjectKind: "protectorate" });
    assert.match(refused(game, cmd("proclaim", { region: "aaa-lands" })), /you and your vassals must control all of AAA lands; 1 settlements are not yours or theirs/);
    st.countries.BBB.subjectKind = "vassal";
    const [ev] = order(game, cmd("proclaim", { region: "aaa-lands" }));
    assert.equal(ev.settlements, 3);
    assert.deepEqual([1, 2, 3].map((id) => st.settlements[id].cores), [["AAA"], ["AAA"], ["AAA"]]);   // the vassal's town too
    assert.equal(st.settlements[3].owner, "BBB");                                        // it stays the vassal's
});

test("a captured settlement stays core for those who had it, so retaking it makes it core again", () => {
    const game = tinyGame();
    order(game, cmd("declareWar", { target: "BBB" }));
    game.state.settlements[5].owner = "AAA";                                   // simulate: AAA holds a BBB settlement
    assert.deepEqual(game.state.settlements[5].cores, ["BBB"]);               // core for BBB, not AAA
    game.state.settlements[5].owner = "BBB";
    assert.deepEqual(game.state.settlements[5].cores, ["BBB"]);
});

test("naming a capital: only when the old one is lost, a city if you have one", () => {
    const game = tinyGame();
    assert.match(refused(game, cmd("setCapital", { settlement: 2 })), /still stands/);
    game.state.settlements[1].owner = "BBB";                                   // the capital falls; AAA has no city left
    assert.match(refused(game, cmd("setCapital", { settlement: 4 })), /not AAA's/);
    order(game, cmd("setCapital", { settlement: 3 }));
    assert.equal(AAA(game).capital, 3);
    order(game, cmd("setLaw", { law: "mass" }));
    order(game, cmd("raise", { settlement: 3, kind: "soldiers", lots: 1 }));
    assert.equal(AAA(game).training[0].ready, 91);                             // the new capital trains fast
});

test("mercenaries for hire: 1% of the world's people, taken by hiring, given back by dismissing, filled a tenth a year; room by settlement", async () => {
    const { mercenariesMonth, mercenaryCompanies, mercenaryShare } = await import("../../src/engine/economy.js");
    const { dayOf } = await import("../../src/engine/calendar.js");
    const game = tinyGame(), st = game.state;
    rich(game);
    assert.equal(st.mercenaries, 1000, "1% of the tiny map's 100,000 people");
    st.mercenaries = 1500;
    assert.match(refused(game, cmd("hireMercenaries", { settlement: 1, lots: 2 })), /only 1,500 mercenaries are for hire/);
    order(game, cmd("hireMercenaries", { settlement: 2, lots: 1 }));
    assert.equal(st.mercenaries, 500);
    // a town takes 1,000 being hired at once
    st.mercenaries = 1e6;
    assert.match(refused(game, cmd("hireMercenaries", { settlement: 2, lots: 1 })), /2 can take 0 more mercenaries being hired at once/);
    // arrived and dismissed: for hire again
    runTo(game, 30);
    st.mercenaries = 0;
    const army = Object.values(st.armies).find((a) => a.mercs);
    order(game, cmd("dismissMercenaries", { army: army.id, n: 400 }));
    assert.equal(st.mercenaries, 400);
    // each month a tenth of the companies' size a year, never past those not in service (the companies less the 600 still serving)
    const size = mercenaryCompanies(st);
    st.mercenaries = 100;
    mercenariesMonth(game);
    assert.ok(Math.abs(st.mercenaries - (100 + 0.1 * size / 12)) < 1e-6);
    for (let i = 0; i < 40; i++) mercenariesMonth(game);                       // 300 more at 100 a year
    assert.ok(Math.abs(st.mercenaries - (size - 600)) < 1e-6, "full: all but those in service");
    // the companies grow with the age: 1% to 1490, 2% from 1600
    assert.deepEqual([mercenaryShare(dayOf(1450)), mercenaryShare(dayOf(1545)), mercenaryShare(dayOf(1620))], [0.01, 0.015, 0.02]);
});

test("a university: in a city or a capital beside its library, three a country, +10% of the R each; a star fort over walls, after the trace italienne", () => {
    const game = tinyGame(), st = game.state, c = AAA(game);
    rich(game);
    assert.match(refused(game, cmd("buyBuilding", { building: "university", settlement: 2 })), /needs a library in 2 first/);
    order(game, cmd("buyBuilding", { building: "library", settlement: 2 }));
    assert.match(refused(game, cmd("buyBuilding", { building: "university", settlement: 2 })), /in a city or a capital/);
    order(game, cmd("buyBuilding", { building: "library", settlement: 1 }));
    const before = economyOf(game, "AAA").rPerYear;
    order(game, cmd("buyBuilding", { building: "university", settlement: 1 }));
    assert.equal(c.treasury, 5000000 - 2 * 75000 - 200000);
    // two libraries and a university: 1 + 0.10 + 0.10 against 1 + 0.10
    assert.ok(Math.abs(economyOf(game, "AAA").rPerYear - before * 1.2 / 1.1) < 1e-6);
    // the fourth university counts for nothing
    for (const id of [2, 3]) Object.assign(st.settlements[id], { library: true, university: true });
    st.settlements[4].owner = "AAA";
    Object.assign(st.settlements[4], { library: true, university: true });
    assert.equal(economyOf(game, "AAA").universities, 3);
    // a star fort: over walls, once the trace italienne is researched
    assert.match(refused(game, cmd("buyBuilding", { building: "starFort", settlement: 1 })), /built over walls/);
    order(game, cmd("buyBuilding", { building: "walls", settlement: 1 }));
    assert.match(refused(game, cmd("buyBuilding", { building: "starFort", settlement: 1 })), /needs the trace italienne/);
    c.techs.push("handCannons", "arquebuses", "fortifications");
    order(game, cmd("buyBuilding", { building: "starFort", settlement: 1 }));
    assert.deepEqual([st.settlements[1].walls, st.settlements[1].starFort], [true, true]);
});

test("the trace italienne may be researched from 1520, whatever the research", async () => {
    const { dayOf } = await import("../../src/engine/calendar.js");
    const game = tinyGame(), c = AAA(game);
    c.techs.push("handCannons", "arquebuses");
    assert.match(refused(game, cmd("research", { tech: "fortifications" })), /fortifications may be researched from 1520/);
    game.state.day = dayOf(1520);
    order(game, cmd("research", { tech: "fortifications" }));
    assert.equal(c.target, "fortifications");
});
