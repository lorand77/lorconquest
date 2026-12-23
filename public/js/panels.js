// The panels of running a country (design.md, "The game screen"): the Country tab (money, tax, research, law, bank,
// loans, regions), the Shop tab (buildings, forces, weapons, people, sharpshooters, ships and what is queued), the
// Research tab, the panel of a selected fleet, and an army's equipment. Every control sends a command to the server,
// whose engine decides; the numbers shown come from the browser's copy of the engine (economyOf and its friends),
// run on the mirrored state, so they are the server's own formulas. Nothing here changes the game.
import { BUILDING_PRICE, CANNON_PRICE, CREW_PER_CANNON, LAWS, dateOf, capitalsOf, proclaimCheck, reformationError, RELIGION_NAMES, coringDays, faithGap, landReligion, MERCENARY_PRICE, PEOPLE_PRICE, SHARPSHOOTERS_PER_PASS, SHARPSHOOTER_PRICE, SHIPS, SHIP_PRICE,
    lackedArms, learnableArms, TRAIN_CAPITAL_DAYS, TRAIN_OTHER_DAYS, WEAPONS, WEAPON_PRICE, economyOf, hireRoom, isCore, lawChangeDay, longDate, peopleRoom, rivalBonus, spreadShare, techCost, techsOf, trainingRoom,
    COMMERCE_FROM, COMMERCE_MAX, COMMERCE_UNREST, COMMERCE_UNREST_YEARS, commerceAllowed, commerceBonus, commerceError, commerceUnrest, lawAllowed, marketsNeeded,
    NOMAD_LEVY, NOMAD_TAX, NOMAD_WALLS, SETTLE_TOWNS, settleError, historyFor, NAME_MAX, townNameError, leadUprisingError, unrestNow } from "/engine/index.js";
import { FAITH_COLOURS } from "./mapdraw.js";
import { BEST_FIRST, armingCost, fleetStrength, bestArming, cheapestOpenTech, compliance, formatNumber, halfFleet, hireAll, modernising, pikesToMuskets, recruitAll } from "./mirror.js";

const n = formatNumber;
export const money = (x) => (Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(2)}M` : n(x));
const pct = (x) => `${Math.round(x * 100)}%`;
const WEAPON_NAMES = { cannons: "cannons", unarmed: "unarmed", stone: "stone and obsidian", swords: "swords", pikes: "pikes", cavalry: "cavalry", handCannons: "hand cannons", arquebuses: "arquebuses", muskets: "muskets" };
const SHIP_NAMES = { cogs: "cogs", carracks: "carracks", galleons: "galleons", menOfWar: "men-of-war" };
// what a scenario's own technology does (costs.js, TECHS: own), under its name in the tree
const TECH_WHAT = {
    fieldArtillery: "Cannons on limbered carriages: your cannons count a quarter more in every battle but a storm.",
    reiters: "Pistol horsemen: your cavalry fights at ×1.6, and pikes no longer stop it.",
    cuirassiers: "Armoured pistol horsemen: your cavalry fights at ×1.8, and neither pikes nor muskets stop it.",
    silverSmelting: "The patio process, silver won from its ore with mercury: your silver mines yield half as much again.",
    quarantine: "The lazaretto: plague strikes half as often.",
    navigation: "Charts, the log and the pilots of the ocean crossings: your fleets and your armies at sea sail a quarter faster.",
};
export const TECH_NAMES = { handCannons: "Hand cannons", arquebuses: "Arquebuses", muskets: "Muskets", sharpshooters: "Sharpshooters", carracks: "Carracks", galleons: "Galleons", menOfWar: "Men-of-war", fortifications: "Trace italienne",
    fieldArtillery: "Field artillery", reiters: "Reiters", cuirassiers: "Cuirassiers", quarantine: "Quarantine", silverSmelting: "Silver smelting", navigation: "Navigation",
    // the arms a people without them learns (RULES.md §5, Arms)
    steel: "Steel", cavalry: "Horses", cannons: "Cannons", cogs: "Cogs" };
// the buildings as the Shop names them (the rest by their key)
const BUILDING_NAMES = { university: "university", starFort: "star fort" };

const section = (ctx, title, ...children) => ctx.make("section", { class: "block" }, ctx.make("h3", {}, title), ...children);
const line = (ctx, label, value, cls = "") => ctx.make("div", { class: `kv ${cls}` }, ctx.make("span", {}, label), ctx.make("b", {}, value));
const row = (ctx, ...children) => ctx.make("div", { class: "row" }, ...children);

function select(ctx, options, value) {
    const sel = ctx.make("select", {}, ...options.map(([v, label]) => ctx.make("option", { value: String(v), ...(String(v) === String(value) ? { selected: "selected" } : {}) }, label)));
    return sel;
}
const numberInput = (ctx, value, min, max, step = 1) => ctx.make("input", { type: "number", min, max, step, value });

// a command sent, then the panels redrawn at once
const act = (ctx, cmd) => async () => { const r = await ctx.send(cmd()); ctx.redraw(); return r; };
// orders one after another, as the engine takes them, stopping at the first refused (the screen says why)
const actAll = (ctx, plan) => async () => { for (const cmd of plan()) if (!(await ctx.send(cmd))?.ok) break; ctx.redraw(); };
// an order that sends the selected fleet on its way: accepted, the screen lets the fleet go (ctx.dispatch, game.js)
const go = (ctx, cmd) => (ctx.dispatch ? () => ctx.dispatch(cmd()) : act(ctx, cmd));

// ---------- Country ----------
// the button that stages a revolt of one's own peasants and leads it, or why not now (lead.js)
function leadRevolt(ctx) {
    const { game, me, make } = ctx, why = leadUprisingError(game, me), chance = unrestNow(game, me);
    return make("div", { class: "lead-revolt" },
        row(ctx, make("span", { class: "hint" }, why ? `Stage a peasant revolt and lead it: ${why}.` : `Stage a peasant revolt and lead it: the chance of a rising this year, faith and all, is ${pct(chance)}. Your peasants rise as the year's roll would raise them, and you lead them against your own crown — which the computer plays from then on.`),
            make("button", { disabled: Boolean(why), onclick: async () => {
                if (!confirm("Stage a peasant revolt and lead it? You leave your country for good — the computer plays it from now on — and lead its peasants against it, with no money, no laws and no peace. Crushed, you are out of the game.")) return;
                await ctx.send({ type: "leadUprising" });
            } }, "Stage a peasant revolt…")));
}

// an event's buttons for leading what it makes (history.js, historyFor's lead): staged now once its year has come, else when it comes;
// for a split, one for each of its countries; or, signed up, the way back
function leadButtons(ctx, h) {
    const { make } = ctx, l = h.lead;
    if (!l) return "";
    if (l.signed) return row(ctx, make("span", {}, `You will leave your crown to lead ${l.group ? l.choices.find((x) => x.group === l.group)?.name ?? l.group : l.as ?? "what it makes"} when it comes.`),
        make("button", { onclick: async () => { await ctx.send({ type: "leadEvent", event: h.id, cancel: true }); ctx.redraw(); } }, "Do not lead it"));
    return make("div", { class: "buttons" }, ...l.choices.map((x) => {
        const what = x.name ?? l.as ?? (h.kind === "rising" ? "its rebels" : "what it makes");
        return make("button", { disabled: Boolean(x.error), title: x.error ?? "", onclick: async () => {
            const sure = l.now ? `Stage ${h.name} now and lead ${what}? You leave your country for good — the computer plays it from now on.`
                : `Lead ${what} when ${h.name} comes? When it happens you leave your country for good — the computer plays it from then on. You may change your mind until then.`;
            if (!confirm(sure)) return;
            await ctx.send({ type: "leadEvent", event: h.id, ...(x.group ? { group: x.group } : {}) });
            ctx.redraw();
        } }, l.now ? `Stage it now and lead ${what}` : `Lead ${what} when it comes`);
    }));
}

// the Country tab of peasants a person leads (RULES.md §11, Leading a revolt; lead.js): what they are, what they may do, when they rise
// as a state, and how it ends
function rebelTab(ctx) {
    const { state, game, me, make } = ctx, c = state.countries[me], of = state.countries[c.of]?.name ?? c.of;
    const bands = Object.values(state.armies).filter((a) => a.owner === me), men = bands.reduce((n, a) => n + Object.values(a.men).reduce((x, y) => x + y, 0), 0);
    const towns = Object.values(state.settlements).filter((s) => s.owner === me).length, years = game.map.scenario.riseYears ?? 5;
    return [section(ctx, c.name,
        make("p", {}, `You lead the peasants risen against ${of}: ${formatNumber(men)} men in ${bands.length} band${bands.length === 1 ? "" : "s"}, holding ${towns} settlement${towns === 1 ? "" : "s"}.`),
        make("p", { class: "hint" }, "They have no money, no laws and no envoys, and make no peace: they march, besiege, storm, sally out, split and merge — nothing else. A town they hold gives them 1% of its people a month, a tenth of them at most; the unrest of the crown they rose against feeds them more."),
        make("p", {}, c.holding != null ? `Holding land since ${longDate(c.holding)}: they rise as a state of their own on ${longDate(c.holding + years * 365)} if they hold land till then, and you rule it.`
            : `Once they hold land for ${years} years on end they rise as a state of their own, and you rule it.`),
        // what they rise as (riseAs): a Peasant Republic like any, or the Peasant Republic of the World
        make("p", {}, c.riseWorld ? "They will rise as the Peasant Republic of the World: at war with every country for good, never at peace, and every town it takes its core."
            : "They will rise as a Peasant Republic of their largest town: a country like any, at war with the crown they rose against."),
        make("div", { class: "buttons" }, make("button", { onclick: async () => {
            if (!c.riseWorld && !confirm("Rise as the Peasant Republic of the World? At war with every country in the world, for good: no peace, no treaty, no ally, ever — and every town you take is your core. It wins as any country does.")) return;
            await ctx.send({ type: "riseAs", world: !c.riseWorld });
            ctx.redraw();
        } }, c.riseWorld ? "Rise as a Peasant Republic instead" : "Rise as the Peasant Republic of the World…")),
        make("p", { class: "bad" }, "Crushed — no men left and no settlement — they are no more, and you are out of the game."))];
}

export function countryTab(ctx) {
    const { state, game, me, make } = ctx;
    if (state.countries[me]?.rebel) return rebelTab(ctx);
    const c = state.countries[me], e = economyOf(game, me), day = state.day;
    const out = [];
    // the Peasant Republic of the World (RULES.md §11, Leading a revolt): what it is, once
    if (c.world) out.push(make("p", { class: "bad" }, "The Peasant Republic of the World: at war with every country, for good. It treats with no one, and every town it takes is its core."));

    // a name of one's own for the country (RULES.md §2, Names; TODO.md #106): once a year; the engine checks the shape, the server the
    // decency
    const soon = c.named != null && day - c.named < 365;
    // (typed in the panel, not a dialog of the browser's: one that blocks a page's dialogs would swallow the order unseen)
    const typed = make("input", { type: "text", maxlength: NAME_MAX, value: c.name, disabled: soon, "aria-label": "Your country's new name" });
    const said = make("p", { class: "hint" }, soon ? `Renamed on ${longDate(c.named)}: again from ${longDate(c.named + 365)}.` : "Your country's name, as everyone sees it — its code and its map label stay. Once a year.");
    out.push(row(ctx, typed, make("button", { disabled: soon, onclick: async () => {
        const name = String(typed.value ?? "").trim().replace(/\s+/g, " "), why = name === c.name ? `it is called ${c.name} already` : townNameError(name);
        if (why) { said.textContent = `Not that name: ${why}.`; return; }
        const r = await ctx.send({ type: "renameCountry", name });
        if (r?.ok) ctx.redraw();
        else said.textContent = `Not that name: ${r?.error ?? "refused"}.`;
    } }, "Rename your country")), said);

    const taxLabel = make("b", {}, c.tax.toFixed(1));
    const tax = make("input", { type: "range", min: 20, max: 30, step: 1, value: Math.round(c.tax * 10) });
    tax.addEventListener("input", () => { taxLabel.textContent = (tax.value / 10).toFixed(1); });
    // a new tax is asked about first, with what it does to the risk of a rising; cancelled, the slider goes back
    tax.addEventListener("change", async () => {
        const to = Number(tax.value) / 10;
        if (to === c.tax) return;
        const ok = confirm(`Change the tax from ${c.tax.toFixed(1)} to ${to.toFixed(1)}? ${to > c.tax ? "More money," : "Less money,"} and the chance of peasants rising each year, at this tax kept all year, becomes ${pct((to - 2) ** 2 * 0.25)} (now ${pct((c.tax - 2) ** 2 * 0.25)}).`);
        if (!ok) { tax.value = String(Math.round(c.tax * 10)); taxLabel.textContent = c.tax.toFixed(1); return; }
        await ctx.send({ type: "setTax", tax: to });
        ctx.redraw();
    });
    const slider = make("input", { type: "range", min: 0, max: 100, step: 10, value: c.slider });
    const sliderLabel = make("b", {}, `${c.slider}%`);
    slider.addEventListener("input", () => { sliderLabel.textContent = `${slider.value}%`; });
    slider.addEventListener("change", act(ctx, () => ({ type: "setSlider", slider: Number(slider.value) })));

    out.push(section(ctx, "Money",
        line(ctx, "Settlement money a year", money(e.settlementMoney)),
        line(ctx, "Soldiers' upkeep", `−${money(e.upkeep)}`),
        e.mercenaryUpkeep ? line(ctx, "Mercenaries' upkeep", `−${money(e.mercenaryUpkeep)}`) : "",
        e.interest ? line(ctx, "Loan interest", `−${money(e.interest)}`) : "",
        line(ctx, "Money a year", `${e.moneyPerYear >= 0 ? "+" : "−"}${money(Math.abs(e.moneyPerYear))}`, e.moneyPerYear < 0 ? "bad" : "good"),
        c.bank ? line(ctx, "In the bank", money(c.bank)) : "",
        c.loans ? line(ctx, "Loans", `${money(c.loans)} of ${money(e.loanLimit)}`) : "",
        c.debtSince !== null ? make("p", { class: "bad" }, `In debt since ${longDate(c.debtSince)}: bankruptcy 10 years on if it is over ${money(e.pop * 10)}.`) : "",
        row(ctx, make("label", {}, "Tax ", taxLabel), tax),
        make("p", { class: "hint" }, `The chance of peasants rising each year, at this tax kept all year and this law: ${pct((c.tax - 2) ** 2 * 0.25 + (LAWS[c.law]?.unrest ?? 0))}.`),
        // staging the revolt and leading it (RULES.md §11, Leading a revolt; lead.js): while the chance — faith and all — is above nothing
        leadRevolt(ctx),
        row(ctx, make("label", {}, "Research ", sliderLabel), slider),
        line(ctx, "Research a year", `${money(e.rPerYear)} R${e.libraryShare !== undefined
            ? (e.libraryShare ? ` (libraries in ${Math.round(e.libraryShare * 100)}% of your settlements: +${Math.round(e.libraryShare * 50)}%)` : "")
            : e.libraries ? ` (${e.libraries} libraries: +${e.libraries * 5}%)` : ""}`),
        // with every tech done the slider only costs money: under 50% it adds to it instead (RULES.md §4)
        !c.target && c.slider > 0 && !cheapestOpenTech(techsOf(game, me), c.techs, (t) => techCost(game, t, me), dateOf(state.day).year) ? make("p", { class: "bad" }, "Nothing is left to research: at 0% the slider adds to your money instead.") : ""));

    // the law: caps and the income it costs
    // the harshest two cost growth and peace at home too (RULES.md §9)
    const extra = (l) => `${l.growth < 1 ? (l.growth ? ", growth halved" : ", no growth") : ""}${l.unrest ? `, uprisings +${pct(l.unrest)} a year` : ""}`;
    // (no Feudal levy under a commercial economy: commerce.js)
    const law = select(ctx, Object.entries(LAWS).filter(([k]) => lawAllowed(c, k)).map(([k, l]) => [k, `${l.name}: army ${pct(l.army)}, navy ${pct(l.navy)}, income −${pct(l.penalty)}${extra(l)}`]), c.law);
    // up after 5 years, down after 1: the first day each way, if it is still to come
    const order = Object.keys(LAWS), at = order.indexOf(c.law), later = (k) => (lawChangeDay(c, k) > day ? lawChangeDay(c, k) : null);
    const down = at > 0 && lawAllowed(c, order[at - 1]) ? later(order[at - 1]) : null, up = at < order.length - 1 ? later(order[at + 1]) : null;
    const wait = [down && `a gentler law from ${longDate(down)}`, up && `a harsher one from ${longDate(up)}`].filter(Boolean).join("; ");
    law.addEventListener("change", act(ctx, () => ({ type: "setLaw", law: law.value })));
    out.push(section(ctx, "People and law",
        line(ctx, "People", n(e.pop)),
        line(ctx, "Soldiers", `${n(e.armySoldiers)} of ${n(e.armyCap)} allowed`, e.armySoldiers > e.armyCap ? "bad" : ""),
        e.crewAtSea ? line(ctx, "Ship crew at sea", `${n(e.crewAtSea)} of ${n(e.navyCap)} allowed`) : "",
        e.mercenaries ? line(ctx, "Mercenaries", `${n(e.mercenaries)} (at most ${n(e.mercenaryCap ?? e.armyCap)})`) : "",
        e.rebels ? line(ctx, "Rebels under arms", n(e.rebels), "bad") : "",
        row(ctx, law), wait ? make("p", { class: "hint" }, `Changing the law: ${wait}.`) : ""));

    // the bank and loans
    const amount = numberInput(ctx, 10000, 1, 100000000, 1000);
    out.push(section(ctx, "Bank and loans",
        row(ctx, amount,
            make("button", { onclick: act(ctx, () => ({ type: "deposit", amount: Number(amount.value) })) }, "Deposit"),
            make("button", { onclick: act(ctx, () => ({ type: "withdraw", amount: Number(amount.value) })) }, "Withdraw")),
        make("p", { class: "hint" }, "The bank pays 0.25% a month. Loans cost 8% a year, in chunks of 0.05M, up to two years of settlement money."),
        row(ctx,
            make("button", { onclick: act(ctx, () => ({ type: "borrow", chunks: 1 })) }, "Borrow 0.05M"),
            make("button", { onclick: act(ctx, () => ({ type: "repay", chunks: 1 })) }, "Repay 0.05M"),
            c.loans ? make("button", { class: "danger", onclick: async () => { if (confirm(`Default? Every loan is cancelled${ctx.game.map.scenario.defaultSeizes ? ", the bankers seizing your treasury up to what you owe" : ""}, no banker will lend for 20 years, and half your mercenaries desert.`)) { await ctx.send({ type: "defaultOnLoans" }); ctx.redraw(); } } }, "Default") : "")));

    // special coring: the regions one of its capitals lies in (a union has one for each member)
    const capitals = capitalsOf(state, me);
    const regions = (game.map.scenario.formables ?? []).filter((f) => capitals.some((id) => f.settlements.includes(id)));
    if (regions.length) {
        out.push(section(ctx, "Regions to proclaim", make("p", { class: "hint" }, `${capitals.length > 1 ? "One of your capitals" : "Your capital"} is in each; you and your vassals must hold all of it — or what a region needs. Every settlement in it then becomes your core at once.`),
            ...regions.map((f) => {
                // how far you are, by the engine's own check (regions.js): held by you or your vassals, what it needs
                const p = proclaimCheck(game, me, f), core = f.settlements.filter((id) => state.settlements[id]?.cores.includes(me));
                const ready = !p.error;
                const needs = f.needs ? ` — ${f.needs.count} needed, with ${f.needs.settlements.map((id) => ctx.name(String(id))).join(" and ")}${p.named.length ? ` (${p.named.map((id) => ctx.name(String(id))).join(" and ")} not held)` : ""}` : "";
                // a region that makes a new state says so, in its colour (SCENARIO.md, Special coring: Becomes)
                const becomes = f.becomes && f.becomes.name !== c.name ? [" — becomes ", make("span", { class: "swatch", style: `background:${f.becomes.colour}` }), ` ${f.becomes.name}`] : [];
                return row(ctx, make("span", {}, `${f.name}: ${p.held} of ${f.settlements.length} held${needs}${core.length === f.settlements.length ? ", all core" : ""}`, ...becomes),
                    ready ? make("button", { class: "primary", onclick: act(ctx, () => ({ type: "proclaim", region: f.id })) }, "Proclaim") : "");
            })));
    }

    // faith, on a map with religions (RULES.md §2, Religion): yours, and from 1517 the Reformation for a Catholic or Hussite
    if (c.religion) {
        const why = reformationError(game, me), may = ["catholic", "hussite"].includes(c.religion);
        const church = e.settlementMoney;
        // the faiths on the map, as the Empire is shown (game.js, renderMap): each land in its people's faith, with a key
        const key = make("div", { class: "faith-key" }, ...Object.entries(FAITH_COLOURS).map(([f, colour]) => make("span", {}, make("span", { class: "swatch", style: `background:${colour}` }), ` ${RELIGION_NAMES[f]}`)));
        out.push(section(ctx, "Faith", make("p", {}, `You are ${RELIGION_NAMES[c.religion]}.${c.reformed !== null && c.reformed !== undefined ? ` You adopted the Reformation ${longDate(c.reformed)}.` : ""}`),
            row(ctx, make("button", { onclick: () => { ctx.ui.faith = !ctx.ui.faith; ctx.redraw(); } }, ctx.ui.faith ? "Whole map" : "Show faiths on the map")),
            ctx.ui.faith ? key : "",
            may && why ? make("p", { class: "hint" }, `From 31 October 1517 you may adopt the Reformation.`) : "",
            !why ? row(ctx, make("span", { class: "hint" }, "Turn Protestant: your core land of your faith with you, the church lands' wealth, and Catholics' enmity."),
                make("button", { class: "danger", onclick: async () => {
                    if (confirm(`Adopt the Reformation? Your country turns Protestant, and so do your core settlements of your faith. The church lands bring ${money(church)} at once. Your faith then counts −25 in Catholic countries' opinion of you and +15 in Protestants', and for 5 years peasants are likelier to rise (+5% a year). There is no going back.`)) { await ctx.send({ type: "adoptReformation" }); ctx.redraw(); }
                } }, "Adopt the Reformation…")) : ""));
    }

    // a nomad people (RULES.md §2, Nomads; nomads.js): what it means, and settling down once it may
    if (c.nomad) {
        const why = settleError(game, me), edge = c.nomadGuns == null;
        out.push(section(ctx, "Nomads", make("p", {}, `A people of the herds: your land pays ${Math.round(NOMAD_TAX * 100)}% of the tax, ${edge ? `you raise ${NOMAD_LEVY} times the men under any law — until arquebuses are known by half your neighbours by land` : `the guns reached your neighbours ${longDate(c.nomadGuns)}: your horsemen no longer raise more men than anyone`}, and walls hold ${NOMAD_WALLS} times as well against you, in a storm and a siege.`),
            why ? make("p", { class: "hint" }, `Settling down: ${why}.`) : row(ctx, make("span", { class: "hint" }, "Full tax, the levies and sieges of everyone else — for good."),
                make("button", { class: "danger", onclick: async () => {
                    if (confirm(`Settle down? Your land pays its full tax, and your levies and sieges are everyone else's. There is no going back.`)) { await ctx.send({ type: "settleDown" }); ctx.redraw(); }
                } }, "Settle down…"))));
    }

    // what history holds for it in the next 20 years (RULES.md §11, History; history.js): each event, its test and where it stands now,
    // and relief to buy where a rising may be put off
    const ahead = historyFor(game, me);
    if (ahead.length) {
        const says = { rising: "your people rise", state: "a new state rises in your land", split: "your land breaks apart", inherit: "your crown passes to another",
            cede: "your land passes to another", strengthen: "history offers you", war: "history sends you to war", notice: "news" };
        // (another's event to your gain: its crown, or its towns, yours — if that country comes to look as it did then)
        const named = (code) => state.countries[code]?.name ?? code, place = (id) => ctx.name(String(id));
        const gains = (h) => h.kind === "inherit" ? `${named(h.from)} passes to you whole` : `${h.towns.length ? h.towns.map(place).join(", ") : "nothing it still holds"} of ${named(h.from)}'s ${h.towns.length === 1 ? "becomes" : "become"} yours`;
        out.push(section(ctx, "History", make("p", { class: "hint" }, "What history did around now — if your country has come to look like it then. Do well and it passes you by. And what another's history would give you."),
            ...ahead.map((h) => make("div", { class: "history-event" },
                make("p", {}, make("b", {}, `${h.year}: ${h.name}`), ` — ${h.from ? gains(h) : says[h.kind]}`),
                h.why ? make("p", { class: "hint" }, h.why) : "",
                h.from ? make("p", {}, h.test.clauses.length ? `It comes if ${named(h.from)}: ${h.test.clauses.map((x) => `${x.text} ${x.met ? "✓ (yes, now)" : "✗ (no)"}`).join("; or ")}.` : `It comes as long as ${named(h.from)} is still in the game.`)
                : h.test.clauses.length ? make("p", { class: h.test.met ? "bad" : "" }, `It befalls you if: ${h.test.clauses.map((x) => `${x.text} ${x.met ? "✗ (yes, now)" : "✓ (no)"}`).join("; or ")}. ${h.test.met ? "You are at risk." : "You are safe for now."}`) : make("p", {}, "It comes whatever you do."),
                !["rising", "state", "split"].includes(h.kind) ? "" : !h.relief ? make("p", { class: "hint" }, "It cannot be bought off.")
                    : h.relief.error ? make("p", { class: "hint" }, `Relief: ${h.relief.error}.`)
                    : row(ctx, make("span", { class: "hint" }, `Relief — remitted taxes, grain, gifts to the lords — puts it off 10 years.`),
                        make("button", { onclick: async () => {
                            if (confirm(`Buy relief for ${money(h.relief.price)}? ${h.name} is put off 10 years; the next relief costs more.`)) { await ctx.send({ type: "relief", event: h.id }); ctx.redraw(); }
                        } }, `Buy relief (${money(h.relief.price)})`)),
                leadButtons(ctx, h)))));
    }

    // a commercial economy (RULES.md §2; commerce.js), where the map has one: adopted, and what it adds; or what it needs; or the button
    if (commerceAllowed(game)) {
        const why = commerceError(game, me), bonus = commerceBonus(state, c), unrest = commerceUnrest(state, c);
        const markets = Object.values(state.settlements).filter((s) => s.owner === me && s.market).length;
        out.push(section(ctx, "Society", c.commerce != null
            ? make("p", {}, `A commercial economy since ${longDate(c.commerce)}: your tax yields +${Math.round(bonus * 100)}%${bonus < COMMERCE_MAX ? `, 2% more each year up to +${Math.round(COMMERCE_MAX * 100)}%` : ""}.${unrest ? ` Peasants and lords are likelier to rise (+${Math.round(unrest * 100)}% a year) until ${longDate(c.commerce + COMMERCE_UNREST_YEARS * 365)}.` : ""}`)
            : make("p", {}, `Feudal: your peasants owe their lords dues and service. From ${COMMERCE_FROM}, with a market in a quarter of your settlements (${markets} of ${marketsNeeded(state, me)}), you may end serfdom and the feudal levy.`),
            c.commerce == null && why ? make("p", { class: "hint" }, `Not yet: ${why}.`) : "",
            c.commerce == null && !why ? row(ctx, make("span", { class: "hint" }, "Your tax grows 2% a year, up to half as much again; the Feudal levy is gone; for 10 years uprisings are likelier."),
                make("button", { class: "danger", onclick: async () => {
                    if (confirm(`Adopt a commercial economy? Serfdom and the feudal levy end: your tax yields 2% more each year, up to +${Math.round(COMMERCE_MAX * 100)}% in ${Math.round(COMMERCE_MAX / 0.02)} years. Your law can no longer be the Feudal levy — under it now, you go over to a Standing army at once (−3% money). For ${COMMERCE_UNREST_YEARS} years peasants and lords are likelier to rise (+${Math.round(COMMERCE_UNREST * 100)}% a year). There is no going back.`)) { await ctx.send({ type: "adoptCommerce" }); ctx.redraw(); }
                } }, "Adopt a commercial economy…")) : ""));
    }

    // a lost capital — the first, then in a union each joined country's in turn (setCapital names them in that order)
    const lostSeat = capitals.includes(c.capital) ? (c.seats ?? []).find((x) => !capitals.includes(x.at)) : null;
    if (!capitals.includes(c.capital) || lostSeat) {
        const own = Object.values(state.settlements).filter((s) => s.owner === me && !capitals.includes(s.id));
        const cities = own.filter((s) => game.map.scenario.settlements.find((x) => x.id === s.id).type === "city");
        const pick = select(ctx, (cities.length ? cities : own).map((s) => [s.id, ctx.name(String(s.id))]), (cities.length ? cities : own)[0]?.id);
        const what = lostSeat ? `${state.countries[lostSeat.of]?.name ?? lostSeat.of}'s capital, one of your union's,` : "Your capital";
        out.push(section(ctx, "Capital lost", make("p", { class: "bad" }, `${what} is lost. Name a new one: a city if you own one.`), row(ctx, pick, make("button", { class: "primary", onclick: act(ctx, () => ({ type: "setCapital", settlement: Number(pick.value) })) }, "Name it"))));
    }
    return out;
}

// a settlement's compliance with its owner (mirror.js, compliance): a bar to 100%, after which a courthouse makes it core, and
// what it pays meanwhile — its compliance of the non-core half (RULES.md §2, Conquest); nothing for one core for its owner already.
// People of another faith take longer (religion.js), and it says so.
export function complianceBlock(ctx, s) {
    const days = coringDays(ctx.game, s.owner, s.id), c = compliance(s, ctx.state.day, days);
    if (c.core) return "";
    const faith = faithGap(ctx.game, s.owner, s.id) > 0
        ? ctx.make("p", { class: "hint" }, `${RELIGION_NAMES[landReligion(ctx.game, s.id)]} people, of another faith: ${Math.round(days / 365)} years to comply, not 20, and likelier to rise.`) : "";
    const years = Math.floor(c.daysLeft / 365), months = Math.floor((c.daysLeft % 365) / 30.4);
    const left = c.ready ? "compliant: a courthouse makes it core" : `${years ? `${years} year${years === 1 ? "" : "s"} ` : ""}${months} month${months === 1 ? "" : "s"} to go`;
    return ctx.make("div", { class: "compliance" },
        ctx.make("div", { class: "row" }, ctx.make("span", {}, `Compliance ${c.pct}% · pays ${Math.floor(c.pct / 2)}% of a core's money`), ctx.make("span", { class: "hint" }, left)),
        ctx.make("div", { class: "bar" }, ctx.make("i", { style: `width:${c.pct}%` })), faith);
}

// ---------- Shop ----------
export function shopTab(ctx) {
    const { state, game, me, make } = ctx;
    const c = state.countries[me], e = economyOf(game, me), x = game.map.x;
    const out = [];                                          // (the treasury is in the top bar)
    const own = Object.values(state.settlements).filter((s) => s.owner === me);
    const core = own.filter((s) => isCore(state, s, me));
    const capitals = capitalsOf(state, me);
    const settlementOptions = (list) => list.map((s) => [s.id, `${ctx.name(String(s.id))}${capitals.includes(s.id) ? " ★ capital" : ""}`]);
    const capital = capitals.includes(c.capital) ? c.capital : null;
    const cityOf = (s) => game.map.scenario.settlements.find((x) => x.id === s.id)?.type === "city";

    // buildings, in the settlement selected on the map
    const sel = ctx.sel?.kind === "place" ? state.settlements[ctx.sel.key] : null;
    if (sel && sel.owner === me) {
        // (no courthouse where the settlement is core already, where it would do nothing, nor before its people are compliant)
        const ready = compliance(sel, state.day, coringDays(game, me, sel.id)).ready;
        // its people first: the settlement selected is the player's own, and this is the panel it opens (mirror.js, tabForSelection)
        out.push(section(ctx, `Buildings in ${ctx.name(String(sel.id))}${capitals.includes(sel.id) ? " ★ capital" : ""}`, make("p", {}, `${n(sel.pop)} people${sel.cores.includes(me) ? ", core" : ", not core"}.`),
            complianceBlock(ctx, sel), make("div", { class: "buttons" },
            ...Object.keys(BUILDING_PRICE).filter((b) => b !== "courthouse" || sel.courthouse || !sel.cores.includes(me)).map((b) => (sel[b] ? make("span", { class: "owned" }, `✓ ${BUILDING_NAMES[b] ?? b}`)
                : b === "courthouse" && !ready ? make("span", { class: "hint" }, "courthouse: once compliant")
                    // a university: beside a library, in a city or a capital; a star fort: over walls, after the trace italienne
                    : b === "university" && (!sel.library || !(cityOf(sel) || capitals.includes(sel.id))) ? make("span", { class: "hint" }, "university: a city or capital, with a library")
                    : b === "starFort" && (!sel.walls || !c.techs.includes("fortifications")) ? make("span", { class: "hint" }, "star fort: over walls, after the trace italienne")
                    : make("button", { onclick: act(ctx, () => ({ type: "buyBuilding", building: b, settlement: sel.id })) }, `${BUILDING_NAMES[b] ?? b} ${money(BUILDING_PRICE[b])}`))))));
    } else out.push(make("p", { class: "hint" }, "Select one of your settlements on the map to build walls, a library, workshop, market or courthouse there."));

    // raising soldiers (who also man cannons: an army's own soldiers become their crew), armed at once: with the weapon the
    // player chose last (kept in ctx.ui while the page is open), or else pikes, or, should the treasury not pay for them, the best
    // it can, the reserve's first
    // where to raise and to hire: the settlement chosen last (kept in ctx.ui while the page is open) while it is still a core of
    // ours, or else the capital, or the first core settlement
    const kept = (key) => (core.some((s) => s.id === ctx.ui?.[key]) ? ctx.ui[key] : capital ?? core[0]?.id);
    // each settlement trains at most a tenth of its people at once, its room shown by its name; by the thousand, or by the hundred
    // while there is room for fewer than 1000 more — under the law, or in the settlement chosen (RULES.md §8)
    const roomAt = (id) => trainingRoom(state, me, state.settlements[id]);
    const raiseAt = kept("raiseAt"), room = raiseAt !== undefined ? Math.min(e.raiseRoom, roomAt(raiseAt)) : e.raiseRoom;
    const few = room < 1000, per = few ? 100 : 1000;
    const rs = select(ctx, settlementOptions(core).map(([id, label]) => [id, `${label} — room ${n(Math.floor(roomAt(id) / 100) * 100)}`]), raiseAt);
    const rl = numberInput(ctx, few ? Math.max(1, Math.floor(room / 100)) : 1, 1, few ? 9 : Math.max(1, Math.floor(room / 1000)));
    rs.addEventListener("change", () => { if (ctx.ui) ctx.ui.raiseAt = Number(rs.value); ctx.redraw(); });     // its room sets the lots
    const armable = [...WEAPONS, "cannons"].filter((w) => w === "unarmed" || c.techs.includes(w));
    const price = (w) => (w === "cannons" ? CANNON_PRICE : WEAPON_PRICE[w]);
    const rw = select(ctx, armable.map((w) => [w, w === "unarmed" ? "unarmed"
        : w === "cannons" ? `with cannons, 1 to 10 men as its crew (${n(c.reserve.cannons)} in reserve)` : `with ${WEAPON_NAMES[w]} (${n(c.reserve[w])} in reserve)`]), armable.includes(ctx.ui?.raiseWeapon) ? ctx.ui.raiseWeapon
        : armable.includes("pikes") && armingCost(c.reserve, "pikes", Number(rl.value) * per, WEAPON_PRICE.pikes, few).cost <= c.treasury ? "pikes"
        : bestArming(c, 1000, WEAPON_PRICE)?.weapon ?? "unarmed");
    const raiseLabel = () => {
        const { cost } = armingCost(c.reserve, rw.value, Number(rl.value) * per, price(rw.value), few);
        return cost ? `Raise · ${money(cost)} for weapons` : "Raise";
    };
    const raise = make("button", { class: "primary", onclick: act(ctx, () => ({ type: "raise", settlement: Number(rs.value), kind: "soldiers", [few ? "hundreds" : "lots"]: Number(rl.value), weapon: rw.value })) }, raiseLabel());
    // every core settlement at once, the capitals first: as many as each has room for, armed as chosen (mirror.js, recruitAll)
    const everywhere = [...core].sort((a, b) => Number(capitals.includes(b.id)) - Number(capitals.includes(a.id)) || a.id - b.id).map((s) => s.id);
    const recruitPlan = () => recruitAll({ settlements: everywhere, rooms: new Map(everywhere.map((id) => [id, roomAt(id)])), raiseRoom: e.raiseRoom,
        weapon: rw.value, reserve: c.reserve, treasury: c.treasury, price: price(rw.value) });
    const men = (plan) => plan.reduce((k, o) => k + (o.lots ? o.lots * 1000 : (o.hundreds ?? 0) * 100), 0);
    const recruit = make("button", { onclick: actAll(ctx, recruitPlan) });
    const recruitLabel = () => { const k = men(recruitPlan()); recruit.textContent = `Recruit all · ${n(k)}`; recruit.disabled = k === 0; };
    const relabel = () => { raise.textContent = raiseLabel(); recruitLabel(); };
    recruitLabel();
    rw.addEventListener("change", () => { if (ctx.ui) ctx.ui.raiseWeapon = rw.value; relabel(); });
    rl.addEventListener("input", relabel);
    out.push(section(ctx, "Raise soldiers (free)",
        row(ctx, rs, rl, make("span", {}, `× ${per}`), rw),
        make("p", { class: "hint" }, `In a core settlement: ${Math.round(TRAIN_CAPITAL_DAYS / 30.4)} months in the capital, ${Math.round(TRAIN_OTHER_DAYS / 30.4)} elsewhere, at most a tenth of its people at once (the capital a fifth); weapons from the reserve, the rest bought. Soldiers ${n(e.armySoldiers)} of ${n(e.armyCap)}. Recruit all raises as many as there is room for in every core settlement, with the weapon chosen.`),
        make("div", { class: "buttons" }, raise, recruit)));

    // mercenaries
    const ms = select(ctx, settlementOptions(core), kept("hireAt")), ml = numberInput(ctx, 1, 1, 50);
    ms.addEventListener("change", () => { if (ctx.ui) ctx.ui.hireAt = Number(ms.value); hireText(); });
    // what the world has for hire and what the chosen settlement can still take at once (RULES.md §8)
    const hireHint = make("p", { class: "hint" });
    const hireText = () => {
        const s = state.settlements[Number(ms.value)];
        hireHint.textContent = `In a month, with pikes; 15 a man a year. For hire in the world: ${n(Math.floor(state.mercenaries ?? 0))}.`
            + (s ? ` ${ctx.name(String(s.id))} can take ${n(hireRoom(game, me, s))} more at once (a town 1,000, a city 2,000, a capital 4,000).` : "");
    };
    hireText();
    // as many as the cap, the world's companies and the treasury allow, over every core settlement's room, the capitals first (mirror.js, hireAll)
    const hirePlan = () => hireAll({ settlements: everywhere, rooms: new Map(everywhere.map((id) => [id, hireRoom(game, me, state.settlements[id])])),
        capLeft: (e.mercenaryCap ?? e.armyCap) - e.mercenaries - c.hires.reduce((k, h) => k + h.n, 0), forHire: state.mercenaries ?? 0, treasury: c.treasury, price: MERCENARY_PRICE });
    const hiring = men(hirePlan());
    out.push(section(ctx, "Hire mercenaries",
        row(ctx, ms, ml, make("span", {}, `× 1000 · ${money(MERCENARY_PRICE)}`)), hireHint,
        make("div", { class: "buttons" }, make("button", { onclick: act(ctx, () => ({ type: "hireMercenaries", settlement: Number(ms.value), lots: Number(ml.value) })) }, "Hire"),
            make("button", { onclick: actAll(ctx, hirePlan), disabled: hiring ? undefined : "disabled" }, `Hire all · ${n(hiring)}`))));

    // weapons into the reserve, as many lots at once as asked
    const wl = numberInput(ctx, 1, 1, 50);
    // only what can be bought (the Research tab shows what is still to unlock)
    const weaponRows = Object.keys(WEAPON_PRICE).filter((w) => c.techs.includes(w)).map((w) => row(ctx, make("span", { class: "w" }, `${WEAPON_NAMES[w]}: ${n(c.reserve[w])} in reserve`),
        make("button", { onclick: act(ctx, () => ({ type: "buyWeapons", weapon: w, lots: Number(wl.value) })) }, `Buy · ${money(WEAPON_PRICE[w])} a lot`)));
    weaponRows.push(row(ctx, make("span", { class: "w" }, `cannons: ${n(c.reserve.cannons)} in reserve`), make("button", { onclick: act(ctx, () => ({ type: "buyWeapons", weapon: "cannons", lots: Number(wl.value) })) }, `Buy · ${money(CANNON_PRICE)} a lot`)));
    out.push(section(ctx, "Weapons", row(ctx, make("span", {}, "Lots to buy"), wl, make("span", { class: "hint" }, "a lot is 1000 weapons, or 100 cannons")),
        ...weaponRows, make("p", { class: "hint" }, "Equip an army from the reserve in its own panel.")));

    // people, as many lots of 1000 as asked (RULES.md §3): the button says how many and what they cost — the engine refuses what the
    // treasury cannot pay
    const pl = numberInput(ctx, 1, 1, 1000);
    const peopleLabel = () => `Buy ${n(Math.max(1, Math.floor(Number(pl.value) || 1)) * 1000)} people · ${money(Math.max(1, Math.floor(Number(pl.value) || 1)) * PEOPLE_PRICE)}`;
    const buyPeople = make("button", { onclick: act(ctx, () => ({ type: "buyPeople", lots: Math.max(1, Math.floor(Number(pl.value) || 1)) })) }, peopleLabel());
    pl.addEventListener("input", () => { buyPeople.textContent = peopleLabel(); });
    // and how many more the settlements have room for (RULES.md §3: a town to 20,000 at most, a city to 40,000)
    const peopleLeft = peopleRoom(game, me);
    out.push(section(ctx, "People", row(ctx, pl, make("span", {}, "× 1000"), buyPeople),
        make("p", { class: "hint" }, peopleLeft >= 1000 ? `Room for ${n(Math.floor(peopleLeft / 1000) * 1000)} more: buying brings a town to 20,000 people at most, a city to 40,000.`
            : "Your settlements are full: buying brings a town to 20,000 people at most, a city to 40,000. They still grow.")));

    // sharpshooters at your passes
    const passes = game.map.scenario.passes.filter((p) => state.settlements[p.land]?.owner === me);
    if (c.techs.includes("sharpshooters") && passes.length) {
        const ps = select(ctx, passes.map((p) => [p.id, `${p.id}${state.posts[p.id] ? ` (${state.posts[p.id].n})` : ""}`]), passes[0].id), pl = numberInput(ctx, 1, 1, 5);
        out.push(section(ctx, "Sharpshooters",
            row(ctx, ps, pl, make("span", {}, `× 100, ${money(SHARPSHOOTER_PRICE)} each; at most ${SHARPSHOOTERS_PER_PASS * x} a pass`)),
            make("button", { onclick: act(ctx, () => ({ type: "buySharpshooters", pass: ps.value, lots: Number(pl.value) })) }, "Station")));
    }

    // ships in your ports
    const ports = own.filter((s) => game.map.nodes.get(String(s.id)).port);
    if (ports.length) {
        const kinds = SHIPS.filter((k) => c.techs.includes(k));
        // the port chosen last (kept in ctx.ui while the page is open) while it is still ours, or else the capital's, or the first;
        // the kind of ship chosen last, or else the first
        const keptPort = ports.some((s) => s.id === ctx.ui?.buildAt) ? ctx.ui.buildAt : ports.find((s) => s.id === capital)?.id ?? ports[0].id;
        const bp = select(ctx, settlementOptions(ports), keptPort), bk = select(ctx, kinds.map((k) => [k, `${SHIP_NAMES[k]} · ${money(SHIP_PRICE[k])} for 10`]), kinds.includes(ctx.ui?.shipKind) ? ctx.ui.shipKind : kinds[0]), bl = numberInput(ctx, 1, 1, 20);
        bp.addEventListener("change", () => { if (ctx.ui) ctx.ui.buildAt = Number(bp.value); });
        bk.addEventListener("change", () => { if (ctx.ui) ctx.ui.shipKind = bk.value; });
        out.push(section(ctx, "Ships",
            row(ctx, bp, bk, bl, make("span", {}, "× 10")),
            make("p", { class: "hint" }, "Ships in port need no crew; at sea each takes 50, within the navy cap."),
            make("button", { onclick: act(ctx, () => ({ type: "buyShips", port: Number(bp.value), kind: bk.value, lots: Number(bl.value) })) }, "Build")));
    }

    // what is on its way
    const queue = [...c.training.map((t) => `${n(t.n)} soldiers${t.weapon && t.weapon !== "unarmed" ? ` with ${WEAPON_NAMES[t.weapon]}` : ""} at ${ctx.name(String(t.settlement))}, ready ${longDate(t.ready)}`),
        ...c.hires.map((h) => `${n(h.n)} mercenaries at ${ctx.name(String(h.settlement))}, arriving ${longDate(h.ready)}`)];
    if (queue.length) out.push(section(ctx, "On their way", make("ul", { class: "queue" }, ...queue.map((q) => make("li", {}, q)))));
    return out;
}

// ---------- Research ----------
export function researchTab(ctx) {
    const { state, game, me, make } = ctx;
    const c = state.countries[me], e = economyOf(game, me);
    const out = [section(ctx, "Research",
        line(ctx, "R in store", n(c.r)),
        line(ctx, "R a year", n(e.rPerYear)),
        // rivals and the spread of ideas, where the scenario has them (RULES.md §4)
        ...(c.rivals ? [make("p", { class: "hint" }, c.rivals.length
            ? `Rivals: ${c.rivals.map((r) => state.countries[r]?.name ?? r).join(", ")} — +${Math.round(rivalBonus(c) * 100)}% to your research (10% each, up to 50%).`
            : "No rivals: no neighbour or enemy of between half and twice your military power to drive your research on (10% each, up to 50%).")] : []),
        make("p", { class: "hint" }, "Choose one tech at a time. It unlocks the moment your R covers its cost, which is taken from the store; unspent R banks."))];
    // a people without the arms of the rest (RULES.md §5, Arms) learns those first, each from a neighbour or an enemy that has it
    const lacked = lackedArms(state, me), learnable = lacked.length ? learnableArms(game, me) : [], stoneAge = lacked.includes("steel");
    // nothing being researched: say so, and offer the cheapest tech open now at one click (R only piles up meanwhile)
    if (!c.target) {
        const next = stoneAge ? learnable[0] : learnable[0] ?? cheapestOpenTech(techsOf(game, me), c.techs, (id) => techCost(game, id, me), dateOf(state.day).year), open = next && [next];
        out.unshift(open
            ? make("div", { class: "notice" },
                make("p", {}, make("b", {}, "Nothing is being researched."), " R piles up meanwhile."),
                make("button", { class: "primary", onclick: act(ctx, () => ({ type: "research", tech: open[0] })) }, `Research ${TECH_NAMES[open[0]]} · ${money(techCost(game, open[0], me))} R`))
            : stoneAge ? make("div", { class: "notice" }, make("p", {}, make("b", {}, "Nothing to learn yet."), " Your people learn steel, horses, cannons and ships only from a neighbour or an enemy who has them."))
                : Object.keys(techsOf(game)).every((t) => c.techs.includes(t))
                    ? make("div", { class: "notice done" }, make("p", {}, make("b", {}, "Every technology is researched."), " R still banks, for nothing."))
                    : make("div", { class: "notice" }, make("p", {}, make("b", {}, "Nothing can be researched yet."), " Each technology needs the one before it.")));
    }
    if (lacked.length) {
        const arms = lacked.map((id) => {
            const cost = techCost(game, id), target = c.target === id, can = learnable.includes(id) && !target;
            const bar = make("div", { class: "bar" }, make("i", { style: `width:${Math.min(100, (c.r / cost) * 100).toFixed(1)}%` }));
            return make("div", { class: `tech${target ? " target" : ""}` },
                make("div", { class: "row" }, make("b", {}, TECH_NAMES[id]), make("span", { class: "hint" }, `${money(cost)} R · ${learnable.includes(id) || target ? "a neighbour or enemy has it" : "nobody near has it"}`)),
                ...(target ? [bar, make("span", { class: "hint" }, "being learnt")] : []),
                ...(can ? [make("button", { onclick: act(ctx, () => ({ type: "research", tech: id })) }, "Learn")] : []));
        });
        out.push(section(ctx, "Arms to learn", make("p", { class: "hint" }, stoneAge ? `Until it has steel your army fights at ${Math.round(c.arms * 100)}%. The technologies below wait until every arm is learnt.` : "Each learnt from a neighbour by land that has it, beside your research."), ...arms));
    }
    // (with this map's years: research.js, techsOf)
    const rows = Object.entries(techsOf(game, me)).map(([id, t]) => {
        const year = dateOf(state.day).year, early = t.from > year;
        const cost = techCost(game, id, me), have = c.techs.includes(id), open = !have && (!t.needs || c.techs.includes(t.needs)) && !early && !stoneAge && !t.closed, target = c.target === id;
        const bar = make("div", { class: "bar" }, make("i", { style: `width:${Math.min(100, (c.r / cost) * 100).toFixed(1)}%` }));
        return make("div", { class: `tech${have ? " done" : ""}${target ? " target" : ""}` },
            make("div", { class: "row" }, make("b", {}, TECH_NAMES[id]), make("span", { class: "hint" }, have ? "unlocked" : `${money(cost)} R${c.known?.[id] ? ` (−${Math.round((1 - spreadShare(c, id)) * 100)}%: ${c.known[id]} near know it)` : ""}${t.needs ? ` · needs ${TECH_NAMES[t.needs] ?? t.needs}` : ""}${t.from ? ` · from ${t.from}` : ""}`)),
            ...(TECH_WHAT[id] ? [make("span", { class: "hint" }, TECH_WHAT[id])] : []),
            ...(target ? [bar] : []),
            // a gun this land did not make, learnt only once a neighbour, trading partner or enemy has it (research.js, gunClosed): why
            ...(!have && t.closed && !target ? [make("span", { class: "hint" }, typeof t.closed === "string" ? t.closed.replace(/^\w+ must be /, "") : "learnt from those who have it: none of your neighbours, trading partners or enemies has it yet")] : []),
            ...(open && !target ? [make("button", { onclick: act(ctx, () => ({ type: "research", tech: id })) }, "Research")] : []),
            ...(target ? [make("span", { class: "hint" }, "being researched")] : []));
    });
    out.push(section(ctx, "Technologies", ...rows));
    return out;
}

// ---------- Fleets ----------
export function fleetPanel(ctx, f) {
    const { state, game, me, make } = ctx, zones = game.map.zones;
    const total = SHIPS.reduce((k, s) => k + f.ships[s], 0);
    const out = [make("h2", {}, ctx.swatch(f.owner), ` Fleet ${f.id} · ${state.countries[f.owner].name}`),
        make("p", { class: "men" }, SHIPS.filter((s) => f.ships[s]).map((s) => `${n(f.ships[s])} ${SHIP_NAMES[s]}`).join(" · ") || "no ships")];
    const status = f.moving ? `Sailing from ${zones.get(f.zone).name} to ${zones.get(f.moving.to).name}, there ${longDate(Math.ceil(f.moving.end))}.`
        : f.port ? `In port at ${ctx.name(String(f.port))}.`
            : `At sea in ${zones.get(f.zone).name}.${f.order ? (f.order.type === "patrol" ? " On patrol." : ` Blockading ${ctx.name(String(f.order.port))}.`) : ""}`;
    out.push(make("p", {}, status));
    // orders by a click on the map too (game.js, orderFleet): said here, where they are found
    if (f.owner === me) out.push(make("p", { class: "hint" }, "Or click on the map: the sea to sail there (zone by zone), a port of yours to enter it, an enemy's to blockade it."));
    if (f.owner !== me || f.moving) return out;

    const buttons = [];
    const zone = zones.get(f.zone);
    const ports = zone.ports.filter((p) => state.settlements[p]?.owner === me && p !== f.port);
    if (f.port) buttons.push(make("button", { onclick: go(ctx, () => ({ type: "sail", fleet: f.id, zone: f.zone })) }, "Put to sea"));
    if (ports.length) {
        const pick = select(ctx, ports.map((p) => [p, ctx.name(String(p))]), ports[0]);
        buttons.push(row(ctx, pick, make("button", { onclick: go(ctx, () => ({ type: "sail", fleet: f.id, port: Number(pick.value) })) }, "Enter port")));
    }
    if (zone.next.length) {
        const pick = select(ctx, zone.next.map((z) => [z, zones.get(z).name]), zone.next[0]);
        buttons.push(row(ctx, pick, make("button", { onclick: go(ctx, () => ({ type: "sail", fleet: f.id, zone: pick.value })) }, "Sail (2 months)")));
    }
    if (!f.port) {
        buttons.push(make("button", { onclick: go(ctx, () => ({ type: "patrol", fleet: f.id })) }, "Patrol"));
        const enemyPorts = zone.ports.filter((p) => state.wars.some((w) => w.split("|").includes(me) && w.split("|").includes(state.settlements[p]?.owner)));
        if (enemyPorts.length) {
            const pick = select(ctx, enemyPorts.map((p) => [p, ctx.name(String(p))]), enemyPorts[0]);
            buttons.push(row(ctx, pick, make("button", { onclick: go(ctx, () => ({ type: "blockade", fleet: f.id, port: Number(pick.value) })) }, "Blockade")));
        }
        if (f.order) buttons.push(make("button", { onclick: act(ctx, () => ({ type: "hold", fleet: f.id })) }, "Hold"));
    }
    if (total > 1) {
        const half = !f.moving && halfFleet(f);
        if (half) buttons.push(make("button", { onclick: act(ctx, () => half) }, "Split in half"));
        const inputs = SHIPS.filter((s) => f.ships[s]).map((s) => [s, numberInput(ctx, 0, 0, f.ships[s])]);
        buttons.push(make("details", {}, make("summary", {}, "Split…"),
            ...inputs.map(([s, i]) => make("label", {}, `${SHIP_NAMES[s]} `, i)),
            make("button", { class: "primary", onclick: async () => { const ships = {}; for (const [s, i] of inputs) if (Number(i.value)) ships[s] = Number(i.value); await ctx.send({ type: "splitFleet", fleet: f.id, ships }); ctx.redraw(); } }, "Split")));
    }
    for (const o of Object.values(state.fleets).filter((x) => x.owner === me && x.id !== f.id && !x.moving && x.zone === f.zone && x.port === f.port)) {
        buttons.push(make("button", { onclick: act(ctx, () => ({ type: "mergeFleet", fleet: f.id, into: o.id })) }, `Merge into the fleet of ${fleetStrength(o)}`));
    }
    out.push(make("div", { class: "buttons vertical" }, ...buttons));
    return out;
}

// ---------- an army's equipment ----------
// `k` of an army's cannons disbanded (RULES.md §8): to the reserve, their crew home — 10 a cannon, all but those the cannons left need
export const disbandCannons = (a, k) => ({ type: "disband", army: a.id, cannons: k, crew: Math.max(0, Math.min(k * CREW_PER_CANNON, a.crew - (a.cannons - k) * CREW_PER_CANNON)) });
export function armyEquipment(ctx, a) {
    const { state, make, me } = ctx, c = state.countries[me], out = [];
    const reserve = Object.entries(c.reserve).filter(([, k]) => k > 0).map(([w, k]) => `${n(k)} ${w === "cannons" ? "cannons" : WEAPON_NAMES[w]}`);
    const have = WEAPONS.filter((w) => a.men[w]);
    // by default the unarmed are armed with the best weapon the country has that the men do not carry already
    const start = have.includes("unarmed") ? "unarmed" : have[0];
    const choices = WEAPONS.filter((w) => w === "unarmed" || c.techs.includes(w));
    const best = BEST_FIRST.find((w) => w !== start && choices.includes(w));
    const from = select(ctx, have.map((w) => [w, `${n(a.men[w])} ${WEAPON_NAMES[w]}`]), start);
    const to = select(ctx, choices.map((w) => [w, WEAPON_NAMES[w]]), best);
    // by default every man of the kind chosen
    const count = numberInput(ctx, a.men[start] || 100, 1, 1000000, 10);
    from.addEventListener("change", () => { count.value = String(a.men[from.value]); });
    const cannons = numberInput(ctx, 1, 1, 1000);
    // the unarmed armed at one click: the weapons missing from the reserve are bought first
    const arming = bestArming(c, a.men.unarmed, WEAPON_PRICE);
    if (arming) {
        out.push(make("button", { class: "primary", onclick: async () => {
            const bought = arming.lots ? await ctx.send({ type: "buyWeapons", weapon: arming.weapon, lots: arming.lots }) : { ok: true };
            if (bought?.ok) await ctx.send({ type: "equip", army: a.id, from: "unarmed", to: arming.weapon, n: arming.n });
            ctx.redraw();
        } }, `Arm ${n(arming.n)} unarmed with ${WEAPON_NAMES[arming.weapon]}${arming.cost ? ` · ${money(arming.cost)}` : ""}`));
    }
    // swords and older guns given the best gun at one click, as many as the reserve and the treasury allow (mirror.js, modernising)
    const mod = modernising(c, a.men, WEAPON_PRICE);
    if (mod?.n) {
        out.push(make("button", { onclick: async () => {
            const bought = mod.lots ? await ctx.send({ type: "buyWeapons", weapon: mod.weapon, lots: mod.lots }) : { ok: true };
            if (bought?.ok) for (const j of mod.jobs) if (!(await ctx.send({ type: "equip", army: a.id, from: j.from, to: mod.weapon, n: j.n }))?.ok) break;
            ctx.redraw();
        } }, `Modernise ${n(mod.n)}${mod.n < mod.want ? ` of ${n(mod.want)}` : ""} with ${WEAPON_NAMES[mod.weapon]}${mod.cost ? ` · ${money(mod.cost)}` : ""}`));
    } else if (mod) out.push(make("p", { class: "hint" }, `${n(mod.want)} men carry older weapons than ${WEAPON_NAMES[mod.weapon]}: the treasury cannot buy a lot of them.`));
    // pikes to muskets, the army's every pikeman at once (mirror.js, pikesToMuskets): the player's choice — a third pikes is as strong
    // in battle, and cheaper
    const pk = pikesToMuskets(c, a.men, WEAPON_PRICE);
    if (pk?.affordable) {
        out.push(make("button", { onclick: async () => {
            const bought = pk.lots ? await ctx.send({ type: "buyWeapons", weapon: "muskets", lots: pk.lots }) : { ok: true };
            if (bought?.ok) await ctx.send({ type: "equip", army: a.id, from: "pikes", to: "muskets", n: pk.n });
            ctx.redraw();
        } }, `Pikes to muskets: all ${n(pk.n)}${pk.cost ? ` · ${money(pk.cost)}` : ""}`),
        make("p", { class: "hint" }, "A third pikes and the rest muskets is as strong in battle and cheaper; all muskets counts for more on paper and cannot drop under the third."));
    } else if (pk) out.push(make("p", { class: "hint" }, `Muskets for all ${n(pk.n)} pikemen cost ${money(pk.cost)}: more than the treasury holds.`));
    out.push(make("details", { class: "equip" }, make("summary", {}, "Equip, disband, dismiss…"),
        make("p", { class: "hint" }, `Reserve: ${reserve.join(", ") || "empty"}.`),
        // (an army of cannons and their crew alone has no men to change or disband: its cannons are returned or disbanded)
        have.length ? row(ctx, make("span", {}, "Change"), count, from, make("span", {}, "to"), to,
            make("button", { onclick: act(ctx, () => ({ type: "equip", army: a.id, from: from.value, to: to.value, n: Number(count.value) })) }, "Equip")) : "",
        c.reserve.cannons || a.cannons ? row(ctx, cannons,
            make("button", { onclick: act(ctx, () => ({ type: "equipCannons", army: a.id, n: Number(cannons.value) })) }, "Add cannons"),
            a.cannons ? make("button", { onclick: act(ctx, () => ({ type: "equipCannons", army: a.id, n: -Number(cannons.value) })) }, "Return cannons") : "",
            a.cannons ? make("button", { title: "The cannons go to the reserve, their crew home", onclick: act(ctx, () => disbandCannons(a, Number(cannons.value))) }, "Disband cannons") : "") : "",
        c.reserve.cannons || a.cannons ? make("p", { class: "hint" }, "Each cannon is manned by 10 of the army's soldiers, unarmed men first; their weapons go to the reserve. Returned, they are soldiers again, unarmed; disbanded, they go home.") : "",
        make("div", { class: "buttons" },
            have.length ? make("button", { title: "Send the men home; their weapons go to the reserve", onclick: act(ctx, () => ({ type: "disband", army: a.id, men: { [from.value]: Number(count.value) } })) }, "Disband men") : "",
            a.mercs ? make("button", { onclick: act(ctx, () => ({ type: "dismissMercenaries", army: a.id, n: Math.min(a.mercs, Number(count.value)) })) }, `Dismiss mercenaries (${n(a.mercs)})`) : "")));
    return out;
}
