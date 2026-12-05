// Arms and the Great Dying (RULES.md §5, Arms; §11, The Great Dying; src/engine/arms.js) on the tiny map: DDD and EEE made a people
// without steel, swords, pikes, horses, cannons or ships — their garrisons of stone (×0.5 a man), and fighting at 60% besides — DDD
// borders CCC, which has them all, EEE only DDD — and the two of them peoples without immunity, their towns 7 and 8, each a region
// of its own: DDD's ("west") losing 15% a year for two years and then 3%, EEE's ("east") 30% and then 8%, the disease reaching the
// east a year after the west.
import test from "node:test";
import assert from "node:assert/strict";
import { DYING_FIRST_YEARS, DYING_YEARS, YEAR_DAYS, armsOf, lackedArms, learnableArms, techCost } from "../../src/engine/index.js";
import { capture } from "../../src/engine/fighting.js";
import { fight } from "../../src/engine/battle.js";
import { militaryPowerOf } from "../../src/engine/opinion.js";
import { tinyGame, runTo, order, refused } from "../helpers/tiny.js";
import * as events from "../../src/engine/events.js";
const awaitless = () => events;

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const natives = (seed = 1, change = () => {}) => tinyGame(seed, (sc) => {
    for (const c of sc.countries.filter((x) => ["DDD", "EEE"].includes(x.code))) Object.assign(c, { arms: 0.6, without: ["swords", "pikes", "cavalry", "cannons", "cogs"] });
    sc.dying = [{ name: "west", peoples: ["DDD"], first: 0.15, then: 0.03, from: [] }, { name: "east", peoples: ["EEE"], first: 0.3, then: 0.08, from: [{ region: "west", years: 1 }] }];
    change(sc);
});

test("a people without arms starts without them and fights at its share, on paper and in battle, until it has steel", () => {
    const game = natives(), plain = tinyGame(), st = game.state;
    assert.deepEqual(st.countries.DDD.techs, ["stone"]);                         // no swords or pikes: they come with steel
    assert.deepEqual([st.armies[7].men.stone, st.armies[7].men.swords, st.armies[6].men.swords], [400, 0, 400]);   // a garrison of stone
    assert.deepEqual(lackedArms(st, "DDD"), ["steel", "cavalry", "cannons", "cogs"]);
    assert.deepEqual([lackedArms(st, "CCC"), armsOf(st, "CCC"), armsOf(st, "DDD")], [[], 1, 0.6]);
    assert.equal(st.countries.CCC.arms, undefined);                               // no key for anyone else
    close(militaryPowerOf(st, "DDD"), 0.6 * 0.5 * militaryPowerOf(plain.state, "DDD"));     // its share, and stone for swords
    // the same battle, the same dice: DDD's garrison of Seven attacked by CCC's from Six
    const battle = (g) => fight(g, { kind: "field", place: "7", a: [g.state.armies[6]], b: [g.state.armies[7]], tie: "b" });
    const a = battle(natives()), b = battle(tinyGame());
    close(a.b.power, 0.6 * 0.5 * b.b.power);
    close(a.a.power, b.a.power);
    st.countries.DDD.techs.push("steel");
    assert.equal(armsOf(st, "DDD"), 1);
    close(militaryPowerOf(st, "DDD"), 0.5 * militaryPowerOf(plain.state, "DDD"));         // steel lifts the share; the stone stays till re-armed
});

test("arms are learnt only from a neighbour by land that has them, before any other research — a war from afar teaches nothing", () => {
    const game = natives(), st = game.state;
    assert.deepEqual(learnableArms(game, "DDD"), ["steel", "cavalry", "cannons", "cogs"]);   // CCC, next door
    assert.deepEqual(learnableArms(game, "EEE"), []);                                         // only DDD, as unarmed as itself
    assert.match(refused(game, { type: "research", country: "EEE", tech: "steel" }), /learnt from those who have it/);
    assert.match(refused(game, { type: "research", country: "DDD", tech: "handCannons" }), /first learn what the others fight with/);
    assert.match(refused(game, { type: "research", country: "CCC", tech: "steel" }), /no tech steel/);
    order(game, { type: "declareWar", country: "AAA", target: "EEE" });
    assert.deepEqual(learnableArms(game, "EEE"), []);                                         // AAA, at war but nowhere near: nothing
    st.countries.DDD.r = techCost(game, "steel") + 1;
    order(game, { type: "research", country: "DDD", tech: "steel" });
    assert.ok(st.countries.DDD.techs.includes("steel"));
    assert.ok(["swords", "pikes"].every((w) => st.countries.DDD.techs.includes(w)));   // its swords and pikes with it
    assert.deepEqual([armsOf(st, "DDD"), st.countries.DDD.target], [1, null]);
});

test("a people without steel raises no pikes and hires no mercenaries", () => {
    const game = natives(), st = game.state;
    st.countries.DDD.treasury = 1e7;
    assert.match(refused(game, { type: "raise", country: "DDD", settlement: 7, kind: "soldiers", hundreds: 1, weapon: "pikes" }), /pikes is not unlocked yet/);
    assert.match(refused(game, { type: "hireMercenaries", country: "DDD", settlement: 7, lots: 1 }), /no company of mercenaries serves a people without steel/);
    st.countries.DDD.techs.push("steel", "swords", "pikes");                       // steel learnt: swords and pikes with it
    const r = game.command({ type: "hireMercenaries", country: "DDD", settlement: 7, lots: 1 });
    assert.ok(r.ok || !/without steel/.test(r.error));
});

test("the Great Dying, region by region: from the first outsider to take one of its towns, or a neighbour's years after, its towns lose their shares", () => {
    const game = natives(), st = game.state, events = [];
    capture(game, st.settlements[8], "DDD", events, "storm");                   // one of their own: nothing
    assert.equal(st.dying, undefined);
    capture(game, st.settlements[7], "CCC", events, "storm");
    assert.deepEqual(st.dying, { west: 0 });                                      // the west only
    assert.deepEqual(events.filter((e) => e.type === "epidemic").map((e) => [e.country, e.settlement, e.region]), [["CCC", 7, "west"]]);
    capture(game, st.settlements[7], "BBB", events, "storm");                   // once only
    assert.equal(events.filter((e) => e.type === "epidemic").length, 1);
    const [seven, eight, six] = [7, 8, 6].map((id) => st.settlements[id].pop);
    const dead = (a, b) => st.settlements[7].pop * a / (1 - a) + st.settlements[8].pop * b / (1 - b);
    // 1441: the west's first share; the east catches it that day, a year after the west — its own count from then
    let year = runTo(game, YEAR_DAYS);
    close(year.find((e) => e.type === "dying").dead, dead(0.15, 0), 0.01);
    assert.deepEqual(year.filter((e) => e.type === "epidemic").map((e) => [e.region, e.spread]), [["east", true]]);
    assert.deepEqual(st.dying, { west: 0, east: YEAR_DAYS });
    year = runTo(game, 2 * YEAR_DAYS);                                           // 1442: the west's second hard year, the east's first
    close(year.find((e) => e.type === "dying").dead, dead(0.15, 0.3), 0.01);
    year = runTo(game, 3 * YEAR_DAYS);                                           // 1443: the west lighter, the east still hard
    close(year.find((e) => e.type === "dying").dead, dead(0.03, 0.3), 0.01);
    for (const [id, was] of [[7, seven], [8, eight]]) assert.ok(st.settlements[id].pop < was);   // a year's growth is no match for it
    assert.ok(st.settlements[6].pop > six);                                         // CCC's own people grow
    const late = runTo(game, (DYING_YEARS + 3) * YEAR_DAYS).filter((e) => e.type === "dying");
    assert.equal(late.length, DYING_YEARS + 1 - 3);                               // thirty years each, the east's a year behind
});

test("the Great Dying begins when an outsider's army first reaches one of their towns, before it takes any", () => {
    const game = natives(), st = game.state;
    order(game, { type: "declareWar", country: "CCC", target: "DDD" });
    order(game, { type: "move", country: "CCC", army: 6, to: "7" });
    const events = runTo(game, 60);
    assert.deepEqual(events.filter((e) => e.type === "epidemic").map((e) => [e.country, e.settlement]), [["CCC", 7]]);
    assert.equal(st.settlements[7].owner, "DDD");                                  // a siege, not yet a capture
    assert.ok(st.dying.west > 0 && st.dying.west <= 60 && st.dying.east === undefined);
});

test("no Great Dying on a map without peoples without immunity", () => {
    const game = tinyGame(), st = game.state;
    capture(game, st.settlements[7], "CCC", [], "storm");
    assert.equal(st.dying, undefined);
});

test("rebels risen from a people without immunity, and the state they become, are that people: no Great Dying from them, no treasure", async () => {
    const { withoutImmunity } = await import("../../src/engine/arms.js");
    const game = natives(), st = game.state;
    st.countries.REB9 = { ...st.countries.CCC, code: "REB9", rebel: false, risen: { code: "PRS", of: "EEE", day: 0 } };
    st.countries.REB8 = { ...st.countries.CCC, code: "REB8", rebel: false, risen: { code: "PRC", of: "CCC", day: 0 } };
    assert.deepEqual(["DDD", "REB9", "CCC", "REB8"].map((c) => withoutImmunity(game, c)), [true, true, false, false]);
    capture(game, st.settlements[7], "REB9", [], "storm");
    assert.equal(st.dying, undefined);
});

test("steel, cannons and ships are learnt only from the Old World; horses from anyone who has them", () => {
    const game = natives(), st = game.state;
    st.countries.DDD.techs.push("steel", "pikes", "cavalry", "cannons", "cogs");          // DDD has learnt everything from CCC
    assert.deepEqual(learnableArms(game, "EEE"), ["cavalry"]);                           // its neighbour EEE: only the horses
    st.settlements[7].owner = "CCC";                                                      // an Old World country next door teaches it all
    assert.deepEqual(learnableArms(game, "EEE"), ["steel", "cavalry", "cannons", "cogs"]);
});

test("a people without steel banks no research while it has nothing to learn, nor deals with bankers", () => {
    const game = natives(), st = game.state;
    runTo(game, 31);
    assert.deepEqual([st.countries.EEE.r, st.countries.DDD.r > 0], [0, true]);     // EEE, next to DDD alone: nothing to learn, nothing banked
    st.countries.EEE.treasury = 1e6;
    assert.match(refused(game, { type: "borrow", country: "EEE", chunks: 1 }), /no banker/);
    assert.match(refused(game, { type: "deposit", country: "EEE", amount: 1000 }), /no banker/);
    st.settlements[7].owner = "CCC";                                                // an Old World neighbour: lessons, and research
    runTo(game, 62);
    assert.ok(st.countries.EEE.r > 0);
});

test("the risen of a people without steel take up stone", () => {
    const game = natives(), st = game.state;
    const { uprising } = awaitless();
    uprising(game, "DDD", []);
    const rebels = Object.values(st.armies).filter((x) => st.countries[x.owner]?.rebel);
    assert.ok(rebels.length && rebels.every((x) => x.men.stone > 0 && x.men.swords === 0));
});

test("a people with nothing to learn: its slider moves no money, and no people are bought for it", () => {
    const game = natives(), plain = tinyGame(1, (sc) => { for (const c of sc.countries.filter((x) => x.code === "EEE")) Object.assign(c, {}); }), st = game.state;
    st.countries.EEE.slider = 0;
    plain.state.countries.EEE.slider = 0;
    const t0 = st.countries.EEE.treasury, p0 = plain.state.countries.EEE.treasury;
    runTo(game, 31); runTo(plain, 31);
    assert.ok(st.countries.EEE.treasury - t0 < plain.state.countries.EEE.treasury - p0);   // no double money at 0%
    st.countries.EEE.treasury = 1e6;
    assert.match(refused(game, { type: "buyPeople", country: "EEE", lots: 1 }), /no settlers/);
});

test("the Great Dying thins their armies too, at their people's share, wherever they stand", () => {
    const game = natives(), st = game.state;
    st.dying = 0;                    // begun on the first day — one date for every region, as a game saved before the regions has it
    const events = runTo(game, YEAR_DAYS);
    assert.deepEqual([st.armies[7].men.stone, st.armies[8].men.stone, st.armies[6].men.swords], [340, 280, 400]);   // −15%, −30%; CCC's untouched
    assert.equal(events.find((e) => e.type === "dying").soldiers, 60 + 120);
});

test("a player's view of the game carries every people's share, so the screen shows what it must learn", async () => {
    const { viewFor } = await import("../../src/game/view.js");
    const { lackedArms: lacked } = await import("../../src/engine/arms.js");
    const game = natives(), view = viewFor(game.state, "DDD");
    assert.deepEqual([view.countries.DDD.arms, view.countries.EEE.arms, view.countries.CCC.arms], [0.6, 0.6, undefined]);
    assert.deepEqual(lacked(view, "DDD"), ["steel", "cavalry", "cannons", "cogs"]);      // its own techs it sees: its lessons
});

test("a people of iron, started only without horses and cannons: swords as anyone, research as usual, its lessons besides", async () => {
    const { researchIdle } = await import("../../src/engine/arms.js");
    const game = tinyGame(1, (sc) => { Object.assign(sc.countries.find((c) => c.code === "DDD"), { arms: 1, without: ["cavalry", "cannons"] }); }), st = game.state;
    assert.deepEqual(st.countries.DDD.techs, ["swords", "pikes", "cogs"]);
    assert.deepEqual([st.armies[7].men.swords, st.armies[7].men.stone, armsOf(st, "DDD")], [400, 0, 1]);
    assert.deepEqual(lackedArms(st, "DDD"), ["cavalry", "cannons"]);                  // no steel to learn: it has iron
    assert.deepEqual(learnableArms(game, "DDD"), ["cavalry", "cannons"]);             // from CCC next door
    assert.equal(researchIdle(game, "DDD"), false);
    st.countries.DDD.treasury = 1e7;
    order(game, { type: "research", country: "DDD", tech: "handCannons" });            // its guns, without waiting for horses
    assert.equal(st.countries.DDD.target, "handCannons");
    order(game, { type: "hireMercenaries", country: "DDD", settlement: 7, lots: 1 });   // and companies, bankers, settlers as anyone
    order(game, { type: "borrow", country: "DDD", chunks: 1 });
});

test("a people with iron learns what it lacks by sea too — from ships in a zone of its ports — but a people without steel only by land", async () => {
    const { giveFleet } = await import("../helpers/tiny.js");
    // AAA, BBB and CCC with iron but no cannons or ships; BBB\x27s port Four lies in the south. DDD, far off, has everything
    const ironed = (without) => tinyGame(1, (sc) => {
        for (const c of sc.countries.filter((x) => ["AAA", "BBB", "CCC"].includes(x.code))) Object.assign(c, { arms: 0.8, without: c.code === "BBB" ? without : ["cannons", "cogs"] });
    });
    let game = ironed(["cannons", "cogs"]);
    assert.deepEqual(learnableArms(game, "BBB"), [], "its neighbours by land lack them too");
    giveFleet(game, "DDD", { cogs: 10 }, null, "south");                        // DDD\x27s ships in the zone of Four
    assert.deepEqual(learnableArms(game, "BBB"), ["cannons", "cogs"]);
    game = ironed(["swords", "pikes", "cannons", "cogs"]);                        // without steel: the sea teaches it nothing
    giveFleet(game, "DDD", { cogs: 10 }, null, "south");
    assert.deepEqual(learnableArms(game, "BBB"), []);
});
