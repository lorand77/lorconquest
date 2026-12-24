// The game's music (public/js/music.js): which mood a country's wars call for, one mood fading out before the other fades in and
// going on where it stopped, the browser's refusal of sound before a click, pieces that cannot be played, and that every piece is
// there and credited.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { register } from "node:module";

register("./loader.mjs", import.meta.url);
const { FADE_MS, PEACE_MS, TRACKS, createMusic, loudness, moodOf } = await import("../../public/js/music.js");
const { loadMusic, saveMusic } = await import("../../public/js/notices.js");

const settle = () => new Promise((r) => setImmediate(r));

// a music player on fake audio elements and a clock moved by hand
function rig({ on = true, volume = 100, refuse = false } = {}) {
    const els = [], jobs = new Map();
    let time = 0, ids = 0;
    const r = { els, refuse, heard: null };
    const timers = {
        setInterval: (fn, ms) => { jobs.set(++ids, { fn, at: time + ms, every: ms }); return ids; },
        setTimeout: (fn, ms) => { jobs.set(++ids, { fn, at: time + ms }); return ids; },
        clearInterval: (id) => jobs.delete(id), clearTimeout: (id) => jobs.delete(id),
    };
    const audio = () => {
        const on = {};
        const el = { paused: true, volume: 1, src: "", plays: 0, addEventListener: (t, f) => { on[t] = f; }, fire: (t) => on[t](),
            play() { if (r.refuse) return Promise.reject(Object.assign(new Error(), { name: "NotAllowedError" })); el.paused = false; el.plays++; return Promise.resolve(); },
            pause() { el.paused = true; } };
        els.push(el);
        return el;
    };
    r.music = createMusic({ settings: { on, volume }, audio, timers, random: () => 0.999, playing: (t) => { r.heard = t; } });
    r.pass = async (ms) => {
        for (const end = time + ms; time < end;) {
            time += 50;
            for (const [id, j] of [...jobs]) if (jobs.has(id) && j.at <= time) { if (j.every) j.at += j.every; else jobs.delete(id); j.fn(); }
        }
        await settle();
    };
    r.idle = () => jobs.size === 0;
    return r;
}

test("the mood: war while our country is in any war, peace otherwise and for a watcher", () => {
    const state = { wars: ["AUS|BAV", "FRA|MIL"] };
    assert.deepEqual(["BAV", "FRA", "SAX", null].map((c) => moodOf(state, c)), ["war", "war", "peace", "peace"]);
});

test("peace fades out, then war in; peace again only once it has lasted, and it goes on where it stopped", async () => {
    const r = rig();
    r.music.mood("peace");
    await r.pass(FADE_MS + 100);
    const [calm] = r.els;
    assert.ok(!calm.paused && calm.volume === 1 && r.idle(), "faded in, and nothing left running");
    assert.equal(r.heard.mood, "peace");
    const src = calm.src;
    r.music.mood("war");
    await r.pass(FADE_MS / 2);
    assert.ok(calm.volume > 0.4 && calm.volume < 0.6 && r.els.length === 1, "never both at once");
    await r.pass(FADE_MS * 2);
    const storm = r.els[1];
    assert.ok(calm.paused && !storm.paused && storm.volume === 1);
    assert.equal(r.heard.mood, "war");
    // a short peace between two wars
    r.music.mood("peace");
    await r.pass(PEACE_MS - 1000);
    r.music.mood("war");
    await r.pass(PEACE_MS);
    assert.ok(!storm.paused && calm.paused);
    r.music.mood("peace");
    for (let i = 0; i < 10; i++) { r.music.mood("peace"); await r.pass(PEACE_MS / 10); }         // told so every day: the wait does not begin again
    await r.pass(FADE_MS * 2 + 200);
    assert.ok(storm.paused && !calm.paused);
    assert.equal(calm.src, src, "the same piece, not loaded again");
    assert.equal(calm.plays, 2);
});

test("a mood goes round its pieces; one that cannot be played is passed over, and all failing is silence", async () => {
    const r = rig();
    r.music.mood("war");
    await r.pass(FADE_MS + 100);
    const [el] = r.els, heard = [el.src];
    for (let i = 0; i < 4; i++) { el.fire("ended"); heard.push(el.src); }
    assert.equal(new Set(heard).size, 4);
    assert.equal(heard[4], heard[0]);
    el.fire("error");
    assert.equal(el.src, heard[1]);
    const plays = el.plays;
    for (let i = 0; i < 3; i++) el.fire("error");
    assert.equal(el.plays, plays + 2, "given up after the fourth");
});

test("off is silence, and nothing is fetched until it is turned on; a hidden page is silent", async () => {
    const r = rig({ on: false });
    r.music.mood("peace");
    await r.pass(5000);
    assert.equal(r.els.length, 0);
    r.music.set({ on: true, volume: 50 });
    await r.pass(FADE_MS + 100);
    assert.equal(r.els[0].volume, loudness(50));
    r.music.set({ on: true, volume: 100 });
    assert.equal(r.els[0].volume, 1);
    r.music.hide(true);
    assert.ok(r.els[0].paused && r.heard === null);
    r.music.mood("war");
    await r.pass(5000);
    assert.equal(r.els.length, 1);
    r.music.hide(false);
    await r.pass(FADE_MS + 100);
    assert.ok(!r.els[1].paused && r.els[0].paused);
    r.music.set({ on: false, volume: 100 });
    assert.ok(r.els[1].paused && r.heard === null && r.idle());
});

test("a browser that allows no sound before a click: it starts at the click", async () => {
    const r = rig({ refuse: true });
    r.music.mood("peace");
    await settle();
    assert.ok(r.idle() && r.heard === null, "it does not go on trying");
    r.refuse = false;
    r.music.gesture();
    await r.pass(FADE_MS + 100);
    assert.ok(!r.els[0].paused && r.els[0].volume === 1);
});

test("the choice is kept: off unless chosen, whatever is stored", () => {
    const kept = {}, storage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
    assert.deepEqual(loadMusic(storage), { on: false, volume: 80 });
    saveMusic({ on: true, volume: 20 }, storage);
    assert.deepEqual(loadMusic(storage), { on: true, volume: 20 });
    kept["lorconquest.music"] = '{"on":"yes","volume":900}';
    assert.deepEqual(loadMusic(storage), { on: false, volume: 100 });
    kept["lorconquest.music"] = "{";
    assert.deepEqual(loadMusic(storage), { on: false, volume: 80 });
});

test("every piece is in public/music/ and credited there, and nothing else is", () => {
    const dir = path.join(import.meta.dirname, "..", "..", "public", "music");
    const credits = fs.readFileSync(path.join(dir, "CREDITS.md"), "utf8");
    assert.deepEqual(fs.readdirSync(dir).filter((f) => f !== "CREDITS.md").sort(), TRACKS.map((t) => t.file).sort());
    for (const t of TRACKS) for (const said of [t.file, t.source, t.licenceUrl]) assert.ok(credits.includes(said), `${t.file}: ${said}`);
    for (const mood of ["peace", "war"]) assert.equal(TRACKS.filter((t) => t.mood === mood).length, mood === "war" ? 4 : 3);
});
