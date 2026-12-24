// Achievements in the browser (design.md, "Achievements"), as in LorCiv: the profile's cards (card) and the "Achievement
// unlocked" toasts (toast) the lobby and the game page show when the server sends "achievements:earned". The server sends
// every achievement fully described (src/achievements/service.js), so nothing here knows the catalogue. tierLine, pct, share and
// hardAt are the pure parts, tested in Node.

// a tiered achievement's line under its pips: the tier held and how far along the next, or the top tier
export function tierLine(item) {
    if (!item.tiers) return null;
    if (item.tier >= item.max) return item.tierName;
    return `${item.tier ? `${item.tierName} · ` : ""}${item.progress ?? 0} / ${item.tiers[item.tier]}`;
}

// how rare (TODO.md #115), as LorChess says it: 41%, 2.5%, 3%, <0.1% — a decimal only under 10%, and only if not .0
export function pct(n, of) {
    const p = (100 * n) / of;
    if (p >= 10) return `${Math.round(p)}%`;
    return `${p < 0.1 ? "<0.1" : String(Number(p.toFixed(1)))}%`;
}
// the share of players — accounts with a finished game — holding it at `tier` or above (`held`: how many at each tier, `players`
// how many there are), as { text, title }; null before anyone has finished a game
export function share(held, players, tier = 1) {
    if (!players) return null;
    const n = (Array.isArray(held) ? held[tier - 1] : held) ?? 0;
    return { text: n ? `${pct(n, players)} of players` : "No player yet", title: `${n} of ${players} ${players === 1 ? "player" : "players"} who have finished a game` };
}
// is it hard at `tier` (`hardFrom`: the first tier that is, or null)
export const hardAt = (item, tier) => item.hardFrom !== null && item.hardFrom !== undefined && Math.max(1, tier) >= item.hardFrom;

// SQLite's datetime('now') is UTC, like "2026-10-12 13:35:07"
const dateOf = (s) => {
    const d = new Date(String(s).replace(" ", "T") + "Z");
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

// one achievement: greyed while locked, gold-edged at its top tier, in a colour of its own if hard at the tier held (or the first),
// with how rare it is at that tier, each tier's goal, share and hardness under its pip, when and the game that earned it
// `wear`, on one's own profile: { worn, use(key | null) } — "Use as flair" on an earned card, the one worn outlined (TODO.md #107)
export function card(make, item, wear = null) {
    const shown = Math.max(1, item.tier), hard = hardAt(item, shown);
    const pipTitle = (i) => { const s = share(item.held, item.players, i + 1), l = item.levels?.[i]; return `${l?.name ?? ""}: ${l?.desc ?? ""}${s ? ` (${s.text})` : ""}${hardAt(item, i + 1) ? " Hard." : ""}`; };
    const pips = item.tiers ? [make("div", { class: "ach-tiers" }, ...item.tiers.map((n, i) => make("span", { class: `ach-pip${i < item.tier ? " on" : ""}${hardAt(item, i + 1) ? " hard" : ""}`, title: pipTitle(i) })),
        make("span", { class: "ach-tier-label" }, tierLine(item)))] : [];
    const meta = item.earnedAt ? [make("div", { class: "ach-meta" }, `Earned ${dateOf(item.earnedAt)}`,
        ...(item.gameId ? [" · ", make("a", { href: `/replay.html?id=${item.gameId}` }, "replay")] : []))] : [];
    const s = share(item.held, item.players, shown);
    const rare = s ? [make("div", { class: "ach-share", title: s.title }, `${item.tiers ? `${item.levels?.[shown - 1]?.name ?? ""}: ` : ""}${s.text}`)] : [];
    const tag = hard ? [make("span", { class: "ach-hard-tag", title: item.tiers ? `${item.levels?.[shown - 1]?.name} is one of the hard ones` : "One of the hard ones" }, "Hard")] : [];
    const worn = Boolean(wear?.worn) && Boolean(item.tier);
    const wearing = wear && item.tier ? [make("button", { class: "link ach-wear", onclick: () => wear.use(worn ? null : item.key) }, worn ? "Worn as flair — take off" : "Use as flair")] : [];
    const cls = `ach-card${item.tier ? "" : " locked"}${item.tier && item.tier >= item.max ? " maxed" : ""}${hard ? " hard" : ""}${worn ? " worn" : ""}`;
    return make("div", { class: cls }, make("div", { class: "ach-icon" }, item.icon),
        make("div", { class: "ach-body" }, make("div", { class: "ach-name" }, item.name, ...tag), make("div", { class: "ach-desc" }, item.desc), ...pips, ...rare, ...meta, ...wearing));
}

// "Achievement unlocked" (or upgraded, when a lower tier was held), one after another, each a link to the profile's tab
let host = null;
export function toast(list) {
    if (!Array.isArray(list)) return;
    list.forEach((a, i) => setTimeout(() => one(a), i * 600));
}
function one(a) {
    if (!host) {
        host = document.createElement("div");
        host.className = "ach-toasts";
        host.setAttribute("aria-live", "polite");
        document.body.append(host);
    }
    const span = (cls, text) => { const s = document.createElement("span"); s.className = cls; s.textContent = text; return s; };
    const box = document.createElement("a");
    box.className = `ach-toast${a.hard ? " hard" : ""}`;
    box.href = "/profile.html#achievements";
    box.title = "See all achievements";
    const body = span("ach-toast-body", "");
    body.append(span("ach-toast-head", a.upgraded ? "Achievement upgraded" : "Achievement unlocked"),
        span("ach-toast-name", a.name + (a.tierName ? ` · ${a.tierName}` : "")), span("ach-toast-desc", a.desc ?? ""));
    // how rare it is now, the person counted (TODO.md #115)
    const s = share(a.held, a.players);
    if (s) { const line = span("ach-toast-share", s.text); line.title = s.title; body.append(line); }
    box.append(span("ach-toast-icon", a.icon || "🏅"), body);
    host.append(box);
    requestAnimationFrame(() => box.classList.add("show"));
    setTimeout(() => { box.classList.remove("show"); setTimeout(() => box.remove(), 400); }, 7000);
}
