// The flair by a name (TODO.md #107): the icon of one achievement a person has earned and chose to wear — on their profile's Achievements
// tab or the Customize page — shown after their username wherever the pages name people: the lobby, a game's chat and people, the
// leaderboard, a profile, the top bar. Fetched once a page (src/achievements/service.js, GET /api/achievements/flairs): { username:
// { icon, title } }, the title the achievement's name and what it took, so the page needs no catalogue. One chosen meanwhile shows on
// the next page.
let flairs = new Map(), loading = null;

// resolves when the flairs are in — fetched once however often it is asked; a page that cannot get them names everyone plainly
export function loadFlairs() {
    loading ??= fetch("/api/achievements/flairs").then((r) => (r.ok ? r.json() : {})).then((x) => { flairs = new Map(Object.entries(x)); }).catch(() => {});
    return loading;
}

// "name" or "name 🐉", for a line that is text
export const withFlair = (name) => (flairs.has(name) ? `${name} ${flairs.get(name).icon}` : name);

// the flair as an element of its own, to put after the name: its icon, what it is on hover and to a screen reader; "" for none
export function flairBadge(name) {
    const f = flairs.get(name);
    if (!f) return "";
    const b = document.createElement("span");
    b.className = "flair-icon";
    b.textContent = f.icon;
    b.title = f.title;
    b.setAttribute("aria-label", f.title);
    return b;
}
