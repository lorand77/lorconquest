// A profile (a section of the shell, shell.js): who and since when, and two tabs — Stats, the numbers over their games
// (lobbylogic.js, statsOf), and Games. Your own (My Profile) has every game of yours: the ones going to open, the finished ones
// to watch as replays. Someone else's (profile.html?name=…, opened from the leaderboard) has only what anyone signed in may
// see of them (GET /api/players/:name): their games that are over, with their replays, and the numbers over those, and a
// friend control under their name. Friends (friends.js): your own requests to answer, your friends and the requests you sent;
// someone else's accepted friends. Achievements (achievements.js): every one there is, earned or not, fetched when the tab is
// first opened. The tab is the page's hash (#stats, #games, #achievements, #friends), so the rail's links open it.
import { longDate } from "/engine/calendar.js";          // calendar.js alone: index.js would bring the whole engine
import { requireUser } from "./auth.js";
import { countryLabel, gameRow, statsOf } from "./lobbylogic.js";
import { mountShell, profileTab } from "./shell.js";
import { flairBadge, loadFlairs } from "./flair.js";
import * as Friends from "./friends.js";
import { card } from "./achievements.js";

const $ = (id) => document.getElementById(id);
let achievementsDrawn = false;                          // the Achievements tab is drawn when first opened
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

// whose profile: ?name=… is someone else's (unless it is yours)
const asked = new URLSearchParams(location.search).get("name");
const json = (r) => r.json().then((body) => ({ ok: r.ok, body }));
// everything at once: who you are, the games, the leaderboard (for your own row) and the scenarios' names
const [me, theirs, mine, board, scenarios] = await Promise.all([requireUser(),
    asked ? fetch(`/api/players/${encodeURIComponent(asked)}`).then(json) : null,
    asked ? null : fetch("/api/games").then((r) => (r.ok ? r.json() : [])).catch(() => []),          // drawn empty, not broken, if the server fails
    asked ? null : fetch("/api/leaderboard").then((r) => (r.ok ? r.json() : [])).catch(() => []),
    fetch("/api/scenarios").then((r) => r.json()), loadFlairs()]);
mountShell(me);
const own = !asked || theirs?.body?.username === me.username;
if (asked && !theirs.ok) {
    $("name").textContent = asked;
    $("joined").textContent = "There is no such player.";
    document.querySelector(".profile-tabs").hidden = true;
    $("stats-panel").hidden = true;
    throw new Error("no such player");
}
const person = asked ? theirs.body : { username: me.username, joined: me.joined };
const games = asked ? theirs.body.games : mine;
const row = asked ? theirs.body.row : board.find((r) => r.username === me.username);

$("name").replaceChildren(person.username, flairBadge(person.username));
document.title = `LorConquest — ${person.username}`;
if (person.joined) {
    const when = new Date(person.joined.replace(" ", "T") + "Z");
    $("joined").textContent = `Playing since ${when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
}
$("tab-games").textContent = own ? "📜 My Games" : "📜 Games";
$("games-title").textContent = own ? "My Games" : `${person.username}'s games that are over`;

// the tab the hash names
function showTab() {
    const tab = profileTab(location.hash);
    $("stats-panel").hidden = tab !== "#stats";
    $("games-panel").hidden = tab !== "#games";
    $("friends-panel").hidden = tab !== "#friends";
    $("achievements-panel").hidden = tab !== "#achievements";
    $("tab-achievements").classList.toggle("current", tab === "#achievements");
    if (tab === "#achievements") drawAchievements();
    $("tab-stats").classList.toggle("current", tab === "#stats");
    $("tab-games").classList.toggle("current", tab === "#games");
    $("tab-friends").classList.toggle("current", tab === "#friends");
}
window.addEventListener("hashchange", showTab);
showTab();

const scenarioOf = (id) => scenarios.find((s) => s.id === id);

// ---------- Stats ----------
// someone else's count only the games that are over: what is going on in theirs is theirs alone
const s = statsOf(games, row);
const stat = (value, label, cls = "stat") => make("div", { class: cls }, make("b", {}, String(value)), make("span", {}, label));
const rate = (r) => (r === null ? "—" : `${r}%`);
$("stat-grid").replaceChildren(...[
    stat(rate(s.winRate), `win rate: ${s.won} of ${s.counted} games won${s.finished > s.counted ? ` (and ${s.finished - s.counted} everyone left with no winner, you last: not counted)` : ""}`, "stat lead"),
    stat(rate(s.winRateAlone), "win rate alone against the computer"),
    stat(rate(s.winRateWithOthers), "win rate with other people"),
    stat(rate(s.firstRate), "first among the people at the table"),
    own && stat(s.games, "games played"),
    own && stat(s.going, "going now"),
    stat(s.alone, own ? "alone" : "alone, over"),
    stat(s.withOthers, own ? "with other people" : "with other people, over"),
    stat(s.firsts, "first among people"),
    stat(s.averagePlace ?? "—", "average place among people"),
    stat(s.abandoned, "abandoned"),
    own && s.outdated > 0 && stat(s.outdated, "ended by a change of rules or map"),
].filter(Boolean));
// the win rate in each scenario played to the end
$("stat-scenarios").replaceChildren(...s.scenarios.map((x) => make("tr", {}, make("td", {}, scenarioOf(x.scenario)?.name ?? x.scenario),
    make("td", {}, String(x.finished)), make("td", {}, String(x.won)), make("td", {}, rate(x.winRate)))));
$("stat-by-scenario").hidden = !s.scenarios.length;

// ---------- Games ----------
const played = games.filter((g) => g.status !== "lobby");
// each with its result first, in its colour — won, lost, even, playing, over without one (lobbylogic.js, gameRow)
$("game-list").replaceChildren(...played.map((g) => {
    const row = gameRow(g, scenarioOf(g.scenario)?.name ?? g.scenario, countryLabel(scenarioOf(g.scenario), g.country, g.names), longDate(g.day), countryLabel(scenarioOf(g.scenario), g.winner, g.names));
    return make("li", { class: `game-row ${row.result.kind}` }, make("span", { class: `result ${row.result.kind}` }, row.result.text),
        make("span", { class: "what" }, row.open && own ? make("a", { href: `/game.html?id=${g.id}` }, row.what) : row.what),
        make("span", { class: "when" }, row.detail ? `${row.when} · ${row.detail}` : row.when),
        make("span", { class: "links" }, row.replay ? make("a", { href: `/replay.html?id=${g.id}` }, "replay") : row.open && own ? make("a", { href: `/game.html?id=${g.id}` }, "open") : ""));
}));
if (!played.length) $("game-list").textContent = own ? "None yet: start one under Play." : "None over yet.";

// ---------- Achievements ----------
// the regular ones by group, then each scenario's own; drawn once, when the tab is first opened
async function drawAchievements() {
    if (achievementsDrawn) return;
    achievementsDrawn = true;
    const r = await fetch(own ? "/api/achievements" : `/api/achievements/user/${encodeURIComponent(person.username)}`).catch(() => null);
    if (!r?.ok) { $("ach-summary").textContent = "Couldn't load the achievements."; achievementsDrawn = false; return; }
    const data = await r.json();
    $("ach-summary").textContent = `${data.earned} of ${data.total} unlocked. Achievements are awarded when a game is finished, by playing it over: it may take a minute.${own ? " Wear one's icon after your name: Use as flair." : ""}`;
    // one's own: "Use as flair" on each earned card (achievements.js, card), drawn again as it changes
    let flair = data.flair;
    const use = async (key) => {
        const res = await fetch("/api/achievements/flair", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
        if (res.ok) { flair = (await res.json()).key; draw(); }
    };
    const draw = () => $("ach-content").replaceChildren(...data.groups.map((g) => make("section", { class: "ach-group" },
        make("h3", {}, `${g.title} `, make("span", { class: "count" }, `${g.items.filter((a) => a.tier).length}/${g.items.length}`)),
        make("div", { class: "ach-grid" }, ...g.items.map((a) => card(make, a, own ? { worn: a.key === flair, use } : null))))));
    draw();
}

// ---------- Friends ----------
const personLink = (name) => make("a", { href: `/profile.html?name=${encodeURIComponent(name)}` }, name);
const friendRow = (name, ...rest) => make("div", { class: "row friend-row" }, make("span", { class: "who" }, personLink(name), flairBadge(name)), ...rest);
async function drawFriends() {
    try { await Friends.load(); } catch (e) { $("friends-error").textContent = e.message; }
    if (!own) {
        // someone else's: the control under their name, and their friends
        $("friend-ctl").replaceChildren(Friends.control(make, person.username, me.username, drawFriends));
        const theirs = await Friends.friendsOf(person.username).catch(() => []);
        $("friend-requests").replaceChildren();
        $("friend-list").replaceChildren(...theirs.map((f) => friendRow(f.username)));
        if (!theirs.length) $("friend-list").textContent = "No friends yet.";
        return;
    }
    const { friends, incoming, outgoing } = Friends.current();
    const act = (fn) => async () => { try { await fn(); } catch (e) { $("friends-error").textContent = e.message; } drawFriends(); };
    $("friend-requests").replaceChildren(...incoming.map((r) => friendRow(r.username, make("span", { class: "hint" }, "wants to be friends"),
        make("button", { class: "primary", onclick: act(() => Friends.accept(r.id)) }, "Accept"), make("button", { onclick: act(() => Friends.decline(r.id)) }, "Decline"))));
    $("friend-list").replaceChildren(
        ...friends.map((f) => friendRow(f.username, make("button", { onclick: async () => { if (confirm(`Remove ${f.username} from your friends?`)) await act(() => Friends.remove(f.id))(); } }, "Remove"))),
        ...outgoing.map((r) => friendRow(r.username, make("span", { class: "tag" }, "request sent"), make("button", { onclick: act(() => Friends.remove(r.id)) }, "Withdraw"))));
    if (!friends.length && !incoming.length && !outgoing.length) $("friend-list").textContent = "No friends yet: add one from their profile or the leaderboard.";
}
drawFriends();
