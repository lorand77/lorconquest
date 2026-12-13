// A town's name under its holder (SCENARIO.md, Names; text.js, settlementName): the scenario's name for whoever holds it, from its
// year, the first line that fits; its own name under anyone else and without a state — in placeName and the events' lines too.
import test from "node:test";
import assert from "node:assert/strict";
import { dayOf, describeEvent, placeName, settlementName } from "../../src/engine/index.js";
import { order, refused, tinyGame } from "../helpers/tiny.js";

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

test("a player renames a town of their own: once a year, any letters, kept while they hold it", () => {
    const game = named(), st = game.state;
    assert.match(refused(game, { type: "renameSettlement", country: "AAA", settlement: 4, name: "Mine" }), /a town of your own/);
    for (const [name, why] of [["", /a name/], ["a".repeat(25), /at most 24/], ["Town 4", /letters, spaces/], [" Town", /no space/], ["'-.", /a letter/]]) {
        assert.match(refused(game, { type: "renameSettlement", country: "AAA", settlement: 2, name }), why);
    }
    const events = order(game, { type: "renameSettlement", country: "AAA", settlement: 2, name: "Saint-Étienne d'Été" });
    assert.deepEqual(events.map((e) => [e.type, e.from, e.name]), [["renamed", "Two", "Saint-Étienne d'Été"]]);
    assert.equal(settlementName(game.map, st, 2), "Saint-Étienne d'Été");
    assert.match(describeEvent(game.map, events[0], st), /AAA renames 2 Two Saint-Étienne d'Été/);
    assert.match(refused(game, { type: "renameSettlement", country: "AAA", settlement: 2, name: "Again" }), /once a year/);
    st.day += 365;
    order(game, { type: "renameSettlement", country: "AAA", settlement: 2, name: "Again" });
    // taken: the next holder's name (the scenario's, else the 1440 one), and back to the player's if they take it again
    st.settlements[2].owner = "BBB";
    assert.equal(settlementName(game.map, st, 2), "Two");
    st.settlements[2].owner = "AAA";
    assert.equal(settlementName(game.map, st, 2), "Again");
    // a player's name comes before the scenario's for them
    st.settlements[5].owner = "AAA";
    order(game, { type: "renameSettlement", country: "AAA", settlement: 5, name: "Quinta" });
    assert.equal(settlementName(game.map, st, 5), "Quinta");
});

test("a player renames their country: the name only, once a year, never another's; everyone sees it", async () => {
    const { viewFor } = await import("../../src/game/view.js");
    const game = named(), st = game.state;
    assert.match(refused(game, { type: "renameCountry", country: "AAA", name: "Realm 1" }), /letters, spaces/);
    assert.match(refused(game, { type: "renameCountry", country: "AAA", name: "bbb" }), /BBB is another country's name/);
    const events = order(game, { type: "renameCountry", country: "AAA", name: "Grand Duchy of Ā" });
    assert.deepEqual(events.map((e) => [e.type, e.from, e.name]), [["countryRenamed", "AAA", "Grand Duchy of Ā"]]);
    assert.deepEqual([st.countries.AAA.name, st.countries.AAA.code, st.countries.AAA.named], ["Grand Duchy of Ā", "AAA", 0]);
    assert.match(describeEvent(game.map, events[0], st), /AAA \(AAA\) is now called Grand Duchy of Ā/);
    assert.equal(viewFor(st, "BBB").countries.AAA.name, "Grand Duchy of Ā", "everyone's view");
    assert.equal(viewFor(st, "BBB").countries.AAA.named, undefined, "when, only its own");
    assert.match(refused(game, { type: "renameCountry", country: "AAA", name: "Again" }), /once a year/);
    st.day += 365;
    order(game, { type: "renameCountry", country: "AAA", name: "Again" });
    assert.equal(st.countries.AAA.name, "Again");
});
