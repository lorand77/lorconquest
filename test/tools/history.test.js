// tools/history.js (TODO.md #94): the "In history" table a scenario's SCENARIO.md keeps, read into rows — numbers and ranges,
// several countries to a row, "—" for nothing — and World 1440's own table, every number a settlement of its map.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { historyOf } from "../../tools/history.js";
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
