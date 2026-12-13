// What changed of a thing, not the whole of it (public/js/patch.js, TODO.md #96): a patch turns the old into the new, keys set, objects
// changed in part, keys gone; and over three years of a computer game the page's copy, kept by patches, stays the server's view.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import scenario from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };

register("./loader.mjs", import.meta.url);
const { apply, applyList, diff, listDiff } = await import("../../public/js/patch.js");
const { applyChanges, applyPrivate } = await import("../../public/js/mirror.js");
const { Game } = await import("../../src/engine/index.js");
const { Changes, viewFor } = await import("../../src/game/view.js");
const { createAI } = await import("../../src/ai/index.js");

test("a patch carries only what changed, and turns the old into the new", () => {
    const old = { pop: 10000, siege: null, men: { swords: 400, pikes: 0 }, march: { to: 4 }, cores: ["AAA"], walls: true };
    const now = { pop: 10010.5, siege: { by: "BBB" }, men: { swords: 380, pikes: 0 }, cores: ["AAA", "BBB"], walls: true };
    const p = diff(old, now);
    assert.deepEqual(p, { pop: 10010.5, siege: { by: "BBB" }, men: { $p: { swords: 380 } }, cores: ["AAA", "BBB"], $del: ["march"] });
    assert.deepEqual(apply(structuredClone(old), p), now);
    assert.equal(diff(now, structuredClone(now)), null, "nothing changed");
});

test("a list of objects goes as the places of those the page has and the new ones whole", () => {
    const a = { kind: "pact", a: "AAA", b: "BBB" }, b = { kind: "alliance", a: "AAA", b: "CCC" }, c = { kind: "pact", a: "DDD", b: "EEE" };
    const p = listDiff([a, b, a], [b, c, a, a]);
    assert.deepEqual(p, { $a: [1, c, 0, 2] });
    assert.deepEqual(applyList([a, b, a], p), [b, c, a, a]);
    assert.equal(listDiff([1, 2], [2, 3]), null, "a list of anything but objects goes whole");
});

test("over three years of a computer game, the page's copy kept by patches is the player's view", () => {
    const game = Game.create(scenario, { seed: 3, humans: [] }), ai = createAI({ seed: 3, humans: [] }), me = "BAV";
    const changes = new Changes(game.state, [me]), copy = JSON.parse(JSON.stringify(viewFor(game.state, me)));
    let pending = [];
    while (game.day < 3 * 365) {
        const events = [];
        for (const o of pending) { const r = game.command({ ...o.cmd, country: o.country }); if (r.ok) events.push(...r.events); }
        events.push(...game.advance());
        const { pub, priv } = changes.next(game.state);
        applyChanges(copy, JSON.parse(JSON.stringify(pub)));
        if (priv[me]) applyPrivate(copy, me, JSON.parse(JSON.stringify(priv[me])));
        if (game.day % 30 === 0) assert.deepEqual(JSON.parse(JSON.stringify(copy)), JSON.parse(JSON.stringify(viewFor(game.state, me))), `day ${game.day}`);
        pending = ai.orders(game, events);
    }
});
