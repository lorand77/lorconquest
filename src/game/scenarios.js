// The scenarios a game can be played on: every folder under scenarios/ with a scenario.json. Read once when the server
// starts; each has an id (its folder: "mitteleuropa", "historical-1440"), a name from the first line of its SCENARIO.md,
// its folder, and its data. The default scenario comes first in the list, so the lobby offers it first. A scenario still being
// made has a file named DRAFT in its folder: it is left out — no game can be started on it, the lobby does not offer it —
// unless `drafts` (the setting DRAFT_SCENARIOS=1, src/config.js) asks for it, to try it out. Each carries a fingerprint of its
// scenario.json (`fp`): a game remembers its map's, and one whose map has changed since cannot be played on (rooms.js) — its saved
// state names towns by number, and a map redrawn renumbers them.
import fs from "node:fs";
import path from "node:path";
import { fingerprint } from "../engine/hash.js";

export const DEFAULT_SCENARIO = "mitteleuropa";

function nameOf(dir, id) {
    const first = fs.existsSync(path.join(dir, "SCENARIO.md")) ? fs.readFileSync(path.join(dir, "SCENARIO.md"), "utf8").split("\n")[0] : "";
    const m = /^#\s*SCENARIO:\s*(.+)$/.exec(first);
    const raw = m ? m[1] : id;
    return raw.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, s, c) => s + c.toUpperCase());
}

export function loadScenarios(root, { drafts = false } = {}) {
    const folder = path.join(root, "scenarios");
    const ids = fs.existsSync(folder) ? fs.readdirSync(folder).filter((d) => fs.existsSync(path.join(folder, d, "scenario.json"))
        && (drafts || !fs.existsSync(path.join(folder, d, "DRAFT")))) : [];
    const ordered = [...ids.filter((id) => id === DEFAULT_SCENARIO), ...ids.filter((id) => id !== DEFAULT_SCENARIO).sort()];
    const scenarios = new Map();
    for (const id of ordered) {
        const dir = path.join(folder, id);
        const text = fs.readFileSync(path.join(dir, "scenario.json"), "utf8");
        scenarios.set(id, { id, name: nameOf(dir, id), dir, data: JSON.parse(text), fp: fingerprint(text) });
    }
    return scenarios;
}
