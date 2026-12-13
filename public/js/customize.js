// Customize (a section of the shell, shell.js): the colours, dark or light — theme.js's choice, which keeps it in the browser
// and applies it on every page — what a click with an army does and which notices pop up in the game (notices.js), kept in the
// browser too; and the flair by one's name (TODO.md #107), kept with the account on the server. This page only shows the choices
// and changes them.
import { requireUser } from "./auth.js";
import { mountShell } from "./shell.js";
import { loadMarch, loadNotices, loadWrap, marchChoice, noticeChecklist, resetNotices, wrapChoice } from "./notices.js";

const $ = (id) => document.getElementById(id);
const me = await requireUser();
mountShell(me);

const scheme = globalThis.lorconquestScheme;
const radios = [...$("schemes").querySelectorAll("input[name=scheme]")];
const show = () => { for (const r of radios) r.checked = r.value === scheme.current; };
for (const r of radios) r.addEventListener("change", () => { if (r.checked) scheme.choose(r.value); });
window.addEventListener("storage", show);                 // chosen in another tab
show();

const make = (tag, props = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (k === "class") e.className = v;
        else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
        else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);
    }
    e.append(...children);
    return e;
};
const drawNotices = () => $("notice-list").replaceChildren(noticeChecklist(make, loadNotices()));
const drawMarch = () => $("march-choice").replaceChildren(marchChoice(make, loadMarch()));
const drawWrap = () => $("wrap-choice").replaceChildren(wrapChoice(make, loadWrap()));
drawWrap();
window.addEventListener("storage", (e) => { if (e.key === null || e.key === "lorconquest.wrap") drawWrap(); });
drawMarch();
window.addEventListener("storage", (e) => { if (e.key === null || e.key === "lorconquest.march") drawMarch(); });
$("notice-reset").addEventListener("click", () => { resetNotices(); drawNotices(); });
window.addEventListener("storage", (e) => { if (e.key === null || e.key === "lorconquest.notices") drawNotices(); });
drawNotices();

// the flair: none, or the icon of an achievement one has earned (src/achievements/routes.js) — one choice for each icon, the first
// achievement that has it naming it
const [list, flairs] = await Promise.all([fetch("/api/achievements").then((r) => r.json()), fetch("/api/achievements/flairs").then((r) => r.json())]);
let flair = flairs[me.username] ?? null;
const earned = [...new Map(list.groups.flatMap((g) => g.items).filter((a) => a.tier > 0).map((a) => [a.icon, a])).values()];
async function pickFlair(key) {
    const r = await fetch("/api/achievements/flair", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
    const body = await r.json().catch(() => ({}));
    if (r.ok) flair = body.flair;
    $("flair-note").textContent = r.ok ? (flair ? `${me.username} ${flair} — from your next page.` : "No flair.") : (body.error ?? "Not saved.");
    drawFlair();
}
function drawFlair() {
    const choice = (label, key, on, title) => make("label", { class: "choice", title }, make("input", { type: "radio", name: "flair", checked: on, onchange: () => pickFlair(key) }), label);
    $("flair-choice").replaceChildren(choice("None", null, !flair, "no flair"), ...earned.map((a) => choice(a.icon, a.key, flair === a.icon, a.name)));
    if (!earned.length) $("flair-note").textContent = "Earn an achievement to choose its icon.";
}
drawFlair();
