// Colony sites' hinterlands (tools/make-base.js, tools/map.js; RULES.md §2, Colonies): the unheld land about each site, drawn as the
// waste it lies in until the site is founded, then in the founder's colour (public/js/mapview.js) — World 1440's map has one for every
// site with unheld land about it, each of a kind of waste, and none for a town.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import scenario from "../../scenarios/world-1440/scenario.json" with { type: "json" };

test("World 1440's colony sites have hinterlands of the waste about them; no town has one", () => {
    const svg = fs.readFileSync(new URL("../../scenarios/world-1440/map.svg", import.meta.url), "utf8");
    const found = [...svg.matchAll(/<path id="hinter-(\d+)" class="waste hinterland ([a-z]+)" data-kind="([a-z]+)"/g)].map((m) => ({ id: Number(m[1]), kind: m[3] }));
    const sites = new Set(scenario.settlements.filter((s) => s.site).map((s) => s.id));
    assert.ok(found.length >= 12, "most sites lie in unheld land");
    for (const h of found) assert.ok(sites.has(h.id), `hinter-${h.id} is a site's`);
    const kind = (name) => found.find((h) => h.id === scenario.settlements.find((s) => s.name === name).id)?.kind;
    assert.deepEqual([kind("Quebec"), kind("Bahia"), kind("Yakutsk")], ["forest", "jungle", "taiga"]);
});
