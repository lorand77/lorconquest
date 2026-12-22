// Money, people and research (RULES.md §2, §4, §9) on the tiny map. AAA has settlements 1 (a city on a river), 2 and
// 3: 40,000 people and, at the start, 1,600 soldiers in garrisons (800 + 400 + 400), so 38,400 civilians at tax 2.
import test from "node:test";
import assert from "node:assert/strict";
import { armyCapOf, economyOf, navyCapOf } from "../../src/engine/index.js";
import { growthCeiling, peopleCeiling } from "../../src/engine/economy.js";
import { CAPITAL_SOLDIERS, CORING_DAYS } from "../../src/engine/costs.js";
import { tinyGame, setArmy, runTo, order, refused } from "../helpers/tiny.js";

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const AAA = (game) => game.state.countries.AAA;

test("a country's money at the start, worked out by hand", () => {
    const game = tinyGame(), e = economyOf(game, "AAA");
    assert.deepEqual([e.pop, e.soldiers, e.civilians], [40000, 1600, 38400]);
    assert.equal(e.settlementMoney, 86800);                                // 38,400 civilians × tax 2, and the capital's 10,000
    assert.equal(e.capitalMoney, 10000);
    assert.equal(e.upkeep, 8000);                                          // 1,600 soldiers × 5
    assert.equal(e.moneyPerYear, 78800);
    assert.equal(e.rPerYear, 2 * 0.5 * 78800 + 10000);                    // investable at 50% plus the flat x10K
    assert.deepEqual([e.armyCap, e.navyCap, e.loanLimit], [2000 + CAPITAL_SOLDIERS, 1000, 173600]);   // 5% of 40,000 and the capital's own
    assert.equal(AAA(game).treasury, 80000);
    assert.deepEqual([armyCapOf(game.state, "AAA"), navyCapOf(game.state, "AAA")], [2000 + CAPITAL_SOLDIERS, 1000]);
    // a country that has lost its capital has neither (a new one is named by the computer, or the player, later)
    game.state.settlements[1].owner = "BBB";
    assert.equal(economyOf(game, "AAA").capitalMoney, 0);
    assert.equal(armyCapOf(game.state, "AAA"), 0.05 * 20000);
});

test("tax: core civilians pay it, non-core half as they grow compliant, a workshop 7000, a market +15% of the lot", () => {
    const game = tinyGame(), three = game.state.settlements[3];
    game.state.countries.AAA.tax = 3;
    assert.equal(economyOf(game, "AAA").settlementMoney, 115200 + 10000);  // 50% more, but not of the capital's 10,000
    game.state.countries.AAA.tax = 2;
    three.cores = [];
    assert.equal(economyOf(game, "AAA").settlementMoney, 67600, "taken today: settlement 3 pays nothing yet");
    three.heldSince = -CORING_DAYS / 2;
    assert.equal(economyOf(game, "AAA").settlementMoney, 67600 + 4800, "10 years held: half its non-core half");
    three.heldSince = -2 * CORING_DAYS;
    assert.equal(economyOf(game, "AAA").settlementMoney, 77200, "20 years and more: its 9,600 civilians pay half");
    three.cores = ["AAA"];
    three.heldSince = 0;
    assert.equal(economyOf(game, "AAA").settlementMoney, 86800, "a core pays in full however lately taken (retaken)");
    game.state.settlements[2].workshop = true;
    assert.equal(economyOf(game, "AAA").settlementMoney, 93800);
    game.state.settlements[2].market = true;
    assert.equal(economyOf(game, "AAA").settlementMoney, 86800 - 19200 + (19200 + 7000) * 1.15);
});

test("conscription law, harvest, mercenaries and loans change the money per year", () => {
    const game = tinyGame(), c = AAA(game);
    c.law = "mass";
    assert.equal(economyOf(game, "AAA").settlementMoney, 86800 * 0.85);   // −15% of settlement money only, the capital's too
    assert.equal(economyOf(game, "AAA").upkeep, 8000);
    c.law = "feudal";
    c.harvest = true;
    close(economyOf(game, "AAA").settlementMoney, 86800 * 1.1);
    c.harvest = false;
    setArmy(game, 2, { swords: 300, pikes: 100 }).mercs = 100;
    let e = economyOf(game, "AAA");
    assert.deepEqual([e.soldiers, e.mercenaries, e.mercenaryUpkeep], [1500, 100, 1500]);   // mercenaries are not soldiers or civilians
    c.loans = 100000;
    e = economyOf(game, "AAA");
    assert.equal(e.interest, 8000);
    close(e.moneyPerYear, e.settlementMoney - 1500 * 5 - 1500 - 8000);
});

test("rebels and crew under arms are not civilians", () => {
    const game = tinyGame();
    game.state.countries.REB1 = { code: "REB1", rebel: true, of: "AAA", treasury: 0 };
    game.state.armies[99] = { id: 99, owner: "REB1", men: { unarmed: 0, stone: 0, swords: 1200, pikes: 0, cavalry: 0, handCannons: 0, arquebuses: 0, muskets: 0 }, mercs: 0, cannons: 0, crew: 0, at: "1", march: null, path: [], storm: false, retreating: false, relief: false, arrived: 0 };
    const e = economyOf(game, "AAA");
    assert.deepEqual([e.rebels, e.civilians], [1200, 37200]);
    setArmy(game, 2, { swords: 100, crew: 300 });
    assert.equal(economyOf(game, "AAA").soldiers, 1600 - 400 + 400);       // crew are soldiers
});

test("each month pays a twelfth of the year; the slider moves money to research and back", () => {
    for (const [slider, share] of [[50, 1], [100, 0], [0, 2]]) {
        const game = tinyGame(), c = AAA(game), start = c.treasury;
        c.slider = slider;
        runTo(game, 31);                                                   // 1 February: the first monthly step
        const e = economyOf(game, "AAA"), m = e.moneyPerYear / 12;
        close(c.treasury - start, m * share, 1e-9);
        close(c.r, (2 * slider / 100 * m + 10000 / 12) * (1 + 0), 1e-9);   // the flat x10K comes whatever the slider says
    }
});

test("libraries add 5% each to research, up to ten", () => {
    const game = tinyGame();
    for (const id of [1, 2, 3]) game.state.settlements[id].library = true;
    runTo(game, 31);
    const e = economyOf(game, "AAA"), m = e.moneyPerYear / 12;
    close(AAA(game).r, (m + 10000 / 12) * 1.15, 1e-9);
    assert.equal(e.libraries, 3);
});

test("a country with no money to invest researches only the flat x10K", () => {
    const game = tinyGame(), c = AAA(game);
    c.slider = 100;
    c.loans = 2000000;                                                     // interest far over its income
    runTo(game, 31);
    const e = economyOf(game, "AAA");
    assert.ok(e.moneyPerYear < 0);
    close(c.r, 10000 / 12, 1e-9);
    assert.ok(c.treasury < 80000);                                         // the treasury takes the loss
});

test("the bank pays 0.25% a month, into the deposit, never into research", () => {
    const game = tinyGame(), c = AAA(game);
    order(game, { type: "deposit", country: "AAA", amount: 40000 });
    assert.deepEqual([c.treasury, c.bank], [40000, 40000]);
    runTo(game, 31);
    close(c.bank, 40100);
    order(game, { type: "withdraw", country: "AAA", amount: 100 });
    close(c.bank, 40000);
});

test("people grow 1% a year, half a percent more on a river or the coast", () => {
    const game = tinyGame();
    runTo(game, 31);
    close(game.state.settlements[2].pop, 10000 * (1 + 0.01 / 12));        // inland
    close(game.state.settlements[1].pop, 20000 * (1 + 0.015 / 12));       // a river and a port
    close(game.state.settlements[4].pop, 20000 * (1 + 0.015 / 12));       // a port
});

test("a scenario's ceiling on growth: the rate falls by the share of it still empty, and stops there; none set, none at all", () => {
    const game = tinyGame(1, (sc) => { sc.growthCeiling = { inland: 2, water: 2.5 }; });
    assert.equal(growthCeiling(game, 2), 20000);                          // inland, 10,000 at the start
    assert.equal(growthCeiling(game, 1), 50000);                          // a river and a port, 20,000
    game.state.settlements[2].pop = 15000;                                 // a quarter of the way short of 20,000
    game.state.settlements[3].pop = 25000;                                 // past its ceiling (bought): it stays, without growing
    runTo(game, 31);
    close(game.state.settlements[2].pop, 15000 * (1 + 0.01 * 0.25 / 12));
    assert.equal(game.state.settlements[3].pop, 25000);
    close(game.state.settlements[1].pop, 20000 * (1 + 0.015 * (1 - 20000 / 50000) / 12));
    assert.equal(growthCeiling(tinyGame(), 2), null);                      // no table: growth without end, as before
    // a region of its own: its multiple for all its towns, inland or not
    const regional = tinyGame(1, (sc) => { sc.growthCeiling = { inland: 2, water: 2.5, regions: [{ name: "Ones", towns: [1, 2], times: 5 }] }; });
    assert.deepEqual([1, 2, 3].map((id) => growthCeiling(regional, id)), [100000, 50000, 20000]);
});

test("a scenario's ceiling for colonies and for the towns the Great Dying strikes; buying fills a town no further than its growth may", () => {
    const game = tinyGame(1, (sc) => {
        sc.growthCeiling = { inland: 2, water: 2.5, colony: 5000, dying: true };
        sc.dying = [{ name: "the west", peoples: ["BBB"], first: 0.15, then: 0.03, from: [] }];
    });
    const st = game.state;
    assert.equal(growthCeiling(game, 5), 20000);                          // BBB's town, before its epidemic
    st.dying = { "the west": 0 };                                          // begun: what its thirty years leave of 10,000
    close(growthCeiling(game, 5), 10000 * 0.85 ** 2 * 0.97 ** 28);
    assert.equal(growthCeiling(game, 2), 20000);                          // AAA's people are not struck
    st.settlements[3].founded = 0;                                         // a colony: its own number
    assert.equal(growthCeiling(game, 3), 5000);
    assert.equal(peopleCeiling(game, 3), 5000);                            // and buying stops there
    assert.equal(peopleCeiling(game, 2), 20000);                           // a town's 20,000 the lower of the two
    close(peopleCeiling(game, 5), 10000 * 0.85 ** 2 * 0.97 ** 28);
    assert.equal(peopleCeiling(tinyGame(), 3), 20000);                    // no table: the kind's alone
});

test("research: the target unlocks when R covers its cost, which is taken from R; a tech needs its parent", () => {
    const game = tinyGame(), c = AAA(game);
    assert.match(refused(game, { type: "research", country: "AAA", tech: "arquebuses" }), /needs handCannons/);
    assert.match(refused(game, { type: "research", country: "AAA", tech: "swords" }), /no tech|already/);
    c.r = 1499000;
    order(game, { type: "research", country: "AAA", tech: "handCannons" });
    assert.equal(c.target, "handCannons");
    const events = runTo(game, 31);                                        // a month's research tops it up past 1.5M
    assert.deepEqual(events.filter((e) => e.type === "tech").map((e) => [e.country, e.tech]), [["AAA", "handCannons"]]);
    assert.ok(c.techs.includes("handCannons") && c.target === null);
    assert.ok(c.r > 0 && c.r < 10000);
    c.r = 3000000;                                                         // already enough: unlocks at once
    const [ev] = order(game, { type: "research", country: "AAA", tech: "arquebuses" });
    assert.equal(ev.tech, "arquebuses");
    assert.equal(c.r, 1000000);
});

test("unpaid mercenaries desert, 10% a month while the treasury is below zero", () => {
    const game = tinyGame(), c = AAA(game);
    setArmy(game, 2, { swords: 100, pikes: 300 }).mercs = 300;
    c.treasury = -1000;
    const events = runTo(game, 31);
    assert.deepEqual(events.filter((e) => e.type === "desertion").map((e) => e.men), [30]);
    assert.deepEqual([game.state.armies[2].mercs, game.state.armies[2].men.pikes], [270, 270]);   // their pikes went with them
});

test("debt: the clock starts below zero; after 10 years a debt over pop × 10 sells buildings first", () => {
    const game = tinyGame(), c = AAA(game);
    c.treasury = -300000;                                                  // under pop × 10 = 400,000
    runTo(game, 31);
    assert.equal(c.debtSince, 31);
    c.debtSince = game.day - 3650;
    runTo(game, 62);
    assert.ok(c.debtSince !== null && c.treasury < 0);                     // nothing is sold: the debt is not over 400,000
    for (const id of [1, 2, 3]) game.state.settlements[id].walls = true;
    c.treasury = -450000;                                                  // over pop × 10 = 400,000 even after a month's income
    const events = runTo(game, 90);
    const bankrupt = events.filter((e) => e.type === "bankruptcy");
    assert.equal(bankrupt.length, 1);
    assert.equal(bankrupt[0].buildings, 3);                                // three walls at 0.1M each...
    assert.deepEqual([1, 2, 3].map((id) => game.state.settlements[id].walls), [false, false, false]);
    assert.equal(bankrupt[0].weapons, 1600);                               // ...then the garrisons' swords, still short
    assert.equal(game.state.armies[1].men.unarmed, 800);
});

test("a repaid debt stops the clock", () => {
    const game = tinyGame(), c = AAA(game);
    c.treasury = -100;
    runTo(game, 31);
    assert.equal(c.debtSince, null);                                       // a month's income paid it off
});

test("a settlement becomes core after 20 years held and a courthouse", () => {
    const game = tinyGame(), s = game.state.settlements[3];
    s.cores = [];
    s.heldSince = -7300 + 90;                                              // 20 years on 1 April 1440
    runTo(game, 31);
    assert.deepEqual(s.cores, []);                                         // no courthouse
    s.courthouse = true;
    runTo(game, 59);
    assert.deepEqual(s.cores, []);                                         // 19.9 years
    runTo(game, 90);
    assert.deepEqual(s.cores, ["AAA"]);
});

// RULES.md §6, Treasure: Six (CCC's) made a treasure of 50,000, Five (BBB's) a silver mine of 30,000 a year from 1441
const treasured = () => tinyGame(1, (sc) => { sc.settlements[5].treasure = 50000; sc.settlements[4].silver = 30000; sc.settlements[4].silverFrom = 1441; });

test("a treasure is the taker's when its lords of the start lose it by force, each time and only then", async () => {
    const { capture } = await import("../../src/engine/fighting.js");
    const game = treasured(), st = game.state, six = st.settlements[6];
    const before = st.countries.BBB.treasury, events = [];
    capture(game, six, "BBB", events, "storm");
    assert.equal(st.countries.BBB.treasury, before + 50000);
    assert.deepEqual(events.filter((e) => e.type === "treasure").map((e) => [e.settlement, e.country, e.from, e.money]), [[6, "BBB", "CCC", 50000]]);
    const aaa = st.countries.AAA.treasury;
    capture(game, six, "AAA", [], "siege");                                // from BBB, who did not hold it at the start
    assert.equal(st.countries.AAA.treasury, aaa);
    capture(game, six, "CCC", [], "storm");
    const ddd = st.countries.DDD.treasury;
    capture(game, six, "DDD", [], "peace");                                // given in a peace: no gold
    assert.equal(st.countries.DDD.treasury, ddd);
    capture(game, six, "CCC", [], "peace");
    capture(game, six, "BBB", [], "undefended");                           // the lords of the start lose it again
    assert.equal(st.countries.BBB.treasury, before + 100000);
});

test("a silver mine pays whoever holds it from the year it opened, outside tax and law", () => {
    const game = treasured(), plain = tinyGame();
    const money = (g) => economyOf(g, "BBB").settlementMoney;
    assert.equal(money(game), money(plain));                               // 1440: not open yet
    runTo(game, 365); runTo(plain, 365);
    assert.equal(economyOf(game, "BBB").silverMoney, 30000);
    close(money(game), money(plain) + 30000);
    game.state.settlements[5].owner = "AAA"; plain.state.settlements[5].owner = "AAA";
    assert.equal(economyOf(game, "BBB").silverMoney, 0);
    assert.equal(economyOf(game, "AAA").silverMoney, 30000);
});

test("a fur town pays whoever holds it its sum a year, outside tax and law", () => {
    const game = tinyGame(1, (sc) => { sc.settlements[6].fur = 40000; }), plain = tinyGame();      // Seven (DDD's)
    assert.equal(economyOf(game, "DDD").furMoney, 40000);
    close(economyOf(game, "DDD").settlementMoney, economyOf(plain, "DDD").settlementMoney + 40000);
    game.state.settlements[7].owner = "EEE";
    assert.deepEqual([economyOf(game, "DDD").furMoney, economyOf(game, "EEE").furMoney], [0, 40000]);
});

test("a scenario's country that sees only a share of its tax: that share of the tax, the workshops and the capital's own in full", () => {
    const plain = tinyGame(), game = tinyGame(1, (sc) => { sc.countries.find((c) => c.code === "AAA").revenue = 0.6; });
    const a = economyOf(plain, "AAA"), b = economyOf(game, "AAA");
    close(b.settlementMoney - b.capitalMoney, 0.6 * (a.settlementMoney - a.capitalMoney));   // 38,400 × 2 × 0.6
    assert.equal(b.capitalMoney, a.capitalMoney);
    assert.equal(economyOf(game, "BBB").settlementMoney, economyOf(plain, "BBB").settlementMoney);
});

test("a treasure is the newcomers' prize: none for one of the land's own peoples, those without immunity", async () => {
    const { capture } = await import("../../src/engine/fighting.js");
    const game = tinyGame(1, (sc) => { sc.settlements[5].treasure = 50000; sc.dying = [{ name: "here", peoples: ["BBB", "CCC"], first: 0.1, then: 0.03, from: [] }]; }), st = game.state;
    const bbb = st.countries.BBB.treasury;
    capture(game, st.settlements[6], "BBB", [], "storm");
    assert.equal(st.countries.BBB.treasury, bbb);
    capture(game, st.settlements[6], "CCC", [], "storm");
    const aaa = st.countries.AAA.treasury;
    capture(game, st.settlements[6], "AAA", [], "storm");
    assert.equal(st.countries.AAA.treasury, aaa + 50000);
});

test("a plantation pays its holder from its year — only one that sails for the Indies or has a commercial economy", () => {
    const game = tinyGame(1, (sc) => { Object.assign(sc.settlements[6], { crop: "sugar", cropMoney: 40000, cropFrom: 1441 }); }), st = game.state;   // Seven (DDD's)
    assert.equal(economyOf(game, "DDD").cropMoney, 0, "1440: not yet");
    st.day = 365;
    assert.equal(economyOf(game, "DDD").cropMoney, 0, "DDD runs no plantations for Europe");
    st.countries.DDD.commerce = 0;
    assert.equal(economyOf(game, "DDD").cropMoney, 40000);
    st.countries.DDD.commerce = null;
    game.map.indies.add("DDD");
    assert.equal(economyOf(game, "DDD").cropMoney, 40000, "or one that sails for the Indies");
});
