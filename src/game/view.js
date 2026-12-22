// What a player may see of a game (design.md, "Messages"), and what changed since the last day. The map, every
// army and fleet, the sharpshooter posts and the wars are public, and so is a settlement with its buildings; a
// country's money, bank, loans, tax, slider, law, research, reserve and queues are private to it. Never the random
// state or the seed: with them the dice could be foreseen. Diplomacy is public — agreements, wars and how they
// stand, subjects, warmonger scores, the winner, the Empire's crown with its electors' promises and choices — except the
// questions waiting for a human's answer, which only the two countries concerned see. Runs in the game's worker.

import { asPatch, diff as patchOf, listDiff } from "../../public/js/patch.js";

// The day's events, split as the state is: most are public, but a question put to a person (and its lapsing), research, a
// change of law, a default on loans and soldiers' training cancelled are only for the countries concerned — the state keeps
// those private, and watchers must never see them (public/privacy.html). { pub: [event], priv: { code: [event] } }
const PRIVATE_EVENTS = {
    offer: (e) => [e.country, e.from], lapsed: (e) => [e.country, e.from],
    tech: (e) => [e.country], law: (e) => [e.country], default: (e) => [e.country], cancelled: (e) => [e.country], leading: (e) => [e.country],
};
export function splitEvents(events) {
    const pub = [], priv = {};
    for (const e of events) {
        const to = PRIVATE_EVENTS[e.type];
        if (!to) { pub.push(e); continue; }
        for (const code of new Set(to(e).filter(Boolean))) (priv[code] ??= []).push(e);
    }
    return { pub, priv };
}

// the public part of a country
const publicCountry = (c) => ({ code: c.code, name: c.name, capital: c.capital, seats: c.seats ?? [], rebel: Boolean(c.rebel), of: c.of ?? null, warmonger: c.warmonger, overlord: c.overlord, subjectKind: c.subjectKind,
    vassalSince: c.vassalSince ?? null, out: c.out ?? null, ...(c.world ? { world: true } : {}), formed: c.formed ?? null, risen: c.risen ?? null, religion: c.religion ?? null, reformed: c.reformed ?? null,
    // a commercial economy's day (commerce.js), where the map has one
    ...(c.commerce != null ? { commerce: c.commerce } : {}),
    // a people without steel's share in battle (RULES.md §5, Arms): public, as the scenario is; the screen shows its lessons by it
    ...(c.arms ? { arms: c.arms } : {}),
    // a nomad people until it settles down, and when the guns reached it (nomads.js) — sent always, so that settling down clears it; a
    // country an event made sail for the Indies (history.js); the Inquisition's last day and the faiths it persecuted (missions.js)
    nomad: Boolean(c.nomad), ...(c.nomadGuns != null ? { nomadGuns: c.nomadGuns } : {}), ...(c.indies ? { indies: true } : {}),
    ...(c.inquisition != null ? { inquisition: c.inquisition } : {}), ...(c.persecuted ? { persecuted: c.persecuted } : {}) });
// the private part, for its own player
const PRIVATE = ["treasury", "bank", "loans", "noBorrowUntil", "debtSince", "tax", "taxSum", "harvest", "slider", "law", "lawDay", "techs", "target", "r", "reserve", "training", "hires", "rivals", "known", "named", "holding", "riseWorld"];
const privateCountry = (c, state) => ({
    ...Object.fromEntries(PRIVATE.filter((k) => c[k] !== undefined).map((k) => [k, c[k]])),
    // its last colony's day (colony.js) and its missions going (missions.js), sent always so that a mission ended clears
    colonyDay: c.colonyDay ?? null, missions: c.missions ?? null,
    ...(c.rebel ? {} : { offers: state.offers.filter((o) => o.to === c.code || o.from === c.code) }),
    // where the end is scored, what its score is made of (victory.js): its shares of the world's wealth and research tell of its
    // money and techs, so they are its own
    ...(state.score?.table[c.code] ? { score: rounded(state.score.table[c.code]) } : {}),
});
// the score (victory.js), where the end is scored: every country's points are public, the standings that make them not; sent to
// rounded (the state keeps them whole)
const rounded = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Math.round(v * 1e4) / 1e4]));
const scoreView = (state) => (state.score ? { table: Object.fromEntries(Object.entries(state.score.table).map(([c, r]) => [c, { points: Math.round(r.points * 100) / 100 }])) } : null);

// everything `country` may see: the state without the dice, with its own country's private part
export function viewFor(state, country) {
    const countries = {};
    for (const c of Object.values(state.countries)) countries[c.code] = c.code === country ? { ...publicCountry(c), ...privateCountry(c, state) } : publicCountry(c);
    return {
        day: state.day, countries, settlements: state.settlements, armies: state.armies, fleets: state.fleets, posts: state.posts, wars: state.wars,
        agreements: state.agreements, warInfo: state.warInfo, memory: state.memory, humans: state.humans, winner: state.winner, empire: state.empire ?? null,
        mercenaries: state.mercenaries, victory: state.victory ?? null, holding: state.holding ?? null, score: scoreView(state), tradePosts: state.tradePosts ?? null,
        // the scenario's events, what each has done (history.js), and where the Great Dying began (arms.js)
        history: state.history ?? null, dying: state.dying ?? null,
    };
}

// Each day, only what changed: { pub, priv }. pub — { day, armies, fleets, settlements, countries, posts: { id: value |
// { $p: patch } | null }, wars }, with only the parts that changed; priv — { code: private part } for countries whose private part
// changed. Something removed is null; something the page has seen comes as a patch of what changed of it (public/js/patch.js) —
// a town whose people grew sends { pop }, not the whole town — and so do the blobs that are objects (memory, the Empire, the score…).
// TODO.md #96: on the world map this cut a day's tick from about 6 KB to 2 KB before compression (experiments/, 40).
// The private parts are only those of `own`, the countries people play (state.humans): no one else is sent one, and on the world map
// following all 185 had cost a day as much as the rest of the changes together.
export class Changes {
    constructor(state, own = null) {
        this.own = own ? [...own] : null;            // (none given: the state's humans as they stand — a person may lead a revolt: lead.js)
        this.seen = { armies: new Map(), fleets: new Map(), settlements: new Map(), countries: new Map(), posts: new Map(), priv: new Map(), wars: "", blobs: new Map() };
        this.next(state);
    }

    next(state) {
        const pub = { day: state.day }, priv = {};
        const diff = (name, items, part = (x) => x) => {
            const seen = this.seen[name], out = {};
            let any = false;
            for (const [id, item] of Object.entries(items)) {
                const json = JSON.stringify(part(item)), was = seen.get(id);
                if (was === json) continue;
                seen.set(id, json);
                const now = JSON.parse(json), p = was === undefined ? null : patchOf(JSON.parse(was), now);
                out[id] = p ? asPatch(p) : now;
                any = true;
            }
            for (const id of [...seen.keys()]) if (!(id in items)) { seen.delete(id); out[id] = null; any = true; }
            return any ? out : null;
        };
        for (const [name, items, part] of [["armies", state.armies], ["fleets", state.fleets], ["settlements", state.settlements], ["countries", state.countries, publicCountry], ["posts", state.posts]]) {
            const d = diff(name, items, part);
            if (d) pub[name] = d;
        }
        const wars = JSON.stringify(state.wars);
        if (wars !== this.seen.wars) { this.seen.wars = wars; pub.wars = [...state.wars]; }
        // small whole things sent whole when they change
        for (const name of ["agreements", "warInfo", "memory", "winner", "empire", "mercenaries", "victory", "holding", "score", "tradePosts", "history", "dying"]) {
            const json = JSON.stringify(name === "score" ? scoreView(state) : state[name] ?? null), was = this.seen.blobs.get(name);
            if (was === json) continue;
            this.seen.blobs.set(name, json);
            const now = JSON.parse(json), old = was === undefined ? null : JSON.parse(was);
            const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x), p = plain(old) && plain(now) ? patchOf(old, now) : null;
            pub[name] = p ? asPatch(p) : (Array.isArray(old) && listDiff(old, now)) || now;
        }
        for (const code of this.own ?? state.humans ?? []) {
            const c = state.countries[code];
            if (!c) continue;
            const json = JSON.stringify(privateCountry(c, state)), was = this.seen.priv.get(c.code);
            if (was === json) continue;
            this.seen.priv.set(c.code, json);
            const now = JSON.parse(json), p = was === undefined ? null : patchOf(JSON.parse(was), now);
            priv[c.code] = p ? asPatch(p) : now;
        }
        return { pub, priv };
    }
}
