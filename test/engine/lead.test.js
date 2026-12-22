// Leading a revolt (RULES.md §11; lead.js, history.js leadEvent), on the tiny map: a person whose peasants might rise this year stages
// their revolt and leads the band — the country left is the computer's, the band takes its armies' orders alone and no longer marches
// by itself, and crushed it puts its person out; risen, as they chose, a Peasant Republic or the Peasant Republic of the World; and a
// person leads what their country's event makes: staged now once its year has come, whatever its test, or signed up to lead it.
import test from "node:test";
import assert from "node:assert/strict";
import { historyFor } from "../../src/engine/index.js";
import { makeCountry, removeArmy } from "../../src/engine/state.js";
import { WORLD_NAME, riseAsState, worldWars } from "../../src/engine/events.js";
import { capture } from "../../src/engine/fighting.js";
import { order, refused, runTo, tinyGame } from "../helpers/tiny.js";

const Y = (year) => (year - 1440) * 365;
const ofType = (events, type) => events.filter((e) => e.type === type);
const person = (change = () => {}) => tinyGame(1, change, ["AAA"]);
const bandsOf = (st, code) => Object.values(st.armies).filter((a) => a.owner === code);

test("a person stages their peasants' revolt while its chance is above nothing, and leads the band", () => {
    const game = person(), st = game.state;
    assert.match(refused(game, { type: "leadUprising", country: "AAA" }), /peasants are content/);          // tax 2, the Feudal levy: 0%
    assert.match(refused(tinyGame(), { type: "leadUprising", country: "AAA" }), /only a person/);
    order(game, { type: "setTax", country: "AAA", tax: 3 });
    const events = order(game, { type: "leadUprising", country: "AAA" });
    const band = ofType(events, "uprising")[0].rebels;
    assert.ok(st.countries[band].rebel && st.countries[band].of === "AAA");
    assert.deepEqual(st.humans, [band], "the person leads the band; AAA is the computer's");
    assert.deepEqual(st.memory.left, ["AAA"], "left: the computer players play it now, though told it was a person's");
    assert.deepEqual(ofType(events, "led").map((e) => [e.country, e.from]), [[band, "AAA"]]);
    assert.ok(bandsOf(st, band).length > 0);
    // its armies' orders alone; the computer's own rebels take none
    assert.match(refused(game, { type: "setTax", country: band, tax: 2 }), /only march/);
    assert.match(refused(game, { type: "proposePeace", country: band, to: "AAA" }), /only march/);
    const army = bandsOf(st, band)[0];
    order(game, { type: "move", country: band, army: army.id, to: "2" });
    assert.ok(st.armies[army.id].march, "on its way where it was sent");
});

test("a person's band does not march by itself; crushed, the person is out of the game", () => {
    const game = person(), st = game.state;
    order(game, { type: "setTax", country: "AAA", tax: 3 });
    const band = ofType(order(game, { type: "leadUprising", country: "AAA" }), "uprising")[0].rebels;
    // the computer's rebels would march on a town every 10 days: this band stays where it is unless sent
    runTo(game, 12);
    for (const a of bandsOf(st, band)) assert.equal(a.march ?? null, null, "no march of its own");
    for (const a of bandsOf(st, band)) removeArmy(st, a);                                      // beaten to the last man
    const events = runTo(game, 40);                                                             // past the first of the next month
    assert.deepEqual(ofType(events, "eliminated").map((e) => e.country), [band]);
    assert.equal(st.countries[band], undefined);
});

test("the computer's peasant rebels take no orders", () => {
    const game = tinyGame(), st = game.state;
    st.countries.REB9 = { code: "REB9", name: "Rebels", capital: null, rebel: true, of: "AAA", treasury: 0, raised: {}, holding: null };
    assert.match(refused(game, { type: "setTax", country: "REB9", tax: 2 }), /take no orders/);
});

const STATE = { id: "dutch", name: "Dutch Revolt", year: 1445, country: "AAA", kind: "state", towns: [3], share: 0.25, as: "Dutch Republic", code: "NED", colour: "#ee8800" };

test("signed up before its year, the person leads what the event makes when it comes — or changes their mind", () => {
    const game = person((sc) => { sc.events = [STATE]; }), st = game.state;
    const lead = historyFor(game, "AAA").find((h) => h.id === "dutch").lead;
    assert.deepEqual([lead.now, lead.signed, lead.as, lead.choices[0].error], [false, false, "Dutch Republic", null]);
    assert.deepEqual(ofType(order(game, { type: "leadEvent", country: "AAA", event: "dutch" }), "leading").map((e) => e.year), [1445]);
    assert.equal(historyFor(game, "AAA").find((h) => h.id === "dutch").lead.signed, true);
    order(game, { type: "leadEvent", country: "AAA", event: "dutch", cancel: true });
    assert.equal(st.history.dutch.leader, undefined);
    order(game, { type: "leadEvent", country: "AAA", event: "dutch" });
    const events = runTo(game, Y(1445) + 1);
    assert.deepEqual(ofType(events, "led").map((e) => [e.country, e.from]), [["NED", "AAA"]]);
    assert.deepEqual(st.humans, ["NED"]);
    assert.equal(st.settlements[3].owner, "NED");
});

test("once its year has come the person stages it now, whatever its test, and leads it; a split's country is chosen", () => {
    const now = { ...STATE, year: 1440, test: [{ kind: "debt" }] };                               // not in debt: the test is not met
    const game = person((sc) => { sc.events = [now]; }), st = game.state;
    assert.equal(historyFor(game, "AAA").find((h) => h.id === "dutch").lead.now, true);
    order(game, { type: "leadEvent", country: "AAA", event: "dutch" });
    assert.deepEqual([st.humans, st.settlements[3].owner, st.history.dutch.fired], [["NED"], "NED", 0]);
    assert.match(refused(game, { type: "leadEvent", country: "NED", event: "dutch" }), /does not befall/);

    const split = { id: "split", name: "Split", year: 1440, country: "AAA", kind: "split",
        groups: [{ towns: [3], name: "Threeland", code: "THR", colour: "#aa8844" }, { towns: [2], name: "Twoland", code: "TWO", colour: "#4488aa" }] };
    const g2 = person((sc) => { sc.events = [split]; });
    assert.match(refused(g2, { type: "leadEvent", country: "AAA", event: "split" }), /say which of Threeland, Twoland/);
    order(g2, { type: "leadEvent", country: "AAA", event: "split", group: "TWO" });
    assert.deepEqual([g2.state.humans, g2.state.settlements[2].owner, g2.state.settlements[3].owner], [["TWO"], "TWO", "THR"]);
});

test("only a person leads what an event makes, of their own country's, still to come", () => {
    const computer = tinyGame(1, (sc) => { sc.events = [STATE]; });
    assert.match(refused(computer, { type: "leadEvent", country: "AAA", event: "dutch" }), /only a person/);
    const game = person((sc) => { sc.events = [STATE, { ...STATE, id: "other", country: "BBB", towns: [5], code: "OTH" }, { id: "war", name: "War", year: 1441, country: "AAA", kind: "war", target: "BBB" }]; });
    assert.match(refused(game, { type: "leadEvent", country: "AAA", event: "other" }), /does not befall/);
    assert.match(refused(game, { type: "leadEvent", country: "AAA", event: "war" }), /makes no country/);
    assert.match(refused(game, { type: "leadEvent", country: "AAA", event: "nope" }), /no event nope/);
});

test("a person's band may rise as the Peasant Republic of the World: at war with every country for good, treating with none, coring what it takes", () => {
    const game = person(), st = game.state;
    order(game, { type: "setTax", country: "AAA", tax: 3 });
    const band = ofType(order(game, { type: "leadUprising", country: "AAA" }), "uprising")[0].rebels;
    assert.match(refused(game, { type: "riseAs", country: band, world: "yes" }), /world: true or false/);
    order(game, { type: "riseAs", country: band, world: true });
    assert.equal(st.countries[band].riseWorld, true);
    st.settlements[2].owner = band;                                                              // the land they hold
    const events = [];
    riseAsState(game, band, events);
    const w = st.countries[band];
    assert.deepEqual([w.name, w.world, w.rebel ?? false], [WORLD_NAME, true, false]);
    assert.deepEqual(ofType(events, "worldWar").map((e) => e.against), [["BBB", "CCC", "DDD", "EEE"]], "AAA's war it began with; every other country's too");
    for (const c of ["AAA", "BBB", "CCC", "DDD", "EEE"]) assert.ok(st.wars.includes([band, c].sort().join("|")), `at war with ${c}`);
    // no peace, no treaty — either way
    assert.match(refused(game, { type: "proposePeace", country: "BBB", with: band }), /treats with no one/);
    assert.match(refused(game, { type: "proposePeace", country: band, with: "BBB" }), /treats with no one/);
    assert.match(refused(game, { type: "proposeAgreement", country: "CCC", with: band, kind: "alliance" }), /treats with no one/);
    // a country that rises later is at war with it too
    st.countries.NEW = makeCountry({ code: "NEW", name: "Newland", capital: 8, religion: null, treasury: 0 });
    st.settlements[8].owner = "NEW";
    const later = [];
    worldWars(game, later);
    assert.deepEqual(ofType(later, "worldWar").map((e) => e.against), [["NEW"]]);
    // every town it takes is its core
    capture(game, st.settlements[5], band, [], "storm");
    assert.ok(st.settlements[5].cores.includes(band));
});

test("only a person's peasants choose what they rise as; unchosen, a Peasant Republic like any", () => {
    const game = person(), st = game.state;
    assert.match(refused(game, { type: "riseAs", country: "AAA", world: true }), /only peasants a person leads/);
    order(game, { type: "setTax", country: "AAA", tax: 3 });
    const band = ofType(order(game, { type: "leadUprising", country: "AAA" }), "uprising")[0].rebels;
    st.settlements[2].owner = band;
    const events = [];
    riseAsState(game, band, events);
    assert.match(st.countries[band].name, /^Peasant Republic of Two$/);
    assert.equal(st.countries[band].world, undefined);
    assert.deepEqual(ofType(events, "worldWar"), []);
});
