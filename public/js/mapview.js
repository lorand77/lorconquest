// The map on screen (design.md, "The map on screen"): map.svg shown as it is, with lands recoloured by owner,
// borders redrawn where owners change, and an overlay of armies, siege rings and a planned route. Drag to pan,
// wheel or the +/- buttons to zoom, never out past the map's edges (mirror.js, fitView); a click (no drag) is reported as what it hit: an army, a place (a settlement
// or pass marker), a land, or the sea; a right-click as onCancel (to deselect). Two fingers pinch to zoom. Pointer events, so mouse and touch take one path. Zoomed out, a settlement shows only the
// short form in its marker; zoomed in to twice the whole map or more, its name too (the svg gets the class "zoomed").
import { BATTLE_MS, fitView, pinchView, wrapCopies } from "./mirror.js";
import { loadWrap } from "./notices.js";

const NS = "http://www.w3.org/2000/svg";
// names show from this zoom on: the whole map's width over the width in view
const NAMES_FROM = 2;
const el = (name, attrs = {}) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
};

// a battle sign's picture, in a circle of radius 11 about 0,0: crossed swords — drawn, not the character ⚔, which some systems would
// show as a coloured emoji
const battleGlyph = () => el("path", { class: "lc-battle-glyph", d: "M-6.5 -6.5L6 6M6.5 -6.5L-6 6M2.2 6.8L6.8 2.2M-2.2 6.8L-6.8 2.2" });

// ---------- the markers' signs: drawn, small, about 0,0 ----------
const path = (d, cls = "lc-sign") => el("path", { class: cls, d });
// an army's main arm (mapdraw.js, mainArm), and a cannonball beside it if it has cannons
function armGlyph(arm, cannons) {
    const d = {
        swords: "M-3.5 3.5L3.5 -3.5M-3 0L0 3",
        pikes: "M0 4.5V-1.5M-1.6 -1.2L0 -4.5L1.6 -1.2Z",
        cavalry: "M-2.8 -3.5V0.5A2.8 2.8 0 0 0 2.8 0.5V-3.5",
        guns: "M-4 2.5L4 -2M-4 2.5L-2.6 4L-1.5 1.6",
        stone: "M-3.5 3.5L0.8 -0.8M0.6 -2.4A1.7 1.7 0 1 0 2.6 -0.4A1.7 1.7 0 1 0 0.6 -2.4",      // a club: stone and obsidian
        unarmed: "M-2 0A2 2 0 1 0 2 0A2 2 0 1 0 -2 0",
    }[arm] ?? "";
    const g = el("g", { class: "lc-glyph", transform: "translate(6.5 0)" });
    g.append(path(d));
    if (cannons) g.append(el("circle", { class: "lc-sign solid", cx: 4.2, cy: 3.4, r: 1.5 }));
    return g;
}
// a fleet's best ship (mapdraw.js, bestShip): a hull under square sails — one for cogs, two for carracks, three for galleons, and
// three with a row of gun ports for men-of-war
function shipGlyph(best) {
    const masts = { cogs: [0], carracks: [-2.2, 2.2], galleons: [-3.4, 0, 3.4], menOfWar: [-3.4, 0, 3.4] }[best] ?? [0];
    const half = masts.length === 3 ? 1.3 : 1.8;                             // each sail's half width, narrower when there are three
    const sail = (m) => path(`M${m - half} -4.6Q${m} -3.8 ${m + half} -4.6V-0.6Q${m} 0.2 ${m - half} -0.6Z`, "lc-sign sail");
    const g = el("g", { class: "lc-glyph", transform: "translate(6.5 0)" });
    g.append(path("M-5 1.5H5L3.4 4.4H-3.4Z", "lc-sign solid"), ...masts.map((m) => path(`M${m} 1.5V-5.4`)), ...masts.map(sail));
    if (best === "menOfWar") g.append(path("M-3.6 3H3.6", "lc-sign ports"));
    return g;
}
// a boat under an army on a sea voyage, on the chip's left
function boatGlyph() {
    const g = el("g", { class: "lc-glyph", transform: "translate(-6 1)" });
    g.append(path("M-4 0H4L2.6 2.6H-2.6Z", "lc-sign solid"), path("M0 0V-4"));
    return g;
}
// what it is doing, only when out of the ordinary: a siege tower while besieging, a loop on patrol
function stateGlyph(state) {
    if (state === "siege") return [path("M-3 3.5V-2.5H-1.8V-3.8H-0.6V-2.5H0.6V-3.8H1.8V-2.5H3V3.5Z", "lc-sign solid")];
    if (state === "patrol") return [el("circle", { class: "lc-sign dashed", cx: 0, cy: 0, r: 2.8 })];
    return [];
}
// a chain, beside a port under blockade
const chainGlyph = () => [el("ellipse", { class: "lc-sign", cx: -1.6, cy: 0, rx: 2.2, ry: 1.4 }), el("ellipse", { class: "lc-sign", cx: 1.6, cy: 0, rx: 2.2, ry: 1.4 })];
// a marker's chip: its colour, its number, its signs, its state and its stack, the extras drawn again only when they change
function chip(g, m, w, signs, state) {                 // signs: a function making the signs, called only when they change
    // nothing written where nothing changed: a world map redraws some 600 markers a day, as many as 40 days a second
    const all = JSON.stringify([w, m.colour, m.label, m.arm ?? m.best, m.cannons, m.atSea, state, m.count, m.stack, m.mine, Boolean(m.enemy), m.selected, m.x.toFixed(1), m.y.toFixed(1)]);
    if (g.dataset.drawn === all) return;
    g.dataset.drawn = all;
    const [rect, text, extra] = g.children;
    rect.setAttribute("width", w);
    rect.setAttribute("fill", m.colour);
    text.setAttribute("x", 11 + (w - 11) / 2);
    text.textContent = m.label;
    const key = JSON.stringify([m.arm ?? m.best, m.cannons, m.atSea, state, m.count, w]);
    if (extra.dataset.key !== key) {
        extra.dataset.key = key;
        const badge = el("g", { class: "lc-badge", transform: `translate(${w + 5} 0)` });
        badge.append(...stateGlyph(state));
        const count = m.count ? [Object.assign(el("text", { class: "lc-stack", x: w + 1, y: -8 }), { textContent: `×${m.count}` })] : [];
        extra.replaceChildren(...signs(), badge, ...count);
    }
    if (m.stack) g.dataset.stack = m.stack; else delete g.dataset.stack;
    g.classList.toggle("mine", m.mine);
    g.classList.toggle("enemy", Boolean(m.enemy));
    g.classList.toggle("selected", m.selected);
    g.setAttribute("transform", `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`);
}

export async function createMapView(container, svgUrl, onPick, onCancel = () => {}) {
    container.innerHTML = await (await fetch(svgUrl)).text();
    const svg = container.querySelector("svg");
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    const [, , W, H] = svg.getAttribute("viewBox").split(" ").map(Number);
    // a map that wraps round (tools/map.js marks it): what is drawn is shown three times side by side — itself and a copy a map's width
    // to either side — and the view pans on past the sides without end (mirror.js, fitView). In two groups, each with its two copies: the
    // map itself, which changes only when a land changes hands, and the layers drawn over it (armies, fleets, sieges…), which change
    // every frame. A browser rebuilds the copies of a group whenever anything in it changes: were the armies in the map's group, the
    // whole world would be copied twice over many times a second, and the game would stutter (TODO.md #84)
    // Whether the copies are shown at all is the player's choice, kept in this browser (notices.js, WRAP_KEY): with them off the map ends
    // at its edges as any other does — only the picture; fleets and sea lanes cross the seam as ever. And a copy is drawn only while the
    // view reaches past the edge it lies beyond: anywhere but by the seam none is, and zooming and panning cost no more than on any map
    const wrapMap = svg.getAttribute("data-wrap") === "true";
    let wrap = wrapMap && loadWrap();
    let root = svg;
    const copyEls = [];
    if (wrapMap) {
        const world = el("g", { id: "lc-world" });
        for (const child of [...svg.childNodes]) if (!(child.nodeName === "style" || child.nodeName === "defs")) world.appendChild(child);
        root = el("g", { id: "lc-live" });
        const copies = (id) => [-W, W].map((dx) => { const copy = el("use", { href: `#${id}`, x: dx, y: 0 }); copy.setAttribute("class", "lc-copy"); copyEls.push([copy, dx]); return copy; });
        svg.append(world, ...copies("lc-world"), root, ...copies("lc-live"));
    }
    // the view is shaped like the box the map is shown in, so the box shows exactly the view, and kept on the map
    const aspect = () => { const r = svg.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r.width / r.height : W / H; };
    let view = { x: 0, y: 0, w: W };
    const setView = () => {
        view = fitView(view, W, H, aspect(), wrap);
        svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
        // the copy beyond the left edge only while the view reaches past it, the right one likewise (mirror.js, wrapCopies); with the
        // wrapped view off they are not on the page at all
        const need = wrapCopies(view, W, wrap);
        if (!wrap) for (const [copy] of copyEls) copy.remove();
        // back on: the map's copies, then the layers over it, then theirs — in that order, so the layers stay over the map
        else if (copyEls.some(([copy]) => !copy.isConnected)) svg.append(...copyEls.slice(0, 2).map(([c]) => c), root, ...copyEls.slice(2).map(([c]) => c));
        if (wrap) for (const [copy, dx] of copyEls) {
            const seen = dx < 0 ? need.left : need.right;
            if ((copy.getAttribute("display") !== "none") !== seen) copy.setAttribute("display", seen ? "inline" : "none");
        }
        svg.classList.toggle("zoomed", W / view.w >= NAMES_FROM);
    };

    const layer = (id) => { const g = el("g", { id }); root.appendChild(g); return g; };
    const labelLayer = layer("lc-labels");               // countries' codes where their land is now (mapdraw.js); the map's own are hidden
    svg.querySelector("#labels")?.setAttribute("display", "none");
    const premoveLayer = layer("lc-premoves");          // marches planned for a war to come (game.js, premoves)
    const richesLayer = layer("lc-riches");             // treasures and silver mines, a coin by the town (mirror.js, richesMarks)
    const tradePostLayer = layer("lc-tradeposts");      // trading posts, a flag by the port (mirror.js, tradePostMarks)
    const siegeLayer = layer("lc-sieges"), routeLayer = layer("lc-route"), postLayer = layer("lc-posts"), fleetLayer = layer("lc-fleets"), armyLayer = layer("lc-armies");
    const blockadeLayer = layer("lc-blockades"), battleLayer = layer("lc-battles");             // battle signs, over everything (mirror.js, addBattleSigns)
    const markers = new Map(), ships = new Map(), battles = new Map();      // army id -> <g>, fleet id -> <g>, battle sign id -> <g>
    let capitalKey = null, capitalsShown = [], richesKey = null, tradePostsKey = null, foundedKey = null, shownNames = new Map();                       // the settlement groups marked as capitals now

    // a subject's stripes: one pattern for each pair of colours and kind, made the first time it is needed. In map units, so
    // they zoom with the land: broad for a vassal, thin for a protectorate, at 45°; a union's, even bands of its members' colours
    // 5 units wide each, the other way, at −45°
    const defs = svg.querySelector("defs") ?? svg.insertBefore(el("defs"), svg.firstChild);
    const patterns = new Set();
    function paint(fill) {
        if (typeof fill === "string") return fill;
        const id = `lc-stripe-${fill.kind}-${fill.colour}-${fill.bands ?? fill.stripe}`.replace(/[^\w-]/g, "");
        if (!patterns.has(id) && fill.bands) {
            patterns.add(id);
            const period = 5 * fill.bands.length;
            const p = el("pattern", { id, patternUnits: "userSpaceOnUse", width: period, height: period, patternTransform: "rotate(-45)" });
            p.append(...fill.bands.map((colour, i) => el("rect", { x: 5 * i, width: 5, height: period, fill: colour })));
            defs.append(p);
        }
        if (!patterns.has(id)) {
            patterns.add(id);
            const period = 10, width = fill.kind === "vassal" ? 4.5 : 1.6;
            const p = el("pattern", { id, patternUnits: "userSpaceOnUse", width: period, height: period, patternTransform: "rotate(45)" });
            p.append(el("rect", { width: period, height: period, fill: fill.colour }), el("rect", { width, height: period, fill: fill.stripe }));
            defs.append(p);
        }
        return `url(#${id})`;
    }

    // ---------- pan and zoom ----------
    const toMap = (clientX, clientY) => {
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        return pt.matrixTransform(svg.getScreenCTM().inverse());
    };
    // zoom about a point; at the limit the step is what is left of it, so the map does not lurch sideways
    function zoomAt(factor, cx, cy) {
        const w = fitView({ ...view, w: view.w * factor }, W, H, aspect(), wrap).w, k = w / view.w;
        view = { x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k, w };
        setView();
    }
    window.addEventListener("resize", setView);
    // the box itself may change size without the window doing so — on a phone the map's box ends where the panel's sheet begins,
    // and the sheet is raised and lowered: the view is fitted to it again, so every edge of the map can still be reached
    if (typeof ResizeObserver === "function") new ResizeObserver(() => setView()).observe(container);
    setView();
    requestAnimationFrame(setView);                         // again once the page is laid out and the box has its size
    svg.addEventListener("wheel", (e) => {
        e.preventDefault();
        const p = toMap(e.clientX, e.clientY);
        zoomAt(e.deltaY > 0 ? 1.2 : 1 / 1.2, p.x, p.y);
    }, { passive: false });

    // one finger (or the mouse) drags the map, or taps; two pinch it. A finger moves more than a mouse in a tap: it may stray
    // 10 pixels before the tap is a drag, the mouse 5. Once two fingers have touched, nothing is picked until all are lifted.
    let drag = null, pinch = null, lastType = "mouse";
    const fingers = new Map();                              // pointer id -> where it is now
    const mid = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
    svg.addEventListener("pointerdown", (e) => {
        if (e.button === 2) return;                         // the right button picks nothing: it cancels (contextmenu)
        lastType = e.pointerType;
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (fingers.size === 2) {
            const m = mid();
            pinch = { from: m.d, anchor: toMap(m.x, m.y), view: { ...view } };
            drag = null;
            svg.classList.remove("dragging");
            return;
        }
        if (fingers.size > 2 || pinch) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: toMap(e.clientX, e.clientY), view: { ...view }, moved: false, target: e.target, slop: e.pointerType === "touch" ? 10 : 5 };
    });
    svg.addEventListener("pointermove", (e) => {
        if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && fingers.size >= 2) {
            const m = mid(), r = svg.getBoundingClientRect();
            view = pinchView(pinch.view, { from: pinch.from, to: m.d, anchor: pinch.anchor, at: { x: m.x - r.left, y: m.y - r.top }, width: r.width }, W, H, aspect(), wrap);
            setView();
            return;
        }
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < drag.slop) return;
        if (!drag.moved) { drag.moved = true; svg.setPointerCapture(e.pointerId); svg.classList.add("dragging"); }
        const scale = drag.view.w / svg.getBoundingClientRect().width;
        view = { x: drag.view.x - (e.clientX - drag.x) * scale, y: drag.view.y - (e.clientY - drag.y) * scale, w: drag.view.w };
        setView();
    });
    const lift = (e) => {
        fingers.delete(e.pointerId);
        if (pinch && fingers.size === 0) pinch = null;      // the pinch is over when every finger is up
    };
    svg.addEventListener("pointerup", (e) => {
        lift(e);
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag;
        drag = null;
        svg.classList.remove("dragging");
        if (!d.moved) onPick(pick(onOriginal(d.target, d.x, d.y), d.x, d.y));
    });
    svg.addEventListener("pointercancel", (e) => { lift(e); drag = null; svg.classList.remove("dragging"); });
    // a finger lifted off the map counts too, or a pinch could wait for it for ever
    for (const ev of ["pointerup", "pointercancel"]) window.addEventListener(ev, lift);
    // a right-click anywhere on the map: no browser menu, the selection is dropped. A long press on a touch screen opens no menu
    // either, but drops nothing: a finger held still before a slow drag would lose the selection (and the drag) otherwise.
    svg.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (lastType === "touch" || lastType === "pen") return;
        drag = null;
        svg.classList.remove("dragging");
        onCancel();
    });

    // a click on one of the copies of a map that wraps round: they cannot say what was hit, so for a moment the view is moved a map's
    // width — the same picture — to put the original under the pointer, and what is there is what was clicked
    function onOriginal(target, clientX, clientY) {
        if (!wrap) return target;
        const at = toMap(clientX, clientY);
        if (at.x >= 0 && at.x < W) return target;
        svg.setAttribute("viewBox", `${view.x + (at.x < 0 ? W : -W)} ${view.y} ${view.w} ${view.h}`);     // (for a moment: the same picture)
        const hit = document.elementFromPoint(clientX, clientY);
        svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
        return hit ?? target;
    }

    // what a click hit — the sea with the map's point, for the zone it is in (mirror.js, seaZoneAt)
    function pick(target, clientX, clientY) {
        const army = target.closest("[data-army]");
        if (army) return { kind: "army", id: Number(army.dataset.army), ...(army.dataset.stack ? { stack: army.dataset.stack } : {}) };
        const fleet = target.closest("[data-fleet]");
        if (fleet) return { kind: "fleet", id: Number(fleet.dataset.fleet), ...(fleet.dataset.stack ? { stack: fleet.dataset.stack } : {}) };
        const place = target.closest("[id^='settlement-'], [id^='pass-']");
        if (place) return { kind: "place", key: place.id.replace(/^(settlement|pass)-/, "") };
        const land = target.closest("[id^='land-']");
        if (land) return { kind: "land", key: land.id.replace(/^land-/, "") };
        const at = toMap(clientX, clientY);
        return { kind: "sea", x: wrap ? ((at.x % W) + W) % W : at.x, y: at.y };
    }

    return {
        // the copies of a map that wraps round shown or not (notices.js, WRAP_KEY): the view kept on the map when they are not
        setWrap(on) {
            wrap = wrapMap && on;
            setView();
        },
        zoom: (factor) => zoomAt(factor, view.x + view.w / 2, view.y + view.h / 2),

        // move the view by a share of its width (the arrow keys: a fifth), and show the whole map
        pan(dx, dy, share = 0.2) {
            view = { x: view.x + dx * view.w * share, y: view.y + dy * view.w * share, w: view.w };
            setView();
        },
        whole() {
            view = { x: 0, y: 0, w: W };
            setView();
        },

        // bring a point of the map to the middle of the view, at the same zoom (as near as the map's edges allow)
        centerOn(x, y) {
            view = { x: x - view.w / 2, y: y - view.h / 2, w: view.w };
            setView();
        },

        // dim every land not in `keep` (a Set of land keys), to show a part of the map — the Empire; null shows it all again
        markLands(keep) {
            for (const land of svg.querySelectorAll("#lands [id^='land-']")) land.classList.toggle("lc-dim", Boolean(keep) && !keep.has(land.id.slice(5)));
        },

        // every land in its owner's fill (mapdraw.js, landFill): a colour, a union's bands, or a subject's colour striped with its overlord's;
        // borders wherever two neighbouring lands have different owners — a colony site's hinterland among them, by its site's (tools/map.js, HPAIR)
        colourLands(ownerOf, fillOf) {
            for (const land of svg.querySelectorAll("#lands [id^='land-']")) land.style.fill = paint(fillOf(ownerOf(land.id.slice(5))));
            // a colony site's hinterland in its founder's fill once founded, else the waste it lies in (tools/map.js, hinterlands)
            for (const h of svg.querySelectorAll("#hinterlands [id^='hinter-']")) { const o = ownerOf(h.id.slice(7)); h.style.fill = o ? paint(fillOf(o)) : ""; }
            for (const edge of svg.querySelectorAll("#edges [id^='edge-']")) {
                const [a, b] = edge.id.slice(5).split("-");
                const border = ownerOf(a) !== ownerOf(b);
                edge.classList.toggle("border", border);
                edge.classList.toggle("province", !border);
            }
        },

        // armies: [{ id, x, y, colour, label, mine, enemy, selected, retreating }]; markers are kept by id and moved
        // armies: the markers of mapdraw.js (armyMarkers) — a chip in the owner's colour, the main arm's sign on its left, the men on it,
        // what it is doing on its right, "×3" over a stack
        setArmies(armies) {
            const keep = new Set();
            for (const a of armies) {
                keep.add(a.id);
                let g = markers.get(a.id);
                if (!g) {
                    g = el("g", { class: "lc-army", "data-army": a.id });
                    g.append(el("rect", { y: -7, height: 14, rx: 3 }), el("text", { y: 3.6 }), el("g", { class: "lc-extra" }));
                    armyLayer.appendChild(g);
                    markers.set(a.id, g);
                }
                chip(g, a, 14 + 6 * a.label.length, () => [armGlyph(a.arm, a.cannons), ...(a.atSea ? [boatGlyph()] : [])], a.state);
                g.classList.toggle("retreating", a.retreating);
            }
            for (const [id, g] of markers) if (!keep.has(id)) { g.remove(); markers.delete(id); }
        },

        // fleets: [{ id, x, y, colour, label, mine, enemy, selected, sailing }], drawn like armies, as ship chips
        setFleets(fleets) {
            const keep = new Set();
            for (const f of fleets) {
                keep.add(f.id);
                let g = ships.get(f.id);
                if (!g) {
                    g = el("g", { class: "lc-fleet", "data-fleet": f.id });
                    g.append(el("rect", { y: -7, height: 14, rx: 7 }), el("text", { y: 3.6 }), el("g", { class: "lc-extra" }));
                    fleetLayer.appendChild(g);
                    ships.set(f.id, g);
                }
                chip(g, f, 14 + 6 * f.label.length, () => [shipGlyph(f.best)], f.state);
                g.classList.toggle("sailing", f.sailing);
            }
            for (const [id, g] of ships) if (!keep.has(id)) { g.remove(); ships.delete(id); }
        },

        // the ports under blockade: a chain beside each (mapdraw.js, blockadeMarks)
        setBlockades(list) {
            blockadeLayer.replaceChildren(...list.map((b) => {
                const g = el("g", { class: "lc-blockaded", transform: `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})` });
                g.append(...chainGlyph());
                return g;
            }));
        },

        moveFleet(id, x, y) {
            const g = ships.get(id);
            if (g) { g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`); delete g.dataset.drawn; }      // (chip draws it whole next time)
        },

        // sharpshooter posts: [{ x, y, n, colour }] beside their pass
        setPosts(posts) {
            postLayer.replaceChildren(...posts.flatMap((p) => {
                const t = el("text", { class: "lc-post", x: p.x + 13, y: p.y + 5 });
                t.textContent = `◎${p.n}`;
                t.style.fill = p.colour;
                return [t];
            }));
        },

        // move one marker without redrawing it (between ticks)
        moveArmy(id, x, y) {
            const g = markers.get(id);
            if (g) { g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`); delete g.dataset.drawn; }      // (chip draws it whole next time)
        },

        // siege rings: [{ x, y, frac }], frac the share of the siege gone by
        setSieges(sieges) {
            siegeLayer.replaceChildren(...sieges.flatMap((s) => {
                const r = 15, c = 2 * Math.PI * r;
                return [
                    el("circle", { class: "lc-siege-track", cx: s.x, cy: s.y, r }),
                    el("circle", { class: "lc-siege", cx: s.x, cy: s.y, r, "stroke-dasharray": `${(c * s.frac).toFixed(1)} ${c.toFixed(1)}`, transform: `rotate(-90 ${s.x} ${s.y})` }),
                ];
            }));
        },

        // the treasures and silver mines: [{ id, x, y, kind, dim }] — a coin beside each town, gold or silver, dim when spent or not yet
        // open; drawn again only when they change
        setRiches(list) {
            const key = list.map((r) => `${r.id}${r.kind}${r.dim ? "-" : ""}`).join();
            if (key === richesKey) return;
            richesKey = key;
            richesLayer.replaceChildren(...list.map((r) => {
                const g = el("g", { class: `lc-rich ${r.kind}${r.dim ? " dim" : ""}`, transform: `translate(${(r.x + 9).toFixed(1)} ${(r.y - 9).toFixed(1)})` });
                g.append(el("circle", { r: 3.6 }), el("circle", { class: "lc-rich-inner", r: 1.6 }));
                return g;
            }));
        },

        // the colony sites founded: their markers no longer dashed (tools/map.js draws a site's as an empty place); [ids]
        setFounded(ids) {
            const key = ids.join();
            if (key === foundedKey) return;
            foundedKey = key;
            for (const id of ids) svg.querySelector(`#settlement-${id}`)?.classList.remove("site");
        },

        // the towns' names as their holders call them (SCENARIO.md, Names; the engine's settlementName): { id: name } for those not under
        // their 1440 name — a label is written again only when its name changes
        setNames(names) {
            for (const id of new Set([...shownNames.keys(), ...Object.keys(names)])) {
                const name = names[id] ?? null;
                if ((shownNames.get(id) ?? null) === name) continue;
                const label = svg.querySelector(`#settlement-${id} text.name`);
                if (!label) continue;
                if (!label.dataset.own) label.dataset.own = label.textContent;
                label.textContent = name ?? label.dataset.own;
                if (name) shownNames.set(id, name); else shownNames.delete(id);
            }
        },

        // the trading posts: [{ id, x, y, owner, open }] — a small flag in the owner's colour above the port, dim while closed; drawn again
        // only when they change
        setTradePosts(list, colourOf) {
            const key = list.map((p) => `${p.id}${p.owner}${p.n}${p.open ? "" : "-"}${colourOf(p.owner)}`).join();
            if (key === tradePostsKey) return;
            tradePostsKey = key;
            tradePostLayer.replaceChildren(...list.map((p) => {
                const g = el("g", { class: `lc-tradepost${p.open ? "" : " dim"}`, transform: `translate(${(p.x - 10 + 4 * (p.n ?? 0)).toFixed(1)} ${(p.y - 14).toFixed(1)})` });
                const flag = el("path", { class: "lc-tradepost-flag", d: "M0 0 L0 9 M0 0 L6 2 L0 4" });
                flag.style.fill = colourOf(p.owner);
                g.append(flag);
                return g;
            }));
        },

        // the capitals: [{ id, mine }] — each one's marker with a gold border (game.css; "mine" is there to style the player's own);
        // the classes are changed only when the capitals do
        setCapitals(list) {
            const key = list.map((c) => `${c.id}${c.mine ? "*" : ""}`).join();
            if (key === capitalKey) return;
            capitalKey = key;
            for (const g of capitalsShown) g.classList.remove("capital", "mine");
            capitalsShown = list.flatMap((c) => {
                const g = svg.querySelector(`#settlement-${c.id}`);
                if (!g) return [];
                g.classList.add("capital");
                if (c.mine) g.classList.add("mine");
                return [g];
            });
        },

        // the countries' codes: [{ code, x, y, size }]
        setLabels(labels) {
            labelLayer.replaceChildren(...labels.map((l) => {
                const t = el("text", { class: `label${l.size < 15 ? " small" : ""}`, x: l.x, y: l.y });
                t.textContent = l.text ?? l.code;
                return t;
            }));
        },

        // the marches planned for a war to come: a dashed red line each
        setPremoves(lines) {
            premoveLayer.replaceChildren(...lines.map((points) => el("polyline", { class: "lc-premove", points: points.map((p) => p.join(",")).join(" ") })));
        },

        // battle signs: [{ id, x, y, size, colour, mine }] (mirror.js, addBattleSigns) — each made when it first comes, so its pop and
        // fade (game.css) run from then; one no longer in the list is taken away. The player's own at full size, the rest smaller and faded
        setBattles(signs) {
            const keep = new Set();
            for (const b of signs) {
                keep.add(b.id);
                let g = battles.get(b.id);
                if (!g) {
                    g = el("g");
                    const sign = el("g", { class: "lc-battle-sign" });
                    sign.style.animationDuration = `${BATTLE_MS}ms`;              // as long as the sign is up
                    sign.append(el("circle", { class: "lc-battle-ring", r: 11 }), battleGlyph());
                    g.append(sign);
                    battleLayer.append(g);
                    battles.set(b.id, g);
                }
                const scale = [0.85, 1.1, 1.4][b.size - 1] * (b.mine ? 1 : 0.75);
                g.setAttribute("transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${scale})`);
                g.setAttribute("class", `lc-battle${b.mine ? " mine" : ""}`);
                g.querySelector(".lc-battle-ring").style.stroke = b.colour;
            }
            for (const [id, g] of battles) if (!keep.has(id)) { g.remove(); battles.delete(id); }
        },

        // a planned route as a dashed line, or none
        setRoute(points) {
            routeLayer.replaceChildren(...(points ? [el("polyline", { class: "lc-route", points: points.map((p) => p.join(",")).join(" ") })] : []));
        },
    };
}
