// tools/history.js (TODO.md #94): the "In history" table a scenario's SCENARIO.md keeps, read into rows — numbers and ranges,
// several countries to a row, "—" for nothing — and World 1440's own table, every number a settlement of its map; and its "People in
// history" table (TODO.md #114), every town in one region and only one.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { historyOf, peopleOf } from "../../tools/history.js";
import scenario from "../../scenarios/world-1440/scenario.json" with { type: "json" };

test("a row's countries and its towns in each year, ranges spelt out", () => {
    const md = ["# X", "", "## In history", "", "| Countries | 1500 | 1550 | 1650 | Why |", "|---|---|---|---|---|",
        "| CAS, ARA | 32–35, 43 | 1-2 | — | Spain. |", "", "## Next", "| NOT | 1 | 1 | 1 | no |"].join("\n");
    assert.deepEqual(historyOf(md), [{ codes: ["CAS", "ARA"], label: "CAS+ARA", held: { 1500: [32, 33, 34, 35, 43], 1550: [1, 2], 1650: [] } }]);
    assert.deepEqual(historyOf("# no table"), []);
});

test("World 1440's table names real countries (or ones its events make) and real settlements, no town twice in a year", () => {
    const rows = historyOf(fs.readFileSync(new URL("../../scenarios/world-1440/SCENARIO.md", import.meta.url), "utf8"));
    // (the countries the scenario's events make count too: the Dutch Republic)
    const made = (scenario.events ?? []).flatMap((e) => [e.code, ...(e.groups ?? []).map((g) => g.code)]).filter(Boolean);
    const codes = new Set([...scenario.countries.map((c) => c.code), ...made]), ids = new Set(scenario.settlements.map((s) => s.id));
    assert.ok(rows.length >= 30);
    for (const r of rows) for (const c of r.codes) assert.ok(codes.has(c), c);
    for (const y of [1500, 1550, 1650]) {
        const all = rows.flatMap((r) => r.held[y]);
        for (const id of all) assert.ok(ids.has(id), `${y}: ${id}`);
        assert.equal(new Set(all).size, all.length, `${y}: a town held by two rows`);
    }
});

test("the people's table: a region's towns, \"all\" for the whole map, millions in each year", () => {
    const md = ["## People in history", "", "| Region | Towns | 1440 | 1500 | 1550 | 1600 | 1650 | Why |", "|---|---|---|---|---|---|---|---|",
        "| World | all | 375 | 425 | 480 | 545 | 545 | x |", "| Europe | 1–3, 7 | 63 | 81 | 92 | 100 | 105 | y |", "", "## Next", "| Not | 1 | 1 | 1 | 1 | 1 | 1 | no |"].join("\n");
    assert.deepEqual(peopleOf(md), [
        { region: "World", ids: null, people: { 1440: 375, 1500: 425, 1550: 480, 1600: 545, 1650: 545 } },
        { region: "Europe", ids: [1, 2, 3, 7], people: { 1440: 63, 1500: 81, 1550: 92, 1600: 100, 1650: 105 } },
    ]);
    assert.deepEqual(peopleOf("# no table"), []);
});

test("World 1440's people: every settlement in exactly one region, every figure a number", () => {
    const md = fs.readFileSync(new URL("../../scenarios/world-1440/SCENARIO.md", import.meta.url), "utf8");
    const rows = peopleOf(md), regions = rows.filter((r) => r.ids);
    assert.ok(rows.some((r) => r.ids === null));
    const all = regions.flatMap((r) => r.ids);
    assert.equal(new Set(all).size, all.length, "a town in two regions");
    assert.deepEqual([...all].sort((a, b) => a - b), scenario.settlements.map((s) => s.id).sort((a, b) => a - b));
    for (const r of rows) for (const n of Object.values(r.people)) assert.ok(n > 0, r.region);
    assert.equal(historyOf(md).length, historyOf(md.slice(0, md.indexOf("## People in history"))).length);
});
