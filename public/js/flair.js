// The flair by a name (TODO.md #107): the emoji a person chose on the Customize page from the achievements they have earned, shown
// after their username wherever the pages name people — the lobby, a game's chat and people, the leaderboard, a profile, the top
// bar. Fetched once a page (src/achievements/routes.js, GET /api/achievements/flairs): one chosen meanwhile shows on the next page.
let flairs = new Map(), loading = null;

// resolves when the flairs are in — fetched once however often it is asked; a page that cannot get them names everyone plainly
export function loadFlairs() {
    loading ??= fetch("/api/achievements/flairs").then((r) => (r.ok ? r.json() : {})).then((x) => { flairs = new Map(Object.entries(x)); }).catch(() => {});
    return loading;
}

// "name" or "name 🐉"
export const withFlair = (name) => (flairs.has(name) ? `${name} ${flairs.get(name)}` : name);
