// Fleets (RULES.md §7, §8): ships bought in ports, crew at sea, sailing between zones, patrols and naval battles,
// blockades, and armies crossing straits. On the tiny map: AAA's port 1 is in the zone "north", BBB's port 4 in
// "south"; north and south are next to each other; the strait 3-6 lies in north (CCC's side is 6).
import test from "node:test";
import assert from "node:assert/strict";
import { economyOf, fleetList, shipsIn } from "../../src/engine/index.js";
import { capture } from "../../src/engine/fighting.js";
import { crossStrait } from "../../src/engine/naval.js";
import { tinyGame, setArmy, runTo, order, refused, rig, giveFleet } from "../helpers/tiny.js";

const cmd = (type, rest = {}) => ({ type, country: "AAA", ...rest });
const ofType = (events, type) => events.filter((e) => e.type === type);
const rich = (game, code = "AAA") => { game.state.countries[code].treasury = 5000000; };
const popOf = (game, country) => Object.values(game.state.settlements).filter((s) => s.owner === country).reduce((n, s) => n + s.pop, 0);

test("ships are bought ten at a time in a port of yours, joining the fleet there", () => {
    const game = tinyGame(), c = game.state.countries.AAA;
    assert.match(refused(game, cmd("buyShips", { kind: "carracks", port: 1, lots: 1 })), /not unlocked/);
    assert.match(refused(game, cmd("buyShips", { kind: "cogs", port: 2, lots: 1 })), /not a port/);
    assert.match(refused(game, cmd("buyShips", { kind: "cogs", port: 4, lots: 1 })), /not AAA's/);
    assert.match(refused(game, cmd("buyShips", { kind: "cogs", port: 1, lots: 1.5 })), /whole number/);
    assert.match(refused(game, cmd("buyShips", { kind: "cogs", port: 1, lots: 1 })), /costs 100,000/);
    rich(game);
    const [ev] = order(game, cmd("buyShips", { kind: "cogs", port: 1, lots: 1 }));
    const fleet = game.state.fleets[ev.fleet];
    assert.deepEqual([fleet.ships.cogs, fleet.port, fleet.zone, c.treasury], [10, 1, "north", 5000000 - 100000]);
    const [again] = order(game, cmd("buyShips", { kind: "cogs", port: 1, lots: 1 }));
    assert.deepEqual([again.fleet, fleet.ships.cogs], [fleet.id, 20]);
});

test("ships in port need no crew; at sea they take 50 each, as soldiers, within the navy cap", () => {
    const game = tinyGame(), c = game.state.countries.AAA;
    rich(game);
    const [ev] = order(game, cmd("buyShips", { kind: "cogs", port: 1, lots: 1 }));
    assert.equal(c.treasury, 5000000 - 100000);
    const fleet = game.state.fleets[ev.fleet];
    assert.deepEqual([economyOf(game, "AAA").soldiers, economyOf(game, "AAA").crewAtSea], [1600, 0]);
    order(game, cmd("sail", { fleet: fleet.id, zone: "north" }));              // out of port to sea
    assert.equal(fleet.port, null);
    let e = economyOf(game, "AAA");
    assert.deepEqual([e.soldiers, e.crewAtSea, e.civilians, e.upkeep], [2100, 500, 37900, 2100 * 5]);
    assert.match(refused(game, cmd("sail", { fleet: fleet.id, zone: "north" })), /already at sea/);
    order(game, cmd("sail", { fleet: fleet.id, port: 1 }));                    // back in: instant, no crew
    assert.equal(economyOf(game, "AAA").crewAtSea, 0);
    // 30 ships need 1,500 crew; the feudal navy cap is 1,000
    const [more] = order(game, cmd("buyShips", { kind: "cogs", port: 1, lots: 2 }));
    assert.equal(more.fleet, fleet.id);
    assert.equal(fleet.ships.cogs, 30);
    assert.match(refused(game, cmd("sail", { fleet: fleet.id, zone: "north" })), /navy cap/);
    order(game, cmd("splitFleet", { fleet: fleet.id, ships: { cogs: 10 } }));
    order(game, cmd("sail", { fleet: fleet.id, zone: "north" }));              // 20 ships, 1,000 crew: exactly the cap
    assert.match(refused(game, cmd("sail", { fleet: 7 + 1, zone: "north" })), /no fleet|navy cap/);
});

test("a fleet sails to the next zone in 2 months and is nowhere else on the way", () => {
    const game = tinyGame();
    const f = giveFleet(game, "AAA", { cogs: 10 });
    assert.match(refused(game, cmd("sail", { fleet: f.id, zone: "nowhere" })), /not next to/);
    assert.match(refused(game, cmd("sail", { fleet: f.id, port: 4 })), /not a port of AAA/);
    const [ev] = order(game, cmd("sail", { fleet: f.id, zone: "south" }));
    assert.deepEqual([ev.days, f.moving.end, f.zone, f.port], [61, 61, "north", null]);
    assert.match(refused(game, cmd("sail", { fleet: f.id, zone: "north" })), /on its way/);
    assert.match(refused(game, cmd("patrol", { fleet: f.id })), /at sea/);
    assert.equal(shipsIn(game.state, "AAA", "north"), 0);                      // on its way, it counts in no zone
    const events = runTo(game, 61);
    assert.deepEqual(ofType(events, "fleetArrives").map((e) => [e.fleet, e.zone, e.day]), [[f.id, "south", 61]]);
    assert.deepEqual([f.zone, f.moving], ["south", null]);
    assert.match(refused(game, cmd("sail", { fleet: f.id, port: 4 })), /not a port of AAA/);   // BBB's port
});

test("a patrol engages enemy fleets at sea in its zone: power × (2d6 + 4), losses as on land, crew of sunk ships lost", () => {
    const game = tinyGame();
    order(game, cmd("declareWar", { target: "BBB" }));
    const a = giveFleet(game, "AAA", { cogs: 12 }, null, "north");
    const b = giveFleet(game, "BBB", { cogs: 6 }, 4, "south");
    order(game, { type: "sail", country: "BBB", fleet: b.id, zone: "north" });
    order(game, cmd("patrol", { fleet: a.id }));
    rig(game, 4, 4, 3, 3);                                                     // the patrol rolls 12, the other 10
    const pop = popOf(game, "BBB");
    const events = runTo(game, 61);
    const [battle] = ofType(events, "battle");
    assert.deepEqual([battle.kind, battle.day, battle.place, battle.winner], ["naval", 61, "north", "a"]);
    assert.deepEqual([battle.a.power, battle.b.power], [12 * 12, 6 * 10]);
    assert.deepEqual([battle.a.dead, battle.b.dead], [1, 4]);                  // 4.2% of 12 → 1; 60% of 6 → 4
    assert.deepEqual([a.ships.cogs, b.ships.cogs], [11, 2]);
    assert.ok(Math.abs(pop - popOf(game, "BBB") - 4 * 50) < 150);              // 4 × 50 crew died (people also grew a little)
    assert.equal(battle.b.unit, "ships");
    // no second battle within 3 months
    assert.equal(ofType(runTo(game, 150), "battle").length, 0);
});

test("the beaten side runs for its nearest port in the zone; a fleet with no ships left is gone", () => {
    const game = tinyGame();
    order(game, cmd("declareWar", { target: "BBB" }));
    const mine = giveFleet(game, "AAA", { cogs: 8 }, null, "north");
    const b = giveFleet(game, "BBB", { cogs: 12 }, 4, "south");
    order(game, { type: "sail", country: "BBB", fleet: b.id, zone: "north" });
    runTo(game, 61);
    assert.equal(ofType(runTo(game, 62), "battle").length, 0);                 // nobody patrols: they pass in the night
    order(game, { type: "patrol", country: "BBB", fleet: b.id });
    rig(game, 4, 4, 3, 3);
    const events = runTo(game, 63);
    const [battle] = ofType(events, "battle");
    assert.equal(battle.winner, "a");
    assert.deepEqual([mine.ships.cogs, mine.port], [4, 1]);                    // 8 cogs less 45%, running into AAA's port 1
    assert.equal(ofType(events, "fleetInPort").length, 1);
    // a fleet wiped out is removed
    const doomed = giveFleet(game, "AAA", { cogs: 1 }, null, "north");
    order(game, { type: "patrol", country: "BBB", fleet: b.id });
    game.state.cooldowns = {};
    rig(game, 6, 6, 1, 1);
    runTo(game, 64);
    assert.equal(game.state.fleets[doomed.id], undefined);
});

test("a port that falls is left by its old owner's fleets: for another port of theirs in the zone, else to sea", () => {
    // Five is a second port of BBB's in the south
    const game = tinyGame(1, (sc) => { Object.assign(sc.settlements[4], { port: true, seaZone: "south" }); sc.seaZones[1].ports = [4, 5]; });
    order(game, cmd("declareWar", { target: "BBB" }));
    const f = giveFleet(game, "BBB", { cogs: 10 }, 4, "south");
    let events = [];
    capture(game, game.state.settlements[4], "AAA", events, "storm");
    assert.deepEqual([f.port, f.zone], [5, "south"]);
    assert.deepEqual(ofType(events, "fleetInPort").map((e) => [e.fleet, e.port, e.fled]), [[f.id, 5, 4]]);
    events = [];
    game.state.settlements[1].owner = "BBB";                                   // BBB holds a port in the north too
    capture(game, game.state.settlements[5], "AAA", events, "storm");           // its last port in the south: out to sea
    assert.deepEqual([f.port, f.zone, f.moving], [null, "south", null]);
    assert.deepEqual(ofType(events, "fleetAtSea").map((e) => [e.fleet, e.zone, e.fled]), [[f.id, "south", 5]]);
    assert.equal(ofType(events, "fleetPaidOff").length, 0);
    // AAA's own fleets are not moved by its captures
    const mine = giveFleet(game, "AAA", { cogs: 5 }, null, "north");
    capture(game, game.state.settlements[2], "AAA", [], "storm");
    assert.deepEqual([mine.port, game.state.fleets[mine.id]], [null, mine]);
});

test("a country that loses its last port pays off every fleet it has, in port, at sea or sailing", () => {
    const game = tinyGame();
    order(game, cmd("declareWar", { target: "BBB" }));
    const inPort = giveFleet(game, "BBB", { cogs: 10 }, 4, "south");
    const atSea = giveFleet(game, "BBB", { cogs: 6 }, null, "north");
    const sailing = giveFleet(game, "BBB", { cogs: 4 }, null, "south");
    order(game, { type: "sail", country: "BBB", fleet: sailing.id, zone: "north" });
    const crewBefore = economyOf(game, "BBB").crewAtSea;
    assert.equal(crewBefore, (6 + 4) * 50);
    const events = [];
    capture(game, game.state.settlements[4], "AAA", events, "storm");           // BBB's only port
    assert.deepEqual(ofType(events, "fleetPaidOff").map((e) => [e.fleet, e.ships, e.crew]).sort((x, y) => x[0] - y[0]),
        [[inPort.id, 10, 0], [atSea.id, 6, 300], [sailing.id, 4, 200]].sort((x, y) => x[0] - y[0]));
    assert.ok(!Object.values(game.state.fleets).some((x) => x.owner === "BBB"));
    assert.equal(economyOf(game, "BBB").crewAtSea, 0);                         // the crew are civilians again
    // a country with no port that never had ships: nothing happens
    const quiet = [];
    capture(game, game.state.settlements[5], "AAA", quiet, "storm");
    assert.equal(ofType(quiet, "fleetPaidOff").length, 0);
});

test("a blockade halves an enemy port's money while it holds", () => {
    const game = tinyGame();
    const before = economyOf(game, "BBB").settlementMoney;
    assert.equal(before, 67600);                                               // 57,600 and the capital's 10,000
    const f = giveFleet(game, "AAA", { cogs: 5 }, null, "south");
    assert.match(refused(game, cmd("blockade", { fleet: f.id, port: 4 })), /not your enemy/);
    order(game, cmd("declareWar", { target: "BBB" }));
    assert.match(refused(game, cmd("blockade", { fleet: f.id, port: 1 })), /another sea zone/);
    assert.match(refused(game, cmd("blockade", { fleet: f.id, port: 5 })), /not a port/);
    const inPort = giveFleet(game, "AAA", { cogs: 5 }, 1, "north");
    assert.match(refused(game, cmd("blockade", { fleet: inPort.id, port: 4 })), /at sea/);
    order(game, cmd("blockade", { fleet: f.id, port: 4 }));
    assert.equal(economyOf(game, "BBB").settlementMoney, 67600 - 19200);       // settlement 4's 38,400 halved (not the capital's 10,000)
    order(game, cmd("hold", { fleet: f.id }));
    assert.equal(economyOf(game, "BBB").settlementMoney, 67600);
    order(game, cmd("blockade", { fleet: f.id, port: 4 }));
    delete game.state.fleets[f.id];                                            // sunk: the blockade is gone
    assert.equal(economyOf(game, "BBB").settlementMoney, 67600);
});

test("a blockade ends once its port is no longer an enemy's: taken, or at peace", () => {
    const blockading = () => {
        const game = tinyGame();
        order(game, cmd("declareWar", { target: "BBB" }));
        const f = giveFleet(game, "AAA", { cogs: 5 }, null, "south");
        order(game, cmd("blockade", { fleet: f.id, port: 4 }));
        assert.equal(ofType(runTo(game, game.day + 1), "blockadeLifted").length, 0, "an enemy's port: it holds");
        return { game, st: game.state, f: game.state.fleets[f.id] };
    };
    let { game, st, f } = blockading();
    delete st.armies[4];                                                       // its garrison gone, or BBB takes it straight back
    capture(game, st.settlements[4], "AAA", [], "storm");
    assert.deepEqual(ofType(runTo(game, game.day + 1), "blockadeLifted").map((e) => [e.fleet, e.port]), [[f.id, 4]], "taken: over the same day");
    assert.deepEqual([f.order, f.port, f.zone], [null, null, "south"], "at sea where it was, free for another order");
    ({ game, st, f } = blockading());
    st.wars = st.wars.filter((w) => !w.split("|").includes("BBB"));            // peace
    assert.deepEqual(ofType(runTo(game, game.day + 1), "blockadeLifted").map((e) => e.port), [4]);
    assert.equal(f.order, null);
});

test("fleets split and merge in the same place", () => {
    const game = tinyGame();
    const f = giveFleet(game, "AAA", { cogs: 10 });
    assert.match(refused(game, cmd("splitFleet", { fleet: f.id, ships: { cogs: 11 } })), /has 10 cogs/);
    assert.match(refused(game, cmd("splitFleet", { fleet: f.id, ships: { cogs: 10 } })), /whole fleet/);
    assert.match(refused(game, cmd("splitFleet", { fleet: f.id, ships: { frigates: 1 } })), /no ship/);
    const [ev] = order(game, cmd("splitFleet", { fleet: f.id, ships: { cogs: 4 } }));
    const part = game.state.fleets[ev.into];
    assert.deepEqual([f.ships.cogs, part.ships.cogs, part.port, part.zone], [6, 4, 1, "north"]);
    order(game, cmd("sail", { fleet: part.id, zone: "north" }));
    assert.match(refused(game, cmd("mergeFleet", { fleet: part.id, into: f.id })), /not in the same place/);
    order(game, cmd("sail", { fleet: part.id, port: 1 }));
    order(game, cmd("mergeFleet", { fleet: part.id, into: f.id }));
    assert.deepEqual([f.ships.cogs, game.state.fleets[part.id]], [10, undefined]);
});

test("an army crosses a strait in 2 months, only where its country has 10 ships in the zone", () => {
    const game = tinyGame();
    order(game, cmd("declareWar", { target: "CCC" }));
    assert.match(refused(game, cmd("move", { army: 3, to: 6 })), /no way/);   // no ships
    giveFleet(game, "AAA", { cogs: 9 });
    assert.match(refused(game, cmd("move", { army: 3, to: 6 })), /no way/);   // 9 are not 10
    giveFleet(game, "AAA", { cogs: 1 });                                       // in port counts, if it is in the zone
    order(game, cmd("move", { army: 3, to: 6 }));
    assert.deepEqual([game.state.armies[3].march.from, game.state.armies[3].march.to, game.state.armies[3].march.end], ["3", "6", 61]);
    const events = runTo(game, 61);
    assert.deepEqual(ofType(events, "siegeStart").map((e) => [e.settlement, e.by]), [[6, "AAA"]]);
});

test("an enemy fleet at sea in the zone closes the strait: no battle is fought for it, no army crosses", () => {
    for (const [port, zone] of [[null, "north"]]) {                            // at sea in the zone
        const game = tinyGame();
        order(game, cmd("declareWar", { target: "CCC" }));
        giveFleet(game, "AAA", { cogs: 30 });
        const foe = giveFleet(game, "CCC", { cogs: 1 }, port, zone);
        // the route goes no way through a strait not wholly its own; a march already set on it stops at the water
        assert.match(refused(game, cmd("move", { army: 3, to: 6 })), /no way/);
        const events = [];
        assert.equal(crossStrait(game, game.state.armies[3], "north", events), false);
        assert.deepEqual(ofType(events, "crossFailed").map((e) => e.why), ["an enemy fleet is at sea in the zone"]);
        assert.equal(ofType(events, "battle").length, 0, "no battle for the strait");
        // the sea cleared, the army crosses
        delete game.state.fleets[foe.id];
        order(game, cmd("move", { army: 3, to: 6 }));
        assert.equal(game.state.armies[3].march.to, "6");
    }
});

test("an enemy fleet in port, or only sailing through the zone, does not close the strait", () => {
    const inPort = tinyGame();
    order(inPort, cmd("declareWar", { target: "CCC" }));
    giveFleet(inPort, "AAA", { cogs: 10 });
    giveFleet(inPort, "CCC", { cogs: 10 }, 1, "north");
    order(inPort, cmd("move", { army: 3, to: 6 }));
    assert.equal(inPort.state.armies[3].march.to, "6");
    const game = tinyGame();
    order(game, cmd("declareWar", { target: "CCC" }));
    giveFleet(game, "AAA", { cogs: 10 });
    const foe = giveFleet(game, "CCC", { cogs: 10 }, null, "north");
    foe.moving = { to: "south", start: 0, end: 60 };
    order(game, cmd("move", { army: 3, to: 6 }));
    assert.equal(game.state.armies[3].march.to, "6");
});

test("a fleet split off, or merged into another, keeps the 3 months since its last battle", () => {
    const game = tinyGame(), st = game.state;
    const f = giveFleet(game, "AAA", { cogs: 10 }, 1, "north"), foe = giveFleet(game, "BBB", { cogs: 5 }, 4, "south");
    const until = st.day + 90;
    st.cooldowns[f.id < foe.id ? `${f.id}|${foe.id}` : `${foe.id}|${f.id}`] = until;   // they fought today
    const [ev] = order(game, cmd("splitFleet", { fleet: f.id, ships: { cogs: 4 } }));
    const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
    assert.equal(st.cooldowns[key(ev.into, foe.id)], until);
    const fresh = giveFleet(game, "AAA", { cogs: 2 }, 1, "north");
    order(game, cmd("mergeFleet", { fleet: ev.into, into: fresh.id }));
    assert.equal(st.cooldowns[key(fresh.id, foe.id)], until);
});

test("where the scenario sizes its sea zones, a hop takes the days of the zone entered — a fleet's and an army's at sea alike", async () => {
    const { hopInto, voyageDays } = await import("../../src/engine/map.js");
    const game = tinyGame(1, (sc) => { sc.seaZones.find((z) => z.id === "north").months = 0.5; sc.seaZones.find((z) => z.id === "south").months = 3; });
    assert.deepEqual([hopInto(game.map, "north"), hopInto(game.map, "south")], [Math.round(0.5 * 365 / 12), Math.round(3 * 365 / 12)]);
    assert.equal(voyageDays(game.map, ["north", "south"]), Math.round(0.5 * 365 / 12) + Math.round(3 * 365 / 12));
    const f = giveFleet(game, "AAA", { cogs: 10 }, null, "north");
    order(game, { type: "sail", country: "AAA", fleet: f.id, zone: "south" });
    assert.equal(game.state.fleets[f.id].moving.end - game.state.day, Math.round(3 * 365 / 12), "into the south: its three months");
    const plain = tinyGame();
    assert.equal(hopInto(plain.map, "south"), Math.round(2 * 365 / 12), "unsized: the scenario's months a zone");
});
