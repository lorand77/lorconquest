// The Atlantic trade (RULES.md §6; atlantic.js): while plantations are worked, the listed towns lose people in proportion to the
// worked plantations' money, at most 2% of theirs a year; six in seven reach the plantations and a third of them stay, shared by money; nobody is
// taken while none is worked, nor on a map without the list. On the tiny map 7 and 8 are the towns taken from, 2 and 3 AAA's plantations.
import test from "node:test";
import assert from "node:assert/strict";
import { ATLANTIC_ARRIVE, ATLANTIC_MAX, ATLANTIC_MONEY, ATLANTIC_STAY, atlanticYear } from "../../src/engine/atlantic.js";
import { describeEvent } from "../../src/engine/index.js";
import { tinyGame } from "../helpers/tiny.js";

const trade = ({ list = true, money = [20000, 10000] } = {}) => tinyGame(1, (sc) => {
    if (list) sc.atlantic = [7, 8];
    Object.assign(sc.settlements.find((s) => s.id === 2), { crop: "sugar", cropMoney: money[0], cropFrom: 1440 });
    Object.assign(sc.settlements.find((s) => s.id === 3), { crop: "sugar", cropMoney: money[1], cropFrom: 1441 });
});
const pops = (st) => [2, 3, 7, 8].map((id) => st.settlements[id].pop);

test("no plantation worked, nobody taken: AAA neither sails for the Indies nor has a commercial economy", () => {
    const game = trade(), before = pops(game.state), events = [];
    atlanticYear(game, events);
    assert.deepEqual([pops(game.state), events], [before, []]);
});

test("worked plantations draw people from the listed towns, by their money, and six in seven arrive, shared by money", () => {
    const game = trade(), st = game.state;
    st.countries.AAA.indies = true;
    const events = [];
    atlanticYear(game, events);                                   // 1440: only 2's crop has begun
    const taken = 20000 / ATLANTIC_MONEY;
    assert.deepEqual(pops(st).map(Math.round), [Math.round(10000 + taken * ATLANTIC_ARRIVE * ATLANTIC_STAY), 10000, Math.round(10000 - taken / 2), Math.round(10000 - taken / 2)]);
    assert.deepEqual([events[0].type, events[0].taken, events[0].countries], ["atlantic", Math.round(taken), ["AAA", "DDD", "EEE"]]);
    assert.match(describeEvent(game.map, events[0], st), /the Atlantic trade: 133 people taken from West and Central Africa this year, 114 reaching the plantations alive/);
    // a year on, both crops worked: shared two to one
    st.day = 365;
    const p2 = st.settlements[2].pop, p3 = st.settlements[3].pop;
    atlanticYear(game, []);
    const arrived = 30000 / ATLANTIC_MONEY * ATLANTIC_ARRIVE * ATLANTIC_STAY;          // (under the 2% cap)
    assert.ok(Math.abs(st.settlements[2].pop - p2 - arrived * 2 / 3) < 1e-6 && Math.abs(st.settlements[3].pop - p3 - arrived / 3) < 1e-6);
});

test("at most 2% of the listed towns' people a year; and nothing on a map without the list", () => {
    const game = trade({ money: [10000000, 0] }), st = game.state;
    st.countries.AAA.indies = true;
    const pool = st.settlements[7].pop + st.settlements[8].pop;
    atlanticYear(game, []);
    assert.ok(Math.abs(pool - st.settlements[7].pop - st.settlements[8].pop - ATLANTIC_MAX * pool) < 1e-6);
    const plain = trade({ list: false });
    plain.state.countries.AAA.indies = true;
    const before = pops(plain.state);
    atlanticYear(plain, []);
    assert.deepEqual(pops(plain.state), before);
});
