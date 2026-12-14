// Colonies (RULES.md §2; colony.js): a scenario's colony sites are no one's and no settlement until a country founds one there, with ships
// in the site's sea zone, money and settlers; then a town of the founder's at once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, canEnter, dayOf, ownerOf } from "../../src/engine/index.js";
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

test("an inland site is founded by land: from a settlement of one's own on a road to it, no ships; the computer goes for it", async () => {
    const { landSiteWanted } = await import("../../src/ai/util.js");
    const sc = tinyScenario();
    // a site, 9, inland on a road from Two (AAA's), as Tomsk from Chimgi-Tura
    sc.settlements.push({ id: 9, name: "Nine", country: null, type: "site", site: true, pop: 0, port: false, river: false, hre: false,
        x: 900, y: 200, land: "land-9", seaZone: null, borders: [2], straits: [] });
    sc.routes.push({ id: "route-2-9", from: 2, to: 9, type: "land", length: 0, crossesRiver: false, seaZone: null, points: [], pass: null, years: 1, legs: null });
    const game = Game.create(sc), st = game.state;
    for (const c of Object.values(st.countries)) c.treasury = 5000000;
    assert.match(colonyError(game, "BBB", 9), /Nine is inland: a colony is founded there by land/);
    assert.deepEqual(landSiteWanted(game, "AAA"), { id: 9 });
    assert.equal(landSiteWanted(game, "BBB"), null);
    order(game, { type: "foundColony", country: "AAA", settlement: 9 });
    assert.equal(st.settlements[9].owner, "AAA");
    assert.equal(landSiteWanted(game, "AAA"), null, "founded: no more to want");
    // the road is a road like any other: Two's army may now march there
    assert.equal(canEnter(game, "AAA", "9"), true);
});

test("a coastal site is founded by land only from a colony of one's own, not from a town next door", () => {
    const game = withSite(), st = game.state;
    // a road from Two (AAA's town) to the coastal site 9, and a second inland site, 10, on a road from 9 — as Yakutsk and Okhotsk
    game.map.scenario.routes.push({ id: "route-2-9", from: 2, to: 9, type: "land" });
    assert.match(colonyError(game, "AAA", 9), /10 ships of yours/, "a town next door is not enough for a coast");
    game.map.sites.add(10);
    game.map.nodes.set("10", { ...game.map.nodes.get("9"), id: 10, key: "10", port: false, zone: null, name: "Ten" });
    game.map.scenario.routes.push({ id: "route-2-10", from: 2, to: 10, type: "land" }, { id: "route-9-10", from: 9, to: 10, type: "land" });
    order(game, { type: "foundColony", country: "AAA", settlement: 10 });           // inland: from Two, by land
    st.day += 5 * 365;
    assert.equal(colonyError(game, "AAA", 9), null, "from its colony Ten, by land");
});

test("a colony is founded with walls and grows 3% a year until it has 10,000 people", async () => {
    const { monthly } = await import("../../src/engine/economy.js");
    const game = withSite(), st = game.state;
    giveFleet(game, "AAA", { cogs: 10 }, null, "north");
    order(game, { type: "foundColony", country: "AAA", settlement: 9 });
    assert.equal(st.settlements[9].walls, true);
    for (let m = 0; m < 12; m++) monthly(game, []);
    assert.ok(Math.abs(st.settlements[9].pop - 2000 * (1 + 0.03 / 12) ** 12) < 1e-6);
    st.settlements[9].pop = 10000;                                          // grown: as any town on the coast, 1.5%
    monthly(game, []);
    assert.ok(Math.abs(st.settlements[9].pop - 10000 * (1 + 0.015 / 12)) < 1e-6);
});

test("a site the scenario dates may not be founded before its year, by anyone; the computer waits for it", async () => {
    const { landSiteWanted } = await import("../../src/ai/util.js");
    const game = withSite(), st = game.state;
    game.map.siteFrom.set(9, 1450);
    game.map.scenario.routes.push({ id: "route-2-9", from: 2, to: 9, type: "land" });
    giveFleet(game, "AAA", { cogs: 10 }, null, "north");
    assert.match(colonyError(game, "AAA", 9), /Nine may be founded from 1450/);
    st.day = 10 * 365;
    assert.equal(colonyError(game, "AAA", 9), null);
    assert.equal(landSiteWanted(game, "AAA"), null, "a coast by land only from a colony: none here");
});

test("a site history gave others (For): the computer of anyone else leaves it to them till their year, unless none of them is left", async () => {
    const { keptFor, landSiteWanted, ownSite } = await import("../../src/ai/util.js");
    const make = (forCodes) => {
        const sc = tinyScenario();
        sc.settlements.push({ id: 9, name: "Nine", country: null, type: "site", site: true, pop: 0, port: false, river: false, hre: false,
            x: 900, y: 200, land: "land-9", seaZone: null, borders: [2], straits: [], siteFor: forCodes, siteFounded: 1450 });
        sc.routes.push({ id: "route-2-9", from: 2, to: 9, type: "land", length: 0, crossesRiver: false, seaZone: null, points: [], pass: null, years: 1, legs: null });
        return Game.create(sc);
    };
    const game = make(["BBB"]), st = game.state;
    assert.equal(keptFor(game, "AAA", 9), true, "BBB's till 1450");
    assert.equal(keptFor(game, "BBB", 9), false, "never kept from its own");
    assert.deepEqual([ownSite(game, "BBB", 9), ownSite(game, "AAA", 9)], [true, false], "its own: saved for, before any post (diplomacy.js, navy.js)");
    assert.equal(landSiteWanted(game, "AAA"), null, "so AAA's computer does not go for it");
    st.day = dayOf(1450);
    assert.deepEqual(landSiteWanted(game, "AAA"), { id: 9 }, "from 1450, anyone's");
    // a founder not in the game (the Dutch Republic not risen, or out): no bar
    const gone = make(["NED"]);
    assert.equal(keptFor(gone, "AAA", 9), false);
    const out = make(["BBB"]);
    out.state.countries.BBB.out = 0;
    assert.equal(keptFor(out, "AAA", 9), false);
});

test("the computer goes for a site of its own in history before any other, however near (F4)", async () => {
    const { landSiteWanted } = await import("../../src/ai/util.js");
    const sc = tinyScenario();
    // two sites inland on roads from Two (AAA's): 9, no one's in history, and 10, AAA's
    for (const [id, forCodes] of [[9, null], [10, ["AAA"]]]) {
        sc.settlements.push({ id, name: `Site ${id}`, country: null, type: "site", site: true, pop: 0, port: false, river: false, hre: false,
            x: 100 * id, y: 200, land: `land-${id}`, seaZone: null, borders: [2], straits: [], ...(forCodes ? { siteFor: forCodes, siteFounded: 1450 } : {}) });
        sc.routes.push({ id: `route-2-${id}`, from: 2, to: id, type: "land", length: 0, crossesRiver: false, seaZone: null, points: [], pass: null, years: 1, legs: null });
    }
    const game = Game.create(sc);
    assert.deepEqual(landSiteWanted(game, "AAA"), { id: 10 }, "its own first, not the lower id");
    game.state.settlements[10] = { id: 10, owner: "AAA", pop: 2000, cores: ["AAA"], heldSince: 0, founded: 0, founder: "AAA", siege: null, walls: true };
    assert.deepEqual(landSiteWanted(game, "AAA"), { id: 9 }, "its own founded, the other next");
});

test("across the line of Tordesillas a site stays its founders' for as long as one of them is in the game, not only till their year", async () => {
    const { keptFor } = await import("../../src/ai/util.js");
    const sc = tinyScenario();
    sc.settlements.push({ id: 9, name: "Nine", country: null, type: "site", site: true, pop: 0, port: false, river: false, hre: false,
        x: 900, y: 200, land: "land-9", seaZone: null, borders: [2], straits: [], siteFor: ["BBB"], siteFounded: 1450 });
    sc.tordesillas = [["AAA"], ["BBB"]];
    const game = Game.create(sc), st = game.state;
    st.day = dayOf(1500);
    assert.equal(keptFor(game, "AAA", 9), true, "AAA, across the line: long after 1450");
    assert.equal(keptFor(game, "CCC", 9), false, "CCC, no side of it: free from 1450");
    st.countries.BBB.out = 0;
    assert.equal(keptFor(game, "AAA", 9), false, "its founders gone: free");
});
