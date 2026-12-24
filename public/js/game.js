// The game page (design.md, "The game screen"): joins the game, keeps a copy of its state from each day's changes,
// draws it, and turns clicks into commands. The page never changes the game itself: every order goes to the
// server, whose engine decides; the copy of the engine here only previews (routes and their days). Between ticks
// marching armies glide, from their march's start and end days.
import { COLONY_PRICE, COLONY_SETTLERS, NAME_MAX, colonyError, settlementName, townNameError, Game, buildMap, dateOf, describeEvent, friendly, victoryOf, eventCountries, economyOf, longDate, menOf, militaryPowerOf, placeName, routeFor, scores, spiceTaker, techCost, techsOf, RELIGION_NAMES, capitalsOf, landReligion, CREW_PER_CANNON, TECHS, WEAPONS,
    missionsAllowed, missionError, missionPrice, missionChance, inquisitionError } from "/engine/index.js";
import { BATTLE_MAX, BATTLE_MAX_PHONE, BATTLE_MS, HOTKEYS, SPEEDS, addBattleSigns, halfArmy, integrateTarget, victoryNote, holdLine, pauseButton, protectorateNews, speedAfter, speedName, armyPoint, fleetOrder, premovesDue, routeAsAtWar, seaZoneAt, hotkey, shortDate, shortMoney, sheetAfter, applyChanges, applyPrivate, armyStrength, buildLegs, cheapestOpenTech, endScreen, formatMen, formatNumber, isSelected, outdatedMen, pressGuard, routeLine, scoreboard, scoreNote, scoreText, tabForSelection, warAlert, dyingNote, postLine, richesLines } from "./mirror.js";
import { createMapView } from "./mapview.js";
import { PICTURES, dateCard, datesPassed } from "./greatdates.js";
import { canvasFor, createMapCanvas, download, frameOf } from "./mapcanvas.js";
import { isPhone, kindOf, loadMarch, loadMusic, loadNotices, loadWrap, marchChoice, marchFor, noticeChecklist, pushNotice, resetNotices, wrapChoice } from "./notices.js";
import { createMusic, moodOf, musicChoice } from "./music.js";
import { armyMarkers as drawArmies, countryColour, countryLabels, faithFill, faithOfLand, faithsKey, fleetMarkers as drawFleets, inMapCodes, landFill, mapCode, ownersKey, paintMap } from "./mapdraw.js";
import { TECH_NAMES, armyEquipment, complianceBlock, countryTab, fleetPanel, money, researchTab, shopTab } from "./panels.js";
import { diplomacyTab } from "./diplomacy.js";
import { toast as achievementToast } from "./achievements.js";
import { formatCountdown, presenceText } from "./lobbylogic.js";
import { flairBadge, loadFlairs, withFlair } from "./flair.js";

const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (k === "class") e.className = v;
        else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
        else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);      // no attribute at all: disabled="undefined" would still disable
    }
    e.append(...children);
    return e;
};

const WEAPON_NAMES = { unarmed: "unarmed", stone: "stone and obsidian", swords: "swords", pikes: "pikes", cavalry: "cavalry", handCannons: "hand cannons", arquebuses: "arquebuses", muskets: "muskets" };
const gameId = Number(new URLSearchParams(location.search).get("id"));
// watching a game being played (?watch=1): no country, no orders — the map, the events and who is playing (socket.js, watch)
const watching = new URLSearchParams(location.search).has("watch");
const socket = globalThis.io({ transports: ["websocket"] });
socket.on("achievements:earned", achievementToast);          // the game just won or lost, played over and awarded (src/achievements/)
socket.on("connect_error", (e) => { if (e.message === "sign in first") location.href = `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`; });
const ask = (event, payload) => new Promise((resolve) => socket.emit(event, payload, resolve));

let me, state, game, scenario, map, legs, tickMs = 100, paused = true, lastTick = performance.now();
let speed = 1;             // days in a tick's time (alone: ½, 1, 2 or 4 — mirror.js, SPEEDS); with other people always 1
let myUserId = null;       // the signed-in user, to tell their chat lines from the others'
let myName = null;         // and their name, to tell their own seat from a fellow ruler's after a union (RULES.md §10)
let consents = [];         // in a union, the orders waiting for every ruler's yes: [{ what, yes: [username] }] (rooms.js, consent)
let multi = false;         // a game with other people: a pause by vote, a setup minute, chat
let hold = null, holdAt = 0; // a pause its players asked for, and when the server said so (rooms.js; mirror.js, holdLine)
let seats = [];            // the people in it: [{ country, username, state }]
let setupEnds = 0;         // when the setup minute ends, by performance.now(); 0 once it has
let unread = 0;            // chat lines not yet seen
let unseen = 0;            // events that came in while the Events tab was not open
let sel = null;            // { kind: "army", id } | { kind: "fleet", id } | { kind: "place", key } | { kind: "country", code }
let tab = "selection";     // selection (the Map tab) | country | shop | research | diplomacy | events
// choices the panels keep while the page is open: the country the Diplomacy tab deals with, the weapon soldiers are raised with
const ui = { target: null, raiseWeapon: null, raiseAt: null, hireAt: null, buildAt: null, shipKind: null, empire: false, faith: false };
let panelHtml = "";        // what the panel shows now, so it is rebuilt only when it changes
const PANEL_MS = 250;          // the open tab rebuilt at most this often while the days go by (panelSoon)
let panelAt = 0, panelTimer = null;
const MAP_MS = 100;            // and the map (mapSoon)
let mapAt = 0, mapTimer = null;
const press = pressGuard((fn) => setTimeout(fn, 0));    // a hand pressing in the panel: the days do not rebuild it under it
let war = null;            // what the war banner shows: { attackers, against, allies }, or null when it is closed
let askLater = false;      // the research banner put off until the next tech is done
let asked = "";            // what the research banner shows now, so it is redrawn only when that changes
let scoreKey = "settlements", scored = "";   // the scoreboard's tab, and what it shows now (redrawn only when that changes)      // a pointer is down in the panel: it is not rebuilt under it, or the click would be lost
let plan = null;           // { army, to, path, days }
let splitOpen = false;
let owners = "";             // who owned what when the lands were last coloured

// ---------- start ----------
// The days come as changes to the day before, so none may be missed: the listeners are there before the join, and what comes
// while the page is loading (or joining again after a reconnect) waits, then only what is newer than the view is applied.
let loading = true;
const early = [];
// a country's own part of the day: what changed of it, and the events only it may see (research, its questions...)
function onPrivate(m) {
    if (m.changes) applyPrivate(state, me, m.changes);
    if (m.events?.length) news(m.events);
    renderTop();
}
socket.on("tick", (m) => (loading ? early.push(["tick", m]) : onTick(m)));
socket.on("private", (m) => (loading ? early.push(["private", m]) : onPrivate(m)));
function caughtUp() {
    const from = state.day;
    for (const [kind, m] of early.splice(0)) if (m.day > from) (kind === "tick" ? onTick : onPrivate)(m);
    loading = false;
}

async function start() {
    // who we are is asked alongside the join, and the scenario's data alongside its map: one round trip each, not five in a row
    const whoAmI = fetch("/api/me").then((r) => r.json());
    loadFlairs();                                            // (the flairs by people's names, alongside: flair.js)
    const joined = await ask(watching ? "watch" : "join", { gameId });
    // (said over the map, where the player looks — not only in the panel — with the way back to the lobby)
    if (!joined.ok) {
        $("panel").textContent = `Cannot open this game: ${joined.error}`;
        $("map").replaceChildren(make("div", { class: "map-closed" }, make("p", {}, `Cannot open this game: ${joined.error}.`), make("p", {}, make("a", { href: "/" }, "Back to the lobby"))));
        return;
    }
    ({ paused, tickMs, multi, seats } = joined);
    speed = joined.speed ?? 1;
    me = joined.me ?? null;
    consents = joined.consents ?? [];
    if (!me) {
        // a watcher: the Map and Events tabs, no clock to stop, no orders
        for (const b of document.querySelectorAll("#tabs button")) b.hidden = !["selection", "events"].includes(b.dataset.tab);
        document.title = "LorConquest — watching";
    }
    setupEnds = joined.setup ? performance.now() + joined.setup : 0;
    hold = joined.hold ?? null;
    holdAt = performance.now();
    state = joined.view;
    let who;
    [who, scenario, map] = await Promise.all([whoAmI, fetch(`/scenario/${joined.scenario}/scenario.json`).then((r) => r.json()),
        createMapView($("map"), `/scenario/${joined.scenario}/map.svg`, onPick, () => select(null))]);
    await loadFlairs();                                      // (asked for above: in by now, or nearly)
    myUserId = who.id;
    myName = who.username;
    game = new Game(buildMap(scenario), state);
    legs = buildLegs(scenario);
    $("zoom-in").addEventListener("click", () => map.zoom(1 / 1.4));
    $("zoom-out").addEventListener("click", () => map.zoom(1.4));
    $("snapshot").addEventListener("click", snapshot);
    $("notice-settings").addEventListener("click", noticeMenu);
    $("progress").addEventListener("click", progressMenu);
    // the Rules page (rules.js), open at this game's scenario, in a tab of its own so the game goes on
    $("rules").addEventListener("click", () => window.open(`/rules.html#scenario-${encodeURIComponent(joined.scenario)}`, "_blank", "noopener"));
    drawHelp();
    $("keys").addEventListener("click", () => { $("help").hidden = false; });
    $("help-close").addEventListener("click", () => { $("help").hidden = true; });
    $("date-close").addEventListener("click", closeDate);
    $("date-card").addEventListener("click", (e) => { if (e.target === $("date-card")) closeDate(); });         // a click on the map around the card
    window.addEventListener("storage", (e) => {                                                     // changed in another tab
        if (e.key === null || e.key === "lorconquest.notices") prefs = loadNotices();
        if (e.key === null || e.key === "lorconquest.march") marchClick = loadMarch();
        if (e.key === null || e.key === "lorconquest.wrap") map.setWrap?.(loadWrap());
        if (e.key === null || e.key === "lorconquest.music") music.set(musicPrefs = loadMusic());
    });
    // the music stops with the page out of sight, and starts at a click or key where the browser allows no sound before one
    document.addEventListener("visibilitychange", () => music.hide(document.hidden));
    for (const type of ["pointerup", "keydown"]) document.addEventListener(type, () => music.gesture());
    $("pause").addEventListener("click", togglePause);
    $("pause").hidden = $("pb-pause").hidden = !me;
    $("pb-pause").addEventListener("click", togglePause);
    // the speed, alone: a button for each in the status block, one going round them on a phone's bar
    $("speeds").replaceChildren(...SPEEDS.map((s) => make("button", { "data-speed": String(s), title: `${speedName(s)} speed`, onclick: () => setSpeed(s) }, speedName(s))));
    $("speeds").hidden = $("pb-speed").hidden = multi || !me;
    $("progress").hidden = multi || !me;                // (achievements so far: a game of one's own only)
    $("pb-speed").addEventListener("click", () => setSpeed(speedAfter(speed, "cycle")));
    if (multi || !me) startPeople(joined);
    for (const b of document.querySelectorAll("#tabs button")) b.addEventListener("click", () => { setSheet(sheetAfter(sheet, "tab")); setTab(b.dataset.tab); });
    sheetGestures();
    // on a phone the scores start folded: the map has little room to spare
    if (matchMedia("(max-width: 700px), (max-height: 500px)").matches) { $("scoreboard").classList.add("folded"); $("sb-fold").textContent = "+"; }
    // a click is a press and a release on the same element: a panel rebuilt between them (ten times a second while numbers in
    // it change) would swallow it, so it waits until the click is done
    // what a click in the panel asks to redraw (the Split… form, a route's Cancel) is redrawn at once; the days' rebuilds wait
    // for a press to end (mirror.js, pressGuard)
    $("panel").addEventListener("pointerdown", () => press.down());
    $("panel").addEventListener("click", () => press.click(), true);
    for (const ev of ["pointerup", "pointercancel"]) window.addEventListener(ev, () => press.up());
    document.addEventListener("keydown", onKey);
    socket.on("paused", (m) => { paused = m.paused; if (!paused) setupEnds = 0; renderTop(); });
    socket.on("speed", (m) => { speed = m.speed; renderTop(); });
    socket.on("hold", (h) => { hold = h; holdAt = performance.now(); renderTop(); renderHold(); });
    socket.on("consents", (list) => { consents = list; renderPanel(true); });
    socket.on("over", (m) => {
        state.winner = m.winner;
        paused = true;
        renderAll(true);
        showEnd(m);
    });
    $("end-close").addEventListener("click", () => { $("end").hidden = true; });
    $("war-close").addEventListener("click", closeWar);
    $("ask-later").addEventListener("click", () => { askLater = true; renderAsk(); });
    for (const b of document.querySelectorAll(".sb-tabs button")) b.addEventListener("click", () => { scoreKey = b.dataset.score; renderScores(); });
    // where the end is scored (victory.js), the score's tab, and the scoreboard opens on it
    if (victoryOf(game)?.score) { $("sb-score").hidden = false; scoreKey = "score"; }
    $("sb-fold").addEventListener("click", () => {
        const folded = $("scoreboard").classList.toggle("folded");
        $("sb-fold").textContent = folded ? "+" : "–";
    });
    $("ask-tab").addEventListener("click", () => setTab("research"));
    $("war-diplomacy").addEventListener("click", () => { ui.target = war?.attackers[0] ?? ui.target; closeWar(); setTab("diplomacy"); });
    $("results").addEventListener("click", () => { $("end").hidden = false; });
    socket.on("failed", (m) => notice(`The game stopped: ${m.error}`));
    socket.on("disconnect", () => notice("Lost the connection to the server; trying again…"));
    // a reconnect joins again: in a game with others the country is ours at once; the page catches up from the view
    socket.on("connect", () => {
        if (!state) return;
        loading = true;
        ask(watching ? "watch" : "join", { gameId }).then((j) => {
            if (!j.ok) { loading = false; early.length = 0; notice(j.error, "system", 600000); return; }
            const before = state.day;
            state = Object.assign(state, j.view);
            for (const d of datesPassed(scenario, before, state.day)) showDate(d.key);       // a great date passed while away
            paused = j.paused;
            speed = j.speed ?? 1;
            seats = j.seats;
            setupEnds = j.setup ? performance.now() + j.setup : 0;
            hold = j.hold ?? null;
            holdAt = performance.now();
            prune();
            caughtUp();
            renderAll();
        });
    });
    caughtUp();
    renderAll();
    requestAnimationFrame(frame);
    // a game that ended while the page was away: its end screen (the server keeps only who won, or "defeat")
    if (joined.over) {
        const winner = joined.over === "defeat" ? null : joined.over, target = victoryOf(game)?.settlements;
        showEnd({ day: state.day, winner, defeated: !winner, why: winner && scores(state)[winner]?.settlements >= target ? "reached" : "end" });
    }
}

// the people who rule a country, by name: one, or two and more after a union (RULES.md §10)
const rulersOf = (code) => seats.filter((s) => s.country === code).map((s) => withFlair(s.username)).join(" & ");

function onTick(m) {
    // our country made part of another by a union: the page joins again, as the country we now rule with its own person
    if (me && m.events.some((e) => e.type === "union" && e.with === me)) { location.reload(); return; }
    // we left our country to lead its rebels, or what an event made of it (RULES.md §11, Leading a revolt): the page joins again as it
    if (me && m.events.some((e) => e.type === "led" && e.from === me)) { location.reload(); return; }
    const before = state.day;
    applyChanges(state, m.changes);
    lastTick = performance.now();
    for (const d of datesPassed(scenario, before, state.day)) showDate(d.key);
    if (m.events.some((e) => e.type === "battle")) battleSigns(m.events);
    news(m.events);
    onwards(m.events);
    // a war declared on us: the banner, and anyone joining it since is added to it
    const alert = warAlert(m.events, me, war ?? undefined);
    if (alert) showWar(alert);
    // a protectorate's war, or the overlord's: one to join, as a call to arms pops up; or it joining ours, as an ally does
    for (const p of protectorateNews(m.events, state, me)) {
        const ally = `${p.ours ? "your protectorate" : "your overlord"} ${country(p.ally).name}`, enemy = country(p.enemy)?.name ?? p.enemy;
        if (p.what === "joined") notice(`${ally[0].toUpperCase()}${ally.slice(1)} joins your war against ${enemy}.`, "diplomacy");
        else notice(`${ally[0].toUpperCase()}${ally.slice(1)} is at war with ${enemy}: you may join it on its side (the Diplomacy tab, ${country(p.ally).name}).`, "questions");
    }
    prune();
    renderTop();
    mapSoon();
    panelSoon();
}

// the open tab while the days go by: rebuilt at most every PANEL_MS, and once after the last day — a world map's Diplomacy tab takes
// some 20 ms to build, and at 4× a day comes every 25 ms. What a click does is drawn at once (renderAll).
function panelSoon() {
    if (panelTimer) return;
    panelTimer = setTimeout(() => { panelTimer = null; renderPanel(); }, Math.max(0, PANEL_MS - (performance.now() - panelAt)));
}
// the map likewise, at most every MAP_MS — every day at 1×, every fourth at 4× (some 600 armies worked out each time on a world map);
// the armies on the road glide between (frame)
function mapSoon() {
    if (mapTimer) return;
    mapTimer = setTimeout(() => { mapTimer = null; renderMap(); }, Math.max(0, MAP_MS - (performance.now() - mapAt)));
}

// the day's events into the feed, and the ones that matter to the player as a toast
function news(events) {
    for (const e of events) {
        const who = eventCountries(e);
        // the player's news and their enemies'; a watcher's, the news of the people's countries
        // and news for everyone: the open ocean opening (notices.js, "world")
        if (e.everyone || (me ? who.includes(me) || who.some((c) => enemies().includes(c)) : who.some((c) => seats.some((s) => s.country === c)))) feed(e);
        if (who.includes(me) && e.type === "tech") askLater = false;    // a tech done: a new one to choose, the banner again
        // a notice over the map, if it is of a kind the player has on (notices.js); the Events tab has it anyway
        const kind = kindOf(e, me, who, state);
        // a gun researched arms nobody: the notice says how many still carry older weapons
        const old = kind && e.type === "tech" && e.country === me ? outdatedMen(state, me, e.tech) : 0;
        if (kind && e.type !== "oceanOpen") notice(inMapCodes(describeEvent(game.map, e, state), state, scenario) + (old ? ` — ${formatNumber(old)} of your men still carry older weapons: Modernise in an army's panel` : ""), kind);
    }
}

// a selection or a planned route whose army, fleet or country is gone (fallen, merged, an uprising over) is let go
function prune() {
    if (sel?.kind === "army" && !state.armies[sel.id]) { sel = null; plan = null; }
    if (sel?.kind === "fleet" && !state.fleets[sel.id]) sel = null;
    if (sel?.kind === "country" && !state.countries[sel.code]) sel = null;
    if (plan && !state.armies[plan.army]) plan = null;
}

// a picture of the whole map as it stands, 1080 pixels tall (mapcanvas.js)
let painter = null;
function snapshot() {
    painter ??= createMapCanvas($("map").querySelector("svg"), scenario);
    const canvas = canvasFor(painter, 1080);
    painter.draw(canvas.getContext("2d"), frameOf(state, scores(state)), { title: me ? `${country(me).name} · game ${gameId}` : `Game ${gameId}` });
    canvas.toBlob((blob) => download(blob, `lorconquest-${gameId}-${formatDateFile(state.day)}.png`), "image/png");
}
const formatDateFile = (day) => longDate(day).replace(/\s+/g, "-");

// ---------- the panel as a sheet, on a phone held upright ----------
// (game.css, body[data-sheet]; mirror.js, sheetAfter). Elsewhere the stylesheet ignores it. A tap on the handle steps it up and
// round; a swipe on it, up or down, one step.
let sheet = "collapsed";
function setSheet(next) {
    sheet = next;
    document.body.dataset.sheet = next;
}
function sheetGestures() {
    setSheet(sheet);
    const handle = $("phone-bar");
    // collapsed, the sheet shows the bar and the tabs whole: their height, measured whenever it changes
    const fit = () => {
        const h = handle.offsetHeight + $("tabs").offsetHeight;
        if (h > 0) document.body.style.setProperty("--sheet-min", `${Math.ceil(h) + 2}px`);
    };
    new ResizeObserver(fit).observe(handle);
    new ResizeObserver(fit).observe($("tabs"));
    fit();
    let from = null;
    handle.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;             // the pause and speed buttons are buttons, not the handle
        from = e.clientY;
        handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointerup", (e) => {
        if (from === null) return;
        const dy = e.clientY - from;
        from = null;
        setSheet(sheetAfter(sheet, dy < -24 ? "up" : dy > 24 ? "down" : "tap"));
    });
    handle.addEventListener("pointercancel", () => { from = null; });
}

// ---------- helpers ----------
const country = (code) => state.countries[code];
const colourOf = (code) => countryColour(state, scenario, code);
const ownerOfLand = (id) => state.settlements[id]?.owner;
const atWar = (a, b) => state.wars.includes(a < b ? `${a}|${b}` : `${b}|${a}`);
const enemies = () => Object.keys(state.countries).filter((c) => atWar(me, c));
const armiesAt = (key) => Object.values(state.armies).filter((a) => a.at === key);
const name = (key) => placeName(game.map, key, state);          // a town by its holder's name (SCENARIO.md, Names)
const destinationOf = (a) => (a.path.length ? a.path[a.path.length - 1] : a.march?.to);
const displayDay = () => (paused ? state.day : state.day + Math.min(1, (performance.now() - lastTick) * speed / tickMs));
const swatch = (code) => make("span", { class: "swatch", style: `background:${colourOf(code)}` });

async function send(cmd, { goal = false, planned = false } = {}) {
    // an order to a fleet from the player (its panel, a click) ends the way a click had it going (fleetGoals); one sent to go
    // on with that way keeps it. So with an army and the march planned for it (premoves).
    if (cmd.fleet !== undefined && !goal) fleetGoals.delete(cmd.fleet);
    if (cmd.army !== undefined && !planned) premoves.delete(cmd.army);
    const r = await ask("command", { cmd });
    if (!r.ok) notice(r.error, "refused");
    else if (r.waiting) notice(`Waiting for ${r.waiting.join(" and ")} to agree: in a union every ruler must.`, "system");
    // a war declared: the marches planned for it go at once, in the same tick as the declaration
    else if (cmd.type === "declareWar") sendPremoves((p) => p.target === cmd.target);
    return r;
}

// marches planned before a war (mirror.js, routeAsAtWar): an army ordered to a town of a country we are at peace with — land
// closed to it — keeps the march here (army id -> { to, storm, target, path, days }), drawn dashed on the map, and sends it when
// the war with that country breaks out: declared by us (send), on us, or by an ally's call (onwards). Kept while the page is open.
const premoves = new Map();
function sendPremoves(which) {
    for (const [id, p] of [...premoves]) {
        if (!which(p, id)) continue;
        premoves.delete(id);
        const a = state.armies[id];
        if (a && a.owner === me && !a.retreating) send({ type: "move", army: id, to: p.to, storm: p.storm }, { planned: true });
    }
    renderAll();
}

// fleets by a click (mirror.js, fleetOrder): with a fleet of ours selected, a click on the sea sails it there, one on a port of
// ours takes it in, one on an enemy's in its zone blockades it. A fleet sails one zone at a time: where a click sends it further,
// the rest of the way is kept here (fleet id -> the target clicked) and its next order given as it arrives in each zone.
const fleetGoals = new Map();
async function orderFleet(f, target) {
    const o = fleetOrder(state, game.map.zones, game.map.nodes, me, f, target);
    if (o.error) { notice(o.error, "refused"); return; }
    if (o.cmd) await dispatch(o.cmd);
    if (o.goal) fleetGoals.set(f.id, o.goal);
    else fleetGoals.delete(f.id);
    renderAll();
}
function onwards(events) {
    for (const [id] of [...premoves]) if (!state.armies[id] || state.armies[id].owner !== me) premoves.delete(id);
    const due = new Set(premovesDue(premoves, state, me).map((p) => p.army));
    if (due.size) sendPremoves((p, id) => due.has(id));
    for (const e of events) {
        if (e.type !== "fleetArrives" || e.owner !== me || !fleetGoals.has(e.fleet)) continue;
        const f = state.fleets[e.fleet], goal = fleetGoals.get(e.fleet);
        if (!f) { fleetGoals.delete(e.fleet); continue; }
        const o = fleetOrder(state, game.map.zones, game.map.nodes, me, f, goal);
        if (!o.goal) fleetGoals.delete(e.fleet);
        if (o.error) { notice(`Fleet ${f.id}: ${o.error}`, "refused"); continue; }
        if (o.cmd) send(o.cmd, { goal: true });
    }
}

// ---------- clicks and keys ----------
// is the army or fleet clicked one of the open stack's (mapdraw.js: its key is where it lies and whose it is)
function inOpenStack(hit) {
    const closed = { ...markerOptions(), open: null, selected: null };          // every stack as it is when shut
    const all = hit.kind === "army" ? drawArmies(state, game.map.nodes, legs, displayDay(), colourOf, closed)
        : drawFleets(state, game.map.nodes, game.map.zones, displayDay(), colourOf, closed);
    return all.some((m) => m.stack === openStack && m.ids.includes(hit.id));
}

function onPick(hit) {
    const mine = sel?.kind === "army" && state.armies[sel.id]?.owner === me && !state.armies[sel.id].retreating ? state.armies[sel.id] : null;
    // a stack of a country's armies or fleets in one place opens at a click into its column, to pick one; any other click closes it
    if ((hit.kind === "army" || hit.kind === "fleet") && hit.stack) { openStack = hit.stack; renderMap(); return; }
    if (openStack && !((hit.kind === "army" || hit.kind === "fleet") && inOpenStack(hit))) openStack = null;
    if (isSelected(sel, hit)) { select(null); return; }                  // a second click on it lets go
    if (hit.kind === "army") { select({ kind: "army", id: hit.id }); return; }
    if (hit.kind === "fleet") { select({ kind: "fleet", id: hit.id }); return; }
    const fleet = sel?.kind === "fleet" && state.fleets[sel.id]?.owner === me ? state.fleets[sel.id] : null;
    if (fleet && hit.kind === "sea") {
        const zone = seaZoneAt(scenario, hit.x, hit.y);
        if (zone) { orderFleet(fleet, { zone }); return; }
    }
    if (fleet && hit.kind === "place" && game.map.nodes.get(hit.key)?.port) { orderFleet(fleet, { port: Number(hit.key) }); return; }
    if (hit.kind === "sea") { select(null); return; }
    if (mine) { planMove(mine, hit.key); return; }
    if (hit.kind === "place") select({ kind: "place", key: hit.key });
    else if (!ownerOfLand(hit.key)) select({ kind: "place", key: hit.key });          // an empty colony site: its panel
    else select({ kind: "country", code: ownerOfLand(hit.key) });
}

// what is selected opens the tab that deals with it (mirror.js, tabForSelection); a country's land picks it in Diplomacy
function select(s) {
    if (s) setSheet(sheetAfter(sheet, "select"));          // on a phone: the sheet up far enough to show what was picked
    sel = s;
    plan = null;
    splitOpen = false;
    const place = s?.kind === "place" ? game.map.nodes.get(s.key) : null;
    const owner = place ? state.settlements[place.land]?.owner : null;
    let next = tabForSelection(s, me, { place, owner, rebel: s?.kind === "country" && Boolean(country(s.code)?.rebel) });
    if (!me && next) next = "selection";                       // a watcher has the Map tab only
    if (next) tab = next;
    if (next === "diplomacy") ui.target = s.code;
    renderAll(true);
}

function setTab(t) {
    tab = t;
    if (t === "events") { unseen = 0; renderEventsTab(); }
    renderAll(true);
}

function planMove(army, to) {
    if (army.at === to) { plan = null; renderAll(); return; }
    const found = routeFor(game, army, to);
    if (!found) {
        // the land of a country we are at peace with: a march planned for the war, if there would be a way then
        const target = state.settlements[game.map.nodes.get(to)?.land]?.owner;
        const then = target && target !== me && !country(target)?.rebel && !atWar(me, target) ? routeAsAtWar(game, army, to, target, routeFor) : null;
        if (then) { plan = { army: army.id, to, path: then.path, days: then.days, premove: target }; renderAll(); return; }
        plan = null;
        // a country we are at peace with and could not reach even at war (over the sea, say): its Diplomacy, to open the way
        if (target && target !== me && !country(target)?.rebel && !atWar(me, target)) {
            notice(`Your army may not enter ${country(target).name}'s land: declare war, or ask it for military access.`, "refused");
            ui.target = target; setTab("diplomacy"); return;
        }
        notice(`No way to ${name(to)} through land your army may enter.`, "refused"); renderAll(); return;
    }
    plan = { army: army.id, to, path: found.path, days: found.days };
    // what the player chose a click to do (notices.js, marchFor): show the route and ask, or march — and storm — at once
    const node = game.map.nodes.get(to), enemyTown = node.kind === "settlement" && atWar(me, state.settlements[node.id].owner);
    const go = marchFor(marchClick, enemyTown);
    if (go !== "ask") { march(go.storm); return; }
    renderAll();
}

async function march(storm) {
    if (!plan) return;
    const p = plan;
    plan = null;
    await dispatch({ type: "move", army: p.army, to: p.to, storm });
}

// an order that sends the selected army or fleet on its way (a march, a storm, a sortie, a fleet sailing, patrolling,
// blockading): accepted, the selection is let go, so the next click starts afresh; refused, it stays to try again
async function dispatch(cmd) {
    const r = await send(cmd);
    if (r.ok) select(null);
    else renderAll();
    return r;
}

// alone, at once; with other people, a request the others vote on, or continuing a pause they hold (RULES.md §1)
async function togglePause() {
    if (!me || pauseButton({ multi, paused, hold, over: state.winner }).disabled) return;      // a watcher has no clock to stop
    const r = await ask("pause", { paused: multi ? !hold?.by : !paused });
    if (!r.ok) notice(r.error);
}

function setSpeed(s) {
    if (multi || !me || s === speed) return;          // with other people the game runs at one speed
    ask("speed", { speed: s });
}

// the keys (mirror.js, hotkey, HOTKEYS — the ? card shows them): none while typing in a box, none with Ctrl, Alt or ⌘
function onKey(e) {
    if (e.target.closest("input, textarea, select")) return;
    const action = hotkey(e);
    if (!action) return;
    // a button in focus answers Space and Enter itself (a click): the keys leave it to
    if ((action === "pause" || action.startsWith("march")) && e.target.closest("button, a")) return;
    const mine = sel?.kind === "army" && state.armies[sel.id]?.owner === me ? state.armies[sel.id] : null;
    const [name, arg] = action.split(":");
    const done = () => e.preventDefault();
    switch (name) {
        case "escape":
            if (!$("help").hidden) $("help").hidden = true;                      // the cards, the menu, the end screen, then the map
            else if (!$("date-card").hidden) { dateQueue = []; $("date-card").hidden = true; }
            else if (!$("notice-menu").hidden) $("notice-menu").hidden = true;
            else if (!$("end").hidden) $("end").hidden = true;
            else if (plan) { plan = null; renderAll(); }
            else select(null);
            return done();
        case "help": $("help").hidden = !$("help").hidden; return done();
        case "pause": if (!$("pause").hidden) togglePause(); return done();
        case "slower": case "faster": setSpeed(speedAfter(speed, name)); return done();
        case "tab": if (me || ["selection", "events"].includes(arg)) { setSheet(sheetAfter(sheet, "tab")); setTab(arg); } return done();
        case "zoomIn": map.zoom(1 / 1.4); return done();
        case "zoomOut": map.zoom(1.4); return done();
        case "pan": { const [dx, dy] = arg.split(",").map(Number); map.pan(dx, dy); return done(); }
        case "whole": map.whole(); return done();
        case "army": stepThrough("army", Number(arg)); return done();
        case "fleet": stepThrough("fleet", 1); return done();
        case "march": if (plan) march(false); return done();
        case "marchStorm": if (plan) march(true); return done();
        case "storm": if (mine) dispatch({ type: "storm", army: mine.id }); return done();
        case "sortie": if (mine) dispatch({ type: "sortie", army: mine.id }); return done();
        case "split": if (mine && mine.at) { splitOpen = !splitOpen; renderPanel(true); } return done();
        // the vassal selected on the map, integrated at once (the engine says why not, as the Diplomacy tab's button would)
        case "integrate": {
            const t = me ? integrateTarget(sel, state, game.map.nodes, me) : null;
            if (t) send({ type: "integrate", target: t });
            else if (me) notice("Select one of your vassals on the map — its land or a settlement — and press I to integrate it.", "refused");
            return done();
        }
        case "merge": {
            const into = mine?.at && armiesAt(mine.at).find((x) => x.owner === me && x.id !== mine.id && x.relief === mine.relief && !x.retreating);
            if (into) send({ type: "merge", army: mine.id, into: into.id });
            return done();
        }
        case "chat": if (!$("chat-toggle").hidden) $("chat-toggle").click(); return done();
        case "notices": noticeMenu(); return done();
        case "picture": snapshot(); return done();
    }
}

// Tab, A, F: your next army (or fleet) by number — the one before with Shift — selected, and the map brought to it
function stepThrough(kind, dir) {
    const list = Object.values(kind === "army" ? state.armies : state.fleets).filter((x) => x.owner === me).sort((a, b) => a.id - b.id);
    if (!list.length) return;
    const i = list.findIndex((x) => sel?.kind === kind && x.id === sel.id);
    const next = list[(i + dir + list.length) % list.length] ?? list[0];
    select({ kind, id: next.id });
    const at = kind === "army" ? armyPoint(next, displayDay(), legs, game.map.nodes)
        : next.port ? [game.map.nodes.get(String(next.port)).x, game.map.nodes.get(String(next.port)).y] : [game.map.zones.get(next.zone).label.x, game.map.zones.get(next.zone).label.y];
    map.centerOn(at[0], at[1]);
}

// the ? card: every key
function drawHelp() {
    $("help-rows").replaceChildren(...HOTKEYS.map(([keys, does]) => make("tr", {}, make("td", {}, make("kbd", {}, keys)), make("td", {}, does))));
}

// the context the panels in panels.js draw with
const ctx = {
    make, swatch, send, dispatch, redraw: () => renderAll(true), name: (key) => name(key), ui,
    planned: (t) => [...premoves.values()].filter((p) => p.target === t).length,          // marches planned for a war on `t`
    get state() { return state; }, get game() { return game; }, get me() { return me; }, get sel() { return sel; },
    // in a union: the other rulers of our country by name, and who has agreed to what (rooms.js, consent)
    get fellows() { return seats.filter((s) => s.country === me && s.username !== myName && s.state !== "quit" && s.state !== "out").map((s) => s.username); },
    agreed: (what) => consents.find((x) => x.what === what)?.yes ?? [],
    get myName() { return myName; },
};

// ---------- drawing ----------
function renderAll(force = false) {
    renderTop();
    renderMap();
    renderPanel(force);
}

function renderTop() {
    music.mood(moodOf(state, me));
    if (!me) $("me").textContent = "👁 Watching";
    else $("me").replaceChildren(swatch(me), ` ${country(me).name}`);
    $("date").textContent = longDate(state.day);
    const pb = pauseButton({ multi, paused, hold, over: state.winner });
    $("pause").textContent = pb.text;
    $("pause").disabled = pb.disabled;
    $("pause").classList.toggle("paused", paused);
    for (const b of $("speeds").children) { b.classList.toggle("on", Number(b.dataset.speed) === speed); b.disabled = Boolean(state.winner); }
    if (me && country(me).treasury !== undefined && !country(me).rebel) {          // (peasant rebels a person leads have no money)
        const e = economyOf(game, me);
        $("treasury").textContent = `Treasury ${formatNumber(country(me).treasury)} (${e.moneyPerYear >= 0 ? "+" : "−"}${formatNumber(Math.abs(e.moneyPerYear))} a year)`;
        $("treasury").classList.toggle("bad", country(me).treasury < 0);
    }
    for (const b of document.querySelectorAll("#tabs button")) b.classList.toggle("active", b.dataset.tab === tab);
    renderPhoneBar();
    renderAsk();
    renderScores();
}

// the live scores: the five ahead on the tab chosen, and the player after them if not among them (mirror.js, scoreboard)
function renderScores() {
    const alive = Object.keys(state.countries).filter((c) => !state.countries[c].rebel && (state.countries[c].out ?? null) === null);
    const power = scoreKey === "military" ? Object.fromEntries(alive.map((c) => [c, militaryPowerOf(state, c)])) : {};
    const rows = scoreboard({ table: scores(state), power, alive, me, key: scoreKey });
    const player = (c) => (multi ? rulersOf(c) || null : null);                                 // names only with other people
    const show = (r) => scoreText(scoreKey, r.value);
    // redrawn when a row changes: its value, or its name and colour — a country that proclaims a new state takes both
    const key = scoreKey + "|" + rows.map((r) => `${r.code}:${show(r)}:${country(r.code)?.name}:${colourOf(r.code)}`).join(",");
    if (key === scored) return;
    scored = key;
    for (const b of document.querySelectorAll(".sb-tabs button")) b.classList.toggle("on", b.dataset.score === scoreKey);
    $("sb-rows").replaceChildren(...rows.map((r, i) => make("li", { class: [r.you ? "you" : "", i === 5 ? "gap" : ""].join(" ").trim() },
        make("span", { class: "rank" }, String(r.rank)), swatch(r.code),
        make("span", { class: "who" }, `${country(r.code)?.name ?? r.code}${player(r.code) ? ` (${player(r.code)})` : ""}`),
        make("span", { class: "val" }, show(r)))));
    $("sb-note").textContent = scoreNote(scoreKey, { victory: victoryNote(victoryOf(game), state.holding, (c) => country(c)?.name ?? c, longDate), mine: me ? country(me)?.score : null, endYear: victoryOf(game)?.endYear });
}

// nothing being researched: a banner at the top offering the cheapest tech open now, until one is chosen or put off
function renderAsk() {
    const c = me ? country(me) : null;
    const tech = c?.techs && !c.target && !askLater && !state.winner ? cheapestOpenTech(techsOf(game, me), c.techs, (id) => techCost(game, id, me), dateOf(state.day).year) : null;
    const key = tech ? `${tech}|${Math.floor(c.r / 1000)}` : "";
    if (key === asked) return;
    asked = key;
    $("ask").hidden = !tech;
    if (!tech) return;
    const e = economyOf(game, me);
    $("ask-text").textContent = `Nothing is being researched: your ${money(c.r)} R in store and ${money(e.rPerYear)} a year are waiting.`;
    $("ask-research").textContent = `Research ${TECH_NAMES[tech]} · ${money(techCost(game, tech, me))} R`;
    // chosen: the copy knows it at once, before the private change that says so arrives, so the banner does not flicker back
    $("ask-research").onclick = async () => { const r = await send({ type: "research", tech }); if (r.ok) { country(me).target = tech; renderAsk(); } };
}

// ---------- a war declared on the player (mirror.js, warAlert) ----------
function showWar(w) {
    war = w;
    const names = (list) => list.flatMap((c, i) => [i ? (i === list.length - 1 ? " and " : ", ") : "", swatch(c), " ", country(c)?.name ?? c]);
    $("war-text").replaceChildren(
        make("div", {}, ...names(w.attackers), w.attackers.length > 1 ? " declare war on you." : " declares war on you."),
        ...(w.against.length ? [make("div", {}, "Joining them: ", ...names(w.against))] : []),
        ...(w.allies.length ? [make("div", {}, "On your side: ", ...names(w.allies))] : []));
    $("war").hidden = false;
}
function closeWar() { war = null; $("war").hidden = true; }

// ---------- the end: victory, defeat, game over (mirror.js, endScreen) ----------
// shown when the game is over, or when the player's country falls while the others play on; Look at the map hides it and
// Results brings it back
function showEnd(end) {
    const v = victoryOf(game) ?? {};
    const screen = endScreen({
        me, end, table: scores(state), target: v.settlements, endYear: v.endYear,
        names: Object.fromEntries(Object.values(state.countries).map((c) => [c.code, c.name])),
        players: Object.fromEntries(seats.map((s) => [s.country, rulersOf(s.country)])),
    });
    $("end").className = `end ${screen.kind}`;
    $("end-title").textContent = screen.title;
    $("end-subtitle").textContent = screen.subtitle;
    const cell = (text) => make("td", {}, text);
    const scored = screen.rows.some((r) => r.points !== undefined);
    $("end-score").hidden = !scored;
    $("end-rows").replaceChildren(...screen.rows.flatMap((r, i) => [
        ...(i === 10 ? [make("tr", { class: "gap" }, make("td", { colspan: scored ? "5" : "4" }, "…"))] : []),
        make("tr", { class: [r.you ? "you" : "", r.winner ? "winner" : ""].join(" ").trim() },
            cell(String(r.rank)), make("td", {}, swatch(r.code), ` ${r.name}${r.player ? ` (${r.player})` : ""}`), cell(Number.isInteger(r.settlements) ? String(r.settlements) : r.settlements.toFixed(1)), cell(formatNumber(r.pop)), ...(scored ? [cell(r.points.toFixed(1))] : [])),
    ]));
    // a game over can be watched again; one still going (a country fallen while the others play) cannot yet
    $("end-replay").hidden = !screen.final;
    $("end-replay").href = `/replay.html?id=${gameId}`;
    $("end-close").textContent = screen.final ? "Look at the map" : "Keep watching";
    $("results").hidden = false;
    $("end").hidden = false;
}

// ---------- other people: who is here, the setup minute, chat, leaving ----------
function startPeople(joined) {
    socket.on("presence", (p) => {
        if (p.country === me && p.state === "out" && !state.winner) showEnd({ out: true });
        seats = seats.filter((s) => s.username !== p.username).concat(p);              // by person: a union puts two on one country
        renderPeople();
    });
    renderPeople();
    setInterval(() => { renderSetup(); renderHold(); }, 250);
    if (!me) return;                                  // a watcher sees who plays, but has no seat to leave and no chat
    $("quit").hidden = false;
    $("chat-toggle").hidden = false;
    $("quit").addEventListener("click", async () => {
        if (!confirm("Leave this game? The computer will play your country for good and you cannot come back.")) return;
        const r = await ask("quit", {});
        if (r.ok) location.href = "/"; else notice(r.error);
    });
    $("chat-toggle").addEventListener("click", () => {
        $("chat").hidden = !$("chat").hidden;
        unread = 0;
        renderChatToggle();
        if (!$("chat").hidden) $("chat-text").focus();
    });
    for (const m of joined.chat ?? []) chatLine(m, false);
    socket.on("chat", (m) => chatLine(m, true));
    $("chat-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = $("chat-text").value;
        if (!text.trim()) return;
        const r = await ask("chat", { text });
        if (r.ok) $("chat-text").value = ""; else notice(r.error);
    });
}

function chatLine(m, live) {
    const from = seats.find((s) => s.username === m.username)?.country;
    $("chat-log").append(make("li", {}, make("b", {}, from ? swatch(from) : "", " " + m.username, flairBadge(m.username), ": "), m.text));
    while ($("chat-log").children.length > 200) $("chat-log").firstChild.remove();
    $("chat-log").scrollTop = $("chat-log").scrollHeight;
    if (live && $("chat").hidden && m.userId !== myUserId) { unread++; renderChatToggle(); }
}

const renderChatToggle = () => { $("chat-toggle").textContent = unread ? "Chat (" + unread + ")" : "Chat"; };

function renderPeople() {
    $("people").replaceChildren(...seats.filter((s) => s.username !== myName).map((s) => make("span", { class: "person " + s.state, title: presenceText(s.state) }, swatch(s.country), " " + s.username, flairBadge(s.username))));
}

function renderSetup() {
    const left = setupEnds - performance.now();
    $("setup").hidden = !(multi && setupEnds && left > 0);
    if (!$("setup").hidden) $("setup").textContent = "The clock starts in " + formatCountdown(left) + ": look around and give your first orders";
    if (!$("setup").hidden) $("pb-date").textContent = `⏳ ${formatCountdown(left)}`;
}

// a pause asked for, held or ending, under the clock — with Yes and No for one who has yet to answer
function renderHold() {
    const line = holdLine(hold, me ? myName : null, performance.now() - holdAt);             // a watcher sees it, and has no vote
    $("hold").hidden = !line;
    if (!line) return;
    if ($("hold").dataset.text === line.text + line.vote) return;                 // (redrawn four times a second: buttons kept)
    $("hold").dataset.text = line.text + line.vote;
    const answer = (yes) => async () => { const r = await ask("pauseVote", { yes }); if (!r.ok) notice(r.error); };
    $("hold").replaceChildren(line.text, ...(line.vote ? [" ", make("button", { onclick: answer(true) }, "Yes"), " ", make("button", { onclick: answer(false) }, "No")] : []));
}

// a phone's slim bar (game.css): play, the country's colour and code (or 👁 for a watcher), the date short, the treasury short
function renderPhoneBar() {
    const pb = pauseButton({ multi, paused, hold, over: state.winner });
    $("pb-pause").textContent = pb.short;
    $("pb-pause").disabled = pb.disabled;
    $("pb-pause").classList.toggle("paused", paused);
    $("pb-speed").textContent = speedName(speed);
    $("pb-speed").disabled = Boolean(state.winner);
    if (me) $("pb-who").replaceChildren(swatch(me), ` ${mapCode(state, scenario, me)}`); else $("pb-who").textContent = "👁";
    $("pb-who").title = me ? country(me).name : "Watching";
    if ($("setup").hidden) $("pb-date").textContent = shortDate(longDate(state.day));      // (the setup minute's countdown: renderSetup)
    const t = me && !country(me).rebel ? country(me).treasury : undefined;
    $("pb-money").textContent = t === undefined ? "" : `💰 ${shortMoney(t)}`;
    $("pb-money").classList.toggle("bad", t !== undefined && t < 0);
    // and what a year brings, or takes
    const year = t === undefined ? null : economyOf(game, me).moneyPerYear;
    $("pb-year").textContent = year === null ? "" : `${year >= 0 ? "+" : ""}${shortMoney(year)}`;
    $("pb-year").classList.toggle("bad", year !== null && year < 0);
    $("pb-year").classList.toggle("good", year !== null && year > 0);
}

// the open stack: one clicked to show its armies or fleets one by one (mapdraw.js)
let openStack = null;
const markerOptions = () => ({ me, selected: sel, open: openStack });

let empireShown = false;
function renderMap() {
    mapAt = performance.now();
    // the lands by owner — or, while the Country tab's Faith asks, by their people's faith (mapdraw.js, faithFill)
    const now = ui.faith ? `faith|${faithsKey(state)}` : ownersKey(state);
    if (now !== owners) {
        owners = now;
        if (ui.faith) map.colourLands(faithOfLand(state), faithFill);
        else map.colourLands(ownerOfLand, landFill(state, colourOf));
        map.setLabels(countryLabels(state, scenario));
    }
    if (ui.empire !== empireShown) { empireShown = ui.empire; map.markLands(ui.empire ? new Set(scenario.settlements.filter((x) => x.hre).map((x) => String(x.id))) : null); }   // the Diplomacy tab's "Show on the map"
    paintMap(map, state, game.map.nodes, game.map.zones, legs, displayDay(), colourOf, { ...markerOptions(), engineMap: game.map });
    const a = plan && state.armies[plan.army];
    map.setRoute(a ? routeLine(a, plan.path, displayDay(), legs, game.map.nodes) : null);
    map.setPremoves([...premoves].filter(([id]) => state.armies[id]).map(([id, p]) => routeLine(state.armies[id], p.path, displayDay(), legs, game.map.nodes)));
}

// a sign over the map where each of the day's battles was fought (mirror.js, addBattleSigns): the player's own and their friends' — allies,
// subjects, overlord — at full size, everyone's for a watcher; and the signs gone by taken away
let battles = [];
function battleSigns(events) {
    battles = addBattleSigns(battles, events, performance.now(), { nodes: game.map.nodes, zones: game.map.zones, legs, colourOf,
        mine: (e) => !me || [...e.a.countries, ...e.b.countries].some((c) => friendly(state, me, c)), max: isPhone() ? BATTLE_MAX_PHONE : BATTLE_MAX });
    map.setBattles(battles);
}

// marching armies glide between ticks; battle signs whose moment is over go, paused or not
function frame() {
    if (battles.some((b) => performance.now() - b.born >= BATTLE_MS)) battleSigns([]);
    if (state && !paused) {
        // only the armies on the road, where mapdraw.js's armyMarkers puts one: not every army's marker worked out 60 times a second
        const day = displayDay();
        for (const a of Object.values(state.armies)) {
            if (!a.march || a.at) continue;
            const [x, y] = armyPoint(a, day, legs, game.map.nodes);
            map.moveArmy(a.id, x, y - 12);
        }
        for (const m of drawFleets(state, game.map.nodes, game.map.zones, displayDay(), colourOf, markerOptions())) if (state.fleets[m.id]?.moving) map.moveFleet(m.id, m.x, m.y);
    }
    requestAnimationFrame(frame);
}

function renderPanel(force = false) {
    panelAt = performance.now();
    const panel = $("panel");
    // the Events tab shows the event list (kept by feed) where the panel was
    $("events").hidden = tab !== "events";
    panel.hidden = tab === "events";
    if (tab === "events") return;
    let nodes;
    // peasants a person leads (RULES.md §11, Leading a revolt): no shop, no research, no envoys — the Country tab says what they are
    if (me && country(me)?.rebel && ["shop", "research", "diplomacy"].includes(tab)) nodes = [make("p", { class: "hint" }, "Peasant rebels buy nothing, research nothing and send no envoys: they march, besiege, storm, sally out, split and merge. The Country tab says where they stand.")];
    else if (tab === "country") nodes = countryTab(ctx);
    else if (tab === "shop") nodes = shopTab(ctx);
    else if (tab === "research") nodes = researchTab(ctx);
    else if (tab === "diplomacy") nodes = diplomacyTab(ctx);
    else if (!sel && !me) nodes = [make("p", { class: "hint" }, "You are watching this game: click an army, a fleet, a settlement or a country's land to see it. The Events tab has the news of the people playing.")];
    else if (!sel) nodes = [make("p", { class: "hint" }, "Click an army or fleet to select it; with an army selected, click where it should go. Click it again, right-click the map, press Escape or × to let go. Click a settlement or a country's land to see it. Space pauses. The tabs above run your country.")];
    else if (sel.kind === "army") nodes = armyPanel(state.armies[sel.id]);
    else if (sel.kind === "fleet") nodes = fleetPanel(ctx, state.fleets[sel.id]);
    else if (sel.kind === "place") nodes = placePanel(sel.key);
    else nodes = countryPanel(sel.code);
    // what is selected can be let go here too (as by Escape, a right-click on the map, or a second click on it)
    if (tab === "selection" && sel) nodes.unshift(make("button", { class: "close", title: "Deselect (Escape, or right-click the map)", "aria-label": "Deselect", onclick: () => select(null) }, "×"));
    // rebuilt only when it changed, and never under a hand that is typing or dragging in it
    const box = make("div", {}, ...nodes.filter((x) => x !== "" && x !== undefined));
    const html = box.innerHTML;
    if (!force && html === panelHtml) return;
    if (!force && press.pressed) return;
    const focus = document.activeElement;
    if (!force && panel.contains(focus) && focus.matches("input, select, textarea")) return;
    panelHtml = html;
    panel.replaceChildren(...box.childNodes);
}

function armyList(armies) {
    return make("ul", { class: "armies" }, ...armies.map((a) => make("li", {},
        make("button", { class: "link", onclick: () => select({ kind: "army", id: a.id }) }, swatch(a.owner), ` army ${a.id}: ${formatNumber(menOf(a))} men${a.relief ? " (outside the walls)" : ""}`))));
}

function armyPanel(a) {
    const out = [make("h2", {}, swatch(a.owner), ` Army ${a.id} · ${country(a.owner).name}`)];
    const kinds = WEAPONS.filter((w) => a.men[w]).map((w) => `${formatNumber(a.men[w])} ${WEAPON_NAMES[w]}`);
    if (a.cannons) kinds.push(`${a.cannons} cannons`);
    if (a.crew) kinds.push(`${formatNumber(a.crew)} crew`);
    if (a.mercs) kinds.push(`(${formatNumber(a.mercs)} mercenaries)`);
    out.push(make("p", { class: "men" }, kinds.join(" · ") || "nobody"));
    // where it is — and for your own army resting in your own settlement (its marker sits on the town, so a click on the town
    // often lands on it) the town's people, with its own panel a click away; not while a march is being planned, nor for others'
    const node = a.at ? game.map.nodes.get(a.at) : null, town = node?.kind === "settlement" ? state.settlements[node.id] : null;
    const home = town && a.owner === me && town.owner === me && !town.siege && !(plan && plan.army === a.id);
    out.push(home ? make("p", { class: "town" }, `At ${name(a.at)}: ${formatNumber(town.pop)} people${town.cores.includes(me) ? "" : ", not core"}${town.walls ? ", walls" : ""}. `,
        make("button", { class: "link", onclick: () => select({ kind: "place", key: a.at }) }, "Settlement…")) : make("p", {}, armyStatus(a)));
    if (a.owner !== me) return out;
    if (plan && plan.army === a.id && plan.premove) {
        // a march into a country we are at peace with: planned, to go when the war with it breaks out
        const node = game.map.nodes.get(plan.to), town = node.kind === "settlement";
        // kept, and that country's Diplomacy opened: its war button sends the march with the declaration
        const keep = (storm) => { const target = plan.premove; premoves.set(a.id, { to: plan.to, storm, target, path: plan.path, days: plan.days }); plan = null; ui.target = target; setTab("diplomacy"); };
        out.push(make("div", { class: "plan" },
            make("p", {}, `To ${name(plan.to)}, in ${country(plan.premove).name}'s land, closed while you are at peace: ${Math.ceil(plan.days)} days once at war. Planned now, the march goes the moment war with ${country(plan.premove).name} breaks out.`),
            make("button", { class: "primary", onclick: () => keep(false) }, "Plan the march"),
            ...(town ? [make("button", { onclick: () => keep(true) }, "Plan march and storm")] : []),
            make("button", { onclick: () => { const target = plan.premove; plan = null; ui.target = target; setTab("diplomacy"); } }, `Diplomacy with ${country(plan.premove).name}…`),
            make("button", { onclick: () => { plan = null; renderAll(); } }, "Cancel")));
        return out;
    }
    if (plan && plan.army === a.id) {
        const s = state.settlements[game.map.nodes.get(plan.to).land];
        const enemyTown = game.map.nodes.get(plan.to).kind === "settlement" && atWar(me, s.owner);
        out.push(make("div", { class: "plan" },
            make("p", {}, `To ${name(plan.to)}: ${Math.ceil(plan.days)} days, there ${longDate(state.day + Math.ceil(plan.days))}.`),
            make("button", { class: "primary", onclick: () => march(false) }, "March (Enter)"),
            ...(enemyTown ? [make("button", { onclick: () => march(true) }, "March and storm")] : []),
            make("button", { onclick: () => { plan = null; renderAll(); } }, "Cancel")));
        return out;
    }
    if (a.retreating) return out;
    const planned = premoves.get(a.id);
    if (planned) out.push(make("p", { class: "plan" }, `Planned: to ${name(planned.to)}${planned.storm ? ", to storm it" : ""}, when war with ${country(planned.target).name} breaks out (${Math.ceil(planned.days)} days). `,
        make("button", { class: "link", onclick: () => { premoves.delete(a.id); renderAll(); } }, "Cancel the plan")));
    const buttons = [];
    if (a.march) buttons.push(make("button", { onclick: () => send({ type: "stop", army: a.id }) }, "Stop at the next place"));
    if (a.at) {
        const node = game.map.nodes.get(a.at), s = node.kind === "settlement" ? state.settlements[node.id] : null;
        const here = armiesAt(a.at);
        if (s && atWar(me, s.owner) && here.some((x) => x.owner === s.owner && !x.relief)) buttons.push(make("button", { onclick: () => dispatch({ type: "storm", army: a.id }) }, "Storm"));
        if (s && s.owner === me && s.siege && !a.relief) buttons.push(make("button", { onclick: () => dispatch({ type: "sortie", army: a.id }) }, "Sortie"));
        if (menOf(a) + a.cannons > 1) {
            const half = halfArmy(a, CREW_PER_CANNON);
            if (half) buttons.push(make("button", { onclick: () => send(half) }, "Split in half"));
            buttons.push(make("button", { onclick: () => { splitOpen = !splitOpen; renderPanel(); } }, "Split…"));
        }
        const post = state.posts[a.at];
        if (post && atWar(me, post.owner)) buttons.push(make("button", { onclick: () => dispatch({ type: "stormPost", army: a.id }) }, `Storm the post (${formatNumber(post.n)} sharpshooters)`));
        const others = here.filter((x) => x.owner === me && x.id !== a.id && x.relief === a.relief && !x.retreating);
        for (const o of others) buttons.push(make("button", { onclick: () => send({ type: "merge", army: a.id, into: o.id }) }, `Merge into the army of ${armyStrength(o)}`));
    }
    out.push(make("div", { class: "buttons" }, ...buttons));
    if (splitOpen && a.at) out.push(splitForm(a));
    if (!country(me)?.rebel) out.push(...armyEquipment(ctx, a));                   // (peasants buy no weapons: lead.js)
    return out;
}

function armyStatus(a) {
    if (a.retreating) return `Retreating to ${name(destinationOf(a))}, there ${longDate(Math.ceil(a.march?.end ?? state.day))}.`;
    if (a.march) {
        const to = destinationOf(a);
        return a.path.length ? `Marching to ${name(to)}, next ${name(a.march.to)} on ${longDate(Math.ceil(a.march.end))}.` : `Marching to ${name(to)}, there ${longDate(Math.ceil(a.march.end))}.`;
    }
    const node = game.map.nodes.get(a.at), s = node.kind === "settlement" ? state.settlements[node.id] : null;
    if (s && s.siege && atWar(a.owner, s.owner)) return `Besieging ${name(a.at)}: it falls ${longDate(s.siege.end)}.`;
    if (s && s.siege && a.relief) return `Outside ${name(a.at)}, to relieve it.`;
    if (s && s.siege) return `Holding ${name(a.at)} against a siege: it falls ${longDate(s.siege.end)}.`;
    return `At ${name(a.at)}.`;
}

// what is typed in an army's split form, kept while the panel is rebuilt around it (the numbers of an army change monthly);
// a cannon split off takes its crew with it, 10 a cannon, unless the crew is changed by hand
const splitDraft = new Map();                       // army id -> { swords: 200, cannons: 1, crew: 10, ... }
function splitForm(a) {
    const draft = splitDraft.get(a.id) ?? {};
    splitDraft.set(a.id, draft);
    const inputs = new Map();
    const row = (label, max, key) => {
        const input = make("input", { type: "number", min: 0, max, value: Math.min(draft[key] ?? 0, max), step: 1 });
        input.addEventListener("input", () => {
            draft[key] = Number(input.value) || 0;
            if (key === "cannons" && inputs.has("crew")) {
                draft.crew = Math.min(a.crew, draft.cannons * CREW_PER_CANNON);
                inputs.get("crew").value = draft.crew;
            }
        });
        inputs.set(key, input);
        return make("label", {}, `${label} (of ${formatNumber(max)}) `, input);
    };
    const rows = WEAPONS.filter((w) => a.men[w]).map((w) => row(WEAPON_NAMES[w], a.men[w], w));
    if (a.cannons) rows.push(row("cannons", a.cannons, "cannons"));
    if (a.crew) rows.push(row(`crew (${CREW_PER_CANNON} a cannon)`, a.crew, "crew"));
    const go = async () => {
        const cmd = { type: "split", army: a.id, men: {} };
        for (const [key, input] of inputs) {
            const n = Number(input.value);
            if (key === "cannons" || key === "crew") cmd[key] = n;
            else if (n) cmd.men[key] = n;
        }
        const r = await send(cmd);
        if (r.ok) { splitOpen = false; splitDraft.delete(a.id); renderPanel(); }
    };
    return make("div", { class: "split" }, make("p", {}, "Split off a new army with:"), ...rows, make("button", { class: "primary", onclick: go }, "Split"));
}

// an empty colony site (RULES.md §2, Colonies): what founding it takes, and the button — or why not yet
function sitePanel(node) {
    const why = me ? colonyError(game, me, node.id) : "watching";
    const zone = game.map.zones.get(node.zone)?.name ?? node.zone, byLand = (game.map.adj.get(node.key) ?? []).some((e) => game.map.sites.has(Number(e.to)));
    return [make("h2", {}, `${node.name}: an empty place`),
        make("p", {}, `No one holds it. A country may found a colony here: ${formatNumber(COLONY_PRICE)} (100,000 more for each colony it holds), ${formatNumber(COLONY_SETTLERS)} of its people as settlers, and ${node.port ? `${game.map.scenario.straitShips} ships of its own in ${zone}${byLand ? ", or a colony of its own on a road here" : ""}` : "a settlement of its own on a road here: it is founded by land"}; one colony every 5 years. It becomes a town of the founder's at once, core, behind walls, and grows 3% a year until it has 10,000 people.`),
        ...richesLines(game.map, state, node.id, (c) => country(c)?.name ?? c).map((line) => make("p", { class: "riches" }, line)),
        ...(me && !why ? [make("button", { class: "primary", onclick: async () => { const r = await send({ type: "foundColony", settlement: node.id }); if (r.ok) renderPanel(true); } }, `Found a colony at ${node.name}`)]
            : me ? [make("p", { class: "hint" }, `Not yet: ${why}.`)] : [])];
}

function placePanel(key) {
    const node = game.map.nodes.get(key);
    const here = armiesAt(key);
    if (node.kind === "pass") {
        const owner = state.settlements[node.land].owner;
        return [make("h2", {}, `Pass ${node.id}`), make("p", {}, `In the land of ${name(String(node.land))}: `, swatch(owner), ` ${country(owner).name}.`), ...(here.length ? [armyList(here)] : [])];
    }
    const s = state.settlements[node.id];
    if (!s) return sitePanel(node);                      // a colony site not yet founded (colony.js)
    const capital = capitalsOf(state, s.owner).includes(s.id);      // one of its owner's capitals (a lost one is no capital)
    const out = [make("h2", {}, swatch(s.owner), ` ${name(key)}${capital ? " ★" : ""}`),
        make("p", {}, `${country(s.owner).name}${capital ? ": its capital" : ""}. ${formatNumber(s.pop)} people${landReligion(game, s.id) ? `, ${RELIGION_NAMES[landReligion(game, s.id)]}` : ""}.${s.cores.includes(s.owner) ? " Core." : ""}${s.walls ? " Walls." : ""}${scenario.settlements.find((x) => x.id === s.id)?.hre ? " In the Holy Roman Empire." : ""}`)];
    if (s.siege) out.push(make("p", { class: "siege" }, `Besieged by ${country(s.siege.by).name}: it falls ${longDate(s.siege.end)} unless relieved.`));
    // its riches and, in the Americas, its Great Dying (mirror.js: richesLines, dyingNote)
    for (const line of richesLines(game.map, state, s.id, (c) => country(c)?.name ?? c, (id) => spiceTaker(game, id))) out.push(make("p", { class: "riches" }, line));
    const post = postLine(state, s.id, (c) => country(c)?.name ?? c, (a, b) => state.wars.includes([a, b].sort().join("|")));
    if (post) out.push(make("p", { class: "riches" }, post));
    const dying = dyingNote(game.map, state, s.id);
    if (dying) out.push(make("p", { class: "hint" }, dying));
    // converting it, where the map has missions (RULES.md §2, Converting; missions.js): its own people of another faith than yours —
    // missionaries at work, or to send, at their price and odds; and the Inquisition, for a country that has one
    const mine = me && s.owner === me ? state.countries[me] : null;
    if (mine && missionsAllowed(game) && s.faith && mine.religion && s.faith !== mine.religion) {
        const at = (mine.missions ?? []).find((m) => m.settlement === s.id);
        if (at) out.push(make("p", { class: "hint" }, `Missionaries at work: their five years end ${longDate(at.end)} (${Math.round(100 * missionChance(game, me, s.id))}% to win it).`));
        else {
            const why = missionError(game, me, s.id);
            out.push(why ? make("p", { class: "hint" }, `Missionaries: ${why}.`)
                : make("button", { onclick: async () => { const r = await send({ type: "sendMission", settlement: s.id }); if (r.ok) renderPanel(true); } },
                    `Send missionaries — ${formatNumber(missionPrice(game, me, s.id))}, ${Math.round(100 * missionChance(game, me, s.id))}% in 5 years`));
        }
        const iq = inquisitionError(game, me, s.id);
        if (iq !== "you have no Inquisition") out.push(iq ? make("p", { class: "hint" }, `The Inquisition: ${iq}.`)
            : make("button", { class: "danger", onclick: async () => {
                if (!confirm(`Set the Inquisition on ${name(key)}? Its people take your faith at once — a tenth of them expelled or fled; your peasants likelier to rise for 10 years; the countries of their faith think the worse of you for 20.`)) return;
                const r = await send({ type: "inquisition", settlement: s.id });
                if (r.ok) renderPanel(true);
            } }, "The Inquisition…"));
    }
    const comply = complianceBlock(ctx, s);                   // a settlement not core for its owner: how far its people comply
    if (comply) out.push(comply);
    // a name of one's own for it (RULES.md §2, Names): kept while you hold it, once a year a town; the engine checks the shape, the server
    // the decency
    if (mine) out.push(make("button", { onclick: async () => {
        const now = settlementName(game.map, state, s.id), typed = prompt(`A new name for ${now} (at most ${NAME_MAX} characters; everyone sees it, and it is yours while you hold the town):`, now);
        if (typed == null) return;
        const name = typed.trim().replace(/\s+/g, " "), why = townNameError(name);
        if (why) { notice(`Not that name: ${why}.`, "refused"); return; }
        const r = await send({ type: "renameSettlement", settlement: s.id, name });
        if (r.ok) renderAll();
    } }, "Rename…"));
    out.push(here.length ? armyList(here) : make("p", {}, "No army here."));
    return out;
}

function countryPanel(code) {
    const c = country(code);
    const towns = Object.values(state.settlements).filter((s) => s.owner === code);
    const armies = Object.values(state.armies).filter((a) => a.owner === code);
    const wars = Object.keys(state.countries).filter((x) => atWar(code, x));
    if (c.rebel) return [make("h2", {}, swatch(code), ` ${c.name}`), make("p", {}, "Peasants in arms. There is no peace with them."), make("p", {}, `${formatNumber(armies.reduce((n, a) => n + menOf(a), 0))} men, ${towns.length} settlements held.`)];
    if ((c.out ?? null) !== null) return [make("h2", {}, ` ${c.name}`), make("p", {}, `No more: its last settlement fell on ${longDate(c.out)}.`)];
    const out = [make("h2", {}, swatch(code), ` ${c.name}`),
        make("p", {}, `${towns.length} settlements, ${formatNumber(towns.reduce((n, s) => n + s.pop, 0))} people, ${formatNumber(armies.reduce((n, a) => n + menOf(a), 0))} soldiers.`),
        make("p", {}, wars.length ? `At war with ${wars.map((w) => country(w).name).join(", ")}.` : "At peace.")];
    if (me && code !== me) out.push(make("button", { onclick: () => { ui.target = code; setTab("diplomacy"); } }, "Diplomacy…"));
    return out;
}

// ---------- events and notices ----------
// the Events tab: newest first; a click on one brings its place to the middle of the map and leaves the list open
function feed(e) {
    const list = $("events");
    const item = make("li", {}, make("span", { class: "when" }, longDate(e.day)), " ", inMapCodes(describeEvent(game.map, e, state), state, scenario));
    const where = e.settlement ?? e.place ?? e.at;
    const node = where !== undefined && !String(where).includes("|") ? game.map.nodes.get(String(where)) : null;
    if (node) item.addEventListener("click", () => map.centerOn(node.x, node.y));
    list.prepend(item);
    while (list.children.length > 200) list.lastChild.remove();
    if (tab !== "events") { unseen++; renderEventsTab(); }
}

// ---------- the great dates (greatdates.js, TODO.md #78) ----------
// 1492, 1500, 1517 as the game passes them: a card with a picture and what the date means for the player's country — shown under
// "The world" in the notices' choice; the game goes on behind it. Several at once (a day that passed two) wait their turn:
// Continue shows the next
let dateQueue = [];
function showDate(key) {
    if (!prefs.world) return;
    if (!$("date-card").hidden) { dateQueue.push(key); return; }
    const card = dateCard(key, game, me), NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 120 80");
    svg.setAttribute("class", "date-picture");
    svg.setAttribute("aria-hidden", "true");
    for (const [tag, attrs] of PICTURES[key]) {
        const el = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        svg.append(el);
    }
    $("date-picture").replaceChildren(svg);
    $("date-when").textContent = card.date;
    $("date-title").textContent = card.title;
    $("date-lines").replaceChildren(...card.lines.map((l) => make("p", {}, l)), ...card.yours.map((l) => make("p", { class: "date-yours" }, l)));
    $("date-close").textContent = dateQueue.length ? "Next" : "Continue";
    $("date-card").hidden = false;
}
function closeDate() {
    $("date-card").hidden = true;
    const next = dateQueue.shift();
    if (next) showDate(next);
}

const renderEventsTab = () => { $("events-label").textContent = unseen ? `Events (${unseen})` : "Events"; };

// ---------- music (music.js) ----------
let musicPrefs = loadMusic();
const heardLine = (track) => (track ? `Playing: ${track.title}.` : "");
const nowPlaying = make("p", { class: "hint" });               // in the ⚙ menu
const music = createMusic({ settings: musicPrefs, playing: (track) => { nowPlaying.textContent = heardLine(track); } });

// ---------- notices over the map (notices.js) ----------
// `kind`: one of the kinds the player may switch off, or "system" (the connection, the game stopping), which always shows.
// At most 3 at once (2 on a phone), the same one counted up rather than repeated, gone after 6 seconds (3 on a phone).
let prefs = loadNotices(), notices = [], noticeTimer = null, marchClick = loadMarch();
function notice(text, kind = "system", ms) {
    if (kind !== "system" && !prefs[kind]) return;
    const phone = isPhone();
    notices = pushNotice(notices, text, kind, Date.now(), { max: phone ? 2 : 3, ms: ms ?? (phone ? 3000 : 6000) });
    drawNotices();
}
function drawNotices() {
    const now = Date.now();
    notices = notices.filter((n) => n.until > now);
    $("toasts").replaceChildren(...notices.map((n) => make("div", { class: "toast" }, n.text, n.count > 1 ? make("b", { class: "toast-count" }, ` ×${n.count}`) : "")));
    clearTimeout(noticeTimer);
    if (notices.length) noticeTimer = setTimeout(drawNotices, Math.min(...notices.map((n) => n.until)) - now + 20);
}
// the game's ⚙: the same checklist as the Customize page, by the zoom buttons
// the achievements the player has earned so far in this game (TODO.md #79): the server plays the game over to its last save — a long
// game takes a while — and answers what it found, without what needs the end (a win, surviving, keeping)
async function progressMenu() {
    const menu = $("progress-menu");
    if (!menu.hidden) { menu.hidden = true; return; }
    const close = make("div", { class: "row" }, make("button", { class: "primary", onclick: () => { menu.hidden = true; } }, "Close"));
    menu.replaceChildren(make("h3", {}, "Achievements so far"), make("p", { class: "hint" }, "Playing the game over to see what you have earned… a long game takes a minute."), close);
    menu.hidden = false;
    const r = await ask("achievements:progress", {});
    if (menu.hidden) return;
    menu.replaceChildren(make("h3", {}, "Achievements so far"),
        !r?.ok ? make("p", { class: "bad" }, r?.error ?? "The check failed.")
            : r.feats.length ? make("ul", {}, ...r.feats.map((f) => make("li", {}, `${f.icon} `, make("b", {}, f.name), ` — ${f.desc}`)))
            : make("p", {}, "None yet."),
        r?.ok && r.awarded?.length ? make("p", { class: "good" }, `New for you, and yours now: ${r.awarded.length}.`) : "",
        r?.ok ? make("p", { class: "hint" }, `As of ${longDate(r.day)}. Each is yours as soon as it is found; those that need the end — a win, surviving, holding to the last — are given when the game ends.`) : "",
        close);
}

function noticeMenu() {
    const menu = $("notice-menu");
    if (!menu.hidden) { menu.hidden = true; return; }
    const draw = () => menu.replaceChildren(make("h3", {}, "A click on a destination, with an army selected"), marchChoice(make, marchClick, (v) => { marchClick = v; }),
        ...(game.map.scenario.wrap ? [make("h3", {}, "The map"), wrapChoice(make, loadWrap(), (on) => map.setWrap(on))] : []),
        make("h3", {}, "Music"), musicChoice(make, musicPrefs, (v) => music.set(musicPrefs = v)), nowPlaying,
        make("h3", {}, "Notices over the map"), noticeChecklist(make, prefs),
        make("div", { class: "row" },
            make("button", { onclick: () => { resetNotices(); prefs = loadNotices(); draw(); } }, "Defaults for this screen"),
            make("button", { class: "primary", onclick: () => { menu.hidden = true; } }, "Done")),
        make("p", { class: "hint" }, "Everything is in the Events tab whatever is chosen. Kept in this browser; also on the Customize page."));
    draw();
    menu.hidden = false;
}

start();
