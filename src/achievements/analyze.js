// What each person did in one finished game, found by playing it over from its log (design.md, "Achievements"): the game is
// made from its seed and humans and each day's logged commands applied before the day advances, as the worker did and as the
// replay page does (public/js/replayer.js), and the events are watched for each person's country. Pure apart from the engine:
// it runs in a worker thread (worker.js) and is tested in Node.
//
// A seat counts only up to the day its person quit (after that the computer played the country), and follows the country its
// person rules — after a union (RULES.md §10), the one theirs became part of; after leading a revolt or an event's new country
// (RULES.md §11, the "led" event), the one they lead. A scenario's own goals count only up to the day a seat's country was in a union,
// the one that joined and the one it joined alike — the union pools their lands, and could hand them anything — and those that need
// the end (win, survive, keep, a faith) not at all; the regular ones go on. The answer:
//   { ok, error?, why, seats: { <country>: { feats: [key], captures, battles, union } } }
// where `feats` are the regular achievements earned in the game (catalogue.js; those that need the win among them) and the
// scenario's own, and `why` is how the game was won ("reached" or "end"). A game that cannot be played over exactly — its log
// refused, or its final state not the stored one — answers ok: false, and is awarded only what the results say.
//
// A game still going may be played over the same way up to its last saved day (`progress`: TODO.md #79, the button that checks what a
// person has earned so far): no fingerprint to compare, and none of what needs the end — a win, surviving, keeping, a faith at the end.
import { Game, START_YEAR, YEAR_DAYS, fingerprint, techsIn } from "../engine/index.js";
import { BY_KEY as A, scenarioAchievements } from "./catalogue.js";

const SEA = new Set(["naval", "strait"]);
const LAND = (e) => !SEA.has(e.kind) && e.kind !== "post";

// job: { scenarioId, scenario, seed, humans: [code], length, log: [{ day, cmd }], endDay, resultHash, seats: [{ country, quitDay }] }
export function analyzeGame(job) {
    const { scenario, log } = job;
    const game = Game.create(scenario, { seed: job.seed, humans: job.humans, length: job.length ?? "normal" });
    const capitals = new Map(scenario.countries.map((c) => [c.code, c.capital]));
    const goals = scenarioAchievements(job.scenarioId, scenario);
    const allTechs = Object.keys(techsIn(game));                  // (the map's tree: World 1440's has its own too)
    const seats = new Map(job.seats.map((s) => [s.country, {
        code: s.country,                    // the country it rules now
        quitDay: s.quitDay ?? Infinity, feats: new Set(), captures: 0, cored: 0, lostAny: false, lostCapital: false,
        unionDay: Infinity,                 // the day its country was first in a union: the scenario's own goals stop counting
        met: new Map(),                     // scenario achievement key -> clause -> the first day it was met
    }]));
    let why = null, winner = null;
    // every faith a country had at some time in the game: the start's, and Protestant once one turns (a "none" goal needs it there)
    const faiths = new Set(Object.values(game.state.countries).map((c) => c.religion).filter(Boolean));
    const lastTaker = new Map();            // country -> who last took a settlement of its
    const bands = new Map();                // rebels -> the country they rose in

    const note = (seat, key, clause, day) => { if (day >= seat.unionDay) return; const m = seat.met.get(key) ?? new Map(); if (!m.has(clause)) m.set(clause, day); seat.met.set(key, m); };
    const holds = (code, ids) => ids.every((id) => game.state.settlements[id]?.owner === code);

    function watch(events) {
        const st = game.state;
        let owners = false, subjects = false;
        for (const e of events) {
            if (e.type === "capture") { lastTaker.set(e.from, e.to); owners = true; }
            if (e.type === "integrated") { owners = true; subjects = true; }
            if (e.type === "peace") {
                owners = true; subjects = true;
                for (const id of e.terms?.take ?? []) lastTaker.set(e.with, e.country);
                for (const id of e.terms?.give ?? []) lastTaker.set(e.country, e.with);
            }
            if (e.type === "subject" || e.type === "freedom") subjects = true;
            if (e.type === "victory") { why = e.why; winner = e.country; }
            if (e.type === "reformation") faiths.add("protestant");
            if (e.type === "union") {
                owners = true; subjects = true;
                for (const s of seats.values()) if (s.code === e.with || s.code === e.country) { s.unionDay = Math.min(s.unionDay, e.day); s.code = e.country; }
            }
            if (e.type === "uprising") bands.set(e.rebels, e.country);
            for (const s of seats.values()) {
                const code = s.code;
                if (e.day >= s.quitDay) continue;
                const mine = (side) => side?.countries?.includes(code);
                const won = e.type === "battle" && ((e.winner === "a" && mine(e.a)) || (e.winner === "b" && mine(e.b)));
                switch (e.type) {
                    case "capture":
                        if (e.to === code) {
                            s.captures++;
                            if (e.from !== code && capitals.get(e.from) === e.settlement) s.feats.add("capital_punishment");
                            if (s.captures >= A.warlord.n) s.feats.add("warlord");
                        }
                        if (e.from === code) { s.lostAny = true; if (capitals.get(code) === e.settlement) s.lostCapital = true; }
                        break;
                    case "peace": {
                        // the side named first takes `take` and gives `give`
                        const lost = e.country === code ? e.terms?.give ?? [] : e.with === code ? e.terms?.take ?? [] : [];
                        const got = e.country === code ? e.terms?.take ?? [] : e.with === code ? e.terms?.give ?? [] : [];
                        if (lost.length) { s.lostAny = true; if (lost.includes(capitals.get(code))) s.lostCapital = true; }
                        if (got.length >= A.diktat.n) s.feats.add("diktat");
                        break;
                    }
                    case "eliminated":
                        if (lastTaker.get(e.country) === code) {
                            s.feats.add("kingslayer");
                            for (const g of goals) if (g.goal.eliminate?.includes(e.country)) note(s, g.key, `eliminate ${e.country}`, e.day);
                        }
                        break;
                    case "battle":
                        if (!won) break;
                        s.battles = (s.battles ?? 0) + 1;
                        if (SEA.has(e.kind)) s.feats.add("admiral");
                        if (LAND(e)) {
                            const [me, them] = e.winner === "a" ? [e.a, e.b] : [e.b, e.a];
                            if (me.men > 0 && them.men >= A.against_the_odds.n * me.men) s.feats.add("against_the_odds");
                        }
                        if (e.kind === "relief") s.feats.add("relief");
                        if (e.kind === "storm" && e.winner === "a" && e.a.cannons > 0) s.feats.add("thunder");
                        break;
                    case "led":
                        if (e.from !== code) break;
                        // (one's own peasants: a revolt staged, or a scenario's rising in one's own country)
                        if (bands.get(e.country) === code) s.feats.add("jacquerie");
                        break;
                    case "risen":
                        if (e.country !== code) break;
                        s.feats.add("peasant_republic");
                        if (e.world) s.feats.add("workers_of_the_world");
                        break;
                    case "proclaimed":
                        if (e.country !== code) break;
                        s.feats.add("proclaimed");
                        for (const g of goals) if (g.goal.proclaim === e.region) note(s, g.key, "proclaim", e.day);
                        break;
                    case "cored":
                        if (e.country === code && ++s.cored >= A.rightful.n) s.feats.add("rightful");
                        break;
                    case "tech":
                        if (e.country === code && allTechs.every((t) => st.countries[code].techs.includes(t))) s.feats.add("scholar");
                        break;
                    case "reformation":
                        if (e.country !== code) break;
                        for (const g of goals) if (g.goal.reform) note(s, g.key, "reform", e.day);
                        break;
                    case "empire":
                        if (e.country !== code) break;
                        for (const g of goals) if (g.goal.empire && e.joined >= g.goal.empire) note(s, g.key, "empire", e.day);
                        break;
                }
            }
            // the person now leads the band or the new country (after its own feats are seen, above)
            if (e.type === "led") for (const s of seats.values()) if (s.code === e.from) s.code = e.country;
        }
        // what is checked against the state: subjects held at once, settlements held at once
        for (const s of seats.values()) {
            const code = s.code;
            if (st.day >= s.quitDay) continue;
            if (subjects && Object.values(st.countries).filter((c) => c.overlord === code && (c.out ?? null) === null).length >= A.overlord.n) s.feats.add("overlord");
            if (owners || st.day === 0) for (const g of goals) if (g.goal.hold && holds(code, g.goal.hold)) note(s, g.key, "hold", st.day);
        }
    }

    // play it over: each day's commands, then the day — and the commands of the last day, should a command have ended it
    let next = 0, error = null;
    watch([]);
    const apply = () => {
        for (; next < log.length && log[next].day === game.day; next++) {
            const r = game.command(log[next].cmd);
            if (!r.ok) throw Object.assign(new Error(r.error), { refused: true });
            watch(r.events);
        }
    };
    try {
        while (game.day < job.endDay) { apply(); watch(game.advance()); }
        apply();
        if (next < log.length) error = "refused";
        else if (job.resultHash && fingerprint(game.snapshot()) !== job.resultHash) error = "mismatch";
    } catch (err) {
        error = err.refused ? "refused" : "threw";
    }
    if (error) return { ok: false, error, day: game.day };

    // what needs the end: the win, the scenario's own
    const st = game.state, byDay = (year) => (year - START_YEAR) * YEAR_DAYS;
    const out = {};
    for (const [seat, s] of seats) {
        const code = s.code, stayed = s.quitDay === Infinity, won = stayed && winner === code;
        // (a person's rebel band, crushed, is gone from the state altogether)
        const alive = stayed && Boolean(st.countries[code]) && (st.countries[code].out ?? null) === null;
        if (won) {
            if (why === "reached") s.feats.add("by_the_sword");
            if (!s.lostAny) s.feats.add("unbroken");
            if (s.lostCapital) s.feats.add("comeback");
            if (st.countries[code]?.world) s.feats.add("world_revolution");
        }
        for (const g of goals) {
            const goal = g.goal, met = s.met.get(g.key) ?? new Map();
            if (goal.as && !goal.as.includes(seat)) continue;                   // the country the person began as
            const atEnd = goal.win || goal.survive || goal.keep || goal.faith || goal.none;
            if (job.progress && atEnd) continue;                                 // (the end is not yet)
            if (atEnd && s.unionDay !== Infinity) continue;                      // (a union's end is not the seat's own)
            if ((goal.win && !won) || (goal.survive && !alive) || (goal.keep && !(stayed && holds(code, goal.keep)))) continue;
            // faith at the end: the person's country's, and a faith gone — that had been there
            if (goal.faith && !(stayed && st.countries[code]?.religion === goal.faith)) continue;
            if (goal.none && !(faiths.has(goal.none) && !Object.values(st.countries).some((c) => !c.rebel && (c.out ?? null) === null && c.religion === goal.none))) continue;
            const clauses = [...(goal.reform ? ["reform"] : []), ...(goal.proclaim ? ["proclaim"] : []), ...(goal.hold ? ["hold"] : []), ...(goal.empire ? ["empire"] : []), ...(goal.eliminate ?? []).map((c) => `eliminate ${c}`)];
            if (!clauses.every((c) => met.has(c))) continue;
            const when = Math.max(0, ...clauses.map((c) => met.get(c)), ...(goal.win ? [st.day] : []));
            if (goal.by && when >= byDay(goal.by)) continue;
            s.feats.add(g.key);
        }
        out[seat] = { feats: [...s.feats], captures: s.captures, battles: s.battles ?? 0, union: s.unionDay !== Infinity };
    }
    return { ok: true, why, seats: out };
}
