// The commands of diplomacy (design.md §3; RULES.md §10). A proposal to a computer country is answered at once by the
// formulas of opinion.js; to a human it becomes a question waiting for an answer for 6 months. Each handler is given
// the game and the command, whose `country` is the one giving it.
//
//   declareWar { target }
//   proposePeace { with, terms: { take, give, money, makeSubject, becomeSubject, release } }
//   proposeAgreement { with, kind: "defensive" | "military" | "guarantee" | "pact" | "access", years }
//   proposeCoalition { with, against }   a defensive alliance against a warmonger both border, for as long as it is one
//       guarantee: you guarantee them; access: they give you military access; an alliance for years 10 (the default) or 20
//   breakAgreement { with, kind: "defensive" | "military" | "guarantee" | "pact" | "truce" }   cancelAccess { with }
//   demandSubject { target, kind: "vassal" | "protectorate" }   proposeEmpire {}   integrate { target }   a vassal of 10 years
//   answerOffer { id, accept }       a call to arms, or anything a human was asked
//   joinWar { ally, enemy }          a war your protectorate fights (or, a protectorate, your overlord's), joined on its side
//   proposeUnion { with }            two people's countries made one, ruled by both (RULES.md §10, Union): the other is asked
//   promise { elector, money }       a candidate's promise to the vote of an elector's settlement, paid at the election (empire.js)
//   electorVote { candidate }        whom a person's electors vote for (null: as a computer would)
//   proposeReform {}                 the Emperor or the Archbishop of Mainz puts the next reform to the Diet at once (empire.js)
//   reformVote { yes }               how a person votes on reforms in the Diet (null: as a computer would)
//   ban { target }                   the Emperor puts a German state under the imperial ban: a war of execution (diplomacy.js)
//   proposePost { with, settlement, money }   a trading post in a port of theirs, for money (trade.js) — in a full port, outbidding the
//                                    post that paid least; cancelPost { settlement, owner }: the holder ends one in its port (a broken
//                                    agreement); abandonPost { settlement }: the owner gives one up
//   proposeCharter { with, settlement, money }   the port of a post of 25 years made the post owner's, for money (trade.js)
import { YEAR_DAYS } from "./calendar.js";
import { done, refuse } from "./command-util.js";
import { OFFER_DAYS, addAgreement, coalitionError, signCoalition, banWar, defendEmpire, freeSubject, refuseDefence, joinByChoice, callStands, declareWar, demandSubject, demandReach, withinDemandReach, evictClosed, hreSettlementsOf, integrate, integrateError, makePeace, mayPropose, notePropose, proposeEmpire, removeAgreements, punishBreak,
    setSubject, takeSubject, validateTerms, joinWar, GUARANTEE_DAYS, PACT_DAYS, unionError, unionInto, unite, neverSubject } from "./diplomacy.js";
import { refuseEmpire } from "./diplomacy-day.js";
import { banError, candidatesOf, electorsOf, promiseError, proposeReform, reformError } from "./empire.js";
import { ALLIANCE_YEARS, agreementAnswer, isAlliance, peaceAnswer } from "./opinion.js";
import { hasAgreement, isVassal, overlordOf, wouldCycle } from "./relations.js";
import { atWar, isGermanState, isRebel } from "./state.js";
import { charterAnswer, charterError, endPost, grantPost, postAnswer, postAt, postError, postShipsError } from "./trade.js";
import { capture } from "./fighting.js";

const KINDS = ["defensive", "military", "guarantee", "pact", "access"];
const isHuman = (st, c) => st.humans.includes(c);

// the other country of a command, if it is a real country that is not the giver and has its own diplomacy
function other(game, cmd, code) {
    const st = game.state;
    if (!st.countries[code]) return { error: `no country ${code}` };
    if (code === cmd.country) return { error: "that is your own country" };
    if (isRebel(st, code)) return { error: "peasants are always at war with their country, and nothing else" };
    if (st.countries[code].out !== null) return { error: `${code} is no more` };
    // (the Peasant Republic of the World treats with no one, nor anyone with it: events.js, worldWars)
    if (st.countries[code].world || st.countries[cmd.country]?.world) return { error: "the Peasant Republic of the World treats with no one: it is at war with every country, for good" };
    return { c: code };
}
// a question to a person — one of each kind (and agreement) from the same country at a time: a new peace offer replaces the
// one still waiting, anything else is refused until it is answered or lapses (asking: below)
const ask = (game, kind, from, to, extra) => {
    const st = game.state;
    if (kind === "peace") st.offers = st.offers.filter((o) => !(o.kind === "peace" && o.from === from && o.to === to));
    st.offers.push({ id: ++st.offerSeq, kind, from, to, ...extra, deadline: st.day + OFFER_DAYS });
    return { type: "offer", day: st.day, country: to, from, what: kind };
};

const waiting = (st, kind, from, to, extra = {}) => st.offers.some((o) => o.kind === kind && o.from === from && o.to === to && Object.entries(extra).every(([k, v]) => o[k] === v));
const asking = (game, kind, from, to, extra = {}, same = {}) => (kind !== "peace" && waiting(game.state, kind, from, to, same)
    ? refuse(`you have asked ${to} already: it has 6 months to answer`) : done([ask(game, kind, from, to, extra)]));

function agreementError(game, cmd, to, kind) {
    const st = game.state;
    if (!KINDS.includes(kind)) return `no agreement ${kind}`;
    if (atWar(st, cmd.country, to)) return `you are at war with ${to}`;
    if (isVassal(st, to)) return `${to} is a vassal: it has no diplomacy`;
    const [a, b] = kind === "access" ? [to, cmd.country] : [cmd.country, to];
    if (hasAgreement(st, kind, a, b)) return `${kind === "pact" ? "a pact" : `that ${kind}`} already stands`;
    return null;
}

// a trading post granted for money: paid, and founded — in a full port, the post that paid least closed for it: the holder breaks its
// agreement with that post's owner
function grant(game, from, to, id, money, events) {
    const st = game.state;
    st.countries[from].treasury -= money;
    st.countries[to].treasury += money;
    const closed = grantPost(game, id, from, events, "treaty", money);
    if (closed) punishBreak(game, to, events, closed);
}

// a port chartered: paid for, and its owner's — as a peace hands a town over, no conquest; its post is gone with it at the month's end
function charter(game, from, to, id, money, events) {
    const st = game.state;
    st.countries[from].treasury -= money;
    st.countries[to].treasury += money;
    events.push({ type: "charter", day: st.day, country: from, holder: to, settlement: id, money });
    capture(game, st.settlements[id], from, events, "charter");
    evictClosed(game, events);
}

// the agreement signed: a pact for 10 years, a guarantee for 20, an alliance for the years proposed
function sign(game, kind, from, to, events, years = 10) {
    const st = game.state;
    const [a, b] = kind === "access" ? [to, from] : [from, to];
    addAgreement(game, kind, a, b, kind === "pact" ? PACT_DAYS : kind === "guarantee" ? GUARANTEE_DAYS : isAlliance(kind) ? years * YEAR_DAYS : null);
    events.push({ type: "agreement", day: st.day, kind, a, b, ...(isAlliance(kind) ? { years } : {}) });
}

export const diplomacyCommands = {
    declareWar(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.target);
        if (error) return refuse(error);
        if (atWar(st, cmd.country, c)) return refuse(`${cmd.country} is already at war with ${c}`);
        if (overlordOf(st, cmd.country) === c) return refuse("a subject does not make war on its overlord: it breaks free instead");
        if (overlordOf(st, c) === cmd.country && isVassal(st, c)) return refuse(`${c} is your vassal: a vassal is integrated, not attacked`);
        if (isVassal(st, c)) return refuse(`${c} is a vassal of ${overlordOf(st, c)}: its overlord answers for it — declare war on ${overlordOf(st, c)}`);
        const events = [];
        // an overlord turning on its own protectorate (RULES.md §10, Subjects): the protection ends, and it is a broken agreement
        if (overlordOf(st, c) === cmd.country) {
            freeSubject(game, c, events);
            events.push({ type: "betrayed", day: st.day, country: cmd.country, subject: c });
            punishBreak(game, cmd.country, events, c);
        }
        declareWar(game, cmd.country, c, events);
        return done(events);
    },

    joinWar(game, cmd) {
        const st = game.state, me = cmd.country;
        const a = other(game, cmd, cmd.ally);
        if (a.error) return refuse(a.error);
        const ally = a.c, ours = overlordOf(st, ally) === me && st.countries[ally].subjectKind === "protectorate";
        const theirs = overlordOf(st, me) === ally && st.countries[me].subjectKind === "protectorate";
        if (!ours && !theirs) return refuse(`${ally} is not your protectorate, nor you its protectorate: join its wars as an ally`);
        const e = other(game, cmd, cmd.enemy);
        if (e.error) return refuse(e.error);
        const enemy = e.c;
        if (!atWar(st, ally, enemy)) return refuse(`${ally} is not at war with ${enemy}`);
        if (atWar(st, me, enemy)) return refuse(`you are at war with ${enemy} already`);
        if (overlordOf(st, me) === enemy || overlordOf(st, enemy) === me) return refuse("a subject and its overlord do not make war on each other: it breaks free instead");
        const events = [];
        joinByChoice(game, me, ally, enemy, events);
        return done(events);
    },

    proposeUnion(game, cmd) {
        const { c, error } = other(game, cmd, cmd.with);
        if (error) return refuse(error);
        const why = unionError(game, cmd.country, c);
        if (why) return refuse(why);
        return asking(game, "union", cmd.country, c);
    },

    proposePeace(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.with);
        if (error) return refuse(error);
        if (!atWar(st, cmd.country, c)) return refuse(`you are not at war with ${c}`);
        if (isVassal(st, c)) return refuse(`${c} is a vassal: treat with its overlord`);
        const terms = { take: cmd.terms?.take ?? [], give: cmd.terms?.give ?? [], money: cmd.terms?.money ?? 0, makeSubject: cmd.terms?.makeSubject ?? null, becomeSubject: cmd.terms?.becomeSubject ?? null, release: cmd.terms?.release ?? [], posts: cmd.terms?.posts ?? [], seize: cmd.terms?.seize ?? [] };
        const bad = validateTerms(game, cmd.country, c, terms);
        if (bad) return refuse(bad);
        const events = [];
        if (isHuman(st, c)) return asking(game, "peace", cmd.country, c, { terms });
        if (!mayPropose(game, cmd.country, c, "peace")) return refuse(`you asked ${c} for peace less than 5 years ago`);
        notePropose(game, cmd.country, c, "peace");
        const a = peaceAnswer(game, c, cmd.country, terms);
        events.push({ type: "answer", day: st.day, country: c, from: cmd.country, what: "peace", accepted: a.accept, score: Math.round(a.score * 10) / 10, cost: Math.round(a.cost * 10) / 10 });
        if (a.accept) makePeace(game, cmd.country, c, terms, events);
        return done(events);
    },

    proposeAgreement(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.with);
        if (error) return refuse(error);
        const bad = agreementError(game, cmd, c, cmd.kind);
        if (bad) return refuse(bad);
        const years = isAlliance(cmd.kind) ? cmd.years ?? 10 : undefined;
        if (years !== undefined && !ALLIANCE_YEARS.includes(years)) return refuse("an alliance is for 10 or 20 years");
        const term = years !== undefined ? { years } : {};
        if (isHuman(st, c)) return asking(game, "agreement", cmd.country, c, { agreement: cmd.kind, ...term }, { agreement: cmd.kind });
        if (!mayPropose(game, cmd.country, c, cmd.kind)) return refuse(`you proposed that to ${c} less than 5 years ago`);
        notePropose(game, cmd.country, c, cmd.kind);
        const a = agreementAnswer(game, c, cmd.country, cmd.kind, years), events = [];
        events.push({ type: "answer", day: st.day, country: c, from: cmd.country, what: cmd.kind, ...term, accepted: a.accept, opinion: a.opinion, need: a.need, bar: a.bar });
        if (a.accept) sign(game, cmd.kind, cmd.country, c, events, years);
        return done(events);
    },

// a coalition (RULES.md §10, Coalitions): a defensive alliance against a warmonger both border, lapsing when it is one no more —
    // a computer answers as it answers another computer's, a person is asked
    proposeCoalition(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.with);
        if (error) return refuse(error);
        const why = coalitionError(game, cmd.country, c, cmd.against);
        if (why) return refuse(why);
        if (isHuman(st, c)) return asking(game, "coalition", cmd.country, c, { against: cmd.against }, { against: cmd.against });
        if (!mayPropose(game, cmd.country, c, "coalition")) return refuse(`you proposed a coalition to ${c} less than 5 years ago`);
        notePropose(game, cmd.country, c, "coalition");
        const a = agreementAnswer(game, c, cmd.country, "defensive"), events = [];
        events.push({ type: "answer", day: st.day, country: c, from: cmd.country, what: "coalition", against: cmd.against, accepted: a.accept, opinion: a.opinion, need: a.need, bar: a.bar });
        if (a.accept) signCoalition(game, cmd.country, c, cmd.against, events);
        return done(events);
    },

    // a trading post asked of a port's holder, for money paid when it is granted (RULES.md §10, Trading posts): a computer answers by
    // the price it sets (trade.js, postAnswer); a person is asked
    proposePost(game, cmd) {
        const st = game.state, id = Number(cmd.settlement), holder = st.settlements[id]?.owner;
        const { c, error } = other(game, cmd, holder);
        if (error) return refuse(error);
        // (a full port too: the money must outbid the post that paid least: trade.js, postPrice)
        const why = postError(game, cmd.country, id, { full: false }) ?? postShipsError(game, cmd.country, id);
        if (why) return refuse(why);
        if (atWar(st, cmd.country, c)) return refuse(`you are at war with ${c}: a post is won in a peace`);
        const money = Math.max(0, Math.floor(Number(cmd.money) || 0));
        if (st.countries[cmd.country].treasury < money) return refuse("you cannot pay that much");
        if (isHuman(st, c)) return asking(game, "post", cmd.country, c, { settlement: id, money }, { settlement: id });
        if (!mayPropose(game, cmd.country, c, "post")) return refuse(`you asked ${c} for a trading post less than 5 years ago`);
        notePropose(game, cmd.country, c, "post");
        const a = postAnswer(game, c, cmd.country, id, money), events = [];
        events.push({ type: "answer", day: st.day, country: c, from: cmd.country, what: "post", settlement: id, money, accepted: a.accept, price: a.price, opinion: a.opinion });
        if (a.accept) grant(game, cmd.country, c, id, money, events);
        return done(events);
    },

    // a post of 25 years in a small port, made a colony: the port ceded to the post's owner for money (RULES.md §10, Trading posts) —
    // a computer answers by its price, a person is asked
    proposeCharter(game, cmd) {
        const st = game.state, id = Number(cmd.settlement), holder = st.settlements[id]?.owner;
        const { c, error } = other(game, cmd, holder);
        if (error) return refuse(error);
        const why = charterError(game, cmd.country, id);
        if (why) return refuse(why);
        const money = Math.max(0, Math.floor(Number(cmd.money) || 0));
        if (st.countries[cmd.country].treasury < money) return refuse("you cannot pay that much");
        if (isHuman(st, c)) return asking(game, "charter", cmd.country, c, { settlement: id, money }, { settlement: id });
        if (!mayPropose(game, cmd.country, c, "charter")) return refuse(`you asked ${c} for a charter less than 5 years ago`);
        notePropose(game, cmd.country, c, "charter");
        const a = charterAnswer(game, c, cmd.country, id, money), events = [];
        events.push({ type: "answer", day: st.day, country: c, from: cmd.country, what: "charter", settlement: id, money, accepted: a.accept, price: a.price, opinion: a.opinion });
        if (a.accept) charter(game, cmd.country, c, id, money, events);
        return done(events);
    },

    // the holder ends a trading post in its port: it breaks an agreement (RULES.md §10)
    cancelPost(game, cmd) {
        const st = game.state, id = Number(cmd.settlement), p = postAt(st, id, cmd.owner);
        if (!p || st.settlements[id]?.owner !== cmd.country) return refuse(`there is no trading post of ${cmd.owner}'s in a port of yours at ${cmd.settlement}`);
        const events = [];
        endPost(game, id, p.owner, events, "cancelled");
        punishBreak(game, cmd.country, events, p.owner);
        evictClosed(game, events);
        return done(events);
    },

    // its owner gives a trading post up: nothing broken
    abandonPost(game, cmd) {
        const st = game.state, id = Number(cmd.settlement);
        if (!postAt(st, id, cmd.country)) return refuse(`you have no trading post at ${cmd.settlement}`);
        const events = [];
        endPost(game, id, cmd.country, events, "abandoned");
        evictClosed(game, events);
        return done(events);
    },

    breakAgreement(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.with);
        if (error) return refuse(error);
        const kind = cmd.kind;
        if (!["defensive", "military", "guarantee", "pact", "truce"].includes(kind)) return refuse(`no agreement ${kind} to break`);
        const mine = (x) => x.kind === kind && (kind === "guarantee" ? x.a === cmd.country && x.b === c : (x.a === cmd.country && x.b === c) || (x.a === c && x.b === cmd.country));
        if (!st.agreements.some(mine)) return refuse(`there is no such ${kind} between you and ${c}`);
        removeAgreements(game, mine);
        const events = [{ type: "ended", day: st.day, country: cmd.country, with: c, kind }];
        punishBreak(game, cmd.country, events, c);
        evictClosed(game, events);
        return done(events);
    },

    // the country that gives military access may cancel at any time; that is not breaking an agreement
    cancelAccess(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.with);
        if (error) return refuse(error);
        if (!hasAgreement(st, "access", cmd.country, c)) return refuse(`you give ${c} no military access`);
        removeAgreements(game, (x) => x.kind === "access" && x.a === cmd.country && x.b === c);
        const events = [{ type: "ended", day: st.day, country: cmd.country, with: c, kind: "access" }];
        evictClosed(game, events);
        return done(events);
    },

    demandSubject(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.target);
        if (error) return refuse(error);
        if (!["vassal", "protectorate"].includes(cmd.kind)) return refuse("ask for a vassal or a protectorate");
        if (atWar(st, cmd.country, c)) return refuse(`you cannot demand this of ${c} while at war: make it a term of the peace`);
        if (neverSubject(game, c)) return refuse(`${c} will be no one's subject`);
        const upgrade = overlordOf(st, c) === cmd.country && st.countries[c].subjectKind === "protectorate" && cmd.kind === "vassal";
        if (overlordOf(st, c) && !upgrade) return refuse(`${c} is already ${overlordOf(st, c) === cmd.country ? "your subject" : "a subject"}`);
        if (!upgrade && !demandReach(game, cmd.country, c)) return refuse(`${c} borders neither you nor your subjects${game.map.scenario.demandBridgeYears ? ` of ${game.map.scenario.demandBridgeYears} years` : ""}: a subject is demanded only of a neighbour`);
        if (wouldCycle(st, c, cmd.country)) return refuse(`${cmd.country} is itself a subject of ${c}'s side: there can be no ring of overlords`);
        const events = [];
        if (isHuman(st, c)) return asking(game, "demand", cmd.country, c, { subject: cmd.kind }, { subject: cmd.kind });
        if (!mayPropose(game, cmd.country, c, `demand-${cmd.kind}`)) return refuse(`you asked ${c} for that less than 5 years ago`);
        notePropose(game, cmd.country, c, `demand-${cmd.kind}`);
        // a refusal is already an event of its own
        if (demandSubject(game, cmd.country, c, cmd.kind, events)) events.push({ type: "answer", day: st.day, country: c, from: cmd.country, what: `to become its ${cmd.kind}`, accepted: true });
        return done(events);
    },

    proposeEmpire(game, cmd) {
        const st = game.state, needed = game.map.scenario.empire?.needed;
        if (!needed) return refuse("this scenario has no plain proposal of the Empire");
        if (st.memory.empire[cmd.country]) return refuse("you may propose the Empire only once, ever");
        const held = hreSettlementsOf(game, cmd.country);
        if (held < needed) return refuse(`you must control at least ${needed} settlements inside the Empire; you hold ${held}`);
        const events = [];
        proposeEmpire(game, cmd.country, events);
        return done(events);
    },

    // a candidate promises an elector money for its vote (RULES.md §10, The Emperor): kept until the election, paid then — 0 takes
    // the promise back
    promise(game, cmd) {
        const st = game.state, settlement = Number(cmd.elector), money = Number(cmd.money);
        const why = promiseError(game, cmd.country, settlement, money);
        if (why) return refuse(why);
        const mine = (st.empire.promises[cmd.country] ??= {});
        if (money > 0) mine[settlement] = money; else delete mine[settlement];
        if (!Object.keys(mine).length) delete st.empire.promises[cmd.country];
        return done([{ type: "promised", day: st.day, country: cmd.country, settlement, money, to: electorsOf(game).find((e) => e.settlement === settlement).holder }]);
    },

    // whom a person's electors vote for — every vote it holds alike; null leaves it to the formula a computer elector follows
    electorVote(game, cmd) {
        const st = game.state, c = cmd.candidate ?? null;
        if (!st.empire) return refuse("this scenario has no Emperor");
        if (!electorsOf(game).some((e) => e.holder === cmd.country)) return refuse("you hold no elector's vote");
        if (c !== null && !candidatesOf(game).includes(c)) return refuse(`${c} does not stand`);
        if (c === null) delete st.empire.choices[cmd.country]; else st.empire.choices[cmd.country] = c;
        return done();
    },

    // the Emperor's next reform, put to the electors at once
    proposeReform(game, cmd) {
        const why = reformError(game, cmd.country);
        if (why) return refuse(why);
        const events = [];
        proposeReform(game, cmd.country, events);
        return done(events);
    },

    // how a person votes on reforms in the Diet — as a German state, and with any electors' votes it casts: yes, no, or (null) as
    // a computer would
    reformVote(game, cmd) {
        const st = game.state, yes = cmd.yes === undefined ? null : cmd.yes;
        if (!st.empire) return refuse("this scenario has no Emperor");
        if (!isGermanState(game, cmd.country) && !electorsOf(game).some((e) => e.holder === cmd.country)) return refuse("you have no seat in the Diet");
        if (yes !== null && typeof yes !== "boolean") return refuse("vote yes or no, or leave it to the formula");
        if (yes === null) delete st.empire.reformChoices[cmd.country]; else st.empire.reformChoices[cmd.country] = yes;
        return done();
    },

    // the imperial ban: a war of execution on a German warmonger
    ban(game, cmd) {
        const why = banError(game, cmd.country, cmd.target);
        if (why) return refuse(why);
        const events = [];
        banWar(game, cmd.country, cmd.target, events);
        return done(events);
    },

    // a vassal of 10 years becomes part of its overlord's country (RULES.md §10, Integration): a computer's vassal has no say, a
    // person's is asked — and the conditions must still hold when they say yes
    integrate(game, cmd) {
        const st = game.state, { c, error } = other(game, cmd, cmd.target);
        if (error) return refuse(error);
        const why = integrateError(game, cmd.country, c);
        if (why) return refuse(why);
        if (isHuman(st, c)) {
            if (st.offers.some((o) => o.kind === "integrate" && o.from === cmd.country && o.to === c)) return refuse(`you have asked ${c} already: it has 6 months to answer`);
            return done([ask(game, "integrate", cmd.country, c)]);
        }
        const events = [];
        integrate(game, cmd.country, c, events);
        return done(events);
    },

    // a human's answer to a question: a call to arms, a proposal, a demand, the Empire, integration, a union
    answerOffer(game, cmd) {
        const st = game.state, offer = st.offers.find((o) => o.id === cmd.id);
        if (!offer) return refuse(`no question ${cmd.id}`);
        if (offer.to !== cmd.country) return refuse("that question was not put to you");
        // a yes to a union that can no longer be (one of the two has united meanwhile, or is near victory): said so, and still asked
        if (offer.kind === "union" && cmd.accept) { const why = unionError(game, offer.from, offer.to); if (why) return refuse(why); }
        st.offers = st.offers.filter((o) => o !== offer);
        const events = [], accept = Boolean(cmd.accept);
        events.push({ type: "answer", day: st.day, country: offer.to, from: offer.from, what: offer.kind === "agreement" ? offer.agreement : offer.kind, accepted: accept });
        if (offer.kind === "call" && offer.defender) {
            // the Emperor called to defend the Empire: refusing costs the crown 10 authority (RULES.md §10, The Emperor)
            if (accept) { if (callStands(game, offer)) defendEmpire(game, offer.to, offer.from, offer.enemy, events); }
            else if (st.empire?.emperor === offer.to) refuseDefence(game, offer.to, offer.from, offer.enemy, events);
        } else if (offer.kind === "call" && (offer.execution || offer.circle)) {
            // the crown's call to a war of execution or of the Circles: a yes joins, a no costs nothing
            if (accept && callStands(game, offer)) joinWar(game, offer.to, offer.side, offer.from, offer.enemy, events);
        } else if (offer.kind === "call") {
            if (accept) { if (callStands(game, offer)) joinWar(game, offer.to, offer.side, offer.from, offer.enemy, events); }
            else {
                removeAgreements(game, (x) => x.kind === "military" && ((x.a === offer.to && x.b === offer.from) || (x.a === offer.from && x.b === offer.to)));
                events.push({ type: "ended", day: st.day, country: offer.to, with: offer.from, kind: "military" });
                evictClosed(game, events);
            }
        } else if (offer.kind === "coalition") {
            // as things stand now: still a warmonger, still bordering it, not allied meanwhile
            if (accept && !coalitionError(game, offer.from, offer.to, offer.against)) signCoalition(game, offer.from, offer.to, offer.against, events);
        } else if (offer.kind === "agreement") {
            if (accept && !isVassal(st, offer.from) && !agreementError(game, { country: offer.from }, offer.to, offer.agreement)) sign(game, offer.agreement, offer.from, offer.to, events, offer.years);
        } else if (offer.kind === "post") {
            // as things stand now: a post still to be had, the money still there, not at war
            // (and its ships still there)
            if (accept && !postError(game, offer.from, offer.settlement, { full: false }) && !postShipsError(game, offer.from, offer.settlement) && st.settlements[offer.settlement]?.owner === offer.to && !atWar(st, offer.from, offer.to)
                && st.countries[offer.from].treasury >= offer.money) grant(game, offer.from, offer.to, offer.settlement, offer.money, events);
        } else if (offer.kind === "charter") {
            if (accept && !charterError(game, offer.from, offer.settlement) && st.settlements[offer.settlement]?.owner === offer.to && st.countries[offer.from].treasury >= offer.money)
                charter(game, offer.from, offer.to, offer.settlement, offer.money, events);
        } else if (offer.kind === "peace") {
            if (accept && atWar(st, offer.from, offer.to) && !isVassal(st, offer.from) && !isVassal(st, offer.to) && !validateTerms(game, offer.from, offer.to, offer.terms)) makePeace(game, offer.from, offer.to, offer.terms, events);
        } else if (offer.kind === "demand") {
            // at war with the demander by now: a yes would end the war with no peace — it counts as a refusal
            if (accept && atWar(st, offer.to, offer.from)) st.memory.refused[`${offer.to}>${offer.from}`] = st.day;
            else if (accept && !(overlordOf(st, offer.to) && offer.subject === "protectorate")) takeSubject(game, offer.to, offer.from, offer.subject, events);
            else if (!accept) st.memory.refused[`${offer.to}>${offer.from}`] = st.day;
        } else if (offer.kind === "union") {
            // as things stand now, not as they stood when it was asked
            if (accept) { const into = unionInto(st, offer.from, offer.to); unite(game, into, into === offer.from ? offer.to : offer.from, events); }
        } else if (offer.kind === "integrate") {
            if (accept && !integrateError(game, offer.from, offer.to)) integrate(game, offer.from, offer.to, events);
        } else if (offer.kind === "empire") {
            // one that has become someone's subject since it was asked has nothing to give: its yes changes nothing; one at
            // war with the proposer by now cannot end the war by it: its yes counts as a refusal, and it joins the League
            if (accept && atWar(st, offer.to, offer.from)) refuseEmpire(game, offer, events);
            else if (accept) { if (!st.countries[offer.to].overlord) setSubject(game, offer.to, offer.from, "protectorate", events); }
            else refuseEmpire(game, offer, events);
        }
        return done(events);
    },
};
