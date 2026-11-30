// A game: the map, the state, and the log of every command applied, with the day it was applied on. The one
// object the server, the browser, tests and tools hold. A game replays exactly from its seed and its log, and a
// snapshot carries on exactly where it was taken.

import { applyCommand } from "./commands.js";
import { advanceDay } from "./day.js";
import { applyStart } from "./diplomacy.js";
import { startEmpire } from "./empire.js";
import { buildMap } from "./map.js";
import { startScore, victoryFor } from "./victory.js";
import { researchMonth } from "./research.js";
import { FORMAT, RULES_VERSION, initialState } from "./state.js";

export class Game {
    constructor(map, state) {
        this.map = map;
        this.state = state;
        this.log = [];
    }

    // `humans`: the countries people play; a proposal to one waits for its player, to the others the computer answers
    // `length`: "normal", the scenario's victory, "long" or "short" (victory.js)
    static create(scenario, { seed = 1, humans = [], length = "normal" } = {}) {
        const map = buildMap(scenario);
        const game = new Game(map, initialState(map, seed, humans));
        game.state.victory = victoryFor(scenario, length);
        game.state.empire = startEmpire(scenario);         // the Emperor of the start, and the first election 25 years on
        applyStart(game);                                  // the wars and agreements the scenario opens with
        researchMonth(game);                               // where the scenario has them, every country's rivals and what it may learn
        startScore(game);                                  // where the end is scored, every country's standing as it begins
        return game;
    }

    // from a snapshot (a string or a parsed object) of a game on the same scenario
    static restore(scenario, snapshot) {
        const state = JSON.parse(typeof snapshot === "string" ? snapshot : JSON.stringify(snapshot));
        if (state.format !== FORMAT) throw new Error(`snapshot format ${state.format}, this engine reads ${FORMAT}`);
        if (state.rulesVersion !== RULES_VERSION) throw new Error(`snapshot of rules version ${state.rulesVersion}, this engine plays ${RULES_VERSION}`);
        const game = new Game(buildMap(scenario), state);
        // a scored game saved before it kept its score: the start counted from the same game as it began
        if (scenario.victory?.score && !state.score) startScore(game, Game.create(scenario, { seed: state.seed, humans: state.humans }));
        return game;
    }

    get day() {
        return this.state.day;
    }

    // apply a command now, before the next day; logged if accepted
    command(cmd) {
        const result = applyCommand(this, cmd);
        if (result.ok) this.log.push({ day: this.state.day, cmd: JSON.parse(JSON.stringify(cmd)) });
        return result;
    }

    // one day on; returns its events
    advance() {
        return advanceDay(this);
    }

    snapshot() {
        return JSON.stringify(this.state);
    }
}

// a game rebuilt from its seed and command log, up to `untilDay`: each day's commands are applied, then the day
// is advanced, exactly as when it was played
export const replay = (scenario, seed, log, untilDay, humans = [], length = "normal") => carryOn(Game.create(scenario, { seed, humans, length }), log, untilDay);

// the same from a snapshot: `log` holds the commands applied on or after the snapshot's day
export const resume = (scenario, snapshot, log, untilDay) => carryOn(Game.restore(scenario, snapshot), log, untilDay);

function carryOn(game, log, untilDay) {
    let i = log.findIndex((e) => e.day >= game.day);
    if (i < 0) i = log.length;
    for (;;) {
        for (; i < log.length && log[i].day === game.day; i++) {
            const r = game.command(log[i].cmd);
            if (!r.ok) throw new Error(`replay: day ${game.day}: ${r.error}`);
        }
        if (game.day >= untilDay) return game;
        game.advance();
    }
}
