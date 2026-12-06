// What changed of a thing, not the whole of it (TODO.md #96): the server sends each day's changes to every player (src/game/view.js),
// and a town whose people grew, an army that moved, a country's score were sent whole — on the first of the month every town on the
// map. A patch carries only the keys that changed: a value for a key set anew, { $p: patch } for an object under it that changed in
// part, and $del for the keys gone. Arrays are values: sent whole when they change — but a list of objects that is a blob of its own
// (the agreements) goes as { $a: [...] }, each item the place of one the page has already or a new one whole (listDiff). Pure, for
// the server (diff, listDiff) and the page (apply, applyList).

const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

// the patch that turns `prev` into `next`, both plain objects of JSON; null when nothing changed
export function diff(prev, next) {
    const out = {};
    let any = false;
    for (const [k, v] of Object.entries(next)) {
        const old = prev[k];
        if (old !== undefined && same(old, v)) continue;
        out[k] = plain(old) && plain(v) ? { $p: diff(old, v) ?? {} } : v;
        any = true;
    }
    const gone = Object.keys(prev).filter((k) => !(k in next));
    if (gone.length) { out.$del = gone; any = true; }
    return any ? out : null;
}

// `patch` applied to `target`, in place; target returned
export function apply(target, patch) {
    for (const [k, v] of Object.entries(patch)) {
        if (k === "$del") for (const g of v) delete target[g];
        else if (plain(v) && "$p" in v && Object.keys(v).length === 1) target[k] = apply(plain(target[k]) ? target[k] : {}, v.$p);
        else target[k] = v;
    }
    return target;
}

// a list of objects as it changed: each item of `next` as the place in `prev` of an equal one, or whole; null if a list of anything but
// objects (sent whole then)
export function listDiff(prev, next) {
    if (!Array.isArray(prev) || !Array.isArray(next) || !next.every(plain)) return null;
    const places = new Map();
    prev.forEach((x, i) => { const k = JSON.stringify(x); if (!places.has(k)) places.set(k, []); places.get(k).push(i); });
    return { $a: next.map((x) => places.get(JSON.stringify(x))?.shift() ?? x) };
}
export const isList = (x) => plain(x) && Array.isArray(x.$a) && Object.keys(x).length === 1;
// the list a { $a } makes of the list the page has
export const applyList = (prev, p) => p.$a.map((x) => (typeof x === "number" ? prev[x] : x));

// a changed item as sent: the patch to it ({ $p }), or the whole of it where it is new to the page
export const asPatch = (patch) => ({ $p: patch });
export const isPatch = (x) => plain(x) && "$p" in x && Object.keys(x).length === 1;
