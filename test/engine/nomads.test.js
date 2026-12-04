// Nomads (RULES.md §2, Nomads; nomads.js): half the tax, half again the levy until the guns have spread, walls twice as strong
// against them in a storm and a siege (the edge lost once half its neighbours by land know arquebuses) — and settling down, for good, once they hold 5 settlements.
import test from "node:test";
import assert from "node:assert/strict";
import { CAPITAL_SOLDIERS } from "../../src/engine/costs.js";
import { armyCapOf, economyOf, siegeDays } from "../../src/engine/index.js";
import { landNeighbours, nomadsMonth } from "../../src/engine/nomads.js";
import { tinyGame, setArmy, runTo, order, rig, refused } from "../helpers/tiny.js";

const nomadic = (code = "AAA") => tinyGame(1, (sc) => { sc.countries.find((c) => c.code === code).nomad = true; });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test("a nomad people pays three quarters of the tax, its capital's own money in full, and raises half again the men", () => {
    const game = nomadic(), plain = tinyGame();
    const e = economyOf(game, "AAA"), p = economyOf(plain, "AAA");
    close(e.settlementMoney - e.capitalMoney, 0.75 * (p.settlementMoney - p.capitalMoney));
    close(armyCapOf(game.state, "AAA") - CAPITAL_SOLDIERS, 1.5 * (armyCapOf(plain.state, "AAA") - CAPITAL_SOLDIERS));
    assert.equal(game.state.countries.BBB.nomad, undefined, "no such key for anyone else");
});

test("once arquebuses are known by half its neighbours by land, the levy is everyone's — for good", () => {
    const game = nomadic("BBB"), plain = tinyGame(), st = game.state, events = [];
    assert.deepEqual(landNeighbours(game, "BBB"), ["AAA", "CCC"]);         // Two and Three by road; Six by road from Four
    st.countries.DDD.techs.push("arquebuses");                              // no neighbour: nothing
    nomadsMonth(game, events);
    assert.equal(st.countries.BBB.nomadGuns, undefined);
    st.countries.CCC.techs.push("arquebuses");                              // 1 of 2: half
    st.day = 31;
    nomadsMonth(game, events);
    assert.deepEqual([st.countries.BBB.nomadGuns, events.map((e) => e.type)], [31, ["nomadGuns"]]);
    close(armyCapOf(st, "BBB"), armyCapOf(plain.state, "BBB"));
    st.countries.CCC.techs.pop();
    nomadsMonth(game, events);
    assert.equal(st.countries.BBB.nomadGuns, 31, "lost for good");
});

test("walls hold twice as long against a nomad's siege, an unwalled town no longer", () => {
    const game = nomadic(), five = game.state.settlements[5];
    const days = (by) => siegeDays(game, five, 0, by);
    assert.equal(days("AAA"), days("CCC"));
    five.walls = true;
    assert.equal(days("AAA"), 2 * days("CCC"));
});

test("storming walls, a nomad finds their defence counted twice", () => {
    const storm = (game) => {
        order(game, { type: "declareWar", country: "AAA", target: "BBB" });
        order(game, { type: "move", country: "AAA", army: 3, to: "P1" });
        runTo(game, 91);
        setArmy(game, 3, { swords: 300 });
        game.state.settlements[5].walls = true;
        order(game, { type: "move", country: "AAA", army: 3, to: 5 });
        runTo(game, 182);
        rig(game, 4, 4, 5, 5);
        return order(game, { type: "storm", country: "AAA", army: 3 }).find((e) => e.type === "battle");
    };
    const n = storm(nomadic()), p = storm(tinyGame());
    assert.equal(n.a.power, p.a.power);
    close(n.b.power, 2 * p.b.power);
});

test("a nomad people settles down once it holds 5 settlements: for good, full tax", () => {
    const game = nomadic(), st = game.state;
    assert.match(refused(game, { type: "settleDown", country: "AAA" }), /once it holds 5 settlements: you hold 3/);
    assert.match(refused(game, { type: "settleDown", country: "BBB" }), /only a nomad people/);
    st.settlements[4].owner = "AAA"; st.settlements[5].owner = "AAA";
    const events = order(game, { type: "settleDown", country: "AAA" });
    assert.deepEqual(events.filter((e) => e.type === "settled").map((e) => e.country), ["AAA"]);   // (BBB, left with nothing, is out)
    assert.equal(st.countries.AAA.nomad, undefined);
    assert.match(refused(game, { type: "settleDown", country: "AAA" }), /only a nomad people/);
});
