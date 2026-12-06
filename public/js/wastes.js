// The kinds of land nobody holds (tools/make-base.js, WASTE; RULES.md §8): each its colour and a texture of its own (TODO.md #80) —
// dunes on the desert, trees in the jungle, the forest and the taiga, grass on the steppe, scree on the mountains — one tile of
// WASTE_TILE map units, repeated. One source for both drawings of the map: tools/map.js writes them into map.svg as patterns
// (wastePatterns), and mapcanvas.js paints the same marks onto a canvas for a picture or a timelapse. Each mark is a path, filled or
// stroked, so that both draw it the same way. Pure: no DOM.
export const WASTE_COLOURS = { desert: "#e6d7a8", jungle: "#a9c99a", mountain: "#c4b6a6", steppe: "#d9dcae", taiga: "#c6d3c4", forest: "#bccfa8" };
export const WASTE_TILE = 20;

const dot = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const fir = (x, y) => `M${x} ${y - 5} L${x + 2.2} ${y} L${x - 2.2} ${y} Z`;
const tuft = (x, y) => `M${x - 1.5} ${y} l-0.8 -2.6 M${x} ${y} l0 -3 M${x + 1.5} ${y} l0.8 -2.6`;

// each kind's marks on its tile: { d, fill } or { d, stroke, width }
export const WASTE_MARKS = {
    desert: [{ d: "M1 7 q4.5 -3.5 9 0 M11 16 q4.5 -3.5 9 0 M-9 16 q4.5 -3.5 9 0", stroke: "#c8b27a", width: 0.9 }],
    jungle: [{ d: [dot(4, 5, 2.2), dot(13, 8, 2.4), dot(7, 15, 2.2), dot(17, 17, 2)].join(" "), fill: "#86ad76" }],
    forest: [{ d: [dot(5, 6, 1.6), dot(15, 12, 1.6), dot(8, 16, 1.4)].join(" "), fill: "#97b282" }],
    taiga: [{ d: [fir(5, 9), fir(15, 17), fir(16, 6)].join(" "), fill: "#93ab96" }],
    steppe: [{ d: [tuft(5, 8), tuft(15, 17)].join(" "), stroke: "#b5b981", width: 0.7 }],
    mountain: [{ d: "M3 9 l2.5 -3.5 l2.5 3.5 M12 17 l2.5 -3.5 l2.5 3.5", stroke: "#a99a8a", width: 0.7 }],
};

// the patterns for map.svg's <defs>, one for each kind on the map: its colour under its marks, `tex-<kind>`
export function wastePatterns(kinds) {
    return kinds.filter((k) => WASTE_MARKS[k]).map((k) => `<pattern id="tex-${k}" patternUnits="userSpaceOnUse" width="${WASTE_TILE}" height="${WASTE_TILE}">`
        + `<rect width="${WASTE_TILE}" height="${WASTE_TILE}" fill="${WASTE_COLOURS[k]}"/>`
        + WASTE_MARKS[k].map((m) => m.fill ? `<path d="${m.d}" fill="${m.fill}"/>` : `<path d="${m.d}" fill="none" stroke="${m.stroke}" stroke-width="${m.width}" stroke-linecap="round"/>`).join("")
        + "</pattern>").join("");
}
