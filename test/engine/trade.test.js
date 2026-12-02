// Trading posts (RULES.md §10; trade.js): a post in the port of a country one does not border, bought by treaty or won in a peace — up
// to 3 nations a port, at most 5 a country — paying its owner a sum and a share of the port's spice money, a port of its own for fleets
// and armies, closed by war; a full port's post outbid, a loser's post handed over in a peace.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, canEnter, economyOf } from "../../src/engine/index.js";
import { POST_MAX, postAt, postOpen, postPrice, postsAt } from "../../src/engine/trade.js";
import { validateTerms } from "../../src/engine/diplomacy.js";
import { giveFleet, order, refused, tinyScenario } from "../helpers/tiny.js";

// Four (BBB's city) and One (AAA's city) are ports; Four pays 80,000 of spice a year. DDD and EEE do not border BBB; AAA and CCC do
function posts(humans = []) {
    const sc = tinyScenario();
    sc.tradePosts = true;
    sc.settlements.find((s) => s.id === 4).spice = 80000;
    const game = Game.create(sc, { humans });
    for (const c of Object.values(game.state.countries)) c.treasury = 5000000;
    // the buyers' ships at sea in the south, Four's zone: a post is founded with ships there
    for (const c of ["DDD", "EEE"]) giveFleet(game, c, { cogs: 10 }, null, "south");
    return game;
}
const post = (owner, paid = 0, since = 0) => ({ owner, since, paid });

test("a post bought from a computer holder: for its price, not less", () => {
    const game = posts(), st = game.state;
    const price = postPrice(game, "BBB", "DDD", 4);
    // two years of Four's yield — 20,000 people's tax at 2 and its 80,000 of spice — between half and twice that by opinion, and half
    // again for a first post
    assert.ok(price >= 0.5 * 0.5 * 2 * 120000 && price <= 0.5 * 2 * 2 * 120000, String(price));
    const low = order(game, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: Math.floor(price / 2) });
    assert.equal(low.find((e) => e.type === "answer").accepted, false);
    assert.deepEqual(postsAt(st, 4), []);
    assert.match(refused(game, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: price }), /less than 5 years ago/);
    const game2 = posts();
    const events = order(game2, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: price });
    assert.deepEqual(events.map((e) => e.type), ["answer", "post"]);
    assert.deepEqual(postsAt(game2.state, 4), [post("DDD", price)]);
    assert.equal(game2.state.countries.DDD.treasury, 5000000 - price);
    assert.equal(game2.state.countries.BBB.treasury, 5000000 + price);
});

test("where a post may be: a port of a country one does not border, one a nation, five a country", () => {
    const game = posts();
    const ask = (from, id) => refused(game, { type: "proposePost", country: from, with: game.state.settlements[id].owner, settlement: id, money: 1e6 });
    assert.match(ask("DDD", 5), /no port/);
    assert.match(ask("CCC", 4), /do not border/);
    assert.match(refused(game, { type: "proposePost", country: "AAA", with: "AAA", settlement: 1, money: 1 }), /your own country/);
    game.state.tradePosts = { 4: [post("DDD")] };
    assert.match(ask("DDD", 4), /already/);
    assert.equal(POST_MAX, 5);
    const plain = Game.create(tinyScenario());
    assert.match(refused(plain, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: 1 }), /no trading posts/);
});

test("the holder plays the buyers off: a quarter more for each post they have, half again for a navy it fears", () => {
    const game = posts(), st = game.state;
    for (const [id, f] of Object.entries(st.fleets)) if (f.owner === "DDD") delete st.fleets[id];     // no navy to fear, at first
    const base = postPrice(game, "BBB", "DDD", 4);
    st.tradePosts = { 1: [post("DDD")] };
    assert.ok(Math.abs(postPrice(game, "BBB", "DDD", 4) - base / 0.5 * 1.25) <= 1000);              // no newcomer now, and one post
    giveFleet(game, "DDD", { carracks: 20 }, null, "south");
    assert.ok(Math.abs(postPrice(game, "BBB", "DDD", 4) - base / 0.5 * 1.25 * 1.5) <= 1000);
});

test("several nations a port: the spice shared out, a quarter each, half at most together", () => {
    const game = posts(), st = game.state;
    st.tradePosts = { 4: [post("DDD")] };
    assert.equal(economyOf(game, "DDD").spiceMoney, 10000 + 20000);
    assert.equal(economyOf(game, "BBB").spiceMoney, 60000);
    st.tradePosts = { 4: [post("DDD"), post("EEE")] };
    assert.deepEqual([economyOf(game, "DDD").spiceMoney, economyOf(game, "EEE").spiceMoney, economyOf(game, "BBB").spiceMoney], [30000, 30000, 40000]);
    st.tradePosts = { 4: [post("DDD"), post("EEE"), post("AAA")] };
    assert.equal(Math.round(economyOf(game, "DDD").spiceMoney), 10000 + Math.round(80000 / 6));
    assert.equal(economyOf(game, "BBB").spiceMoney, 40000);
});

test("what a post gives: the port for fleets and armies — closed by war", () => {
    const game = posts(), st = game.state;
    st.tradePosts = { 4: [post("DDD")] };
    assert.equal(canEnter(game, "DDD", "4"), true);
    assert.equal(canEnter(game, "DDD", "5"), false);
    const f = Object.values(st.fleets).find((x) => x.owner === "DDD");
    order(game, { type: "sail", country: "DDD", fleet: f.id, port: 4 });
    assert.equal(st.fleets[f.id].port, 4);
    game.command({ type: "declareWar", country: "DDD", target: "BBB" });
    assert.equal(postOpen(st, 4, "DDD"), false);
    assert.equal(economyOf(game, "DDD").spiceMoney, 0);
});

test("a full port: a newcomer outbids the post that paid least, and the holder breaks its agreement with it", () => {
    const game = posts(), st = game.state;
    st.tradePosts = { 4: [post("AAA", 300000), post("CCC", 100000), post("EEE", 200000)] };
    const price = postPrice(game, "BBB", "DDD", 4);
    assert.ok(price >= 1.5 * 100000, String(price));
    const events = order(game, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: price });
    assert.ok(events.some((e) => e.type === "postEnded" && e.country === "CCC" && e.why === "outbid"));
    assert.deepEqual(postsAt(st, 4).map((p) => p.owner), ["AAA", "EEE", "DDD"]);
    assert.ok(st.memory.broke.BBB !== undefined);
});

test("the holder may cancel a post, breaking an agreement; the owner may give it up", () => {
    const game = posts(), st = game.state;
    st.tradePosts = { 4: [post("DDD")] };
    const events = order(game, { type: "cancelPost", country: "BBB", settlement: 4, owner: "DDD" });
    assert.ok(events.some((e) => e.type === "postEnded" && e.why === "cancelled"));
    assert.ok(st.memory.broke.BBB !== undefined);
    st.tradePosts = { 4: [post("DDD")] };
    assert.match(refused(game, { type: "abandonPost", country: "CCC", settlement: 4 }), /no trading post/);
    order(game, { type: "abandonPost", country: "DDD", settlement: 4 });
    assert.equal(postAt(st, 4, "DDD"), null);
});

test("in a peace: a post in the loser's port wherever it lies, or the loser's own post handed over", () => {
    const game = posts(), st = game.state;
    game.command({ type: "declareWar", country: "EEE", target: "BBB" });
    assert.equal(validateTerms(game, "EEE", "BBB", { take: [], give: [], money: 0, posts: [4] }), null);
    assert.match(validateTerms(game, "EEE", "BBB", { posts: [5] }), /no port/);
    st.tradePosts = { 4: [post("DDD", 50000)] };
    game.command({ type: "declareWar", country: "EEE", target: "DDD" });
    assert.equal(validateTerms(game, "EEE", "DDD", { seize: [4] }), null);
    assert.match(validateTerms(game, "EEE", "DDD", { seize: [1] }), /no trading post at 1/);
    const g = posts(["BBB"]);
    order(g, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: 100000 });
    const offer = g.state.offers.find((o) => o.kind === "post");
    order(g, { type: "answerOffer", country: "BBB", id: offer.id, accept: true });
    assert.equal(postAt(g.state, 4, "DDD").paid, 100000);
    g.state.settlements[4].owner = "DDD";
    for (let d = 0; d < 40; d++) g.advance();
    assert.deepEqual(postsAt(g.state, 4), []);
});

test("at most two posts a country at spice ports", () => {
    const game = posts(), st = game.state;
    for (const id of [1, 4]) st.settlements[id] && (game.map.spice.set(id, { money: 50000, kind: "pepper" }));
    game.map.spice.set(6, { money: 50000, kind: "pepper" });
    st.tradePosts = { 1: [post("DDD")], 6: [post("DDD")] };
    assert.match(refused(game, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: 1e6 }), /2 trading posts at spice ports/);
});

test("a post is founded with ships there: as many in the port's zone as a strait's crossing needs", () => {
    const game = posts(), st = game.state;
    for (const f of Object.values(st.fleets)) if (f.owner === "DDD") f.ships.cogs = 9;
    assert.match(refused(game, { type: "proposePost", country: "DDD", with: "BBB", settlement: 4, money: 1e6 }), /with ships there: 10 of yours in .*you have 9/);
    game.command({ type: "declareWar", country: "DDD", target: "BBB" });
    assert.match(validateTerms(game, "DDD", "BBB", { posts: [4] }), /with ships there/);
    for (const f of Object.values(st.fleets)) if (f.owner === "DDD") f.ships.cogs = 10;
    assert.equal(validateTerms(game, "DDD", "BBB", { posts: [4] }), null);
});

test("a charter: a post of 25 years in a small port becomes its owner's, for five years of the port's yield", async () => {
    const { charterError, charterPrice } = await import("../../src/engine/trade.js");
    const { outOfReach } = await import("../../src/engine/diplomacy.js");
    const game = posts(), st = game.state;
    // Four, BBB's port and capital
    st.tradePosts = { 4: [post("DDD", 0, 0)] };
    st.day = 24 * 365;
    assert.match(charterError(game, "DDD", 4), /after 25 years/);
    st.day = 26 * 365;
    assert.match(charterError(game, "DDD", 4), /a city: a town is chartered/);
    game.map.scenario.settlements.find((x) => x.id === 4).type = "town";
    st.settlements[4].pop = 12000;
    assert.match(charterError(game, "DDD", 4), /capital/);
    st.countries.BBB.capital = 5;
    assert.equal(charterError(game, "DDD", 4), null);
    const price = charterPrice(game, "BBB", "DDD", 4);
    assert.ok(price >= 0.5 * 5 * (24000 + 80000) && price <= 2 * 5 * (24000 + 80000), String(price));
    // granted by the holder (here a person's yes): the port DDD's, the money BBB's, no warmonger score
    const g = posts(["BBB"]), gs = g.state;
    g.map.scenario.settlements.find((x) => x.id === 4).type = "town";
    Object.assign(gs.settlements[4], { pop: 12000 });
    gs.countries.BBB.capital = 5;
    gs.tradePosts = { 4: [post("DDD")] };
    gs.day = 26 * 365;
    order(g, { type: "proposeCharter", country: "DDD", with: "BBB", settlement: 4, money: 300000 });
    const offer = gs.offers.find((o) => o.kind === "charter");
    const events = order(g, { type: "answerOffer", country: "BBB", id: offer.id, accept: true });
    assert.ok(events.some((e) => e.type === "charter"));
    assert.equal(gs.settlements[4].owner, "DDD");
    assert.equal(gs.countries.DDD.warmonger, 0);
    // and in a war, a port with one's post is within reach for a peace
    const w = posts(), ws = w.state;
    ws.tradePosts = { 4: [post("DDD")] };
    assert.deepEqual(outOfReach(w, "DDD", [4]), []);
    assert.deepEqual(outOfReach(w, "DDD", [5]), [5]);                                 // (with Four in the same peace, Five too: the reach runs on)
});
