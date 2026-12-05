// Spices (RULES.md §6): a spice port pays its holder a sum a year — or, while an enemy blockades it, that enemy — and twice the sum to a
// country its scenario says sails for the Indies; the computer of such a country goes after them by sea (src/ai: spicePortsFor, navy.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, economyOf, spiceTaker } from "../../src/engine/index.js";
import { dayOf } from "../../src/engine/calendar.js";
import { richesLines, richesMarks } from "../../public/js/mirror.js";
import { spicePortsFor } from "../../src/ai/util.js";
import { giveFleet, tinyScenario } from "../helpers/tiny.js";

// Four, BBB's port in the south, a spice port of 80,000; AAA sails for the Indies
function spiced() {
    const sc = tinyScenario();
    sc.settlements.find((s) => s.id === 4).spice = 80000;
    sc.settlements.find((s) => s.id === 4).spiceKind = "pepper";
    sc.countries.find((c) => c.code === "AAA").indies = true;
    return Game.create(sc);
}

test("a spice port pays its holder; an enemy blockading it takes it, twice over if it sails for the Indies", () => {
    const game = spiced();
    assert.equal(economyOf(game, "BBB").spiceMoney, 80000);
    assert.equal(spiceTaker(game, 4), "BBB");
    // AAA at war with BBB, a fleet of its at sea in the south blockading Four
    game.command({ type: "declareWar", country: "AAA", target: "BBB" });
    const f = giveFleet(game, "AAA", { carracks: 10 }, null, "south");
    f.order = { type: "blockade", port: 4 };
    assert.equal(spiceTaker(game, 4), "AAA");
    assert.equal(economyOf(game, "BBB").spiceMoney, 0);
    assert.equal(economyOf(game, "AAA").spiceMoney, 160000);
    // held by AAA itself, at peace: twice the sum, its own
    const own = spiced();
    own.state.settlements[4].owner = "AAA";
    assert.equal(economyOf(own, "AAA").spiceMoney, 160000);
    // a map without spices: nothing
    assert.equal(economyOf(Game.create(tinyScenario()), "BBB").spiceMoney, 0);
});

test("the town's panel and the map's mark tell of it", () => {
    const game = spiced(), name = (c) => c;
    const lines = richesLines(game.map, game.state, 4, name, (id) => spiceTaker(game, id));
    assert.match(lines[0], /^Spice port \(pepper\): 80,000 a year/);
    assert.equal(lines[1], "BBB takes 80,000 a year of it.");
    assert.deepEqual(richesMarks(game.map, game.state, game.map.nodes).map((m) => [m.id, m.kind]), [[4, "spice"]]);
});

test("the computer that sails for the Indies goes after the spice ports from 1492, with carracks", () => {
    const game = spiced();
    assert.deepEqual(spicePortsFor(game, "AAA"), []);
    game.state.day = dayOf(1492);
    game.state.countries.AAA.techs.push("carracks");
    assert.deepEqual(spicePortsFor(game, "AAA"), [{ id: 4, holder: "BBB", worth: 160000 }]);
    assert.deepEqual(spicePortsFor(game, "BBB"), []);                                // no Indies for BBB
});

test("first to the Indies: the one its scenario names from its year, the rest from theirs", () => {
    const game = spiced();
    game.map.scenario.indiesFirst = { countries: { AAA: 1490 }, rest: 1510 };
    game.map.scenario.countries.find((c) => c.code === "CCC").indies = true;
    game.map.indies.add("CCC");                                                   // (the map reads the scenario once, as a game is made)
    for (const c of ["AAA", "CCC"]) game.state.countries[c].techs.push("carracks");
    game.state.day = dayOf(1490);
    assert.equal(spicePortsFor(game, "AAA").length, 1);                           // before the ocean opens: round Africa
    assert.equal(spicePortsFor(game, "CCC").length, 0);
    game.state.day = dayOf(1510);
    assert.equal(spicePortsFor(game, "CCC").length, 1);
});
