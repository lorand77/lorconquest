// Trading posts (RULES.md §10, Trading posts), where a scenario's Trade says they may be founded (World 1440): a country's post in
// another's port — the Portuguese feitoria at Goa, Malacca or Macau, the factories of the Dutch and the English: trade overseas, never
// in the port of a country one borders by land or strait. Up to 3 nations' posts in a port, as at Surat or Canton; at most 5 a country.
// Founded only with ships of one's own in the port's sea zone, as many as a strait's crossing needs.
// Got by treaty, the port's holder paid its price — half for a buyer's first post, more for one with posts already, or a navy it
// fears — or in a peace; at most 2 a country at spice ports;
// a full port's holder may be paid to close the post that paid least for a newcomer's (outbidding), and a peace may hand a loser's post
// to the winner (the Dutch at Malacca). While its owner and the port's holder are not at war a post pays its owner a sum a year and a
// share of the port's spice money — a quarter, the posts there together at most half — is a port of its own for its fleets and its
// armies' sea lanes, and makes the two contacts (research.js). A war between them closes it until peace; the holder may cancel it,
// breaking an agreement; the owner may give it up. Kept in the state as `tradePosts`: { [settlement id]: [{ owner, since, paid }] },
// the oldest first — a key that is there only once a post has been founded.
import { atWar, isRebel } from "./state.js";
import { opinion, areRivals } from "./opinion.js";
import { fleetPower, shipsIn } from "./naval.js";

export const POST_MONEY = 10000, POST_SPICE_SHARE = 0.25, POST_SPICE_MOST = 0.5, POST_MAX = 5, POSTS_A_PORT = 3, POST_PRICE_YEARS = 2;
// at most this many of a country's posts at spice ports, room left for others; a country's first post at half the price
export const SPICE_POSTS_MAX = 2, NEWCOMER = 0.5;
// what outbidding must offer: half again the price, and half again what the post it would close paid
export const OUTBID = 1.5;

// the scenario's choice
export const postsAllowed = (game) => Boolean(game.map.scenario.tradePosts);
// the posts in settlement `id`, the oldest first: [{ owner, since, paid }]
export const postsAt = (state, id) => state.tradePosts?.[id] ?? [];
// `code`'s post in `id`, or null
export const postAt = (state, id, code) => postsAt(state, id).find((p) => p.owner === code) ?? null;
// the settlements `code` has a post in, by id
export const postsOf = (state, code) => Object.keys(state.tradePosts ?? {}).filter((id) => state.tradePosts[id].some((p) => p.owner === code)).map(Number);
// whether `owner`'s post in `id` is open: the two are not at war, and the owner does not hold the port itself
export function postOpen(state, id, owner) {
    const holder = state.settlements[id]?.owner;
    return Boolean(postAt(state, id, owner) && holder && holder !== owner && !atWar(state, owner, holder));
}
// whether `code` may use settlement `id` as a port of its own (an open post of its there)
export const hasOpenPost = (state, code, id) => postOpen(state, id, code);
// the open posts in `id`, and the share of its spice money each takes: a quarter, all of them together at most half
export function spiceShares(state, id) {
    const open = postsAt(state, id).filter((p) => postOpen(state, id, p.owner));
    return { owners: open.map((p) => p.owner), share: open.length ? Math.min(POST_SPICE_SHARE, POST_SPICE_MOST / open.length) : 0 };
}

// whether two countries' settlements share a land route or a strait
function borders(game, a, b) {
    const st = game.state;
    return (game.map.scenario.routes ?? []).some((r) => { const x = st.settlements[r.from]?.owner, y = st.settlements[r.to]?.owner; return (x === a && y === b) || (x === b && y === a); });
}
// why `from` may not have a post in settlement `id` (whatever is paid for it), or null; `full` too if the port has no room left — a
// post there is had only by outbidding (postToClose)
export function postError(game, from, id, { full = true } = {}) {
    const st = game.state, s = st.settlements[id], node = game.map.nodes.get(String(id));
    if (!postsAllowed(game)) return "this map has no trading posts";
    if (!s) return `no settlement ${id}`;
    if (!node?.port) return `${id} is no port: a trading post is in a port`;
    if (s.owner === from) return `${id} is your own`;
    if (isRebel(st, s.owner)) return `${id} is held by rebels`;
    if (postAt(st, id, from)) return `you have a trading post at ${id} already`;
    // trade overseas, not between neighbours: a neighbour's port is taken, not traded in
    if (borders(game, from, s.owner)) return `you border ${s.owner} by land or strait: a trading post is founded only in the port of a country you do not border`;
    if (postsOf(st, from).length >= POST_MAX) return `you have ${POST_MAX} trading posts, the most a country may`;
    if (game.map.spice.has(Number(id)) && spicePostsOf(game, from) >= SPICE_POSTS_MAX) return `you have ${SPICE_POSTS_MAX} trading posts at spice ports, the most a country may`;
    if (full && postsAt(st, id).length >= POSTS_A_PORT) return `${id} has ${POSTS_A_PORT} nations' trading posts, the most a port has: outbid one`;
    return null;
}
// why `from` may not found a post at `id` today for want of ships there, or null: as many of its own ships in the port's sea zone as a
// strait's crossing needs (the scenario's Ships to cross: 10 on the world map), in port or at sea — the Portuguese came with a squadron
export function postShipsError(game, from, id) {
    const zone = game.map.nodes.get(String(id))?.zone, need = game.map.scenario.straitShips, have = zone ? shipsIn(game.state, from, zone) : 0;
    if (have >= need) return null;
    return `a trading post is founded with ships there: ${need} of yours in ${game.map.zones.get(zone)?.name ?? zone}, the port's sea zone — you have ${have}`;
}

// how many of `code`'s posts are at spice ports
export const spicePostsOf = (game, code) => postsOf(game.state, code).filter((id) => game.map.spice.has(id)).length;

// ---------- charters: a post grown into a colony (RULES.md §10, Trading posts) ----------
// a post held 25 years in a port that is a town — no city — may become its owner's — Bombay, Madras, Macau — the holder paid five years
// of what the port yields (× its opinion, as a post's price), or in a peace
export const CHARTER_YEARS = 25, CHARTER_PRICE_YEARS = 5;
// why `from` may not have the port `id` chartered to it, or null
export function charterError(game, from, id) {
    const st = game.state, s = st.settlements[id], p = postAt(st, id, from);
    if (!postsAllowed(game)) return "this map has no trading posts";
    if (!p) return `you have no trading post at ${id}`;
    if (st.day - p.since < CHARTER_YEARS * 365) return `a post becomes a colony after ${CHARTER_YEARS} years: yours at ${id} has stood ${Math.floor((st.day - p.since) / 365)}`;
    if (game.map.scenario.settlements.find((x) => x.id === Number(id))?.type === "city") return `${id} is a city: a town is chartered, not a city`;
    if (atWar(st, from, s.owner)) return `you are at war with ${s.owner}: in war, a port is had in the peace`;
    if ((st.countries[s.owner].capital === Number(id)) || (st.countries[s.owner].seats ?? []).some((x) => x.at === Number(id))) return `${id} is ${s.owner}'s capital`;
    if (Object.values(st.settlements).filter((x) => x.owner === s.owner).length < 2) return `${id} is all ${s.owner} has`;
    return null;
}
// what the holder asks for it: five years of what the port yields — its people's tax at 2 and its spice money — × (1 − its opinion of
// the asker ÷ 100), between half and twice
export function charterPrice(game, holder, from, id) {
    const s = game.state.settlements[id], yields = Math.max(10000, s.pop * 2 + (game.map.spice.get(Number(id))?.money ?? 0));
    const factor = Math.min(2, Math.max(0.5, 1 - opinion(game, holder, from) / 100));
    return Math.round(CHARTER_PRICE_YEARS * yields * factor / 1000) * 1000;
}
// a computer holder's answer: yes for the price from a country it thinks no worse of than 0, and not its rival — a town given up is no
// post sold
export function charterAnswer(game, holder, from, id, money) {
    const op = opinion(game, holder, from), price = charterPrice(game, holder, from, id);
    return { accept: money >= price && op >= 0 && !areRivals(game, holder, from), price, opinion: Math.round(op) };
}

// the post a newcomer outbidding would close in a full port: the one that paid least, then the youngest
export const postToClose = (state, id) => [...postsAt(state, id)].sort((a, b) => a.paid - b.paid || b.since - a.since || (a.owner < b.owner ? -1 : 1))[0] ?? null;

// what the port's holder asks for a post (RULES.md §10, Trading posts): two years of what the port yields — its people's tax at 2 and
// its spice money — at least 10,000 a year; × (1 − its opinion of the buyer ÷ 100), between half and twice; and the holder plays them
// off: a quarter more for each post the buyer has already, half again from one whose navy is twice its own. To outbid, half again that,
// and half again what the post it would close paid
export function postPrice(game, holder, from, id) {
    const st = game.state, s = st.settlements[id], yields = Math.max(10000, s.pop * 2 + (game.map.spice.get(Number(id))?.money ?? 0));
    const op = opinion(game, holder, from), factor = Math.min(2, Math.max(0.5, 1 - op / 100));
    const navy = (c) => Object.values(st.fleets).filter((f) => f.owner === c).reduce((n, f) => n + fleetPower(f), 0);
    // (a country with no post yet is a newcomer, and pays half: the first factories were won cheap)
    const mine = postsOf(st, from).length, fear = navy(from) >= 2 * Math.max(1, navy(holder)) ? 1.5 : 1, already = mine ? 1 + 0.25 * mine : NEWCOMER;
    const price = Math.round(POST_PRICE_YEARS * yields * factor * fear * already / 1000) * 1000;
    if (postsAt(st, id).length < POSTS_A_PORT) return price;
    const out = postToClose(st, id);
    return Math.round(Math.max(OUTBID * price, OUTBID * (out?.paid ?? 0)) / 1000) * 1000;
}
// a computer holder's answer to a post asked for `money`: yes if it is at least the price, and the holder does not loathe the asker
// (opinion below -50) nor is its rival
export function postAnswer(game, holder, from, id, money) {
    const op = opinion(game, holder, from), price = postPrice(game, holder, from, id);
    return { accept: money >= price && op >= -50 && !areRivals(game, holder, from), price, opinion: Math.round(op) };
}

// a post founded — in a full port, the post that paid least closed first (the holder breaks its agreement with that owner: the caller
// punishes it); returns the owner of the post closed, or null
export function grantPost(game, id, owner, events, how, paid = 0) {
    const st = game.state;
    st.tradePosts ??= {};
    let closed = null;
    if (postsAt(st, id).length >= POSTS_A_PORT) { closed = postToClose(st, id).owner; endPost(game, id, closed, events, "outbid"); }
    st.tradePosts[id] = [...postsAt(st, id), { owner, since: st.day, paid }];
    events.push({ type: "post", day: st.day, country: owner, holder: st.settlements[id].owner, settlement: Number(id), how, ...(closed ? { closed } : {}) });
    return closed;
}
// a post ended: cancelled by the holder, given up, outbid, taken in a peace, or gone with its owner or its port
export function endPost(game, id, owner, events, why) {
    const st = game.state;
    if (!postAt(st, id, owner)) return;
    const left = postsAt(st, id).filter((p) => p.owner !== owner);
    if (left.length) st.tradePosts[id] = left;
    else delete st.tradePosts[id];
    events.push({ type: "postEnded", day: st.day, country: owner, holder: st.settlements[id]?.owner, settlement: Number(id), why });
}
// a loser's post handed to the winner in a peace (the Dutch at Malacca): the winner's now, as old as it was
export function seizePost(game, id, from, to, events) {
    const st = game.state, p = postAt(st, id, from);
    if (!p) return;
    st.tradePosts[id] = postsAt(st, id).map((x) => (x.owner === from ? { ...x, owner: to } : x));
    events.push({ type: "postSeized", day: st.day, country: to, from, holder: st.settlements[id].owner, settlement: Number(id) });
}
// why the winner `mine` may not take `other`'s post at `id` in a peace, or null
export function seizeError(game, mine, other, id) {
    const st = game.state;
    if (!postsAllowed(game)) return "this map has no trading posts";
    if (!postAt(st, id, other)) return `${other} has no trading post at ${id}`;
    if (postAt(st, id, mine)) return `you have a trading post at ${id} already`;
    if (st.settlements[id]?.owner === mine) return `${id} is your own: the post goes with the war`;
    if (borders(game, mine, st.settlements[id].owner)) return `you border ${st.settlements[id].owner}: a trading post is founded only in the port of a country you do not border`;
    return null;
}
// the month's tidying: a post its owner now holds the port of, or whose owner is out of the game, is gone
export function postsMonth(game, events) {
    const st = game.state;
    for (const id of Object.keys(st.tradePosts ?? {})) {
        for (const p of postsAt(st, id)) {
            const holder = st.settlements[id]?.owner;
            if (holder === p.owner) endPost(game, id, p.owner, events, "taken");
            else if (!st.countries[p.owner] || st.countries[p.owner].out != null) endPost(game, id, p.owner, events, "gone");
        }
    }
}

// what a country's open posts pay it a year besides their spice share (economy.js): the sum for each
export const postMoney = (state, code) => postsOf(state, code).filter((id) => postOpen(state, id, code)).length * POST_MONEY;
