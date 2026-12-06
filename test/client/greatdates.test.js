// The great dates' cards (public/js/greatdates.js, TODO.md #78): which dates a map has, when the game passes one, and what the card
// tells a player of their own country — on the world map, which has all three, and on Mitteleuropa, which has none.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import world from "../../scenarios/world-1440/scenario.json" with { type: "json" };
import mitteleuropa from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };

register("./loader.mjs", import.meta.url);
const { Game, OCEAN_FROM, REFORMATION_DAY, dayOf } = await import("../../src/engine/index.js");
const { GREAT_DATES, PICTURES, dateCard, datesPassed } = await import("../../public/js/greatdates.js");

test("a date is passed once, on the day the game reaches it, and only on a map that has it", () => {
    assert.deepEqual(datesPassed(world, OCEAN_FROM - 1, OCEAN_FROM).map((d) => d.key), ["ocean"]);
    assert.deepEqual(datesPassed(world, OCEAN_FROM, OCEAN_FROM + 1), []);
    assert.deepEqual(datesPassed(world, 0, dayOf(1520, 1, 1)).map((d) => d.key), ["ocean", "commerce", "reformation"], "a day's jump over all three");
    assert.deepEqual(datesPassed(mitteleuropa, 0, dayOf(1520, 1, 1)), [], "no ocean, no commerce, no religions");
    for (const d of GREAT_DATES) assert.ok(PICTURES[d.key].length > 3, `${d.key} has its picture`);
});

test("the card speaks to the player's country: carracks or not, markets needed, whether its faith may reform", () => {
    const game = Game.create(world, { seed: 1, humans: [] }), st = game.state;
    const por = st.countries.POR;
    por.techs = por.techs.filter((t) => t !== "carracks");
    assert.match(dateCard("ocean", game, "POR").yours[0], /no carracks yet/);
    por.techs.push("carracks");
    assert.match(dateCard("ocean", game, "POR").yours[0], /may sail the ocean now/);
    assert.equal(dateCard("ocean", game, null).yours.length, 0, "a watcher sees the age, not a country");

    st.day = dayOf(1500, 1, 1);
    for (const s of Object.values(st.settlements)) if (s.owner === "POR") s.market = false;
    assert.match(dateCard("commerce", game, "POR").yours[0], /markets in 0 of its settlements and needs \d+/);

    st.day = REFORMATION_DAY;
    assert.match(dateCard("reformation", game, "CAS").yours[0], /Catholic: it may adopt the Reformation now/);
    const sunni = Object.keys(st.countries).find((c) => st.countries[c].religion === "sunni");
    assert.match(dateCard("reformation", game, sunni).yours[0], /is not for it/);
});
