// The replay page (design.md, "Replays"): a finished game played over in the browser by the engine, from its seed and its
// command log, with a speed, a slider to go to any day, who is ahead — by settlements, people or military power, as the game's
// scores — the events that mattered — and, at the end, whether
// this replay came out exactly as the game did. Everything is drawn by the same code as the game page (mapdraw.js). A picture of
// the day shown, and a timelapse video of any span of the game (mapcanvas.js), are a click away. A game with no replay — played under
// older rules, or ended unfinished when they changed — is shown as a picture instead: the map as it stood at its last save, who led
// and the PNG (TODO.md #81; the server's /picture).
import { START_YEAR, YEAR_DAYS, buildMap, describeEvent, longDate, militaryPowerOf, scores, victoryOf } from "/engine/index.js";
import { requireUser } from "./auth.js";
import { capitalMarks, countryColour, countryLabels, inMapCodes, landFill, ownersKey, paintMap } from "./mapdraw.js";
import { createMapView } from "./mapview.js";
import { canvasFor, createMapCanvas, download, exportSpan, framePlan, frameOf, record, videoName, videoType } from "./mapcanvas.js";
import { BATTLE_MAX, BATTLE_MAX_PHONE, BATTLE_MS, addBattleSigns, buildLegs, scoreNote, scoreText, scoreboard, victoryNote } from "./mirror.js";
import { isPhone } from "./notices.js";
import { createReplayer } from "./replayer.js";

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (k === "class") e.className = v;
        else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
        else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);
    }
    e.append(...children);
    return e;
};

// the events worth a line in the feed
const WORTHY = new Set(["war", "peace", "capture", "victory", "holding", "holdBroken", "empire", "integrated", "subject", "freedom", "joins", "uprising", "risen", "bankruptcy", "treasure", "oceanOpen", "reformation", "commerce", "proclaimed", "union", "eliminated"]);

// the requests run side by side, not one after another
const id = Number(new URLSearchParams(location.search).get("id"));
const [me, res] = await Promise.all([requireUser(), fetch(`/api/games/${id}/replay`)]);
const data = await res.json();
if (!res.ok) {
    // refused (409): the picture of it, if the server has one; else why not
    const picture = res.status === 409 ? await fetch(`/api/games/${id}/picture`).then((r) => (r.ok ? r.json() : null)) : null;
    if (picture) await showPicture(picture, data.error);
    else $("title").textContent = data.error ?? "No such replay.";
    throw new Error(data.error);
}

// the picture of a game with no replay: its map coloured as at its last saved state, the twelve ahead, the date, why there is no
// replay, and the PNG; the replay's controls hidden
async function showPicture(pic, why) {
    const [scenario, scenarios, map] = await Promise.all([fetch(`/scenario/${pic.scenario}/scenario.json`).then((r) => r.json()),
        fetch("/api/scenarios").then((r) => r.json()), createMapView($("map"), `/scenario/${pic.scenario}/map.svg`, () => {})]);
    const st = pic.state, colourOf = (code) => countryColour(st, scenario, code), nameOf = (code) => st.countries[code]?.name ?? code;
    const scenarioName = scenarios.find((s) => s.id === pic.scenario)?.name ?? pic.scenario, player = new Map(pic.humans.map((h) => [h.country, h.username]));
    map.colourLands((key) => st.settlements[key]?.owner, landFill(st, colourOf));
    map.setLabels(countryLabels(st, scenario));
    map.setCapitals(capitalMarks(st));
    map.setFounded?.([...buildMap(scenario).sites].filter((s) => st.settlements[s]));
    $("zoom-in").addEventListener("click", () => map.zoom(1 / 1.4));
    $("zoom-out").addEventListener("click", () => map.zoom(1.4));
    $("title").textContent = `Game ${pic.id}: ${scenarioName}${pic.humans.length ? ` — ${pic.humans.map((h) => `${nameOf(h.country)} (${h.username})`).join(", ")}` : ""}`;
    $("date").textContent = longDate(pic.day);
    for (const x of [$("seek"), $("play").parentElement, $("standing-tabs"), document.querySelector(".export")]) x.hidden = true;
    for (const h of document.querySelectorAll("h3")) if (h.textContent === "Export") h.hidden = true;
    $("verdict").textContent = `No replay: ${why}. This is the map as it stood ${pic.final ? "at its end" : "at its last save"}, on ${longDate(pic.day)}.`;
    $("verdict").className = "verdict";
    const alive = Object.keys(st.countries).filter((c) => !st.countries[c].rebel && (st.countries[c].out ?? null) === null);
    $("standing").replaceChildren(...scoreboard({ table: scores(st), power: {}, alive, key: "settlements", n: 12 }).map((r) => make("li", { class: player.has(r.code) ? "person" : "" },
        make("span", { class: "rank" }, String(r.rank)), make("span", { class: "swatch", style: `background:${colourOf(r.code)}` }),
        make("span", { class: "who" }, `${nameOf(r.code)}${player.has(r.code) ? ` (${player.get(r.code)})` : ""}`),
        make("span", { class: "val" }, scoreText("settlements", r.value)))));
    $("standing-note").textContent = pic.winner ? `Won by ${nameOf(pic.winner)}.` : "";
    $("snapshot").addEventListener("click", () => {
        const painter = createMapCanvas($("map").querySelector("svg"), scenario), canvas = canvasFor(painter, 1080);
        painter.draw(canvas.getContext("2d"), frameOf(st, scores(st)), { title: `${scenarioName} · game ${pic.id}` });
        canvas.toBlob((blob) => download(blob, `lorconquest-${pic.id}-${longDate(pic.day).replace(/\s+/g, "-")}.png`), "image/png");
    });
}

const [scenario, scenarios, map] = await Promise.all([fetch(`/scenario/${data.scenario}/scenario.json`).then((r) => r.json()),
    fetch("/api/scenarios").then((r) => r.json()), createMapView($("map"), `/scenario/${data.scenario}/map.svg`, () => {})]);
// the name the lobby shows (scenario.json has none: it is the first line of the scenario's SCENARIO.md)
const scenarioName = scenarios.find((s) => s.id === data.scenario)?.name ?? data.scenario;
const replayer = createReplayer(scenario, data);
const built = buildMap(scenario), nodes = built.nodes, zones = built.zones, legs = buildLegs(scenario);
const player = new Map(data.humans.map((h) => [h.country, h.username]));
const colourOf = (code) => countryColour(replayer.state, scenario, code);
const ownerOfLand = (key) => replayer.state.settlements[key]?.owner;
const nameOf = (code) => replayer.state.countries[code]?.name ?? code;

$("zoom-in").addEventListener("click", () => map.zoom(1 / 1.4));
$("zoom-out").addEventListener("click", () => map.zoom(1.4));
$("title").textContent = `Game ${id}: ${scenarioName}${data.humans.length ? ` — ${data.humans.map((h) => `${nameOf(h.country)} (${h.username})`).join(", ")}` : ""}`;
$("seek").max = data.endDay;

let playing = false, owners = "", lastDraw = -1, working = false;

function feed(events) {
    for (const e of events) {
        if (!WORTHY.has(e.type)) continue;
        $("events").prepend(make("li", {}, make("span", { class: "when" }, longDate(e.day)), " ", inMapCodes(describeEvent(replayer.game.map, e, replayer.state), replayer.state, scenario)));
    }
    while ($("events").children.length > 150) $("events").lastChild.remove();
}

// the twelve ahead on the tab chosen — settlements (what wins), people (their own and their subjects'), military power (their
// armies' strength, worked out only while that tab is open) or, where the end is scored, the score — redrawn only when a row changes
let scoreKey = "settlements", scored = "";
function standing() {
    const st = replayer.state;
    const alive = Object.keys(st.countries).filter((c) => !st.countries[c].rebel && (st.countries[c].out ?? null) === null);
    const power = scoreKey === "military" ? Object.fromEntries(alive.map((c) => [c, militaryPowerOf(st, c)])) : {};
    const rows = scoreboard({ table: scores(st), power, alive, key: scoreKey, n: 12 });
    const show = (r) => scoreText(scoreKey, r.value);
    const key = scoreKey + "|" + rows.map((r) => `${r.code}:${show(r)}:${nameOf(r.code)}:${colourOf(r.code)}`).join(",");
    if (key === scored) return;
    scored = key;
    for (const b of document.querySelectorAll("#standing-tabs button")) b.classList.toggle("on", b.dataset.score === scoreKey);
    $("standing").replaceChildren(...rows.map((r) => make("li", { class: player.has(r.code) ? "person" : "" },
        make("span", { class: "rank" }, String(r.rank)), make("span", { class: "swatch", style: `background:${colourOf(r.code)}` }),
        make("span", { class: "who" }, `${nameOf(r.code)}${player.has(r.code) ? ` (${player.get(r.code)})` : ""}`),
        make("span", { class: "val" }, show(r)))));
    $("standing-note").textContent = scoreNote(scoreKey, { victory: victoryNote(victoryOf(replayer.game), replayer.state.holding, nameOf, longDate), endYear: victoryOf(replayer.game)?.endYear });
}
for (const b of document.querySelectorAll("#standing-tabs button")) b.addEventListener("click", () => { scoreKey = b.dataset.score; standing(); });
if (victoryOf(replayer.game)?.score) { $("standing-score").hidden = false; scoreKey = "score"; }

function draw() {
    const now = ownersKey(replayer.state);
    if (now !== owners) { owners = now; map.colourLands(ownerOfLand, landFill(replayer.state, colourOf)); map.setLabels(countryLabels(replayer.state, scenario)); }
    paintMap(map, replayer.state, nodes, zones, legs, replayer.day, colourOf, { engineMap: replayer.game.map });
    $("date").textContent = longDate(replayer.day);
    if (!dragging) $("seek").value = replayer.day;     // not under a hand moving it
    standing();
    lastDraw = replayer.day;
    if (replayer.done) {
        playing = false;
        $("play").textContent = "▶ Again";
        const ok = replayer.verified();
        $("verdict").textContent = ok === null ? "" : ok ? "✓ This replay ends exactly as the game did." : "⚠ This replay ends differently from the game: this browser's engine may not match the server's.";
        $("verdict").className = `verdict ${ok === false ? "bad" : "good"}`;
    } else $("verdict").textContent = "";
}

// a sign where each battle was fought (mirror.js, addBattleSigns), all at full size — none at 1000 days a second and up, where they would
// only flicker; and the signs gone by taken away
let battles = [];
function battleSigns(events) {
    battles = addBattleSigns(battles, events, performance.now(), { nodes, zones, legs, colourOf, max: isPhone() ? BATTLE_MAX_PHONE : BATTLE_MAX });
    map.setBattles(battles);
}

// as many days as the speed asks for since the last frame, within what a frame can spare: 12 ms at the slower speeds, so the page
// stays smooth; at 1000 days a second and up, 40 ms, as the days themselves take time — and "max" plays days for 40 ms of every
// frame, however many that is, the map drawn once a frame
let last = performance.now(), owed = 0;
function frame(now) {
    if (playing && !working) {
        const speed = $("speed").value, max = speed === "max";
        owed += max ? Infinity : (now - last) / 1000 * Number(speed);
        const stop = performance.now() + (max || Number(speed) >= 1000 ? 40 : 12);
        const fought = [];
        while (owed >= 1 && !replayer.done && performance.now() < stop) {
            const events = replayer.advance(1);
            feed(events);
            if (!max && Number(speed) < 1000) fought.push(...events.filter((e) => e.type === "battle"));
            owed -= 1;
        }
        if (fought.length) battleSigns(fought);
        if (owed > 3000) owed = 0;                     // a slow machine does not save up days
        if (replayer.day !== lastDraw) draw();
    }
    if (battles.some((b) => performance.now() - b.born >= BATTLE_MS)) battleSigns([]);
    last = now;
    requestAnimationFrame(frame);
}

$("play").addEventListener("click", () => {
    if (replayer.done) { replayer.seek(0); $("events").replaceChildren(); }
    playing = !playing;
    $("play").textContent = playing ? "⏸ Pause" : "▶ Play";
    draw();
});

// to the end at once: the game's last saved state from the server (replayer.js, jumpTo) — not played, so not checked; playing it
// through from the start checks it again
$("to-end").addEventListener("click", async () => {
    if (working) return;
    working = true;
    playing = false;
    $("verdict").textContent = "Going to the end…";
    const r = await fetch(`/api/games/${id}/final`).catch(() => null);
    const snap = r?.ok ? await r.json() : null;
    working = false;
    if (!snap) { $("verdict").textContent = "The end could not be fetched: play on to get there."; return; }
    $("events").replaceChildren();
    battles = [];
    map.setBattles(battles);
    feed(replayer.jumpTo(snap));
    $("play").textContent = "▶ Again";
    draw();
    $("verdict").textContent = "At the end at once, from the server's state: not checked. Play it through to check it ends as the game did.";
    $("verdict").className = "verdict";
});

// going to a day: back is quick (a keyframe), forward plays through in chunks so the page stays alive. A newer seek (the
// slider moved again, or arrowed) takes over from one still under way: only the last one counts.
let dragging = false, seeking = 0;
$("seek").addEventListener("pointerdown", () => { dragging = true; });
window.addEventListener("pointerup", () => { dragging = false; });
$("seek").addEventListener("change", async () => {
    const day = Number($("seek").value), mine = ++seeking;
    dragging = false;
    working = true;
    $("verdict").textContent = "Going there…";
    $("events").replaceChildren();
    battles = [];
    map.setBattles(battles);
    do {
        replayer.seek(day, 500);
        await new Promise((r) => setTimeout(r, 0));
        if (mine !== seeking) return;                      // a newer seek has the replay now
    } while (replayer.day < day && !replayer.done);
    working = false;
    draw();
});

draw();
requestAnimationFrame(frame);

// ---------- a picture, a timelapse ----------
const painter = createMapCanvas($("map").querySelector("svg"), scenario);
const title = `${scenarioName} · game ${id}`;
const yearOf = (day) => START_YEAR + Math.floor(day / YEAR_DAYS);
$("snapshot").addEventListener("click", () => {
    const canvas = canvasFor(painter, 1080);
    painter.draw(canvas.getContext("2d"), frameOf(replayer.state, scores(replayer.state)), { title });
    canvas.toBlob((blob) => download(blob, `lorconquest-${id}-${longDate(replayer.day).replace(/\s+/g, "-")}.png`), "image/png");
});

$("ex-from").value = START_YEAR;
$("ex-to").value = yearOf(data.endDay);
$("ex-from").min = $("ex-to").min = START_YEAR;
$("ex-from").max = $("ex-to").max = yearOf(data.endDay);
const type = videoType();
if (!type) { $("ex-video").disabled = true; $("ex-status").textContent = "This browser cannot record video."; }
let stop = false;
$("ex-stop").addEventListener("click", () => { stop = true; });
$("ex-video").addEventListener("click", async () => {
    // the years asked for, made sense of: whole years within the game, the earlier first (mapcanvas.js, exportSpan)
    const span = exportSpan($("ex-from").value, $("ex-to").value, data.endDay);
    [$("ex-from").value, $("ex-to").value] = [span.fromYear, span.toYear];
    const fps = 30, days = framePlan(span.from, span.to, Number($("ex-speed").value), fps);
    stop = false;
    // the replay on screen stops: it would take time from the recording, which must keep pace with the clock
    if (playing) $("play").click();
    $("ex-video").disabled = true;
    $("ex-stop").hidden = false;
    try {
        // first the game is played over once, apart from the replay on screen, keeping what each frame shows
        const game = createReplayer(scenario, data), frames = [];
        for (const day of days) {
            while (game.day < day && !game.done) {
                game.seek(day, document.hidden ? 20000 : 400);     // a hidden tab gets a timer a second: more days each
                $("ex-status").textContent = `Playing the game over: ${longDate(game.day)}…`;
                await new Promise((r) => setTimeout(r, 0));
                if (stop) throw new Error("stopped");
            }
            frames.push(frameOf(game.state, scores(game.state), day));
        }
        // then each frame drawn and recorded, the last held for two seconds
        const canvas = canvasFor(painter, Number($("ex-size").value)), ctx = canvas.getContext("2d"), hold = 2 * fps;
        const blob = await record(canvas, frames.length + hold, (i) => painter.draw(ctx, frames[Math.min(i, frames.length - 1)], { title }), {
            fps, type, stopped: () => stop,
            progress: (i) => { if (i % fps === 0) $("ex-status").textContent = `Recording: ${Math.min(100, Math.round(i / (frames.length + hold) * 100))}% — keep this tab in front`; },
        });
        // the file is named for the country you played in this game, or else every person's
        const mine = data.humans.filter((h) => h.username === me.username), named = (mine.length ? mine : data.humans).map((h) => nameOf(h.country));
        download(blob, videoName({ id, countries: named, fromYear: span.fromYear, toYear: span.toYear, ext: type.includes("mp4") ? "mp4" : "webm" }));
        $("ex-status").textContent = `Saved: ${(blob.size / 1e6).toFixed(1)} MB${stop ? " (stopped early)" : ""}.`;
    } catch (err) {
        $("ex-status").textContent = err.message === "stopped" ? "Stopped." : `Could not make the video: ${err.message}`;
    } finally {
        $("ex-video").disabled = false;
        $("ex-stop").hidden = true;
    }
});

// ---------- keys ----------
// Space plays or pauses; ← → go back or on a year (with Shift, ten); 1 – 6 choose the speed. Not while typing in a box, and
// not with Ctrl, Alt or ⌘ (the browser's)
document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select") || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === " " && !e.target.closest("button, a")) { e.preventDefault(); $("play").click(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) * YEAR_DAYS * (e.key === "ArrowLeft" ? -1 : 1);
        $("seek").value = String(Math.max(0, Math.min(data.endDay, replayer.day + step)));
        $("seek").dispatchEvent(new Event("change"));
    } else if (/^[1-6]$/.test(e.key)) {
        const speed = $("speed");
        speed.selectedIndex = Math.min(speed.options.length - 1, Number(e.key) - 1);
        speed.dispatchEvent(new Event("change"));
    }
});
