// A commercial economy (RULES.md §2; commerce.js): where a scenario's Society says so, from 1500, with a market in a quarter of one's
// settlements; the tax grows 2% a year up to 50%, the Feudal levy is gone, uprisings likelier for 10 years.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, economyOf } from "../../src/engine/index.js";
import { dayOf } from "../../src/engine/calendar.js";
import { commerceBonus, commerceError, commerceUnrest } from "../../src/engine/commerce.js";
import { viewFor } from "../../src/game/view.js";
import { createAI } from "../../src/ai/index.js";
import { order, refused, tinyScenario } from "../helpers/tiny.js";

const withCommerce = (leans = []) => { const sc = tinyScenario(); sc.commerce = { leans }; return sc; };

test("from 1500, with a market in a quarter of one's settlements", () => {
    const game = Game.create(withCommerce());
    assert.match(refused(game, { type: "adoptCommerce", country: "AAA" }), /from 1500/);
    game.state.day = dayOf(1500);
    assert.match(refused(game, { type: "adoptCommerce", country: "AAA" }), /a quarter of your settlements: 1, and you have 0/);
    game.state.settlements[2].market = true;
    assert.equal(commerceError(game, "AAA"), null);
    const events = order(game, { type: "adoptCommerce", country: "AAA" });
    assert.deepEqual(events.map((e) => e.type), ["commerce", "law"]);              // from the Feudal levy to a Standing army at once
    assert.equal(game.state.countries.AAA.law, "standing");
    assert.match(refused(game, { type: "adoptCommerce", country: "AAA" }), /adopted already/);
    assert.match(refused(game, { type: "setLaw", country: "AAA", law: "feudal" }), /Feudal levy is gone/);
    // a map without it
    const plain = Game.create(tinyScenario());
    plain.state.day = dayOf(1500);
    plain.state.settlements[2].market = true;
    assert.match(refused(plain, { type: "adoptCommerce", country: "AAA" }), /no commercial economy/);
});

test("the tax yields 2% more a year, up to 50%; uprisings likelier for 10 years", () => {
    const game = Game.create(withCommerce()), st = game.state, c = st.countries.AAA;
    st.day = dayOf(1500);
    st.settlements[2].market = true;
    const before = economyOf(game, "AAA").settlementMoney;
    order(game, { type: "adoptCommerce", country: "AAA" });
    // the Standing army's 3% off, nothing gained yet
    assert.ok(Math.abs(economyOf(game, "AAA").settlementMoney - (before - 10000) * 0.97 - 10000 * 0.97) < 1e-6);
    assert.equal(commerceUnrest(st, c), 0.1);
    st.day = dayOf(1510);
    assert.equal(commerceBonus(st, c), 0.2);
    assert.equal(commerceUnrest(st, c), 0);
    st.day = dayOf(1540);
    assert.equal(commerceBonus(st, c), 0.5);
    // on the tax only: the capital's own money is not grown
    const e = economyOf(game, "AAA");
    assert.ok(Math.abs((e.settlementMoney - e.capitalMoney) - ((before - 10000) * 0.97 * 1.5)) < 1e-6);
});

test("everyone sees who adopted it", () => {
    const game = Game.create(withCommerce());
    game.state.day = dayOf(1500);
    game.state.settlements[2].market = true;
    order(game, { type: "adoptCommerce", country: "AAA" });
    assert.equal(viewFor(game.state, "BBB").countries.AAA.commerce, dayOf(1500));
    assert.equal(viewFor(game.state, "BBB").countries.BBB.commerce, undefined);
});

test("the computer adopts it at once where its scenario says it took hold, and never asks for the Feudal levy after", () => {
    const game = Game.create(withCommerce(["AAA"])), ai = createAI({ seed: 1, humans: [] });
    game.state.day = dayOf(1500);
    for (const id of [1, 2, 4]) game.state.settlements[id].market = true;
    let adopted = {};
    for (let d = 0; d < 60; d++) {
        for (const o of ai.orders(game, [])) {
            const r = game.command({ ...o.cmd, country: o.country });
            if (o.cmd.type === "adoptCommerce" && r.ok) adopted[o.country] = true;
            if (o.cmd.type === "setLaw") assert.ok(!(o.cmd.law === "feudal" && game.state.countries[o.country].commerce != null), "feudal asked for");
        }
        game.advance();
    }
    assert.deepEqual(Object.keys(adopted), ["AAA"]);                                 // BBB has its markets but no lean, and it is 1500
});

test("never for a people without steel, until it has learnt it", () => {
    const game = Game.create(withCommerce());
    const c = game.state.countries.AAA;
    c.arms = 0.8;
    c.techs = c.techs.filter((t) => t !== "swords" && t !== "pikes");
    game.state.day = dayOf(1500);
    game.state.settlements[2].market = true;
    assert.match(refused(game, { type: "adoptCommerce", country: "AAA" }), /without steel/);
    c.techs.push("swords", "pikes");
    assert.equal(commerceError(game, "AAA"), null);
});
