// The score (RULES.md §10, The score; victory.js): a scenario that scores the end is won at the end year by the highest score — a
// country's share of the world, times its wealth per head, plus its gain since the start — not by the most settlements.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../../src/engine/index.js";
import { dayOf } from "../../src/engine/calendar.js";
import { SCORE_GAIN, SCORE_MEASURES, scoreMonth, scores, techWorth } from "../../src/engine/victory.js";
import { viewFor } from "../../src/game/view.js";
import { rankHumans } from "../../src/game/results.js";
import { tinyScenario } from "../helpers/tiny.js";

const scored = () => { const sc = tinyScenario(); sc.victory = { ...sc.victory, score: true }; return sc; };
// settlement `id` and its garrison to `code`, as if taken long ago
function give(game, id, code) {
    const s = game.state.settlements[id];
    s.owner = code;
    s.cores = [code];
    game.state.armies[id].owner = code;
}

test("a scored game begins with every country's standing, and its score is its standing", () => {
    const game = Game.create(scored());
    const { start, table } = game.state.score;
    assert.deepEqual(Object.keys(table).sort(), ["AAA", "BBB", "CCC", "DDD", "EEE"]);
    for (const [c, r] of Object.entries(table)) {
        assert.ok(Math.abs(r.points - r.standing) < 1e-9 && Math.abs(r.standing - start[c]) < 1e-9, c);
        assert.ok(r.prosperity >= 0.5 && r.prosperity <= 2);
    }
    for (const k of ["land", "people", "wealth", "research", "army"]) assert.ok(Math.abs(Object.values(table).reduce((n, r) => n + r[k], 0) - 1) < 1e-9, k);
    assert.equal(Object.values(table).reduce((n, r) => n + r.navy, 0), 0);          // nobody has a ship
    assert.ok(table.AAA.standing > table.BBB.standing && table.BBB.standing > table.EEE.standing);
    assert.equal(scores(game.state).AAA.points, table.AAA.points);
    // a scenario that does not score keeps no score
    assert.equal(Game.create(tinyScenario()).state.score, undefined);
    assert.equal(scores(Game.create(tinyScenario()).state).AAA.points, undefined);
});

test("a gain counts twice: the standing now and what it gained", () => {
    const game = Game.create(scored());
    const before = game.state.score.table.EEE.standing;
    give(game, 7, "EEE");
    scoreMonth(game);
    const r = game.state.score.table.EEE;
    assert.ok(r.standing > before);
    assert.ok(Math.abs(r.points - (r.standing + SCORE_GAIN * (r.standing - before))) < 1e-9);
    assert.ok(game.state.score.table.DDD.points < 0);                                // lost everything it had
});

test("the army is averaged: a month's buying moves it a 120th of the way", () => {
    const game = Game.create(scored());
    const was = game.state.score.army.BBB;                                           // 800 swords in Four, 400 in Five
    assert.equal(was, 1200);
    game.state.armies[4].men.swords += 8000;
    scoreMonth(game);
    assert.ok(Math.abs(game.state.score.army.BBB - (1200 + 8000 / 120)) < 1e-9);
});

test("at the end year the highest score wins, not the most settlements", () => {
    for (const score of [false, true]) {
        const sc = score ? scored() : tinyScenario();
        const game = Game.create(sc);
        give(game, 7, "EEE");                                                         // EEE triples; AAA keeps its three
        give(game, 6, "EEE");
        game.state.day = dayOf(sc.victory.endYear) - 1;
        game.advance();
        assert.equal(game.state.winner, score ? "EEE" : "AAA", score ? "scored" : "settlements");
    }
});

test("techs are worth their cost; the arms of the start what a people without them pays", () => {
    assert.equal(techWorth("muskets"), 3.5);
    assert.equal(techWorth("swords"), 1);
    assert.equal(techWorth("cannons"), 1.5);
    assert.equal(techWorth("pikes"), 0);
    assert.equal(techWorth("stone"), 0);
});

test("a scored game saved without its score takes it up from the same game as it began", () => {
    const sc = scored();
    const game = Game.create(sc, { seed: 7 });
    const start = { ...game.state.score.start };
    give(game, 7, "EEE");
    const snap = JSON.parse(game.snapshot());
    delete snap.score;
    const back = Game.restore(sc, snap);
    assert.deepEqual(back.state.score.start, start);
    assert.ok(back.state.score.table.EEE.points > back.state.score.table.EEE.standing);
});

test("everyone sees each country's points; only its own player what they are made of", () => {
    const game = Game.create(scored());
    const v = viewFor(game.state, "AAA");
    assert.deepEqual(Object.keys(v.score.table.BBB), ["points"]);
    assert.ok(Math.abs(v.score.table.BBB.points - game.state.score.table.BBB.points) < 0.01);
    for (const k of SCORE_MEASURES) assert.equal(typeof v.countries.AAA.score[k], "number");
    assert.equal(v.countries.BBB.score, undefined);
    assert.equal(viewFor(Game.create(tinyScenario()).state, "AAA").score, null);
});

test("a finished scored game ranks its people by score", () => {
    const seats = [{ country: "AAA" }, { country: "EEE" }];
    const table = { AAA: { settlements: 3, pop: 40000, points: 30 }, EEE: { settlements: 2, pop: 20000, points: 35 } };
    assert.deepEqual(rankHumans(seats, table).map((r) => r.country), ["EEE", "AAA"]);
    const plain = { AAA: { settlements: 3, pop: 40000 }, EEE: { settlements: 2, pop: 20000 } };
    assert.deepEqual(rankHumans(seats, plain).map((r) => r.country), ["AAA", "EEE"]);
});

test("a country risen in the game starts from its standing the month it is first counted: only what it gains after counts again", async () => {
    const { makeCountry } = await import("../../src/engine/state.js");
    const game = Game.create(scored()), st = game.state;
    st.countries.REB = makeCountry({ code: "REB", name: "Peasant Republic", capital: 7, treasury: 0 });
    give(game, 7, "REB");
    scoreMonth(game);
    const first = st.score.table.REB;
    assert.ok(first.standing > 0);
    assert.equal(st.score.start.REB, first.standing);
    assert.ok(Math.abs(first.points - first.standing) < 1e-9);
    give(game, 8, "REB");
    scoreMonth(game);
    const r = st.score.table.REB;
    assert.ok(Math.abs(r.points - (r.standing + SCORE_GAIN * (r.standing - first.standing))) < 1e-9);
});

test("a subject counts for its overlord in wealth, army and navy as in land — a vassal whole, a protectorate half — not in research", async () => {
    const { setSubject } = await import("../../src/engine/diplomacy.js");
    const measure = (kind) => {
        const game = Game.create(scored());
        if (kind) setSubject(game, "DDD", "AAA", kind, []);
        scoreMonth(game);
        return game.state.score.table.AAA;
    };
    const free = measure(null), vassal = measure("vassal"), protectorate = measure("protectorate");
    for (const k of ["wealth", "army"]) {
        assert.ok(vassal[k] > protectorate[k] && protectorate[k] > free[k], `${k}: a vassal counts more than a protectorate, which counts more than none`);
    }
    assert.ok(Math.abs(vassal.research - free.research) < 0.05, "research: its own alone");
});
