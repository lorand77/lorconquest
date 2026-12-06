// Converting (RULES.md §2, Converting; missions.js): traditional towns taking their holder's faith with time, missionaries and
// their dice, the Inquisition — none of it on a map without missions. On the tiny map, AAA Catholic, BBB Sunni, CCC Traditional,
// DDD Orthodox, EEE Catholic; AAA holds 5 (Sunni) and 6 (Traditional) as taken land.
import test from "node:test";
import assert from "node:assert/strict";
import { MISSION_YEARS, missionChance, missionPrice, opinion } from "../../src/engine/index.js";
import { inquisitionUnrest } from "../../src/engine/missions.js";
import { order, refused, rigRoll, runTo, tinyGame } from "../helpers/tiny.js";

const FAITHS = { AAA: "catholic", BBB: "sunni", CCC: "traditional", DDD: "orthodox", EEE: "catholic" };
const YEAR = 365;
function converting(seed = 1, { missions = true, inquisition = null } = {}) {
    const game = tinyGame(seed, (sc) => {
        for (const c of sc.countries) c.religion = FAITHS[c.code];
        if (missions) sc.missions = true;
        if (inquisition) sc.inquisition = inquisition;
    });
    for (const id of [5, 6]) Object.assign(game.state.settlements[id], { owner: "AAA", cores: [], heldSince: 0 });
    game.state.countries.AAA.treasury = 1e6;
    return game;
}

test("a traditional town held 25 years by a Christian country takes its faith on 1 January, 15 with a library; others keep theirs", () => {
    const game = converting();
    runTo(game, 24 * YEAR);
    assert.deepEqual([game.state.settlements[6].faith, game.state.settlements[5].faith], ["traditional", "sunni"]);
    const events = runTo(game, 25 * YEAR + 1);
    assert.equal(game.state.settlements[6].faith, "catholic");
    assert.equal(game.state.settlements[5].faith, "sunni", "only the traditional faiths go by themselves");
    assert.ok(events.some((e) => e.type === "converted" && e.settlement === 6 && e.how === "time"));

    const lib = converting();
    lib.state.settlements[6].library = true;
    runTo(lib, 15 * YEAR + 1);
    assert.equal(lib.state.settlements[6].faith, "catholic");

    const plain = converting(1, { missions: false });
    runTo(plain, 25 * YEAR + 1);
    assert.equal(plain.state.settlements[6].faith, "traditional", "a map without missions");
});

test("the chance of a mission: by the faiths, a library, the years held and a war with the town's faith", () => {
    const game = converting(), st = game.state;
    st.settlements[5].heldSince = st.settlements[6].heldSince = st.day;
    assert.equal(missionChance(game, "AAA", 6), 0.7);
    assert.ok(Math.abs(missionChance(game, "AAA", 5) - 0.05) < 1e-9, "Christian into Muslim");
    st.settlements[5].faith = "orthodox";
    assert.equal(missionChance(game, "AAA", 5), 0.35, "another Christian church");
    st.settlements[5].faith = "confucian";
    assert.equal(missionChance(game, "AAA", 5), 0.03);
    st.settlements[5].faith = "hindu";
    assert.equal(missionChance(game, "AAA", 5), 0.08);
    st.settlements[5].faith = "orthodox";
    st.settlements[5].missionFails = 2;
    assert.ok(Math.abs(missionChance(game, "AAA", 5) - 0.25) < 1e-9, "two missions failed there: −10%");
    st.settlements[6].library = true;
    assert.ok(Math.abs(missionChance(game, "AAA", 6) - 0.8) < 1e-9);
    st.settlements[6].heldSince = st.day - 20 * YEAR;
    assert.ok(Math.abs(missionChance(game, "AAA", 6) - 0.9) < 1e-9);
    st.settlements[5].missionFails = 0;
    st.settlements[5].heldSince = st.day - 20 * YEAR;
    assert.ok(Math.abs(missionChance(game, "AAA", 5) - 0.45) < 1e-9, "another church, long held: +10%");
    st.settlements[5].faith = "hindu";
    assert.equal(missionChance(game, "AAA", 5), 0.08, "a great faith: long rule does not help");
    assert.equal(missionChance(game, "AAA", 1), 0, "its own faith");
});

test("missionaries: paid at once, one for every ten towns, decided by the dice after 5 years; a failed town waits 10", () => {
    const game = converting(), st = game.state;
    assert.match(refused(game, { type: "sendMission", country: "AAA", settlement: 1 }), /of your faith already/);
    assert.match(refused(game, { type: "sendMission", country: "AAA", settlement: 4 }), /a town of your own/);
    const price = missionPrice(game, "AAA", 6), before = st.countries.AAA.treasury;
    assert.ok(price >= 20000);
    order(game, { type: "sendMission", country: "AAA", settlement: 6 });
    assert.equal(st.countries.AAA.treasury, before - price);
    assert.match(refused(game, { type: "sendMission", country: "AAA", settlement: 5 }), /one mission for every ten towns/);

    runTo(game, MISSION_YEARS * YEAR - 1);
    rigRoll(game, 70, true);
    const events = runTo(game, MISSION_YEARS * YEAR);
    assert.equal(st.settlements[6].faith, "catholic");
    assert.ok(events.some((e) => e.type === "converted" && e.how === "mission"));
    assert.equal(st.countries.AAA.missions, undefined);

    order(game, { type: "sendMission", country: "AAA", settlement: 5 });
    runTo(game, 2 * MISSION_YEARS * YEAR - 1);
    rigRoll(game, 10, false);
    runTo(game, 2 * MISSION_YEARS * YEAR);
    assert.equal(st.settlements[5].faith, "sunni");
    assert.match(refused(game, { type: "sendMission", country: "AAA", settlement: 5 }), /the last mission there failed/);
    assert.equal(st.settlements[5].missionFails, 1);

    assert.match(refused(converting(1, { missions: false }), { type: "sendMission", country: "AAA", settlement: 6 }), /no missions/);
});

test("who sends missionaries: Christians and Muslims to anyone, Buddhists to the traditional faiths only, Hindus and Confucians not at all", () => {
    for (const [faith, town, why] of [["hindu", 6, /a Hindu country sends no missionaries/], ["confucian", 6, /a Confucian country sends no missionaries/], ["buddhist", 5, /to the traditional faiths only/]]) {
        const game = converting();
        game.state.countries.AAA.religion = faith;
        assert.match(refused(game, { type: "sendMission", country: "AAA", settlement: town }), why);
    }
    const game = converting();
    game.state.countries.AAA.religion = "buddhist";
    order(game, { type: "sendMission", country: "AAA", settlement: 6 });
    const sunni = converting();
    sunni.state.countries.AAA.religion = "sunni";
    order(sunni, { type: "sendMission", country: "AAA", settlement: 6 });
});

test("the Inquisition: for the listed countries from their year, once a year — a tenth of the people, unrest, and its victims' anger", () => {
    const game = converting(1, { inquisition: { AAA: 1441 } }), st = game.state;
    assert.match(refused(game, { type: "inquisition", country: "BBB", settlement: 4 }), /no Inquisition/);
    assert.match(refused(game, { type: "inquisition", country: "AAA", settlement: 5 }), /begins in 1441/);
    runTo(game, YEAR);
    const pop = st.settlements[5].pop, before = opinion(game, "BBB", "AAA");
    order(game, { type: "inquisition", country: "AAA", settlement: 5 });
    assert.equal(st.settlements[5].faith, "catholic");
    assert.ok(Math.abs(st.settlements[5].pop - pop * 0.9) < 1e-6);
    assert.equal(inquisitionUnrest(st, st.countries.AAA), 0.05);
    assert.equal(opinion(game, "BBB", "AAA"), before - 15, "the Sunni think the worse of it");
    assert.match(refused(game, { type: "inquisition", country: "AAA", settlement: 6 }), /one town a year/);
    runTo(game, 2 * YEAR);
    order(game, { type: "inquisition", country: "AAA", settlement: 6 });
    runTo(game, 12 * YEAR + 1);
    assert.equal(inquisitionUnrest(st, st.countries.AAA), 0, "10 years after it last worked");
});
