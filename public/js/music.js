// The game's music (design.md, "Music"): calm pieces while the player's country is at peace, the fiercest parts of warlike ones while it is at war. Off
// until turned on, behind the game's ⚙ or on the Customize page; the choice is kept in the browser by notices.js. The recordings are
// in public/music/, free ones, credited wherever the choice is shown and in CREDITS.md there.
//
// Each mood has a player of its own, which stops where it was when the mood changes and goes on from there when it comes back: a
// year is half a minute, and wars would otherwise start the same piece again and again. The one mood fades out before the other
// fades in. The browser's parts (an audio element, the timer) are handed in, so that all of it is tested in Node.
import { saveMusic } from "./notices.js";

const HARRISON = { by: "John Harrison (violin) and the Wichita State University Chamber Players, conducted by Robert Turizziani",
    licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/" };
const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const PUBLIC = { licence: "public domain", licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/" };

// the war pieces are cut to their loudest minutes: a war may be over before the whole piece had built up
export const TRACKS = [
    { mood: "peace", file: "vivaldi-spring-i.m4a", title: "Vivaldi: Spring, 1st movement", ...HARRISON, source: `${COMMONS}Vivaldi_-_Four_Seasons_1_Spring_mvt_1_Allegro_-_John_Harrison_violin.oga` },
    { mood: "peace", file: "vivaldi-spring-ii.m4a", title: "Vivaldi: Spring, 2nd movement", ...HARRISON, source: `${COMMONS}Vivaldi_-_Four_Seasons_1_Spring_mvt_2_Largo_-_John_Harrison_violin.oga` },
    { mood: "peace", file: "vivaldi-autumn-iii.m4a", title: "Vivaldi: Autumn, 3rd movement", ...HARRISON, source: `${COMMONS}Vivaldi_-_Four_Seasons_3_Autumn_mvt_3_Allegro_-_John_Harrison_violin.oga` },
    { mood: "war", file: "holst-mars.m4a", title: "Holst: Mars, the Bringer of War", by: "Skidmore College Orchestra, from Musopen", licence: "free with attribution",
        licenceUrl: `${COMMONS}Gustav_Holst_-_the_planets,_op._32_-_i._mars,_the_bringer_of_war.ogg`, source: `${COMMONS}Gustav_Holst_-_the_planets,_op._32_-_i._mars,_the_bringer_of_war.ogg` },
    { mood: "war", file: "grieg-mountain-king.m4a", title: "Grieg: In the Hall of the Mountain King", by: "Musopen Symphony", ...PUBLIC,
        source: `${COMMONS}Grieg_-_Peer_Gynt_Suite_No._1,_Op._46_-_IV._In_the_Hall_of_the_Mountain_King_(Musopen_Symphony).flac` },
    { mood: "war", file: "dvorak-new-world-4.m4a", title: "Dvořák: New World Symphony, finale", by: "from Musopen", ...PUBLIC,
        source: `${COMMONS}Antonin_Dvorak_-_symphony_no._9_in_e_minor_'from_the_new_world',_op._95_-_iv._allegro_con_fuoco.ogg` },
    { mood: "war", file: "tchaikovsky-sixth-3.m4a", title: "Tchaikovsky: 6th Symphony, march", by: "Musopen Symphony", licence: "CC0", licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        source: `${COMMONS}Tchaikovsky,_Symphony_No._6_in_B_minor,_Op._74,_'Pathetique'_-_III._Allegro_molto_vivace.ogg` },
];

export const FADE_MS = 1500;          // a mood fading out, and then the other in
export const PEACE_MS = 20_000;       // peace must last this long before the war music gives way: one war often follows another
const STEP_MS = 50;

// what the player's country calls for; a watcher, who has none, hears the calm pieces
export const moodOf = (state, me) => (me && state.wars.some((w) => w.split("|").includes(me)) ? "war" : "peace");

// the slider's 0–100 as an audio element's volume
export const loudness = (volume) => volume / 100;

function shuffled(list, random) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

// `settings`: { on, volume }; `playing(track or null)` is told what is heard. What it returns: `mood(m)` as often as one likes,
// `set(settings)`, `hide(hidden)` with the page, and `gesture()` at a click or key, for a browser that allows no sound before one.
export function createMusic({ settings, audio = () => new Audio(), random = Math.random, playing = () => {}, timers = globalThis }) {
    let { on, volume } = settings;
    let now = null, hidden = false, blocked = false, stepping = null, peaceTimer = null, told = null;
    const decks = {};
    for (const mood of ["peace", "war"]) {
        const deck = { el: null, gain: 0, failed: 0, at: 0, tracks: shuffled(TRACKS.filter((t) => t.mood === mood), random) };
        decks[mood] = deck;
    }
    const others = () => Object.entries(decks).filter(([m]) => m !== now).map(([, d]) => d);
    const wanted = () => on && !hidden && !blocked && now !== null;

    function tell() {
        const deck = now && decks[now];
        const track = wanted() && deck.el && !deck.el.paused ? deck.tracks[deck.at] : null;
        if (track !== told) playing(told = track);
    }
    function load(deck) {
        if (!deck.el) {
            deck.el = audio();
            deck.el.addEventListener("ended", () => { deck.failed = 0; next(deck); });
            // a piece that cannot be fetched or played is passed over; once all of them failed in a row, silence
            deck.el.addEventListener("error", () => { if (++deck.failed < deck.tracks.length) next(deck); else tell(); });
        }
        deck.el.src = `/music/${deck.tracks[deck.at].file}`;
    }
    function next(deck) {
        deck.at = (deck.at + 1) % deck.tracks.length;
        load(deck);
        if (wanted() && deck === decks[now]) play(deck);
    }
    function play(deck) {
        if (!deck.el) load(deck);
        deck.el.volume = deck.gain * loudness(volume);
        // no sound before a click: wait for one (gesture). Any other refusal is a pause overtaking the start, or the "error" above
        Promise.resolve(deck.el.play()).then(tell, (e) => { if (e?.name === "NotAllowedError") { blocked = true; silence(); } else tell(); });
    }
    function halt() {
        timers.clearInterval(stepping);
        stepping = null;
    }
    function run() { if (stepping === null) { stepping = timers.setInterval(step, STEP_MS); step(); } }
    function step() {
        const change = STEP_MS / FADE_MS;
        const loud = others().filter((d) => d.gain > 0);
        for (const d of loud) {
            d.gain = Math.max(0, d.gain - change);
            d.el.volume = d.gain * loudness(volume);
            if (d.gain === 0) d.el.pause();
        }
        if (loud.length) return tell();
        const deck = decks[now];
        if (!wanted() || deck.failed >= deck.tracks.length) return halt();
        if (!deck.el || (deck.gain === 0 && deck.el.paused)) play(deck);
        deck.gain = Math.min(1, deck.gain + change);
        deck.el.volume = deck.gain * loudness(volume);
        if (deck.gain === 1) halt();
    }
    // turned off, or the page out of sight: silent at once (a hidden page's timers are too slow to fade by)
    function silence() {
        halt();
        for (const d of Object.values(decks)) { d.gain = 0; d.el?.pause(); }
        tell();
    }
    const resume = () => { if (wanted()) run(); else silence(); };
    function change(m) {
        timers.clearTimeout(peaceTimer);
        peaceTimer = null;
        now = m;
        decks[m].failed = 0;
        if (wanted()) run();
    }
    return {
        mood(m) {
            if (m === now) { timers.clearTimeout(peaceTimer); peaceTimer = null; return; }
            if (now !== "war") change(m);
            else peaceTimer ??= timers.setTimeout(() => change(m), PEACE_MS);
        },
        set(s) {
            const was = on;
            ({ on, volume } = s);
            if (on !== was) { for (const d of Object.values(decks)) d.failed = 0; return resume(); }
            for (const d of Object.values(decks)) if (d.el) d.el.volume = d.gain * loudness(volume);
        },
        hide(h) { hidden = h; resume(); },
        gesture() { if (blocked) { blocked = false; resume(); } },
    };
}

// the choice, for the game's ⚙ and the Customize page: on or off, how loud, and whose recordings they are. Each change is saved at
// once, `changed(settings)` told
export function musicChoice(make, settings, changed = () => {}) {
    const box = make("input", { type: "checkbox", checked: settings.on ? "checked" : undefined });
    const slider = make("input", { type: "range", min: "0", max: "100", step: "5", value: String(settings.volume), "aria-label": "How loud the music is" });
    const save = () => { const s = { on: box.checked, volume: Number(slider.value) }; saveMusic(s); changed(s); };
    box.addEventListener("change", save);
    slider.addEventListener("input", save);
    return make("div", { class: "notice-kinds" },
        make("label", { class: "notice-kind" }, box, make("span", {}, make("b", {}, "Music"), make("small", {}, "calm while your country is at peace, fierce while it is at war"))),
        make("label", { class: "music-volume" }, "Volume", slider),
        make("details", { class: "music-credits" }, make("summary", {}, "The recordings"),
            make("ul", {}, ...TRACKS.map((t) => make("li", {}, make("a", { href: t.source, target: "_blank", rel: "noopener" }, t.title), ` — ${t.by}, `,
                make("a", { href: t.licenceUrl, target: "_blank", rel: "noopener" }, t.licence)))),
            make("p", {}, "Re-encoded and made louder; the war pieces are excerpts.")));
}
