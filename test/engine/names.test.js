// A town's name under its holder (SCENARIO.md, Names; text.js, settlementName): the scenario's name for whoever holds it, from its
// year, the first line that fits; its own name under anyone else and without a state — in placeName and the events' lines too.
import test from "node:test";
import assert from "node:assert/strict";
import { dayOf, describeEvent, placeName, settlementName } from "../../src/engine/index.js";
import { tinyGame } from "../helpers/tiny.js";

const named = () => tinyGame(1, (sc) => {
    sc.names = { 5: [{ holders: ["AAA"], name: "Fiveburg", from: 1450 }, { holders: ["AAA", "CCC"], name: "Cinque" }] };
});

test("a town goes by its holder's name, from the year given; by its own under anyone else", () => {
    const game = named(), st = game.state, map = game.map;
    assert.equal(settlementName(map, st, 5), "Five", "BBB holds it: its own name");
    st.settlements[5].owner = "AAA";
    assert.equal(settlementName(map, st, 5), "Cinque", "before 1450 the first line does not fit yet: the next does");
    st.day = dayOf(1450);
    assert.equal(settlementName(map, st, 5), "Fiveburg");
    st.settlements[5].owner = "DDD";
    assert.equal(settlementName(map, st, 5), "Five");
    assert.equal(settlementName(map, null, 5), "Five", "no state: the 1440 name");
});

test("placeName and the events' lines name the town as its holder does", () => {
    const game = named(), st = game.state;
    st.settlements[5].owner = "CCC";
    assert.equal(placeName(game.map, "5", st), "5 Cinque");
    assert.equal(placeName(game.map, "5"), "5 Five");
    assert.match(describeEvent(game.map, { type: "capture", day: 0, to: "CCC", from: "BBB", settlement: 5, how: "storm" }, st), /Cinque/);
});
