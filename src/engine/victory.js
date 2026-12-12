// Winning (SCENARIO.md, Victory): a country wins by controlling or vassalizing the scenario's number of settlements —
// its own and its vassals' count 1 each, its protectorates' ½, and so on up a chain of subjects (a vassal's vassal counts 1
// for the top, a protectorate's vassal ½) — or, at the start of the end year, by having the most; a tie goes to the larger
// total population, its own and its subjects'. Several reaching the number on the same day — a subject and its overlord
// both count the subject's settlements — are ranked the same way: the most settlements, then people, then the lower code.
// A vassal never beats its overlord (who counts all its settlements and has its own); a protectorate may. A computer
// country may win.
//
// A game may be a long one (RULES.md, Victory; chosen by its host): 60% of the map's settlements, rounded up (or the scenario's
// number, if that is more), instead of the scenario's number, and held for 2 years — the first to reach it must still have it 730 days later (the count may rise and fall
// above it meanwhile); dropping below starts the clock again, as does another reaching it ahead. The end year is the same.
// Or, on a map of 300 settlements or more, a short one: a third of the map's settlements, rounded up (or the scenario's number, if
// that is less), won as soon as reached; the end year the same.
//
// A scenario whose Victory says so (World 1440) is won at the end year by the highest score, not the most settlements: a country's
// share of the world's land, people, wealth, research, army and navy, times its wealth per head against the world's, plus twice what
// that has gained since the start — so a country that starts huge does not win by holding what it has (RULES.md, Victory, The score).
// Worked out on the first of every month and kept in the state (state.score), for the standings and the end.
import { dayOf } from "./calendar.js";
import { LEARNT_ARMS, SHIP_PRICE, TECHS } from "./costs.js";
import { economyOf, popOf } from "./economy.js";
import { militaryPowerOf } from "./opinion.js";
import { fleetsOf, isRebel } from "./state.js";
import { memo, withMemo } from "./memo.js";

// every country's score and total people
export function scores(state) { return memo("scores", "", () => scoresNow(state)); }
function scoresNow(state) {
    const out = {};
    for (const code of Object.keys(state.countries)) if (!isRebel(state, code)) out[code] = { settlements: 0, pop: 0 };
    for (const s of Object.values(state.settlements)) {
        const owner = state.countries[s.owner];
        if (!owner || owner.rebel) continue;
        out[s.owner].settlements += 1;
        out[s.owner].pop += s.pop;
        // up the chain of overlords, each step a vassal's (×1) or a protectorate's (×½); a chain is never a ring (relations.js)
        let c = owner, share = 1;
        for (let guard = 0; c.overlord && out[c.overlord] && guard < 16; guard++) {
            share *= c.subjectKind === "vassal" ? 1 : 0.5;
            out[c.overlord].settlements += share;
            out[c.overlord].pop += s.pop;
            c = state.countries[c.overlord];
        }
    }
    // where the end is scored, each country's score too (below)
    if (state.score) for (const code of Object.keys(out)) out[code].points = state.score.table[code]?.points ?? 0;
    return out;
}

// the game's lengths: the scenario's number, at once; the long one, 60% of the map held for 2 years; or the short one, a third of it
export const GAME_LENGTHS = ["normal", "long", "short"];
export const LONG_SHARE = 0.6, LONG_HOLD_DAYS = 730, SHORT_SHARE = 1 / 3, SHORT_FROM = 300;
// a long game's number: 60% of the map, rounded up — or the scenario's own, where that is more (Italy 1440's two thirds), so that a
// long game is never won with less than a normal one
// (the towns of the map, not its empty colony sites)
const towns = (scenario) => scenario.settlements.length - scenario.settlements.filter((s) => s?.site).length;
export const longTarget = (scenario) => Math.max(Math.ceil(LONG_SHARE * towns(scenario)), scenario.victory?.settlements ?? 0);
// a short game's number: a third of the map, rounded up — or the scenario's own, where that is less, so that a short game is never
// harder to win than a normal one
export const shortTarget = (scenario) => Math.min(Math.ceil(SHORT_SHARE * towns(scenario)), scenario.victory?.settlements ?? Infinity);
// the lengths a scenario may be played to: a short game only on a map of 300 settlements or more (Europe 1440), where a normal one
// takes a whole evening; on the smaller maps a normal game is short enough
export const lengthsFor = (scenario) => GAME_LENGTHS.filter((l) => l !== "short" || towns(scenario) >= SHORT_FROM);
// what a game of `length` keeps in its state (state.victory): null for the scenario's own
export const victoryFor = (scenario, length) => (length === "long" ? { settlements: longTarget(scenario), hold: LONG_HOLD_DAYS }
    : length === "short" ? { settlements: shortTarget(scenario), hold: 0 } : null);
// the victory a game is played to: the scenario's, with the game's own target and hold if it is a long one — every reader asks this
export function victoryOf(game) {
    const v = game.map.scenario.victory;
    return v ? { ...v, hold: 0, ...(game.state.victory ?? {}) } : null;
}

// the winner, if there is one today; in a long game, who is holding the target and since when (state.holding)
export function checkVictory(game, events) {
    const st = game.state, v = victoryOf(game);
    if (st.winner || !v) return;
    const table = scores(st), codes = Object.keys(table);
    const best = (list) => list.sort((a, b) => table[b].settlements - table[a].settlements || table[b].pop - table[a].pop || (a < b ? -1 : 1))[0];
    const reached = codes.filter((c) => table[c].settlements >= v.settlements);
    const over = st.day >= dayOf(v.endYear);
    // on time, where the scenario scores: the highest score, then as above
    const bestScore = (list) => list.sort((a, b) => table[b].points - table[a].points || table[b].settlements - table[a].settlements || table[b].pop - table[a].pop || (a < b ? -1 : 1))[0];
    if (v.hold && !over) {
        const leader = reached.length ? best([...reached]) : null;
        if (st.holding && st.holding.country !== leader) {
            events.push({ type: "holdBroken", day: st.day, country: st.holding.country });
            st.holding = null;
        }
        if (!leader) return;
        if (!st.holding) {
            st.holding = { country: leader, since: st.day };
            events.push({ type: "holding", day: st.day, country: leader, settlements: table[leader].settlements, until: st.day + v.hold });
        }
        if (st.day - st.holding.since < v.hold) return;
    }
    if (!reached.length && !over) return;
    st.winner = reached.length ? best(reached) : v.score && st.score ? bestScore(codes) : best(codes);
    events.push({ type: "victory", day: st.day, country: st.winner, settlements: table[st.winner].settlements, ...(st.score ? { points: table[st.winner].points } : {}),
        why: reached.length ? "reached" : "end" });
}

// ---------- the score (RULES.md, Victory, The score) ----------
// the measures and their weights, out of 100: a country with all of everything would stand at 100
export const SCORE_WEIGHTS = { land: 25, people: 20, wealth: 20, research: 15, army: 10, navy: 10 };
export const SCORE_MEASURES = Object.keys(SCORE_WEIGHTS);
// what each point of standing gained since the start adds besides; the months the army and navy are averaged over; the bounds of
// the wealth-per-head factor
// (once what it gained, not twice: with twice the Americas counted three times over for whoever took them, Castile five games in six)
export const SCORE_GAIN = 1, SCORE_MONTHS = 120, PROSPERITY_MIN = 0.5, PROSPERITY_MAX = 2;
// a technology's worth: its cost in millions of R (costs.js) — the arms of the start at what a people without them pays to learn them,
// swords at steel's (pikes come with it), stone nothing
export const techWorth = (t) => TECHS[t]?.cost ?? (t === "swords" ? LEARNT_ARMS.steel : LEARNT_ARMS[t]) ?? 0;
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
const navyOf = (state, code) => sum(fleetsOf(state, code), (f) => sum(Object.keys(SHIP_PRICE), (k) => (f.ships[k] ?? 0) * SHIP_PRICE[k] / SHIP_PRICE.cogs));
const inGame = (state, code) => state.countries[code].out == null;

// every country's standing today: { code: { standing, prosperity, land, people, wealth, research, army, navy } }, the measures as
// shares of the world's (0-1) — land and people as victory counts them, a subject's for its overlord too; wealth what its land
// yields a year (tax, its capitals', silver: economy.js, settlementMoney), before upkeep and interest — gross, so that an army paid
// for or dismissed does not swing it, the army being counted on its own; army and navy the averages kept in `avg` (military power;
// ships at their price, a cog 1). Wealth, army and navy count a subject's for its overlord too, as land does — a vassal's whole, a
// protectorate's half, up the chain (TODO.md #91: a realm of vassals scores as one of provinces) — and so does the wealth per head;
// research is its own alone, knowledge being nobody's to hold for another. A country out of the game stands at 0.
function standings(game, avg) {
    const st = game.state, table = scores(st), codes = Object.keys(table).filter((c) => inGame(st, c));
    const raw = {};
    for (const c of codes) {
        const own = popOf(st, c);
        raw[c] = { land: table[c].settlements, people: table[c].pop, wealth: own > 0 ? economyOf(game, c).settlementMoney : 0,
            research: sum(st.countries[c].techs, techWorth), army: avg.army[c] ?? 0, navy: avg.navy[c] ?? 0, own };
    }
    // a subject's wealth, army, navy and people (for the wealth per head) added to each overlord up its chain, at a vassal's 1 and a
    // protectorate's ½ a step, as scores() counts its land — from what each has of its own, so that none is counted twice over
    const mine = Object.fromEntries(codes.map((c) => [c, { wealth: raw[c].wealth, army: raw[c].army, navy: raw[c].navy, own: raw[c].own }]));
    for (const c of codes) {
        let x = st.countries[c], share = 1;
        for (let guard = 0; x.overlord && raw[x.overlord] && guard < 16; guard++) {
            share *= x.subjectKind === "vassal" ? 1 : 0.5;
            for (const k of ["wealth", "army", "navy", "own"]) raw[x.overlord][k] += share * mine[c][k];
            x = st.countries[x.overlord];
        }
    }
    const total = {};
    for (const k of [...SCORE_MEASURES, "own"]) total[k] = sum(codes, (c) => raw[c][k]);
    const perHead = total.own > 0 ? total.wealth / total.own : 0;
    const out = {};
    for (const c of Object.keys(table)) {
        const r = raw[c], row = { standing: 0, prosperity: 1 };
        for (const k of SCORE_MEASURES) row[k] = r && total[k] > 0 ? r[k] / total[k] : 0;
        if (r) {
            row.prosperity = r.own > 0 && perHead > 0 ? Math.min(PROSPERITY_MAX, Math.max(PROSPERITY_MIN, Math.sqrt(r.wealth / r.own / perHead))) : 1;
            row.standing = row.prosperity * sum(SCORE_MEASURES, (k) => SCORE_WEIGHTS[k] * row[k]);
        }
        out[c] = row;
    }
    return out;
}

// the month's score (day.js, on the first of the month; Game.create, as the game begins): the army and navy averages move a
// 120th of the way to today's, then every country's standing and its points — standing + SCORE_GAIN × (standing − its standing at the
// start); a country risen since the start (from rebels: RULES.md §11) starts from its standing the first month it is counted, so that
// only what it gains after counts again — not the land it rose with (the Peasant Republic of Hangzhou, Ming's rebels, would
// otherwise count all China as gained)
export function scoreMonth(game) {
    const st = game.state;
    if (!st.score) return;
    const { army, navy } = st.score;
    for (const c of Object.keys(st.countries)) {
        if (isRebel(st, c) || !inGame(st, c)) continue;
        const a = militaryPowerOf(st, c), n = navyOf(st, c);
        army[c] = army[c] === undefined ? a : army[c] + (a - army[c]) / SCORE_MONTHS;
        navy[c] = navy[c] === undefined ? n : navy[c] + (n - navy[c]) / SCORE_MONTHS;
    }
    // every country's economy, power and score asked once (memo.js): nothing changes while they are read
    const now = withMemo(() => standings(game, st.score)), table = {};
    for (const [c, row] of Object.entries(now)) {
        if (st.score.start[c] === undefined && row.standing > 0) st.score.start[c] = row.standing;
        const start = st.score.start[c] ?? 0;
        table[c] = { ...row, start, points: row.standing + SCORE_GAIN * (row.standing - start) };
    }
    st.score.table = table;
}

// a scored game's score as it begins (Game.create), or as a game saved without one takes it up (Game.restore: `start`, the same
// game as it began): its standings then are the start every gain is counted from
export function startScore(game, start = game) {
    if (!game.map.scenario.victory?.score) return;
    const first = { army: {}, navy: {} };
    for (const c of Object.keys(start.state.countries)) if (!isRebel(start.state, c)) { first.army[c] = militaryPowerOf(start.state, c); first.navy[c] = navyOf(start.state, c); }
    const at = standings(start, first);
    game.state.score = { start: Object.fromEntries(Object.entries(at).map(([c, r]) => [c, r.standing])), army: {}, navy: {}, table: {} };
    scoreMonth(game);
}
