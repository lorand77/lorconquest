// What the lobby and the game page decide about people, kept apart from the page so it can be tested in Node (there is
// no browser in the development container): clock text, who is where, and which buttons a table offers a person.

// whether a new game offers the choice of how strong its computer players are, and the Empire's members' (src/ai/levels.js): off
// until the hard level is done (TODO.md #31) — the server takes the choice already, and every game made meanwhile is "normal"
export const AI_LEVEL_CHOICE = false;

// a map as the lobby offers it: its name and how many settlements it has, so its size is seen at a glance (TODO.md #58)
export const scenarioLabel = (s) => (s.settlements ? `${s.name} — ${s.settlements} settlements` : s.name);

// "1:05" for 65,000 ms; a clock that has run out reads "0:00"
export function formatCountdown(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// how a player's seat is shown to the others: here, away (a caretaker defends for them), away too long (the computer
// plays), gone for good
export const PRESENCE = {
    present: { text: "here", good: true },
    away: { text: "away — a caretaker defends", good: false },
    full: { text: "away — the computer plays", good: false },
    quit: { text: "has left", good: false },
    out: { text: "out of the game — watching", good: false },
    idle: { text: "not here", good: false },
};
export const presenceText = (state) => (PRESENCE[state] ?? PRESENCE.idle).text;

// the countries of a scenario nobody at a table has taken, by name
export function freeCountries(scenario, table) {
    const taken = new Set(table.seats.map((s) => s.country));
    return scenario.countries.filter((c) => !taken.has(c.code)).sort((a, b) => a.name.localeCompare(b.name));
}

// what `me` (a user id and name) may do at a table: take a seat, give it up, start the game, cancel the table
export function tableActions(table, me, scenario, maxHumans = 4) {
    const mine = table.seats.find((s) => s.username === me.username) ?? null;
    const host = table.hostId === me.id;
    const free = freeCountries(scenario, table);
    return {
        mine, host, free,
        canJoin: !mine && table.seats.length < maxHumans && free.length > 0,
        canLeave: Boolean(mine) && !host,
        canStart: host,
        canCancel: host,
        // what starting leaves to the computer, for the button
        computerCountries: scenario.countries.length - table.seats.length,
    };
}

// a line for one of a person's games: where it stands, and whether it can be opened
// a country as a game's list names it: by the scenario's name, or — a finished game's country that proclaimed a new state — by the
// name it ended under, with the one it began as ("Germany (formerly Bavaria)")
export function countryLabel(scenario, code, names = {}) {
    const start = scenario?.countries.find((c) => c.code === code)?.name ?? code;
    return names[code] && names[code] !== start ? `${names[code]} (formerly ${start})` : start;
}

export function gameLine(game, scenarioName, countryName, dateText, winnerName = game.winner) {
    const people = game.people > 1 ? `, ${game.people} people` : "";
    const where = `${scenarioName}, ${countryName}${people}, ${dateText}`;
    // a finished or abandoned game is not opened but watched, as a replay
    // finished with no winner: every player's country fell, or everyone left after some had been eliminated — the place says how
    // this person did, with others in the game
    const noWinner = game.people > 1 && game.place ? `no winner — placed ${game.place} of ${game.people}` : "lost: every player's country fell";
    if (game.status === "finished") return { text: game.winner ? `${where} — won by ${winnerName}` : `${where} — ${noWinner}`, open: false, replay: true };
    if (game.status === "abandoned") return { text: `${where} — abandoned: nobody was left`, open: false, replay: true };
    // going on when the rules or its map changed: the server cannot play it on, nor play it over
    if (game.status === "outdated") return { text: `${where} — ended unfinished: the rules or the map changed`, open: false, replay: false };
    // a game that is going can always be opened: one let go from memory is brought back
    return { text: where, open: true, replay: false };
}

// how a game went for the person, at a glance (My Games): { kind, text } — kind "won", "lost", "even" (no winner, and they outlasted
// everyone: as statsOf, neither won nor lost), "playing", "abandoned" or "outdated", for its colour
const ordinal = (n) => `${n}${[11, 12, 13].includes(n % 100) ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
export function gameResult(game) {
    if (game.status === "abandoned") return { kind: "abandoned", text: "Abandoned" };
    if (game.status === "outdated") return { kind: "outdated", text: "Ended" };
    if (game.status !== "finished") return { kind: "playing", text: game.paused ? "Paused" : "Playing" };
    if (game.winner) return game.winner === game.country ? { kind: "won", text: "Won" } : { kind: "lost", text: "Lost" };
    if (game.people > 1 && game.place === 1 && !game.out) return { kind: "even", text: `1st of ${game.people}` };
    return { kind: "lost", text: game.people > 1 && game.place ? `${ordinal(game.place)} of ${game.people}` : "Lost" };
}

// a game as My Games lists it: its result, what it was (scenario, country, people), its date, and what more there is to say —
// who won it, why it ended — with whether it opens or replays (as gameLine)
export function gameRow(game, scenarioName, countryName, dateText, winnerName = game.winner) {
    const result = gameResult(game), line = gameLine(game, scenarioName, countryName, dateText, winnerName);
    const what = `${scenarioName}, ${countryName}${game.people > 1 ? `, ${game.people} people` : ""}`;
    const detail = result.kind === "lost" && game.winner ? `won by ${winnerName}`
        : game.status === "finished" && !game.winner ? (game.people > 1 ? "no winner" : "every country fell")
            : game.status === "abandoned" ? "nobody was left" : game.status === "outdated" ? "unfinished: the rules or the map changed" : "";
    return { result, what, when: dateText, detail, open: line.open, replay: line.replay };
}

// a person's numbers, for My Profile's Stats: from their games (GET /api/games, each with the country they played and the
// winner's) and their row of the leaderboard, if they have one (the places among people are worked out by the server)
// a share in whole per cent, or null with nothing to take it of
const pct = (part, whole) => (whole ? Math.round(part / whole * 100) : null);

export function statsOf(games, row = null) {
    const played = games.filter((g) => g.status !== "lobby");              // a room not yet started is no game yet
    const finished = played.filter((g) => g.status === "finished");
    // a game everyone left with nobody winning, this person the last to leave (placed 1st, never eliminated): finished, but in
    // no win rate — they neither won nor lost it
    const rated = finished.filter((g) => !(g.winner === null && g.people > 1 && g.place === 1 && !g.out));
    const wins = (list) => list.filter((g) => g.winner === g.country).length;
    const won = wins(finished);
    const alone = rated.filter((g) => g.people <= 1), together = rated.filter((g) => g.people > 1);
    // the win rate scenario by scenario, the most played first
    const scenarios = [...new Set(finished.map((g) => g.scenario))].map((id) => {
        const list = finished.filter((g) => g.scenario === id), counted = rated.filter((g) => g.scenario === id);
        return { scenario: id, finished: list.length, won: wins(list), winRate: pct(wins(counted), counted.length) };
    }).sort((a, b) => b.finished - a.finished || (a.scenario < b.scenario ? -1 : 1));
    return {
        games: played.length,
        going: played.filter((g) => g.status === "active").length,
        finished: finished.length,
        abandoned: played.filter((g) => g.status === "abandoned").length,
        outdated: played.filter((g) => g.status === "outdated").length,
        won,
        winRate: pct(won, rated.length),
        counted: rated.length,                                            // the finished games the win rate is of
        winRateAlone: pct(wins(alone), alone.length),
        winRateWithOthers: pct(wins(together), together.length),
        firstRate: pct(row?.firsts ?? 0, row?.shared ?? 0),
        scenarios,
        alone: played.filter((g) => g.people <= 1).length,
        withOthers: played.filter((g) => g.people > 1).length,
        firsts: row?.firsts ?? 0,
        averagePlace: row?.averagePlace ?? null,
    };
}

// The leaderboard sorted by a column the person chose (leaderboard.js): `rows` as the server ranks them, `key` one of rank,
// username, games, shared, firsts, averagePlace, victories, winRate, and `dir` "asc" or "desc" (DEFAULT_DIR, when a column is first
// clicked: the most first, but the best — the lowest — average place first, and names from A). Each row keeps its overall
// rank; ties go by it, and a player with no average place (or no win rate: no game finished) comes last whichever way it is sorted.
export const DEFAULT_DIR = { rank: "asc", username: "asc", games: "desc", shared: "desc", firsts: "desc", averagePlace: "asc", victories: "desc", winRate: "desc" };
export function sortBoard(rows, key = "rank", dir = DEFAULT_DIR[key] ?? "asc") {
    const ranked = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    const sign = dir === "desc" ? -1 : 1;
    const value = (r) => (key === "username" ? r.username.toLowerCase() : r[key]);
    return ranked.sort((a, b) => {
        const x = value(a), y = value(b);
        if (x === null || x === undefined || y === null || y === undefined) return (x == null) - (y == null) || a.rank - b.rank;
        return (x < y ? -1 : x > y ? 1 : 0) * sign || a.rank - b.rank;
    });
}
