// The engine's public face: what the server, the browser, tests and tools import. The engine runs the same in
// Node and the browser (design.md, "The engine"): no Node-only or browser-only APIs, no clock, no Math.random.

export { Game, replay, resume } from "./game.js";
export { fingerprint } from "./hash.js";
export { COMMAND_TYPES, applyCommand } from "./commands.js";
export { RULES_VERSION, FORMAT, isIndies, atWar, armiesAt, armiesOf, armsOf, armyList, canEnter, capitalsOf, fleetList, fleetsOf, isCore, isFriend, isGermanState, isRebel, ownerOf, reformPassed, settlementsOf } from "./state.js";
export { agreementsBetween, allied, alliesOf, friendly, grantsAccess, guarantorsOf, hasAgreement, isVassal, overlordOf, subjectKind, subjectsOf, wouldCycle } from "./relations.js";
export { ALLIANCE_YEARS, BAR, NEAR_VICTORY, agreementAnswer, betrayalPenalty, nearVictory, areRivals, isAlliance, subjectPrice, subjectChance, bordering, demandChance, militaryPowerOf, need, neighboursOf, opinion, peaceAnswer, peaceCost, sizeOf, toTheEnd, warScore } from "./opinion.js";
export { COALITION_SCORE, coalitionError, GUARANTEE_DAYS, OFFER_DAYS, PACT_DAYS, PROPOSAL_DAYS, TRUCE_DAYS, germanStates, hreSettlementsOf, INTEGRATE_DAYS, integrateDays, integrateError, integratePrice, mayPropose, outOfReach, subjectWarmonger, withinDemandReach, demandReach, unionError, unionInto, validateTerms, warJoiners } from "./diplomacy.js";
export { GAME_LENGTHS, LONG_HOLD_DAYS, LONG_SHARE, SHORT_FROM, SHORT_SHARE, checkVictory, lengthsFor, longTarget, scores, shortTarget, victoryFor, victoryOf } from "./victory.js";
export { TRAINING_SHARE, TRIBUTE, peopleCeiling, peopleRoom, armyCapOf, hireRoom, mercenaryCapOf, mercenaryCompanies, armySoldiersOf, economyOf, trainingRoom, manpowerOf, mercenariesOf, navyCapOf, ownedBy, popOf, rebelsOf, soldiersOf, techCost } from "./economy.js";
export { spiceTaker, blockaded, contested, crossable, crewAtSea, fleetPower, shipCount, shipsIn, straitClear, voyage } from "./naval.js";
export * from "./costs.js";
export { COLONY_PRICE, COLONY_SETTLERS, COLONY_YEARS, colonyError, colonyPrice, coloniesOf, isOpenSite } from "./colony.js";
export { OUTBID, POSTS_A_PORT, POST_MAX, POST_MONEY, POST_SPICE_SHARE, hasOpenPost, postAt, postError, postOpen, postPrice, CHARTER_YEARS, charterError, charterPrice, postShipsError, postToClose, postsAllowed, postsAt, postsOf, seizeError, spiceShares } from "./trade.js";
export { CONVERT_LIBRARY_YEARS, CONVERT_YEARS, MISSION_YEARS, inquisitionError, missionChance, missionError, missionPrice, missionSlots, missionsAllowed, sendsMissions } from "./missions.js";
export { HISTORY_AHEAD, HISTORY_WINDOW, dueYear, eventsOf, historyFor, leadEventError, reliefError, reliefPrice, testOf } from "./history.js";
export { leadUprisingError } from "./lead.js";
export { unrestNow } from "./events.js";
export { NOMAD_GUNS, NOMAD_LEVY, NOMAD_TAX, NOMAD_WALLS, SETTLE_TOWNS, gunsAround, isNomad, landNeighbours, nomadLevy, settleError } from "./nomads.js";
export { COMMERCE_FROM, COMMERCE_GROWTH, COMMERCE_MAX, COMMERCE_UNREST, COMMERCE_UNREST_YEARS, commerceAllowed, commerceBonus, commerceError, commerceUnrest, lawAllowed, marketsNeeded } from "./commerce.js";
export { RIVAL_BONUS, RIVAL_MAX, SPREAD_FLOOR, SPREAD_SHARE, contactsOf, librariesByShare, researchRules, rivalBonus, rivalsOf, spreadShare, techFrom, techsOf, gunClosed, gunpowder, needsMet, techsFor, techsIn } from "./research.js";
export { CREW_PER_CANNON, WEAPONS, MULTIPLIER, menOf, militaryPower, power } from "./army.js";
export { COOLDOWN_DAYS } from "./battle.js";
export { besiegedIn, siegeDays, situation, wallDefence } from "./fighting.js";
export { positionOf, progress, routeFor } from "./movement.js";
export { OCEAN_FROM, isOcean, mayEnter, oceanOpen } from "./naval.js";
export { lackedArms, learnableArms } from "./arms.js";
export { START_YEAR, YEAR_DAYS, MONTH_NAMES, dateOf, dayOf, formatDate, longDate, parseDate } from "./calendar.js";
export { NAME_MAX, describeEvent, eventCountries, placeName, settlementName, townNameError } from "./text.js";
export { buildMap, isVoyage, legKey, portsInReach } from "./map.js";
export { boundTo, CANDIDATE_GERMAN, CAPITULATION_DAY, DEATH_CHANCE, INTERREGNUM_DAYS, PROMISE_MAX, PROMISE_MONEY, candidatesOf, electorScore, electorsOf, promiseError, voteBetween, voteOf, BAN_COST, BAN_WARMONGER, REFORMS, banError, dietVotes, hasReform, reformError, reformsPassed } from "./empire.js";
export { isHeir, proclaimCheck } from "./regions.js";
export { withMemo } from "./memo.js";
export { REFORMATION_DAY, RELIGIONS, RELIGION_NAMES, reformationError, coringDays, faithGap, faithOpinion, faithRegard, faithUnrest, landReligion, religionOf } from "./religion.js";
