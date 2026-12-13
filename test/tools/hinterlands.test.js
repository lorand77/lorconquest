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

test("a hinterland has edges of its own (TODO.md #112): with the waste, hidden till its site is founded, and with the lands about it", () => {
    const svg = fs.readFileSync(new URL("../../scenarios/world-1440/map.svg", import.meta.url), "utf8");
    const hinters = [...svg.matchAll(/<path id="hinter-(\d+)"/g)].map((m) => m[1]);
    const edges = new Map([...svg.matchAll(/<path id="edge-([0-9w-]+)" class="edge ([a-z]+)"/g)].map((m) => [m[1], m[2]]));
    for (const h of hinters) {
        // round it, where it meets the waste: no line while the site is empty (both ends nobody's), the founder's once it is (mapview.js)
        assert.equal(edges.get(`${h}-w`), "province", `edge-${h}-w`);
        // never one between the site's own land and its hinterland: one place
        assert.ok(!edges.has(`${h}-${h}`));
    }
    // and with a land of someone's: a border from the start, as the waste's was (Plymouth's with the Iroquois, Onondaga)
    const withLands = [...edges].filter(([k]) => { const [x, y] = k.split("-"); return y !== "w" && (hinters.includes(x) !== hinters.includes(y)); });
    assert.ok(withLands.length >= 5, "hinterlands meet the lands about them");
    assert.ok(withLands.every(([, cls]) => cls === "border"));
    assert.equal(edges.get("370-384"), "border");
});
