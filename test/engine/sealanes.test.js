// Sea lanes (RULES.md §8): an army sails from port to port up to three sea zones away, with ships of its country at both ends
// and no enemy fleet at sea on the way, 2 months a zone; it fights at ×0.75 the day it lands unless its side blockades the port;
// it never retreats by sea; a peace may hand over a port it could land at. On the tiny map 1 (AAA) is a port in "north", 4 (BBB)
// one in "south", the two zones next to each other: 1 to 4 is 6 months by road, 4 by sea.
import test from "node:test";
import assert from "node:assert/strict";
import { fight } from "../../src/engine/battle.js";
import { outOfReach } from "../../src/engine/diplomacy.js";
import { OCEAN_FROM, routeFor, withinDemandReach } from "../../src/engine/index.js";
import { crossSea, voyage } from "../../src/engine/naval.js";
import { portsInReach } from "../../src/engine/map.js";
import { tinyGame, setArmy, runTo, order, giveFleet } from "../helpers/tiny.js";

const cmd = (country, type, rest = {}) => ({ type, country, ...rest });

test("a voyage: port to port with ships at both ends, none of the enemy's at sea, two months a zone, at sea all the way", () => {
    const game = tinyGame(), st = game.state, army = st.armies[1];
    order(game, cmd("AAA", "declareWar", { target: "BBB" }));
    assert.deepEqual(routeFor(game, army, "4").path, ["2", "4"], "no ships: by road");
    giveFleet(game, "AAA", { cogs: 10 }, 1, "north");
    assert.deepEqual(routeFor(game, army, "4").path, ["2", "4"], "ships at one end only");
    giveFleet(game, "AAA", { cogs: 10 }, null, "south");
    assert.deepEqual((({ path, days }) => [path, days])(routeFor(game, army, "4")), [["4"], 122]);
    const enemy = giveFleet(game, "BBB", { cogs: 1 }, null, "south");
    assert.deepEqual(routeFor(game, army, "4").path, ["2", "4"], "an enemy fleet at sea where it would land");
    enemy.port = 4;                                                            // in port it stops nobody
    assert.deepEqual(routeFor(game, army, "4").path, ["4"]);
    assert.deepEqual(routeFor(game, { ...army, retreating: true }, "4").path, ["2", "4"], "never in retreat");
    order(game, cmd("AAA", "move", { army: 1, to: 4 }));
    assert.deepEqual([army.march.from, army.march.to, army.march.sea, army.march.end - army.march.start], ["1", "4", ["north", "south"], 122]);
    runTo(game, 122);
    assert.deepEqual([army.at, army.landed], ["4", 122], "ashore at 4 the day it arrives");
});

test("a voyage is checked as it sets out: the ships must be at both ends then; and a neutral's port is no landing", async () => {
    const { follow } = await import("../../src/engine/movement.js");
    const game = tinyGame(), st = game.state;
    giveFleet(game, "AAA", { cogs: 10 }, 1, "north");
    const south = giveFleet(game, "AAA", { cogs: 10 }, null, "south");
    assert.equal(routeFor(game, st.armies[1], "4"), null, "at peace with BBB: no way into its land, by sea or road");
    order(game, cmd("AAA", "declareWar", { target: "BBB" }));
    south.zone = "north";                                                      // the ships at the far end have sailed off
    const events = [];
    assert.equal(follow(game, st.armies[1], ["4"], events), false);
    assert.deepEqual(events.map((e) => [e.type, e.zone, e.why]), [["crossFailed", "south", "too few ships"]]);
    assert.equal(st.armies[1].at, "1");
});

test("landing: ×0.75 the day it lands, for the landed men's share of a side — unless a fleet of its side blockades the port", () => {
    const battle = (blockade, partner = 0) => {
        const game = tinyGame(), st = game.state;
        order(game, cmd("AAA", "declareWar", { target: "BBB" }));
        const a = setArmy(game, 1, { swords: 1000 });
        a.at = "4";
        a.landed = st.day;
        const side = [a];
        if (partner) { const p = setArmy(game, 2, { swords: partner }); p.at = "4"; side.push(p); }
        if (blockade) giveFleet(game, "AAA", { cogs: 10 }, null, "south").order = { type: "blockade", port: 4 };
        return fight(game, { kind: "field", place: "4", a: side, b: [st.armies[4]], tie: "b" });
    };
    assert.equal(battle(false).a.landing, 0.75);
    assert.equal(battle(false).b.landing, undefined);
    assert.equal(battle(false, 1000).a.landing, 0.875, "half the side ashore");
    assert.equal(battle(true).a.landing, undefined, "the blockade covers it");
});

test("a peace may hand over a port its winner could land at, whatever the fleets — but a sea lane makes no neighbours", () => {
    // Eight (EEE's) made a port in "south": two zones from AAA's One
    const game = tinyGame(1, (sc) => { sc.settlements[7].port = true; sc.settlements[7].seaZone = "south"; sc.seaZones[1].ports.push(8); });
    order(game, cmd("AAA", "declareWar", { target: "EEE" }));
    assert.deepEqual(outOfReach(game, "AAA", [8]), [], "by sea from One");
    assert.deepEqual(outOfReach(game, "AAA", [7]), [7], "no port: by land only");
    assert.equal(withinDemandReach(game, "AAA", "EEE"), false, "no neighbour by sea");
});

test("the open ocean: no ship sails into it before 1492, nor army crosses it by sea lane — then only with carracks researched", async () => {
    const { OCEAN_FROM } = await import("../../src/engine/index.js");
    const { refused } = await import("../helpers/tiny.js");
    // the South made the open ocean, as the Atlantic between the Old World and the New on a world map
    const game = tinyGame(1, (sc) => { sc.seaZones.find((z) => z.id === "south").ocean = true; }), st = game.state, army = st.armies[1];
    order(game, cmd("AAA", "declareWar", { target: "BBB" }));
    const north = giveFleet(game, "AAA", { cogs: 10 }, null, "north");
    giveFleet(game, "AAA", { cogs: 10 }, null, "south");                       // ships already there count for nothing before 1492
    assert.match(refused(game, cmd("AAA", "sail", { fleet: north.id, zone: "south" })), /the open ocean: no ship sails it before 1492/);
    assert.deepEqual(routeFor(game, army, "4").path, ["2", "4"], "by road: the sea lane would cross the open ocean");
    // 1492, but no carracks: still closed
    st.day = OCEAN_FROM;
    assert.match(refused(game, cmd("AAA", "sail", { fleet: north.id, zone: "south" })), /the open ocean/);
    // with carracks: open — to carracks and better; cogs keep to the coasts
    st.countries.AAA.techs.push("carracks");
    assert.match(refused(game, cmd("AAA", "sail", { fleet: north.id, zone: "south" })), /cogs do not sail it/);
    const deep = giveFleet(game, "AAA", { carracks: 10 }, null, "north");
    assert.equal(game.command(cmd("AAA", "sail", { fleet: deep.id, zone: "south" })).ok, true);
    // an army's sea lane across it: found, but it sets out only with carracks or better at both ends
    assert.deepEqual(routeFor(game, army, "4").path, ["4"]);
    let events = [];
    assert.equal(crossSea(game, army, "1", "4", events), null);
    assert.match(events[0].why, /too few ships that sail the open ocean/);
    giveFleet(game, "AAA", { carracks: 10 }, null, "south");
    deep.moving = null; deep.zone = "north";                                    // (back home: its ten in the North again)
    events = [];
    assert.deepEqual(crossSea(game, army, "1", "4", events), ["north", "south"]);
});

test("across the open ocean a sea lane reaches three zones to its edge and three beyond, the ocean's own not counted", () => {
    // the North and the South pulled apart: North – W1 – W2 – the ocean – E1 – E2 – South
    const chain = (ocean, extra = false) => tinyGame(1, (sc) => {
        const ids = ["north", "w1", "w2", "oc", "e1", "e2", ...(extra ? ["e3"] : []), "south"];
        const zone = (id) => sc.seaZones.find((z) => z.id === id) ?? (sc.seaZones.push({ id, name: id, label: { x: 0, y: 0 }, ports: [], straits: [], next: [] }), sc.seaZones.at(-1));
        ids.forEach((id, i) => { zone(id).next = [ids[i - 1], ids[i + 1]].filter(Boolean); });
        zone("oc").ocean = ocean;
    });
    for (const [game, way] of [[chain(true), ["north", "w1", "w2", "oc", "e1", "e2", "south"]], [chain(false), null], [chain(true, true), null]]) {
        game.state.day = OCEAN_FROM;
        game.state.countries.AAA.techs.push("carracks");
        assert.deepEqual(voyage(game, "AAA", "1", "4", false), way);
    }
    const game = chain(true), st = game.state, army = st.armies[1];
    st.day = OCEAN_FROM;
    st.countries.AAA.techs.push("carracks");
    order(game, cmd("AAA", "declareWar", { target: "BBB" }));
    giveFleet(game, "AAA", { carracks: 10 }, 1, "north");
    giveFleet(game, "AAA", { galleons: 10 }, null, "south");
    assert.deepEqual(crossSea(game, army, "1", "4", []), ["north", "w1", "w2", "oc", "e1", "e2", "south"]);   // seven zones, two months each
    assert.ok(game.map.sea.hopDays * 7 > game.map.legDays.get("1|2") + game.map.legDays.get("2|4"));        // (slower than the road here)
});

test("on 1 January 1492, on a map with an open ocean, every player is told — once; on another map, nothing", () => {
    const ocean = tinyGame(1, (sc) => { sc.seaZones.find((z) => z.id === "south").ocean = true; }), plain = tinyGame();
    for (const g of [ocean, plain]) g.state.day = OCEAN_FROM - 2;
    const told = (g) => [g.advance(), g.advance(), g.advance()].flat().filter((e) => e.type === "oceanOpen");
    assert.deepEqual(told(ocean).map((e) => [e.day, e.everyone]), [[OCEAN_FROM, true]]);
    assert.deepEqual(told(plain), []);
});

test("a scenario may let a voyage reach further: five zones where it says five, and three where it says nothing", () => {
    // the North and the South pulled apart by three coastal zones: North – A – B – C – South, five zones in all, no ocean
    const apart = (lanes) => tinyGame(1, (sc) => {
        const ids = ["north", "a", "b", "c", "south"];
        const zone = (id) => sc.seaZones.find((z) => z.id === id) ?? (sc.seaZones.push({ id, name: id, label: { x: 0, y: 0 }, ports: [], straits: [], next: [] }), sc.seaZones.at(-1));
        ids.forEach((id, i) => { zone(id).next = [ids[i - 1], ids[i + 1]].filter(Boolean); });
        if (lanes) sc.seaLanes = lanes;
    });
    assert.equal(voyage(apart(null), "AAA", "1", "4", false), null, "three zones: it lands on the way");
    assert.equal(voyage(apart(4), "AAA", "1", "4", false), null);
    // beyond three zones only for a country that has researched carracks, and with carracks and better at both ends
    const game = apart(5), army = game.state.armies[1];
    assert.equal(voyage(game, "AAA", "1", "4", false), null, "no carracks researched: it lands on the way");
    game.state.countries.AAA.techs.push("carracks");
    assert.deepEqual(voyage(game, "AAA", "1", "4", false), ["north", "a", "b", "c", "south"]);
    order(game, cmd("AAA", "declareWar", { target: "BBB" }));
    giveFleet(game, "AAA", { cogs: 10 }, 1, "north");
    giveFleet(game, "AAA", { cogs: 10 }, null, "south");
    const events = [];
    assert.equal(crossSea(game, army, "1", "4", events), null);
    assert.match(events[0].why, /a voyage of more than 3 zones: carracks and better/);
    giveFleet(game, "AAA", { carracks: 10 }, 1, "north");
    giveFleet(game, "AAA", { carracks: 10 }, null, "south");
    assert.deepEqual(crossSea(game, army, "1", "4", []), ["north", "a", "b", "c", "south"]);
    // but a peace's reach stays three zones (RULES.md §10, the reach of a peace): the longer voyages are the carracks' alone
    assert.equal(portsInReach(apart(5).map, "1").includes("4"), false);
});
