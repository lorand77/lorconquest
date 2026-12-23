// The computer player's yearly economy (docs/design.md, "The computer players", strategy layer): tax, the research
// slider and what to research, the law, loans and which buildings to buy. It keeps a reserve of a third of a year's money,
// taxes lightly in peace and harder in war, and spends what is above the reserve on the buildings that pay. A country in
// distress — in the red and losing money, as one that borrowed in a war and then lost its land is — taxes as much as it may,
// sends home soldiers its law no longer allows, enough to stop the loss (forces.js), and after a year of it defaults on its loans, which the
// rules allow once in 20 years, rather than sit in debt until the bankers' interest has eaten it. A vassal of 10 years it
// integrates when it can pay.
import { BUILDING_PRICE, LAWS, LOAN_CHUNK, settlementsOf, MAX_LIBRARIES, MAX_UNIVERSITIES, dayOf, SOLDIER_UPKEEP, YEAR_DAYS, economyOf, integrateError, integratePrice, lawChangeDay, coringDays, reformationError, religionOf, commerceError, settleError, historyFor, missionsAllowed, missionError, missionPrice, missionChance, sendsMissions, CONVERT_YEARS, CONVERT_LIBRARY_YEARS, inquisitionError, lawAllowed, marketsNeeded, techFrom, gunClosed, needsMet, techsIn,
    manpowerOf, militaryPowerOf, neighboursOf, subjectsOf, capitalsOf, proclaimCheck, lackedArms, learnableArms } from "../engine/index.js";
import { navalNeed } from "./navy.js";
import { dice, exposed, hash, nextToEnemy, oceanPorts, ownSettlements, reserveOf, sailsForIndies, threatsOf } from "./util.js";

// the day the country's last war with a real country ended (0 if it never fought one)
function peaceSince(st, code) {
    return Math.max(0, ...Object.entries(st.memory.lastWar).filter(([k]) => k.split("|").includes(code)).map(([, d]) => d));
}

// the law a country wants: Feudal levy in peace; Standing army at war or under threat; Militarized against a stronger enemy or
// two; Mass levy for a war fought for its life — an enemy side twice its strength, a core town besieged, or a quarter of the
// towns it began with lost; Scrape the barrel for a last stand — its capital besieged or lost, or half its cores in enemy hands,
// against two and a half times its strength. Either only if the money will carry it: what the soldiers its new cap lets it raise
// and the law's own cut of its money cost, beyond what it earns, covered two years over by its treasury and the loans it may
// still take; else a step down
export function lawFor(game, code, e, enemies) {
    const st = game.state, c = st.countries[code], real = enemies.filter((x) => !st.countries[x].rebel);
    const mine = Math.max(1, militaryPowerOf(st, code)), theirs = real.reduce((n, x) => n + militaryPowerOf(st, x), 0);
    const strongest = Math.max(0, ...real.map((x) => militaryPowerOf(st, x)));
    const own = settlementsOf(st, code), cores = Object.values(st.settlements).filter((s) => s.cores.includes(code));
    const started = game.map.scenario.countries.find((x) => x.code === code)?.settlements ?? [];
    const lostStart = started.length ? started.filter((id) => st.settlements[id]?.owner !== code).length / started.length : 0;
    const lostCores = cores.length ? cores.filter((s) => s.owner !== code).length / cores.length : 0;
    const capital = st.settlements[c.capital];
    const besiegedCore = own.some((s) => s.siege && s.cores.includes(code)), capitalInDanger = !capital || capital.owner !== code || Boolean(capital.siege);
    const wanted = [];
    if (real.length && (capitalInDanger || lostCores >= 0.5) && theirs >= 2.5 * mine) wanted.push("barrel");
    if (real.length && (theirs >= 2 * mine || besiegedCore || lostStart >= 0.25)) wanted.push("mass");
    if ((real.length && strongest > 1.5 * mine) || real.length >= 2) wanted.push("militarized");
    if (enemies.length || threatRatio(game, code) > 1.3) wanted.push("standing");
    // the money check, for the two harshest: the soldiers its new cap allows, at upkeep and the tax they no longer pay, and the
    // law's cut of its settlement money — beyond what it earns, two years of it covered by the treasury and its loan room
    const carries = (law) => {
        const extra = Math.max(0, LAWS[law].army * manpowerOf(st, code) - e.armySoldiers);
        const cost = extra * (SOLDIER_UPKEEP + (c.tax ?? 2)) + (LAWS[law].penalty - LAWS[c.law ?? "feudal"].penalty) * e.settlementMoney;
        const short = Math.max(0, cost - e.moneyPerYear);
        return short === 0 || c.treasury + Math.max(0, e.loanLimit - c.loans) >= 2 * short;
    };
    return wanted.find((law) => !LAWS[law].unrest || carries(law)) ?? "feudal";
}

// how much stronger than the country its strongest neighbour is (0 with no neighbour)
export function threatRatio(game, code) {
    const st = game.state, mine = Math.max(1, militaryPowerOf(st, code));
    return Math.max(0, ...neighboursOf(game, code).map((c) => militaryPowerOf(st, c))) / mine;
}

// the tech to research next: the guns, then the scenario's own (World 1440: field artillery, quarantine, reiters, cuirassiers, and silver smelting for a country
// holding a silver mine, the only one it is worth anything to — while a gun waits for its year or a contact too), then the ships — at once for a country facing a stronger fleet where it has a port, the only one that builds
// anything but cogs (navy.js); else once every gun and the trace italienne are in hand (not merely waiting for a year or a contact), and
// the scenario's own too but those whose year has not come (World 1440's cuirassiers wait for 1600), and it holds a port: the R it would bank with nothing to reach (the slider at 0) goes to the whole tree
// the star forts a computer country builds at most: its capital and two great fortresses
const MAX_FORTS = 3;
const LAND = ["handCannons", "arquebuses", "sharpshooters", "muskets", "fortifications"], SEA = ["carracks", "galleons", "navigation", "menOfWar"];
const OWN = ["fieldArtillery", "quarantine", "reiters", "cuirassiers", "silverSmelting"];
const CARRACKS_FROM = dayOf(1460);
function nextTech(game, code) {
    const c = game.state.countries[code];
    // a people without the arms of the rest (RULES.md §5, Arms): steel first, then the rest, as it meets those who have them — nothing else till then
    const lacked = lackedArms(game.state, code);
    if (lacked.includes("steel")) { const can = learnableArms(game, code); return can.includes("steel") ? "steel" : can[0]; }
    // a people of iron without horses, cannons or ships: each as it meets one who has it, before its guns
    const lesson = lacked.length ? learnableArms(game, code)[0] : undefined;
    if (lesson) return lesson;
    const mine = ownSettlements(game.state, code).some((s) => game.map.silver.has(s.id));
    const own = OWN.filter((t) => techsIn(game)[t] && (t !== "silverSmelting" || mine));
    const open = (t) => !c.techs.includes(t) && needsMet(c.techs, t) && !(techFrom(game, t) && game.state.day < dayOf(techFrom(game, t))) && !gunClosed(game, code, t);
    // a country with ports on the open ocean (RULES.md §8), one that sails for the Indies, crosses it from 1492 only with carracks: from
    // 1460 it researches them first
    if (game.state.day >= CARRACKS_FROM && open("carracks") && sailsForIndies(game, code) && oceanPorts(game, code).length) return "carracks";
    const land = LAND.find(open) ?? own.find(open);
    if (land) return land;
    const early = (t) => techFrom(game, t) && game.state.day < dayOf(techFrom(game, t));
    const landDone = LAND.every((t) => c.techs.includes(t)) && own.every((t) => c.techs.includes(t) || early(t));
    const port = landDone && ownSettlements(game.state, code).some((s) => game.map.nodes.get(String(s.id))?.port);
    return navalNeed(game, code) || port ? SEA.find((t) => techsIn(game)[t] && open(t)) : undefined;
}

export function economyOrders(game, code, fl, ctx) {
    const st = game.state, c = st.countries[code], e = economyOf(game, code), out = [];
    const noBankers = lackedArms(st, code).includes("steel");          // (RULES.md §2, Loans: none for a people without steel)
    const enemies = threatsOf(st, code, game), atWarNow = enemies.length > 0, reserve = reserveOf(e);
    const cmd = (type, rest = {}) => out.push({ type, country: code, ...rest });

    // a capital lost — the first, or in a union one of the joined countries' — the largest city held becomes the new one, or the
    // largest settlement if it holds no city — a capital trains soldiers twice as fast (RULES.md §2); retaking the old one makes
    // it a capital again by itself
    const capitals = capitalsOf(st, code);
    if (!capitals.includes(c.capital) || (c.seats ?? []).some((x) => !capitals.includes(x.at))) {
        const city = (s) => game.map.scenario.settlements.find((x) => x.id === s.id)?.type === "city";
        const pick = ownSettlements(st, code).filter((s) => !capitals.includes(s.id)).sort((a, b) => city(b) - city(a) || b.pop - a.pop || a.id - b.id)[0];
        if (pick) cmd("setCapital", { settlement: pick.id });
    }

    // the bank: what is put by comes out when a war starts or the treasury runs thin (it pays 3% a year, RULES.md §2)
    if (c.bank > 0 && ((atWarNow && c.treasury < 2 * reserve) || c.treasury < 0.5 * reserve)) {
        const amount = Math.min(c.bank, Math.max(LOAN_CHUNK, 2 * reserve - c.treasury));
        cmd("withdraw", { amount });
        ctx.budget += amount;
    }

    // regions: one it may proclaim — a capital of its in it, held whole by it and its vassals (or as its Needs say), not all its core
    // yet — is proclaimed (RULES.md, Special coring; the engine's own check, regions.js)
    // a region with none of its capitals in it cannot be proclaimed (regions.js): not checked in full
    const caps = capitalsOf(st, code);
    for (const f of game.map.scenario.formables ?? []) if (f.settlements.some((id) => caps.includes(id)) && !proclaimCheck(game, code, f).error) cmd("proclaim", { region: f.id });

    // the Reformation (RULES.md §2, Religion), only where it was: a country most of whose core land lay in 1440 in a country its
    // scenario says leans to it — so whoever holds Saxony or the Dutch towns now — adopts it at 10% a year, a Hussite at twice that,
    // and 10% more for all its neighbours Protestant, a zealot half as readily; less each year from 1517, none from 1600; never a
    // bulwark of the Church its scenario names, nor anyone else. A chance at each think (every 15 days), on dice of its own — and
    // never for a person's country it looks after while they are away: their faith is theirs
    if (!st.humans.includes(code) && !reformationError(game, code)) {
        const sc = game.map.scenario, me = sc.countries.find((x) => x.code === code);
        const leaning = new Set(sc.countries.filter((x) => x.leans).map((x) => x.code));
        const core = ownSettlements(st, code).filter((x) => x.cores.includes(code));
        const leansNow = core.length > 0 && core.filter((x) => leaning.has(sc.settlements.find((y) => y.id === x.id)?.country)).length > core.length / 2;
        const year = st.day / YEAR_DAYS + 1440, window = Math.max(0, 1 - (year - 1517) / 83);
        if (leansNow && !me?.bulwark && window > 0) {
            const nb = neighboursOf(game, code), protestant = nb.length ? nb.filter((n) => religionOf(game, n) === "protestant").length / nb.length : 0;
            const yearly = (0.10 * (c.religion === "hussite" ? 2 : 1) + 0.10 * protestant) * window * (fl.character === "zealot" ? 0.5 : 1);
            if (dice(hash(`${st.seed}:${code}:${st.day}:reformation`))() < yearly * 15 / YEAR_DAYS) cmd("adoptReformation");
        }
    }

    // relief for a rising history threatens it with (RULES.md §11, History; history.js): within 5 years, while its test is met, where the
    // price is no more than a third of the treasury — never for a person's country it looks after while they are away
    if (!st.humans.includes(code)) {
        const year = 1440 + Math.floor(st.day / YEAR_DAYS);
        const h = historyFor(game, code).find((x) => x.relief && !x.relief.error && x.test.met && x.year - year <= 5 && x.relief.price <= c.treasury / 3);
        if (h) cmd("relief", { event: h.id });
    }

    // faith (RULES.md §2, Converting; missions.js), where the map has missions — never for a person's country it looks after: missionaries
    // to the town of another faith where they are likeliest to win and its people most, if a quarter of the treasury pays; and a country
    // with the Inquisition, at peace, sets it on its largest such town once a year
    if (!st.humans.includes(code) && missionsAllowed(game)) {
        const others = ownSettlements(st, code).filter((s) => s.faith && c.religion && s.faith !== c.religion);
        // a traditional town that will take its faith by itself within 10 years is left to the years (CONVERT_YEARS): a mission would
        // end after it, or buy only a few years
        const byItself = (s) => s.faith === "traditional" && sendsMissions(c.religion, "catholic") && st.day - s.heldSince >= ((s.library ? CONVERT_LIBRARY_YEARS : CONVERT_YEARS) - 10) * YEAR_DAYS;
        const mission = others.filter((s) => !byItself(s) && !missionError(game, code, s.id) && missionPrice(game, code, s.id) <= c.treasury / 4)
            .sort((a, b) => missionChance(game, code, b.id) * b.pop - missionChance(game, code, a.id) * a.pop || a.id - b.id)[0];
        if (mission) cmd("sendMission", { settlement: mission.id });
        // the Inquisition for the Muslims, the heretics and the other old faiths of its realm — never the traditional towns, which the
        // missions and the years convert without the loss (the natives were exempt from 1571)
        const forced = !atWarNow && others.filter((s) => s.id !== mission?.id && s.faith !== "traditional" && !inquisitionError(game, code, s.id)).sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
        if (forced) cmd("inquisition", { settlement: forced.id });
    }

    // a nomad people settles down as soon as it may (RULES.md §2, Nomads; nomads.js): a horde that has taken 5 towns rules them as their
    // lords did — the Uzbeks in Bukhara, the Mughals in Delhi; never for a person's country it looks after while they are away
    if (!st.humans.includes(code) && c.nomad && !settleError(game, code)) cmd("settleDown");

    // a commercial economy (RULES.md §2; commerce.js), where the map has one: at peace and out of debt, at once in a country its scenario
    // says it took hold in, elsewhere from 1575 at 1% a year — a chance at each think, on dice of its own; never for a person's country
    // it looks after while they are away
    if (!st.humans.includes(code) && !atWarNow && c.treasury >= 0 && !commerceError(game, code)) {
        const leans = game.map.scenario.commerce.leans.includes(code), year = st.day / YEAR_DAYS + 1440;
        if (leans || (year >= 1575 && dice(hash(`${st.seed}:${code}:${st.day}:commerce`))() < 0.01 * 15 / YEAR_DAYS)) cmd("adoptCommerce");
    }

    // tax: none above 2 in peace, a little in war, more if the treasury needs it
    let tax = atWarNow ? 2.2 : 2.0;
    if (c.treasury < 0 && e.moneyPerYear < 0) tax = 3.0;
    else if (e.moneyPerYear < 0 || c.treasury < 0) tax = 2.5;
    else if (atWarNow && c.treasury < 0.5 * reserve) tax = 2.4;
    if (tax !== c.tax) cmd("setTax", { tax });

    // research: less when poor and at war, more when rich (the bank counts) and at peace — and none once there is nothing left
    // it wants: under 50% the slider adds to the money (RULES.md §4), so research with no tech to reach is money thrown away
    const wealth = c.treasury + (c.bank ?? 0);
    let tech = c.target ?? nextTech(game, code);
    // a scenario's own tech being researched gives way to a gun the moment one opens — its year come, or a contact who has it — the R in
    // store staying (RULES.md §4): the guns first, as when nothing is being researched
    if (c.target && OWN.includes(c.target)) { const gun = nextTech(game, code); if (LAND.includes(gun)) tech = gun; }
    let slider = 50;
    if (!tech) slider = 0;
    else if (c.treasury < 0 || (atWarNow && c.treasury < reserve)) slider = 20;
    else if (wealth > 6 * reserve) slider = 100;
    else if (!atWarNow && wealth > 3 * reserve) slider = 70;
    if (slider !== c.slider) cmd("setSlider", { slider });
    if (tech && tech !== c.target) cmd("research", { tech });

    // the law (RULES.md §9): more soldiers when at war or when a neighbour is strong; more again against a stronger enemy or two;
    // and the two harshest only for a war fought for its life (lawFor) — if the money will carry them. Up when the rules allow
    // (five years after the last change); down from those two as soon as the danger passes and the rules allow (a year), from the
    // milder ones after a year of peace, so a war that comes back does not find it locked low for five years
    // (no Feudal levy under a commercial economy: a Standing army at the least)
    // — and for a war its scenario's events will declare within the year (util.js, foretold), as if it were on already: short of the two
    // harshest, whose unrest only a war for its life is worth
    let wanted = lawFor(game, code, e, enemies);
    if (ctx.foretold?.target && ctx.foretold.gather) {
        const ready = lawFor(game, code, e, [...new Set([...enemies, ctx.foretold.target])]), capped = LAWS[ready].unrest ? "militarized" : ready;
        if (LAWS[capped].army > LAWS[wanted].army) wanted = capped;
    }
    const law = lawAllowed(c, wanted) ? wanted : "standing";
    if (law !== c.law && st.day >= lawChangeDay(c, law)) {
        const down = LAWS[law].army < LAWS[c.law ?? "feudal"].army, harsh = LAWS[c.law ?? "feudal"].unrest > 0;
        if (!down || harsh || (!atWarNow && st.day - peaceSince(st, code) >= YEAR_DAYS)) cmd("setLaw", { law });
    }

    // loans: borrow in war when the treasury is thin; repay when it is fat
    const spare = c.treasury - reserve;
    if (c.loans > 0 && c.treasury < 0 && e.moneyPerYear < 0 && c.debtSince !== null && st.day - c.debtSince >= YEAR_DAYS) {
        cmd("defaultOnLoans");
    } else if (atWarNow && c.treasury < 0.5 * reserve && c.loans < 0.7 * e.loanLimit && e.moneyPerYear > 0 && st.day >= c.noBorrowUntil && !noBankers) {
        // no more than the bankers lend: what is left under the loan limit, in whole chunks (none at all for a small country)
        const room = Math.floor((e.loanLimit - c.loans) / LOAN_CHUNK);
        if (room > 0) cmd("borrow", { chunks: Math.min(4, room, Math.max(1, Math.ceil((reserve - c.treasury) / LOAN_CHUNK))) });
    } else if (c.loans > 0 && spare > c.loans + reserve) {
        // what this think has spent already (forces: men raised armed, weapons) is gone by the time the repayment is applied
        const chunks = Math.min(Math.floor(c.loans / LOAN_CHUNK), Math.floor(spare / LOAN_CHUNK / 2) || 1, Math.floor(Math.max(0, ctx.budget) / LOAN_CHUNK));
        if (chunks > 0) { cmd("repay", { chunks }); ctx.budget -= chunks * LOAN_CHUNK; }
    }

    // a vassal of 10 years is integrated, one a year, when the money is there (RULES.md §10, Integration): its land becomes core
    // and its armies ours, and it can no longer break free. A person's vassal is asked once a year, as the computer asks a
    // person anything (diplomacy.js, mayAsk), and not while a question of ours waits for them.
    const askable = (v) => !st.humans.includes(v) || (!st.offers.some((o) => o.from === code && o.to === v)
        && st.day - (ctx.asked?.get(`${code}>${v}>integrate`) ?? -Infinity) >= YEAR_DAYS);
    // — never where its scenario says the computer keeps its vassals (World 1440: Moldavia and Wallachia stayed the Sultan's for
    // centuries, the Empire's princes the Emperor's)
    const ripe = game.map.scenario.keepVassals ? [] : subjectsOf(st, code).filter((v) => !integrateError(game, code, v) && integratePrice(game, v) <= ctx.budget && askable(v)).sort();
    if (ripe.length) {
        ctx.budget -= integratePrice(game, ripe[0]);
        if (st.humans.includes(ripe[0])) ctx.asked?.set(`${code}>${ripe[0]}>integrate`, st.day);
        cmd("integrate", { target: ripe[0] });
    }

    // buildings: courthouses where a settlement is compliant and not core, then walls at the front in war, libraries, workshops, markets
    const own = ownSettlements(st, code).sort((a, b) => b.pop - a.pop || a.id - b.id);
    const buy = (building, s) => {
        if (s[building] || ctx.budget < BUILDING_PRICE[building]) return false;
        ctx.budget -= BUILDING_PRICE[building];
        cmd("buyBuilding", { building, settlement: s.id });
        return true;
    };
    let bought = 0;
    // a courthouse where a settlement is not core but its people are compliant (20 years held, longer for another faith): it becomes core at once
    for (const s of own) if (bought < 2 && !s.cores.includes(code) && st.day - s.heldSince >= coringDays(game, code, s.id) && buy("courthouse", s)) bought++;
    if (atWarNow) for (const s of own) if (bought < 2 && nextToEnemy(game, code, String(s.id)) && s.pop >= 15000 && buy("walls", s)) bought++;
    const libraries = own.filter((s) => s.library).length;
    if (libraries < MAX_LIBRARIES && fl.builder > 0.4) for (const s of own) if (bought < 2 && !s.library && buy("library", s)) { bought++; break; }
    for (const s of own) if (bought < 2 && !s.workshop && buy("workshop", s)) { bought++; break; }
    for (const s of own) if (bought < 2 && s.workshop && !s.market && buy("market", s)) { bought++; break; }
    // where a commercial economy may come (commerce.js), the markets it needs from 1490, in the largest settlements without one
    if (game.map.scenario.commerce && c.commerce == null && st.day >= dayOf(1490) && own.filter((s) => s.market).length < marketsNeeded(st, code))
        for (const s of own) if (bought < 2 && !s.market && buy("market", s)) { bought++; break; }
    for (const s of own) if (bought < 2 && !s.walls && exposed(game, code, String(s.id)) && s.pop >= 20000 && fl.builder > 0.6 && buy("walls", s)) { bought++; break; }
    // a university where a city or a capital has its library, up to three — a builder's — and a star fort, once the trace italienne
    // is known: over the capital's walls, or in war over those of a city of 20,000 or more by the enemy — three a country, the great
    // fortresses, not every wall
    const city = (s) => game.map.scenario.settlements.find((x) => x.id === s.id)?.type === "city" || capitalsOf(st, code).includes(s.id);
    if (own.filter((s) => s.university).length < MAX_UNIVERSITIES && fl.builder > 0.5) for (const s of own) if (bought < 2 && s.library && !s.university && city(s) && buy("university", s)) { bought++; break; }
    const forts = own.filter((s) => s.starFort).length;
    if (c.techs.includes("fortifications") && forts < MAX_FORTS) for (const s of own) if (bought < 2 && s.walls && !s.starFort && (s.id === c.capital || (atWarNow && s.pop >= 20000 && nextToEnemy(game, code, String(s.id)))) && buy("starFort", s)) { bought++; break; }
    // a first holding its lead in the endgame walls every exposed settlement of 10,000 or more
    if (fl.defending) for (const s of own) if (bought < 2 && !s.walls && exposed(game, code, String(s.id)) && s.pop >= 10000 && buy("walls", s)) bought++;

    // the bank, in peace and free of loans: what is left above three reserves once this think's spending is done goes in
    const left = c.treasury - (ctx.start - ctx.budget);
    if (!atWarNow && c.loans === 0 && reserve > 0 && left > 3 * reserve + LOAN_CHUNK && !noBankers) cmd("deposit", { amount: Math.floor(left - 2 * reserve) });
    return out;
}
