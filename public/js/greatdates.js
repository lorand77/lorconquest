// The great dates of the age (TODO.md #78): 1 January 1492 (the open ocean opens), 1 January 1500 (a commercial economy may be
// adopted) and 31 October 1517 (the Reformation) — a card over the map as the game passes one, with a picture and a few lines of
// what it means for the player's own country, not a plain notice. Only the dates a map has: the ocean where it has open ocean, the
// economy where its Society allows it, the Reformation where it has religions. Pure: what passed, what the card says, and the
// picture as shapes; game.js draws it. The engine decides the rules — these lines only tell of them (RULES.md §2, §7).
import { COMMERCE_FROM, OCEAN_FROM, REFORMATION_DAY, RELIGION_NAMES, commerceError, dayOf, marketsNeeded, reformationError } from "/engine/index.js";

const COMMERCE_DAY = dayOf(COMMERCE_FROM, 1, 1);

// each date: its day, whether a map has it, its title and line under it
export const GREAT_DATES = [
    { key: "ocean", day: OCEAN_FROM, date: "1 January 1492", title: "The ocean opens", has: (sc) => sc.seaZones.some((z) => z.ocean) },
    { key: "commerce", day: COMMERCE_DAY, date: "1 January 1500", title: "The age of commerce", has: (sc) => Boolean(sc.commerce) },
    { key: "reformation", day: REFORMATION_DAY, date: "31 October 1517", title: "The Reformation", has: (sc) => sc.countries.some((c) => c.religion) },
];

// the great dates the game passed from day `from` to day `to` (from < day ≤ to), on this map
export const datesPassed = (scenario, from, to) => GREAT_DATES.filter((d) => from < d.day && d.day <= to && d.has(scenario));

const own = (state, code) => Object.values(state.settlements).filter((s) => s.owner === code);

// what the card says to `me` (null when watching): the age in a line or two, then what it means for their country
export function dateCard(key, game, me) {
    const d = GREAT_DATES.find((x) => x.key === key), st = game.state, c = me ? st.countries[me] : null;
    const card = { key, date: d.date, title: d.title, lines: [], yours: [] };
    if (key === "ocean") {
        card.lines.push("Columbus sails west for the Indies. The open ocean is no longer the end of the world: a fleet with carracks, galleons or men-of-war may cross it to the far shore and back — not cogs, which keep to the coasts.");
        if (game.map.sites?.size) card.lines.push("Beyond it lie colony sites to found, peoples without steel, gold to take and, later, silver.");
        if (c) card.yours.push(c.techs.includes("carracks")
            ? "Your country has carracks: your fleets of carracks and better may sail the ocean now."
            : "Your country has no carracks yet: research them (the Research tab) and buy them to sail it.");
    } else if (key === "commerce") {
        card.lines.push("Serfdom gives way to rents and wages. A country with a market in a quarter of its settlements may now adopt a commercial economy, once and for good: its tax yields 2% more each year, up to +50%, but the Feudal levy goes, and peasants and lords are likelier to rise for 10 years.");
        if (c) {
            if (c.commerce != null) card.yours.push("Your country has a commercial economy already.");
            else {
                const markets = own(st, me).filter((s) => s.market).length, need = marketsNeeded(st, me), why = commerceError(game, me);
                card.yours.push(!why ? "Your country may adopt it now: the Country tab, Society."
                    : markets < need ? `Your country has markets in ${markets} of its settlements and needs ${need}: buy them in the Shop.`
                    : `Not yet for your country: ${why}.`);
            }
        }
    } else if (key === "reformation") {
        card.lines.push("Luther nails his theses to the church door at Wittenberg. A Catholic or Hussite country may now adopt the Reformation, once and for good: it turns Protestant with its core land, takes the church lands — a year of its settlement money — and is likelier to see its peasants rise for 5 years. Catholics will think the worse of it, Protestants the better.");
        if (c?.religion) {
            const why = reformationError(game, me);
            card.yours.push(!why ? `Your country is ${RELIGION_NAMES[c.religion]}: it may adopt the Reformation now, on the Country tab.`
                : c.religion === "protestant" ? "Your country is Protestant already."
                : `Your country is ${RELIGION_NAMES[c.religion]}: the Reformation is not for it — but watch your neighbours turn.`);
        }
    }
    return card;
}

// the pictures, 120 × 80, as shapes for an SVG: [tag, attributes]; colours from the page's own (game.css)
const SEA = "#3d6d8f", WOOD = "#7a5230", SAIL = "#efe6cf", GOLD = "#c9a227", INK = "#2b2118", PAPER = "#f3ead2";
export const PICTURES = {
    // a carrack under sail on the waves, and the far shore
    ocean: [
        ["rect", { x: 0, y: 0, width: 120, height: 80, fill: "#a9c7d8" }],
        ["path", { d: "M92 52 Q104 40 120 42 L120 56 Z", fill: "#6f8f52" }],
        ["rect", { x: 0, y: 54, width: 120, height: 26, fill: SEA }],
        ["path", { d: "M0 60 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0", fill: "none", stroke: "#cfe2ec", "stroke-width": 1.2 }],
        ["path", { d: "M26 50 L78 50 L70 60 L34 60 Z", fill: WOOD }],
        ["path", { d: "M24 46 L34 46 L34 50 L26 50 Z M70 44 L80 44 L78 50 L70 50 Z", fill: WOOD }],
        ["line", { x1: 50, y1: 50, x2: 50, y2: 12, stroke: INK, "stroke-width": 1.5 }],
        ["line", { x1: 64, y1: 50, x2: 64, y2: 22, stroke: INK, "stroke-width": 1.2 }],
        ["path", { d: "M40 16 Q50 24 60 16 L60 34 Q50 40 40 34 Z", fill: SAIL }],
        ["path", { d: "M57 25 Q64 30 71 25 L71 40 Q64 44 57 40 Z", fill: SAIL }],
        ["path", { d: "M46 22 l8 0 M48 19 l0 8", stroke: "#b03a2e", "stroke-width": 2 }],
        ["path", { d: "M50 12 l8 2 l-8 2 Z", fill: "#b03a2e" }],
    ],
    // a merchant's scales over coins
    commerce: [
        ["rect", { x: 0, y: 0, width: 120, height: 80, fill: "#e8dcc0" }],
        ["line", { x1: 60, y1: 12, x2: 60, y2: 62, stroke: WOOD, "stroke-width": 3 }],
        ["rect", { x: 46, y: 62, width: 28, height: 5, fill: WOOD }],
        ["line", { x1: 30, y1: 20, x2: 90, y2: 20, stroke: WOOD, "stroke-width": 2.5 }],
        ["path", { d: "M30 20 L22 40 M30 20 L38 40 M90 20 L82 40 M90 20 L98 40", stroke: INK, "stroke-width": 0.8 }],
        ["path", { d: "M20 40 Q30 48 40 40 Z M80 40 Q90 48 100 40 Z", fill: GOLD, stroke: INK, "stroke-width": 0.8 }],
        ...[[14, 72], [26, 72], [20, 66], [96, 72], [106, 72]].map(([cx, cy]) => ["ellipse", { cx, cy, rx: 6, ry: 3, fill: GOLD, stroke: INK, "stroke-width": 0.7 }]),
        ["circle", { cx: 60, cy: 11, r: 3, fill: GOLD }],
    ],
    // the church door at Wittenberg, the theses nailed to it
    reformation: [
        ["rect", { x: 0, y: 0, width: 120, height: 80, fill: "#cbbfa6" }],
        ["path", { d: "M34 80 L34 30 Q60 4 86 30 L86 80 Z", fill: "#8c7a5e" }],
        ["path", { d: "M40 80 L40 32 Q60 12 80 32 L80 80 Z", fill: WOOD }],
        ["line", { x1: 60, y1: 18, x2: 60, y2: 80, stroke: INK, "stroke-width": 1 }],
        ...[40, 52, 64].map((y) => ["line", { x1: 40, y1: y, x2: 80, y2: y, stroke: "#5e3f24", "stroke-width": 1 }]),
        ["rect", { x: 47, y: 36, width: 20, height: 26, fill: PAPER, stroke: INK, "stroke-width": 0.6, transform: "rotate(-4 57 49)" }],
        ...[41, 45, 49, 53, 57].map((y) => ["line", { x1: 50, y1: y, x2: 64, y2: y - 1, stroke: "#6b5a44", "stroke-width": 0.7 }]),
        ["circle", { cx: 56, cy: 37, r: 1.2, fill: INK }],
        ["circle", { cx: 76, cy: 58, r: 1.6, fill: GOLD }],
    ],
};
