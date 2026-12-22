// War on the map (RULES.md §5, §6, §8): what an arriving army does — take, besiege, stop, fight — battles at
// passes and to relieve sieges, head-on meetings on routes, storms, sorties, and sieges to their surrender.
//
// At a settlement its owner's armies are the garrison, inside; the owner's armies that arrived while it was
// besieged are a relief force, outside, until they have fought the besiegers; the owner's enemies there are
// besiegers. A garrison only fights when it sorties or is stormed.

import { YEAR_DAYS } from "./calendar.js";
import { firstContact, withoutImmunity } from "./arms.js";
import { fight, mayFight } from "./battle.js";
import { legKey } from "./map.js";
import { recordCapture } from "./diplomacy.js";
import { cancelAt } from "./forces.js";
import { destroy, mayDepart, mayPass, progress, retreat, routeFor, startLeg } from "./movement.js";
import { leavePort, payOffPortless } from "./naval.js";
import { fireSharpshooters, postsLost, stormPost } from "./passes.js";
import { d6 } from "./random.js";
import { armiesAt, armyList, atWar, canEnter, isAlive, isFriend, isGermanState, isRebel, ownerOf, removeArmy } from "./state.js";
import { menOf } from "./army.js";
import { NOMAD_WALLS, isNomad } from "./nomads.js";

export function situation(game, key) {
    const st = game.state, node = game.map.nodes.get(key), here = armiesAt(st, key);
    if (node.kind !== "settlement") return { node, here };
    const s = st.settlements[node.id];
    // the settlement's defenders are its owner's armies and its friends' (allies, subjects, an overlord) that are at war
    // with someone besieging it; its enemies there are the armies at war with its owner
    const hostile = here.filter((a) => atWar(st, a.owner, s.owner));
    const defends = (a) => a.owner === s.owner || (isFriend(st, a.owner, s.owner) && hostile.some((h) => atWar(st, a.owner, h.owner)));
    return {
        node, here, s, hostile,
        garrison: here.filter((a) => defends(a) && !a.relief),
        relief: here.filter((a) => defends(a) && a.relief),
    };
}

// the settlement whose besieged garrison the army is part of, or null: it may not march out, only break out by a
// sortie (RULES.md §6)
export function besiegedIn(game, army) {
    if (!army.at) return null;
    const { s, garrison, hostile } = situation(game, army.at);
    return s?.siege && hostile.length && garrison.includes(army) ? s : null;
}

// siege length (RULES.md §6): pop ÷ 20000 years, ×2 with walls, less 20% per full 100 × x cannons, at least 40% — and twice that
// again for a nomad people (`by`) against walls (nomads.js)
export function siegeDays(game, s, cannons, by = null) {
    // a star fort: 2.5 times as long, and cannons shorten it half as much as they do behind walls
    const wear = s.starFort ? 0.1 : 0.2, walls = s.starFort ? 2.5 : s.walls ? 2 : 1;
    const nomad = by && walls > 1 && isNomad(game.state, by) ? NOMAD_WALLS : 1;
    const years = s.pop / 20000 * walls * nomad * Math.max(0.4, 1 - wear * Math.floor(cannons / (100 * game.map.x)));
    return Math.max(1, Math.round(years * YEAR_DAYS));
}

// a garrison's defence in a storm (RULES.md §5) in settlement `s`: ×1.2, or ×1.8 behind walls less 0.3 for every 100 × x cannons
// the attacker brings — behind a star fort ×2.2 less 0.15 — never below 1.2
export const wallDefence = (s, cannons, x) => {
    const steps = Math.floor(cannons / (100 * x));
    return s?.starFort ? Math.max(1.2, 2.2 - 0.15 * steps) : s?.walls ? Math.max(1.2, 1.8 - 0.3 * steps) : 1.2;
};

// a settlement falls (RULES.md §6, §8): it is held from today, loses its courthouse, the training and hires queued in
// it are cancelled, sharpshooters of a pass in its land die, and the old owner's fleets in its port slip out — or, if it
// was the old owner's last port, all its fleets are paid off (§7). It keeps its walls, library, workshop, market, university and star fort,
// and stays core for every country that had it core, so retaking it makes it core again.
export function capture(game, s, country, events, how) {
    // (a charter — a port ceded for money, trade.js — is no conquest either: as a peace)
    const from = s.owner, st0 = game.state, byForce = how !== "peace" && how !== "charter";
    if (byForce) recordCapture(game, s, from, country);
    // a treasure (RULES.md §6, Treasure; the scenario's SCENARIO.md): taken by force from the lords who held the town at the start, its
    // gold is the taker's at once — Cortés's in Tenochtitlan, Pizarro's in Cusco — each time those lords lose it; never one of the
    // land's own peoples' (those without immunity, arms.js): the newcomers' prize
    const treasure = game.map.treasure.get(s.id), taker = st0.countries[country];
    firstContact(game, s, country, events);
    if (byForce && treasure && taker && !taker.rebel && !withoutImmunity(game, country) && from === game.map.startOwner.get(s.id)) {
        taker.treasury += treasure;
        events.push({ type: "treasure", day: st0.day, settlement: s.id, country, from, money: treasure });
    }
    // a German state taking a settlement of the Empire from another, by force or in a peace: the day, for the imperial ban (empire.js)
    if (st0.empire && game.map.hre.has(s.id) && from !== country && isGermanState(game, country) && isGermanState(game, from) && !st0.empire.banned.includes(from))
        st0.empire.seized[country] = st0.day;
    s.owner = country;
    s.siege = null;
    s.heldSince = game.state.day;
    s.courthouse = false;
    // (the Peasant Republic of the World's, every town it takes: core at once — events.js, worldWars)
    if (st0.countries[country]?.world && !s.cores.includes(country)) s.cores.push(country);
    cancelAt(game.state, s.id);
    events.push({ type: "capture", day: game.state.day, settlement: s.id, from, to: country, how });
    // the capital a country began with, taken back (by storm, siege or peace): its capital again at once (RULES.md §2) — and in
    // a union, each joined country's, as that country's seat
    const c = game.state.countries[country], homeOf = (code) => game.map.scenario.countries.find((x) => x.code === code)?.capital;
    if (c && !c.rebel && homeOf(country) === s.id && c.capital !== s.id) {
        c.capital = s.id;
        events.push({ type: "capital", day: game.state.day, country, settlement: s.id });
    }
    for (const seat of c?.seats ?? []) {
        if (homeOf(seat.of) !== s.id || seat.at === s.id) continue;
        seat.at = s.id;
        events.push({ type: "capital", day: game.state.day, country, settlement: s.id });
    }
    postsLost(game, s.id, events);
    if (game.map.nodes.get(String(s.id)).port) { payOffPortless(game, from, events); leavePort(game, s, events); }
    for (const a of armiesAt(game.state, String(s.id))) if (!isFriend(game.state, a.owner, country)) a.relief = false;
    // another besieger, at war with the old owner but not the new one, may not stay in the new owner's settlement: home it goes
    for (const a of armiesAt(game.state, String(s.id))) if (!a.retreating && !canEnter(game, a.owner, String(s.id))) retreat(game, a, events, null, true);
}

// bring a settlement in line with who is there: enemies with nobody inside to stop them take it, enemies facing a
// garrison besiege it, and a siege with no besiegers left is lifted
export function settle(game, key, events) {
    const st = game.state;
    for (let guard = 0; guard < 8; guard++) {
        const { s, garrison, relief, hostile } = situation(game, key);
        if (!s) return;
        if (!hostile.length) {
            if (s.siege) {
                events.push({ type: "siegeLifted", day: st.day, settlement: s.id, by: s.siege.by });
                s.siege = null;
            }
            // nobody hostile here: nobody is outside the walls any more (a friend's army that came while not at war included)
            for (const a of armiesAt(st, key)) a.relief = false;
            return;
        }
        if (!garrison.length && relief.length) {        // nobody left inside: the relief force goes in
            for (const a of relief) a.relief = false;
            continue;
        }
        if (!garrison.length) {
            capture(game, s, hostile[0].owner, events, s.siege ? "siege" : "undefended");
            continue;
        }
        if (!s.siege) {
            const by = hostile[0].owner;
            const days = siegeDays(game, s, hostile.filter((a) => a.owner === by).reduce((n, a) => n + a.cannons, 0), by);
            s.siege = { by, start: st.day, end: st.day + days };
            events.push({ type: "siegeStart", day: st.day, settlement: s.id, by, days });
        }
        return;
    }
}

// storm (RULES.md §6): `country`'s armies at an enemy settlement attack its garrison, which defends behind its
// walls (wallDefence). If they win the settlement falls and the garrison rolls a d6: 1-3 it escapes with its
// losses, 4-6 it is lost.
export function storm(game, country, key, events) {
    const st = game.state, { s, garrison, hostile } = situation(game, key);
    const attackers = hostile.filter((a) => isFriend(st, a.owner, country));
    // (a nomad people storming walls: their defence counts twice — nomads.js)
    const defence = wallDefence(s, attackers.reduce((n, a) => n + a.cannons, 0), game.map.x) * (isNomad(st, country) && (s.walls || s.starFort) ? NOMAD_WALLS : 1);
    const ev = fight(game, { kind: "storm", place: key, a: attackers, b: garrison, defenceB: defence, plainCavalry: true, tie: "b" });
    events.push(ev);
    if (ev.winner === "a") {
        ev.escape = d6(st);
        for (const g of garrison) {
            if (!isAlive(st, g)) continue;
            if (ev.escape <= 3) retreat(game, g, events, key);
            else destroy(game, g, events, "lost in the storm");
        }
        if (attackers.some((a) => isAlive(st, a))) capture(game, s, country, events, "storm");
    } else {
        for (const a of attackers) if (isAlive(st, a)) retreat(game, a, events, key);
    }
    settle(game, key, events);
}

// sortie (RULES.md §6): the garrison fights the besiegers in the open, no defence bonus. If it wins the besiegers
// retreat; if it loses it falls back inside and the siege goes on.
export function sortie(game, key, events) {
    const st = game.state, { garrison, hostile } = situation(game, key);
    const ev = fight(game, { kind: "sortie", place: key, a: garrison, b: hostile, tie: "a" });
    events.push(ev);
    if (ev.winner === "a") for (const b of hostile) if (isAlive(st, b)) retreat(game, b, events, key);
    settle(game, key, events);
}

// an army storms the sharpshooter post at its pass; the beaten army falls back (RULES.md §5)
export function stormThePost(game, country, key, events) {
    const ev = stormPost(game, country, key, events);
    if (ev.winner === "b") for (const id of ev.a.armies) if (game.state.armies[id]) retreat(game, game.state.armies[id], events, key);
    return ev;
}

// battles where enemies stand at the same place: at a pass, the army that got there first defends at ×2; at a
// besieged settlement, a relief force fights the besiegers in the open, the garrison marching out beside it (RULES.md §8):
// won, the besiegers fall back and the siege is lifted; lost, the relief force falls back and the garrison goes back inside.
// Armies on cooldown wait.
export function placeBattles(game, events) {
    const st = game.state;
    // only where two armies or more stand can there be a battle; and none comes anywhere during the battles (a beaten army sets
    // out on a march: movement.js, retreat), so the places are counted once, not every army looked at for every place
    const count = new Map();
    for (const a of armyList(st)) if (a.at) count.set(a.at, (count.get(a.at) ?? 0) + 1);
    for (const key of game.map.keys) {
        if ((count.get(key) ?? 0) < 2) continue;
        for (let guard = 0; guard < 8; guard++) {
            const here = armiesAt(st, key);
            if (here.length < 2) break;
            let fought = false;
            if (game.map.nodes.get(key).kind === "pass") {
                const owners = [...new Set(here.map((a) => a.owner))].sort();
                pairs: for (let i = 0; i < owners.length; i++) {
                    for (let j = i + 1; j < owners.length; j++) {
                        if (!atWar(st, owners[i], owners[j])) continue;
                        // each side is that country's armies and its friends' that are at war with the other
                        const side = (o, foe) => here.filter((a) => a.owner === o || (isFriend(st, a.owner, o) && atWar(st, a.owner, foe)));
                        const A = side(owners[i], owners[j]), B = side(owners[j], owners[i]);
                        if (!mayFight(st, A, B)) continue;
                        const first = (side) => Math.min(...side.map((a) => a.arrived));
                        const aHolds = first(A) < first(B) || (first(A) === first(B) && A[0].id < B[0].id);
                        const [att, def] = aHolds ? [B, A] : [A, B];
                        const ev = fight(game, { kind: "pass", place: key, a: att, b: def, defenceB: 2, plainCavalry: true, tie: "b" });
                        events.push(ev);
                        for (const l of ev.winner === "a" ? def : att) if (isAlive(st, l)) retreat(game, l, events, key);
                        fought = true;
                        break pairs;
                    }
                }
            } else {
                const { relief, garrison, hostile } = situation(game, key);
                const side = [...relief, ...garrison];
                if (relief.length && hostile.length && mayFight(st, side, hostile)) {
                    const ev = fight(game, { kind: "relief", place: key, a: side, b: hostile, tie: "a" });
                    events.push(ev);
                    // the beaten besiegers fall back; a beaten relief force falls back, its garrison inside the walls again
                    for (const l of ev.winner === "a" ? hostile : relief) if (isAlive(st, l)) retreat(game, l, events, key);
                    fought = true;
                }
                settle(game, key, events);
            }
            if (!fought) break;
        }
    }
}

// head-on meetings (RULES.md §8): enemy armies marching towards each other on the same leg fight on the day they
// cross. The defender is whoever holds the nearer end, else whoever set out first; the loser retreats, the
// winner carries on. Armies that crossed while on cooldown have passed each other.
export function meetings(game, events) {
    const st = game.state, day = st.day, straits = game.map.straits;
    const legs = new Map();
    for (const a of armyList(st)) {
        if (!a.march) continue;
        const k = legKey(a.march.from, a.march.to);
        if (straits.has(k) || a.march.sea) continue;     // armies on a strait or a sea lane are at sea: they pass each other
        if (!legs.has(k)) legs.set(k, []);
        legs.get(k).push(a);
    }
    const crossed = (a, b) => progress(a.march, day) + progress(b.march, day) >= 1 && progress(a.march, day - 1) + progress(b.march, day - 1) < 1;
    for (const k of [...legs.keys()].sort()) {
        for (let guard = 0; guard < 16; guard++) {
            const list = legs.get(k).filter((a) => isAlive(st, a) && a.march && legKey(a.march.from, a.march.to) === k);
            let pair = null;
            find: for (const a of list) {
                for (const b of list) {
                    if (b.id > a.id && a.march.from === b.march.to && atWar(st, a.owner, b.owner) && crossed(a, b) && mayFight(st, [a], [b])) { pair = [a, b]; break find; }
                }
            }
            if (!pair) break;
            const [a, b] = pair;
            const alongside = (x) => list.filter((y) => y.owner === x.owner && y.march.from === x.march.from && Math.abs(y.march.start - x.march.start) < 1e-9);
            const A = alongside(a), B = alongside(b);
            // they crossed during the past day, at t; both sides are put back at that point, so the battle is
            // where they met, not where they had got to by today
            const t = (a.march.end - a.march.start + a.march.start + b.march.start) / 2, late = day - t;
            for (const x of [...A, ...B]) { x.march.start += late; x.march.end += late; }
            const f = Math.min(1, Math.max(0, progress(a.march, day)));
            const holder = ownerOf(game, f < 0.5 ? a.march.from : a.march.to);
            const aDefends = holder === a.owner || (holder !== b.owner && a.march.start <= b.march.start);
            const [att, def] = aDefends ? [B, A] : [A, B];
            const ev = fight(game, { kind: "route", place: k, a: att, b: def, tie: "b" });
            ev.along = { from: a.march.from, to: a.march.to, f };
            events.push(ev);
            for (const l of ev.winner === "a" ? def : att) if (isAlive(st, l)) retreat(game, l, events);
        }
    }
}

// an army has just reached army.at. Take, besiege, stop or fight there as RULES.md §6 and §8 say, then carry on
// along its path if nothing stopped it.
export function arrive(game, army, events) {
    const reached = game.map.nodes.get(army.at);
    if (reached.kind === "settlement") firstContact(game, game.state.settlements[reached.id], army.owner, events);     // the Great Dying, RULES.md §11
    if (game.map.nodes.get(army.at).kind === "pass") {
        fireSharpshooters(game, army, events);
        if (!isAlive(game.state, army)) return;
    }
    if (army.retreating) return arriveRetreating(game, army, events);
    const st = game.state, key = army.at, node = game.map.nodes.get(key);
    const last = army.path.length === 0;
    let stop = last;
    if (node.kind === "settlement") {
        const s = st.settlements[node.id];
        if (isFriend(st, army.owner, s.owner)) {
            if (situation(game, key).hostile.length) { stop = true; army.relief = true; }
        } else if (atWar(st, army.owner, s.owner)) {
            const { garrison, relief } = situation(game, key);
            if (garrison.length || relief.length) {
                stop = true;
                settle(game, key, events);
                const { garrison: inside, hostile } = situation(game, key);
                const ours = hostile.filter((a) => isFriend(st, a.owner, army.owner));
                if (last && army.storm && inside.length && mayFight(st, ours, inside)) storm(game, army.owner, key, events);
            } else settle(game, key, events);
        }
    } else if (armiesAt(st, key).some((a) => atWar(st, a.owner, army.owner))) stop = true;
    if (!isAlive(st, army) || !army.at) return;
    if (stop) {
        army.path = [];
        army.storm = false;
        events.push({ type: "arrive", day: st.day, army: army.id, owner: army.owner, at: key });
        return;
    }
    carryOn(game, army, events);
}

// on to the next place of its path; if its way has closed, find another to the same destination
function carryOn(game, army, events) {
    if (!mayPass(game, army, army.path[0])) {
        const found = routeFor(game, army, army.path[army.path.length - 1]);
        if (!found || !found.path.length) {
            if (army.retreating) return retreat(game, army, events);
            army.path = [];
            events.push({ type: "blocked", day: game.state.day, army: army.id, owner: army.owner, at: army.at });
            return;
        }
        army.path = found.path;
    }
    const go = mayDepart(game, army, army.at, army.path[0], events);
    if (!go) {
        army.path = [];
        if (army.retreating) retreat(game, army, events);
        return;
    }
    startLeg(game, army, army.at, army.path.shift(), army.arrived, Array.isArray(go) ? go : null);
}

// a retreating army takes nothing and stops for nothing on its way; enemies standing in the field where it passes
// — at a pass, or besieging a settlement of its own — attack it, and garrisons stay inside (RULES.md §5)
function arriveRetreating(game, army, events) {
    const st = game.state, key = army.at;
    const sit = situation(game, key);
    const foes = (!sit.s ? sit.here.filter((a) => atWar(st, a.owner, army.owner))
        : isFriend(st, sit.s.owner, army.owner) ? sit.hostile
            : sit.relief.filter((a) => atWar(st, a.owner, army.owner))).filter((a) => a !== army && atWar(st, a.owner, army.owner));
    if (foes.length && mayFight(st, foes, [army])) {
        const ev = fight(game, { kind: "pursuit", place: key, a: foes, b: [army], plainCavalry: !sit.s, tie: "a" });
        events.push(ev);
        if (ev.winner === "a") {
            if (isAlive(st, army)) { army.path = []; retreat(game, army, events); }
            return;
        }
        for (const f of foes) if (isAlive(st, f)) retreat(game, f, events, key);
    }
    if (!isAlive(st, army)) return;
    if (army.path.length) return carryOn(game, army, events);
    army.retreating = false;
    // its refuge fell meanwhile — a refuge being a settlement of its own country or of a friend, as retreat() chose it
    if (!sit.s || !isFriend(st, army.owner, sit.s.owner)) return retreat(game, army, events, key);
    if (situation(game, key).hostile.length) army.relief = true;
    events.push({ type: "arrive", day: st.day, army: army.id, owner: army.owner, at: key });
}

// sieges whose time is up (RULES.md §6): the garrison is disbanded on the spot — its men go home, its weapons and
// cannons are lost — and the settlement falls to the besieger
export function surrenders(game, events) {
    const st = game.state;
    for (const s of Object.values(st.settlements)) {
        if (!s.siege || st.day < s.siege.end) continue;
        const key = String(s.id), { garrison, hostile } = situation(game, key);
        if (hostile.length) {
            const by = hostile.some((a) => a.owner === s.siege.by) ? s.siege.by : hostile[0].owner;
            events.push({ type: "surrender", day: st.day, settlement: s.id, owner: s.owner, by, disbanded: garrison.reduce((n, g) => n + menOf(g), 0) });
            // the owner's own armies are disbanded; a friend's inside the walls falls back instead
            for (const g of garrison) {
                if (g.owner === s.owner) removeArmy(st, g);
                else retreat(game, g, events, key);
            }
            capture(game, s, by, events, "siege");
        }
        settle(game, key, events);
    }
}
