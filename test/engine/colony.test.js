// Colonies (RULES.md §2; colony.js): a scenario's colony sites are no one's and no settlement until a country founds one there, with ships
// in the site's sea zone, money and settlers; then a town of the founder's at once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, canEnter, ownerOf } from "../../src/engine/index.js";
import { COLONY_PRICE, colonyError } from "../../src/engine/colony.js";
import { longTarget } from "../../src/engine/victory.js";
import { giveFleet, order, refused, tinyScenario } from "../helpers/tiny.js";

// a site, 9, a port on the north sea, its land touching nothing — the tiny map's other towns as ever
function withSite() {
    const sc = tinyScenario();
    sc.settlements.push({ id: 9, name: "Nine", country: null, type: "site", site: true, pop: 0, port: true, river: false, hre: false,
        x: 900, y: 100, land: "land-9", seaZone: "north", borders: [], straits: [] });
    const game = Game.create(sc);
    for (const c of Object.values(game.state.countries)) c.treasury = 5000000;
    return game;
}

test("a site is no one's and no settlement until founded: no army enters it", () => {
    const game = withSite();
    assert.equal(game.state.settlements[9], undefined);
    assert.equal(ownerOf(game, "9"), null);
    assert.equal(canEnter(game, "AAA", "9"), false);
    // a long game's share of the map counts its towns, not its sites
    assert.equal(longTarget(game.map.scenario), Math.max(Math.ceil(0.6 * 8), game.map.scenario.victory?.settlements ?? 0));
});

test("founding takes ships in the site's zone, money and settlers; the site is the founder's town at once", () => {
    const game = withSite(), st = game.state;
    assert.match(refused(game, { type: "foundColony", country: "AAA", settlement: 9 }), /10 ships of yours in .*you have 0/);
    giveFleet(game, "AAA", { cogs: 10 }, null, "north");
    st.countries.AAA.treasury = COLONY_PRICE - 1;
    assert.match(refused(game, { type: "foundColony", country: "AAA", settlement: 9 }), /costs you 200,000/);
    st.countries.AAA.treasury = 5000000;
    const before = [1, 2, 3].reduce((n, id) => n + st.settlements[id].pop, 0);
    const events = order(game, { type: "foundColony", country: "AAA", settlement: 9 });
    assert.deepEqual(events.map((e) => e.type), ["colony"]);
    assert.deepEqual([st.settlements[9].owner, st.settlements[9].pop, st.settlements[9].cores], ["AAA", 2000, ["AAA"]]);
    assert.ok(Math.abs([1, 2, 3].reduce((n, id) => n + st.settlements[id].pop, 0) - (before - 2000)) < 1e-6);
    assert.equal(st.countries.AAA.treasury, 5000000 - COLONY_PRICE);
    assert.equal(canEnter(game, "AAA", "9"), true);
    assert.match(colonyError(game, "BBB", 9), /founded already, AAA's/);
    assert.match(refused(game, { type: "foundColony", country: "AAA", settlement: 1 }), /no colony site/);
});

test("one colony every 5 years, and each costs 100,000 more than the last", async () => {
    const { colonyPrice } = await import("../../src/engine/colony.js");
    const game = withSite(), st = game.state;
    giveFleet(game, "AAA", { cogs: 10 }, null, "north");
    assert.equal(colonyPrice(st, "AAA"), 200000);
    order(game, { type: "foundColony", country: "AAA", settlement: 9 });
    assert.equal(colonyPrice(st, "AAA"), 300000);
    // a second site on the same sea: not for 5 years
    game.map.sites.add(10);
    game.map.nodes.set("10", { ...game.map.nodes.get("9"), id: 10, key: "10" });
    assert.match(colonyError(game, "AAA", 10), /one colony every 5 years/);
    st.day += 5 * 365;
    assert.equal(colonyError(game, "AAA", 10), null);
});
