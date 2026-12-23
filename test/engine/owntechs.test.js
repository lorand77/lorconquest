// A scenario's own technologies (RULES.md §4, Technologies of its own; costs.js TECHS `own`, research.js techsFor), on the tiny map:
// in a game's tree only where its Research lists them; field artillery's cannons a quarter more in battle but a storm, reiters' and
// cuirassiers' cavalry, quarantine's plague half as often, silver smelting's mines half as much again, navigation's voyages a quarter
// quicker — and the computer's order: guns, these, ships (navigation among them).
import test from "node:test";
import assert from "node:assert/strict";
import { Game, economyOf, techsIn } from "../../src/engine/index.js";
import { researchMonth, techsOf } from "../../src/engine/research.js";
import { yearly } from "../../src/engine/events.js";
import { fight } from "../../src/engine/battle.js";
import { random } from "../../src/engine/random.js";
import { dayOf } from "../../src/engine/calendar.js";
import { economyOrders } from "../../src/ai/economy.js";
import { giveFleet, order, refused, rig, runTo, setArmy, tinyScenario } from "../helpers/tiny.js";

const OWN = ["fieldArtillery", "reiters", "cuirassiers", "quarantine", "silverSmelting", "navigation"];
// the tiny map with the three and World 1440's years for the guns; `mine`: Two (AAA's) a silver mine of 50,000 a year
function ownGame(mine = false) {
    const sc = tinyScenario();
    sc.research = { techs: OWN, from: { arquebuses: 1470, muskets: 1520 } };
    if (mine) Object.assign(sc.settlements.find((s) => s.id === 2), { silver: 50000, silverFrom: 1440 });
    return Game.create(sc, { seed: 1, humans: ["AAA"] });
}

test("a scenario's own technologies are in a game's tree only where its Research lists them", () => {
    const plain = Game.create(tinyScenario(), { seed: 1, humans: ["AAA"] });
    assert.deepEqual(OWN.filter((t) => techsIn(plain)[t]), []);
    assert.match(refused(plain, { type: "research", country: "AAA", tech: "quarantine" }), /no tech quarantine on this map/);
    const game = ownGame();
    assert.deepEqual(OWN.filter((t) => techsIn(game)[t]), OWN);
    assert.deepEqual(Object.keys(techsOf(game)).slice(-OWN.length), OWN, "in the order of TECHS");
    // each in its year; quarantine and silver smelting need nothing before them, field artillery cannons
    assert.match(refused(game, { type: "research", country: "AAA", tech: "quarantine" }), /from 1450/);
    game.state.day = dayOf(1450);
    order(game, { type: "research", country: "AAA", tech: "quarantine" });
    assert.equal(game.state.countries.AAA.target, "quarantine");
});

test("field artillery: a country's cannons a quarter more in every battle but a storm", () => {
    const power = (kind, tech) => {
        const game = ownGame(), st = game.state;
        if (tech) st.countries.AAA.techs.push("fieldArtillery");
        const a = setArmy(game, 1, {});
        a.cannons = 100; a.crew = 1000;
        setArmy(game, 4, { swords: 100 });
        rig(game, 3, 3, 3, 3);
        return fight(game, { kind, place: "1", a: [a], b: [st.armies[4]], tie: "b" }).a.power;
    };
    assert.ok(Math.abs(power("route", true) / power("route", false) - 1.25) < 1e-9);
    assert.equal(power("storm", true), power("storm", false));
});

test("reiters and cuirassiers: cavalry ×1.6 not stopped by pikes, ×1.8 not stopped by muskets either; never in a storm", () => {
    // AAA's 1,000 horsemen against BBB's `foe`; the power of AAA's side, per horseman, with the dice taken out
    const cav = (techs, foe, kind = "route") => {
        const game = ownGame(), st = game.state;
        st.countries.AAA.techs.push(...techs);
        const a = setArmy(game, 1, { cavalry: 1000 });
        setArmy(game, 4, foe);
        rig(game, 3, 3, 3, 3);
        const ev = fight(game, { kind, place: "1", a: [a], b: [st.armies[4]], plainCavalry: kind === "storm", tie: "b" });
        return Math.round(ev.a.power / ev.a.roll / 100) / 10;
    };
    const swords = { swords: 1000 }, pikes = { pikes: 1000 }, muskets = { muskets: 1000 };
    assert.deepEqual([cav([], swords), cav([], pikes), cav([], muskets)], [1.4, 1, 1]);
    assert.deepEqual([cav(["reiters"], swords), cav(["reiters"], pikes), cav(["reiters"], muskets)], [1.6, 1.6, 1]);
    assert.deepEqual([cav(["reiters", "cuirassiers"], swords), cav(["reiters", "cuirassiers"], pikes), cav(["reiters", "cuirassiers"], muskets)], [1.8, 1.8, 1.8]);
    assert.equal(cav(["reiters", "cuirassiers"], swords, "storm"), 1);
});

test("quarantine: plague half as often — a roll between 2.5% and 5% strikes only a country without it", () => {
    // a random state whose second roll (the first country's plague; its harvest first) falls between 2.5% and 5%
    let seed = 0;
    for (; ; seed++) { const st = { rng: seed }; random(st); const sick = random(st); if (sick >= 0.025 && sick < 0.05) break; }
    const plagued = (tech) => {
        const game = ownGame(), st = game.state;
        if (tech) st.countries.AAA.techs.push("quarantine");
        st.rng = seed;
        const events = [];
        yearly(game, events);
        return events.some((e) => e.type === "plague" && e.country === "AAA");
    };
    assert.deepEqual([plagued(false), plagued(true)], [true, false]);
});

test("silver smelting: a silver mine's yield half as much again, from 1555", () => {
    const game = ownGame(true), st = game.state;
    assert.equal(economyOf(game, "AAA").silverMoney, 50000);
    assert.match(refused(game, { type: "research", country: "AAA", tech: "silverSmelting" }), /from 1555/);
    st.day = dayOf(1555);
    order(game, { type: "research", country: "AAA", tech: "silverSmelting" });
    st.countries.AAA.techs.push("silverSmelting");
    assert.equal(economyOf(game, "AAA").silverMoney, 75000);
    assert.equal(economyOf(game, "BBB").silverMoney, 0);
});

test("navigation: a country's fleets and its armies at sea a quarter quicker", () => {
    const game = ownGame(), st = game.state, c = st.countries.AAA;
    order(game, { type: "declareWar", country: "AAA", target: "BBB" });
    giveFleet(game, "AAA", { cogs: 10 }, 1, "north");
    giveFleet(game, "AAA", { cogs: 10 }, null, "south");
    const hop = giveFleet(game, "AAA", { cogs: 1 }, 1, "north");
    order(game, { type: "sail", country: "AAA", fleet: hop.id, zone: "south" });
    assert.equal(hop.moving.end - hop.moving.start, 61, "without: the zone's two months");
    c.techs.push("carracks", "navigation");
    const fast = giveFleet(game, "AAA", { cogs: 1 }, 1, "north");
    order(game, { type: "sail", country: "AAA", fleet: fast.id, zone: "south" });
    assert.equal(fast.moving.end - fast.moving.start, 61 * 0.75);
    order(game, { type: "move", country: "AAA", army: 1, to: 4 });
    const army = st.armies[1];
    assert.deepEqual([army.march.sea, army.march.end - army.march.start], [["north", "south"], 122 * 0.75]);
    runTo(game, st.day + 92);
    assert.equal(army.at, "4", "ashore three months on, not four");
});

test("the computer researches the guns first, then the scenario's own — silver smelting only with a mine, and given up for a gun that opens — then the ships", () => {
    const fl = { aggression: 0.5, friendliness: 0.5, builder: 0.5 };
    const asks = (techs, year, mine = false, target = null) => {
        const game = ownGame(mine), c = game.state.countries.AAA;
        game.state.day = dayOf(year);
        c.treasury = 2e6; c.techs = techs; c.target = target;
        researchMonth(game);
        return economyOrders(game, "AAA", fl, { budget: 0 }).filter((o) => o.type === "research").map((o) => o.tech);
    };
    const start = ["swords", "pikes", "cavalry", "cannons", "cogs"], guns = [...start, "handCannons", "arquebuses", "sharpshooters", "muskets", "fortifications"];
    assert.deepEqual(asks(start, 1500), ["handCannons"]);
    assert.deepEqual(asks([...start, "handCannons", "arquebuses", "sharpshooters"], 1460), ["quarantine"], "muskets and the trace wait for their years");
    assert.deepEqual(asks(guns, 1520), ["fieldArtillery"]);
    // quarantine begun while arquebuses wait for 1470: kept till then, given up for them once they open
    const waiting = [...start, "handCannons"];
    assert.deepEqual(asks(waiting, 1465, false, "quarantine"), []);
    assert.deepEqual(asks(waiting, 1470, false, "quarantine"), ["arquebuses"]);
    // no mine: silver smelting is worth nothing to it, and the ships come next (AAA holds the port One)
    assert.deepEqual(asks([...guns, "fieldArtillery", "quarantine"], 1560), ["reiters"]);
    // cuirassiers wait for 1600: till then the ships come next
    const land = [...guns, "fieldArtillery", "quarantine", "reiters"];
    assert.deepEqual(asks(land, 1560), ["carracks"]);
    assert.deepEqual(asks(land, 1600), ["cuirassiers"]);
    assert.deepEqual(asks([...land, "cuirassiers"], 1600), ["carracks"]);
    assert.deepEqual(asks([...land, "cuirassiers"], 1600, true), ["silverSmelting"]);
    assert.deepEqual(asks([...guns, ...OWN.filter((t) => t !== "navigation")], 1560, true), ["carracks"]);
    // navigation among the ships, after galleons, from 1580
    const ships = [...land, "cuirassiers", "carracks", "galleons"];
    assert.deepEqual(asks(ships, 1570), ["menOfWar"]);
    assert.deepEqual(asks(ships, 1580), ["navigation"]);
});
