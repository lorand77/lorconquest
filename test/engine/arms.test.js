// Arms and the Great Dying (RULES.md §5, Arms; §11, The Great Dying; src/engine/arms.js) on the tiny map: DDD and EEE made a people
// without steel, horses, cannons or ships, fighting at 60% — DDD borders CCC, which has them all, EEE only DDD — and the two of them
// the people without immunity, their towns 7 and 8.
import test from "node:test";
import assert from "node:assert/strict";
import { DYING_SHARE, DYING_YEARS, YEAR_DAYS, armsOf, lackedArms, learnableArms, techCost } from "../../src/engine/index.js";
import { capture } from "../../src/engine/fighting.js";
import { fight } from "../../src/engine/battle.js";
import { militaryPowerOf } from "../../src/engine/opinion.js";
import { tinyGame, runTo, order, refused } from "../helpers/tiny.js";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const natives = (seed = 1, change = () => {}) => tinyGame(seed, (sc) => {
    for (const c of sc.countries.filter((x) => ["DDD", "EEE"].includes(x.code))) Object.assign(c, { arms: 0.6, without: ["cavalry", "cannons", "cogs"] });
    sc.dying = { peoples: ["DDD", "EEE"] };
    change(sc);
});

test("a people without arms starts without them and fights at its share, on paper and in battle, until it has steel", () => {
    const game = natives(), plain = tinyGame(), st = game.state;
    assert.deepEqual(st.countries.DDD.techs, ["swords", "pikes"]);
    assert.deepEqual(lackedArms(st, "DDD"), ["steel", "cavalry", "cannons", "cogs"]);
    assert.deepEqual([lackedArms(st, "CCC"), armsOf(st, "CCC"), armsOf(st, "DDD")], [[], 1, 0.6]);
    assert.equal(st.countries.CCC.arms, undefined);                               // no key for anyone else
    close(militaryPowerOf(st, "DDD"), 0.6 * militaryPowerOf(plain.state, "DDD"));
    // the same battle, the same dice: DDD's garrison of Seven attacked by CCC's from Six
    const battle = (g) => fight(g, { kind: "field", place: "7", a: [g.state.armies[6]], b: [g.state.armies[7]], tie: "b" });
    const a = battle(natives()), b = battle(tinyGame());
    close(a.b.power, 0.6 * b.b.power);
    close(a.a.power, b.a.power);
    st.countries.DDD.techs.push("steel");
    assert.equal(armsOf(st, "DDD"), 1);
});

test("arms are learnt only from a neighbour or an enemy that has them, before any other research", () => {
    const game = natives(), st = game.state;
    assert.deepEqual(learnableArms(game, "DDD"), ["steel", "cavalry", "cannons", "cogs"]);   // CCC, next door
    assert.deepEqual(learnableArms(game, "EEE"), []);                                         // only DDD, as unarmed as itself
    assert.match(refused(game, { type: "research", country: "EEE", tech: "steel" }), /learnt from those who have it/);
    assert.match(refused(game, { type: "research", country: "DDD", tech: "handCannons" }), /first learn what the others fight with/);
    assert.match(refused(game, { type: "research", country: "CCC", tech: "steel" }), /no tech steel/);
    order(game, { type: "declareWar", country: "AAA", target: "EEE" });
    assert.deepEqual(learnableArms(game, "EEE"), ["steel", "cavalry", "cannons", "cogs"]);   // an enemy teaches too
    st.countries.DDD.r = techCost(game, "steel") + 1;
    order(game, { type: "research", country: "DDD", tech: "steel" });
    assert.ok(st.countries.DDD.techs.includes("steel"));
    assert.deepEqual([armsOf(st, "DDD"), st.countries.DDD.target], [1, null]);
});

test("the Great Dying: from the first outsider to take one of their towns, theirs lose a share of their people each year, whoever holds them", () => {
    const game = natives(), st = game.state, events = [];
    capture(game, st.settlements[8], "DDD", events, "storm");                   // one of their own: nothing
    assert.equal(st.dying, undefined);
    capture(game, st.settlements[7], "CCC", events, "storm");
    assert.equal(st.dying, 0);
    assert.deepEqual(events.filter((e) => e.type === "epidemic").map((e) => [e.country, e.settlement]), [["CCC", 7]]);
    capture(game, st.settlements[7], "BBB", events, "storm");                   // once only
    assert.equal(events.filter((e) => e.type === "epidemic").length, 1);
    const [seven, eight, six] = [7, 8, 6].map((id) => st.settlements[id].pop);
    const year = runTo(game, YEAR_DAYS).filter((e) => e.type === "dying");
    assert.equal(year.length, 1);
    assert.ok(year[0].dead > (seven + eight) * DYING_SHARE * 0.99);
    for (const [id, was] of [[7, seven], [8, eight]]) assert.ok(st.settlements[id].pop < was);   // a year's growth is no match for it
    assert.ok(st.settlements[6].pop > six);                                         // CCC's own people grow
    const late = runTo(game, (DYING_YEARS + 2) * YEAR_DAYS).filter((e) => e.type === "dying");
    assert.equal(late.length, DYING_YEARS - 1);                                     // thirty years, and no more
});

test("no Great Dying on a map without peoples without immunity", () => {
    const game = tinyGame(), st = game.state;
    capture(game, st.settlements[7], "CCC", [], "storm");
    assert.equal(st.dying, undefined);
});
