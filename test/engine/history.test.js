// The scenario's events (RULES.md §11, History; history.js), on the tiny map: an event befalls its country from its year, for ten
// years, only while its test is met; five years before, it is foretold; a rising raises a share of each named town's people less the
// garrison, as one band that takes the name given; relief puts a rising off ten years, dearer each time, unless it cannot be bought.
import test from "node:test";
import assert from "node:assert/strict";
import { economyOf, historyFor, reliefPrice, testOf } from "../../src/engine/index.js";
import { giveFleet, order, refused, runTo, setArmy, tinyGame } from "../helpers/tiny.js";

const Y = (year) => (year - 1440) * 365;
const RISING = { id: "risings", name: "Risings", year: 1446, country: "AAA", kind: "rising", towns: [2, 3], share: 0.25, as: "Shun", band: "Li's rebels", test: [{ kind: "debt" }, { kind: "holds", by: "BBB" }] };
const withEvents = (events) => tinyGame(1, (sc) => { sc.events = events; });
const ofType = (events, type) => events.filter((e) => e.type === type);
// the country's soldiers standing in a town
const garrison = (st, code, id) => Object.values(st.armies).filter((a) => a.owner === code && a.at === String(id)).reduce((n, a) => n + Object.values(a.men).reduce((m, x) => m + x, 0), 0);

test("a rising is foretold five years before, and befalls the country only while its test is met — in its ten years", () => {
    const game = withEvents([RISING]), st = game.state;
    assert.deepEqual(testOf(game, RISING).clauses.map((c) => c.met), [false, false]);
    let events = runTo(game, Y(1441) + 1);
    assert.deepEqual(ofType(events, "foretold").map((e) => [e.country, e.name, e.year]), [["AAA", "Risings", 1446]]);
    events = runTo(game, Y(1447) + 1);
    assert.equal(ofType(events, "history").length, 0, "doing well: nothing");
    st.settlements[2].owner = "BBB";                                        // BBB takes one of AAA's towns of the start
    assert.equal(testOf(game, RISING).met, true);
    st.settlements[2].owner = "AAA";
    st.countries.AAA.treasury = -1e7;                                       // deep in debt
    runTo(game, Y(1448) - 1);
    const pop = { 2: st.settlements[2].pop, 3: st.settlements[3].pop };      // (the towns grow after, the same day)
    const kept = { 2: garrison(st, "AAA", 2), 3: garrison(st, "AAA", 3) };
    events = runTo(game, Y(1448) + 1);
    assert.deepEqual(ofType(events, "history").map((e) => e.event), ["risings"]);
    const ups = ofType(events, "uprising");
    for (const e of ups) assert.ok(Math.abs(e.men - (0.25 * pop[e.at] - kept[e.at])) <= 1, "a quarter of each town's people, less its garrison");
    assert.deepEqual(ups.map((e) => e.at), [2, 3]);
    const rebel = st.countries[ups[0].rebels];
    assert.deepEqual([rebel.name, rebel.band, rebel.named, rebel.of], ["Li's rebels", "Li's rebels", "Shun", "AAA"]);
    assert.equal(ofType(runTo(game, Y(1460)), "history").length, 0, "once only");
});

test("a garrison makes a rising smaller; a later event's band joins the one still up", () => {
    const later = { ...RISING, id: "more", name: "More", year: 1447, towns: [3], test: [] };
    const game = withEvents([{ ...RISING, test: [] }, later]), st = game.state;
    setArmy(game, 3, { swords: 1000 });                                     // AAA's army 3 stands in Three
    const army = st.armies[3];
    assert.equal(army.at, "3");
    runTo(game, Y(1446) - 1);
    const pop = { 2: st.settlements[2].pop, 3: st.settlements[3].pop }, kept = { 2: garrison(st, "AAA", 2), 3: garrison(st, "AAA", 3) };
    assert.ok(kept[3] >= 1000);
    let events = runTo(game, Y(1446) + 1);
    const [two, three] = ofType(events, "uprising");
    assert.ok(Math.abs(two.men - (0.25 * pop[2] - kept[2])) <= 1);
    assert.ok(Math.abs(three.men - (0.25 * pop[3] - kept[3])) <= 1, "less the soldiers standing there");
    assert.ok(three.men < two.men, "the garrisoned town raises fewer");
    const band = ofType(events, "uprising")[0].rebels;
    events = runTo(game, Y(1447) + 1);
    const more = ofType(events, "uprising");
    assert.ok(more.every((e) => e.rebels === band), "the same band");
});

test("strengthen: an army at the capital, money, cores and a new name; war: declared, as declaring does", () => {
    const game = withEvents([
        { id: "jin", name: "Jin", year: 1441, country: "CCC", kind: "strengthen", men: 3000, money: 50000, cores: [5], rename: "Later Jin" },
        { id: "grievances", name: "Grievances", year: 1442, country: "CCC", kind: "war", target: "BBB" }]), st = game.state;
    const before = st.countries.CCC.treasury;
    runTo(game, Y(1441) + 1);
    assert.equal(st.countries.CCC.name, "Later Jin");
    assert.ok(st.settlements[5].cores.includes("CCC"));
    assert.ok(Math.abs(st.countries.CCC.treasury - before - 50000) < 60000, "the money, less a month's spending");
    assert.ok(Object.values(st.armies).some((a) => a.owner === "CCC" && a.at === "6" && a.men.swords >= 3000));
    const events = runTo(game, Y(1442) + 1);
    assert.deepEqual(ofType(events, "war").map((e) => [e.country, e.target]), [["CCC", "BBB"]]);
});

test("relief: two years of the named towns' tax, dearer each time, puts a rising off ten years — never one that cannot be bought", () => {
    const game = withEvents([{ ...RISING, test: [] }, { ...RISING, id: "ming", name: "Ming's", noRelief: true }, { id: "jin", name: "Jin", year: 1450, country: "AAA", kind: "notice" }]), st = game.state;
    st.countries.AAA.treasury = 1e7;
    const first = reliefPrice(game, "AAA", RISING);
    assert.ok(first > 0);
    order(game, { type: "relief", country: "AAA", event: "risings" });
    assert.equal(historyFor(game, "AAA").find((h) => h.id === "risings").year, 1456);
    assert.ok(Math.abs(reliefPrice(game, "AAA", RISING) - 2 * first) <= 1, "twice the price the second time");
    order(game, { type: "relief", country: "AAA", event: "risings" });
    assert.match(refused(game, { type: "relief", country: "AAA", event: "risings" }), /put off 2 times: it can be put off no more/);
    // one small town named: still never less than half a year of all the country's tax
    const one = { ...RISING, towns: [3] }, money = economyOf(game, "AAA").settlementMoney;
    assert.ok(reliefPrice(game, "AAA", { ...one, id: "fresh" }) >= Math.round(0.5 * money) - 1);
    assert.match(refused(game, { type: "relief", country: "AAA", event: "ming" }), /cannot be bought off/);
    assert.match(refused(game, { type: "relief", country: "AAA", event: "jin" }), /no danger/);
    assert.match(refused(game, { type: "relief", country: "BBB", event: "risings" }), /not yours/);
    assert.equal(ofType(runTo(game, Y(1447) + 1), "history").filter((e) => e.event === "risings").length, 0, "put off");
    assert.deepEqual(historyFor(game, "AAA").map((h) => [h.id, h.relief === null]), [["risings", false], ["ming", true], ["jin", true]]);
});

test("a new state rises against the holder of a town, at war with it; a split makes countries at peace; the holder may change", () => {
    const game = withEvents([
        { id: "safavids", name: "Safavids", year: 1441, holderOf: 5, kind: "state", towns: [5], share: 0.25, as: "Safavid Persia", code: "SAF", colour: "#2f877f", faith: "shia" },
        { id: "split", name: "Split", year: 1441, country: "AAA", kind: "split", groups: [{ towns: [3], name: "Threeland", code: "THR", colour: "#aa8844" }] }]), st = game.state;
    st.settlements[5].owner = "CCC";                                         // the holder of Five is now CCC
    const events = runTo(game, Y(1441) + 1);
    assert.deepEqual(ofType(events, "history").map((e) => [e.event, e.country]), [["safavids", "CCC"], ["split", "AAA"]]);
    const saf = st.countries.SAF;
    assert.deepEqual([saf.name, saf.religion, saf.risen.code, st.settlements[5].owner, st.settlements[5].cores.includes("SAF")], ["Safavid Persia", "shia", "SAF", "SAF", true]);
    assert.ok(st.wars.includes("CCC|SAF"));
    assert.ok(Object.values(st.armies).some((a) => a.owner === "SAF"));
    assert.deepEqual([st.countries.THR.name, st.settlements[3].owner], ["Threeland", "THR"]);
    assert.ok(!st.wars.some((w) => w.includes("THR")), "a split is no war");
});

test("an inheritance passes a country whole to another — never a person's; war on the holder of a town; stronger than", () => {
    const events = (humans) => {
        const game = tinyGame(1, (sc) => { sc.events = [
            { id: "mohacs", name: "Mohács", year: 1441, country: "EEE", kind: "inherit", by: "DDD" },
            { id: "panipat", name: "Panipat", year: 1441, country: "BBB", kind: "war", targetHolderOf: 6, test: [{ kind: "stronger", than: "CCC" }] }]; }, humans);
        return { game, events: runTo(game, Y(1441) + 1) };
    };
    const { game } = events([]);
    assert.equal(game.state.countries.EEE.out, Y(1441));
    assert.equal(game.state.settlements[8].owner, "DDD");
    assert.ok(game.state.wars.includes("BBB|CCC"), "BBB, stronger than CCC, on the holder of Six");
    const kept = events(["EEE"]).game;
    assert.equal(kept.state.countries.EEE.out, null, "a person's country is never inherited");
});

test("History lists another's events to your gain: its crown or its towns, with its test — not a person's crown", () => {
    const evs = [
        { id: "mohacs", name: "Mohács", year: 1450, country: "EEE", kind: "inherit", by: "DDD" },
        { id: "dijon", name: "Dijon", year: 1450, country: "BBB", kind: "cede", towns: [5, 7], to: "DDD", test: [{ kind: "fewer" }] },
        { id: "other", name: "Other", year: 1450, country: "BBB", kind: "cede", towns: [5], to: "AAA" }];
    const game = tinyGame(1, (sc) => { sc.events = evs; });
    const ahead = historyFor(game, "DDD");
    assert.deepEqual(ahead.map((h) => [h.id, h.from, h.relief]), [["mohacs", "EEE", null], ["dijon", "BBB", null]]);
    assert.deepEqual(ahead[1].towns, [5], "only the towns BBB still holds");
    assert.deepEqual(ahead[1].test.clauses.map((c) => [c.text, c.met]), [["fewer towns than in 1440 (2 of 2)", false]], "BBB's test, not DDD's");
    assert.deepEqual(historyFor(game, "EEE").map((h) => [h.id, h.from]), [["mohacs", null]], "the giver's own, as ever");
    const human = tinyGame(1, (sc) => { sc.events = evs; }, ["EEE"]);
    assert.deepEqual(historyFor(human, "DDD").map((h) => h.id), ["dijon"], "a person's crown passes to no one");
});

test("a cession: the named towns the country holds pass to another, core for it, without a war", () => {
    const game = withEvents([{ id: "dijon", name: "Dijon", year: 1441, country: "BBB", kind: "cede", towns: [5, 7], to: "AAA" }]), st = game.state;
    const events = runTo(game, Y(1441) + 1);
    assert.deepEqual(ofType(events, "history").map((e) => e.event), ["dijon"]);
    assert.deepEqual([st.settlements[5].owner, st.settlements[5].cores.includes("AAA"), st.settlements[7].owner], ["AAA", true, "DDD"], "Seven was never BBB's");
    assert.ok(!st.wars.includes("AAA|BBB"));
    assert.ok(st.settlements[5].cores.includes("BBB"), "still a core of BBB's: a war may take it back");
    // for good: no longer BBB's core (Liaodong to the Later Jin)
    const good = withEvents([{ id: "liaodong", name: "Liaodong", year: 1441, country: "BBB", kind: "cede", towns: [5], to: "AAA", forGood: true }]);
    runTo(good, Y(1441) + 1);
    assert.deepEqual([good.state.settlements[5].owner, good.state.settlements[5].cores], ["AAA", ["AAA"]]);
});

test("a new state may come with a commercial economy, the Indies, a fleet and a sea power's allowance; a test may name a faith", async () => {
    const { isIndies } = await import("../../src/engine/index.js");
    const dutch = { id: "dutch", name: "Dutch Revolt", year: 1441, holderOf: 4, kind: "state", towns: [4], share: 0.25, as: "Dutch Republic", code: "NED", colour: "#f08a30",
        faith: "protestant", commerce: true, indies: true, ships: 30, navy: 2, test: [{ kind: "faith", faith: "catholic" }] };
    const game = tinyGame(1, (sc) => { sc.events = [dutch]; sc.commerce = { leans: [] }; }), st = game.state;
    st.countries.BBB.religion = "orthodox";
    runTo(game, Y(1441) + 1);
    assert.equal(st.countries.NED, undefined, "an Orthodox holder of Four: no revolt");
    const again = tinyGame(1, (sc) => { sc.events = [dutch]; sc.commerce = { leans: [] }; }), s2 = again.state;
    s2.countries.BBB.religion = "catholic";
    runTo(again, Y(1441) + 1);
    const ned = s2.countries.NED;
    assert.deepEqual([ned.religion, ned.commerce, ned.law, ned.navy, isIndies(again, "NED")], ["protestant", Y(1441), "standing", 2, true]);
    const fleet = Object.values(s2.fleets).find((f) => f.owner === "NED");
    assert.deepEqual([fleet.port, fleet.ships.cogs], [4, 30]);
});

test("a test may ask whether the country is at war with another, or whether one has lost a town", () => {
    const game = tinyGame(), st = game.state;
    const ev = { id: "x", name: "X", year: 1441, country: "AAA", kind: "notice", test: [{ kind: "war", with: "BBB" }] };
    assert.equal(testOf(game, ev).met, false);
    order(game, { type: "declareWar", country: "AAA", target: "BBB" });
    assert.equal(testOf(game, ev).met, true);
    const lost = { ...ev, test: [{ kind: "lost", who: "BBB", town: 4 }] };
    assert.equal(testOf(game, lost).met, false);
    st.settlements[4].owner = "AAA";
    assert.equal(testOf(game, lost).met, true);
});

test("a strengthening raised at a named town the country holds, else at its capital; a new state behind walls, guaranteed by another", () => {
    const game = withEvents([
        { id: "qing", name: "Qing", year: 1441, country: "AAA", kind: "strengthen", men: 5000, at: 3, test: [] },
        { id: "dutch", name: "Dutch", year: 1441, holderOf: 4, kind: "state", towns: [4], share: 0.25, as: "Dutch Republic", code: "NED", colour: "#f08a30", fortress: true, guard: "CCC", truces: true, test: [] },
    ]), st = game.state;
    const before = garrison(st, "AAA", 3);
    runTo(game, Y(1441) + 1);
    assert.equal(garrison(st, "AAA", 3) - before, 5000, "at Three, not at its capital One");
    assert.equal(st.settlements[4].owner, "NED");
    assert.deepEqual([st.settlements[4].walls, st.settlements[4].starFort], [true, true]);
    assert.ok(st.agreements.some((x) => x.kind === "guarantee" && x.a === "CCC" && x.b === "NED"));
    // truces with its neighbours but the one it rose against (BBB, the holder of 4)
    const truces = st.agreements.filter((x) => x.kind === "truce" && [x.a, x.b].includes("NED")).map((x) => (x.a === "NED" ? x.b : x.a)).sort();
    assert.ok(truces.length > 0 && !truces.includes("BBB"), JSON.stringify(truces));
    // a town not its own: the men at its capital
    const other = withEvents([{ id: "q", name: "Q", year: 1441, country: "AAA", kind: "strengthen", men: 5000, at: 5, test: [] }]);
    const atCapital = garrison(other.state, "AAA", 1);
    runTo(other, Y(1441) + 1);
    assert.equal(garrison(other.state, "AAA", 1) - atCapital, 5000);
});

test("a test for people only: a computer's country always meets it, a person's only if they do", () => {
    const ev = { id: "fall", name: "Fall", year: 1441, country: "AAA", kind: "strengthen", money: 1000, forPeople: true, test: [{ kind: "debt" }] };
    const computer = withEvents([ev]);
    runTo(computer, Y(1441) + 1);
    assert.ok(computer.state.history?.fall?.fired, "the computer's AAA, out of debt, has it all the same");
    const person = tinyGame(1, (sc) => { sc.events = [ev]; }, ["AAA"]);
    runTo(person, Y(1441) + 1);
    assert.equal(person.state.history?.fall?.fired, undefined, "a person out of debt escapes it");
    person.state.countries.AAA.treasury = -1e6;
    runTo(person, Y(1442) + 1);
    assert.ok(person.state.history.fall.fired, "in debt, it befalls them");
});

test("a new state may take the colonies a named country founded that its holder holds, wherever they lie — no star fort on them", async () => {
    const { foundColony } = await import("../../src/engine/colony.js");
    const site = (id, x) => ({ id, name: `Site ${id}`, country: null, type: "site", site: true, pop: 0, port: true, river: false, hre: false, x, y: 100, land: `land-${id}`, seaZone: "north", borders: [], straits: [] });
    const dutch = { id: "dutch", name: "Dutch Revolt", year: 1441, holderOf: 4, kind: "state", towns: [4], share: 0.25, as: "Dutch Republic", code: "NED", colour: "#f08a30", fortress: true, colonies: ["BBB"] };
    const game = tinyGame(1, (sc) => { sc.settlements.push(site(9, 900), site(10, 1000), site(11, 1100)); sc.events = [dutch]; }), st = game.state;
    foundColony(game, "BBB", 9, []);                                             // BBB's, held by BBB: goes
    foundColony(game, "CCC", 10, []);                                            // CCC's, held by BBB: stays
    st.settlements[10].owner = "BBB";
    foundColony(game, "BBB", 11, []);                                            // BBB's, held by CCC: not the revolt's to take
    st.settlements[11].owner = "CCC";
    assert.equal(st.settlements[9].founder, "BBB");
    runTo(game, Y(1441) + 1);
    assert.deepEqual([4, 9, 10, 11].map((id) => st.settlements[id].owner), ["NED", "NED", "BBB", "CCC"]);
    assert.deepEqual([st.settlements[4].starFort, st.settlements[9].starFort], [true, false], "the star fort on the towns it names");
});

test("a port an event gives away is lost to the fleets as a captured one: they slip out, or are paid off with the last port", () => {
    const cede = { id: "cede", name: "Cede", year: 1441, country: "AAA", kind: "cede", towns: [1], to: "BBB" };
    // AAA's only port ceded: its fleets are paid off
    const lost = withEvents([cede]), f1 = giveFleet(lost, "AAA", { cogs: 10 }, 1);
    let events = runTo(lost, Y(1441) + 1);
    assert.equal(lost.state.fleets[f1.id], undefined);
    assert.deepEqual(ofType(events, "fleetPaidOff").map((e) => e.fleet), [f1.id]);
    // with another port of its own (Four, in another zone): the fleet slips out to sea in Ones's zone
    const kept = withEvents([cede]), f2 = giveFleet(kept, "AAA", { cogs: 10 }, 1);
    kept.state.settlements[4].owner = "AAA";
    events = runTo(kept, Y(1441) + 1);
    assert.deepEqual([kept.state.fleets[f2.id].port, kept.state.fleets[f2.id].zone], [null, "north"]);
    assert.deepEqual(ofType(events, "fleetAtSea").map((e) => e.fleet), [f2.id]);
    // a split's port the same
    const split = withEvents([{ id: "split", name: "Split", year: 1441, country: "AAA", kind: "split", groups: [{ towns: [1], name: "Oneland", code: "ONE", colour: "#aa8844" }] }]);
    const f3 = giveFleet(split, "AAA", { cogs: 10 }, 1);
    split.state.settlements[4].owner = "AAA";
    runTo(split, Y(1441) + 1);
    assert.equal(split.state.fleets[f3.id].port, null);
});
