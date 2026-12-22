// Rivals and the spread of ideas (RULES.md §4; research.js): where a scenario's Research says so, rivals of a military power between
// half and twice one's own add 10% each to research, up to 50%; a technology costs 10% less for each contact that has it, down to half.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, economyOf, techCost } from "../../src/engine/index.js";
import { contactsOf, researchMonth, rivalBonus, rivalsOf, spreadShare, techsOf } from "../../src/engine/research.js";
import { dayOf } from "../../src/engine/calendar.js";
import { viewFor } from "../../src/game/view.js";
import { giveFleet, tinyScenario } from "../helpers/tiny.js";

const withResearch = () => { const sc = tinyScenario(); sc.research = { rivals: true, spread: true }; return sc; };

test("rivals: neighbours and enemies of between half and twice one's power, 10% each", () => {
    const game = Game.create(withResearch());
    // AAA (1200 + 400 swords: 1600) borders BBB (1200); CCC (400) is BBB's neighbour, a third of BBB's power
    assert.deepEqual(rivalsOf(game, "AAA"), ["BBB"]);
    assert.deepEqual(rivalsOf(game, "BBB"), ["AAA"]);
    assert.deepEqual(game.state.countries.AAA.rivals, ["BBB"]);
    assert.equal(rivalBonus(game.state.countries.AAA), 0.1);
    // CCC: BBB is three times its power, DDD as strong: one rival
    assert.deepEqual(rivalsOf(game, "CCC"), ["DDD"]);
    // its R a year carries the bonus beside the libraries'
    const e = economyOf(game, "AAA");
    assert.equal(e.rivalry, 0.1);
    assert.ok(Math.abs(e.rPerYear - (2 * 0.5 * e.investable + 10000) * 1.1) < 1e-6);
    // an enemy far away counts as a rival too
    game.state.wars.push("AAA|EEE");
    game.state.armies[8].men.swords = 1000;
    assert.deepEqual(rivalsOf(game, "AAA"), ["BBB", "EEE"]);
    // never more than 50%
    assert.equal(rivalBonus({ rivals: ["A", "B", "C", "D", "E", "F", "G"] }), 0.5);
});

test("ideas spread: 10% off a technology for each contact that has it, down to half", () => {
    const game = Game.create(withResearch());
    // AAA's contacts: BBB by land, CCC by the strait Three–Six; the ports One (north) and Four (south) are on different seas
    assert.deepEqual(contactsOf(game, "AAA"), ["BBB", "CCC"]);
    const full = techCost(game, "muskets");
    assert.equal(techCost(game, "muskets", "AAA"), full);
    game.state.countries.BBB.techs.push("muskets");
    researchMonth(game);
    assert.deepEqual(game.state.countries.AAA.known, { muskets: 1 });
    assert.equal(techCost(game, "muskets", "AAA"), full * 0.9);
    game.state.countries.CCC.techs.push("muskets");
    researchMonth(game);
    assert.equal(techCost(game, "muskets", "AAA"), full * 0.8);
    assert.equal(spreadShare({ known: { muskets: 9 } }, "muskets"), 0.5);
    assert.equal(spreadShare({ known: { cannons: 3 } }, "cannons"), 1);              // a people's arms: not cheapened
    // the research unlocks at the discounted cost
    const c = game.state.countries.AAA;
    c.techs.push("handCannons", "arquebuses");
    c.target = "muskets";
    c.r = full * 0.8;
    game.state.day = 30;
    game.advance();
    assert.ok(c.techs.includes("muskets"));
});

test("a map without them: no rivals, no discount, nothing kept", () => {
    const game = Game.create(tinyScenario());
    assert.equal(game.state.countries.AAA.rivals, undefined);
    assert.equal(game.state.countries.AAA.known, undefined);
    assert.equal(economyOf(game, "AAA").rivalry, 0);
    game.state.countries.BBB.techs.push("muskets");
    assert.equal(techCost(game, "muskets", "AAA"), techCost(game, "muskets"));
});

test("one's rivals and what one's contacts know are one's own", () => {
    const game = Game.create(withResearch());
    const v = viewFor(game.state, "AAA");
    assert.deepEqual(v.countries.AAA.rivals, ["BBB"]);
    assert.equal(v.countries.BBB.rivals, undefined);
    assert.equal(v.countries.BBB.known, undefined);
});

test("libraries by the share of the land, and the years a technology waits for", () => {
    const sc = withResearch();
    sc.research.libraryShare = true;
    sc.research.from = { arquebuses: 1470 };
    const game = Game.create(sc), st = game.state;
    // AAA: three settlements, a library in one: +50% ÷ 3, besides its rival's 10%
    st.settlements[1].library = true;
    const e = economyOf(game, "AAA");
    assert.ok(Math.abs(e.libraryShare - 1 / 3) < 1e-9);
    assert.ok(Math.abs(e.rPerYear - (2 * 0.5 * e.investable + 10000) * (1 + 0.5 / 3 + 0.1)) < 1e-6);
    // every settlement may have one, past the ten that count elsewhere
    assert.equal(game.command({ type: "buyBuilding", country: "AAA", building: "library", settlement: 2 }).ok, true);
    // arquebuses wait for 1470 on this map; hand cannons do not
    st.countries.AAA.techs.push("handCannons");
    assert.match(game.command({ type: "research", country: "AAA", tech: "arquebuses" }).error, /from 1470/);
    st.day = dayOf(1470);
    assert.equal(game.command({ type: "research", country: "AAA", tech: "arquebuses" }).ok, true);
    assert.equal(techsOf(game).arquebuses.from, 1470);
    assert.equal(techsOf(game).fortifications.from, 1520);
    assert.equal(techsOf(Game.create(tinyScenario())).arquebuses.from, undefined);
});

test("gunpowder: where it was made it is researched freely; elsewhere once a contact has it", () => {
    const sc = withResearch();
    sc.research.gunpowder = { home: ["BBB"], techs: ["arquebuses", "muskets"] };
    const game = Game.create(sc), st = game.state;
    for (const c of ["AAA", "BBB", "EEE"]) st.countries[c].techs.push("handCannons");
    assert.equal(game.command({ type: "research", country: "BBB", tech: "arquebuses" }).ok, true);
    // EEE, far from BBB: closed until one of its contacts has arquebuses
    assert.match(game.command({ type: "research", country: "EEE", tech: "arquebuses" }).error, /learnt from those who have it/);
    assert.match(techsOf(game, "EEE").arquebuses.closed, /learnt from those who have it/, "closed, and why");
    st.countries.BBB.techs.push("arquebuses");
    researchMonth(game);
    assert.match(game.command({ type: "research", country: "EEE", tech: "arquebuses" }).error, /learnt from those who have it/);
    // at war with BBB: an enemy is a contact
    st.wars.push("BBB|EEE");
    researchMonth(game);
    assert.equal(game.command({ type: "research", country: "EEE", tech: "arquebuses" }).ok, true);
    // and so are the ships of another in its seas
    st.wars.length = 0;
    const g2 = Game.create(sc);
    g2.state.countries.BBB.techs.push("handCannons", "arquebuses");
    g2.state.countries.AAA.techs.push("handCannons");
    giveFleet(g2, "BBB", { cogs: 10 }, null, "north");                              // AAA's port One is in the north
    researchMonth(g2);
    assert.equal(g2.state.countries.AAA.known.arquebuses >= 1, true);
});
