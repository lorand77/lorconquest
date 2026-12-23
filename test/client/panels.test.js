// The country panels (public/js/panels.js) run in Node against a fake element, on a real game's view: they draw
// without error, show the engine's own numbers, and their controls send the right commands.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import scenario from "../../scenarios/mitteleuropa/scenario.json" with { type: "json" };

register("./loader.mjs", import.meta.url);
const { Game, TECHS, buildMap, economyOf } = await import("../../src/engine/index.js");
const { viewFor } = await import("../../src/game/view.js");
const { armyEquipment, complianceBlock, disbandCannons, countryTab, fleetPanel, researchTab, shopTab } = await import("../../public/js/panels.js");
const { fleetStrength } = await import("../../public/js/mirror.js");

// the least element the panels use
class El {
    constructor(tag, props, children) {
        this.tag = tag;
        this.attrs = {};
        this.handlers = {};
        this.children = children.flat().filter((c) => c !== "" && c !== undefined && c !== null);
        for (const [k, v] of Object.entries(props)) {
            if (k.startsWith("on")) this.handlers[k.slice(2)] = v;
            else this.attrs[k] = v;
        }
        const chosen = this.children.find((c) => c.attrs?.selected) ?? this.children[0];
        this.value = this.attrs.value ?? (tag === "select" ? chosen?.attrs.value : "");
    }
    addEventListener(ev, fn) { this.handlers[ev] = fn; }
    set textContent(t) { this.children = [t]; }
    get text() { return this.children.map((c) => (typeof c === "string" ? c : c.text)).join(" "); }
    all(pred, out = []) { if (pred(this)) out.push(this); for (const c of this.children) if (c instanceof El) c.all(pred, out); return out; }
}
const make = (tag, props = {}, ...children) => new El(tag, props, children);
const find = (nodes, pred) => nodes.flatMap((n) => (n instanceof El ? n.all(pred) : []));
const button = (nodes, label) => find(nodes, (e) => e.tag === "button" && e.text.includes(label))[0];

// a context on a real game as Bavaria sees it, which records what it is asked to send
function setup(prepare = () => {}, me = "BAV") {
    const game = Game.create(scenario, { seed: 2 });
    prepare(game);
    const mirror = JSON.parse(JSON.stringify(viewFor(game.state, me)));
    const view = new Game(buildMap(scenario), mirror);
    const sent = [];
    const ctx = {
        make, swatch: (code) => make("span", {}, code), state: mirror, game: view, me, sel: null,
        send: async (cmd) => { sent.push(cmd); return { ok: true }; }, redraw: () => {}, name: (key) => `place ${key}`,
    };
    return { ctx, sent, game };
}

test("the Country tab shows the engine's numbers and its controls send commands", async () => {
    const { ctx, sent } = setup();
    const nodes = countryTab(ctx);
    const text = nodes.map((n) => n.text).join(" | ");
    assert.match(text, /Settlement money a year\s+\S+/);
    assert.doesNotMatch(text, /Treasury/, "the treasury is in the top bar, not repeated here");
    assert.doesNotMatch(text, /Civilians|Navy cap|Mercenaries/, "nothing said of what is people less soldiers, or of none");
    assert.match(text, /Soldiers\s+2,000 of 3,000 allowed/);                  // 50,000 people: 5% is 2,500, and the capital's 500
    const [taxInput] = find(nodes, (e) => e.attrs.type === "range" && e.attrs.max === 30);
    // a new tax is asked about first: refused, nothing is sent and the slider goes back; agreed, it is sent
    const asked = [];
    globalThis.confirm = (q) => { asked.push(q); return false; };
    taxInput.value = "27";
    await taxInput.handlers.change();
    assert.equal(taxInput.value, "20");
    assert.match(asked[0], /Change the tax from 2\.0 to 2\.7\? More money, and the chance of peasants rising each year, at this tax kept all year, becomes 12% \(now 0%\)/);
    globalThis.confirm = () => true;
    taxInput.value = "27";
    await taxInput.handlers.change();
    const [slider] = find(nodes, (e) => e.attrs.type === "range" && e.attrs.max === 100);
    slider.value = "80";
    await slider.handlers.change();
    const law = find(nodes, (e) => e.tag === "select")[0];
    law.value = "standing";
    await law.handlers.change();
    await button(nodes, "Borrow").handlers.click();
    await button(nodes, "Deposit").handlers.click();
    assert.deepEqual(sent, [
        { type: "setTax", tax: 2.7 }, { type: "setSlider", slider: 80 }, { type: "setLaw", law: "standing" },
        { type: "borrow", chunks: 1 }, { type: "deposit", amount: 10000 },
    ]);
});

test("the Country tab shows the debt clock, rebels, a lost capital and regions ready to proclaim", () => {
    const { ctx } = setup((game) => {
        const c = game.state.countries.BAV;
        c.debtSince = -100; c.loans = 100000;
        game.state.settlements[37].owner = "ULM";                              // Munich, the capital, lost
        for (const id of [32, 33, 34, 35, 39]) game.state.settlements[id].owner = "BAV";
    });
    const text = countryTab(ctx).map((n) => n.text).join(" | ");
    assert.match(text, /In debt since/);
    assert.match(text, /Loans\s+100,000 of/);
    assert.match(text, /Capital lost/);
    assert.match(text, /Mass levy: army 15%, navy 5%, income −15%, growth halved, uprisings \+5% a year/);
    assert.match(text, /Scrape the barrel: army 22%, navy 7%, income −40%, no growth, uprisings \+15% a year/);
});

test("the Country tab says what a region proclaimed would become, until the country is it", () => {
    const { ctx } = setup();
    assert.match(countryTab(ctx).map((n) => n.text).join(" | "), /Germany \(1990\): \d+ of 33 held\s+— becomes\s+Germany/);
    Object.assign(ctx.state.countries.BAV, { name: "Germany", formed: "germany" });
    assert.doesNotMatch(countryTab(ctx).map((n) => n.text).join(" | "), /becomes\s+Germany/);
});

test("the Shop tab: buildings for the selected settlement, forces, weapons — and each button's command", async () => {
    const { ctx, sent } = setup();
    ctx.sel = { kind: "place", key: "37" };
    const nodes = shopTab(ctx);
    const text = nodes.map((n) => n.text).join(" | ");
    assert.match(text, /Buildings in place 37/);
    assert.doesNotMatch(text, /Treasury/, "not the treasury: the top bar has it");
    assert.match(text, /Buildings in place 37 ★ capital [\d,]+ people, core\./, "the town's own people, as this is the panel it opens; Munich is the capital");
    assert.match(text, /place 36 place 37 ★ capital place 38/, "and the capital is marked where soldiers are raised");
    assert.match(text, /Raise soldiers/);
    assert.doesNotMatch(text, /muskets|not unlocked/, "only the weapons that can be bought");
    await button(nodes, "walls").handlers.click();
    assert.equal(button(nodes, "Raise").text, "Raise · 30,000 for weapons");     // pikes by default: a lot of 1,000
    await button(nodes, "Raise").handlers.click();
    await button(nodes, "Hire").handlers.click();
    const [lots] = find(nodes, (e) => e.attrs.type === "number" && e.attrs.max === 50 && e.attrs.value === 1).slice(-1);
    lots.value = "3";
    await button(nodes, "Buy · 25,000 a lot").handlers.click();                // swords
    assert.ok(button(nodes, "Buy 1,000 people"));                                // one lot at first, its price on the button
    const [people] = find(nodes, (e) => e.attrs.type === "number" && e.attrs.max === 1000);
    people.value = "4";
    people.handlers.input();
    assert.ok(button(nodes, "Buy 4,000 people · 200,000"));
    await button(nodes, "Buy 4,000 people").handlers.click();
    assert.deepEqual(sent, [
        { type: "buyBuilding", building: "walls", settlement: 37 },
        { type: "raise", settlement: 37, kind: "soldiers", lots: 1, weapon: "pikes" },       // room for 1,000 under feudal law
        { type: "hireMercenaries", settlement: 37, lots: 1 },
        { type: "buyWeapons", weapon: "swords", lots: 3 },
        { type: "buyPeople", lots: 4 },
    ]);
    const weapon = find(nodes, (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "cavalry"))[0];
    weapon.value = "unarmed";
    weapon.handlers.change();
    assert.equal(button(nodes, "Raise").text, "Raise");
    assert.equal(button(nodes, "Build"), undefined);                           // Bavaria has no port
    assert.equal(button(nodes, "Station"), undefined);                         // and no pass, nor the tech
    const noSel = shopTab({ ...ctx, sel: null }).map((n) => n.text).join(" | ");
    assert.match(noSel, /Select one of your settlements/);
    const built = setup((game) => { Object.assign(game.state.settlements[37], { walls: true }); });
    built.ctx.sel = { kind: "place", key: "37" };
    assert.match(shopTab(built.ctx).map((n) => n.text).join(" | "), /✓ walls/);
});

test("the Shop tab raises by the hundred once there is room for fewer than 1000 more", async () => {
    const { ctx, sent } = setup((game) => {
        const e = economyOf(game, "BAV");
        game.state.countries.BAV.training.push({ settlement: 37, kind: "soldiers", weapon: "unarmed", n: e.armyCap - e.armySoldiers - 700, ready: 999 });
    });
    const nodes = shopTab(ctx);
    assert.match(nodes.map((n) => n.text).join(" | "), /× 100(?!0)/);
    const [count] = find(nodes, (e) => e.attrs.type === "number" && e.attrs.max === 9);
    assert.equal(count.attrs.value, 7, "as many hundreds as there is room for");
    await button(nodes, "Raise").handlers.click();
    assert.equal(sent[0].hundreds, 7);
    assert.equal(sent[0].lots, undefined);
});

test("the Shop tab stations sharpshooters at a pass of yours", async () => {
    const { ctx, sent } = setup((game) => { game.state.countries.SWI.techs.push("sharpshooters"); }, "SWI");
    const nodes = shopTab(ctx);
    assert.match(nodes.map((n) => n.text).join(" | "), /Sharpshooters/);
    await button(nodes, "Station").handlers.click();
    assert.deepEqual(sent, [{ type: "buySharpshooters", pass: "P1", lots: 1 }]);
});

test("the Shop tab builds ships for a coastal country and lists what is queued", async () => {
    const { ctx, sent } = setup((game) => {
        game.state.countries.NED.training.push({ settlement: 57, kind: "soldiers", weapon: "pikes", n: 1000, ready: 50 });
        game.state.countries.NED.hires.push({ settlement: 58, n: 1000, ready: 20 });
    }, "NED");
    const nodes = shopTab(ctx);
    await button(nodes, "Build").handlers.click();
    assert.deepEqual(sent[0], { type: "buyShips", port: 57, kind: "cogs", lots: 1 });
    assert.match(nodes.map((n) => n.text).join(" | "), /1,000 soldiers with pikes at place 57, ready 20 February 1440[\s\S]*1,000 mercenaries at place 58, arriving 21 January 1440/);
});

test("the kind of ship chosen stays, redraw after redraw, while the country has it", async () => {
    const { ctx, sent } = setup((game) => { game.state.countries.NED.techs.push("carracks"); }, "NED");
    ctx.ui = { target: null, shipKind: null };
    const kindOf = (nodes) => find(nodes, (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "carracks"))[0];
    let nodes = shopTab(ctx);
    assert.equal(kindOf(nodes).value, "cogs", "nothing chosen yet: the first");
    kindOf(nodes).value = "carracks";
    kindOf(nodes).handlers.change();
    nodes = shopTab(ctx);                                                      // the panel is rebuilt as the days go by
    assert.equal(kindOf(nodes).value, "carracks");
    await button(nodes, "Build").handlers.click();
    assert.equal(sent[0].kind, "carracks");
});

test("the port ships are built in stays as the player chose it, redraw after redraw — while it is still theirs", async () => {
    const { ctx, sent } = setup((game) => { game.state.settlements[65].owner = "NED"; }, "NED");      // Bremen, a second port
    ctx.ui = { target: null };
    const portOf = (nodes) => find(nodes, (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "65"))[0];
    let nodes = shopTab(ctx);
    assert.equal(String(portOf(nodes).value), "57", "nothing chosen yet: the capital's port");
    portOf(nodes).value = "65";
    portOf(nodes).handlers.change();
    nodes = shopTab(ctx);                                                      // the panel is rebuilt as the days go by
    assert.equal(String(portOf(nodes).value), "65");
    await button(nodes, "Build").handlers.click();
    assert.equal(sent[0].port, 65);
    ctx.state.settlements[65].owner = "BRE";                                   // Bremen lost: back to the capital's port
    assert.equal(String(find(shopTab(ctx), (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "57"))[0].value), "57");
});

test("the Research tab lists the tree and researches an open tech", async () => {
    const { ctx, sent } = setup();
    const nodes = researchTab(ctx);
    const text = nodes.map((n) => n.text).join(" | ");
    assert.match(text, /Hand cannons\s+1\.50M R · needs/);
    assert.match(text, /Muskets\s+3\.50M R/);
    await button(nodes, "Research").handlers.click();                          // only hand cannons and carracks are open
    assert.equal(find(nodes, (e) => e.tag === "button" && e.text === "Research").length, 2);
    assert.equal(sent[0].type, "research");
});

test("a fleet's panel: its ships and status, and orders for a fleet in port", async () => {
    const { ctx, sent } = setup();
    const fleet = Object.values(ctx.state.fleets).find((f) => f.owner === "BAV") ?? null;
    assert.equal(fleet, null);                                                 // Bavaria has none
    ctx.me = "NED";
    const f = Object.values(ctx.state.fleets).find((x) => x.owner === "NED");
    const nodes = fleetPanel(ctx, f);
    assert.match(nodes.map((n) => n.text).join(" | "), /Fleet \d+ · Netherlands[\s\S]*15 cogs[\s\S]*In port at place 57/);
    await button(nodes, "Put to sea").handlers.click();
    assert.deepEqual(sent[0], { type: "sail", fleet: f.id, zone: f.zone });
    f.port = null;                                                             // at sea
    const sea = fleetPanel(ctx, f);
    assert.match(sea.map((n) => n.text).join(" | "), /At sea in North Sea/);
    await button(sea, "Patrol").handlers.click();
    assert.equal(sent[1].type, "patrol");
    f.moving = { to: "skagerrak", start: 0, end: 61 };
    assert.equal(button(fleetPanel(ctx, f), "Patrol"), undefined);              // on its way: no orders
});

test("an army's equipment: equip, add cannons, disband, dismiss", async () => {
    const { ctx, sent } = setup((game) => { game.state.countries.BAV.reserve.swords = 500; game.state.countries.BAV.reserve.cannons = 3; game.state.armies[37].mercs = 100; });
    const a = ctx.state.armies[37];
    const nodes = armyEquipment(ctx, a);
    assert.match(nodes.map((n) => n.text).join(" | "), /Reserve: 500 swords, 3 cannons/);
    await button(nodes, "Equip").handlers.click();
    await button(nodes, "Add cannons").handlers.click();
    await button(nodes, "Dismiss mercenaries (100)").handlers.click();
    assert.deepEqual(sent, [
        { type: "equip", army: 37, from: "swords", to: "cavalry", n: a.men.swords },   // all of them, to the best it has but does not carry
        { type: "equipCannons", army: 37, n: 1 },
        { type: "dismissMercenaries", army: 37, n: 100 },
    ]);
});

test("an army of cannons and their crew alone: no men to change or disband; its cannons returned or disbanded, the crew home", async () => {
    const { ctx, sent } = setup((game) => { const a = game.state.armies[37]; for (const w of Object.keys(a.men)) a.men[w] = 0; a.mercs = 0; a.cannons = 2; a.crew = 20; });
    const a = ctx.state.armies[37];
    const nodes = armyEquipment(ctx, a);
    assert.equal(button(nodes, "Equip"), undefined);
    assert.equal(button(nodes, "Disband men"), undefined);
    await button(nodes, "Return cannons").handlers.click();
    await button(nodes, "Disband cannons").handlers.click();
    assert.deepEqual(sent, [{ type: "equipCannons", army: 37, n: -1 }, { type: "disband", army: 37, cannons: 1, crew: 10 }]);
    // and the engine takes it: the last cannon disbanded with its crew, the army is gone
    const game = Game.create(scenario, { seed: 1 });
    const b = game.state.armies[37];
    for (const w of Object.keys(b.men)) b.men[w] = 0;
    Object.assign(b, { mercs: 0, cannons: 2, crew: 20 });
    assert.equal(game.command({ country: b.owner, ...disbandCannons(b, 1) }).ok, true);
    assert.deepEqual([b.cannons, b.crew], [1, 10]);
    assert.equal(game.command({ country: b.owner, ...disbandCannons(b, 1) }).ok, true);
    assert.equal(game.state.armies[37], undefined);
});

test("an army's unarmed are armed at one click, with the best weapon the treasury can buy what is missing of", async () => {
    const { ctx, sent } = setup((game) => { game.state.armies[37].men.unarmed = 1500; game.state.countries.BAV.reserve.cavalry = 200; });
    const a = ctx.state.armies[37];
    const nodes = armyEquipment(ctx, a);
    // cavalry would need 2 lots, 120,000, over the 100,000 in the treasury: pikes, 2 lots for 60,000
    await button(nodes, "Arm 1,500 unarmed with pikes · 60,000").handlers.click();
    assert.deepEqual(sent, [{ type: "buyWeapons", weapon: "pikes", lots: 2 }, { type: "equip", army: 37, from: "unarmed", to: "pikes", n: 1500 }]);
    a.men.unarmed = 0;
    assert.equal(button(armyEquipment(ctx, a), "Arm "), undefined);           // nobody to arm
});

test("an army's swords and older guns are modernised at one click; with every tech done, the slider is said to cost money", async () => {
    const { ctx, sent } = setup((game) => {
        const c = game.state.countries.BAV;
        c.techs.push("handCannons", "arquebuses");
        Object.assign(game.state.armies[37].men, { swords: 900, handCannons: 300 });
        c.reserve.arquebuses = 500;
    });
    const a = ctx.state.armies[37];
    // 1,200 to arm: 500 in the reserve, a lot of 1000 bought for 70,000
    await button(armyEquipment(ctx, a), "Modernise 1,200 with arquebuses · 70,000").handlers.click();
    assert.deepEqual(sent, [{ type: "buyWeapons", weapon: "arquebuses", lots: 1 }, { type: "equip", army: 37, from: "swords", to: "arquebuses", n: 900 },
        { type: "equip", army: 37, from: "handCannons", to: "arquebuses", n: 300 }]);
    ctx.state.countries.BAV.treasury = 0;
    ctx.state.countries.BAV.reserve.arquebuses = 0;
    assert.match(armyEquipment(ctx, a).map((x) => x.text).join(" "), /1,200 men carry older weapons than arquebuses: the treasury cannot buy a lot of them/);
    assert.doesNotMatch(countryTab(ctx).map((x) => x.text).join(" "), /Nothing is left to research/);
    Object.assign(ctx.state.countries.BAV, { techs: Object.keys(TECHS), target: null, slider: 50 });
    assert.match(countryTab(ctx).map((x) => x.text).join(" "), /Nothing is left to research: at 0% the slider adds to your money instead/);
});

test("an army's pikes become muskets at one click, every one of them, once muskets are researched — or it says what they would cost", async () => {
    const { ctx, sent } = setup((game) => {
        const c = game.state.countries.BAV;
        c.techs.push("handCannons", "arquebuses", "muskets");
        Object.assign(game.state.armies[37].men, { swords: 0, pikes: 1200, muskets: 2400 });
        c.reserve.muskets = 400;
    });
    const a = ctx.state.armies[37];
    await button(armyEquipment(ctx, a), "Pikes to muskets: all 1,200 · 100,000").handlers.click();      // 800 missing: one lot
    assert.deepEqual(sent, [{ type: "buyWeapons", weapon: "muskets", lots: 1 }, { type: "equip", army: 37, from: "pikes", to: "muskets", n: 1200 }]);
    ctx.state.countries.BAV.treasury = 50000;
    assert.match(armyEquipment(ctx, a).map((x) => x.text).join(" "), /Muskets for all 1,200 pikemen cost 100,000: more than the treasury holds/);
});

test("the weapon soldiers are raised with stays as the player chose it, redraw after redraw, until changed", async () => {
    const { ctx, sent } = setup();
    ctx.ui = { target: null, raiseWeapon: null };
    const weaponOf = (nodes) => find(nodes, (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "cavalry"))[0];
    let nodes = shopTab(ctx);
    assert.equal(weaponOf(nodes).value, "pikes");                             // nothing chosen yet: pikes
    weaponOf(nodes).value = "cavalry";
    weaponOf(nodes).handlers.change();
    assert.equal(ctx.ui.raiseWeapon, "cavalry");
    nodes = shopTab(ctx);
    assert.equal(weaponOf(nodes).value, "cavalry");
    weaponOf(nodes).value = "pikes";
    weaponOf(nodes).handlers.change();
    nodes = shopTab(ctx);                                                      // the panel is rebuilt as the days go by
    assert.equal(weaponOf(nodes).value, "pikes");
    assert.equal(button(nodes, "Raise").text, "Raise · 30,000 for weapons");     // 1,000 pikes
    await button(nodes, "Raise").handlers.click();
    assert.equal(sent[0].weapon, "pikes");
    weaponOf(nodes).value = "unarmed";                                         // unarmed is a choice too
    weaponOf(nodes).handlers.change();
    assert.equal(weaponOf(shopTab(ctx)).value, "unarmed");
});

test("soldiers can be raised with cannons, one to every 10 of them", async () => {
    const { ctx, sent } = setup();
    ctx.ui = { target: null, raiseWeapon: null };
    const nodes = shopTab(ctx);
    const weapon = find(nodes, (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "cannons"))[0];
    assert.match(weapon.text, /with cannons, 1 to 10 men as its crew/);
    weapon.value = "cannons";
    weapon.handlers.change();
    assert.equal(button(nodes, "Raise").text, "Raise · 100,000 for weapons");    // 100 cannons for 1,000 men: a lot
    await button(nodes, "Raise").handlers.click();
    assert.equal(sent[0].weapon, "cannons");
});

test("a fleet sent on its way is let go of (ctx.dispatch); merging it keeps it selected", async () => {
    const { ctx, sent } = setup();
    const dispatched = [];
    ctx.me = "NED";
    ctx.dispatch = async (cmd) => { dispatched.push(cmd); return { ok: true }; };
    const f = Object.values(ctx.state.fleets).find((x) => x.owner === "NED");
    await button(fleetPanel(ctx, f), "Put to sea").handlers.click();
    f.port = null;
    await button(fleetPanel(ctx, f), "Patrol").handlers.click();
    assert.deepEqual(dispatched.map((c) => c.type), ["sail", "patrol"]);
    ctx.state.fleets[999] = { ...f, id: 999, ships: { ...f.ships } };       // a second fleet beside it, to merge into
    // the button names the other fleet by its ships, not its number (mirror.js, fleetStrength)
    await button(fleetPanel(ctx, f), `Merge into the fleet of ${fleetStrength(ctx.state.fleets[999])}`).handlers.click();
    assert.deepEqual(sent.map((c) => c.type), ["mergeFleet"]);                 // sent plainly: the selection stays
});

test("the Research tab says when nothing is being researched and offers the cheapest open tech at one click", async () => {
    const { ctx, sent } = setup();
    let nodes = researchTab(ctx);
    assert.match(nodes.map((n) => n.text).join(" | "), /Nothing is being researched\.\s+R piles up meanwhile/);
    await button(nodes, "Research Hand cannons · 1.50M R").handlers.click();           // cheaper than carracks (3M)
    assert.deepEqual(sent, [{ type: "research", tech: "handCannons" }]);
    ctx.state.countries.BAV.target = "handCannons";                                   // something chosen: no notice
    assert.doesNotMatch(researchTab(ctx).map((n) => n.text).join(" | "), /Nothing is being researched/);
    ctx.state.countries.BAV.target = null;
    ctx.state.countries.BAV.techs.push("handCannons", "arquebuses", "muskets", "sharpshooters", "carracks", "galleons", "menOfWar", "fortifications");
    nodes = researchTab(ctx);
    assert.match(nodes.map((n) => n.text).join(" | "), /Every technology is researched/);
});

test("where soldiers are raised and mercenaries hired stays as the player chose it, until changed — while it is still a core of theirs", async () => {
    const { ctx, sent } = setup();
    ctx.ui = { target: null, raiseWeapon: null, raiseAt: null, hireAt: null };
    const places = (nodes) => find(nodes, (e) => e.tag === "select" && e.children.some((o) => o.attrs?.value === "37"));
    let [raiseAt, hireAt] = places(shopTab(ctx));
    const capital = raiseAt.value, other = raiseAt.children.map((o) => o.attrs.value).find((v) => v !== capital);
    raiseAt.value = other;
    raiseAt.handlers.change();
    hireAt.value = other;
    hireAt.handlers.change();
    const nodes = shopTab(ctx);                                                // rebuilt as the days go by
    [raiseAt, hireAt] = places(nodes);
    assert.deepEqual([raiseAt.value, hireAt.value], [other, other]);
    await button(nodes, "Raise").handlers.click();
    assert.equal(sent[0].settlement, Number(other));
    ctx.state.settlements[other].owner = "AUS";                                // lost: back to the capital
    assert.equal(places(shopTab(ctx))[0].value, capital);
});

test("a conquest's compliance: the bar, and what it pays meanwhile — half its compliance of a core's money", () => {
    const { ctx } = setup();
    const s = { ...ctx.state.settlements[37], cores: [], heldSince: ctx.state.day - 10 * 365 };
    const block = complianceBlock(ctx, s);
    assert.match(find([block], () => true).map((e) => e.text ?? "").join(" "), /Compliance 50% · pays 25% of a core's money/);
    assert.equal(complianceBlock(ctx, { ...s, cores: [s.owner] }), "", "a core: nothing to show");
});

test("the Shop tab shows what each settlement may still train, and raises by the hundred where the one chosen has less than 1000", async () => {
    // Bavaria under the mass levy, its law with room to spare; its capital training 1,500 already, of its tenth
    const { ctx, sent } = setup((game) => {
        game.state.countries.BAV.law = "mass";
        const s = game.state.settlements[game.state.countries.BAV.capital];
        game.state.countries.BAV.training.push({ settlement: s.id, kind: "soldiers", weapon: "unarmed", n: 0.2 * s.pop - 600, ready: 999 });                // a capital trains a fifth
    });
    ctx.ui = { target: null, raiseWeapon: null, raiseAt: null, hireAt: null };
    const nodes = shopTab(ctx);
    const [raiseAt] = find(nodes, (e) => e.tag === "select" && / — room /.test(e.text));
    assert.ok(raiseAt, "the raise list says each settlement's room");
    assert.match(raiseAt.text, /★ capital — room 600/);
    assert.match(nodes.map((x) => x.text).join(" | "), /at most a tenth of its people at once/);
    const [count] = find(nodes, (e) => e.attrs.type === "number" && e.attrs.max === 9);
    assert.equal(count.attrs.value, 6, "the capital's room, by the hundred");
    await button(nodes, "Raise").handlers.click();
    assert.equal(sent[0].hundreds, 6);
});

test("Recruit all and Hire all: every core settlement at once, as many as each has room for, sent one by one", async () => {
    const { ctx, sent } = setup((game) => { Object.assign(game.state.countries.BAV, { treasury: 1e8, law: "barrel" }); game.state.mercenaries = 1e6; });   // a cap with room for many
    ctx.ui = { target: null, raiseWeapon: "unarmed", raiseAt: null, hireAt: null };
    let nodes = shopTab(ctx);
    const recruit = button(nodes, "Recruit all");
    assert.ok(recruit && !recruit.disabled, recruit?.text);
    await recruit.handlers.click();
    const raised = sent.filter((o) => o.type === "raise");
    assert.ok(new Set(raised.map((o) => o.settlement)).size > 1, "more than one settlement");
    assert.equal(recruit.text, `Recruit all · ${raised.reduce((k, o) => k + (o.lots ? o.lots * 1000 : o.hundreds * 100), 0).toLocaleString("en-GB")}`);
    nodes = shopTab(ctx);
    const hire = button(nodes, "Hire all");
    await hire.handlers.click();
    const hired = sent.filter((o) => o.type === "hireMercenaries");
    assert.ok(hired.length >= 1 && hired.every((o) => o.lots >= 1));
    assert.equal(hire.text, `Hire all · ${hired.reduce((k, o) => k + o.lots * 1000, 0).toLocaleString("en-GB")}`);
    // a refusal stops the rest
    const { ctx: refusing, sent: tried } = setup((game) => { game.state.countries.BAV.treasury = 1e8; });
    refusing.ui = { target: null, raiseWeapon: "unarmed", raiseAt: null, hireAt: null };
    refusing.send = async (cmd) => { tried.push(cmd); return { ok: false, error: "no" }; };
    await button(shopTab(refusing), "Recruit all").handlers.click();
    assert.equal(tried.length, 1);
});

test("History lists another's events to your gain: its crown passing to you whole, its towns becoming yours, on its test", () => {
    const sc = JSON.parse(JSON.stringify(scenario));
    const by = sc.countries.find((c) => c.code === "BAV"), other = sc.countries.find((c) => c.code !== "BAV" && c.settlements.length >= 2);
    sc.events = [
        { id: "crown", name: "A Crown", year: 1445, country: other.code, kind: "inherit", by: "BAV", why: "a marriage" },
        { id: "town", name: "A Town", year: 1446, country: other.code, kind: "cede", towns: [other.settlements[0]], to: "BAV", test: [{ kind: "fewer" }] }];
    const game = Game.create(sc, { seed: 2 });
    const mirror = JSON.parse(JSON.stringify(viewFor(game.state, by.code)));
    const ctx = { make, swatch: (code) => make("span", {}, code), state: mirror, game: new Game(buildMap(sc), mirror), me: by.code, sel: null,
        send: async () => ({ ok: true }), redraw: () => {}, name: (key) => `place ${key}` };
    const text = countryTab(ctx).map((n) => n.text).join(" | ");
    const name = game.state.countries[other.code].name;
    assert.match(text, new RegExp(`1445: A Crown\\s+— ${name} passes to you whole`));
    assert.match(text, new RegExp(`It comes as long as ${name} is still in the game`));
    assert.match(text, new RegExp(`1446: A Town\\s+— place ${other.settlements[0]} of ${name}'s becomes yours`));
    assert.match(text, new RegExp(`It comes if ${name}: fewer towns than in 1440 \\(\\d+ of \\d+\\) ✗ \\(no\\)`));
});

test("the Country tab renames the country: the button, and after a rename the day it may be done again", () => {
    const fresh = countryTab(setup().ctx);
    assert.equal(button(fresh, "Rename your country").attrs.disabled, false);
    const { ctx } = setup((game) => { game.command({ type: "renameCountry", country: "BAV", name: "Bayern" }); });
    const nodes = countryTab(ctx), text = nodes.map((n) => n.text).join(" | ");
    assert.equal(button(nodes, "Rename your country").attrs.disabled, true);
    assert.match(text, /Renamed on 1 January 1440: again from 1 January 1441/);
});

test("the country's new name is typed in the panel, not a dialog: sent as typed; a bad one said under it, nothing sent", async () => {
    const { ctx, sent } = setup();
    const nodes = countryTab(ctx), field = find(nodes, (e) => e.tag === "input" && e.attrs["aria-label"] === "Your country's new name")[0];
    assert.ok(field, "a field to type it in");
    field.value = "  Grand   Duchy ";
    await button(nodes, "Rename your country").handlers.click();
    assert.deepEqual(sent.filter((c) => c.type === "renameCountry"), [{ type: "renameCountry", name: "Grand Duchy" }]);
    const again = countryTab(ctx), bad = find(again, (e) => e.tag === "input" && e.attrs["aria-label"] === "Your country's new name")[0];
    bad.value = "Realm 4";
    await button(again, "Rename your country").handlers.click();
    assert.equal(sent.filter((c) => c.type === "renameCountry").length, 1, "nothing more sent");
    assert.match(again.map((n) => n.text).join(" | "), /Not that name: letters, spaces/);
});
