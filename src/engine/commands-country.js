// The commands of running a country (design.md §3; RULES.md §2-§4, §8, §9): tax, research, laws, the bank and
// loans, the shop, raising and equipping forces, special coring and the Reformation. Each handler is given the game and the
// command, whose `country` is the one giving it, and answers { ok, events } or { ok: false, error }.
//
//   setTax { tax }  setSlider { slider }  setLaw { law }  research { tech }  setCapital { settlement }
//   deposit { amount }  withdraw { amount }  borrow { chunks }  repay { chunks }  defaultOnLoans {}
//   buyBuilding { building, settlement }  buyWeapons { weapon, lots }  buyPeople { lots }
//   buySharpshooters { pass, lots }  buyShips { kind, port, lots }
//   raise { settlement, kind: "soldiers", lots | hundreds, weapon }  hireMercenaries { settlement, lots }
//   equip { army, from, to, n }  equipCannons { army, n }  (n < 0 returns them)  disband { army, men, cannons, crew }
//   dismissMercenaries { army, n }  proclaim { region }  adoptReformation {}  adoptCommerce {}  foundColony { settlement }  settleDown {}  relief { event }  sendMission { settlement }  inquisition { settlement }
//   renameSettlement { settlement, name }   renameCountry { name }
import { CREW_PER_CANNON, WEAPONS, menOf, takeMen } from "./army.js";
import { YEAR_DAYS, dayOf, longDate } from "./calendar.js";
import { afford, done, money, ownArmy, positive, refuse, whole } from "./command-util.js";
import { BUILDINGS, BUILDING_PRICE, CANNON_PRICE, DEFAULT_BAN_DAYS, LAWS, LOAN_CHUNK, lawChangeDay, MAX_LIBRARIES, MAX_UNIVERSITIES, MERCENARY_DAYS,
    MERCENARY_PRICE, PEOPLE_PRICE, SHARPSHOOTER_PRICE, SHARPSHOOTERS_PER_PASS, SHIPS, SHIP_PRICE, TECHS, TRAIN_CAPITAL_DAYS,
    TRAIN_OTHER_DAYS, WEAPON_PRICE } from "./costs.js";
import { armyCapOf, armySoldiersOf, desert, economyOf, hireRoom, peopleCeiling, peopleRoom, mercenariesOf, mercenaryCapOf, ownedBy, techCost, trainingRoom, unlockTech } from "./economy.js";
import { capitalsOf, newFleet, isCore, ownerOf } from "./state.js";
import { isHeir, proclaimCheck } from "./regions.js";
import { lackedArms, learnableArms } from "./arms.js";
import { coringDays, reformationError } from "./religion.js";
import { commerceError, lawAllowed } from "./commerce.js";
import { colonyError, foundColony } from "./colony.js";
import { settleDown, settleError } from "./nomads.js";
import { buyRelief, leadEvent, leadEventError, reliefError } from "./history.js";
import { leadUprising, leadUprisingError } from "./lead.js";
import { inquisition, inquisitionError, missionError, sendMission } from "./missions.js";
import { settlementName, townNameError } from "./text.js";
import { gunClosed, librariesByShare, needsMet, techFrom, techsIn } from "./research.js";

const mine = (game, cmd) => game.state.countries[cmd.country];
const near = (x, step) => Math.abs(x / step - Math.round(x / step)) < 1e-9;

// the settlement a command names, if it is the country's own
function ownSettlement(game, cmd, id = cmd.settlement) {
    const s = game.state.settlements[id];
    return s && s.owner === cmd.country ? { s } : { error: `${id} is not ${cmd.country}'s settlement` };
}

// the weapons of one kind bought in lots: swords to muskets by the thousand, cannons by the hundred
const LOT = (weapon) => (weapon === "cannons" ? 100 : 1000);
const PRICE = (weapon) => (weapon === "cannons" ? CANNON_PRICE : WEAPON_PRICE[weapon]);
const unlocked = (c, tech) => c.techs.includes(tech);
// the men who become a cannon's crew, the least use in battle first
// a people without steel (RULES.md §2, Loans; §5, Arms): no Genoese or Fugger has reached it yet
const NO_BANKERS = "no banker lends to, or keeps money for, a people without steel: learn it first";
const CREW_FROM = ["unarmed", "stone", "swords", "pikes", "handCannons", "cavalry", "arquebuses", "muskets"];

export const countryCommands = {
    setTax(game, cmd) {
        const t = cmd.tax;
        if (typeof t !== "number" || t < 2 || t > 3 || !near(t, 0.1)) return refuse("the tax is from 2 to 3 in steps of 0.1");
        mine(game, cmd).tax = Math.round(t * 10) / 10;
        return done();
    },

    setSlider(game, cmd) {
        const v = cmd.slider;
        if (!Number.isInteger(v) || v < 0 || v > 100 || v % 10) return refuse("the research slider is from 0% to 100% in steps of 10%");
        mine(game, cmd).slider = v;
        return done();
    },

    setLaw(game, cmd) {
        const c = mine(game, cmd), st = game.state;
        if (!Object.hasOwn(LAWS, cmd.law)) return refuse(`no law ${cmd.law}`);
        if (c.law === cmd.law) return refuse(`${LAWS[c.law].name} is already the law`);
        if (!lawAllowed(c, cmd.law)) return refuse("the Feudal levy is gone under a commercial economy");
        // up after 5 years, down after 1 (RULES.md §9)
        if (st.day < lawChangeDay(c, cmd.law)) return refuse(`the law cannot change to ${LAWS[cmd.law].name} until ${longDate(lawChangeDay(c, cmd.law))}`);
        c.law = cmd.law;
        c.lawDay = st.day;
        return done([{ type: "law", day: st.day, country: c.code, law: cmd.law }]);
    },

    research(game, cmd) {
        const c = mine(game, cmd), tech = cmd.tech, lacked = lackedArms(game.state, c.code);
        // a people without the arms of the rest learns them from a country that has it — first, if it has no steel (RULES.md §5, Arms)
        if (lacked.includes(tech)) {
            if (!learnableArms(game, c.code).includes(tech)) return refuse(`${tech} is learnt from those who have it: border one by land`);
            c.target = tech;
            const events = [];
            unlockTech(game, c.code, events);
            return done(events);
        }
        if (!Object.hasOwn(techsIn(game), tech)) return refuse(`no tech ${tech}${Object.hasOwn(TECHS, tech) ? " on this map" : ""}`);
        if (lacked.includes("steel")) return refuse(`first learn what the others fight with: ${lacked.join(", ")}`);
        if (unlocked(c, tech)) return refuse(`${tech} is already unlocked`);
        if (!needsMet(c.techs, tech)) return refuse(`${tech} needs ${TECHS[tech].needs} first`);
        const closed = gunClosed(game, c.code, tech);
        if (closed) return refuse(closed);
        const from = techFrom(game, tech);
        if (from && game.state.day < dayOf(from)) return refuse(`${tech} may be researched from ${from}`);
        c.target = tech;
        const events = [];
        unlockTech(game, c.code, events);
        return done(events);
    },

    // the Reformation adopted (RULES.md §2, Religion): from 1517, by a Catholic or Hussite country. It becomes Protestant, and so do
    // the people of its core land of its old faith; the church lands bring a year of its settlement money; 5 years of unrest follow
    adoptReformation(game, cmd) {
        const st = game.state, c = mine(game, cmd);
        const why = reformationError(game, c.code);
        if (why) return refuse(why);
        const old = c.religion, money = economyOf(game, c.code).settlementMoney;
        let n = 0;
        for (const s of ownedBy(st, c.code)) if (s.cores.includes(c.code) && s.faith === old) { s.faith = "protestant"; n++; }
        Object.assign(c, { religion: "protestant", reformed: st.day });
        c.treasury += money;
        return done([{ type: "reformation", day: st.day, country: c.code, settlements: n, money }]);
    },

    // a colony founded at an empty site (RULES.md §2, Colonies; colony.js)
    foundColony(game, cmd) {
        const why = colonyError(game, cmd.country, Number(cmd.settlement));
        if (why) return refuse(why);
        const events = [];
        foundColony(game, cmd.country, Number(cmd.settlement), events);
        return done(events);
    },

    // a scenario event put off (RULES.md §11, History; history.js): relief bought — 10 years more, at a price
    relief(game, cmd) {
        const c = mine(game, cmd), why = reliefError(game, c.code, cmd.event);
        if (why) return refuse(why);
        const events = [];
        buyRelief(game, c.code, cmd.event, events);
        return done(events);
    },

    // a revolt staged and led (RULES.md §11, Leading a revolt; lead.js): the person's seat passes to their peasants' band
    leadUprising(game, cmd) {
        const c = mine(game, cmd), why = leadUprisingError(game, c.code);
        if (why) return refuse(why);
        const events = [];
        leadUprising(game, c.code, events);
        return done(events);
    },

    // what a person's peasants rise as when they hold out (RULES.md §11, Leading a revolt; events.js, riseAsState): a Peasant Republic
    // like any (`world` false, as they begin), or the Peasant Republic of the World — at war with every country for good
    riseAs(game, cmd) {
        const c = mine(game, cmd);
        if (!c.rebel || !game.state.humans.includes(c.code)) return refuse("only peasants a person leads choose what they rise as");
        if (typeof cmd.world !== "boolean") return refuse("say whether they rise as the Peasant Republic of the World (world: true or false)");
        if (cmd.world) c.riseWorld = true;
        else delete c.riseWorld;
        return done();
    },

    // what an event of one's country makes, led (history.js, leadEvent): staged now once its year has come, else when it comes; for a
    // split, `group` — which of its countries; `cancel`, no longer signed up
    leadEvent(game, cmd) {
        const c = mine(game, cmd);
        if (cmd.cancel) {
            if (game.state.history?.[cmd.event]?.leader !== c.code) return refuse("you are not set to lead it");
            leadEvent(game, c.code, cmd.event, null, [], true);
            return done();
        }
        const why = leadEventError(game, c.code, cmd.event, cmd.group);
        if (why) return refuse(why);
        const events = [];
        leadEvent(game, c.code, cmd.event, cmd.group, events);
        return done(events);
    },

    // missionaries sent to a town of one's own of another faith (RULES.md §2, Converting; missions.js): paid now, decided in 5 years
    sendMission(game, cmd) {
        const c = mine(game, cmd), why = missionError(game, c.code, Number(cmd.settlement));
        if (why) return refuse(why);
        const events = [];
        sendMission(game, c.code, Number(cmd.settlement), events);
        return done(events);
    },

    // the Inquisition in a town of one's own of another faith (RULES.md §2, Converting; missions.js): at once, at a price in people
    inquisition(game, cmd) {
        const c = mine(game, cmd), why = inquisitionError(game, c.code, Number(cmd.settlement));
        if (why) return refuse(why);
        const events = [];
        inquisition(game, c.code, Number(cmd.settlement), events);
        return done(events);
    },

    // a town of one's own given a name of one's choosing (RULES.md §2, Names), kept while one holds it: once a year a town
    renameSettlement(game, cmd) {
        const c = mine(game, cmd), st = game.state, s = st.settlements[cmd.settlement];
        if (!s || s.owner !== c.code) return refuse("you may rename a town of your own");
        const why = townNameError(cmd.name);
        if (why) return refuse(why);
        if (s.named?.by === c.code && st.day - s.named.day < YEAR_DAYS) return refuse("a town may be renamed once a year");
        const from = settlementName(game.map, st, s.id);
        if (from === cmd.name) return refuse(`it is called ${from} already`);
        s.named = { by: c.code, name: cmd.name, day: st.day };
        return done([{ type: "renamed", day: st.day, country: c.code, settlement: s.id, from, name: cmd.name }]);
    },

    // one's country given a name of one's choosing (RULES.md §2, Names; TODO.md #106): the name only — its code, its map label and its
    // rules unchanged — once a year, never another country's; a new state proclaimed later names it as it would anyone
    renameCountry(game, cmd) {
        const c = mine(game, cmd), st = game.state;
        const why = townNameError(cmd.name);
        if (why) return refuse(why);
        if (c.named != null && st.day - c.named < YEAR_DAYS) return refuse("a country may be renamed once a year");
        if (c.name === cmd.name) return refuse(`it is called ${c.name} already`);
        const taken = Object.values(st.countries).find((o) => o.code !== c.code && o.name.toLowerCase() === cmd.name.toLowerCase());
        if (taken) return refuse(`${taken.name} is another country's name`);
        const from = c.name;
        c.name = cmd.name;
        c.named = st.day;
        return done([{ type: "countryRenamed", day: st.day, country: c.code, from, name: cmd.name }]);
    },

    // a nomad people settles down (RULES.md §2, Nomads; nomads.js): for good
    settleDown(game, cmd) {
        const c = mine(game, cmd), why = settleError(game, c.code);
        if (why) return refuse(why);
        const events = [];
        settleDown(game, c.code, events);
        return done(events);
    },

    // a commercial economy adopted (RULES.md §2; commerce.js): for good; a country under the Feudal levy goes over to a Standing army
    // at once, whatever its last change of law
    adoptCommerce(game, cmd) {
        const st = game.state, c = mine(game, cmd);
        const why = commerceError(game, c.code);
        if (why) return refuse(why);
        c.commerce = st.day;
        const events = [{ type: "commerce", day: st.day, country: c.code }];
        if (!lawAllowed(c, c.law ?? "feudal")) {
            Object.assign(c, { law: "standing", lawDay: st.day });
            events.push({ type: "law", day: st.day, country: c.code, law: "standing" });
        }
        return done(events);
    },

    // a capital lost is replaced (RULES.md §2): the first one, then, in a union, each joined country's in turn — never by
    // another of its capitals, and a city if it holds one that is not a capital already
    setCapital(game, cmd) {
        const st = game.state, c = mine(game, cmd), held = capitalsOf(st, c.code);
        const first = held.includes(c.capital), seat = first ? (c.seats ?? []).find((x) => !held.includes(x.at)) : null;
        if (first && !seat) return refuse(c.seats?.length ? "your capitals still stand" : "your capital still stands");
        const { s, error } = ownSettlement(game, cmd);
        if (error) return refuse(error);
        if (held.includes(s.id)) return refuse(`${cmd.settlement} is one of your capitals already`);
        const cities = ownedBy(st, c.code).filter((x) => !held.includes(x.id) && game.map.scenario.settlements.find((y) => y.id === x.id).type === "city");
        if (cities.length && !cities.includes(s)) return refuse("name a city as the capital: you own one");
        if (seat) seat.at = s.id;
        else c.capital = s.id;
        return done([{ type: "capital", day: st.day, country: c.code, settlement: s.id }]);
    },

    deposit(game, cmd) {
        const c = mine(game, cmd), a = cmd.amount;
        if (lackedArms(game.state, c.code).includes("steel")) return refuse(NO_BANKERS);
        if (typeof a !== "number" || !(a > 0) || !Number.isFinite(a)) return refuse("deposit a positive amount");
        const why = afford(c, a);
        if (why) return refuse(why);
        c.treasury -= a;
        c.bank += a;
        return done();
    },

    withdraw(game, cmd) {
        const c = mine(game, cmd), a = cmd.amount;
        if (typeof a !== "number" || !(a > 0) || !Number.isFinite(a)) return refuse("withdraw a positive amount");
        if (a > c.bank) return refuse(`the bank holds ${money(c.bank)}`);
        c.bank -= a;
        c.treasury += a;
        return done();
    },

    borrow(game, cmd) {
        const c = mine(game, cmd), st = game.state;
        if (!positive(cmd.chunks)) return refuse("borrow a whole number of chunks of 0.05M");
        if (st.day < c.noBorrowUntil) return refuse(`no banker will lend to you until ${longDate(c.noBorrowUntil)}`);
        if (lackedArms(st, c.code).includes("steel")) return refuse(NO_BANKERS);
        const e = economyOf(game, c.code), amount = cmd.chunks * LOAN_CHUNK;
        if (c.loans + amount > e.loanLimit) return refuse(`loans may total 2 years of settlement money: ${money(e.loanLimit)}; you owe ${money(c.loans)}`);
        c.loans += amount;
        c.treasury += amount;
        return done();
    },

    repay(game, cmd) {
        const c = mine(game, cmd);
        if (!positive(cmd.chunks)) return refuse("repay a whole number of chunks of 0.05M");
        const amount = cmd.chunks * LOAN_CHUNK;
        if (amount > c.loans) return refuse(`you owe ${money(c.loans)}`);
        const why = afford(c, amount);
        if (why) return refuse(why);
        c.loans -= amount;
        c.treasury -= amount;
        return done();
    },

    // as Spain did six times: every loan is cancelled, nothing is sold, no banker lends again for 20 years, and half
    // the mercenaries, paid from those loans, desert at once (RULES.md §2); where the scenario says so (World 1440) the bankers seize
    // the treasury first, up to what is owed — only money already spent is gained by defaulting, not money borrowed that day
    defaultOnLoans(game, cmd) {
        const c = mine(game, cmd), st = game.state;
        if (c.loans <= 0) return refuse("you owe nothing");
        const seized = game.map.scenario.defaultSeizes ? Math.min(Math.max(0, c.treasury), c.loans) : 0;
        const events = [{ type: "default", day: st.day, country: c.code, owed: c.loans, ...(seized ? { seized } : {}) }];
        c.treasury -= seized;
        c.loans = 0;
        c.noBorrowUntil = st.day + DEFAULT_BAN_DAYS;
        desert(game, c.code, 0.5, events);
        return done(events);
    },

    buyBuilding(game, cmd) {
        const c = mine(game, cmd);
        if (!BUILDINGS.includes(cmd.building)) return refuse(`no building ${cmd.building}`);
        const { s, error } = ownSettlement(game, cmd);
        if (error) return refuse(error);
        if (s[cmd.building]) return refuse(`${cmd.settlement} has its ${cmd.building} already`);
        // a courthouse only makes a settlement core (RULES.md §2): where it is core already it would do nothing
        if (cmd.building === "courthouse" && s.cores.includes(c.code)) return refuse(`${cmd.settlement} is your core already: a courthouse there would do nothing`);
        // and only once its people are compliant: 20 years held, longer for people of another faith (RULES.md §2)
        const coring = coringDays(game, c.code, s.id);
        if (cmd.building === "courthouse" && game.state.day - s.heldSince < coring) {
            const pct = Math.floor((game.state.day - s.heldSince) / coring * 100);
            return refuse(`the people of ${cmd.settlement} are not compliant yet: ${pct}% — a courthouse once they are, after ${Math.round(coring / YEAR_DAYS)} years held`);
        }
        // (where libraries count by the share of the land with one, every settlement may have one: research.js)
        if (cmd.building === "library" && !librariesByShare(game) && ownedBy(game.state, c.code).filter((x) => x.library).length >= MAX_LIBRARIES) return refuse(`${MAX_LIBRARIES} libraries are the most that count`);
        // a university: in a city or a capital, beside its library, three a country at most (RULES.md §3)
        if (cmd.building === "university") {
            if (!s.library) return refuse(`a university needs a library in ${cmd.settlement} first`);
            const city = game.map.scenario.settlements.find((x) => x.id === s.id)?.type === "city";
            if (!city && !capitalsOf(game.state, c.code).includes(s.id)) return refuse("a university is founded in a city or a capital");
            if (ownedBy(game.state, c.code).filter((x) => x.university).length >= MAX_UNIVERSITIES) return refuse(`${MAX_UNIVERSITIES} universities are the most that count`);
        }
        // a star fort: over walls, once the trace italienne is researched (RULES.md §3)
        if (cmd.building === "starFort") {
            if (!s.walls) return refuse(`a star fort is built over walls: ${cmd.settlement} has none`);
            if (!c.techs.includes("fortifications")) return refuse("a star fort needs the trace italienne researched");
        }
        const why = afford(c, BUILDING_PRICE[cmd.building]);
        if (why) return refuse(why);
        c.treasury -= BUILDING_PRICE[cmd.building];
        s[cmd.building] = true;
        // a courthouse in a compliant settlement makes it core at once
        if (cmd.building === "courthouse") {
            s.cores.push(c.code);
            return done([{ type: "cored", day: game.state.day, country: c.code, settlement: s.id }]);
        }
        return done();
    },

    buyWeapons(game, cmd) {
        const c = mine(game, cmd), w = cmd.weapon;
        if (!Object.hasOwn(c.reserve, w)) return refuse(`no weapon ${w}`);
        if (!positive(cmd.lots)) return refuse("buy a whole number of lots");
        if (!unlocked(c, w)) return refuse(`${w} is not unlocked yet`);
        const cost = cmd.lots * PRICE(w);
        const why = afford(c, cost);
        if (why) return refuse(why);
        c.treasury -= cost;
        c.reserve[w] += cmd.lots * LOT(w);
        return done();
    },

    // 1000 people a lot, spread over the country's settlements in proportion to their pop — but none past its ceiling (twice a town's
    // or a city's people of the start: PEOPLE_CEILING), what it cannot take going to the rest in the same proportion; refused if they
    // have not room for them all (RULES.md §3)
    buyPeople(game, cmd) {
        const c = mine(game, cmd), owned = ownedBy(game.state, c.code);
        if (!positive(cmd.lots)) return refuse("buy a whole number of lots of 1000 people");
        if (lackedArms(game.state, c.code).includes("steel")) return refuse("no settlers come to a people without steel: learn it first");
        const total = owned.reduce((n, s) => n + s.pop, 0);
        if (!total) return refuse("you have no settlements");
        const room = peopleRoom(game, c.code);
        if (room < cmd.lots * 1000) return refuse(room < 1000 ? "your settlements are full: buying brings a town to 20,000 people at most, a city to 40,000"
            : `your settlements have room for ${Math.floor(room / 1000)} lots more: buying brings a town to 20,000 people at most, a city to 40,000`);
        const why = afford(c, cmd.lots * PEOPLE_PRICE);
        if (why) return refuse(why);
        c.treasury -= cmd.lots * PEOPLE_PRICE;
        // in rounds: each settlement with room its share by pop, up to its ceiling; what is left over shared again among the rest
        let left = cmd.lots * 1000;
        for (let open = owned.filter((s) => s.pop < peopleCeiling(game, s.id)); left > 1e-6 && open.length; open = open.filter((s) => s.pop < peopleCeiling(game, s.id) - 1e-9)) {
            // (by pop; evenly where the open settlements have no people at all, or 0/0 would make every share not a number)
            const sum = open.reduce((n, s) => n + s.pop, 0), share = left;
            for (const s of open) {
                const add = Math.min(sum > 0 ? share * s.pop / sum : share / open.length, peopleCeiling(game, s.id) - s.pop);
                s.pop += add;
                left -= add;
            }
        }
        return done();
    },

    buySharpshooters(game, cmd) {
        const st = game.state, c = mine(game, cmd), key = String(cmd.pass);
        if (game.map.nodes.get(key)?.kind !== "pass") return refuse(`no pass ${cmd.pass}`);
        if (ownerOf(game, key) !== c.code) return refuse(`pass ${key} lies in the land of ${ownerOf(game, key)}`);
        if (!positive(cmd.lots)) return refuse("buy a whole number of lots of 100");
        if (!unlocked(c, "sharpshooters")) return refuse("sharpshooters are not unlocked yet");
        const n = cmd.lots * 100, held = st.posts[key]?.n ?? 0, most = SHARPSHOOTERS_PER_PASS * game.map.x;
        if (held + n > most) return refuse(`a pass holds at most ${most} sharpshooters; this one has ${held}`);
        if (armySoldiersOf(st, c.code) + n > armyCapOf(st, c.code)) return refuse("that is more soldiers than your law allows");
        const why = afford(c, cmd.lots * SHARPSHOOTER_PRICE);
        if (why) return refuse(why);
        c.treasury -= cmd.lots * SHARPSHOOTER_PRICE;
        st.posts[key] = { owner: c.code, n: held + n };
        return done();
    },

    // ten ships of a kind in a port of the country, joining a fleet there or forming one (RULES.md §3)
    buyShips(game, cmd) {
        const st = game.state, c = mine(game, cmd), kind = cmd.kind;
        if (!SHIPS.includes(kind)) return refuse(`no ship ${kind}`);
        if (!positive(cmd.lots)) return refuse("buy a whole number of lots of 10 ships");
        if (!unlocked(c, kind)) return refuse(`${kind} are not unlocked yet`);
        const { s, error } = ownSettlement(game, cmd, cmd.port);
        if (error) return refuse(error);
        const node = game.map.nodes.get(String(s.id));
        if (!node.port) return refuse(`${s.id} is not a port`);
        const why = afford(c, cmd.lots * SHIP_PRICE[kind]);
        if (why) return refuse(why);
        c.treasury -= cmd.lots * SHIP_PRICE[kind];
        const fleet = Object.values(st.fleets).find((f) => f.owner === c.code && f.port === s.id) ?? newFleet(st, c.code, {}, s.id, node.zone);
        fleet.ships[kind] += cmd.lots * 10;
        return done([{ type: "ships", day: st.day, country: c.code, fleet: fleet.id, port: s.id, kind, n: cmd.lots * 10 }]);
    },

    // soldiers, free, trained in a core settlement: 3 months in the capital, 6 elsewhere (RULES.md §8). Cannon crew are not
    // raised: an army's own soldiers man its cannons (equipCannons). Raised with a weapon, the men are set aside its
    // weapons now — from the reserve, the lots missing bought — and arrive carrying them; raised with cannons, one cannon
    // for every 10 men, and they arrive as its crew. By the thousand; by the hundred only while fewer than 1000 can be raised —
    // by the law, the civilians, or the settlement, which trains at most a tenth of its people at once, a capital a fifth (trainingRoom).
    raise(game, cmd) {
        const st = game.state, c = mine(game, cmd), weapon = cmd.weapon ?? "unarmed";
        if ((cmd.kind ?? "soldiers") !== "soldiers") return refuse("only soldiers are raised: they man cannons themselves");
        const hundreds = cmd.hundreds !== undefined;
        if (hundreds ? !positive(cmd.hundreds) || cmd.hundreds > 9 : !positive(cmd.lots)) return refuse(hundreds ? "raise 100 to 900 men" : "raise a whole number of lots of 1000");
        if (!WEAPONS.includes(weapon) && weapon !== "cannons") return refuse(`no weapon ${weapon}`);
        if (weapon !== "unarmed" && !unlocked(c, weapon)) return refuse(`${weapon} is not unlocked yet`);
        const { s, error } = ownSettlement(game, cmd);
        if (error) return refuse(error);
        if (!isCore(st, s, c.code)) return refuse(`${s.id} is not core: men are trained only in core settlements`);
        const n = hundreds ? cmd.hundreds * 100 : cmd.lots * 1000;
        const room = trainingRoom(st, c.code, s);
        if (hundreds && Math.min(economyOf(game, c.code).raiseRoom, room) >= 1000) return refuse("there is room for 1000: raise by the thousand");
        if (armySoldiersOf(st, c.code) + n > armyCapOf(st, c.code)) return refuse("that is more soldiers than your law allows");
        if (economyOf(game, c.code).civilians < n) return refuse("not enough civilians");
        if (n > room) return refuse(`${s.id} can train only ${Math.floor(room / 100) * 100} more men at once: a tenth of its people, a capital a fifth`);
        if (weapon !== "unarmed") {
            // raised by the hundred, the weapons missing are bought by the hundred too (cannons by the ten), at a tenth of a lot
            const k = weapon === "cannons" ? n / CREW_PER_CANNON : n, part = hundreds ? 10 : 1;
            const lot = LOT(weapon) / part, lots = Math.ceil(Math.max(0, k - c.reserve[weapon]) / lot), cost = lots * PRICE(weapon) / part;
            const why = cost ? afford(c, cost) : null;
            if (why) return refuse(why);
            c.treasury -= cost;
            c.reserve[weapon] += lots * lot - k;
        }
        const capital = capitalsOf(st, c.code).includes(s.id);
        c.training.push({ settlement: s.id, kind: "soldiers", weapon, n, ready: st.day + (capital ? TRAIN_CAPITAL_DAYS : TRAIN_OTHER_DAYS) });
        return done();
    },

    // 1000 mercenaries, with pikes, a month later, at a core settlement; at most as many as the army cap, as are for hire in the world,
    // and as the settlement has room for (RULES.md §8)
    hireMercenaries(game, cmd) {
        const st = game.state, c = mine(game, cmd);
        if (!positive(cmd.lots)) return refuse("hire a whole number of lots of 1000");
        const { s, error } = ownSettlement(game, cmd);
        if (error) return refuse(error);
        if (!isCore(st, s, c.code)) return refuse(`${s.id} is not core`);
        // a people without steel (RULES.md §5, Arms): no company serves it till it has learnt it
        if (lackedArms(st, c.code).includes("steel")) return refuse("no company of mercenaries serves a people without steel: learn it first");
        const n = cmd.lots * 1000, hiring = c.hires.reduce((x, h) => x + h.n, 0);
        if (mercenariesOf(st, c.code) + hiring + n > mercenaryCapOf(game, c.code)) return refuse(st.empire?.emperor === c.code
            ? "you may hire at most as many mercenaries as your army cap and Imperial Authority's share of the German states'" : "you may hire at most as many mercenaries as your army cap");
        if (n > st.mercenaries) return refuse(`only ${Math.floor(st.mercenaries).toLocaleString("en-GB")} mercenaries are for hire in the world`);
        const room = hireRoom(game, c.code, s);
        if (n > room) return refuse(`${s.id} can take ${room.toLocaleString("en-GB")} more mercenaries being hired at once`);
        const why = afford(c, cmd.lots * MERCENARY_PRICE);
        if (why) return refuse(why);
        c.treasury -= cmd.lots * MERCENARY_PRICE;
        st.mercenaries -= n;
        c.hires.push({ settlement: s.id, n, ready: st.day + MERCENARY_DAYS });
        return done();
    },

    // change the weapons of `n` men, instantly, wherever the army is: the new ones come from the reserve, the old go
    // back to it (RULES.md §8)
    equip(game, cmd) {
        const c = mine(game, cmd), { army, error } = ownArmy(game, cmd);
        if (error) return refuse(error);
        const { from, to, n } = cmd;
        if (!WEAPONS.includes(from) || !WEAPONS.includes(to) || from === to) return refuse("name two different weapons, or unarmed");
        if (!positive(n)) return refuse("equip a whole number of men");
        if (n > army.men[from]) return refuse(`army ${army.id} has ${army.men[from]} ${from}`);
        if (to !== "unarmed" && c.reserve[to] < n) return refuse(`the reserve holds ${c.reserve[to]} ${to}`);
        army.men[from] -= n;
        army.men[to] += n;
        if (to !== "unarmed") c.reserve[to] -= n;
        if (from !== "unarmed") c.reserve[from] += n;
        return done();
    },

    // cannons from the reserve, each manned by CREW_PER_CANNON (10) of the army's own soldiers, who become its crew: the
    // unarmed first, then the weakest weapons, which go back to the reserve; never mercenaries (RULES.md §3). n < 0 returns
    // cannons to the reserve, and their crew are soldiers again, unarmed.
    equipCannons(game, cmd) {
        const c = mine(game, cmd), { army, error } = ownArmy(game, cmd);
        if (error) return refuse(error);
        const n = cmd.n;
        if (!Number.isInteger(n) || n === 0) return refuse("equip a whole number of cannons");
        if (n > 0) {
            if (c.reserve.cannons < n) return refuse(`the reserve holds ${c.reserve.cannons} cannons`);
            const free = menOf(army) - army.mercs, need = n * CREW_PER_CANNON;
            if (free < need) return refuse(`each cannon is manned by ${CREW_PER_CANNON} of the army's soldiers; army ${army.id} has ${free}, not counting mercenaries`);
            const taken = takeMen(army, need, CREW_FROM);
            for (const w of WEAPONS) if (w !== "unarmed") c.reserve[w] += taken[w];
            army.crew += need;
            army.cannons += n;
            c.reserve.cannons -= n;
            return done();
        }
        const k = -n;
        if (k > army.cannons) return refuse(`army ${army.id} has ${army.cannons} cannons`);
        const back = Math.min(army.crew, k * CREW_PER_CANNON);
        army.cannons -= k;
        army.crew -= back;
        army.men.unarmed += back;
        c.reserve.cannons += k;
        return done();
    },

    // men and crew go home, their weapons and cannons to the reserve (RULES.md §8); never mercenaries — dismiss those
    disband(game, cmd) {
        const c = mine(game, cmd), { army, error } = ownArmy(game, cmd);
        if (error) return refuse(error);
        const cannons = cmd.cannons ?? 0, crew = cmd.crew ?? 0, men = cmd.men ?? {};
        let total = 0;
        for (const [w, n] of Object.entries(men)) {
            if (!WEAPONS.includes(w)) return refuse(`no weapon ${w}`);
            if (!whole(n) || n > army.men[w]) return refuse(`army ${army.id} has ${army.men[w]} ${w}`);
            total += n;
        }
        if (total > menOf(army) - army.mercs) return refuse("mercenaries are dismissed, not disbanded");
        if (!whole(cannons) || cannons > army.cannons) return refuse(`army ${army.id} has ${army.cannons} cannons`);
        if (!whole(crew) || crew > army.crew) return refuse(`army ${army.id} has ${army.crew} crew`);
        if ((army.cannons - cannons) * CREW_PER_CANNON > army.crew - crew) return refuse(`every cannon needs ${CREW_PER_CANNON} crew`);
        if (!total && !cannons && !crew) return refuse("nothing to disband");
        for (const [w, n] of Object.entries(men)) {
            army.men[w] -= n;
            if (w !== "unarmed") c.reserve[w] += n;
        }
        army.cannons -= cannons;
        army.crew -= crew;
        c.reserve.cannons += cannons;
        if (!menOf(army) && !army.cannons && !army.crew) delete game.state.armies[army.id];
        return done();
    },

    dismissMercenaries(game, cmd) {
        const c = mine(game, cmd), { army, error } = ownArmy(game, cmd);
        if (error) return refuse(error);
        if (!positive(cmd.n) || cmd.n > army.mercs) return refuse(`army ${army.id} has ${army.mercs} mercenaries`);
        const taken = takeMen(army, cmd.n, ["pikes", ...WEAPONS]);
        for (const w of WEAPONS) if (w !== "unarmed") c.reserve[w] += taken[w];
        army.mercs -= cmd.n;
        game.state.mercenaries += cmd.n;                                // for hire again
        if (!menOf(army) && !army.cannons && !army.crew) delete game.state.armies[army.id];
        return done();
    },

    // special coring (SCENARIO.md): a capital lies in the region — in a union any of its capitals — and the country holds all of it
    // (or, for a region with Needs, what they name); every settlement in it becomes core at once, with no courthouse and no wait. A region that makes a new state renames the country, and
    // gives it the new state's code and colour on the map (RULES.md §2) — where the scenario names heirs, only an heir
    proclaim(game, cmd) {
        const st = game.state, c = mine(game, cmd);
        const region = (game.map.scenario.formables ?? []).find((f) => f.id === cmd.region);
        if (!region) return refuse(`no region ${cmd.region}`);
        // a capital in it, and all of it held — or what its Needs say — with the vassals (regions.js)
        const { error, fresh } = proclaimCheck(game, c.code, region);
        if (error) return refuse(error);
        for (const id of fresh) st.settlements[id].cores.push(c.code);
        const was = c.name;
        // (the new name only for its heirs, where the scenario names them: regions.js, isHeir)
        const renamed = region.becomes && isHeir(st, region, c.code);
        if (renamed) Object.assign(c, { name: region.becomes.name, formed: region.id });
        // the Emperor's region (the Kaiserreich) makes the crown hereditary (empire.js)
        if (region.emperor) st.empire.hereditary = true;
        return done([{ type: "proclaimed", day: st.day, country: c.code, region: region.id, settlements: fresh.length, ...(renamed ? { was, becomes: region.becomes.name } : {}), ...(region.emperor ? { hereditary: true } : {}) }]);
    },
};
