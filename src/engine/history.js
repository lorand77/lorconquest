// The scenario's events (RULES.md §11, History; SCENARIO.md, Events): what history did on a date, if the game has come to look like
// it — the Later Jin rising in Liaodong, drought and risings in Shaanxi, the fall of Beijing. Each event has a year and a country, a
// kind, and a test: from its year, on 1 January of each of the next 10 years, it happens if the country is still in the game and
// any clause of the test is true of it (fewer towns than it began with; in debt; a named country holding any of its towns of the
// start; weaker or stronger than a named country; of a named faith; at war with a named country; a named country not holding a
// named town) — a country doing well escapes it. The kinds:
//   rising     its people rise in the named towns it holds — a share of each town's people, less the country's own soldiers there —
//              as one band of rebels (RULES.md §11), which becomes the named state when it rises as one
//   strengthen the country gains an army at its capital, money, cores on the named towns, and perhaps a new name
//   war        the country declares war on another — or on whoever holds a named town — as declaring does
//   state      a new country rises in the named towns the country holds — a share of each town's people its army — at war with it
//              (the Safavids at Tabriz, Babur at Kabul); perhaps with a commercial economy, the Indies to sail for, a fleet and a sea
//              power's allowance of ships (the Dutch Republic)
//   split      groups of the country's towns become new countries of their own, at peace with it (the Bahmani sultanate in five) —
//              perhaps with ten years' truce with their neighbours, it among them, and perhaps for good: its claim on them given up
//   inherit    the country passes whole to another, as a union does — never a person's country (Hungary after Mohács)
//   cede       the named towns it holds pass to another country, core for it, without a war (Dijon to France in 1482)
//   notice     nothing happens but the news
// An event's country may be "the holder of" a town: whoever holds it when the event is tested.
// Five years before its year a notice foretells it to the country. A country a rising, a new state or a split threatens may buy relief (the "relief" command):
// two years of the tax of the towns it names (never less than half a year of all its tax), more each time, put the event off 10 years —
// twice at most — unless the scenario says it cannot be bought off (Ming's peasants). What has been fired, put off or bought is kept in the state (`history`, an optional key).
import { meleeOf } from "./arms.js";
import { emptyMen, menOf } from "./army.js";
import { YEAR_DAYS } from "./calendar.js";
import { absorb, declareWar, evictClosed, openWar, addAgreement } from "./diplomacy.js";
import { economyOf, ownedBy } from "./economy.js";
import { settle } from "./fighting.js";
import { leavePort, payOffPortless } from "./naval.js";
import { joinArmy } from "./forces.js";
import { militaryPowerOf, neighboursOf } from "./opinion.js";
import { RELIGION_NAMES } from "./religion.js";
import { armiesAt, armyList, atWar, handOver, makeCountry, newFleet, warKey } from "./state.js";
import { commerceAllowed } from "./commerce.js";
import { agreementsBetween } from "./relations.js";

const isHuman = (st, c) => st.humans.includes(c);

export const HISTORY_WINDOW = 10, HISTORY_FORETELL = 5, HISTORY_AHEAD = 20, RELIEF_YEARS = 10, RELIEF_PRICE = 2, RELIEF_FLOOR = 0.5, RELIEF_MAX = 2;

export const eventsOf = (game) => game.map.scenario.events ?? [];
const record = (st, id) => (st.history ??= {})[id] ??= {};
const yearNow = (st) => 1440 + Math.floor(st.day / YEAR_DAYS);
// the year an event is due: its own, put off by any relief bought
export const dueYear = (st, ev) => ev.year + (st.history?.[ev.id]?.delay ?? 0);
const inGame = (st, code) => Boolean(code) && Boolean(st.countries[code]) && st.countries[code].out == null && !st.countries[code].rebel;
// whom the event befalls today: its country, or the holder of its town
export const countryOf = (st, ev) => ev.country ?? (ev.holderOf ? st.settlements[ev.holderOf]?.owner ?? null : null);
// the kinds that threaten a country, which relief may put off
const THREATS = new Set(["rising", "state", "split"]);

// the towns a country held at the start, and whether `by` (or one of its subjects) holds any of them now
const startTowns = (game, code) => [...game.map.startOwner].filter(([id, c]) => c === code && !game.map.sites.has(id)).map(([id]) => id);
export function holdsOf(game, by, code) {
    const st = game.state;
    return startTowns(game, code).some((id) => {
        let c = st.settlements[id]?.owner;
        for (let guard = 0; c && guard < 16; guard++) { if (c === by) return true; c = st.countries[c]?.overlord; }
        return false;
    });
}

// the event's test, clause by clause, for its country today: { met, clauses: [{ text, met }] } — no clauses: always met
// — one for people only (forPeople: "for a person" in the scenario) a computer's country always meets: the computer's late Ming falls as
// history's did, a person's only if it plays as badly
export function testOf(game, ev) {
    const st = game.state, code = countryOf(st, ev), name = (c) => st.countries[c]?.name ?? c;
    if (ev.forPeople && !isHuman(st, code)) return { met: true, clauses: [] };
    const clauses = (ev.test ?? []).map((t) => {
        if (t.kind === "fewer") { const now = ownedBy(st, code).length, then = startTowns(game, code).length; return { text: `fewer towns than in 1440 (${now} of ${then})`, met: now < then }; }
        if (t.kind === "debt") return { text: "in debt", met: (st.countries[code]?.treasury ?? 0) < 0 };
        if (t.kind === "holds") return { text: `${name(t.by)} holding any of ${t.of ? `${name(t.of)}'s` : "its"} towns of 1440`, met: holdsOf(game, t.by, t.of ?? code) };
        if (t.kind === "war") return { text: `at war with ${name(t.with)}`, met: atWar(st, code, t.with) };
        if (t.kind === "lost") return { text: `${name(t.who)} not holding ${game.map.nodes.get(String(t.town))?.name ?? t.town}`, met: st.settlements[t.town]?.owner !== t.who };
        if (t.kind === "faith") return { text: `${RELIGION_NAMES[t.faith] ?? t.faith}`, met: st.countries[code]?.religion === t.faith };
        if (t.kind === "stronger") return { text: `stronger than ${name(t.than)}`, met: inGame(st, t.than) && militaryPowerOf(st, code) > militaryPowerOf(st, t.than) };
        if (t.kind === "weaker") return { text: `weaker than ${name(t.than)}`, met: inGame(st, t.than) && militaryPowerOf(st, code) < militaryPowerOf(st, t.than) };
        return { text: "?", met: false };
    });
    return { met: !clauses.length || clauses.some((c) => c.met), clauses };
}

// is the event still to come: not fired, its window not over, its country in the game
export const pending = (st, ev) => !st.history?.[ev.id]?.fired && yearNow(st) <= dueYear(st, ev) + HISTORY_WINDOW && inGame(st, countryOf(st, ev));

// 1 January (day.js): each event foretold five years before its year, and fired in its window when its test is met
export function historyYear(game, events) {
    const st = game.state, year = yearNow(st);
    for (const ev of eventsOf(game)) {
        if (!pending(st, ev)) continue;
        const due = dueYear(st, ev);
        const code = countryOf(st, ev);
        if (year === due - HISTORY_FORETELL) events.push({ type: "foretold", day: st.day, country: code, event: ev.id, name: ev.name, year: due });
        if (year < due || !testOf(game, ev).met) continue;
        const towns = ev.kind === "split" ? ev.groups.flatMap((g) => g.towns) : ev.towns;
        if (towns && !towns.some((id) => st.settlements[id]?.owner === code)) continue;
        if (ev.kind === "state" && st.countries[ev.code]) continue;                  // (made already: an event once only)
        if (ev.kind === "inherit" && (isHuman(st, code) || !inGame(st, ev.by))) continue;
        if (ev.kind === "cede" && (!inGame(st, ev.to) || ev.to === code)) continue;
        const rec = record(st, ev.id);
        rec.fired = st.day;
        const made = fire(game, ev, events);
        // a person who said they would lead it, still ruling the country it befalls, takes what it made (RULES.md §11, Leading a revolt)
        if (rec.leader === code && isHuman(st, code)) lead(game, code, ledBy(st, ev, made, rec.group), events);
    }
}

// ---------- leading what an event makes (RULES.md §11, Leading a revolt) ----------
// the kinds that make a country a person may lead: a rising's rebels, a new state, one of a split's countries
const LEADABLE = new Set(["rising", "state", "split"]);
// what of an event's making a person takes: the state, the split's group they chose, the rising's rebels
const ledBy = (st, ev, made, group) => (ev.kind === "state" ? ev.code : ev.kind === "split" ? (made.includes(group) ? group : null) : made[0] ?? null);
// the seat moves only to something that stands: a country with land or men (a rising none rose in leaves them where they were)
function lead(game, from, to, events) {
    const st = game.state;
    if (!to || !st.countries[to] || st.countries[to].out != null) return;
    if (!Object.values(st.settlements).some((s) => s.owner === to) && !armyList(st).some((a) => a.owner === to)) return;
    handOver(st, from, to, events);
}

// why `code` may not lead event `id` (for a split, its group `group`) — stage it now if its year has come, or be signed up to lead it
// when it comes — or null. Only a person, for an event that befalls their own country and makes one, still to come, with towns of its
// still theirs; never a union's rulers (their peasants are no one person's to lead). Its test need not be met: staging it is the point
export function leadEventError(game, code, id, group) {
    const st = game.state, ev = eventsOf(game).find((e) => e.id === id);
    if (!ev) return `no event ${id}`;
    if (!isHuman(st, code)) return "only a person leads what history raises";
    if (countryOf(st, ev) !== code) return `${ev.name} does not befall your country`;
    if (!LEADABLE.has(ev.kind)) return `${ev.name} makes no country to lead`;
    if (!pending(st, ev)) return `${ev.name} is past`;
    if (st.memory.unions?.includes(code)) return "a union's rulers cannot leave it for its rebels";
    if (ev.kind === "state" && st.countries[ev.code]) return `${ev.as} has risen already`;
    if (ev.kind === "split" && !ev.groups.some((g) => g.code === group)) return `say which of ${ev.groups.map((g) => g.name).join(", ")} you would lead`;
    const towns = ev.kind === "split" ? ev.groups.find((g) => g.code === group).towns : ev.towns;
    if (towns && !towns.some((tid) => st.settlements[tid]?.owner === code)) return `you hold none of the towns where ${ev.name} would happen`;
    return null;
}
// staged now if its year has come — fired as on 1 January, whatever its test — and the person takes what it made; else signed up for it
// (`cancel`: no longer)
export function leadEvent(game, code, id, group, events, cancel = false) {
    const st = game.state, ev = eventsOf(game).find((e) => e.id === id), rec = record(st, ev.id);
    if (cancel) { delete rec.leader; delete rec.group; return; }
    if (yearNow(st) < dueYear(st, ev)) {
        rec.leader = code;
        if (ev.kind === "split") rec.group = group; else delete rec.group;
        events.push({ type: "leading", day: st.day, country: code, event: ev.id, name: ev.name, year: dueYear(st, ev) });
        return;
    }
    rec.fired = st.day;
    const made = fire(game, ev, events);
    lead(game, code, ledBy(st, ev, made, group), events);
}

const TRUCE_YEARS = 10;

// what it made, for a person to lead (above): [the rising's rebels], [the new state], [the split's countries]; [] otherwise
function fire(game, ev, events) {
    const st = game.state, code = countryOf(st, ev), c = st.countries[code], made = [];
    ev = { ...ev, country: code };
    events.push({ type: "history", day: st.day, country: code, event: ev.id, name: ev.name, kind: ev.kind });
    if (ev.kind === "rising") {
        // one band for the event's rebels: an earlier event's of the same band, if still up, or a new one
        let rebel = Object.keys(st.countries).find((x) => st.countries[x].rebel && st.countries[x].of === ev.country && st.countries[x].band === ev.band && ev.band);
        if (!rebel) {
            rebel = `REB${++st.rebels}`;
            st.countries[rebel] = { code: rebel, name: ev.band ?? `Rebels of ${c.name}`, capital: null, rebel: true, of: ev.country, treasury: 0, raised: {}, holding: null,
                ...(ev.band ? { band: ev.band } : {}), ...(ev.as ? { named: ev.as } : {}) };
            st.wars.push(warKey(rebel, ev.country));
            st.wars.sort();
        }
        made.push(rebel);
        for (const id of ev.towns) {
            const s = st.settlements[id];
            if (s?.owner !== ev.country) continue;
            // a share of its people, less the country's soldiers standing in it (RULES.md §11, History: garrisons)
            const garrison = armiesAt(st, String(id)).filter((a) => a.owner === ev.country).reduce((n, a) => n + menOf(a), 0);
            const n = Math.round(ev.share * s.pop - garrison);
            if (n < 1) continue;
            const men = emptyMen();
            men[meleeOf(c)] = n;
            const army = joinArmy(st, rebel, String(id), { men });
            events.push({ type: "uprising", day: st.day, country: ev.country, rebels: rebel, army: army.id, men: n, at: id, event: ev.id });
            settle(game, String(id), events);
        }
    } else if (ev.kind === "strengthen") {
        // raised in the town the event names if the country holds it (the Qing at Shanhaiguan), else in its capital
        const where = ev.at != null && st.settlements[ev.at]?.owner === ev.country ? ev.at : c.capital;
        if (ev.men && st.settlements[where]?.owner === ev.country) {
            const men = emptyMen();
            men[meleeOf(c)] = ev.men;
            joinArmy(st, ev.country, String(where), { men });
        }
        c.treasury += ev.money ?? 0;
        for (const id of ev.cores ?? []) if (st.settlements[id] && !st.settlements[id].cores.includes(ev.country)) st.settlements[id].cores.push(ev.country);
        if (ev.rename) c.name = ev.rename;
    } else if (ev.kind === "war") {
        const target = ev.target ?? st.settlements[ev.targetHolderOf]?.owner;
        if (target !== code && inGame(st, target) && !atWar(st, code, target) && c.overlord !== target && st.countries[target].overlord !== code) declareWar(game, code, target, events);
    } else if (ev.kind === "state") {
        const named = ev.towns.filter((id) => st.settlements[id]?.owner === code);
        // and the colonies the countries it names founded, held by the event's country now, wherever they lie: a country that rises with
        // the land that founded them takes them (the Dutch Republic, Burgundy's — RULES.md §11)
        const colonies = ev.colonies ? Object.values(st.settlements).filter((s) => s.owner === code && s.founded !== undefined && ev.colonies.includes(s.founder) && !named.includes(s.id)).map((s) => s.id) : [];
        const towns = [...named, ...colonies];
        const state = newState(game, { code: ev.code, name: ev.as, colour: ev.colour, religion: ev.faith ?? c.religion ?? null, towns, parent: code }, events);
        made.push(ev.code);
        // behind walls where the scenario says so — or a star fort over them (the Dutch Republic: the trace italienne and its waters); the
        // towns it names, not the colonies it takes
        if (ev.walls || ev.fortress) for (const id of named) st.settlements[id].walls = true;
        if (ev.fortress) for (const id of named) st.settlements[id].starFort = true;
        // and guaranteed by another country where the scenario says so (the Treaty of Nonsuch: England for the Dutch)
        if (ev.guard && inGame(st, ev.guard) && ev.guard !== code) addAgreement(game, "guarantee", ev.guard, ev.code);
        // and ten years' truce with its neighbours but the country it rose against, where the scenario says so: no opportunist takes it
        // in its cradle (the Dutch Republic, France busy with its own wars of religion)
        if (ev.truces) for (const n of neighboursOf(game, ev.code)) if (n !== code && inGame(st, n) && !st.countries[n].rebel) addAgreement(game, "truce", ev.code, n, TRUCE_YEARS * YEAR_DAYS);
        // its army: a share of each town's people, in it; the country it rose against at war with it
        for (const id of towns) {
            const n = Math.round(ev.share * st.settlements[id].pop);
            if (n < 1) continue;
            const men = emptyMen();
            men[meleeOf(state)] = n;
            joinArmy(st, ev.code, String(id), { men });
        }
        // what the scenario gives it besides (the Dutch Republic): a commercial economy at once, the Indies to sail for, a fleet in its
        // first port of the best ships its knowledge builds, and a sea power's allowance of ships (×navy, as the Fleets table gives)
        if (ev.commerce && commerceAllowed(game)) Object.assign(state, { commerce: st.day, law: "standing", lawDay: st.day });
        if (ev.indies) state.indies = true;
        if (ev.navy) state.navy = ev.navy;
        const port = towns.find((id) => game.map.nodes.get(String(id))?.port);
        if (ev.ships && port !== undefined) {
            const kind = ["galleons", "carracks", "cogs"].find((k) => k === "cogs" || state.techs.includes(k));
            newFleet(st, ev.code, { [kind]: ev.ships }, port, game.map.nodes.get(String(port)).zone);
        }
        openWar(game, ev.code, code, ev.code);
        for (const id of towns) settle(game, String(id), events);
        events.push({ type: "risen", day: st.day, country: ev.code, of: code, name: ev.as, capital: towns[0], settlements: towns.length, war: true });
    } else if (ev.kind === "split") {
        for (const g of ev.groups) {
            const towns = g.towns.filter((id) => st.settlements[id]?.owner === code);
            if (!towns.length || st.countries[g.code]) continue;
            newState(game, { code: g.code, name: g.name, colour: g.colour, religion: c.religion ?? null, towns, parent: code }, events);
            made.push(g.code);
            if (ev.forGood) for (const id of towns) st.settlements[id].cores = st.settlements[id].cores.filter((x) => x !== code);   // (its claim given up)
            events.push({ type: "risen", day: st.day, country: g.code, of: code, name: g.name, capital: towns[0], settlements: towns.length });
        }
        // and ten years' truce for each with its neighbours, the country it split from among them, where the scenario says so: not taken
        // back nor taken over at once (the Deccan sultanates)
        if (ev.truces) for (const g of ev.groups) {
            if (!inGame(st, g.code)) continue;
            for (const n of neighboursOf(game, g.code)) if (inGame(st, n) && !atWar(st, g.code, n) && !agreementsBetween(st, g.code, n).some((x) => x.kind === "truce")) addAgreement(game, "truce", g.code, n, TRUCE_YEARS * YEAR_DAYS);
        }
    } else if (ev.kind === "cede") {
        for (const id of ev.towns) {
            const s = st.settlements[id];
            if (s?.owner !== code) continue;
            s.owner = ev.to;
            s.heldSince = st.day;
            s.courthouse = false;
            if (!s.cores.includes(ev.to)) s.cores.push(ev.to);
            if (ev.forGood) s.cores = s.cores.filter((c) => c !== code);   // (for good: its claim given up with it — Liaodong, never won back)
            events.push({ type: "capture", day: st.day, settlement: id, from: code, to: ev.to, how: "peace" });
            settle(game, String(id), events);                        // (ceded to an enemy: the soldiers still in it fight or go)
        }
        portsGiven(game, code, ev.towns, events);
    } else if (ev.kind === "inherit") {
        const n = absorb(game, ev.by, code, events);
        events.push({ type: "integrated", day: st.day, country: ev.by, subject: code, settlements: n });
    }
    evictClosed(game, events);
    return made;
}

// a new country made by an event (state, split): its towns, core for it, taken from `parent`, the parent's knowledge, a treasury as a
// country of their people begins with (x × pop × 2), the code and colour the scenario gives it on the map — as rebels rising as a state
// get (events.js, riseAsState). The computer plays it
function newState(game, { code, name, colour, religion, towns, parent }, events) {
    const st = game.state, p = st.countries[parent], held = towns.map((id) => st.settlements[id]);
    const pop = held.reduce((n, s) => n + s.pop, 0);
    const c = makeCountry({ code, name, capital: towns[0], religion, treasury: game.map.scenario.scaleX * pop * 2, techs: p?.techs, arms: p?.arms ?? null });
    c.taxSum = c.tax * (st.day % YEAR_DAYS);
    c.risen = { code, colour, of: parent, day: st.day };
    st.countries[code] = c;
    for (const s of held) {
        s.owner = code;
        s.heldSince = st.day;
        s.courthouse = false;
        if (!s.cores.includes(code)) s.cores.push(code);
    }
    portsGiven(game, parent, towns, events);
    return c;
}

// the ports an event gave away, as a capture's (fighting.js, capture; RULES.md §7): the country that held them, left without a port, has
// its fleets paid off; else its fleets in them slip out — to a port of its own in the zone, or to sea
function portsGiven(game, from, towns, events) {
    const st = game.state, ports = towns.filter((id) => game.map.nodes.get(String(id))?.port && st.settlements[id] && st.settlements[id].owner !== from);
    if (!ports.length) return;
    payOffPortless(game, from, events);
    for (const id of ports) leavePort(game, st.settlements[id], events);
}

// ---------- relief (RULES.md §11, History) ----------
// what putting the event off costs `code`: two years of the tax of the event's towns it holds — of all its land for an event that
// names none — but never less than half a year of all its tax, so an empire pays as an empire for its restless province; and as much
// again for each relief bought before
export function reliefPrice(game, code, ev) {
    const st = game.state, own = ownedBy(st, code), pop = own.reduce((n, s) => n + s.pop, 0);
    const list = ev.kind === "split" ? ev.groups.flatMap((g) => g.towns) : ev.towns;
    const named = list?.length ? own.filter((s) => list.includes(s.id)) : own;
    const share = pop > 0 ? named.reduce((n, s) => n + s.pop, 0) / pop : 0;
    const money = economyOf(game, code).settlementMoney;
    return Math.round(Math.max(RELIEF_PRICE * money * share, RELIEF_FLOOR * money) * (1 + (st.history?.[ev.id]?.bought ?? 0)));
}
export function reliefError(game, code, id) {
    const st = game.state, ev = eventsOf(game).find((e) => e.id === id);
    if (!ev) return `no event ${id}`;
    if (countryOf(st, ev) !== code) return `${ev.name} is not yours to put off`;
    if (!THREATS.has(ev.kind)) return `${ev.name} is no danger to buy off`;
    if (ev.noRelief) return `${ev.name} cannot be bought off`;
    if (!pending(st, ev)) return `${ev.name} is past`;
    if ((st.history?.[ev.id]?.bought ?? 0) >= RELIEF_MAX) return `${ev.name} has been put off ${RELIEF_MAX} times: it can be put off no more`;
    if (dueYear(st, ev) - yearNow(st) > HISTORY_AHEAD) return `${ev.name} is too far off to put off yet`;
    const price = reliefPrice(game, code, ev);
    if (st.countries[code].treasury < price) return `relief costs ${price.toLocaleString("en-GB")}`;
    return null;
}
export function buyRelief(game, code, id, events) {
    const st = game.state, ev = eventsOf(game).find((e) => e.id === id), price = reliefPrice(game, code, ev), r = record(st, id);
    st.countries[code].treasury -= price;
    r.delay = (r.delay ?? 0) + RELIEF_YEARS;
    r.bought = (r.bought ?? 0) + 1;
    events.push({ type: "relief", day: st.day, country: code, event: id, name: ev.name, money: price, year: dueYear(st, ev) });
}

// what the History section shows `code` (public/js/panels.js): the events to come within 20 years that befall it, each with its test
// and where it stands, and what relief would cost — [{ id, name, year, kind, why, test, relief: { price, error } | null }]
// …and another's that would give it something — that country's crown or towns (the Catholic Monarchs: Aragon to Castile) — with `from`,
// whose event it is and whose the test; a person's crown, never inherited, not among them
export function historyFor(game, code) {
    const st = game.state, year = yearNow(st);
    const gain = (ev) => countryOf(st, ev) !== code && ((ev.kind === "inherit" && ev.by === code && !isHuman(st, countryOf(st, ev))) || (ev.kind === "cede" && ev.to === code));
    return eventsOf(game).filter((ev) => (countryOf(st, ev) === code || gain(ev)) && pending(st, ev) && dueYear(st, ev) - year <= HISTORY_AHEAD)
        .map((ev) => {
            const from = countryOf(st, ev) === code ? null : countryOf(st, ev);
            return { id: ev.id, name: ev.name, year: dueYear(st, ev), kind: ev.kind, why: ev.why ?? "", test: testOf(game, ev), from,
                ...(from && ev.kind === "cede" ? { towns: ev.towns.filter((id) => st.settlements[id]?.owner === from) } : {}),
                relief: from || ev.noRelief || !THREATS.has(ev.kind) ? null : { price: reliefPrice(game, code, ev), error: reliefError(game, code, ev.id) },
                // whether its person may lead what it makes (RULES.md §11, Leading a revolt): staged now once its year has come, or when it
                // comes; whether they said they would, and for a split, each of its countries
                lead: from || !LEADABLE.has(ev.kind) ? null : { now: year >= dueYear(st, ev), signed: st.history?.[ev.id]?.leader === code, group: st.history?.[ev.id]?.group ?? null,
                    as: ev.kind === "state" ? ev.as : ev.kind === "rising" ? ev.as ?? ev.band ?? null : null,
                    choices: (ev.kind === "split" ? ev.groups : [{ code: null, name: null }]).map((g) => ({ group: g.code, name: g.name, error: leadEventError(game, code, ev.id, g.code ?? undefined) })) } };
        });
}
