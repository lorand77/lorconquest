// The browser's state copy and map geometry (public/js/mirror.js), run in Node.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import scenario from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };
import { Game, buildMap } from "../../src/engine/index.js";
import { BATTLE_MS, hotkey, integrateTarget, victoryNote, addBattleSigns, battlePoint, battleSize, halfArmy, halfFleet, hireAll, recruitAll, holdLine, pauseButton, protectorateNews, sheetAfter, applyChanges, applyPrivate, along, armingCost, armyPoint, bestArming, modernising, outdatedMen, pikesToMuskets, buildLegs, cheapestOpenTech, compliance, endScreen, fitView, formatMen, isSelected, pinchView, pressGuard, routeLine, scoreboard, scoreNote, scoreText, tabForSelection, warAlert, wrapCopies, tradePostMarks, postLine } from "../../public/js/mirror.js";

test("a day's changes and private parts go into the copy of the state", () => {
    const state = { day: 3, countries: { BAV: { code: "BAV", name: "Bavaria" } }, settlements: { 48: { owner: "ULM" } }, armies: { 37: { id: 37 }, 48: { id: 48 } }, wars: [] };
    applyChanges(state, { day: 4, armies: { 37: { id: 37, at: "48" }, 48: null }, settlements: { 48: { owner: "BAV" } }, wars: ["BAV|ULM"] });
    assert.deepEqual(state, { day: 4, countries: { BAV: { code: "BAV", name: "Bavaria" } }, settlements: { 48: { owner: "BAV" } }, armies: { 37: { id: 37, at: "48" } }, wars: ["BAV|ULM"] });
    applyChanges(state, { day: 5 });
    assert.equal(state.day, 5);
    applyPrivate(state, "BAV", { treasury: 12 });
    assert.deepEqual(state.countries.BAV, { code: "BAV", name: "Bavaria", treasury: 12 });
});

test("legs: every route's line both ways, split at its pass", () => {
    const legs = buildLegs(scenario);
    const r = scenario.routes.find((x) => x.id === "route-37-48");
    assert.deepEqual(legs.get("37>48"), r.points);
    assert.deepEqual(legs.get("48>37"), [...r.points].reverse());
    const p6 = scenario.passes.find((p) => p.id === "P6");
    assert.deepEqual(legs.get("28>P6").at(-1), [p6.x, p6.y]);
    assert.deepEqual(legs.get("P6>33")[0], [p6.x, p6.y]);
    assert.ok(!legs.has("28>33"));
});

test("along a line, and where an army is drawn", () => {
    const line = [[0, 0], [10, 0], [10, 10]];
    assert.deepEqual(along(line, 0).at, [0, 0]);
    assert.deepEqual(along(line, 0.5).at, [10, 0]);
    assert.deepEqual(along(line, 0.75).at, [10, 5]);
    assert.deepEqual(along(line, 0.75).rest, [[10, 5], [10, 10]]);
    assert.deepEqual(along(line, 1).at, [10, 10]);
    const map = buildMap(scenario), legs = buildLegs(scenario);
    const s37 = scenario.settlements.find((s) => s.id === 37);
    assert.deepEqual(armyPoint({ at: "37" }, 5, legs, map.nodes), [s37.x, s37.y]);
    const halfway = armyPoint({ at: null, march: { from: "37", to: "48", start: 0, end: 84 } }, 42, legs, map.nodes);
    assert.deepEqual(halfway, along(legs.get("37>48"), 0.5).at);
});

test("the line of a planned route, from a place or from the middle of a leg", () => {
    const map = buildMap(scenario), legs = buildLegs(scenario);
    const fromPlace = routeLine({ at: "37" }, ["48", "49"], 0, legs, map.nodes);
    assert.deepEqual(fromPlace, [...legs.get("37>48"), ...legs.get("48>49").slice(1)]);
    const marching = { at: null, march: { from: "37", to: "48", start: 0, end: 84 } };
    const onwards = routeLine(marching, ["48"], 42, legs, map.nodes);
    assert.deepEqual(onwards[0], along(legs.get("37>48"), 0.5).at);
    assert.deepEqual(onwards.at(-1), legs.get("37>48").at(-1));
    const back = routeLine(marching, ["37"], 42, legs, map.nodes);
    assert.deepEqual(back.at(-1), legs.get("37>48")[0]);              // turned back: it ends where it started
});

test("men on a marker", () => {
    assert.deepEqual([0, 750, 1000, 1234, 9999, 12400].map(formatMen), ["0", "750", "1k", "1.2k", "10k", "12k"]);
});

test("where fleets are drawn: in a port out in the water it faces, at sea in their zone, or between zones — never on land", async () => {
    const { fleetPoints } = await import("../../public/js/mirror.js");
    const map = buildMap(scenario);
    const state = { fleets: {
        1: { id: 1, port: 2, zone: "oslofjord", moving: null },
        2: { id: 2, port: 2, zone: "oslofjord", moving: null },
        3: { id: 3, port: null, zone: "skagerrak", moving: null },
        4: { id: 4, port: null, zone: "oslofjord", moving: { to: "skagerrak", start: 0, end: 61 } },
    } };
    const pts = fleetPoints(state, map.nodes, map.zones, 30.5);
    const harbour = map.zones.get("oslofjord").harbours["2"], sk = map.zones.get("skagerrak");
    assert.equal(harbour.length, 4, "tools/map.js gives a port four spots in clear water");
    assert.deepEqual([pts.get(1), pts.get(2)], [harbour[0], harbour[1]], "a second fleet in the same port sits further out");
    assert.deepEqual(pts.get(3), sk.fleets[0]);
    assert.deepEqual(pts.get(4), along(map.zones.get("oslofjord").lanes.skagerrak, 30.5 / 61).at, "halfway along the lane");
    assert.deepEqual(map.zones.get("oslofjord").lanes.skagerrak[0], map.zones.get("oslofjord").fleets[0], "which starts where a fleet at sea is drawn");
    // more fleets than spots go on along the column's line
    const many = { fleets: Object.fromEntries([1, 2, 3, 4, 5].map((id) => [id, { id, port: 2, zone: "oslofjord", moving: null }])) };
    const [x3, y3] = harbour[3], [x2, y2] = harbour[2];
    assert.deepEqual(fleetPoints(many, map.nodes, map.zones, 0).get(5), [2 * x3 - x2, 2 * y3 - y2]);
    // a fleet blockading a port is drawn off it, on the port's outer spots; a second one beyond it
    const shut = { fleets: { 7: { id: 7, port: null, zone: "oslofjord", moving: null, order: { type: "blockade", port: 2 } },
        8: { id: 8, port: null, zone: "oslofjord", moving: null, order: { type: "blockade", port: 2 } }, 9: { id: 9, port: null, zone: "oslofjord", moving: null, order: { type: "patrol" } } } };
    const at = fleetPoints(shut, map.nodes, map.zones, 0);
    assert.deepEqual([at.get(7), at.get(8), at.get(9)], [harbour[2], harbour[3], map.zones.get("oslofjord").fleets[0]], "a patrol stays in the zone's column");
    // a map without the spots: below the port's marker and the zone's name, as before
    const bare = new Map([...map.zones].map(([id, z]) => [id, { ...z, fleets: undefined, harbours: undefined }]));
    const oslo = map.nodes.get("2"), old = fleetPoints(state, map.nodes, bare, 30.5);
    assert.deepEqual([old.get(1), old.get(2), old.get(3)], [[oslo.x - 8, oslo.y + 20], [oslo.x - 8, oslo.y + 36], [sk.label.x, sk.label.y + 14]]);
});

test("what is selected on the map opens the tab that deals with it", () => {
    const town = { kind: "settlement" }, pass = { kind: "pass" };
    assert.equal(tabForSelection({ kind: "army", id: 37 }, "BAV"), "selection");
    assert.equal(tabForSelection({ kind: "fleet", id: 101 }, "BAV"), "selection");
    assert.equal(tabForSelection({ kind: "place", key: "37" }, "BAV", { place: town, owner: "BAV" }), "shop", "one's own settlement: the shop");
    assert.equal(tabForSelection({ kind: "place", key: "48" }, "BAV", { place: town, owner: "ULM" }), "selection", "another's: the map");
    assert.equal(tabForSelection({ kind: "place", key: "P1" }, "BAV", { place: pass, owner: "BAV" }), "selection", "a pass: the map");
    assert.equal(tabForSelection({ kind: "country", code: "BAV" }, "BAV"), "country", "one's own land: the country");
    assert.equal(tabForSelection({ kind: "country", code: "ULM" }, "BAV"), "diplomacy", "another country's: diplomacy");
    assert.equal(tabForSelection({ kind: "country", code: "REB1" }, "BAV", { rebel: true }), "selection", "peasant rebels: the map");
    assert.equal(tabForSelection(null, "BAV"), null, "nothing (the sea): the tab stays");
});

test("the view stays on the map: shaped like its box, no larger than the map, never past an edge", () => {
    const W = 1308, H = 1165;
    // a wide box (2:1): the whole width fits, and half of it in height (654 of 1165), which can be panned
    assert.deepEqual(fitView({ x: -500, y: -500, w: 99999 }, W, H, 2), { x: 0, y: 0, w: 1308, h: 654 });
    // a tall box (1:2): the whole height fits, and less than half the width (582.5 of 1308)
    assert.deepEqual(fitView({ x: 0, y: 0, w: 99999 }, W, H, 0.5), { x: 0, y: 0, w: 582.5, h: 1165 });
    // panned past the right and bottom edges: pulled back to them
    const v = fitView({ x: 5000, y: 5000, w: 300 }, W, H, 1.5);
    assert.deepEqual(v, { x: W - 300, y: H - 200, w: 300, h: 200 });
    // zoomed in too far: a twelfth of the map's width at most
    assert.equal(fitView({ x: 100, y: 100, w: 1 }, W, H, 1.5).w, W / 12);
    // a big map (the world's: 5,708 wide) comes closer, to 150 of its units — the super zoom for its crowded places
    assert.equal(fitView({ x: 100, y: 100, w: 1 }, 5708, 2900, 1.5).w, 150);
    assert.equal(fitView({ x: 100, y: 100, w: 1 }, 2855, 1500, 1.5).w, 150);
});

test("arming men costs the lots of 1000 the reserve lacks; one click picks the best weapon the treasury pays for", () => {
    assert.deepEqual(armingCost({ pikes: 300 }, "pikes", 1000, 30000), { lots: 1, cost: 30000 });
    assert.deepEqual(armingCost({ pikes: 300 }, "pikes", 2500, 30000), { lots: 3, cost: 90000 });
    assert.deepEqual(armingCost({ pikes: 3000 }, "pikes", 2500, 30000), { lots: 0, cost: 0 });
    assert.deepEqual(armingCost({}, "unarmed", 1000, undefined), { lots: 0, cost: 0 });
    assert.deepEqual(armingCost({ cannons: 30 }, "cannons", 2000, 100000), { lots: 2, cost: 200000 });       // 200 cannons for 2,000 men
    const prices = { swords: 25000, pikes: 30000, cavalry: 60000, muskets: 100000 };
    const country = { techs: ["swords", "pikes", "cavalry"], reserve: { swords: 0, pikes: 0, cavalry: 0 }, treasury: 100000 };
    assert.deepEqual(bestArming(country, 1000, prices), { weapon: "cavalry", n: 1000, lots: 1, cost: 60000 });
    assert.deepEqual(bestArming(country, 2000, prices), { weapon: "pikes", n: 2000, lots: 2, cost: 60000 });
    assert.deepEqual(bestArming({ ...country, treasury: 0, reserve: { swords: 2000 } }, 2000, prices), { weapon: "swords", n: 2000, lots: 0, cost: 0 });
    assert.equal(bestArming({ ...country, treasury: 0 }, 1000, prices), null);
    assert.equal(bestArming(country, 0, prices), null);
});

test("a second click on the selected army or fleet lets it go; anything else is a new pick", () => {
    assert.equal(isSelected({ kind: "army", id: 3 }, { kind: "army", id: 3 }), true);
    assert.equal(isSelected({ kind: "fleet", id: 2 }, { kind: "fleet", id: 2 }), true);
    assert.equal(isSelected({ kind: "army", id: 3 }, { kind: "army", id: 4 }), false);
    assert.equal(isSelected({ kind: "army", id: 3 }, { kind: "fleet", id: 3 }), false);       // a fleet with the same number
    assert.equal(isSelected({ kind: "place", key: "37" }, { kind: "place", key: "37" }), false); // a place: clicking it again keeps it
    assert.equal(isSelected(null, { kind: "army", id: 3 }), false);
});

test("the end screen: victory, defeat by another or by falling, game over; the standings with the winner first and you marked", () => {
    const table = { BAV: { settlements: 45, pop: 900000 }, SAX: { settlements: 20, pop: 400000 }, AUS: { settlements: 20.5, pop: 380000 } };
    for (let i = 0; i < 12; i++) table[`C${i}`] = { settlements: 1, pop: 10000 + i };
    table.ZZZ = { settlements: 0, pop: 0 };
    const names = { BAV: "Bavaria", SAX: "Saxony", AUS: "Austria", ZZZ: "Zed" };
    const base = { table, names, target: 45, endYear: 1650 };
    const won = endScreen({ ...base, me: "BAV", end: { winner: "BAV", why: "reached" } });
    assert.deepEqual([won.kind, won.title, won.subtitle, won.final], ["victory", "Victory!", "Bavaria wins, holding 45 settlements of the 45 needed.", true]);
    assert.deepEqual(won.rows.slice(0, 3).map((r) => [r.rank, r.code, r.you, r.winner]), [[1, "BAV", true, true], [2, "AUS", false, false], [3, "SAX", false, false]]);
    assert.equal(won.rows.length, 10);
    // beaten by another person, on time: their name is given; you are added after the ten if you are not among them
    const lost = endScreen({ ...base, me: "ZZZ", players: { BAV: "alice", ZZZ: "bob" }, end: { winner: "BAV", why: "end" } });
    assert.deepEqual([lost.kind, lost.subtitle], ["defeat", "Bavaria (alice) wins, holding the most settlements when 1650 came, 45."]);
    assert.deepEqual([lost.rows.length, lost.rows[10].code, lost.rows[10].you, lost.rows[10].rank], [11, "ZZZ", true, 16]);
    // fallen: alone the game ends; with others it goes on, and the screen is not the last word
    assert.equal(endScreen({ ...base, me: "SAX", end: { winner: null, defeated: true } }).subtitle, "Saxony is no more: its last settlement has fallen.");
    assert.equal(endScreen({ ...base, me: "SAX", players: { SAX: "a", AUS: "b" }, end: { winner: null, defeated: true } }).subtitle, "Every player's country has fallen.");
    const out = endScreen({ ...base, me: "SAX", players: { SAX: "a", AUS: "b" }, end: { out: true } });
    assert.deepEqual([out.kind, out.final], ["defeat", false]);
    assert.match(out.subtitle, /you may watch to the end/);
    const gone = endScreen({ ...base, me: "SAX", end: { winner: null, abandoned: true } });
    assert.deepEqual([gone.kind, gone.title, gone.final], ["over", "Game over", true]);
});

test("the war banner: who declared war on you, who joins them, who joins you — and later joiners added while it shows", () => {
    assert.equal(warAlert([{ type: "war", country: "AUS", target: "SAX" }], "BAV"), null);         // a war of others
    const w = warAlert([
        { type: "war", country: "AUS", target: "BAV" },
        { type: "joins", country: "HUN", enemy: "BAV", side: "att" },
        { type: "joins", country: "SAX", enemy: "AUS", side: "def" },
        { type: "joins", country: "POL", enemy: "BRB", side: "att" },                                // another war
    ], "BAV");
    assert.deepEqual(w, { attackers: ["AUS"], against: ["HUN"], allies: ["SAX"] });
    // a day later an ally answers its call: added; a day with nothing new for the banner: nothing
    assert.deepEqual(warAlert([{ type: "joins", country: "BOH", enemy: "AUS", side: "def" }], "BAV", w), { attackers: ["AUS"], against: ["HUN"], allies: ["SAX", "BOH"] });
    assert.equal(warAlert([{ type: "capture" }], "BAV", w), null);
    // with the banner closed, joiners alone raise nothing; a second declaration adds to an open one
    assert.equal(warAlert([{ type: "joins", country: "BOH", enemy: "BAV", side: "att" }], "BAV"), null);
    assert.deepEqual(warAlert([{ type: "war", country: "STY", target: "BAV" }], "BAV", w).attackers, ["AUS", "STY"]);
});

test("where the end is scored: the standings, the end screen and the note by score", () => {
    const table = { MNG: { settlements: 62, pop: 700000, points: 7.6 }, CAS: { settlements: 14, pop: 200000, points: 9.1 }, POR: { settlements: 3, pop: 50000, points: 2 } };
    const rows = scoreboard({ table, power: {}, alive: ["MNG", "CAS", "POR"], me: "POR", key: "score", n: 2 });
    assert.deepEqual(rows.map((r) => [r.rank, r.code, r.value]), [[1, "CAS", 9.1], [2, "MNG", 7.6], [3, "POR", 2]]);
    assert.deepEqual([scoreText("score", 9.14), scoreText("settlements", 14), scoreText("settlements", 2.5)], ["9.1", "14", "2.5"]);
    const end = endScreen({ me: "MNG", end: { winner: "CAS", why: "end" }, table, names: { CAS: "Castile" }, target: 188, endYear: 1650 });
    assert.equal(end.subtitle, "Castile wins, with the highest score when 1650 came, 9.1.");
    assert.deepEqual(end.rows.map((r) => [r.code, r.points]), [["CAS", 9.1], ["MNG", 7.6], ["POR", 2]]);
    assert.equal(victoryNote({ settlements: 188, endYear: 1650, score: true }, null, (c) => c, String), "188 to win; at the start of 1650 the highest score wins");
    const mine = { standing: 3.2, start: 2.1, land: 0.021, people: 0.018, wealth: 0.03, research: 0.009, army: 0.012, navy: 0.04, prosperity: 1.15, points: 5.4 };
    assert.match(scoreNote("score", { mine, endYear: 1650 }), /^share of the world now, plus twice the gain since the start, the highest in 1650 wins\. Yours: 3\.2 now, 2\.1 at the start — land 2\.1%, .* navy 4\.0%, × 1\.15 for wealth a head$/);
    assert.equal(scoreNote("people"), "their own and their subjects'");
    assert.equal(scoreNote("settlements", { victory: "45 to win" }), "45 to win");
    // a game not scored: no points in the standings
    assert.ok(!("points" in endScreen({ me: null, end: { winner: "MNG", why: "end" }, table: { MNG: { settlements: 1, pop: 1 } }, names: {}, target: 2, endYear: 1650 }).rows[0]));
});

test("someone watching gets the end as Game over, with who won: neither a victory nor a defeat of theirs", () => {
    const table = { BAV: { settlements: 45, pop: 900000 }, SAX: { settlements: 20, pop: 400000 } };
    const s = endScreen({ me: null, end: { winner: "BAV", why: "reached" }, table, names: { BAV: "Bavaria", SAX: "Saxony" }, players: { BAV: "alice" }, target: 45, endYear: 1650 });
    assert.deepEqual([s.kind, s.title, s.subtitle, s.final], ["over", "Game over", "Bavaria (alice) wins, holding 45 settlements of the 45 needed.", true]);
    assert.ok(!s.rows.some((r) => r.you));
    assert.equal(endScreen({ me: null, end: { winner: null, defeated: true }, table, names: {}, target: 45, endYear: 1650 }).subtitle, "Every player's country has fallen.");
});

test("the tech offered at one click when nothing is researched: the cheapest open now, or none", () => {
    const techs = { handCannons: { cost: 1.5, needs: "swords" }, arquebuses: { cost: 2, needs: "handCannons" }, carracks: { cost: 3, needs: "cogs" } };
    const cost = (id) => techs[id].cost;
    assert.equal(cheapestOpenTech(techs, ["swords", "cogs"], cost), "handCannons");
    assert.equal(cheapestOpenTech(techs, ["swords", "cogs", "handCannons"], cost), "arquebuses");      // now open, and cheaper than carracks
    assert.equal(cheapestOpenTech(techs, ["cogs"], cost), "carracks");
    assert.equal(cheapestOpenTech(techs, ["swords", "cogs", "handCannons", "arquebuses", "carracks"], cost), null);
    // a tech with a year opens only then: the trace italienne from 1520
    const later = { ...techs, fortifications: { cost: 1, needs: "arquebuses", from: 1520 } }, all = ["swords", "cogs", "handCannons", "arquebuses", "carracks"];
    assert.equal(cheapestOpenTech(later, all, (id) => later[id].cost, 1519), null);
    assert.equal(cheapestOpenTech(later, all, (id) => later[id].cost, 1520), "fortifications");
});

test("a press in the panel holds the days' rebuilds, but a click's own redraw goes through at once (the Split… form)", () => {
    const deferred = [], press = pressGuard((fn) => deferred.push(fn));
    // a click on a button: down, up (the release defers its end), then the click — which ends the press before its handler
    press.down();
    assert.equal(press.pressed, true);                      // a day's rebuild now would swallow the click: held
    press.up();
    assert.equal(press.pressed, true);
    press.click();
    assert.equal(press.pressed, false, "the button's handler may redraw the panel");
    deferred.splice(0).forEach((fn) => fn());
    assert.equal(press.pressed, false);
    // a press released without a click (a drag off the button) ends just after the release
    press.down();
    press.up();
    assert.equal(press.pressed, true);
    deferred.splice(0).forEach((fn) => fn());
    assert.equal(press.pressed, false);
    press.up();                                             // a release with no press: nothing to end
    assert.equal(deferred.length, 0);
});

test("the scoreboard: the five ahead by settlements, people or military, and you after them if not among them", () => {
    const table = {
        BAV: { settlements: 9, pop: 300000 }, SAX: { settlements: 9, pop: 350000 }, AUS: { settlements: 12.5, pop: 280000 },
        BOH: { settlements: 4, pop: 500000 }, HUN: { settlements: 6, pop: 200000 }, POL: { settlements: 5, pop: 210000 },
        ULM: { settlements: 1, pop: 10000 }, OUT: { settlements: 0, pop: 0 },
    };
    const power = { BAV: 50, SAX: 20, AUS: 30, BOH: 10, HUN: 90, POL: 40, ULM: 5 };
    const alive = ["BAV", "SAX", "AUS", "BOH", "HUN", "POL", "ULM"];                  // OUT is out of the game
    const codes = (rows) => rows.map((r) => `${r.rank}${r.code}${r.you ? "*" : ""}`);
    // settlements as victory counts them, ties to the more people
    assert.deepEqual(codes(scoreboard({ table, power, alive, me: "BAV" })), ["1AUS", "2SAX", "3BAV*", "4HUN", "5POL"]);
    assert.deepEqual(codes(scoreboard({ table, power, alive, me: "ULM" })), ["1AUS", "2SAX", "3BAV", "4HUN", "5POL", "7ULM*"]);
    assert.deepEqual(codes(scoreboard({ table, power, alive, me: "ULM", key: "people" })), ["1BOH", "2SAX", "3BAV", "4AUS", "5POL", "7ULM*"]);
    assert.deepEqual(codes(scoreboard({ table, power, alive, me: null, key: "military" })), ["1HUN", "2BAV", "3POL", "4AUS", "5SAX"]);
    assert.equal(scoreboard({ table, power, alive, me: "BAV" })[0].value, 12.5);
});

test("pinching the map zooms by the fingers' spread and keeps the point under them where it was", () => {
    const W = 1200, H = 800, aspect = 1.5, start = { x: 0, y: 0, w: 1200 };       // the whole map, in a box 600 px wide
    // fingers twice as far apart, at the box's middle (300, 200 px), which showed the map's middle (600, 400): half the width,
    // still centred there
    assert.deepEqual(pinchView(start, { from: 100, to: 200, anchor: { x: 600, y: 400 }, at: { x: 300, y: 200 }, width: 600 }, W, H, aspect),
        { x: 300, y: 200, w: 600, h: 400 });
    // the fingers also moved 100 px left: the point under them moves with them
    assert.deepEqual(pinchView(start, { from: 100, to: 200, anchor: { x: 600, y: 400 }, at: { x: 200, y: 200 }, width: 600 }, W, H, aspect),
        { x: 400, y: 200, w: 600, h: 400 });
    // pinched in past the whole map: no further out than the map
    assert.equal(pinchView(start, { from: 200, to: 50, anchor: { x: 600, y: 400 }, at: { x: 300, y: 200 }, width: 600 }, W, H, aspect).w, 1200);
});

test("compliance: the share of 20 years held, ready at 100%; nothing for a settlement core already", () => {
    const years = 20 * 365, s = { owner: "AAA", cores: [], heldSince: 100 };
    assert.deepEqual(compliance(s, 100 + 5 * 365, years), { core: false, pct: 25, daysLeft: 15 * 365, ready: false });
    assert.deepEqual(compliance(s, 100 + years + 50, years), { core: false, pct: 100, daysLeft: 0, ready: true });
    assert.deepEqual(compliance({ ...s, cores: ["AAA"] }, 5000, years), { core: true });
});

test("the panel as a sheet on a phone: a tap steps it up and round, a swipe one step, picking something or a tab shows at least half", () => {
    assert.deepEqual(["collapsed", "half", "full"].map((s) => sheetAfter(s, "tap")), ["half", "full", "collapsed"]);
    assert.deepEqual(["collapsed", "half", "full"].map((s) => sheetAfter(s, "up")), ["half", "full", "full"]);
    assert.deepEqual(["collapsed", "half", "full"].map((s) => sheetAfter(s, "down")), ["collapsed", "collapsed", "half"]);
    assert.deepEqual(["collapsed", "half", "full"].map((s) => sheetAfter(s, "select")), ["half", "half", "full"]);
    assert.equal(sheetAfter("collapsed", "tab"), "half");
    assert.equal(sheetAfter("full", "deselect"), "full");
    assert.equal(sheetAfter(undefined, "tap"), "half");
});

test("a phone's slim bar: money and the date in few characters", async () => {
    const { shortMoney, shortDate } = await import("../../public/js/mirror.js");
    assert.deepEqual([980, 1234, 12345, 123456, 1234567, 12345678, -45678].map(shortMoney), ["980", "1.2K", "12K", "123K", "1.2M", "12M", "−45K"]);
    assert.equal(shortMoney(999999), "999K", "rounded down, never up into the next unit");
    assert.equal(shortDate("3 March 1452"), "3 Mar 1452");
    assert.equal(shortDate("1 May 1500"), "1 May 1500");
});

test("the keys: arrows pan, W A S D are letters with jobs of their own, nothing with Ctrl, Alt or ⌘", async () => {
    const { hotkey, HOTKEYS } = await import("../../public/js/mirror.js");
    const k = (key, mods = {}) => hotkey({ key, ...mods });
    assert.deepEqual(["1", "3", "6", "d", "D"].map((x) => k(x)), ["tab:selection", "tab:shop", "tab:events", "tab:diplomacy", "tab:diplomacy"]);
    assert.deepEqual(["ArrowLeft", "ArrowDown"].map((x) => k(x)), ["pan:-1,0", "pan:0,1"]);
    assert.deepEqual(["w", "a", "s"].map((x) => k(x)), ["whole", "army:1", "split"]);
    assert.equal(k("Tab", { shiftKey: true }), "army:-1");
    assert.equal(k("A", { shiftKey: true }), "army:-1");
    assert.deepEqual([k("Enter"), k("Enter", { shiftKey: true })], ["march", "marchStorm"]);
    assert.deepEqual([k(" "), k("+"), k("="), k("-"), k("?"), k("Escape"), k("t"), k("b"), k("m"), k("f"), k("c"), k("n"), k("p")],
        ["pause", "zoomIn", "zoomIn", "zoomOut", "help", "escape", "storm", "sortie", "merge", "fleet", "chat", "notices", "picture"]);
    assert.equal(k("s", { ctrlKey: true }), null, "Ctrl+S is the browser's");
    assert.equal(k("r", { metaKey: true }), null);
    assert.equal(k("x"), null);
    assert.deepEqual([k(","), k("<"), k("."), k(">")], ["slower", "slower", "faster", "faster"]);
    assert.ok(HOTKEYS.length >= 15 && HOTKEYS.every(([keys, does]) => keys && does));
});

test("a game's speeds alone: one step slower or faster, no further than ½× and 4×; the phone's button goes round", async () => {
    const { SPEEDS, speedAfter, speedName } = await import("../../public/js/mirror.js");
    assert.deepEqual(SPEEDS.map((s) => speedAfter(s, "faster")), [1, 2, 4, 4]);
    assert.deepEqual(SPEEDS.map((s) => speedAfter(s, "slower")), [0.5, 0.5, 1, 2]);
    assert.deepEqual(SPEEDS.map((s) => speedAfter(s, "cycle")), [1, 2, 4, 0.5]);
    assert.deepEqual(SPEEDS.map(speedName), ["½×", "1×", "2×", "4×"]);
    const { SPEEDS: server } = await import("../../src/game/socket.js");
    assert.deepEqual(SPEEDS, server, "the page offers what the server takes");
});

test("a fleet sailing between two sea zones is drawn along the lane between them (through the water), every neighbour having one", async () => {
    const { fleetPoints } = await import("../../public/js/mirror.js");
    for (const sc of [JSON.parse(fs.readFileSync(new URL("../../scenarios/mitteleuropa/scenario.json", import.meta.url))),
        JSON.parse(fs.readFileSync(new URL("../../scenarios/historical-1440/scenario.json", import.meta.url)))]) {
        const zones = new Map(sc.seaZones.map((z) => [z.id, z]));
        for (const z of sc.seaZones) for (const o of z.next) {
            const lane = z.lanes[o];
            assert.ok(lane?.length >= 2, `${z.id} to ${o}`);
            assert.deepEqual(lane[0], [z.label.x, z.label.y + 14], "from the one zone's fleet mark");
            assert.deepEqual(lane.at(-1), [zones.get(o).label.x, zones.get(o).label.y + 14], "to the other's");
            assert.deepEqual(zones.get(o).lanes[z.id], [...lane].reverse(), "the same water both ways");
        }
    }
    // halfway along a bent lane, the fleet is on the lane, not on the straight line between its ends
    const sc = JSON.parse(fs.readFileSync(new URL("../../scenarios/historical-1440/scenario.json", import.meta.url)));
    const zones = new Map(sc.seaZones.map((z) => [z.id, z]));
    const lane = zones.get("kattegat").lanes["baltic-sea"];
    const state = { fleets: { 1: { id: 1, zone: "kattegat", moving: { to: "baltic-sea", start: 0, end: 100 }, port: null } } };
    const [x, y] = fleetPoints(state, new Map(), zones, 50).get(1);
    const onSegment = lane.slice(1).some((b, i) => {
        const a = lane[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return Math.abs(Math.hypot(x - a[0], y - a[1]) + Math.hypot(b[0] - x, b[1] - y) - len) < 1e-6;
    });
    assert.ok(lane.length > 2 && onSegment, "on the lane's bends");
});

test("modernising: swords, older guns and — with muskets — cavalry given the best gun, the worst first, as the money allows; never pikes", () => {
    const prices = { muskets: 100000, arquebuses: 70000, handCannons: 50000 };
    const men = { unarmed: 50, swords: 1200, pikes: 900, cavalry: 300, handCannons: 600, arquebuses: 400, muskets: 100 };
    const country = (techs, treasury, reserve = {}) => ({ techs, treasury, reserve });
    assert.equal(modernising(country(["swords", "pikes"], 1e6), men, prices), null, "no gun researched: nothing to modernise to");
    assert.deepEqual(modernising(country(["handCannons", "arquebuses", "muskets"], 1e6, { muskets: 200 }), men, prices),
        { weapon: "muskets", want: 2500, n: 2500, lots: 3, cost: 300000, jobs: [{ from: "swords", n: 1200 }, { from: "handCannons", n: 600 }, { from: "cavalry", n: 300 }, { from: "arquebuses", n: 400 }] });
    assert.ok(!modernising(country(["arquebuses"], 1e6), men, prices).jobs.some((j) => j.from === "cavalry"), "before muskets the cavalry stays");
    // a treasury for one lot: 200 from the reserve and 1000 bought, the swords first
    assert.deepEqual(modernising(country(["muskets"], 150000, { muskets: 200 }), men, prices), { weapon: "muskets", want: 2500, n: 1200, lots: 1, cost: 100000, jobs: [{ from: "swords", n: 1200 }] });
    assert.deepEqual(modernising(country(["handCannons"], 0), men, prices), { weapon: "handCannons", want: 1200, n: 0, lots: 0, cost: 0, jobs: [] }, "nothing to pay with");
    assert.equal(modernising(country(["handCannons"], 1e6), { ...men, swords: 0 }, prices), null, "only pikes, cavalry and guns as good");
    const state = { armies: { 1: { owner: "BAV", men }, 2: { owner: "BAV", men: { ...men, swords: 0 } }, 3: { owner: "AUS", men } } };
    assert.deepEqual([outdatedMen(state, "BAV", "muskets"), outdatedMen(state, "BAV", "arquebuses"), outdatedMen(state, "BAV", "sharpshooters")], [2500 + 1300, 1800 + 600, 0]);
});

test("pikes to muskets: every pikeman of an army or none, once muskets are researched — the reserve first, whole lots bought", () => {
    const prices = { muskets: 100000 }, men = { pikes: 2500, muskets: 5000 };
    assert.equal(pikesToMuskets({ techs: ["arquebuses"], reserve: {}, treasury: 1e6 }, men, prices), null, "no muskets yet");
    assert.equal(pikesToMuskets({ techs: ["muskets"], reserve: {}, treasury: 1e6 }, { ...men, pikes: 0 }, prices), null, "no pikes");
    assert.deepEqual(pikesToMuskets({ techs: ["muskets"], reserve: { muskets: 600 }, treasury: 250000 }, men, prices), { n: 2500, lots: 2, cost: 200000, affordable: true });
    assert.equal(pikesToMuskets({ techs: ["muskets"], reserve: {}, treasury: 250000 }, men, prices).affordable, false, "3 lots: 300,000");
});

test("fleets by a click: the zone a point of the sea is in, the way between zones, and what a click asks of a fleet", async () => {
    const { seaZoneAt, zonePath, fleetOrder } = await import("../../public/js/mirror.js");
    const map = buildMap(scenario);
    for (const z of scenario.seaZones) for (const [x, y] of z.fleets) assert.equal(seaZoneAt(scenario, x, y), z.id, `${z.id}'s own water`);
    const one = scenario.settlements.find((s) => s.id === 37);
    assert.equal(seaZoneAt(scenario, one.x, one.y), null, "Munich: land");
    assert.equal(seaZoneAt(scenario, -5, 10), null, "off the map");
    assert.deepEqual(zonePath(map.zones, "north-sea", "kattegat"), ["skagerrak", "oslofjord", "kattegat"]);
    assert.deepEqual(zonePath(map.zones, "kattegat", "kattegat"), []);
    // NED's fleet in Rotterdam (57, the North Sea); NED at war with HAM (66, a North Sea port) and BRE (65) at peace
    const state = { settlements: { 57: { owner: "NED" }, 66: { owner: "HAM" }, 65: { owner: "BRE" }, 3: { owner: "NED" } }, wars: ["HAM|NED"] };
    const order = (f, target) => fleetOrder(state, map.zones, map.nodes, "NED", f, target);
    const inPort = { id: 9, zone: "north-sea", port: 57, moving: null }, atSea = { ...inPort, port: null };
    assert.deepEqual(order(inPort, { zone: "north-sea" }), { cmd: { type: "sail", fleet: 9, zone: "north-sea" }, goal: null }, "out to sea");
    assert.match(order(atSea, { zone: "north-sea" }).error, /at sea in North Sea already/);
    assert.deepEqual(order(atSea, { zone: "skagerrak" }), { cmd: { type: "sail", fleet: 9, zone: "skagerrak" }, goal: null });
    assert.deepEqual(order(atSea, { zone: "kattegat" }), { cmd: { type: "sail", fleet: 9, zone: "skagerrak" }, goal: { zone: "kattegat" } }, "the first hop, the rest kept");
    assert.deepEqual(order(atSea, { port: 57 }), { cmd: { type: "sail", fleet: 9, port: 57 }, goal: null }, "into its own port");
    assert.deepEqual(order(atSea, { port: 3 }).goal, { port: 3 }, "a port of ours in the Baltic: sailing for it");
    assert.deepEqual(order(atSea, { port: 66 }), { cmd: { type: "blockade", fleet: 9, port: 66 }, goal: null }, "an enemy's port in its zone, from the sea");
    assert.deepEqual(order(inPort, { port: 66 }), { cmd: { type: "sail", fleet: 9, zone: "north-sea" }, goal: { port: 66 } }, "from port: to sea first");
    assert.match(order(atSea, { port: 65 }).error, /a port of yours to enter, or an enemy's/);
    assert.deepEqual(order({ ...atSea, moving: { to: "skagerrak" } }, { zone: "kattegat" }), { cmd: null, goal: { zone: "kattegat" } }, "on its way: the goal only");
});

test("a march planned before a war: the way into a country at peace with us as if at war with it, others' land still closed; due once at war", async () => {
    const { routeAsAtWar, premovesDue } = await import("../../public/js/mirror.js");
    const { Game, routeFor } = await import("../../src/engine/index.js");
    const game = Game.create(scenario, { seed: 1 }), st = game.state;
    const munich = Object.values(st.armies).find((a) => a.owner === "BAV" && a.at === "37");
    assert.equal(routeFor(game, munich, "35"), null, "Linz, Austria's: closed while at peace");
    const then = routeAsAtWar(game, munich, "35", "AUS", routeFor);
    assert.deepEqual(then.path.at(-1), "35");
    assert.ok(then.days > 0);
    assert.equal(st.wars.includes("AUS|BAV"), false, "the game itself is not touched");
    assert.equal(routeAsAtWar(game, munich, "34", "SAL", routeFor), null, "Salzburg lies beyond Austria's land, still closed");
    const plans = new Map([[1, { to: "35", storm: true, target: "AUS" }], [2, { to: "39", storm: false, target: "TYR" }]]);
    assert.deepEqual(premovesDue(plans, st, "BAV"), []);
    assert.deepEqual(premovesDue(plans, { ...st, wars: [...st.wars, "AUS|BAV"] }, "BAV"), [{ army: 1, to: "35", storm: true, target: "AUS" }]);
});

test("a protectorate's war: one the player may join, as a call to arms pops up; it joining the player's war, as an ally does", () => {
    const state = {
        countries: { BAV: { out: null }, JEN: { overlord: "BAV", subjectKind: "protectorate", out: null }, ULM: { overlord: "BAV", subjectKind: "vassal", out: null },
            SAX: { out: null }, AUS: { out: null }, RB: { rebel: true } },
        wars: ["AUS|BAV", "AUS|JEN", "JEN|RB", "JEN|SAX"],
    };
    assert.deepEqual(protectorateNews([{ type: "war", country: "SAX", target: "JEN" }], state, "BAV"), [{ what: "may", ally: "JEN", enemy: "SAX", ours: true }], "Saxony attacks Jena");
    assert.deepEqual(protectorateNews([{ type: "joins", country: "JEN", enemy: "AUS", side: "def" }], state, "BAV"), [{ what: "joined", ally: "JEN", enemy: "AUS", ours: true }], "Jena joins our war");
    assert.deepEqual(protectorateNews([{ type: "war", country: "JEN", target: "AUS" }], state, "BAV"), [], "at war with Austria already");
    assert.deepEqual(protectorateNews([{ type: "war", country: "RB", target: "JEN" }], state, "BAV"), [], "peasants are no war to join");
    assert.deepEqual(protectorateNews([{ type: "war", country: "SAX", target: "ULM" }], { ...state, wars: ["SAX|ULM"] }, "BAV"), [], "a vassal's wars are ours anyway");
    // the protectorate's side: its overlord's war
    const jena = protectorateNews([{ type: "war", country: "SAX", target: "BAV" }], { ...state, wars: ["BAV|SAX"] }, "JEN");
    assert.deepEqual(jena, [{ what: "may", ally: "BAV", enemy: "SAX", ours: false }]);
    assert.deepEqual(protectorateNews([{ type: "war", country: "SAX", target: "JEN" }, { type: "war", country: "SAX", target: "JEN" }], state, "BAV").length, 1, "once");
    assert.deepEqual(protectorateNews([], state, null), []);
});

test("an army or a fleet as a player tells it from another: by its strength, not its number", async () => {
    const { armyStrength, fleetStrength } = await import("../../public/js/mirror.js");
    assert.equal(armyStrength({ men: { swords: 8000, pikes: 4400 }, cannons: 40 }), "12k men, 40 cannons");
    assert.equal(armyStrength({ men: { swords: 800 }, cannons: 1 }), "800 men, 1 cannon");
    assert.equal(armyStrength({ men: { swords: 2500 }, cannons: 0 }), "2.5k men");
    assert.equal(fleetStrength({ ships: { cogs: 12, carracks: 12, galleons: 0 } }), "24 ships: 12 cogs, 12 carracks");
    assert.equal(fleetStrength({ ships: { cogs: 10 } }), "10 ships (cogs)");
    assert.equal(fleetStrength({ ships: { menOfWar: 1 } }), "1 ship (men-of-war)");
});

test("the pause with other people: ask, wait for the vote, continue — and the line under the clock that says where it stands", () => {
    const vote = { by: "alice", yes: ["alice"], no: [], needed: 2, voters: 3, endsIn: 9500 };
    assert.deepEqual(pauseButton({ multi: false, paused: true }), { text: "▶ Play", short: "▶", disabled: false });
    assert.equal(pauseButton({ multi: true, paused: false, hold: null }).text, "⏸ Ask to pause");
    assert.equal(pauseButton({ multi: true, paused: false, hold: { by: null, vote, resumeIn: null } }).disabled, true);
    assert.deepEqual(pauseButton({ multi: true, paused: true, hold: { by: "alice", vote: null, resumeIn: null } }), { text: "▶ Continue", short: "▶", disabled: false });
    assert.equal(pauseButton({ multi: true, paused: true, hold: { by: "alice", vote: null, resumeBy: "bobby", resumeIn: 3000 } }).disabled, true);
    assert.equal(pauseButton({ multi: true, paused: true, hold: null }).disabled, true, "the setup minute, or a game waiting for its players");
    assert.equal(pauseButton({ multi: true, paused: false, hold: null, over: "BAV" }).text, "Game over");
    assert.equal(holdLine(null, "bobby"), null);
    assert.deepEqual(holdLine({ by: null, vote, resumeIn: null }, "bobby", 1000), { text: "alice asks for a pause: 1 of the 2 needed say yes (9 s)", vote: true });
    assert.deepEqual(holdLine({ by: null, vote, resumeIn: null }, "alice"), { text: "You ask for a pause: 1 of the 2 needed say yes (10 s)", vote: false });
    assert.equal(holdLine({ by: null, vote, resumeIn: null }, null).vote, false, "a watcher has no vote");
    assert.equal(holdLine({ by: "alice", vote: null, resumeIn: null }, "bobby").text, "Paused for alice — anyone may continue");
    assert.equal(holdLine({ by: "alice", vote: null, resumeBy: "bobby", resumeIn: 3000 }, "carol", 1200).text, "bobby continues the game: 2…");
});

test("battle signs: where, how large, one a place a day, gone after a moment, at most 12 — the player's own kept longest", () => {
    const map = buildMap(scenario), legs = buildLegs(scenario), geo = { nodes: map.nodes, zones: map.zones, legs, colourOf: (c) => `#${c}` };
    const side = (country, men) => ({ countries: [country], men });
    const battle = (place, kind, a, b, extra = {}) => ({ type: "battle", kind, day: 10, place, winner: "a", a, b, ...extra });
    const s37 = scenario.settlements.find((x) => x.id === 37), zone = map.zones.keys().next().value;
    // a storm at a settlement: where the settlement is; a battle at sea: at the zone's name
    assert.deepEqual(battlePoint(battle("37", "storm", side("BAV", 1), side("ULM", 1)), map.nodes, map.zones, legs), [s37.x, s37.y]);
    assert.deepEqual(battlePoint(battle(zone, "naval", side("BAV", 1), side("ULM", 1)), map.nodes, map.zones, legs), [map.zones.get(zone).label.x, map.zones.get(zone).label.y]);
    // on a road where the armies met, a quarter of the way along
    const road = battle("37|48", "route", side("BAV", 1), side("ULM", 1), { along: { from: "37", to: "48", f: 0.25 } });
    assert.deepEqual(battlePoint(road, map.nodes, map.zones, legs), along(legs.get("37>48"), 0.25).at);
    assert.deepEqual([battleSize(battle("37", "relief", side("BAV", 1000), side("ULM", 1999))), battleSize(battle("37", "relief", side("BAV", 10000), side("ULM", 4999))),
        battleSize(battle("37", "relief", side("BAV", 10000), side("ULM", 5000))), battleSize(battle(zone, "naval", side("BAV", 30), side("ULM", 29)))], [1, 2, 3, 2]);
    // two battles in one place on one day are one sign — the larger size, the last winner's colour
    let signs = addBattleSigns([], [battle("37", "storm", side("BAV", 500), side("ULM", 400)), battle("37", "relief", side("ULM", 9000), side("BAV", 9000))], 0, geo);
    assert.deepEqual(signs.map((s) => [s.size, s.colour]), [[3, "#ULM"]]);
    assert.equal(addBattleSigns(signs, [], BATTLE_MS, geo).length, 0, "gone after a moment");
    // at most 12, the oldest of the others first, the player's own kept
    const many = Array.from({ length: 14 }, (_, i) => battle(String(scenario.settlements[i].id), "relief", side(i === 0 ? "BAV" : "ULM", 100), side("SAX", 100)));
    signs = addBattleSigns([], many, 0, { ...geo, mine: (e) => e.a.countries.includes("BAV") });
    assert.equal(signs.length, 12);
    assert.ok(signs.some((s) => s.mine), "the player's own stays");
    assert.deepEqual(signs.filter((s) => !s.mine).map((s) => s.id), many.slice(3).map((e) => `10|${e.place}`));
    assert.equal(addBattleSigns([], many, 0, { ...geo, max: 6 }).length, 6);
});

test("recruit all: the most there is room for in every settlement — by the thousand, the rest by the hundred — while the cap and the treasury allow", () => {
    const rooms = new Map([[1, 4000], [2, 1500], [3, 700]]), base = { settlements: [1, 2, 3], rooms, weapon: "unarmed", reserve: {}, treasury: 0, price: 0 };
    const sizes = (plan) => plan.map((o) => [o.settlement, o.lots ? o.lots * 1000 : o.hundreds * 100]);
    // room under the cap for all of it: 4,000 + 1,000 and 500 + 700 by the hundred
    assert.deepEqual(sizes(recruitAll({ ...base, raiseRoom: 10000 })), [[1, 4000], [2, 1000], [2, 500], [3, 700]]);
    // the cap leaves 5,300: the capital's 4,000, then 1,000, then 300 by the hundred
    assert.deepEqual(sizes(recruitAll({ ...base, raiseRoom: 5300 })), [[1, 4000], [2, 1000], [2, 300]]);
    // armed with pikes, 2,000 in the reserve, and money for two lots more: 4,000 in the first, nothing it cannot pay for after
    const pikes = recruitAll({ ...base, raiseRoom: 10000, weapon: "pikes", reserve: { pikes: 2000 }, treasury: 2 * 300, price: 300 });
    assert.deepEqual(sizes(pikes), [[1, 4000]]);
    assert.ok(pikes.every((o) => o.type === "raise" && o.kind === "soldiers" && o.weapon === "pikes"));
});

test("hire all: lots of 1000 as the cap, the companies for hire and the treasury allow, over the settlements' room", () => {
    const rooms = new Map([[1, 4000], [2, 1000], [3, 2000]]), base = { settlements: [1, 2, 3], rooms, price: 50000 };
    const lots = (plan) => plan.map((o) => [o.settlement, o.lots]);
    assert.deepEqual(lots(hireAll({ ...base, capLeft: 6500, forHire: 1e6, treasury: 1e9 })), [[1, 4], [2, 1], [3, 1]]);
    assert.deepEqual(lots(hireAll({ ...base, capLeft: 1e6, forHire: 2999, treasury: 1e9 })), [[1, 2]], "the companies left");
    assert.deepEqual(lots(hireAll({ ...base, capLeft: 1e6, forHire: 1e6, treasury: 120000 })), [[1, 2]], "the money");
    assert.deepEqual(hireAll({ ...base, capLeft: 900, forHire: 1e6, treasury: 1e9 }), []);
});

test("split in half: half of every weapon and ship, each cannon with its crew — an order the engine takes", () => {
    const game = Game.create(scenario, { seed: 1 }), st = game.state, army = st.armies[37], owner = army.owner;
    Object.assign(army, { men: { ...army.men, swords: 801, pikes: 300, cavalry: 0 }, cannons: 3, crew: 35 });
    const cmd = halfArmy(army);
    // 400 of 801 swords, 150 pikes, one cannon with its 10 crew and half the 5 spare
    assert.deepEqual([cmd.men, cmd.cannons, cmd.crew], [{ swords: 400, pikes: 150 }, 1, 12]);
    const r = game.command({ ...cmd, country: owner });
    assert.ok(r.ok, r.error);
    assert.deepEqual([army.men.swords, army.men.pikes, army.cannons, army.crew], [401, 150, 2, 23]);
    // one swordsman and one pikeman: one of them goes; a single man: nothing to split
    assert.deepEqual(halfArmy({ id: 1, men: { swords: 1, pikes: 1 }, cannons: 0, crew: 0 }).men, { pikes: 1 });
    assert.equal(halfArmy({ id: 1, men: { swords: 1 }, cannons: 0, crew: 0 }), null);
    // a fleet: half of each kind
    const f = Object.values(st.fleets)[0];
    f.ships = { cogs: 5, carracks: 2, galleons: 0, menOfWar: 1 };
    const split = halfFleet(f);
    assert.deepEqual(split.ships, { cogs: 2, carracks: 1 });
    assert.ok(game.command({ ...split, country: f.owner }).ok);
    assert.equal(halfFleet({ id: 1, ships: { cogs: 1 } }), null);
});

test("the scores' note: what wins — in a long game held for 2 years, and who holds it now, until when", () => {
    const name = (c) => ({ AUS: "Austria" })[c] ?? c, date = (d) => `day ${d}`;
    assert.equal(victoryNote({ settlements: 45, endYear: 1650, hold: 0 }, null, name, date), "45 to win; at the start of 1650 the most win");
    assert.equal(victoryNote({ settlements: 53, endYear: 1650, hold: 730 }, null, name, date), "53 to win, held 2 years; at the start of 1650 the most win");
    assert.equal(victoryNote({ settlements: 53, endYear: 1650, hold: 730 }, { country: "AUS", since: 1000 }, name, date),
        "53 to win, held 2 years; at the start of 1650 the most win — Austria holds it: it wins on day 1730 if it still does");
    assert.equal(victoryNote(null, null, name, date), "");
});

test("the I key integrates the vassal selected on the map — its land or a settlement of its — and nothing else", () => {
    assert.equal(hotkey({ key: "i" }), "integrate");
    assert.equal(hotkey({ key: "I", shiftKey: true }), "integrate");
    const state = { countries: { BAV: {}, ULM: { overlord: "BAV", subjectKind: "vassal" }, AUG: { overlord: "BAV", subjectKind: "protectorate" }, SAX: {} },
        settlements: { 48: { owner: "ULM" }, 50: { owner: "SAX" } } };
    const nodes = new Map([["48", { land: 48 }], ["50", { land: 50 }], ["P1", { land: 50 }]]);
    assert.equal(integrateTarget({ kind: "country", code: "ULM" }, state, nodes, "BAV"), "ULM");
    assert.equal(integrateTarget({ kind: "place", key: "48" }, state, nodes, "BAV"), "ULM");
    assert.equal(integrateTarget({ kind: "country", code: "AUG" }, state, nodes, "BAV"), null, "a protectorate is not integrated");
    assert.equal(integrateTarget({ kind: "country", code: "SAX" }, state, nodes, "BAV"), null);
    assert.equal(integrateTarget({ kind: "army", id: 3 }, state, nodes, "BAV"), null);
    assert.equal(integrateTarget(null, state, nodes, "BAV"), null);
});

test("a map that wraps round: the view pans on past its sides, its left edge kept within one map's width; never past top or bottom", () => {
    const W = 1308, H = 1165;
    assert.deepEqual(fitView({ x: W - 100, y: 0, w: 300 }, W, H, 1.5, true), { x: W - 100, y: 0, w: 300, h: 200 });     // over the right side: the copy shows
    assert.deepEqual(fitView({ x: W + 50, y: 0, w: 300 }, W, H, 1.5, true), { x: 50, y: 0, w: 300, h: 200 });           // round again
    assert.deepEqual(fitView({ x: -50, y: 9999, w: 300 }, W, H, 1.5, true), { x: W - 50, y: H - 200, w: 300, h: 200 }); // and the other way
});

test("a town's riches and its Great Dying: what its panel says, and the coin the map shows by it", async () => {
    const { richesOf, richesMarks, richesLines, dyingNote } = await import("../../public/js/mirror.js");
    const region = { name: "Mexico", first: 0.15, then: 0.03 };
    const map = { treasure: new Map([[1, 600000]]), silver: new Map([[2, { money: 200000, from: 1545 }]]), startOwner: new Map([[1, "AZT"], [2, "CRC"]]),
        noImmunity: new Map([[1, { region }]]) };
    const nodes = new Map([["1", { x: 100, y: 50 }], ["2", { x: 300, y: 80 }]]);
    const state = { day: 0, settlements: { 1: { owner: "AZT" }, 2: { owner: "CRC" } } };
    const name = (c) => ({ AZT: "the Triple Alliance", CRC: "Charka" })[c];
    assert.deepEqual(richesOf(map, state, 1).treasure, { money: 600000, lords: "AZT", waiting: true });
    assert.equal(richesOf(map, state, 3), null);
    assert.deepEqual(richesLines(map, state, 1, name), ["Treasure 600,000: the first newcomer to take it by force from the Triple Alliance gets it."]);
    assert.deepEqual(richesLines(map, state, 2, name), ["Silver mine: 200,000 a year to whoever holds it from 1545 (in 105 years)."]);
    assert.deepEqual(richesMarks(map, state, nodes), [{ id: 1, x: 100, y: 50, kind: "gold", dim: false }, { id: 2, x: 300, y: 80, kind: "silver", dim: true }]);
    assert.match(dyingNote(map, state, 1), /No outsider has reached Mexico yet/);
    assert.equal(dyingNote(map, state, 2), null);
    // 1521: the treasure taken, the dying come; 1546: the mine open
    const later = { day: 81 * 365 + 10, settlements: { 1: { owner: "CAS" }, 2: { owner: "CAS" } }, dying: { Mexico: 81 * 365 } };
    assert.deepEqual(richesLines(map, later, 1, name), ["Treasure 600,000: taken — the Triple Alliance no longer hold it."]);
    assert.equal(dyingNote(map, later, 1), "The Great Dying has reached Mexico (1521): its towns lose 15% of their people a year until 1523, then 3% until 1551.");
    const mine = { ...later, day: 106 * 365 };
    assert.deepEqual(richesMarks(map, mine, nodes).map((r) => [r.kind, r.dim]), [["gold", true], ["silver", false]]);
    assert.match(dyingNote(map, { ...later, day: 112 * 365 }, 1), /began in 1521 and ended in 1551/);
    // a fur town (RULES.md §6, Furs): a brown coin, dim while it is a site not yet founded
    const furs = { fur: new Map([[4, 50000]]) }, at = new Map([["4", { x: 10, y: 20 }]]);
    assert.deepEqual(richesMarks(furs, { day: 0, settlements: {} }, at), [{ id: 4, x: 10, y: 20, kind: "fur", dim: true }]);
    assert.deepEqual(richesLines(furs, { day: 0, settlements: {} }, 4, name), ["Furs: 50,000 a year to whoever holds it, once founded."]);
    assert.deepEqual(richesMarks(furs, { day: 0, settlements: { 4: { owner: "CAS" } } }, at)[0].dim, false);
    // a plantation (RULES.md §6, Plantations): a green coin, dim before its year or where its holder does not work it
    const crops = { crops: new Map([[4, { crop: "sugar", money: 40000, from: 1516 }]]), indies: new Set(["CAS"]) };
    const in1520 = (owner) => ({ day: 80 * 365, settlements: { 4: { owner } }, countries: { [owner]: {} } });
    assert.deepEqual(richesMarks(crops, in1520("CAS"), at)[0], { id: 4, x: 10, y: 20, kind: "crop", dim: false });
    assert.equal(richesMarks(crops, in1520("TAI"), at)[0].dim, true);
    assert.deepEqual(richesLines(crops, in1520("TAI"), 4, name), ["Plantation (sugar): 40,000 a year from 1516 to a holder that sails for the Indies or has a commercial economy — not worked by its holder now."]);
});

test("the copies a wrapped map needs: only past an edge the view reaches, none with the wrapped view off", () => {
    assert.deepEqual(wrapCopies({ x: 100, w: 2000 }, 5708, true), { left: false, right: false });
    assert.deepEqual(wrapCopies({ x: 4500, w: 2000 }, 5708, true), { left: false, right: true });
    assert.deepEqual(wrapCopies({ x: -300, w: 2000 }, 5708, true), { left: true, right: false });
    assert.deepEqual(wrapCopies({ x: 4500, w: 2000 }, 5708, false), { left: false, right: false });
});

test("trading posts on the map and in a town's panel: a flag of the owner's, dim while at war", () => {
    const nodes = new Map([["4", { x: 100, y: 50 }]]);
    const state = { tradePosts: { 4: [{ owner: "POR", since: 365 * 70, paid: 0 }, { owner: "ENG", since: 365 * 90, paid: 0 }] }, settlements: { 4: { owner: "CLT" } }, wars: [] };
    assert.deepEqual(tradePostMarks(state, nodes), [{ id: 4, x: 100, y: 50, owner: "POR", open: true, n: 0 }, { id: 4, x: 100, y: 50, owner: "ENG", open: true, n: 1 }]);
    assert.equal(tradePostMarks(state, nodes, () => true)[0].open, false);
    assert.match(postLine(state, 4, (c) => ({ POR: "Portugal", ENG: "England", CLT: "Calicut" })[c]), /^Trading posts: Portugal's since 1510, England's since 1530 —/);
    assert.match(postLine(state, 4, (c) => c, () => true), /POR's since 1510 \(closed: at war\)/);
    assert.equal(postLine(state, 5, (c) => c), null);
    assert.deepEqual(tradePostMarks({ settlements: {} }, nodes), []);
});
