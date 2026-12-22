// The computer player's diplomacy (docs/design.md, "The computer players", strategy): it asks for peace when a war has
// run its course — dictating terms when it is far ahead, buying peace when it is losing — plans and declares wars it
// should win, proposes alliances and pacts the other side will accept, demands subjects of weaker neighbours, and
// proposes the Empire when it holds enough of it. It joins its protectorates' wars where its side would be the stronger, and a
// protectorate its overlord's where the two of them crush the enemy next door (protectorateWar). The other side's answers are the engine's pure formulas
// (opinion.js), so the computer asks only what it knows will be accepted: a proposal may be made once in five years.
//
// Rivalries (SCENARIO.md; util.js, rivalsOf) bend this: among the neighbours a country is strong enough to attack, a rival is
// the target of choice, and it is never proposed anything. They do not make it attack at worse odds or fight longer — tried,
// that turned every war between rivals into one between alliances (experiments/, 5). They are the AI's preferences, not
// rules: a rival's proposal is still answered by the engine's formula, like anyone's.
import { NEAR_VICTORY, YEAR_DAYS, victoryOf, agreementAnswer, areRivals, bordering, need, hasAgreement, hreSettlementsOf, isVassal, mayPropose, militaryPowerOf, neighboursOf, overlordOf,
    peaceAnswer, toTheEnd, scores, sizeOf, subjectChance, subjectsOf, validateTerms, warJoiners, warScore } from "../engine/index.js";
import { neverSubject } from "../engine/diplomacy.js";
import { agreementsBetween, alliesOf, friendly } from "../engine/relations.js";
import { warKey } from "../engine/state.js";
import { barred, content, demandsYet, dice, enemiesOf, eventTargets, eventWar, farLand, foretold, gathered, hash, landSiteWanted, mayWant, leaderFor, navyPowerOf, oceanPorts, ownSite, postWanted, siteWanted, spiceFirst, spicePortsFor, overseasZones, ownSettlements, sailsForIndies, reachFrom, restlessOf, rivalsOf, stagingSettlement, thinksOn } from "./util.js";
import { oceanOpen, spiceTaker } from "../engine/naval.js";
import { colonyError, colonyPrice } from "../engine/colony.js";
import { charterError, charterPrice, postError, postPrice, postShipsError, postsAllowed, postsOf, seizeError } from "../engine/trade.js";
import { crownOrders, promiseOrders } from "./empire.js";
import { faithOpinion } from "../engine/religion.js";

// the most subjects a computer country asks for on demand (it may have more, from its peace terms): 3, one more for every 10
// settlements it counts toward victory (its subjects' too), and two more for a diplomat, which gains by demand more than by war
export function subjectCap(game, code, fl) {
    return 3 + Math.floor((scores(game.state)[code]?.settlements ?? 0) / 10) + (fl.character === "diplomat" ? 2 : 0);
}
// the most alliances (defensive and military together) a computer country seeks, or helps another to
export const ALLIANCE_CAP = 2;

const realFoes = (st, code) => enemiesOf(st, code).filter((c) => !st.countries[c].rebel);
// what a settlement is worth to a country that wants to win: its people, and as much again as a town's for being one more
// settlement — victory counts settlements, not people (SCENARIO.md, Victory), so two towns come before a city
export const TOWN_WORTH = 10000;
const worth = (s) => s.pop + TOWN_WORTH;

// the terms to offer `foe` for peace, or null to fight on; `cash` is what we will have to pay with. Far ahead it asks the
// towns it can, money, the freedom of the loser's subjects, and — at least twice its size — the loser as its vassal, or else
// its protectorate; losing to a country twice its size it offers to become a protectorate before it gives up land.
function peaceTerms(game, code, foe, cash = game.state.countries[code].treasury, fl = { aggression: 0.5 }) {
    const st = game.state, info = st.warInfo[warKey(code, foe)];
    if (!info || st.day - info.start < 180) return null;
    const age = st.day - info.start, score = warScore(game, code, foe);
    // terms the rules allow (RULES.md §10, validateTerms) and the other side will take
    const ok = (terms) => !validateTerms(game, code, foe, terms) && peaceAnswer(game, foe, code, terms).accept;
    const mine = militaryPowerOf(st, code), theirs = militaryPowerOf(st, foe);
    // a spice port of the foe's that our fleet blockades pays us while the war lasts (RULES.md §6, Spices): no peace of ours while it
    // does, unless the war is going badly
    if (score > -20 && [...game.map.spice.keys()].some((id) => st.settlements[id].owner === foe && spiceTaker(game, id) === code)) return null;
    // a front-runner winning a war fights on for three years before it offers terms: there is more to take — and so does one fighting a
    // war its scenario's events declared (util.js, eventWar: Selim against the Mamluks, Cortés), which is history's to win, not a raid:
    // one town taken and peace made, the rest left standing, was how the Mamluks outlived Selim
    // (`fl.elsewhere`: a war its scenario's events will declare on another is coming — util.js, foretold — and this one is to be ended:
    // no waiting for more, a plain peace as soon as it is even, terms offered as soon as it is losing)
    const declared = eventWar(game, code, foe);
    if (score >= 20 && (fl.racing || declared) && !fl.elsewhere && age < 3 * YEAR_DAYS) return null;
    if (score >= 20) {
        // far ahead: ask for what it will give, our cores and what lies next to us first
        const own = new Set(ownSettlements(st, code).map((s) => String(s.id)));
        const nextToUs = (s) => game.map.adj.get(String(s.id)).some((e) => own.has(e.to));
        // the price of a town is its people (opinion.js, peaceCost): the smallest first buy the most settlements for the price
        // (a country of no wars of choice asks for its own cores alone: util.js, content)
        const wanted = ownSettlements(st, foe).filter((s) => mayWant(game, code, s)).sort((a, b) => b.cores.includes(code) - a.cores.includes(code) || nextToUs(b) - nextToUs(a) || a.pop - b.pop || a.id - b.id);
        const terms = { take: [], give: [], money: 0, makeSubject: null, becomeSubject: null, release: [] };
        for (const s of wanted) {
            if (terms.take.length >= Math.min(fl.racing ? 9 : 6, ownSettlements(st, foe).length - 1)) break;   // a peace leaves it one settlement; a front-runner asks more
            const tried = { ...terms, take: [...terms.take, s.id] };
            if (ok(tried)) terms.take = tried.take;
        }
        const cash = Math.floor(st.countries[foe].treasury * 0.35 / 1000) * 1000;
        if (cash > 0 && ok({ ...terms, money: cash })) terms.money = cash;
        // its subjects set free, the biggest first
        for (const s of subjectsOf(st, foe).sort((a, b) => sizeOf(st, b) - sizeOf(st, a) || (a < b ? -1 : 1))) {
            const tried = { ...terms, release: [...terms.release, s] };
            if (ok(tried)) terms.release = tried.release;
        }
        // a trading post in one of its ports (trade.js), for a country that sails for the Indies: its spice ports first, then the rest by
        // their people — had by sea, wherever they lie
        if (postsAllowed(game) && sailsForIndies(game, code) && game.map.scenario.countries.some((x) => x.indies)) {
            const ports = ownSettlements(st, foe).filter((s) => game.map.nodes.get(String(s.id)).port && !terms.take.includes(s.id) && !postError(game, code, s.id))
                .sort((a, b) => game.map.spice.has(b.id) - game.map.spice.has(a.id) || b.pop - a.pop || a.id - b.id);
            for (const s of ports.slice(0, 1)) { const tried = { ...terms, posts: [s.id] }; if (ok(tried)) terms.posts = tried.posts; }
            // and a post of the loser's in another's port, a spice port first (the Dutch at Malacca)
            const theirs = postsOf(st, foe).filter((id) => !seizeError(game, code, foe, id)).sort((a, b) => game.map.spice.has(b) - game.map.spice.has(a) || a - b);
            for (const id of theirs.slice(0, 1)) { const tried = { ...terms, seize: [id] }; if (ok(tried)) terms.seize = tried.seize; }
        }
        // the loser as our subject, if we are twice its size and minded to rule — not one whose capital is out of our reach (util.js, barred),
        // nor one our scenario's events will make war on (util.js, eventTargets)
        if (fl.aggression > 0.4 && sizeOf(st, code) >= 2 * sizeOf(st, foe) && !barred(game, code, st.countries[foe].capital) && !eventTargets(game, code).has(foe)) {
            const kind = ["vassal", "protectorate"].find((k) => ok({ ...terms, makeSubject: k }));
            if (kind) terms.makeSubject = kind;
        }
        // a siege of ours that is about to pay off is worth waiting for; money alone is not worth a war that is being won
        const closing = ownSettlements(st, foe).some((s) => s.siege?.by === code && s.siege.end - st.day <= 200);
        if (closing || (!terms.take.length && !terms.makeSubject && !terms.posts?.length && !terms.seize?.length)) return (age >= 2 * YEAR_DAYS || fl.elsewhere) && !closing ? terms : null;
        return terms;
    }
    // even: a plain peace after two years — at once for a first holding its lead in the endgame; a war its scenario's events declared
    // after three; a war it began across the open ocean (overseasOf, or an inland empire of the far side's land: farSideOf — the Aztecs,
    // the Inca) only after ten, the crossing itself taking years
    const across = info.attacker === code && (overseasOf(game, code).includes(foe) || farSideOf(game, code).has(foe));
    if (score >= 0) return age >= (fl.defending || fl.elsewhere ? 0 : (across ? 10 : declared ? 3 : 2) * YEAR_DAYS) ? { take: [], give: [], money: 0 } : null;
    if (!fl.elsewhere && (age < YEAR_DAYS || (mine > 0.7 * theirs && age < 3 * YEAR_DAYS))) return null;
    // losing: money first, then the settlements it can best spare
    const terms = { take: [], give: [], money: 0, makeSubject: null, becomeSubject: null, release: [] };
    const offer = Math.floor(Math.max(0, cash) * 0.5 / 1000) * 1000;
    for (const share of [0, 0.25, 0.5, 1]) {
        terms.money = -offer * share;
        if (ok(terms)) return terms;
    }
    // to a country twice our size: its protectorate, before any land — never to a rival, which it would sooner give land to
    if (sizeOf(st, foe) >= 2 * sizeOf(st, code) && !areRivals(game, code, foe) && ok({ ...terms, money: 0, becomeSubject: "protectorate" })) return { ...terms, money: 0, becomeSubject: "protectorate" };
    terms.money = 0;                                                            // land is offered alone first
    const spare = ownSettlements(st, code).sort((a, b) => a.cores.includes(code) - b.cores.includes(code) || a.pop - b.pop || a.id - b.id);
    // one settlement that will do, the least of them, rather than several: each counts as one for victory, whatever its people —
    // and with money besides if that is what it takes, land paying only as far as the winner has taken land (RULES.md §10)
    if (spare.length > 1) for (const share of [0, 0.5, 1]) for (const s of spare) if (ok({ ...terms, give: [s.id], money: -offer * share })) return { ...terms, give: [s.id], money: -offer * share };
    for (const s of spare) {
        if (terms.give.length >= Math.min(6, spare.length - 1)) break;            // and leaves us one
        terms.give.push(s.id);
        if (ok(terms)) return terms;
    }
    return null;
}

// how many times stronger than a country the countries that would side with it are, with it
function sideOf(game, declarer, target) {
    const { auto, calls } = warJoiners(game, declarer, target), st = game.state;
    const power = (c) => militaryPowerOf(st, c);
    return {
        theirs: power(target) + auto.filter(([, side]) => side === "def").reduce((n, [c]) => n + power(c), 0) + calls.filter(([, , side]) => side === "def").reduce((n, [c]) => n + 0.5 * power(c), 0),
        ours: power(declarer) + auto.filter(([, side]) => side === "att").reduce((n, [c]) => n + power(c), 0) + calls.filter(([, , side]) => side === "att").reduce((n, [c]) => n + 0.5 * power(c), 0),
    };
}

// is `code` bound not to attack `t`: a subject or overlord, a pact, a truce, an alliance, a guarantee of ours — or a tributary the
// scenario gives it (SCENARIO.md, Tributaries: Ming's, whom it never turned on after leaving Vietnam in 1427)
function bound(game, code, t) {
    const st = game.state;
    return (game.map.scenario.tributaries?.[code] ?? []).includes(t) || isVassal(st, t) || overlordOf(st, code) === t || overlordOf(st, t) === code || hasAgreement(st, "guarantee", code, t)
        || agreementsBetween(st, code, t).some((x) => ["pact", "truce", "defensive", "military"].includes(x.kind));
}

// a war's odds and worth beyond strength: a country restless after a long peace (util.js, restlessOf) takes it at up to a quarter
// worse odds; a neighbour of a faith ours regards badly (RULES.md §2, Religion) is worth up to half again — Catholic and Sunni,
// Catholic and Protestant — and a zealot takes it at a sixth worse odds. Nothing of faith on a map without religions
function spur(game, code, t, fl) {
    const regard = faithOpinion(game, code, t);
    return { odds: (1 - 0.25 * restlessOf(game, code)) * (fl.character === "zealot" && regard <= -20 ? 0.85 : 1), worth: 1 + Math.max(0, -regard) / 50 };
}

// across the open ocean (RULES.md §8; TODO.md #43): once its ships may sail it, a country with ports on it that sails for the Indies
// (util.js, sailsForIndies) looks at the far side
// too — every country there with a port a voyage of its reaches
// (not before the year its scenario gives it, where it gives one: SCENARIO.md, Across the ocean — Castile from 1492, England from 1585)
const overseasYet = (game, code) => {
    const o = game.map.scenario.overseasFrom;
    return !o || 1440 + game.state.day / YEAR_DAYS >= (o.countries?.[code] ?? o.rest ?? 1440);
};
function overseasOf(game, code) {
    if (!oceanOpen(game, code) || !sailsForIndies(game, code) || !overseasYet(game, code)) return [];
    const map = game.map, st = game.state;
    // every country there a landing reaches: one with a port in the far side's seas — an inland empire only once it borders land of ours
    // over there (a neighbour: bestTarget), as Cortés marched from Veracruz and Pizarro from Tumbes
    const far = new Set(oceanPorts(game, code).flatMap((s) => [...overseasZones(map, map.nodes.get(String(s.id)).zone).keys()]));
    if (!far.size) return [];
    const out = new Set();
    for (const s of Object.values(st.settlements)) {
        const z = map.nodes.get(String(s.id)).zone;
        if (z && far.has(z) && s.owner !== code && !st.countries[s.owner]?.rebel) out.add(s.owner);
    }
    return [...out].sort();
}
// the countries on the far side's land (util.js, farLand), for a country that sails for the Indies once it may
function farSideOf(game, code) {
    if (!oceanOpen(game, code) || !sailsForIndies(game, code) || !overseasYet(game, code)) return new Set();
    const map = game.map, st = game.state;
    return new Set(oceanPorts(game, code).flatMap((s) => [...farLand(map, map.nodes.get(String(s.id)).zone)]).filter((id) => st.settlements[id]).map((id) => st.settlements[id].owner));
}
// the riches that draw the newcomers (RULES.md §6, Treasure), counted as people: a treasure still with its first lords, a silver mine or a fur town
const OVERSEAS = 1.5;
function riches(game, t) {
    const map = game.map;
    return ownSettlements(game.state, t).reduce((n, s) => n + (map.treasure.get(s.id) && map.startOwner.get(s.id) === t ? map.treasure.get(s.id) / 5 : 0)
        + ((map.silver.get(s.id)?.money ?? 0) + (map.fur?.get(s.id) ?? 0) + (map.crops?.get(s.id)?.money ?? 0)) / 2, 0);
}
// the holders of the spice ports a country that sails for the Indies goes after (util.js, spicePortsFor), with what their ports would
// bring it a year, counted as people as a mine is (half its money) — a war fought at sea: worth it only where its navy is half again the
// holder's (navyPowerOf), for its fleets to blockade the ports and take their money (navy.js)
// (one its scenario names first to the Indies, as strong as the holder will do: util.js, spiceFirst)
function spiceHoldersOf(game, code) {
    const st = game.state, out = new Map(), margin = spiceFirst(game, code) ? 1 : 1.5;
    for (const p of spicePortsFor(game, code)) if (navyPowerOf(st, code) >= margin * navyPowerOf(st, p.holder) + 10) out.set(p.holder, (out.get(p.holder) ?? 0) + p.worth / 2);
    return out;
}

// a neighbour worth attacking: weak enough, with nothing binding us to it, giving the most land next to ours — or, across the open
// ocean, a country of the far side: all its land, and its riches, worth half again (OVERSEAS)
export function bestTarget(game, code, fl) {
    const st = game.state, own = new Set(ownSettlements(st, code).map((s) => String(s.id))), rivals = rivalsOf(game, code);
    // the leader (util.js, leaderFor) is worth twice as much, and fought at worse odds: everyone must stop it winning. A first
    // holding its lead in the endgame fights only at overwhelming odds
    const leader = leaderFor(game, code, fl);
    let best = null;
    const near = neighboursOf(game, code), far = overseasOf(game, code).filter((t) => !near.includes(t)), farSide = farSideOf(game, code);
    const spice = spiceHoldersOf(game, code), spiceOnly = [...spice.keys()].filter((t) => !near.includes(t) && !far.includes(t)).sort();
    for (const t of [...near, ...far, ...spiceOnly]) {
        if (!st.countries[t] || bound(game, code, t)) continue;
        // (a country of no wars of choice goes only for one holding its own cores: util.js, content)
        if (content(game, code) && !ownSettlements(st, t).some((x) => x.cores.includes(code))) continue;
        const { ours, theirs } = sideOf(game, code, t), s = spur(game, code, t, fl);
        if (ours < (fl.defending ? 3 : (t === leader ? 1.1 - 0.3 * fl.aggression : 1.5 - 0.4 * fl.aggression) * s.odds) * Math.max(theirs, 1)) continue;
        // (a neighbour on the far side's land — an empire next to our ports there — brings its riches too)
        const gain = (near.includes(t) ? ownSettlements(st, t).filter((s) => game.map.adj.get(String(s.id)).some((e) => own.has(e.to))).reduce((n, s) => n + worth(s), 0) + (farSide.has(t) ? OVERSEAS * riches(game, t) : 0)
            : far.includes(t) ? OVERSEAS * (ownSettlements(st, t).reduce((n, s) => n + worth(s), 0) + riches(game, t)) : 0)
            // (and its spice ports, to blockade: spiceHoldersOf)
            + (spice.get(t) ?? 0);
        // how much weaker it is counts up to three times: past that, every target is crushed alike, and the land and the grudge decide
        const score = gain * (ours / Math.max(theirs, 1)) * (rivals.has(t) ? 1.5 : 1) * (t === leader ? 2 : 1) * s.worth;
        if (gain > 0 && (!best || score > best.score || (score === best.score && t < best.target))) best = { target: t, score };
    }
    return best;
}

// a war of a protectorate's to join, or of the overlord's for a protectorate (RULES.md §10, joining by choice): { ally, enemy } or
// null. Joining opens a war with that enemy alone, so the odds are our two countries against everyone fighting the ally. An
// overlord defends a protectorate that was attacked at even odds or so (a warlike one at worse), and joins one that attacked at
// the odds it would declare at; it must border the enemy or the protectorate, have money, and not be fighting enough wars of
// its own. A protectorate, the weaker of the two, joins only where it borders the enemy, is at peace and the two of them are
// twice as strong: land to take, little to lose. Never through an agreement it would break (bound), never against a rebel.
export function protectorateWar(game, code, fl, limit = 1) {
    const st = game.state, power = (c) => militaryPowerOf(st, c), foes = realFoes(st, code);
    if (st.countries[code].treasury <= 0) return null;
    const leader = leaderFor(game, code, fl);
    const candidates = (ally) => realFoes(st, ally).filter((e) => st.countries[e].out === null && !foes.includes(e) && !bound(game, code, e)).sort();
    const against = (ally) => realFoes(st, ally).reduce((n, e) => n + power(e), 0);
    const mine = subjectsOf(st, code).filter((p) => st.countries[p].subjectKind === "protectorate" && st.countries[p].out === null).sort();
    for (const p of mine) {
        for (const e of candidates(p)) {
            const defending = st.warInfo[warKey(p, e)]?.attacker === e;
            if (foes.length >= limit + (defending ? 1 : 0) || (!defending && content(game, code))) continue;
            if (!bordering(game, code, e) && !bordering(game, code, p)) continue;
            const odds = (defending ? 1.0 : 1.5) - 0.3 * fl.aggression - (e === leader ? 0.2 : 0);
            if (power(code) + power(p) >= odds * Math.max(1, against(p))) return { ally: p, enemy: e };
        }
    }
    const lord = overlordOf(st, code);
    if (lord && st.countries[code].subjectKind === "protectorate" && !foes.length) {
        for (const e of candidates(lord)) {
            if (bordering(game, code, e) && power(code) + power(lord) >= 2 * Math.max(1, against(lord))) return { ally: lord, enemy: e };
        }
    }
    return null;
}

// the computer player's diplomacy for one country on one think; `memory` is the AI's: the wars it is preparing (`plans`)
// and when it last asked a human something (`asked`), since a question to a human leaves no mark in the game until
// it is answered. `cash` is the treasury once the orders of the same think that spend are applied.
export function diplomacyOrders(game, code, fl, { plans, asked }, cash = game.state.countries[code].treasury) {
    const st = game.state, c = st.countries[code], out = [], day = st.day, r = dice(hash(`${st.seed}:${code}:${day}:diplomacy`));
    const cmd = (type, rest) => out.push({ type, country: code, ...rest });
    // may it ask `to` this now: a computer once in five years (the game's rule), a human once a year and not while a question stands
    const mayAsk = (to, what) => (st.humans.includes(to)
        ? !st.offers.some((o) => o.from === code && o.to === to) && day - (asked.get(`${code}>${to}>${what}`) ?? -Infinity) >= YEAR_DAYS
        : mayPropose(game, code, to, what));
    const ask = (type, to, what, rest) => { asked.set(`${code}>${to}>${what}`, day); cmd(type, rest); };
    if (isVassal(st, code)) return { orders: out, prepare: false };
    const foes = realFoes(st, code), rivals = rivalsOf(game, code);
    // a war its scenario's events will declare within PEACE_YEARS (util.js, foretold): peace with everyone else, no war of its own
    // planned, no pact with its target
    const coming = foretold(game, code)?.target ?? null;

    // peace — one offer a think: the terms are worked out from the state as it is, and a first peace signed at once changes it
    // (the land, the money and the wars it ends) for any other
    for (const foe of foes) {
        // (and none at all in a war either side's events declared to the end: Cortés's, Pizarro's — the declarer's computer makes no peace)
        // (none with the Peasant Republic of the World, nor for it: events.js, worldWars)
        if (isVassal(st, foe) || st.countries[foe].world || st.countries[code].world || !mayAsk(foe, "peace") || toTheEnd(game, code, foe) || (toTheEnd(game, foe, code) && !st.humans.includes(foe))) continue;
        // (never one its events declared: a war history made is not ended for the next it makes — the Aztecs' and the Inca's, years apart)
        const terms = peaceTerms(game, code, foe, cash, coming && coming !== foe && !eventWar(game, code, foe) ? { ...fl, elsewhere: true } : fl);
        if (!terms) continue;
        ask("proposePeace", foe, "peace", { with: foe, terms });
        break;
    }

    // trading posts (RULES.md §10, trade.js) — one a think, where it may be had for money: for a country that sails for the Indies, at the
    // richest spice port it has none at and is not at war over, else at a port on the way there that brings it within a voyage of it
    // (util.js, postWanted); paid only from what it can spare, half its treasury at most
    const post = postWanted(game, code);
    // (a colony site of its own in history comes first: no post bought meanwhile — util.js, ownSite)
    const site = landSiteWanted(game, code) ?? siteWanted(game, code), saving = Boolean(site) && ownSite(game, code, site.id);
    // (once its ships are there: trade.js, postShipsError — navy.js sends them)
    if (post && !saving && !foes.includes(post.holder) && !postShipsError(game, code, post.id) && mayAsk(post.holder, "post")) {
        const money = postPrice(game, post.holder, code, post.id);
        // (a country its scenario names first to the Indies saves for it: nine tenths of its treasury)
        if (money <= (spiceFirst(game, code) ? 0.9 : 0.5) * cash) { ask("proposePost", post.holder, "post", { with: post.holder, settlement: post.id, money }); cash -= money; }
    }

    // a colony (colony.js): founded at a site on a road from its own land (util.js, landSiteWanted), or at the site its fleet goes to,
    // once the fleet is there and the money with it (navy.js sends the fleet) — nine tenths of the treasury for one first to the Indies,
    // or for a site of its own in history, else half
    if (site && !colonyError(game, code, site.id) && colonyPrice(st, code) <= (spiceFirst(game, code) || saving ? 0.9 : 0.5) * cash) { cmd("foundColony", { settlement: site.id }); cash -= colonyPrice(st, code); }

    // a charter (trade.js): a post of 25 years in a small port, made a colony where the holder will take what it can spare — the oldest first
    if (postsAllowed(game)) for (const id of postsOf(st, code)) {
        const holder = st.settlements[id].owner;
        if (charterError(game, code, id) || foes.includes(holder) || !mayAsk(holder, "charter")) continue;
        const money = charterPrice(game, holder, code, id);
        if (money <= (spiceFirst(game, code) ? 0.9 : 0.5) * cash) { ask("proposeCharter", holder, "charter", { with: holder, settlement: id, money }); cash -= money; }
        break;
    }

    // war: choose a target, prepare for 40 days — and till its hosts have gathered at its town nearest the target (util.js, gathered), a
    // year at most, else the plan is dropped — declare if it is still a good idea
    const plan = plans.get(code);
    const limit = fl.aggression > 0.8 ? 2 : 1;
    // (none of its own while one its scenario's events will declare is coming)
    const calm = !coming && foes.length < limit && c.treasury > 0 && (c.warmonger ?? 0) < 12 + 30 * fl.aggression;
    if (plan) {
        const target = st.countries[plan.target], { ours, theirs } = sideOf(game, code, plan.target);
        const odds = fl.defending ? 2.5 : (plan.target === leaderFor(game, code, fl) ? 1.0 - 0.3 * fl.aggression : 1.3 - 0.4 * fl.aggression) * spur(game, code, plan.target, fl).odds;
        // and nothing binds us to it now: it may have signed a pact or an alliance with us while we mustered (the engine answers
        // for the computer), and declaring through it would end every alliance we have
        const valid = calm && target && target.out === null && !enemiesOf(st, code).includes(plan.target) && !bound(game, code, plan.target) && ours >= odds * Math.max(theirs, 1);
        if (!valid || day - plan.since > YEAR_DAYS) plans.delete(code);
        // a front-runner declares at once: no 40 days of preparing — but it too waits for its hosts
        else if (day - plan.since >= (fl.racing ? 0 : 40) && gathered(game, code, plan.target)) { plans.delete(code); cmd("declareWar", { target: plan.target }); }
    } else if (calm && (fl.racing || r() < 0.03 + 0.1 * fl.aggression + 0.07 * restlessOf(game, code))) {           // a front-runner looks for its next war at every think; a restless one more often
        const t = bestTarget(game, code, fl);
        if (t) plans.set(code, { target: t.target, since: day });
    }

    // its own protectorate turned on (RULES.md §10, Subjects: a broken agreement): only while at peace otherwise and planning no
    // other war, only one of another faith on its border and three times weaker — and rarely, a decade's patience on average, as
    // the Sultans kept Constantinople a tributary for thirty years before Mehmed took it. Never within 20 years of its last broken
    // agreement of any kind, nor the one it betrayed last: a protectorate turned on, taken back and turned on again is not treachery
    // but a habit (TODO.md #26 — four times Norway by Muscovy in sixty years)
    const lastBreach = st.memory.broke[code], patient = lastBreach === undefined || day - lastBreach >= 20 * YEAR_DAYS;
    if (calm && patient && !foes.length && !plans.has(code) && !content(game, code) && !out.some((o) => o.type === "declareWar")) {
        const prey = subjectsOf(st, code).filter((p) => p !== st.memory.betrayed?.[code] && !isVassal(st, p) && st.countries[p].religion && c.religion && st.countries[p].religion !== c.religion
            && bordering(game, code, p) && militaryPowerOf(st, code) >= 3 * militaryPowerOf(st, p)).sort()[0];
        if (prey && r() < 0.003 + 0.004 * fl.aggression) cmd("declareWar", { target: prey });
    }

    // a protectorate's war joined, or the overlord's — one a think, and not on one that declares a war of its own
    if (!out.some((o) => o.type === "declareWar")) {
        const join = protectorateWar(game, code, fl, limit);
        if (join) cmd("joinWar", join);
    }

    // agreements, at most one proposal a think: a military alliance against a common enemy, then a defensive alliance
    // or a pact with a neighbour. Alliances are sought sparingly — with every country allied to every neighbour that would
    // have it, a war on anyone brought in a dozen (experiments/README.md, 6): a defensive alliance only when the country
    // feels threatened, only with a neighbour about as strong as itself or stronger, and no alliance of either kind once
    // it, or the other, has ALLIANCE_CAP of them.
    const planned = plans.get(code)?.target ?? coming;
    const mine = militaryPowerOf(st, code), threatened = need(game, code) > 15;
    const roomFor = (c) => alliesOf(st, c).length < ALLIANCE_CAP;
    const neighbours = neighboursOf(game, code).filter((n) => n !== planned && !isVassal(st, n) && !foes.includes(n) && !enemiesOf(st, code).includes(n));
    const tries = [];
    if (foes.length) for (const n of Object.keys(st.countries)) if (!st.countries[n].rebel && n !== code && !isVassal(st, n) && foes.some((f) => f !== n && st.wars.includes(warKey(n, f))) && !foes.includes(n)) tries.push(["military", n]);
    // a warlike country keeps its hands free, unless it is threatened
    const wary = fl.aggression <= 0.6 || need(game, code) > 15;
    for (const n of neighbours.sort((a, b) => militaryPowerOf(st, b) - militaryPowerOf(st, a) || (a < b ? -1 : 1))) tries.push(["defensive", n], ...(wary ? [["pact", n]] : []));
    // military access, first of all, through a neighbour that borders an enemy we cannot reach otherwise
    if (foes.length) {
        const from = stagingSettlement(game, code) ?? st.settlements[c.capital];
        const reach = from ? reachFrom(game, code, String(from.id)) : new Map();
        const cut = foes.filter((f) => !Object.values(st.settlements).some((s) => s.owner === f && reach.has(String(s.id))));
        for (const n of neighbours) if (cut.some((f) => bordering(game, n, f)) && !friendly(st, code, n)) tries.unshift(["access", n]);
    }
    // a guarantee, from a friendly country, to a much weaker neighbour that borders a rival of ours: a buffer kept standing
    const given = st.agreements.filter((x) => x.kind === "guarantee" && x.a === code).length;
    if (fl.friendliness > 0.6 && given < 2) for (const n of neighbours) if (militaryPowerOf(st, n) <= 0.4 * mine && [...rivals].some((rv) => bordering(game, n, rv))) tries.push(["guarantee", n]);
    // the leader: nothing proposed to it, and its neighbours stand together — two that both border it ally even unthreatened
    const leader = leaderFor(game, code, fl);
    const againstLeader = (n) => leader !== null && n !== leader && bordering(game, code, leader) && bordering(game, n, leader);
    for (const [kind, n] of tries) {
        if (rivals.has(n) || n === leader) continue;                                   // never with a rival, nor the leader
        if ((kind === "defensive" || kind === "military") && (!roomFor(code) || !roomFor(n))) continue;
        if (kind === "defensive" && !againstLeader(n) && (!threatened || militaryPowerOf(st, n) < 0.8 * mine)) continue;
        if (r() > 0.3 + 0.5 * fl.friendliness) continue;
        if (hasAgreement(st, kind, code, n) || hasAgreement(st, kind, n, code) || !mayAsk(n, kind)) continue;
        if (n < code && thinksOn(n, day, game.map.scenario) && kind !== "military") continue;              // it asks us today, and its question is put first
        if (!agreementAnswer(game, n, code, kind).accept) continue;
        // an alliance for 20 years from a friendly country, where the other would take that; else for 10 (RULES.md §10)
        const long = (kind === "defensive" || kind === "military") && fl.friendliness > 0.5 && agreementAnswer(game, n, code, kind, 20).accept;
        ask("proposeAgreement", n, kind, { with: n, kind, ...(kind === "defensive" || kind === "military" ? { years: long ? 20 : 10 } : {}) });
        break;
    }

    // military access we give a country at war with a friend of ours (an ally, a subject, an overlord), or to a rival, ends
    const friends = Object.keys(st.countries).filter((x) => x !== code && friendly(st, code, x));
    const ungrant = st.agreements.find((x) => x.kind === "access" && x.a === code && (rivals.has(x.b) || friends.some((fr) => st.wars.includes(warKey(fr, x.b)))));
    if (ungrant) cmd("cancelAccess", { with: ungrant.b });

    // a warlike country breaks a pact with a rival it would crush, and plans the war (breaking costs it opinion, RULES.md §10)
    if (!plans.has(code) && calm && fl.aggression > 0.8 && !content(game, code) && r() < 0.1) {
        for (const rv of [...rivals].sort()) {
            const bonds = agreementsBetween(st, code, rv).map((x) => x.kind);
            if (!st.countries[rv] || st.countries[rv].out !== null || bonds.length !== 1 || bonds[0] !== "pact" || !bordering(game, code, rv)) continue;
            // (never one its scenario began with: the truces of 1440 held — England's with Scotland, Castile's with Portugal)
            if (agreementsBetween(st, code, rv).some((x) => x.since === 0)) continue;
            const { ours, theirs } = sideOf(game, code, rv);
            if (ours < 2.5 * Math.max(theirs, 1)) continue;
            cmd("breakAgreement", { with: rv, kind: "pact" });
            plans.set(code, { target: rv, since: day });
            break;
        }
    }

    // a subject from a much weaker neighbour, up to its subjectCap — or first one of its own protectorates made a vassal
    // (a vassal counts whole for victory and pays 40%, a protectorate half and 10%: RULES.md §10), which is no new subject.
    // Asked only where a yes is likely, for a refusal is a grudge for 10 years
    // — by an aggressive country, or a diplomat whatever its mood; not on a think that has just begun a war (not yet in the state)
    const declaring = out.some((o) => o.type === "declareWar" || o.type === "breakAgreement");
    if (!foes.length && !declaring && (fl.aggression > 0.4 || fl.character === "diplomat") && demandsYet(game, code) && r() < 0.3) {
        const mine = subjectsOf(st, code);
        const weak = (n) => sizeOf(st, code) >= 2 * sizeOf(st, n) && militaryPowerOf(st, code) >= 2.5 * militaryPowerOf(st, n);
        const likely = (n, k) => subjectChance(game, n, code, k).chance >= 35 && mayAsk(n, `demand-${k}`);
        const upgrade = mine.find((n) => st.countries[n].subjectKind === "protectorate" && weak(n) && likely(n, "vassal"));
        if (upgrade) ask("demandSubject", upgrade, "demand-vassal", { target: upgrade, kind: "vassal" });
        else if (mine.length < subjectCap(game, code, fl)) {
            const marked = eventTargets(game, code);                 // (not one its scenario's events will make war on: util.js, eventTargets)
            for (const n of neighbours) {
                if (overlordOf(st, n) || neverSubject(game, n) || marked.has(n) || !weak(n)) continue;
                const kind = ["vassal", "protectorate"].find((k) => likely(n, k));
                if (kind) { ask("demandSubject", n, `demand-${kind}`, { target: n, kind }); break; }
            }
        }
    }

    // the Empire, once — at peace, since every German state at war with it would refuse and join the League; and not at three
    // quarters of victory, where every one would (RULES.md §10)
    const needed = game.map.scenario.empire?.needed, target = victoryOf(game)?.settlements;
    const near = target && (scores(st)[code]?.settlements ?? 0) >= NEAR_VICTORY * target;
    if (needed && !near && !foes.length && !declaring && !st.memory.empire[code] && hreSettlementsOf(game, code) >= needed) cmd("proposeEmpire", {});
    // the crown, where the scenario has electors: an election called, its bid for the votes (empire.js)
    out.push(...promiseOrders(game, code), ...crownOrders(game, code));
    return { orders: out, prepare: plans.has(code) };
}
