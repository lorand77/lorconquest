// The notices over the game's map (design.md, "The game screen"): which kinds pop up, chosen by the player and kept in this
// browser (with the march click, the wrapped map and the music below, the only things kept there besides the colours: public/privacy.html), and how many at once. Every notice is in the
// Events tab whatever is chosen; this is only what interrupts. The Customize page and the game's ⚙ edit the same choice.
//
// A notice belongs to a kind (kindOf); a kind is on or off, by default as the screen suits — a phone shows fewer. At most 3
// notices are on the map at once, 2 on a phone; one like a notice showing adds to its count ("×3") instead of stacking
// (pushNotice). Everything but the storage is pure, tested in Node.

export const STORAGE_KEY = "lorconquest.notices";

// What a click on a destination does with an army selected, kept in this browser too: "ask" (the route, with March and March
// and storm), "march" at once, or "storm": march and storm at once — at an enemy settlement; anywhere else it just marches.
export const MARCH_KEY = "lorconquest.march";
export const MARCH_CHOICES = [
    ["ask", "Ask: show the route, with March and March and storm"],
    ["march", "March at once"],
    ["storm", "March and storm at once (at an enemy settlement; elsewhere, march)"],
];
export function loadMarch(storage = globalThis.localStorage) {
    let v = null;
    try { v = storage?.getItem(MARCH_KEY); } catch { v = null; }
    return MARCH_CHOICES.some(([k]) => k === v) ? v : "ask";
}
export function saveMarch(v, storage = globalThis.localStorage) {
    try { storage?.setItem(MARCH_KEY, v); } catch { /* private browsing: kept for this page only */ }
}
// the three choices as radio buttons: each change saved at once, `changed(choice)` told
export function marchChoice(make, current, changed = () => {}) {
    return make("div", { class: "notice-kinds" }, ...MARCH_CHOICES.map(([k, label]) => {
        const r = make("input", { type: "radio", name: "march-click", value: k, checked: k === current ? "checked" : undefined });
        r.addEventListener("change", () => { if (r.checked) { saveMarch(k); changed(k); } });
        return make("label", { class: "notice-kind" }, r, make("span", {}, label));
    }));
}
// Whether a map that wraps round (the world's) is shown wrapped, its far side beyond each edge, kept in this browser too: on unless turned
// off. Only the picture — fleets and sea lanes cross the seam whatever is chosen (mapview.js)
export const WRAP_KEY = "lorconquest.wrap";
export function loadWrap(storage = globalThis.localStorage) {
    let v = null;
    try { v = storage?.getItem(WRAP_KEY); } catch { v = null; }
    return v !== "off";
}
export function saveWrap(on, storage = globalThis.localStorage) {
    try { storage?.setItem(WRAP_KEY, on ? "on" : "off"); } catch { /* private browsing: kept for this page only */ }
}
// the choice as a checkbox: each change saved at once, `changed(on)` told
export function wrapChoice(make, current, changed = () => {}) {
    const box = make("input", { type: "checkbox", checked: current ? "checked" : undefined });
    box.addEventListener("change", () => { saveWrap(box.checked); changed(box.checked); });
    return make("div", { class: "notice-kinds" }, make("label", { class: "notice-kind" }, box,
        make("span", {}, "Show the world map wrapped round: past its right edge you see its left side again, as on a globe. Turned off, the map simply stops at its edges — fleets and armies still sail across the Pacific between them, as before")));
}

// Whether there is music in the game and how loud, 0–100 (music.js), kept in this browser too: off unless turned on
export const MUSIC_KEY = "lorconquest.music";
export function loadMusic(storage = globalThis.localStorage) {
    let v = null;
    try { v = JSON.parse(storage?.getItem(MUSIC_KEY) ?? "null"); } catch { v = null; }
    return { on: v?.on === true, volume: Number.isFinite(v?.volume) ? Math.min(100, Math.max(0, v.volume)) : 80 };
}
export function saveMusic(v, storage = globalThis.localStorage) {
    try { storage?.setItem(MUSIC_KEY, JSON.stringify({ on: v.on, volume: v.volume })); } catch { /* private browsing: kept for this page only */ }
}

// what a click on `to` does with the choice made: "ask", or march with storm true or false
export const marchFor = (choice, enemyTown) => (choice === "ask" ? "ask" : { storm: choice === "storm" && enemyTown });

// each kind, what it covers, and whether it is on unless chosen otherwise, on a computer and on a phone
export const NOTICE_KINDS = [
    { key: "war", label: "War", text: "a war declared on you, a siege of one of your settlements, one lost, peasants rising, a country holding a long game's target", computer: true, phone: true },
    { key: "questions", label: "Questions", text: "an offer, a demand or a call to arms waiting for your answer, and one that lapses; a protectorate's war you may join", computer: true, phone: true },
    { key: "refused", label: "Refused orders", text: "an order the rules do not allow, and why", computer: true, phone: true },
    { key: "research", label: "Research", text: "a technology done", computer: true, phone: true },
    { key: "diplomacy", label: "Diplomacy", text: "answers, agreements, allies and protectorates joining a war, peace, subjects, the Empire", computer: true, phone: false },
    { key: "armies", label: "Armies", text: "soldiers ready, mercenaries deserting, a strait not crossed, sharpshooters lost, a fleet paid off", computer: true, phone: false },
    { key: "world", label: "The world", text: "the turning points of the age, each a card: the open ocean opening in 1492, the age of commerce in 1500, the Reformation in 1517", computer: true, phone: true },
    { key: "country", label: "Your country", text: "plague, bankruptcy, a default on loans, a good harvest, a treasure taken, what history foretells for you and what befalls you", computer: true, phone: false },
];

const KIND_OF_TYPE = {
    uprising: "war",
    offer: "questions", lapsed: "questions",
    tech: "research",
    answer: "diplomacy", joins: "diplomacy", union: "diplomacy", peace: "diplomacy", subject: "diplomacy", freedom: "diplomacy", agreement: "diplomacy",
    ended: "diplomacy", expired: "diplomacy", refused: "diplomacy", empire: "diplomacy", integrated: "diplomacy", broke: "diplomacy",
    ready: "armies", cancelled: "armies", desertion: "armies", crossFailed: "armies", postLost: "armies", scattered: "armies", fleetPaidOff: "armies",
    bankruptcy: "country", plague: "country", default: "country", harvest: "country", treasure: "country",
    foretold: "country", history: "country", led: "country", leading: "country", worldWar: "war", relief: "country", converted: "country", missionFailed: "country", inquisition: "country", renamed: "country", countryRenamed: "country",
};

// the kind of notice an event is for `me` (its countries: `who`), or null if it is none of theirs to pop up
export function kindOf(e, me, who, state) {
    if (!me) return null;
    if (e.everyone) return "world";                                              // news for every player: the ocean open
    if (e.type === "siegeStart" && state.settlements[e.settlement]?.owner === me) return "war";
    if (e.type === "capture" && e.from === me) return "war";
    if (e.type === "holding" || e.type === "holdBroken") return "war";            // someone near winning a long game: everyone's concern
    return who.includes(me) ? KIND_OF_TYPE[e.type] ?? null : null;
}

// the choice as it stands: what is stored, the rest by the screen's defaults
export function noticePrefs(stored, phone) {
    const out = {};
    for (const k of NOTICE_KINDS) out[k.key] = typeof stored?.[k.key] === "boolean" ? stored[k.key] : k[phone ? "phone" : "computer"];
    return out;
}

// the notices on the map, a new one added: one with the same text counts up and stays longer; the oldest go past `max`
// (list: [{ text, kind, count, until }], newest last)
export function pushNotice(list, text, kind, now, { max = 3, ms = 6000 } = {}) {
    const live = list.filter((n) => n.until > now);
    const same = live.find((n) => n.text === text);
    if (same) return live.map((n) => (n === same ? { ...n, count: n.count + 1, until: now + ms } : n));
    return [...live, { text, kind, count: 1, until: now + ms }].slice(-max);
}

// ---------- the browser's side ----------
export const isPhone = () => typeof matchMedia === "function" && matchMedia("(max-width: 700px), (max-height: 500px)").matches;

export function loadNotices(storage = globalThis.localStorage, phone = isPhone()) {
    let stored = null;
    try { stored = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null"); } catch { stored = null; }
    return noticePrefs(stored, phone);
}

export function saveNotices(prefs, storage = globalThis.localStorage) {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch { /* private browsing: kept for this page only */ }
}

export function resetNotices(storage = globalThis.localStorage) {
    try { storage?.removeItem(STORAGE_KEY); } catch { /* as above */ }
}

// a checklist of the kinds, for the Customize page and the game's ⚙: each change saved at once, `changed(prefs)` told
export function noticeChecklist(make, prefs, changed = () => {}) {
    return make("div", { class: "notice-kinds" }, ...NOTICE_KINDS.map((k) => {
        const box = make("input", { type: "checkbox", checked: prefs[k.key] ? "checked" : undefined });
        box.addEventListener("change", () => { prefs[k.key] = box.checked; saveNotices(prefs); changed(prefs); });
        return make("label", { class: "notice-kind" }, box, make("span", {}, make("b", {}, k.label), make("small", {}, k.text)));
    }));
}
