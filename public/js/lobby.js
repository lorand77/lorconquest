// The lobby, the Play section of the shell (shell.js): start a game alone or open a room, take a free country in someone
// else's, start or cancel your own, open the games you are in that are still going (the finished ones are under My Profile,
// My Games), watch the games being played now, and see who is online — has the lobby or a game open (socket.js). The server decides everything (src/game/routes.js); this page asks, and listens for the
// lobby changing and for a room it has a seat in starting. (People see "rooms"; the code and the API say "tables", since
// "rooms" are the games running in src/game/rooms.js.)
import { longDate } from "/engine/calendar.js";          // calendar.js alone: index.js would bring the whole engine
import { requireUser } from "./auth.js";
import { mountShell } from "./shell.js";
import { flairBadge, loadFlairs, withFlair } from "./flair.js";
import * as Friends from "./friends.js";
import { toast as achievementToast } from "./achievements.js";
import { AI_LEVEL_CHOICE, countryLabel, scenarioLabel, formatCountdown, gameLine, tableActions } from "./lobbylogic.js";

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
const post = async (url, body = {}) => {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, ...(await res.json().catch(() => ({}))) };
};

const [me, scenarios] = await Promise.all([requireUser(), fetch("/api/scenarios").then((r) => r.json()), loadFlairs()]);
mountShell(me);
const scenarioOf = (id) => scenarios.find((s) => s.id === id);
let rejoinTimer = null;                                  // the countdown of a game waiting for its players (drawRejoin)
const nameOf = (id, code) => scenarioOf(id)?.countries.find((c) => c.code === code)?.name ?? code;
// a country's people at the start, as the lists show them: "50K"
const popOf = (id, code) => `${(scenarioOf(id)?.countries.find((c) => c.code === code)?.pop ?? 0) / 1000}K`;

// ---------- a new game ----------
$("scenario").replaceChildren(...scenarios.map((s) => new Option(scenarioLabel(s), s.id)));
function fillCountries() {
    const countries = [...scenarioOf($("scenario").value).countries].sort((a, b) => a.name.localeCompare(b.name));
    $("country").replaceChildren(...countries.map((c) => new Option(`${c.name} (${c.code}, ${c.pop / 1000}K)`, c.code)));
}
$("scenario").addEventListener("change", fillCountries);
fillCountries();
// the lengths the map may be played to: a short game only on a large one (src/engine/victory.js, lengthsFor)
function fillLengths() {
    const lengths = scenarioOf($("scenario").value).lengths ?? ["normal"];
    for (const o of $("length").options) o.hidden = o.disabled = !lengths.includes(o.value);
    if ($("length").selectedOptions[0]?.disabled) $("length").value = "normal";
}
$("scenario").addEventListener("change", fillLengths);
fillLengths();

// how strong the computer players are: offered once the hard level plays otherwise (lobbylogic.js, AI_LEVEL_CHOICE)
$("ai-level-choice").hidden = $("ai-empire-choice").hidden = !AI_LEVEL_CHOICE;

let solo = true;
for (const b of document.querySelectorAll("#start button[data-solo]")) b.addEventListener("click", () => { solo = b.dataset.solo === "1"; });
$("start").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("error").textContent = "";
    const body = { scenario: $("scenario").value, country: $("country").value, solo, visibility: $("visibility").value, length: $("length").value, ai: AI_LEVEL_CHOICE ? $("ai-level").value : "normal",
        aiEmpire: AI_LEVEL_CHOICE && $("ai-empire").value ? $("ai-empire").value : null };
    const r = await post("/api/tables", body);
    if (!r.ok) { $("error").textContent = r.error; return; }
    if (r.started) location.href = `/game.html?id=${r.id}`;
    else refresh();
});

// ---------- tables ----------
function tableItem(t) {
    const scenario = scenarioOf(t.scenario);
    if (!scenario) return make("li", { class: "table" }, `${withFlair(t.host)}'s room, on a scenario this server no longer has`);
    const a = tableActions(t, me, scenario);
    const li = make("li", { class: "table" });
    li.append(make("b", {}, `${scenario.name}, ${withFlair(t.host)}'s room`), t.visibility === "friends" ? make("span", { class: "tag friend", title: "only the host's friends see it and may join" }, " 👥 friends only ") : "", t.length === "long" ? make("span", { class: "tag", title: "60% of the map to win, held for 2 years" }, " ⏳ long game ") : t.length === "short" ? make("span", { class: "tag", title: "a third of the map to win" }, " ⚡ short game ") : "", ` — ${t.seats.map((s) => `${nameOf(t.scenario, s.country)} ${popOf(t.scenario, s.country)} (${withFlair(s.username)})`).join(", ")}`);
    const row = make("div", { class: "row" });
    const err = make("span", { class: "error" });
    const act = async (url, body) => { const r = await post(url, body); if (!r.ok) err.textContent = r.error; else if (r.id !== undefined && url.endsWith("/start")) location.href = `/game.html?id=${r.id}`; else refresh(); };
    if (a.canJoin) {
        const pick = make("select", {}, ...a.free.map((c) => new Option(`${c.name} (${c.code}, ${c.pop / 1000}K)`, c.code)));
        row.append(pick, make("button", { class: "primary", onclick: () => act(`/api/tables/${t.id}/join`, { country: pick.value }) }, "Take this country"));
    }
    if (a.canLeave) row.append(make("button", { onclick: () => act(`/api/tables/${t.id}/leave`) }, "Give up my seat"));
    if (a.canStart) row.append(make("button", { class: "primary", onclick: () => act(`/api/tables/${t.id}/start`) }, `Start now (the computer plays ${a.computerCountries} countries)`));
    if (a.host) {
        // the host decides who sees the room, while it waits
        const friendsOnly = t.visibility === "friends";
        row.append(make("button", { onclick: () => act(`/api/tables/${t.id}/visibility`, { visibility: friendsOnly ? "public" : "friends" }) }, friendsOnly ? "Open it to everyone" : "My friends only"));
    }
    if (a.canCancel) row.append(make("button", { class: "danger", onclick: () => act(`/api/tables/${t.id}/cancel`) }, "Cancel the room"));
    row.append(err);
    li.append(row);
    return li;
}

async function refresh() {
    // a list the server could not give (a restart, a lost connection) is drawn as empty, not left to break the others
    const list = (url) => fetch(url).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    const [tables, games, live] = await Promise.all([list("/api/tables"), list("/api/games"), list("/api/live")]);
    // games being played now: watch someone else's, open your own
    $("live-count").textContent = live.length ? `(${live.length})` : "";
    $("live").replaceChildren(...live.map((g) => make("li", {},
        `${scenarioOf(g.scenario)?.name ?? g.scenario}: ${g.people.map((p) => `${nameOf(g.scenario, p.country)} (${withFlair(p.username)})`).join(", ")} · ${longDate(g.day)}${g.paused ? " · paused" : ""} — `,
        g.mine ? make("a", { href: `/game.html?id=${g.id}` }, "open") : make("a", { href: `/game.html?id=${g.id}&watch=1` }, "👁 watch"))));
    if (!live.length) $("live").textContent = "None right now.";
    $("tables").replaceChildren(...tables.map(tableItem));
    if (!tables.length) $("tables").textContent = "None. Open one above.";
    drawRejoin(games);
    const going = games.filter((g) => g.status === "active");                 // a room not yet started is under Rooms
    $("games").replaceChildren(...going.map((g) => {
        const line = gameLine(g, scenarioOf(g.scenario)?.name ?? g.scenario, countryLabel(scenarioOf(g.scenario), g.country, g.names), longDate(g.day), countryLabel(scenarioOf(g.scenario), g.winner, g.names));
        return make("li", {}, line.open ? make("a", { href: `/game.html?id=${g.id}` }, line.text) : line.text, line.replay ? make("span", {}, " — ", make("a", { href: `/replay.html?id=${g.id}` }, "watch the replay")) : "");
    }));
    if (!going.length) $("games").textContent = "None going.";
}

// ---------- live ----------
const socket = globalThis.io({ transports: ["websocket"] });
socket.on("connect", () => { socket.emit("lobby:enter", {}); refresh(); });
socket.on("lobby:changed", refresh);
setInterval(refresh, 30000);                              // the live games' dates, and games begun or ended alone
// who has the lobby or a game open, each name opening their profile; friends starred (friends.js)
let online = [];
Friends.load().then(() => drawOnline(online)).catch(() => {});   // not waited for: the online list may come first
socket.on("achievements:earned", achievementToast);          // a game of yours just finished being awarded
socket.on("friends:changed", async () => { await Friends.load().catch(() => {}); drawOnline(online); });
socket.on("online", (list) => drawOnline((online = list)));
function drawOnline(list) {
    $("online-count").textContent = `(${list.length})`;
    $("online").replaceChildren(...list.map((p) => make("li", {},
        make("a", { href: `/profile.html?name=${encodeURIComponent(p.username)}`, title: `${p.username}'s profile` }, p.username), flairBadge(p.username),
        p.playing ? make("span", { class: "tag" }, "playing") : "",
        p.username === me.username ? make("span", { class: "tag you" }, "you") : "",
        Friends.relation(Friends.current(), p.username).kind === "friend" ? make("span", { class: "tag friend", title: "a friend of yours" }, "★") : "")));
}
socket.on("table:started", (m) => { location.href = `/game.html?id=${m.id}`; });
socket.on("table:cancelled", refresh);
socket.on("connect_error", (e) => { if (e.message === "sign in first") location.href = "/login.html"; });
refresh();

// ---------- your games with other people, going on now ----------
// each a card at the top of the page with Rejoin — and, for one that has nobody in it and is waiting for its players, how long
// it waits before it ends (rooms.js, EMPTY_MS), counted down here
function drawRejoin(games) {
    const mine = games.filter((g) => g.status === "active" && g.people > 1);
    const fetched = performance.now();
    const draw = () => $("rejoin").replaceChildren(...mine.map((g) => {
        const left = g.waiting === null || g.waiting === undefined ? null : g.waiting - (performance.now() - fetched);
        const where = `${nameOf(g.scenario, g.country)} · ${scenarioOf(g.scenario)?.name ?? g.scenario} · ${g.people} people · ${longDate(g.day)}`;
        return make("div", { class: `rejoin${left !== null ? " waiting" : ""}` },
            make("div", { class: "rejoin-text" },
                make("b", {}, left !== null ? "⏸ Your game is waiting for its players" : "⚔ Your game is going on"),
                make("span", {}, where),
                left !== null ? make("span", { class: "rejoin-wait" }, left > 0 ? `Nobody is in it: back within ${formatCountdown(left)}, or it ends.` : "Nobody came back: it is ending.") : ""),
            make("a", { class: "button-link primary", href: `/game.html?id=${g.id}` }, "Rejoin"));
    }));
    draw();
    clearInterval(rejoinTimer);
    if (mine.some((g) => g.waiting !== null && g.waiting !== undefined)) rejoinTimer = setInterval(draw, 1000);
}
