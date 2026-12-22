// Leading your own peasants' revolt (RULES.md §11, Leading a revolt; TODO.md #54): a person whose peasants might rise this year — the
// chance of an uprising above nothing — may stage the revolt and lead it. The peasants rise as the year's roll would raise them (events.js,
// uprising), and the person's seat passes to their band: the country they left is the computer's from then on (state.js, handOver).
// A person's band takes their orders, its armies' alone (command-util.js, REBEL_ORDERS), and no longer marches by itself (events.js,
// rebelOrders); it recruits, rises as a state and is crushed as any rebels are — crushed, the person is out of the game. Leading what
// a scenario's event makes, a new state or a rising's rebels, is history.js's (leadEvent).
import { ownedBy } from "./economy.js";
import { unrestNow, uprising } from "./events.js";
import { handOver, isRebel } from "./state.js";

// why `code` may not stage its peasants' revolt now, or null
export function leadUprisingError(game, code) {
    const st = game.state;
    if (!st.humans.includes(code)) return "only a person leads a revolt";
    if (isRebel(st, code)) return "you lead the peasants already";
    if (st.memory.unions?.includes(code)) return "a union's rulers cannot leave it for its peasants";
    if (!ownedBy(st, code).length) return "you hold no land for peasants to rise in";
    if (unrestNow(game, code) <= 0) return "your peasants are content — the chance of an uprising is 0%: a higher tax, a harsher law or unrest of faith would stir them";
    return null;
}

// the peasants rise as the year's roll would raise them — joining a band of theirs already up — and the person leads the band
export function leadUprising(game, code, events) {
    const st = game.state, from = events.length;
    uprising(game, code, events);
    const band = events.slice(from).find((e) => e.type === "uprising" && e.country === code)?.rebels;
    if (band && st.countries[band]) handOver(st, code, band, events);
}
