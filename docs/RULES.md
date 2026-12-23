# MITTELEUROPA 1440
### Real-time grand strategy — current ruleset

> **Scenario scaling.** `x` is a per-scenario cost multiplier. `x1.5MR` means `x × 1.5M` R.
> `x` applies to **tech costs, starting treasury, the flat R bonus, the sharpshooter and cannon
> counts in combat and the ships needed to cross a strait** (§5, §6, §8; a scenario may give its own number of ships instead, as
> World 1440 does: 10, its x raised to slow research and not shipping) — never to shop prices.
> Each scenario sets its own `x`; the Central Europe: Balanced scenario is in [SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md).
> **Money and R** are in the same unit as `M`: 0.1M is 100,000.
> Town and city populations (10K / 20K) are the same in every scenario; what changes between
> scenarios is the map, country sizes, costs, coring, and the victory condition.

---

## 1. TIME

| Game time | Real time |
|---|---|
| 1 day | 0.1s |
| 1 month | ≈3.04s |
| **1 year** | **36.5s** |
| 100 years | ≈61 min |

Start **1440 AD**. The calendar has **365 days** with the usual months and no leap years. "The
start of each month" is its 1st; "the start of each year" is 1 January.

**Single player:** free pause, and four speeds: ½×, 1× (the table above), 2× and 4×. The speed changes only how
fast the days go by, never what happens in them. Leaving pauses the game, and it can be resumed later, at 1×.
**Multiplayer:** up to **4 human players**; the computer runs every other country. For the first
minute the clock stands still while players look around and give their first orders. After that
the game **pauses only by vote**: a player asks, and the game runs on while the others answer, for 10 seconds at most; it
stops once **more than half of the players here** say yes — the one asking counts as a yes, and players away do not count (of
two, both; of three or four, two or three; alone here, at once). A request turned down may not be made again by the same
player for a minute. While paused, orders are given as in the first minute, and **any player continues the game** when they
like, asking no one: the clock starts again 3 seconds later. A pause has no time limit; when every player has left, it ends,
and the game waits for them as below.

- **A player who disconnects** is replaced at once by a **caretaker**. It defends with the
  armies the country already has and joins wars its allies call it into, but buys nothing,
  declares no war, makes no peace and signs no agreement. After **2 minutes** away the full
  computer player takes over. A player who comes back takes their country back at once.
- **A game nobody is in waits.** When every player is away (lost connection, closed the page, a restart of the server),
  the clock stops and the game waits **10 minutes** for one of them; the first back sets it going again, and the others can
  still come back later. A player may rejoin a game going on at any time, and has their country back at once.
- **The game ends when no human player is left** — every one has quit, or nobody came back within those 10 minutes. If any of them had been eliminated, it ends **finished**, with no winner, and the people are placed by how
  long they lasted: the last to leave as still in (first among them), then the eliminated, the later to fall first, then any
  who quit earlier. Otherwise it is **abandoned**: no winner and no places.

---

## 2. ECONOMY

Every **town** (red circle) starts at **10,000 pop**; every **city** (red square) at **20,000**.

```
civilians        = pop − soldiers − rebels (§11), spread over your settlements in proportion to their pop
settlement money = (core civilians × tax + non-core civilians × tax ÷ 2 + 7000 per Workshop)
                   × (1 + 15% if it has a Market)           (Workshops and Markets, §3)
                   × compliance, for a settlement not core  (Conquest, below: 0% the day it falls, 100% after 20 years)
                   + 10,000 for each capital you hold      (the court: the same for every country; a union has several, §10)
                   × (1 − your conscription law's income penalty, §9)

money per year   = settlement money
                 − soldiers × 5      (cannon crew, ship crew at sea and sharpshooters count as soldiers)
                 − mercenaries × 15  (§8)
                 − loan interest     (8% a year of what you owe)
                 + tribute you receive − tribute you pay (§10)
                 + bank interest
```

**The capital's 10,000** is the same for a country of two towns as for one of forty — a quarter of a small country's money
at the start, a rounding error for an empire — and is not taxed: a higher tax does not raise it, nor does a Market. A subject
pays no tribute on it (§10). A country that has lost its capital has none until it names another.

**Paid monthly.** Every amount given per year — money, upkeep, interest, tribute, research (§4)
and population growth — is paid at the start of each month, a twelfth at a time.

The conscription penalty cuts **settlement money only**, before upkeep is paid — never upkeep,
bank interest or tribute (§10). A subject pays its overlord a share of its money per year *before* its own tribute is counted.

**Tax.** You set the tax from **2 to 3** in steps of 0.1. Every country starts at **2**, the
normal rate, and you may move it at any time. Each core civilian pays `tax` a year and each
non-core civilian half of it, so tax 3 brings in 50% more than tax 2 (a Workshop's flat 7000 does
not change). A scenario may say a country's treasury sees only a **share** of what its people pay (its SCENARIO.md, *Revenue*):
its tax then brings in that share of the rest's — Ming's land tax was light, fixed, and much of it never reached Beijing.
Taxing above 2 risks a **peasant uprising** (§11), rolled each year on your
**average tax over the past year** — lowering it just before the roll does not help:
```
uprising chance per year = (average tax − 2)² × 25%   + the law's unrest (§9): +5% Mass levy, +15% Scrape the barrel
                           + the unrest of faith (Religion, below): up to +10%, and +5% for 5 years after the Reformation
                           + 5% for 10 years after the Inquisition (Converting, below)
```

| Tax | Settlement money | Uprising chance per year |
|---|---|---|
| **2** | normal | **0%** |
| 2.2 | +10% | 1% |
| 2.4 | +20% | 4% |
| 2.5 | +25% | 6.25% |
| 2.6 | +30% | 9% |
| 2.8 | +40% | 16% |
| **3** | **+50%** | **25%** — about one every 4 years |

**Soldiers are still people, but earn nothing.** A serving soldier stays in your population — they
count toward growth and come home when disbanded — but while serving they farm and trade nothing:
they pay no tax, and cost upkeep on top. Every man who counts as a soldier in the upkeep line
above (men in training, cannon crew, ship crew at sea and sharpshooters too) is left out of
`civilians`. A soldier therefore costs **7 a year** at tax 2 — 5 upkeep and 2 in lost tax. Only
death (below) takes them out of the population.

**Pop growth:** +1% per year, **+0.5%** more if on a river or coast — halved under Mass levy, none under Scrape the barrel (§9).
A scenario may set a **ceiling** (World 1440): a multiple of each town's people of the start — one for inland towns, a higher one for
those on a river or coast, or a region's own for all its towns (World 1440: India, Korea and Japan) — near which growth slows, by the
share of it still empty, and at which it stops (a colony's start counts as 10,000, or colonies have a number of their own). It may also hold the towns of the peoples without immunity, once their epidemic has
begun (§11, *The Great Dying*), to what its thirty years leave of their people of the start. Buying people brings a town no further
than its ceiling; people brought past it otherwise stay, and just do not grow.

**Casualties cost population.** Every soldier who dies is removed from your population, not
just from the army — whether killed in battle, by sharpshooters, in a lost storm, by lack of
supply (§8) or by disease in a siege (§6). Each lost cannon also kills its **10 crew**, and each
ship sunk at sea kills its **50 crew**. Sharpshooters count too — each one killed when its post
is stormed or its pass is lost (§8) is one person lost. The loss is spread across all settlements
you own **in proportion to their population**, so a 20K city loses twice as many people as a 10K
town. No settlement falls below **1,000 people** this way (nor by the settlers a colony takes, §2 *Colonies*): what one cannot give
goes to the rest the same way, and what none can give is not taken — a country bled white keeps its towns' last thousand each, and a
town is never left empty for good. Lost people come back
only through growth or **Buy people** — which brings a town to 20,000 people at most and a city to 40,000, twice their people of the
start (§3): bought people go to your settlements in proportion to their people, none past its ceiling, what one cannot take to the
rest; a purchase they have no room for is refused. Growth (§2) goes on past it.
**Mercenaries** are the exception: they are foreigners, and their dead cost you no people (§8).

**Coring.** A settlement's people grow **compliant** with you as you hold it: from 0% when you take it to **100% after 20
years** (longer for people of another faith: Religion, below). Only then may you buy it a **Courthouse**, and it becomes core at once. Special coring (see
[Special coring](../scenarios/mitteleuropa/SCENARIO.md#special-coring)) waives both. Some regions make a **new state** when
proclaimed (*Becomes* in the scenario): the country takes its name, and its own code and colour on the map, for the rest of the
game — the same country, with all it had. Proclaiming another such region later renames it again; one without changes nothing.
Where the scenario names a region's **heirs** (*Heirs*: countries, or faiths), only an heir takes the new name — anyone else who
proclaims it gains the cores and keeps its own (World 1440: Ming may proclaim the Mongol Empire, but stays Ming). A region may **need only part of
itself** (*Needs* in the scenario: the Roman Empire of Europe 1440 needs Rome, Constantinople and 100 of its 299 settlements): proclaimed
with that part, **every** settlement of it becomes your core, held or not — each you take later is core the day it falls, and pays
in full. And a region may be **the Emperor's alone** (the Kaiserreich of Europe 1440): only the Emperor may proclaim it, with Imperial
Authority at least as the scenario says, and proclaiming it makes the imperial crown **hereditary** (§10).

**Nomads.** A scenario may name **nomad** peoples (World 1440: the Great Horde, the Uzbeks, Moghulistan, the Oirats, the Northern
Yuan, the Tuareg) in its SCENARIO.md (*Nomads*): peoples of the herds, not the fields. Their land pays **three quarters of the tax**
(workshops and the capital's own money in full); they raise **1.5 times the men** under any law (§9) — until **arquebuses** are known
by **half their neighbours by land** (checked on the first of each month), when their horsemen lose that edge for good: the far steppe
keeps it long after the Volga — and they are poor at taking walls: **storming** a walled
town, its defence counts **twice**, and a **siege** of one lasts **twice as long** (§6). A nomad people holding **5 settlements** may
**settle down**, for good: full tax, and the levies and sieges of everyone else.

**Colonies.** A scenario may have **colony sites** (World 1440: Quebec, Port Royal, Plymouth, New Amsterdam, St Augustine, Bahia,
Recife, São Vicente, Buenos Aires, Luanda, Cape Town, Mozambique Island, Fort Dauphin, Okhotsk on the coasts; Tomsk, Mangazeya and Yakutsk
inland, in Siberia): empty places on unheld land, drawn
as an empty marker on their own small land, with the unheld land about it — its **hinterland** — drawn in the founder's colour once it
is founded (only a picture: the score and the rules count the town). A site is **no one's**: no army enters it, no one counts it, it is no settlement until a
country **founds a colony** there. Founding takes **10 ships of your own in the site's sea zone** (as many as a strait's crossing
needs: §8) — or, **by land**, a settlement of yours on a road to the site, the only way to an inland one (Tomsk from Chimgi-Tura, Yakutsk
from Tomsk; the roads across the taiga are a year's march each); a coastal site by land only from a **colony** of yours (Okhotsk from
Yakutsk), not from a town of the people next door — **200,000** money and **100,000 more for each colony you hold**, and **2,000 of your people** as its settlers (your
country must have at least 10,000); **one colony every 5 years**; not before the year the scenario gives the site (World 1440: 30 years before its
founding in history); not a people
without steel (§5, Arms). The site becomes a **town of yours at once**, core, of your faith, with its 2,000 people, **behind walls** — the fort
every colony was (§6) — and grows **3% a year** until it has 10,000 people, the settlers who keep coming; then like any other. Victory's numbers (a long or short game's share of the map) count the map's towns, not its sites.

**Conquest.** A captured settlement is held from the day it falls: the 20 years start again, its
courthouse is lost, and any soldiers or mercenaries still being raised in it are cancelled (§8). It pays as its people
grow compliant: nothing the day it falls, a quarter of what it would pay as your core after 10 years, half after 20 (of another faith, longer) — and all
of it once a Courthouse makes it core. Your own core retaken pays in full at once. It
keeps its walls, library, workshop and market. It **stays core for every country that had it core**,
so retaking it makes it core again at once. Every settlement starts core for its holder alone — unless the scenario says
otherwise (*Cores*: World 1440's Rouen, England's since 1419 but France's core), when it starts as a conquest held since the year
given.

**Religion.** Each country has a faith — Catholic, Orthodox, Hussite or Sunni, and from 1517 Protestant; on a world map also Shia, Hindu,
Buddhist, Confucian or Traditional (the old faiths of Africa and the Americas) — given by its scenario
([Religions](../scenarios/europe-1440/SCENARIO.md#religions)); a settlement's people have the faith of the country that held it in 1440, unless the scenario gives them their own — the
Orthodox of the Ottoman Balkans or of Lithuania's Ruthenian lands, the Greeks under Venice.
Two faiths regard each other by one number, which the computer adds to its opinion (§10):

|  | Catholic | Orthodox | Hussite | Sunni | Protestant |
|---|---|---|---|---|---|
| **Catholic** | +15 | −10 | −20 | −25 | −25 |
| **Orthodox** | −10 | +15 | 0 | −20 | 0 |
| **Hussite** | −20 | 0 | +15 | −15 | +10 |
| **Sunni** | −25 | −20 | −15 | +15 | −5 |
| **Protestant** | −25 | 0 | +10 | −5 | +15 |

The faiths of a world map regard the others so — every pair not listed is 0, and a faith regards itself +15:

| Faith | Regards |
|---|---|
| **Shia** | Sunni −15 · Catholic −25 · Orthodox −20 · Hussite −15 · Protestant −5 · Hindu −15 · Buddhist −10 · Confucian −5 · Traditional −10 |
| **Hindu** | Sunni −15 · Shia −15 · Catholic −10 |
| **Buddhist** | Sunni −10 · Shia −10 · Catholic −10 · Confucian +5 |
| **Confucian** | Sunni −5 · Shia −5 · Catholic −10 · Protestant −5 · Buddhist +5 |
| **Traditional** | Catholic −15 · Protestant −10 · Orthodox −10 · Sunni −10 · Shia −10 |

**The Reformation.** From **31 October 1517** a Catholic or Hussite country may **adopt the Reformation**, once and for good:
it turns **Protestant**, and so do the people of its **core** settlements of its old faith — land it holds that is not core keeps
its faith. The church lands bring **a year of its settlement money** at once, and for **5 years** its chance of a peasant uprising
is **5% a year** higher (§11). Its standing changes with its faith (the table above): Catholics think the worse of it, Protestants
the better. The computer adopts it only where it was adopted: a country most of whose core land lay in 1440 in a country its scenario says
leans to it, the likelier as its neighbours turn, less each year and not from 1600 — never a bulwark of the Church its scenario
names, and never for a person's country it looks after. A person may adopt it at any time from 1517.

People of another faith are slower to accept you. Their **gap** is the pair's number ÷ −25, from 0 to 1 — 0 for the same
faith or a pair at 0, 1 for Catholic and Sunni, 0.4 for Catholic and Orthodox. A settlement not core for you takes
**20 × (1 + gap) years** to grow fully compliant — up to 40 — and pays by the same longer clock (a quarter of a core's after half
of it); only then may a Courthouse make it core. And each year your chance of a peasant uprising (§11) rises by
**10% × the sum of the gaps of your settlements not core for you ÷ all the settlements you hold** — +3.3% for a realm a third
of whose land is Catholic and not yet core under a Sunni ruler — half that for a country its scenario names tolerant (World 1440: the
Ottomans' millets). Once core, the land is yours like any other: its faith no
longer matters. A scenario without religions has none of this; of the scenarios, only Europe 1440 gives them.

**Converting** — only where a scenario says *Missionaries may be sent* (World 1440). A settlement's people change faith three ways:

- **By themselves.** A town of the **Traditional** faith held by a Christian or Muslim country takes its holder's faith after
  **25 years** held, **15** with a library — as the Americas, the Canaries and the Philippines did. No dice, no price; checked each
  1 January.
- **Missionaries**, sent by a Christian or Muslim country — the orders, the Sufis — or by a Buddhist one to Traditional towns only
  (the Mongols' conversion, 1578); a Hindu or Confucian country sends none. On a town of your own of another faith: they cost **a year of its tax** (its share of your settlement money),
  **20,000** at least, work **5 years**, and then the dice decide (the table below) — the town takes your faith, or the mission
  failed and none may try there again for **10 years**. You may have **one mission for every ten towns**, one at least; a town lost,
  or of your faith by then, ends its mission without a throw.
- **The Inquisition**, for the countries and years the scenario lists (World 1440: Castile from 1478, Aragon 1484, Portugal 1536,
  the Papal States 1542) — standing for the forced baptisms and expulsions of the age as much as for the tribunals themselves:
  Granada's Muslims baptised in 1502, the Moriscos expelled in 1609. On a town of your own of another faith, **once a year**: it takes your faith at once, for certain — but
  **a tenth of its people** are lost, expelled or fled, your chance of a peasant uprising is **5% higher for 10 years** (§11), and
  every country of the victims' faith thinks **15 the worse of you for 20 years** (§10).

The missionaries' chance, **+10%** with a library or a university in the town, **+10%** for a town you have held 20 years if
it is Traditional or of your own family (long rule did not convert India or the Balkans), **−10%** while you are at war with a
country of its faith (as the dice are thrown), **−5%** for each mission that failed there before — a town that keeps refusing
stays itself:

| Its people are | Chance |
|---|---|
| Traditional | 70% |
| of the same family as you — another Christian church, the other Islam | 35% |
| Hindu or Buddhist, or anything else not listed | 8% |
| Muslim and you Christian, or Christian and you Muslim | 5% |
| Confucian | 3% |

The computer sends missionaries where the chance is best, when the price is no more than a quarter of its treasury — never to a
Traditional town that will take its faith by itself within 10 years — and uses its
Inquisition, when at peace, on its largest town of another faith — never a Traditional one, which it leaves to the years and the
missionaries.

**Names.** A town goes by the name its holder gives it. A scenario may list the names its holders used (World 1440: Constantinople
as Istanbul under the Ottomans, Tenochtitlan as Mexico under Castile), and you may give a town of your own any name — 1 to 24
letters, with spaces, apostrophes, hyphens and full stops — **once a year** a town; everyone sees it. It is the town's name while
you hold it: taken, it goes by its new holder's name, or its own, and by yours again if you take it back. You may rename **your
country** too, by the same rules, **once a year**, and never to another country's name: the name only — its code, the label on the map
and everything else stay (a new state proclaimed later names it as it would anyone, §2). A name that is offensive is refused.

**A commercial economy** — only where a scenario's *Society* says it may be adopted (World 1440). From **1500**, a country with a
**market in a quarter of its settlements** (rounded up) may adopt it, once and for good — but not a people without steel (§5,
*Arms*), until it has learnt it: the end of serfdom and of the feudal levy,
the peasants' dues turned into rents and wages. Then:

- its **tax yields 2% more for each whole year since**, up to **+50%** (25 years) — the tax only, under any share its scenario gives
  it (*Tax*: Ming's stays light), not workshops, capitals or silver;
- the **Feudal levy** is no longer a law it may have (§9): under it, the country goes over to a **Standing army** at once, whatever its
  last change of law;
- for **10 years** its chance of a peasant uprising is **10% a year** higher (§11): the peasants and the lords who lost their dues.

Everyone sees who has adopted it, and when. The computer adopts it at peace and out of debt: at once in a country its scenario says
it took hold in (*Where commerce took hold*), elsewhere from 1575 at 1% a year — never for a person's country it looks after. A person
may adopt it at any time it may be.

**Bank:** deposits earn `0.25% per month` interest (≈3%/year compounded). Withdraw any time.
Bank interest is **money only** — it never goes to research (§4).

Interest is added to the deposit each month, so it compounds.

**Loans.** Bankers lend to princes — not to a people without steel (§5, Arms), nor keep its money. You may borrow in chunks of **0.05M**, as long as your
total loans stay within **2 years of your settlement money**. The money goes straight to your
treasury; it is never income, so it never goes to research (§4). You pay **8% a year** on what you
owe, charged monthly as part of money per year, and may repay any amount in chunks of 0.05M at
any time. The bank pays only 3%, so borrowing to deposit loses money. If your settlement money
falls — lost settlements, a blockade — you keep your loans but cannot borrow more until you are
back under the limit.

**Default.** While you owe anything you may **default**, as Spain did six times: every loan is
**cancelled** and nothing is sold, but you **cannot borrow again for 20 years** — and your
mercenaries, paid from those loans, are not: **half of them desert at once**. A default is not
breaking an agreement (§10). A scenario may say a default **hands your treasury to the bankers** first, up to what you owe
(World 1440): you gain by it only what you have already spent.

**Debt.** You may **not buy anything** that would take your treasury below zero. Debt therefore
only arises when upkeep and loan interest exceed income. That is allowed — you repay it later.
Owing a banker is not debt: a treasury in the red can be refilled with a loan. The **10-year
clock starts when your treasury first goes below zero** and resets once the debt is fully
repaid. If the debt is still unpaid **10 years after it began** and exceeds **pop × 10**, you go
bankrupt: buildings are sold off to clear it, then soldiers and weapons.

**Bankruptcy** sells, at their shop prices and until the treasury is no longer below zero: first the
buildings (in settlement order), then the weapons and cannons in the reserve, then the weapons the armies
carry — their men fight on, unarmed. The debt clock then stops.

**Each month**, in this order: people grow; unpaid mercenaries desert; the month's money is paid; the bank
pays interest; research is added and a tech whose cost is covered unlocks; the debt clock starts or stops;
a bankrupt country is sold up; settlements held 20 years with a courthouse become core (a courthouse bought at full compliance does so at once). Every figure is
worked out from the state on that day.

A country with **no settlement left** is out of the game (§10, *Elimination*): it has no monthly step at all — no money,
interest, research or debt — whatever its treasury or loans stood at when its last settlement fell.

### Starting values
| | |
|---|---|
| Treasury | **x × pop × 2** — about one year of money from its people (a 10K town 20K, a 50K country 100K) |
| Soldiers | pop ÷ 25, equipped with swords — a garrison in every settlement of its own pop ÷ 25: 400 in a town, 800 in a city |
| Ships | pop ÷ 2000 cogs — **coastal countries only** — unless the scenario gives a country its own fleet (its SCENARIO.md, *Fleets*) |
| Cores | **every starting settlement is core** |
| Buildings | none — except **Walls** where the scenario says: the great fortresses of its day (its SCENARIO.md, *The situation*) |

**Capital.** Each country starts with the capital its scenario names — a city if it owns one. If
the capital is lost, name a new one from any city you own; if you own no city, any settlement. Take back the capital you
began with — by storm, siege or peace — and it is your capital again at once.
The capital trains soldiers twice as fast as other settlements (§8).
**A union has a capital for each country in it** (§10, Union): yours, and each joined country's — the one it held when it
joined (if it held none, you name one). **Each** brings its 10,000 a year and its 500 soldiers on the army cap (§9), trains
soldiers in 3 months, and counts for proclaiming a region (Special coring). Each is lost and named again on its own: name the
first capital first, then the others in the order their countries joined, never one that is a capital already; take back a
joined country's own first capital and it is that country's capital in the union again at once. Peasants rise outside the
first (§11).

**Ships** start as cogs, in one fleet, in the capital's port — or, if the capital is not a port, in the
country's lowest-numbered port.

---

## 3. SHOP

| Item | Cost | Tech cost | Effect |
|---|---|---|---|
| **Walls** | 0.1M | — | ×1.8 defence, doubles siege time |
| **Library** | 0.075M | — | +5% of total R · max one per settlement · capped at +50% (see §4) |
| **Workshop** | 0.075M | — | +7000 money from settlement |
| **Market** | 0.075M | — | +15% money from settlement — its Workshop's 7000 included |
| **Courthouse** | 0.05M | — | Makes the settlement core at once · only once its people are 100% compliant (20 years held), and not where it is your core already |
| **University** | 0.2M | — | +10% of total R · only in a city or a capital, beside its Library · three a country count (see §4) |
| **Star fort** | 0.25M | Trace italienne (x2.5MR, from 1520) | Built over Walls: ×2.2 defence, cannons wear it half as fast; sieges 2.5 times as long (§5, §6) |
| **1000 soldiers** | **free** | — | Men only — weapons bought separately · trained in 3–6 months, a tenth of a settlement's people at once, a capital's fifth (§8) |
| **1000 mercenaries** | 0.05M | — | Hired, not raised — come with pikes · arrive in 1 month · 15 upkeep each (§8) |
| **Stone** (1000) | 0.01M | a people without steel (§5, Arms) | ×0.5 · obsidian blades, bronze maces, slings and clubs |
| **Swords** (1000) | 0.025M | unlocked | ×1 |
| **Pikes** (1000) | 0.03M | unlocked | ×1.2 · makes guns stronger in pike and shot (§5) |
| **Cavalry** (1000) | 0.06M | unlocked | ×1.4 · horses, armour and lances · field battles only (§5) |
| **Hand cannons** (1000) | 0.05M | x1.5MR | ×1.3 |
| **Arquebuses** (1000) | 0.07M | x2MR | ×1.6 |
| **Muskets** (1000) | 0.1M | x3.5MR | ×2 |
| **Cannons** (100) | 0.1M | unlocked | ×13 each, then ×1.2 — worth 15.6 men · manned by 10 of an army's soldiers each |
| **Sharpshooters** (100) | 0.015M | x1MR | ×2.5 · rifles · bought and stationed at a mountain pass you own (§5, §8) |
| **Buy people** (1000 pop) | 0.05M | — | spread over your settlements by their people; buying brings a town to **20,000** at most, a city to **40,000** — growth goes on past it |
| **10 cogs** | 0.1M | unlocked | ×1 each |
| **10 carracks** | 0.2M | x3MR | ×3 each |
| **10 galleons** | 0.33M | x8MR | ×5 each |
| **10 men-of-war** | 0.5M | x12MR | ×8 each |

**Where purchases go.** Swords, pikes, cavalry, guns and cannons go to your **reserve**; an army
is equipped from it instantly, wherever it is (§8) — each cannon taking 10 of the army's soldiers as its crew.
New ships appear in a port you own, of your
choice. People you buy are spread over your settlements in proportion to their pop.

A settlement holds **one** of each building. A **Library** beyond the tenth adds nothing, so you
cannot buy it; nor a **University** beyond the third. **Cannon crew and soldiers over the cap:** if the law changes to a lower one, or
people are lost, men already raised stay; only raising more is refused (§9).

**Every cannon is manned by 10 crewmen**, taken from the army's own soldiers when the cannon is added to it: the unarmed
first, then the weakest weapons (swords, pikes, hand cannons, cavalry, arquebuses, muskets), which go to the reserve;
mercenaries never. Crew are not raised on their own. A cannon returned to the reserve leaves its crew soldiers again,
unarmed. Crew without cannons — their cannons lost — are like men without weapons: power 0, but they take losses.
Cannon crew do **not** count as men in the power formula.
**Every ship needs 50 crew at sea.** Ships in port need no crew. **Ships have no upkeep** of
their own — only their crew at sea do.
**Crew are soldiers.** Cannon crew and ship crew at sea pay soldier upkeep (§2). Cannon crew
count toward your **army** cap and ship crew at sea toward your **navy** cap (§9). **So do
sharpshooters** — each sharpshooter is one soldier on the army cap.

**Putting to sea.** A fleet leaves port for the sea only if the crew it needs (50 a ship) fit under the
navy cap with the crew already at sea.

---

## 4. TECHNOLOGY

```
Swords, Pikes, Cavalry, Cannons (unlocked)
Swords ──▶ Hand cannons ──▶ Arquebuses ──┬──▶ Muskets
                                         ├──▶ Sharpshooters
                                         └──▶ Trace italienne (x2.5MR, from 1520: the Star fort)

Cogs (unlocked) ──▶ Carracks ──▶ Galleons ──▶ Men-of-war
```

**Research slider.** You set the slider from **0% to 100%** in steps of 10%. Every country starts
at **50%**, and you may move it at any time.

```
investable = max(0, money per year − bank interest)        (§2, plus tribute you receive and
                                                             minus tribute you pay, §10)
R per year = (2 × slider × investable + x10K) × (1 + 0.05 × libraries + 0.10 × universities)
                                                             libraries counts at most 10, universities 3
treasury gets money per year + (1 − 2 × slider) × investable
```

| Slider | Treasury gets | R per year (before Libraries) |
|---|---|---|
| 0% | money per year + investable (about **double**) | x10K only |
| **50%** | **money per year** | **investable + x10K** |
| 100% | money per year − investable (about **nothing**) | 2 × investable + x10K |

At **50%** you get your full money *and* your full research. Each 10% above 50% moves a fifth of
your investable money from the treasury to research; each 10% below moves it the other way.

Money and R are **separate pools**. R builds up every year. **You choose which tech to
research**, one at a time; it unlocks the moment your R covers its full cost, which is taken from
your R. **Unspent R banks** — with no tech chosen, it simply builds up (but not for a people without steel with nothing it may
learn yet: §5, Arms). The flat x10K comes whatever the slider says, and bank
interest always goes to the treasury. When your money per year is zero or less there is nothing
to invest: the slider does nothing — the treasury takes the loss and you research only the flat
x10K.

**Libraries.** Each Library you own adds **+5%** to your R per year. Bonuses **add up** — they
do not multiply — and the total is **capped at +50%** (10 Libraries). A settlement can hold only
one Library.

**Universities.** Each University you own adds **+10%** to your R per year, beside the Libraries' and adding up with them,
**up to three** (+30%): libraries and universities together, at most **+80%**. A University is founded only in a **city or a
capital** that has its **Library**. The universities of 1440 begin founded where the scenario says (its SCENARIO.md,
*Universities*: Prague, Vienna, Kraków, Heidelberg, Leipzig and more), each with its Library.

**Rivals and the spread of ideas** — only where a scenario's *Research* says so (World 1440). Competition drives research, and what is
known along the roads and coasts travels:

- **Rivals.** Each **rival** adds **+10%** to your R per year, beside Libraries and Universities and adding up with them, **up to
  +50%**. A rival is a neighbour — a country whose settlement shares a land route or a strait with one of yours — or an enemy you are
  at war with, whose military power (§5) is **between half and twice your own**; never your own subject or your overlord. A giant
  among small neighbours has none.
- **Ideas spread.** A technology costs **10% less** for each of your **contacts** that already has it, **down to half** its cost. Your
  contacts are your neighbours, by land route or strait, every country with a port on a sea zone where you have a port or a fleet
  there (at sea or in a port of it), and every country you are at war with. The arms
  a people without them learns (§5, *Arms*) are not cheapened: they are learnt from those who have them already.

Both are worked out on the **first of every month**, before that month's research: the rivals and the discount stand for the month.
Your rivals and how many of your contacts know each technology are shown in your Research tab, and only to you.

A scenario's *Research* may also say:

- **Libraries count by the share of your land** that has one: **+50% × your settlements with a Library ÷ all your settlements**, in
  place of +5% each up to 10 — a Library in every settlement gives the whole +50%, and any number may be built. Universities count as
  above.
- **Gunpowder**: the countries where the handgun was made (World 1440: Europe and the Ottomans) may research **arquebuses** and
  **muskets** on their own; every other country may only once a **contact** of its (above) has the one it would research — counted
  on the first of the month with the rest. A gun already being researched goes on.
- **Not before**: a technology may be researched only from the year its table gives, as the Trace italienne only from 1520 (World
  1440: arquebuses from 1470, muskets from 1520).
- **Technologies of its own**: a scenario may add to the tree (World 1440: its *Technologies of its own*). World 1440 has six:

| Technology | Cost | Needs | From | Effect |
|---|---|---|---|---|
| Field artillery | x3MR | Cannons | 1500 | Your cannons count **a quarter more** (×1.25) in every battle but a storm (§5). |
| Reiters | x2.5MR | Arquebuses | 1540 | Your **cavalry** fights at **×1.6**, and **pikes** no longer stop it (§5). |
| Cuirassiers | x3MR | Reiters | 1600 | Your **cavalry** fights at **×1.8**, and neither pikes nor **muskets** stop it (§5). |
| Quarantine | x3MR | — | 1450 | Plague strikes **half as often**: 2.5% a year (§11). |
| Silver smelting | x3MR | — | 1555 | Your **silver mines** (§6, *Treasure*) yield **half as much again**. |
| Navigation | x3MR | Carracks | 1580 | Your fleets and your armies at sea sail **a quarter faster** (×0.75 the time, §8). |

**Naming the tech.** A tech needs its parent unlocked first (the tree above). The **Trace italienne** may be chosen only
**from 1520**, however far the research has come: it belongs to its age, the Italian Wars. Choosing another tech
while one is being researched replaces it; the R already in store stays.

---

## 5. LAND COMBAT

```
power = (men + cannons × 13) × (2d6 + 4)
        ×2 for musketeers · ×1.6 for arquebusiers · ×1.4 for cavalry · ×1.3 for hand gunners
        ×1.2 for pikemen · ×1.2 for the cannons · ×0.5 for men with stone
```

- Cannon crew are **not** counted in `men`.
- **Men without weapons have power 0.**
- Multipliers apply per weapon group — if 1,000 men have muskets and the rest swords, only those
  1,000 get the ×2. The cannons’ ×1.2 applies only to the `cannons × 13` part.
- **Field artillery** (World 1440, §4): a country's cannons count ×1.25 in every battle but a storm.
- **Pike and shot.** If at least **a third** of an army's armed men carry pikes, its guns — hand
  gunners, arquebusiers and musketeers — fight at **+20%** (muskets ×2.4, arquebuses ×1.92, hand
  cannons ×1.56). A third pikes and two thirds arquebuses averages ×1.68, better and cheaper than
  all arquebuses; with muskets the mix only ties on power (though pikes cost less), as pikes
  faded once muskets took over.
- **Cavalry** is a field arm. It fights at **×1** — no bonus — in a storm on either side (§6), at
  a mountain pass, against a sharpshooter post, and against an army in which at least **a third**
  of the armed men carry pikes or **half** carry muskets.
- **Reiters and Cuirassiers** (World 1440, §4): a country with Reiters has its cavalry fight at **×1.6**, and a third pikes no longer
  stops it; with Cuirassiers at **×1.8**, and half muskets does not either. Storms, passes and sharpshooter posts still do. Allies
  fighting together each have their own: the side's cavalry fights at the average of its countries', by their horsemen.
- **`2d6 + 4`** — each side rolls two dice and adds 4, so its factor is 6–16, most often around
  11. Every battle in the game uses it (land, sharpshooter posts, sea). An army 2:1 stronger wins
  about 98% of the time; only at about 2.7:1 is the win certain.

**Military power** — a country's whole land force on paper, used by diplomacy (§10) rather than
battles:
```
military power = men × their weapon multiplier + cannons × 15.6 + sharpshooters × 2.5
```
It is the power formula without the dice or any defence bonus, summed over every army, garrison
and sharpshooter post the country owns. Weapons count at their plain multipliers — cavalry ×1.4,
whatever the country has researched, and no pike-and-shot bonus. Men without weapons and men still in training count 0; ships do not
count.

**Damage** — applied as a percentage of men, cannons and equipment:
```
winner loses  (P_loser  ÷ P_winner) × 10 %
loser  loses  (P_winner ÷ P_loser ) × 25 %      capped at 100%
```

| Ratio | Winner loses | Loser loses |
|---|---|---|
| 1:1 | 10% | 25% |
| 2:1 | 5% | 50% |
| 3:1 | 3.3% | 75% |
| 4:1 or more | 2.5% or less | wiped out |

The loser always suffers more: most men in a real battle fell when their side broke and ran.
Men killed are also lost from your population — see *Casualties cost population* (§2).

**Armies fight together.** Every army of one side in the place where a battle happens fights it
as one, its military allies' armies (§10) included: their power is added up and each army takes
the same percentage of losses. Each losing army retreats on its own.

**Ties.** If both sides end with exactly equal power, the **defender wins**. The defender is
the side holding the settlement or province where the battle happens; if neither holds it, the
army that arrived there first. At a mountain pass, the defender is the army that reached the pass
first. In a head-on meeting on a route (§8), it is the side holding the settlement or pass at the
nearer end of the route; if neither holds it, the army that set out first.

**After the battle:** winner may advance or hold. Loser retreats to the nearest settlement
owned by itself or a **friend** — an ally of either kind, its overlord or a subject (§10), whether or not that friend is in
the war — nearest by marching time; from a route, back along it either way. Once there it stays, as a guest in a friend's
settlement.

**Retreating armies march.** The loser marches there at army speed (§8), by the fastest way
open to it: only through land it may enter (§10), with river and pass delays as usual. On the
way it takes no orders, takes no settlement and does not stop for zone of control, but enemy
armies it meets attack it — head-on on a route, at a pass it crosses, or besieging a settlement of
its own it passes; a garrison stays inside. It fights as a normal army, with no defence bonus.
When it arrives it can be given orders again; if the settlement fell to someone else on the way, it retreats again from there.
If no settlement of its own or a friend's can be reached, there is
nowhere to retreat and **the whole losing army dies**.

### Defence
| Situation | Multiplier |
|---|---|
| Defending a mountain pass (§8) | ×2 |
| Defending a settlement | ×1.2 |
| Settlement with walls | ×1.8 |
| Settlement with a star fort | ×2.2 |

The mountain ×2 applies **only at mountain passes**. A pass has no settlement, so the pass and
settlement bonuses never stack. **Walls replace the settlement bonus** — a walled settlement
defends at ×1.8, not 1.2 × 1.8.

Every **100 × x** cannons the attacker brings lowers the wall multiplier by **0.3**, floored at **1.2** — a star fort's by only
**0.15**: its low bastions, the *trace italienne*, were built to stand cannon.

### Sharpshooters
Sharpshooters are **bought and stationed only at a mountain pass your country owns** (§8). They cannot
move or attack — they wait for an enemy army to pass through.
```
damage = sharpshooters × d6                      a pass holds at most 500 × x sharpshooters
Total damage may never exceed 25% of the passing army.
```
**Once per army per crossing.** Sharpshooters fire once at each enemy army when it enters the pass —
not again while it stays there, nor when it leaves. An army that leaves and later comes back is
fired on again. Sharpshooters take no losses when they fire, and survivors pass through freely.

The post fires when an enemy army **arrives** at the pass — also one retreating through it — whether
or not any army of the pass's owner is there. The sharpshooters are soldiers on the army cap (§9), and are
bought only while that cap has room. A post that wins a storm keeps its survivors; one that loses is wiped
out; the people killed in it are lost from the country it belongs to. The army that loses a storm falls
back as after any battle.

**Clearing sharpshooters.** An army may `storm` the sharpshooter post. Resolve it as a field
battle in which each sharpshooter counts as **2.5 power** — better than a musketeer — and, dug in
on the mountainside, gets the pass ×2:
```
sharpshooter power = sharpshooters × 2.5 × 2 × (2d6 + 4)
```
Losses are applied as in a normal battle. *Example:* a full post of 500 kills about 1,750 men per
crossing (capped at a quarter of the army), and storming it means facing 2,500 power — as much as
625 musketeers holding the same pass, or 1,250 in the open.

**Arms.** A scenario may name peoples who fight without the arms of the rest (its SCENARIO.md, *Arms*) — the Americas of 1440,
with obsidian, bronze and cotton armour, and neither horses nor gunpowder nor ships for the open sea. Their men carry **stone**
(×0.5 a man, §3), the weapon only they may buy; their garrisons start with it; and they fight at the **share** the scenario gives
besides — in every battle, storm and sortie, and on paper (its military power, §10) — until they have learnt **steel**. They start
without the arms named there of **swords**, **pikes**, **horses** (no cavalry), **cannons** and **cogs** (no ships). **Swords and pikes
come with steel**, but the men keep their stone until re-armed (§8), at the usual prices. Steel and each of the rest are **learnt**
like a technology (§4): steel and horses 1M R, cannons 1.5M, cogs 1M (× x) — but only while it **borders by land** a country that
already has it (a war declared from across the sea teaches nothing), and before any other technology. Steel, cannons and cogs are learnt only from the **Old
World** — a country the scenario gives no share, not another people without them, nor one that has learnt them since; horses from
anyone who has them, as they spread across the Plains. While it has nothing it may learn yet, its research **banks nothing** (§4)
and its slider moves no money either way, as if at 50%: it cannot save for the day the newcomers come. Once it has learnt them all, it researches like anyone. **No company of mercenaries
serves it** (§8), **no banker lends to it or keeps its money** (§2), and **no people are bought for it** (§3) before it has steel; its rebels rise with stone (§11). A
side of several countries fights at the share of each army's country, weighed by its men. A people the scenario starts **with swords** but without some of
the rest — most of Africa, with iron but neither guns nor, south of the Sahel, horses — has none of the limits of steel: no stone, its
research as anyone's, mercenaries, bankers and settlers as for anyone; it learns what it lacks, from a neighbour by land who has it
**or one who reaches it by sea** — a port in a sea zone of one of its ports, ships there, or a trading post in one of them: Kongo's guns came
from the Portuguese, Ethiopia's and Adal's from them and the Ottomans — (cannons and cogs from the Old World), beside its research.

---

## 6. TAKING A SETTLEMENT

**Undefended settlement** — if an enemy's settlement (§10) has no army in it, an army that enters
captures it immediately. No battle is fought and no one dies.

**Defended settlement** — an army that arrives at an enemy settlement with an army inside
**begins a siege at once**, unless its orders say storm. It may be ordered to storm at any time
— as part of its move, or during the siege.

**Storm** — a field battle with the defender's bonus applied. If the attacker wins, the settlement
falls immediately and the defender rolls d6: **1–3** escapes with normal losses, **4–6** loses
everything.

**Siege** —
```
n = pop ÷ 20000 years      ×2 if walls, ×2.5 if a star fort
                           × (1 − 0.2 per full 100 × x cannons the besieger brings — 0.1 against a star fort), at least × 0.4
```
**The siege length is fixed when the siege begins and cannot change while it runs** — cannons
that arrive later do not shorten it.

**Disease.** The besieging army loses **1% of its men every month** of the siege. They are lost
from your population like any casualty (§2). A two-year siege (a walled city) costs about a
fifth of the army; a six-month siege of an open town about 6%.

**Sortie.** The garrison may order `sortie` at any time before the timer expires. It marches out
and fights the besieging army in a normal land battle (§5) — out in the open, so **neither side gets a
defence bonus** (no settlement or wall multiplier). If the garrison wins, the besiegers retreat
and the siege ends. If it loses, it falls back inside and the siege continues on the same timer.

**No marching out.** While the siege lasts, the garrison — every army inside the walls, the owner's or
a friend's, and any part split off from one — **cannot be ordered to move**: the only way out is a
sortie that wins, a relief force that drives the besiegers off, or the end of the siege. A relief
force outside the walls (§8) is in the field and may leave when it likes.

**Surrender.** When the timer expires the garrison surrenders and the settlement falls to the
besieger. The garrison is **disbanded on the spot**: its men come home as civilians
(no one dies), but its weapons and cannons are lost — they do **not** go to the reserve.

**Treasure.** A scenario may give settlements a **treasure** — the gold of Tenochtitlan or Cusco — in its SCENARIO.md (*Treasure*).
Whoever takes such a settlement **by force** (stormed, besieged or found undefended) from the country that held it at the start of
the game gets the treasure into its treasury at once. It is paid each time those first lords lose the town by force, and never when
it is taken from anyone else, given in a peace (§10), or taken by rebels (§11) — nor by one of the land's own peoples, those the
scenario lists without immunity (§11, The Great Dying): it is the newcomers' prize. The same table may make a settlement a **silver mine**
— Potosí from 1545, Zacatecas from 1548: from 1 January of the year it opened, its holder earns its yield a year on top of the town's
tax, whoever that is. The yield is the mine's own: no law's penalty (§9), harvest or blockade changes it, and a subject's tribute is
counted on it as on the rest of its money. **Silver smelting** (§4, World 1440) makes it half as much again.

**Spices.** A scenario may make ports **spice ports** — Malacca, Calicut, Ternate on the world map, and the cotton-cloth ports of Gujarat and Bengal — in its SCENARIO.md (*Spices*): each
pays a sum a year, like a mine's yield and as free of tax, law and harvest. It goes to the port's holder — but while a country **at war
with the holder blockades it** (§7), to that country instead: the one with the most ships blockading it, if several do. A country the
scenario says **sails for the Indies** gets **twice** the sum, from its own spice ports and from those it blockades: the price in
Europe's markets. The port's own money is halved by the blockade as any port's is.

**Plantations.** A scenario may make settlements **plantations** — World 1440's sugar in Hispaniola and Brazil, Virginia's tobacco — in
its SCENARIO.md (*Plantations*): each pays its holder a sum a year from the year given, like a mine's yield, but only to a holder that
**sails for the Indies** (§8) or has a **commercial economy** (§2) — one that works it for Europe's markets; anyone else earns nothing
from it. Its cloth makes a port of India a spice port too (*Spices*, above: Gujarat's and Bengal's cotton cloth).

**The Atlantic trade.** A scenario may list the towns the Atlantic slave trade took people from (World 1440: West and Central
Africa — *The Atlantic trade*). The game shows it by what it did, not as something to do: no player buys or sells anyone. Each
1 January, while any plantation is worked (above: its year come, its holder one it pays), **one person for every 2,000** of the
worked plantations' yearly money is taken from those towns — whoever holds them, in proportion to their people, **at most 0.2%** of
them a year — at the game's scale of about a person for a hundred, some 10,000 people a year by 1600, as in history. **Six in seven** reach the plantations, the rest dying on the crossing, and **a third** of those are added to the
plantation towns' people, shared among the worked ones by their money: the plantations killed most within a few years. The demand
drove it: with no plantation worked, nobody is taken.

**Furs.** A scenario may make settlements **fur towns** — Siberia's Mangazeya, Tomsk and Yakutsk, Kazan and Cherdyn, Quebec and New
Amsterdam on the world map — in its SCENARIO.md (*Furs*): each pays its holder a sum a year, the sables and the yasak, the tribute in
furs of the peoples about it, the beaver of the Hudson — like a mine's yield, free of tax, law and harvest. A fur town may be a colony site (above, §2): it pays from the day it is founded.

---

## 7. NAVAL

```
power = (cogs + carracks × 3 + galleons × 5 + men-of-war × 8) × (2d6 + 4)
```
Damage as in a land battle, applied to ships (rounded). Crew of sunk ships are lost from
your population (§2).

**Fleet orders.** Sail a fleet into a sea zone (zones are listed in
[SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md#sea-zones)), then give it one of two orders:

**Fleets in battle.** A fleet is in a port, or at sea in one zone; a fleet **sailing** to the next zone
(2 months) is in neither: it cannot fight, blockade, be fought or count for a strait. A **patrol** attacks
the enemy fleets at sea in its zone on the day it arrives or is ordered, if the fleets have not fought
within 3 months; if two patrols meet, the one that came to the zone later attacks. There is no bonus for
the defender but a tie goes to it. Fleets in port are safe — but **a port that changes hands**, by force or in a
peace, is left at once by the fleets of anyone but its new owner: each makes for another port of its country in the
zone (the first by number), or else puts to sea there, whatever its crew and the navy cap, and may be fought at sea. A country
that loses its **last port** pays off all its fleets — in port, at sea or sailing: the ships are lost and their crew come
home. The beaten side **runs for its nearest port**
in the zone, if it has one, and waits there; ships sunk take their 50 crew each from the population. A
blockade holds only while its fleet is at sea in the zone, and ends if it leaves, is sunk or runs — or once the port is no
longer an enemy's: taken by the blockader's side, or at peace with it (the fleet stays at sea, free for another order). A
fleet takes on one order at a time: patrol, blockade or none.

- `blockade` — pick an enemy port in that sea zone. While the blockade holds, **all money from
  that settlement is halved** (§2, its Workshop and Market included). Its growth is not affected.
- `patrol` — the fleet engages **any enemy ship in that sea zone**. Distance inside the zone does
  not matter; being in the same zone is enough.

---

## 8. ARMIES, FLEETS AND MOVEMENT

*(The army speed and the route lengths are scenario-specific.)*

**Raising forces.** New soldiers are trained in a **core settlement** (they also man cannons, §3) and take
time to appear:

A country may only raise or hire up to its **army cap**, counting men in training, soldiers, crew and
sharpshooters, and may not raise more men than it has civilians. **A settlement trains at most a tenth of its people at
once** — 1,000 in a town of 10,000, 2,000 in a city — **and a capital a fifth** (4,000 in a capital city; each capital of a union),
counting the men in training there; once they are ready it has room again. A large army is raised in several places at the same
time, or over a long time: a town gives 2,000 men a year at most, a city 4,000, a capital city 16,000. Mercenaries are hired, not trained, and have a limit of their own (below). Soldiers are raised by the thousand; while there is
room for fewer than 1000 more (under the cap, in civilians, or in the settlement), by the hundred instead. The men appear in their settlement and
join an army of the country there that is not retreating and not outside the walls, or form a new one.

| Trained in | Time |
|---|---|
| Your capital (§2) | 3 months |
| Any other core settlement | 6 months |

While training, men already count toward your army cap (§9) and pay soldier upkeep (§2).
When they are ready they appear in that settlement and join any army of yours there, or form a
new one; to reach an army elsewhere they march like any other army. If the settlement is
captured or stops being core before they are ready, the training is cancelled and the men come
home.

**Raised armed.** Men are raised unarmed, or with a weapon you have unlocked: its weapons are set
aside for them when you raise them — taken from the reserve, and the lots of 1000 the reserve lacks
bought then and there at the shop price (§3), the rest of a lot going to the reserve — and the men
appear carrying them. Raised **with cannons**, they are set aside one cannon for every 10 of them (lots of 100) and appear
as its crew (§3). Men raised **by the hundred** have what the reserve lacks bought by the hundred instead (cannons by the ten),
at a tenth of a lot's price. If the training is cancelled, those weapons go back to the reserve.

You may upgrade weapons in an army instantly. You may also **remove men or crew from an army** —
they come home and their weapons and cannons go to a reserve for later use; men and crew raised
again must be trained again. Fleets work the same way — add ships to an existing task force or form a new
one.

**Mercenaries.** Swiss and Landsknecht companies fight for whoever pays. Hire them by the thousand
(§3): they arrive **1 month** later, armed with **pikes**, at any core settlement you choose, and
join or form an army there like trained men. If that settlement is captured first, the hire is
cancelled and the money lost. They are **foreigners**:

A mercenary stays a mercenary in the army he is in: casualties are shared between regulars and
mercenaries in proportion, and only the regulars cost population. Splitting an army takes mercenaries
along in proportion to the men taken; merging joins them. Desertion takes a tenth of each army's mercenaries,
rounded up, and a default half; an army that loses all its men is gone.

- they are **not** taken from your civilians and do **not** count toward your army cap (§9) — but
  you may have at most as many mercenaries as your army cap — the Emperor more (§10, *The Emperor's mercenaries*);
- their upkeep is **15 a year** each, three times a soldier's (§2);
- their dead cost you **no population** (§2).

Otherwise they are men like any other: they fight, count toward supply and military power, and may
be re-equipped with your weapons (their pikes go to your reserve). **Dismissing** them is instant —
they leave, and the weapons they carry go to your reserve. **Unpaid mercenaries desert:** at the
start of every month your treasury is below zero, **10%** of your mercenaries leave, taking their
weapons with them. A people a scenario starts without steel hires none until it has learnt it (§5, Arms): no company,
and no pikes with it.

**Mercenaries for hire.** The companies are not endless. The whole world has **1% of its people** in companies for hire until
1490, rising evenly to **2%** by 1600, as the Landsknechts came and war grew. Those in service — in an army, or on their way —
are not for hire; what is, the Shop shows. Hiring takes from it; mercenaries **dismissed** or **deserting**, a hire cancelled,
and those of a country out of the game are for hire again; the **dead are gone**, and the companies fill again by **a tenth of
their size a year** (a twelfth of that each month), never past those not in service. And a settlement takes at most **1,000**
being hired at once in a town, **2,000** in a city, **4,000** in a capital (each capital of a union) — those on their way there
counting until they arrive.

| Movement | |
|---|---|
| Army | route length ÷ army speed |
| River crossing | +1 month each |
| Leg to or from a mountain pass | +2 months |
| Fleet, to a neighbouring sea zone | 2 months |

A scenario may say its **sea zones take time by their size** (World 1440, whose zones run from the Ligurian Sea to the Indian Ocean): a
fleet's hop into a zone, and an army's at sea, takes the scenario's months a zone times the zone's breadth against the middling zone's
— the square root of its area against the median's — between half and three times that, to a quarter of a month. A country that has
researched **Navigation** (World 1440's own, §4) takes **a quarter less**: its fleets' hops and its armies' voyages by sea lane alike.

**Marching time is proportional to distance.** Every route has a length — the length of its line on
the map — and an army covers it at the army speed set by the scenario. A route twice as long takes
twice as long. River crossings and mountain passes add their delays on top. A scenario of wide distances may cap any one march
(its SCENARIO.md, *Longest march*: the world map's 12 months, for the few roads that run far round over grey land — land no one holds,
which no army enters, painted on the world map as the desert, jungle, mountain, steppe or northern or temperate forest it is), and sail faster
than the table's 2 months a zone (*Fleet speed*: the world map's 1 month, its zones being oceans).

**Fleets move zone to zone.** A fleet is always in exactly one sea zone — at sea, or in one of that
zone's ports. Sailing to a neighbouring zone takes 2 months; entering or leaving a port in its own
zone is instant. Which zones neighbour each other is listed in
[SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md#sea-zones). A world map is cut through the Pacific but wraps round: the zones its SCENARIO.md pairs *Across
the map's edge* are next to each other, for fleets and sea lanes alike, and the map scrolls round on screen.

**Mountain passes (yellow triangles).** Some routes cross the mountains through a pass. A pass is
a node on the map, like a settlement with no people in it, and the route runs settlement → pass →
settlement.

- **Armies can be sent to a pass** and stay there. The route is split at the pass, and each leg
  (settlement to pass, pass to settlement) takes time by its own length **plus 2 months** for the
  climb, so going through a pass costs 4 months on top of the distance. An army that stops at the
  pass has paid half, and pays the rest when it moves on.
- **An army defending a pass gets ×2** defence (§5).
- **Sharpshooters** are bought and stationed only at passes (§5).
- **Each pass belongs to one country** — whoever's territory it lies in, i.e. whoever owns the
  settlement whose land the pass is in (listed in [SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md#mountain-passes)).
  It changes hands with that settlement. Only the owner can buy sharpshooters there.
- **Sharpshooters die when the pass changes hands** — if the settlement whose land the pass is in is
  lost, every sharpshooter stationed at that pass dies.

**Zone of control — where armies meet.** An army is always either at a place (a settlement or a
pass) or marching along a route, at an even pace — its river and pass delays are spread over the
whole leg. Enemy armies meet in two ways:

- **At a place.** An army arriving where an enemy army stands stops there, cancelling the rest
  of its path. At an enemy settlement with an army inside it begins a siege (§6); anywhere else
  — a pass, or a settlement where the enemy is the besieger — the two fight a battle (§5). An army
  that reaches its own besieged settlement fights the besiegers as a relief force, and **the garrison marches out to
  fight beside it**: one side, in the open, with no defence bonus. If they win, the besiegers retreat, the siege is lifted
  and the relief force goes inside too. If they lose, the relief force retreats and the garrison falls back inside with its
  losses, the siege going on on the same timer (as after a lost sortie, §6).
- **Head-on on a route.** Two enemy armies marching towards each other along the same route
  fight where they meet. No army stays on a route: the loser retreats (§5) and the winner carries
  on its march, from where they met, and can be given new orders. Armies marching the same way
  never meet — every army marches at the same speed.

If two armies reach a place at the same moment, an army falling back to its refuge gets in first.

**New orders** take effect at once. An army on a route turns back or carries on, whichever is the
faster way to its new destination. `stop` halts it at the next place it reaches — no army stays on
a route.

**Supply.** Armies live off the land. A settlement's land feeds **half its pop** in soldiers — a
10K town 5,000, a 20K city 10,000 — and **×1.5 if the settlement is on a river** (listed in the
scenario). A pass is fed by the land it lies in. An army outside **friendly land** (its own
country's, its subjects' or overlord's, its allies') that has more men than the land feeds —
soldiers and mercenaries alike, not cannon crews — loses **1% of its men every month**, lost
from your population like any casualty (§2). An army counts as in the land of the settlement or pass it is
at or besieging, and while marching, of the one it is marching to. Every army of the same country
in one land counts together, so splitting up means spreading out. A besieger over the limit loses
2% a month: 1% to supply, 1% to siege disease (§6). Peasant rebels (§11) are fed by their own
people and never suffer this.

**Orders:** `move` (not for a besieged garrison, §6) · `besiege` · `storm` · `sortie` (garrison only, §6).
**Fleet orders:** `move` · `blockade` · `patrol` (§7).

**Battle cooldown:** one resolution per pair of armies per 3 months. The loser retreats
immediately, as in §5 *After the battle*. Storms and sorties are battles too. Enemy armies that
meet at a place while on cooldown wait there, and fight when it ends; enemy armies that pass each
other on a route while on cooldown have passed. An army **split off** from another keeps every cooldown its parent has,
and an army **merged** into another passes its cooldowns on (the longer of the two counts): the same troops, the same wait.
Fleets likewise.

**Straits (dashed lines).** An army may cross only if you **control the sea zone completely** (see
[Sea zones](../scenarios/mitteleuropa/SCENARIO.md#sea-zones)): **≥10 × x ships** of yours in it (or the number its scenario gives: *Ships to cross*), and **no enemy ship at sea** in it
when the crossing starts. Crossing takes **2 months**.

**Counting the ships.** All the country's ships in the zone count — in port or at sea, not sailing. An
army sets out only if they are at least **10 × x** and no fleet of a country at war with it is at sea in the zone (one in
port, or only on its way through, sailing, does not count). No battle is fought for a strait: the enemy's fleets at sea must
be beaten first (§7), or the army stays where it is — and no route is found through a strait whose sea is not wholly the
country's. The crossing takes 2 months whatever the length of the dashed line, and armies on a
strait are at sea: they do not meet one another.

**Sea lanes.** Beyond the straits, an army in a port may sail to **any port up to three sea zones away** — the zone it sets out
in counted, so its own zone, one next to it, or one beyond that — and land there. A scenario may let a voyage reach further
(World 1440: **six zones**, da Gama's way round the Cape to India in one voyage) — but beyond three zones only for a country
that has researched **carracks**, and with **carracks and better** at both ends, as across the open ocean: the medieval seas stay
three zones wide for galleys and cogs. "Three" below is then the scenario's number for a country with carracks. A voyage needs **10 × x ships of yours in the
zone it sets out in and 10 × x in the zone it lands in** (the same ships, if the two are one), counted as for a strait, and **no
enemy fleet at sea** in either, nor in any zone it sails through; the fewest zones are taken, the first by name among equals. It
is checked when the army sets out, and takes **2 months for each zone** of the way (a fleet's sailing time): 2 months in its own
zone, 4 to the next, 6 to the one beyond. Further than three zones, it lands on the way and sails again. Armies at sea do not
meet or fight, and a fleet that arrives behind them does not stop them. An army sets out from a port of its own, an ally's or
one it has military access to, and lands where it could march to: an enemy's port, or its own, an ally's or one it has access
to — never a neutral's. It lands whoever holds the port when it arrives, as an army arriving by road.

**The open ocean.** A scenario may mark sea zones as the **open ocean** (its SCENARIO.md, *The open ocean*: the Atlantic between the
Old World and the New on a world map). **No ship sails into one before 1492**, nor does an army cross one by sea lane — and from
**1 January 1492** — every player is told that day — only a country that has researched **carracks** may (§4), and only with **carracks and better**: a fleet
with cogs in it does not sail into the ocean (split them off), and an army crossing it by sea lane needs its 10 × x ships at each end
to be carracks or better. Coasts are not the ocean: cogs follow Africa's shore, or the Americas', as anywhere else.
**Across** the ocean a sea lane reaches further: up to three zones to its edge, the ocean's own zones not counted, and up to three
beyond it — from London (the North Sea, the Channel, the North Atlantic) to the Caribbean (the Western North Atlantic, the Sargasso
Sea, the Caribbean). It takes 2 months for every zone of the way, the ocean's too. Its peace terms never reach land on the far side
of it (§10, the reach of a peace). A map without such zones has none of this.

**Landing.** On the day it lands an army fights at **×0.75** — storming, in the field, or attacked in a sortie — unless a fleet of
its own side is blockading that port (§7): the blockade has cut the port off and covers the landing. A side with landed and other
armies counts the 0.75 for the landed men's share. **A beaten army never retreats by sea**: it falls back by road and strait,
or not at all. Straits are crossed with no such penalty.

---

## 9. CONSCRIPTION LAWS

After a change, a law allowing **more** soldiers may be chosen only after **5 years**; one allowing **fewer**, after **1
year** — an emergency is cheap to leave. Every country starts at **Feudal levy** — gone for a country with a commercial economy (§2), whose gentlest law is the Standing army.

| Law | Max army | Max navy | Total | Settlement money (§2) | Population growth (§2) | Uprising chance a year (§11) |
|---|---|---|---|---|---|---|
| Feudal levy | 5% | 2.5% | 7.5% | — | normal | — |
| Standing army | 7.5% | 3% | 10.5% | −3% | normal | — |
| Militarized | 10% | 4% | 14% | −6% | normal | — |
| Mass levy | 15% | 5% | 20% | −15% | **halved** | **+5%** |
| Scrape the barrel | 22% | 7% | 29% | −40% | **none** | **+15%** |

The two harshest laws cost more than money: with the young men under arms the people grow at half the rate under Mass levy and
not at all under Scrape the barrel, and the peasants, drafted and taxed, are likelier to rise — the law's unrest is added to the
tax's chance (§11), rolled with the law in force on 1 January. A year or two of either for a war costs little; kept for a decade,
a great deal.

Men of fighting age were only about a fifth to a quarter of the people, so **Scrape the barrel**
takes nearly all of them. The money penalty is the cost of the law itself — the disruption of
raising and running the army. The tax lost from every soldier (§2) comes on top: at Mass levy with
a full army a country keeps about 0.7 money per person after upkeep; at Scrape the barrel it runs
into debt.

The percentages apply to **core manpower + half of non-core**. The two caps are separate — men
on one cannot be moved to the other.

- **Army cap:** soldiers, men in training (§8), cannon crew and sharpshooters. Mercenaries do
  not count, but you may hire at most as many as your army cap (§8). **The capital adds 500** to it (each capital of a union, §2), whatever the law, while
  you hold it: the same for every country, so a small one may hold out where its people alone would not let it.
- **Navy cap:** ship crew at sea (50 per ship). **A sea power** — a country the scenario gives a larger fleet than pop ÷ 2000
  (*Fleets*) — has its navy cap raised in the same proportion, for the whole game: Venice, given 200 ships where the rule would
  give 85, has a navy cap 200 ÷ 85 times anyone else's, so that it too starts at its cap and can sail what it has. The army cap is
  untouched. Ships in port need no crew, so you may own more
  ships than you can crew — only the crewed ones can sail.

The navy cap comes **on top of** the army cap, so a fleet never takes men from the army. At
Feudal levy, ships of pop ÷ 2000 with 50 crew each are 2.5% — coastal countries start exactly at
their navy cap, a sea power at its raised one; a country the scenario gives fewer ships than the rule (France, in 1440) starts
below it, and may build up to it. The starting army of pop ÷ 25 is 4%, below the 5% army cap (§2).

---

## 10. DIPLOMACY

### War
**War must be declared.** You can only fight a country you are at war with — your **enemy**.
Battles, sieges, storms, blockades and patrols (§5–§8) act on enemies only. Peasant rebels (§11)
are always at war with you.

**Neutral land is closed.** An army may only enter land that belongs to its own country, its
subjects or overlord, its allies (either kind), a country that gives it **military access**, or an
enemy. Every other country is **neutral**: its land cannot be entered or marched through, its
mountain passes cannot be used, and a strait cannot be crossed into it. Armies that are not at war
ignore each other — no battle and no zone of control. When peace is signed, or an alliance or
military access ends, any army left in land now closed to it returns to the nearest settlement
its country owns — crossing on its way, if it must, land that is closed to it but not an enemy's. So does an army left in a
settlement another country has just taken from a common enemy. A retreat whose way opens with a strait it cannot cross after
all (an enemy fleet there) goes by land, or the army is lost.

When you declare war:
- your target's **defensive allies** and **guarantors** join against you automatically — but not a guarantor that has a
  non-aggression pact or a truce with you: a promise not to attack outweighs a promise to defend;
- your **military allies** are called to join you, and so are your target's. Each may refuse at a
  cost: the alliance with the caller ends. A human player who has not answered within
  **6 months** joins.

### Agreements
| Agreement | Effect | Lasts |
|---|---|---|
| **Defensive alliance** | If either side is declared on, the other joins the war automatically | 10 or 20 years, as proposed |
| **Military alliance** | Each side is called into every war the other fights, attacking or defending; it may refuse (above) | 10 or 20 years, as proposed |
| **Guarantee** | One-way: if the guaranteed country is declared on, the guarantor joins automatically | 20 years |
| **Military access** | One-way: your armies may enter and march through its land and use its passes and straits. It never joins your wars and you may not capture anything there. It may cancel at any time — that is not breaking an agreement | until cancelled |
| **Non-aggression pact** | Neither side may declare war on the other | 10 years |
| **Truce** | Starts when a peace is signed; neither side may declare war on the other | 5 years |

An alliance is proposed **for 10 years or for 20**; the longer one asks 10 more of a computer country (*Alliances, guarantees
and pacts* below). An alliance whose term ends while the two are at war with a common enemy lasts until they no longer are —
the shared war is fought out together — and then runs out. When it runs out, each one's armies in land now closed to them go
home. Not for a term are a coalition's alliances, which end as *Coalitions* below says, and the League's (below), which
stand until broken.

A **military ally** (§5) is any country allied with you, by either kind of alliance, that is
fighting the same war on your side.

**Breaking an agreement.** You may break any agreement — including declaring war through a pact or
truce. If you do, **all your alliances end**, and every computer country's opinion of you
drops by **40 for 10 years** (see *Computer countries*).

### Subjects
| | Vassal | Protectorate |
|---|---|---|
| Pays you | **40%** of its yearly money (§2), when positive — the capital's 10,000 aside | **10%** of its yearly money (§2), when positive — the capital's 10,000 aside |
| Joins your wars | every war, automatically — it cannot refuse | never obliged — but may, by choice, as you may join its |
| Its own diplomacy | none: it cannot declare war, make agreements or sign peace | keeps it |
| Counts as your military ally (§5) | yes | only if it chooses to join the war |

A scenario may name countries that are **no one's subject**: no demand, nor any peace, makes them one (World 1440: the Dutch
Republic).

A country becomes your subject through a peace treaty, by agreeing to your demand, or — protectorates
only — through the Holy Roman Empire ([SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md#the-holy-roman-empire)). **A subject is
made only of a neighbour**, by a peace or on demand — a country that borders you or one of your subjects, by land or across a strait — a sea lane does not count — (a protectorate of
yours made a vassal aside); a
realm across the map is made a subject by a peace or not at all. A scenario may say a subject **gained on demand** is no neighbour to
demand of for some years (World 1440: 10) — a peace still reaches through it. A scenario may begin with some countries already subjects.

**Breaking free.** A subject breaks free the moment its **military power** (§5) is greater than
your own — the overlord's forces only, not those of its other subjects. This is not breaking an
agreement. Raising unarmed men never frees a subject — it has to arm them, and an overlord with
better weapons stays ahead with fewer men.

**Integration.** A country that has been your **vassal for 15 years** — longer if its ruler is of another faith: **15 × (1 +
the faiths' gap)** (§2, Religion), so 21 years for Catholic and Orthodox, 30 for Catholic and Sunni — (counted from when it
became your vassal; a protectorate made a vassal counts from then) may be **integrated** into yours, while **neither of you is at war** — with
a country, or with your own peasants or its own (the peasants of another country, at war with you only because you are at war
with that country, do not count). It costs the price of a **courthouse for each of its settlements** (0.05M each). Its settlements
become yours and **core** for you at once; its armies, fleets, sharpshooters, soldiers and mercenaries being raised, weapons,
treasury, bank deposit, loans and research pool become yours, and its own subjects become your subjects (a vassal among them
counting its years afresh). It is then out of the game — integrated, not defeated: nothing of it vanishes. Your warmonger
score rises by **1 for each settlement** (× the warmonger scale, *Warmongers* below). A computer-run vassal has no say; a person's is **asked**, and their yes counts
only if all of this still holds when they give it. A person whose country is integrated has lost it, as if eliminated. A scenario may say
the computer **keeps its vassals** (World 1440): it integrates none — a person still may.

**Union.** Two countries played by people may become one, ruled by both. Either **proposes a union** to the other, who is
**asked**; no answer in 6 months is a no. It is possible while neither is anyone's subject, they are at peace with each other
and at war with the same countries (peasants aside) — or at peace with all — and together they hold less than **three quarters
of the settlements that win** (near victory nobody bows, as for a subject). On a yes, the other's country becomes part of the
proposer's at once, for nothing: its settlements become yours and **core** for you, its
armies, fleets, sharpshooters, soldiers and mercenaries being raised, weapons, treasury, bank deposit, loans, research pool and
technologies become yours, and its subjects your subjects; its sieges go on as yours. It is out of the game, absorbed, not
defeated. Its person now **rules your country with you**: either of you gives any order — the last one given stands — both see
its treasury and research, and the computer looks after it only while **all** its rulers are away. You win or lose as one, and
share your place among the people at the end. The other's capital stays a capital, yours now (§2: **a union has a capital for each country in it**, each with its money and
soldiers). Your country takes **both names**, yours first — *Bohemia–Hungary*, and
*Bohemia–Hungary–Austria* when a third joins — and keeps its code; the map paints its land in **stripes of its members' colours**.
A new state proclaimed later (§2) renames it as it would anyone.

**A union may grow.** A third person's country may join it, and a fourth: proposed by the union or by the newcomer, the union
always takes the newcomer in. A country ruled by several people proposes or accepts a union only when **every
one of them** has given that order — each is shown who has agreed — and one no from any of them refuses. A yes given when the
union can no longer be (one side has united meanwhile, or gone to war) is refused with the reason, and the question stands.

### Peace
Either side may propose peace, with **any terms both sides agree to**: settlements, money, making
one side a vassal or protectorate of the other, releasing subjects. If you have conquered all of
your enemy's settlements, you dictate the terms. Settlements stay with whoever holds them when
peace is signed, unless the terms move them. Signing peace starts a **truce**.

### Trading posts

Only where a scenario says **trading posts may be founded** (World 1440). A **trading post** is one country's post in a **port**
of another's — the Portuguese feitoria at Goa, Malacca or Macau — **never in the port of a country you border** by land or strait (a
neighbour's port is taken, not traded in). Up to **3** nations' posts in a port, as at Surat or Canton; one of each; at most **5** a
country, and of them at most **2 at spice ports** (§6), room left for others. A post is founded only **with ships there**: as many of
your own in the port's sea zone, in port or at sea, as a strait's crossing needs (§8: 10 × x, or the scenario's *Ships to cross* —
10 on the world map) — when it is asked for, when a person's yes comes, and when a peace hands it over.

- **Getting one.** By **treaty**: you propose a post in one of its ports to the holder, offering a sum of money, paid when it is
  granted. A person is asked (6 months; no answer is a no); a computer grants it if the money is at least its **price** — **two
  years of what the port yields** (its people's tax at 2, and its spice money: §6), at least 10,000 a year, × (1 − its opinion of you
  ÷ 100), kept between half and twice that; **half for your first post** (a newcomer's price), and **a quarter more for each post you
  have** already, anywhere, and **half again if your
  navy is twice its own** — the holders play the newcomers off — unless it thinks worse of you than −50 or you are its rival. The same
  proposal to the same country once in 5 years.
- **Outbidding.** A port with 3 posts takes a fourth only by **outbidding**: half again the price, and half again what the post that
  paid least paid (the youngest of equals). Granting it closes that post — the holder **breaks its agreement** with that post's owner.
- **In a peace** (§10, Peace terms): posts in the loser's ports, wherever they lie — a post is had by sea, not by marching — each
  weighing in the price as a quarter of the port's people would; and the loser's own posts in others' ports, **handed to the winner**
  as old as they were (the Dutch at Malacca), each weighing an eighth.
- **What it gives,** while the two are **not at war**: **10,000 a year**, and a **quarter of the port's spice money** — the posts there
  together at most half, shared equally — twice that, as the spice money, to a country that sails for the Indies; the port's holder
  keeps the rest. The port is a port of the owner's for
  its **fleets** (they may put in) and for its **armies**, which may enter it, set out from it on a sea lane and land at it (§8) — the
  port alone, not the land around it. And the two are **contacts** (§4) for the spread of ideas and of guns.
- **A charter.** A post that has stood **25 years** in a port that is a **town** — not a city, not the holder's capital, nor all it
  has — may become a **colony**: the owner asks for a charter, and the port becomes its own for **five years of what the port
  yields** × (1 − the holder's opinion ÷ 100), between half and twice; a computer grants it for that from a country it thinks no
  worse of than 0, and not its rival; a person is asked. Bombay, Madras, Macau. It changes hands as in a peace — no conquest, no
  warmonger score. And in a war, **a port where you have a post is within your reach** for a peace (§10, Peace terms), wherever it lies.
- **Losing one.** A **war** between the owner and the port's holder **closes** it until peace: no money, no port. The holder may
  **cancel** a post at any time: that **breaks an agreement** (§10). The owner may give it up, breaking nothing. A post is gone when
  its owner takes the port itself, or is out of the game; a port that changes hands otherwise keeps it, the new holder's now.

### Warmongers
Every country has a **warmonger score**, starting at 0 and shown to everyone. It rises when you
go to war for gain:

| You | On the attacking side | On the defending side |
|---|---|---|
| Declare a war | +5 | — |
| End a war holding a settlement you took in it — captured, or given to you in the peace | +1 per 1,000 of its pop (a town ≈ +10, a city ≈ +20) × the warmonger scale | **half**: +1 per 2,000 (a town ≈ +5, a city ≈ +10) × the warmonger scale |
| Make a country your vassal in a peace | +10, or half what taking its settlements would cost, whichever is more | half of that |
| Make a country your protectorate in a peace | half the vassal's | half of that |
| Make a country your vassal on demand (or your protectorate a vassal) | half the peace's (a quarter) | — |
| Make a country your protectorate on demand | a quarter of the peace's vassal | — |

**The defending side** is the country that was declared on and everyone who joined the war on its
side — defensive allies, guarantors and military allies it called in. The world sees it as the
victim, so it is forgiven half of what it takes from the aggressor. Everyone else is on the
attacking side: the country that declared and everyone who joined it.

**The warmonger scale** is the scenario's: 1, but on a larger map, where winning takes more settlements, less — Europe 1440's 0.5, so
that winning there, which takes many more settlements, does not turn the whole map against the winner. It scales the settlements taken and integrated, nothing else.

Retaking a settlement that was **your core when the war began** adds nothing, on either side.
Subjects gained through the HRE add nothing either — they agreed; one gained on demand agreed too, but the world sees a
country gathering subjects, at half what a peace would cost. The score falls
by **2 every year**, down to 0.

*Example:* Bavaria declares war on Bohemia and keeps all three of its settlements (40K) at the
peace: +5 + 40 = **45**, gone in about 22 years.

A warmonger is punished in two ways: computer countries like it less (*Opinion* below), and its
neighbours are more willing to ally with each other against it (*Alliances* below).

### Elimination
A country that has **no settlement left** — its last one taken by storm or siege (a peace never takes it, §10) — is **out of
the game**, at the end of that day or that order:

- its armies, wherever they stand, and its fleets **vanish** with every man in them, and its training and hires with them;
- its **wars end**, with no truce, and every **agreement** with it lapses, as do questions put to it or by it;
- its **subjects are free**, and if it was a subject, it is nobody's now;
- it gives **no more orders**, and nobody may declare war on it, make peace with it or propose anything to it.

It is never back: there is nothing left to come back with. Its name stays in the history of the game. Peasant rebels hold no
land of their own and are not eliminated.

**A person whose country is eliminated has lost.** A single-player game ends there, as a defeat. With other people in the
game, the player is out: they may watch it to the end, but give no orders, and are placed after everyone whose country was
still in it (the later to fall first). When every player's country has fallen, the game ends as a defeat for all.

### Computer countries
A computer-run country answers a proposal the moment it is made. You may make each kind of
proposal to the same country **once every 5 years**. The HRE proposal is not limited by this —
it has its own once-ever rule ([SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md#the-holy-roman-empire)).

**Strength** compares **military power** (§5) — armed men, cannons and sharpshooters, not ships:
```
strength = your military power ÷ their military power
```
**No army.** If the country divided by has no military power, the ratio counts as at its cap wherever
it is used — here and in `need` below. If neither side has any, it counts as 1.

**Size** compares population — every settlement each side owns, core and non-core, not counting
subjects. Unlike armies, population cannot be raised in a hurry, so size is what subject
demands and the HRE vote are rolled on:
```
size = your pop ÷ their pop
```

**Opinion.** Every computer country holds an opinion of every other country, from −100 to +100 —
the sum of everything below that applies:

| Between it and you | Opinion |
|---|---|
| You are both at war with the same country | +20 |
| You are both German states (§10, The Emperor; any holder of an HRE settlement where there is no Emperor) | +10 |
| Each full year since you were last at war with each other (or since the start) | +1, up to +20 |
| You share a border (a land route joins your settlements) | −15 |
| You are at war with one of its allies or subjects | −30 |
| You fought a war against it in the last 20 years | −25 |
| You broke an agreement with anyone in the last 10 years | −40, weighed by faith (below) |
| It refused your demand to become your subject in the last 10 years (not the HRE vote) | −30 |
| Your faiths (Religion, §2): the same | +15 |
| … or Catholic and Orthodox −10, Catholic and Hussite −20, Catholic and Sunni −25, Orthodox and Hussite 0, Orthodox and Sunni −20, Hussite and Sunni −15 | as given |
| Your warmonger score — in full if you share a border, half if you do not | −score, at most −60 |
| Its faith persecuted by your Inquisition in the last 20 years (§2, Converting) | −15 |

**A broken agreement is weighed by faith.** On a map with religions the −40 is multiplied by **1 + (its regard for the faith of
the one you betrayed − its regard for yours) ÷ 40**, between ×0 and ×2, the regards from the faith table above: a betrayal of
those it holds dear costs more, of those it scorns little or nothing. The Ottomans turning on Byzantium cost them about −5 with a
Sunni country, −55 with a Catholic one and −75 with an Orthodox one; one Catholic betraying another costs −40 with a Catholic.
The last breach in 10 years is the one weighed. On a map without religions it is −40 always.

**Peace** — strength and war progress. The computer accepts if `war score ≥ cost`:
```
war score = % of its pop you have taken in this war − % of your pop it has taken
            + 10 × (strength − 1), this part at most +30 — and counted only as far as the war has been
              fought: not at all while no settlement has changed hands, in full once either side has
              lost 10% of its people in it
cost      = settlements you ask for, as % of its pop
            + 10 for each year of its money (§2) you ask for — a year counted as at least a quarter of
              what its settlements yield, so one deep in debt does not sell peace for a few coins
            + 50 to make it your vassal · 25 to make it your protectorate, × (1 + its settlements ÷ yours) — a
              country as large as you twice that — and half as much again for a rival (SCENARIO.md, Rivalries): a
              rival bows only to a crushing defeat
            − the same for what you give: settlements, and 10 for each year of money you pay it — counted in years
              of your money or its, whichever is the more
```
**Money is counted by what it means**: what you ask, in years of its money; what you pay, in years of yours or its, whichever
is the more — no more than it costs you, nor than it is worth to it: an empire's coin is no small country's treasure, and a small
country's coin is no empire's. And **a subject is won by the war, never bought**: money you pay offsets only
the settlements, money and freedom you ask in the same terms, never the 50 or 25 of making it your vassal or protectorate.
**Land is won in the field, not at the table**: the settlements a peace gives a side may hold at most as many people as it
has taken from the other in this war, less those it has lost to it — whatever its war score. Terms asking more are refused; and
land a loser offers beyond that counts for nothing toward the price, so the rest of what the war score asks is paid in money,
freedom for its subjects, or itself as a subject. One town taken by storm may bring one more of its size at the peace, not four.
And **strength on paper wins nothing**: until a war has been fought — settlements taken, a tenth of
someone's people — the stronger side's armies count for little at the table, so a war declared and not yet fought ends, if it
ends, in a plain peace. Pops are counted as they were when the war began. A plain peace (cost 0) is accepted whenever your
war score is 0 or more.

**Alliances, guarantees and pacts** — opinion, plus how threatened it feels by its neighbours.
The computer accepts if `opinion + need ≥ the bar`:
```
need = 10 × (its strongest neighbour's military power ÷ its own − 1), between 0 and +40
     + its neighbours' highest warmonger score ÷ 2, up to +30       not counting you
```
The warmonger part never counts the country making the proposal — a warmonger frightens its
neighbours into each other's arms, not into its own.
| Proposal | Bar |
|---|---|
| You guarantee it | −20 |
| Non-aggression pact | 0 |
| It gives you military access | +10 |
| Defensive alliance | +20 (+30 for 20 years) |
| Military alliance | +40 (+50 for 20 years) |

A neighbour is any country whose settlements share a land route with its settlements.

**Coalitions.** At the start of each year, every computer country that borders a country with a
warmonger score of **30 or more** proposes a **defensive alliance** to every other
country that borders the same warmonger **and borders it too** — never to one of a faith the two regard at **−20 or worse**
(§2, Religion: Christians and Muslims, Catholics and Protestants or Hussites). Each proposal is answered as above — the warmonger
part of `need` counts for both, since neither is the warmonger. A coalition's alliance is **against that warmonger**: it brings
the ally into a war **only when the warmonger declares it** — anyone else who attacks one of them meets it alone, or with its
other allies — and it lapses at the start of a year when the warmonger's score has fallen below 30, or the moment the warmonger
is out of the game. (An alliance the two had already, or sign for themselves, is not a coalition's and does not lapse.)
**People in coalitions.** A person's country is **asked**, a question like any proposal (6 months; no answer is a no), and not
asked by the same country again for 5 years; a yes signs the coalition's alliance, if it still could be. And a person may
**found one**: in a warmonger's Diplomacy, *Coalition against it*, proposed to every country that borders the warmonger as
they do — not allied with them already, not at war with them, neither a vassal, of faiths better than −20 to each other (they
need not border each other). A computer answers as it answers another computer's coalition, once in 5 years; a person is asked.

**Becoming your subject** — mostly size, a little opinion. The HRE vote is rolled the same way
([SCENARIO.md](../scenarios/mitteleuropa/SCENARIO.md#the-holy-roman-empire)):
```
protectorate chance = size × 10 % + opinion ÷ 10 %
vassal chance       = size × 5 %  + opinion ÷ 10 %      also to turn your protectorate into a vassal
at most 75%
0% if your pop is not larger than theirs, or if their opinion of you is below −50
0% if you are its rival (SCENARIO.md, Rivalries)
0% if you hold 75% of the settlements that win (counted as for victory, subjects and all), or this
   subject would carry you to them — the HRE vote asks this too, state by state as they join, but not
   whether you are rivals
```
Near victory, nobody bows: what is left must be taken. A subject gained on demand adds to your warmonger score
(*Warmongers*).
**Refusing makes it hostile:** a country that refuses gets the −30 opinion above for 10 years,
so asking again in 5 years is much less likely to work.

You cannot demand this of a country you are at war with — make it your subject in the peace
terms instead.

---

### How the engine reads these rules

Where §10 is silent, these are the readings the game uses.

**Wars are between two countries.** Each pair at war has its own record: which of the two is on the
attacking side, the people each had when the war began (or when it joined it), and the people each has taken.
A country that joins a war fights the **principal** on the other side — the one who declared, or the one
declared on — and nobody else; those it joins do not draw in their own allies. So a peace is between two
countries, and **their allies make their own peace**. A vassal's wars end with its overlord's.
- *Who joins:* the target's defensive allies, guarantors (not one with a pact or truce with the declarer) and vassals join it at once; the declarer's vassals join the
  declarer; each side's military allies are **called**. A computer ally always joins; a human has 6 months and joins
  if it does not answer; refusing ends the alliance. A defensive ally of the attacker is not called: it was not
  attacked. A protectorate is never obliged.
- *Joining by choice:* an overlord may join any war its protectorate fights, and a protectorate any war its overlord fights,
  at any time — on that side, against the country fighting it, as an ally would: no warmonger score for declaring (the defending
  side's share at a peace, if it was the one attacked), and a pact, truce, alliance or guarantee with that enemy is broken, as by
  declaring war. A vassal has no choice to make: it is in its overlord's wars already.
- *A country that would fight an ally* — called by both sides, or allied with both — joins one side only, and the
  alliance with the other ends. That is no break of faith.
- *Declaring war* on a country you have a pact, a truce or an alliance with, or guarantee, breaks it (see below). You
  cannot declare war on your overlord — a subject breaks free instead — nor on your vassal, which is integrated, not attacked.
  You may **turn on your own protectorate**: the protection ends at once, and it is **a broken agreement** (below) — as Mehmed II
  renounced Constantinople's tribute in 1452. Only the one who declares gets the +5 warmonger score.

**Peace terms.** The proposer may take settlements of the other, give settlements of its own, ask or pay money, make the
other its vassal or protectorate, become the other's, and free subjects of the other. A computer accepts if its war
score is at least the price. The price is what is asked, in the units of §10 — and **what the proposer gives counts the
same way against it**: a country losing a war can buy peace with a city. A settlement's people are those at the start of
the war. **A peace hands over only what lies within reach** of the one who gets it: a settlement that borders its land or its
subjects' — by a road, a pass or a strait, or a port it could land at by sea lane (§8) from a port of its own or its subjects',
whatever the fleets — or that it besieges, or that is joined to those through the others of the same peace.
No town across the map changes hands at a table. **A peace leaves each side at least one settlement**: terms that would take a country's last one — or give away the
proposer's last — are refused, whoever proposes them; the last one is taken by force or not at all. Each settlement, and
each subject freed, is named once. A vassal does not sign peace: its
overlord does. A peace starts a **truce** of 5 years between the two, and sends every army left in land now closed to it
home. Offered to a human, terms wait 6 months for an answer and lapse after.

**The warmonger score at a peace** counts each settlement held that was taken in the war or given in the peace, unless it
is the holder's own core, at +1 per 1,000 people (half for the defending side of that pair); and for a vassal made +10, or half
what taking its settlements would cost if that is more (half of it on the defending side), a protectorate half of a vassal. Each pair at war is scored on its own sides: a country that joined a war is scored for its war with the principal it fought.

**Proposals.** The same proposal to the same country once in 5 years — peace, each kind of agreement, and each kind of
demand — whether it was accepted or not. An agreement cannot be proposed while at war, nor to a vassal. A guarantee is
given by the proposer; access is given by the one asked. A pact lasts 10 years, a truce 5, a guarantee 20 (one given in a war
the guarantor is fighting for it still runs out: the war goes on); none can be re-signed while it stands, and each may be
signed again once it has run out.

**Questions to a person** wait 6 months. Only one of each kind from the same country waits at a time (a new peace offer
replaces the one waiting). An answer counts only if what was asked still makes sense: a call to arms whose war is over, or
whose alliance has ended, joins nothing; a yes to a demand from a country it is now at war with is a refusal; an agreement or
a peace with a side that has become a vassal since is not signed.

**Breaking an agreement** ends the agreement, **all the breaker's alliances**, and costs its name for 10 years (−40 in
every computer country's opinion). Cancelling military access you give is not a break. Declaring war through a pact,
truce or alliance is. When an agreement ends or a peace is signed, armies in land now closed go home.

**Subjects.** A subject has one overlord, and overlords never form a ring. A vassal gives up its agreements and joins its
overlord's wars; a war between the two ends, and so does every war of its own that its overlord is not fighting (peasant
risings aside): nobody could make that peace. It cannot declare war, propose peace or make agreements: its overlord speaks
for it — and war is not declared on a vassal, but on its overlord. The tribute is a share of the subject's money *before* its own tribute — received or paid — is counted, when that
is positive; it counts in the overlord's money per year and so in its research. A subject breaks free the moment its
military power is greater than its overlord's own: raising men without weapons never frees one, and the overlord's other
subjects do not count for it. Each day this is checked.

**Friends.** A country's friends are itself, its allies of either kind, its subjects and its overlord. Their land feeds
its armies, is open to them, and a friend's army inside a besieged settlement defends it — once it is at war with the
besieger — with the owner's. A friend's army falls back, not disbands, when the garrison surrenders. Land opened by military
access is open but does not feed an army, and its holder may not capture anything there.

**Opinion** counts a country's friends as its allies, subjects and overlord. "A war fought against it in the last 20
years" includes one going on. "Years since you were last at war" run from the start of the game if there has been none.

**The Empire.** One proposal ever per country, with at least the scenario's number of settlements inside it. Every other
country that holds an Empire settlement and is not already someone's subject rolls once, in the order of their codes; a
human is asked, and a yes from one that has become someone's subject since changes nothing. A state **at war with the proposer
refuses** — at once, a person too, and a person who is at war with it by the time they say yes has refused: joining is no way
out of a war. The refusers form the League: a defensive alliance between each pair — except two at war with each other,
and a member that has since become a vassal or gone out of the game (a human refusing later joins the League as it then is). A scenario with no such number has no
proposal.

**The Emperor.** A scenario with **electors** (its SCENARIO.md, *The Holy Roman Empire* — the historical map and Europe) has a crown
instead. There a **German state** is a country with **a capital inside the Empire**, outside **Imperial Italy** (the scenario
marks it; on a map with only the plain proposal, any holder of an Empire settlement is one): on Europe 1440 Savoy and Burgundy
(its capital Brussels lies inside) are German states, Milan (Imperial Italy) and Anjou (Marseille, outside) are not — Charles the Bold
sought the crown at Trier in 1473, and the Netherlands became the Burgundian Circle — and an outsider that takes a town of the
Empire stays an outsider. Imperial Italy is land of the
Empire all the same — for the Circles' access, and for land taken from a German state. One German state wears the crown, **for life**: each year (counted on 1 January) there is a
**4% chance the Emperor dies** — unless the crown is hereditary, from the Kaiserreich proclaimed (§2): then his heir follows him in the
same country, with no election — and the throne also falls **vacant** (a hereditary crown too, and elected again from then on) when the Emperor is out of the game, someone's vassal, or no
longer a German state. Either way the throne is empty and the electors meet **six months later** — the interregnum, when
candidates make their promises. **Seven votes** choose, each belonging to a settlement. A **secular vote** (the King of Bohemia,
the Count Palatine, the Duke of Saxony, the Margrave of Brandenburg) is cast by **whoever holds its settlement**, so it is taken
with its town; a **church vote** (the Archbishops of Mainz, Trier and Cologne) only by **the country that held it at the start** —
the archbishop's own, chosen by its chapter — and is **silent** in anyone else's hands. **Candidates:** the reigning (or late)
Emperor's country while it is a German state, and every German state of **40,000 people** or more — two cities' worth, so no single
town or free city — none of them anyone's vassal, and on a map with religions **only Catholics — and, after 31 October 1517,
Protestants**. **An outsider never stands** (a game's choice: Francis I and Henry VIII stood in 1519): the Emperor must be a German state; an outsider holding a secular vote casts it for
another.
- **A vassal's electors** vote for its **overlord** whenever the overlord stands, in both rounds — a person's as a computer's: a
  vassal has no diplomacy of its own, and no vote of its own either. If the overlord does not stand, the vassal votes freely.
- **A person's electors** all vote as the person chooses (in the Diplomacy tab), or, if they have not chosen, as a computer's would.
- **A computer's** vote goes to the other candidate it scores highest — or to itself, if it stands and is the reigning or late
  Emperor's country, or has more people than that candidate:
  ```
  elector's score = its opinion of the candidate
                  + 20 for the reigning or late Emperor's country     the electors kept to a house they knew
                  + 1 for each 2,000 × x money the candidate has promised it, at most +30
                  − 20 for a candidate of 150,000 people or more
                  − 50 for one at war with it
                  − 20 for one of another faith (on a map with religions)
                  + 30 for its protector, if it is a protectorate       leaning, but free
  ```
- **Promises.** Once the throne is empty, a candidate may promise money for the vote of an elector cast by another — no more in
  all than its treasury holds then — and change or take it back until the vote. Every promise is **paid when the votes are cast,
  whoever wins**, as far as the candidate's treasury goes, to whoever casts that vote then. Promises and choices are public.

**A majority of the votes cast wins.** Without one, the electors **vote again between the two leaders**: a vassal's for its overlord if it is one of the two; a person's electors as
the person chose if it is one of the two, else as a computer's would; one of the two votes for itself; the rest for the one they
score higher. The more votes then win. A tie — for the lead, or in the second round — goes to the reigning or late Emperor's
country if it is tied, then to the larger people, then the lower code. **From 1519 every Emperor elected signs a capitulation** to
the electors: the crown loses **10 authority** at each election.

**Imperial Authority** (0 to 100) belongs to the crown, not to a country: a new Emperor takes over the old one's. It starts at
**20**. Every German state thinks **authority ÷ 5** better of the Emperor (rounded down; +4 at the start, up to +20).

| When | Authority |
|---|---|
| A year (counted on 1 January) with no two German states at war with each other | +1 |
| Otherwise, each war between German states being fought then | −1 |
| The Emperor makes peace in a war it joined as Defender of the Empire, with a war score of 0 or more | +5 |
| The Emperor wins a war of execution (below) | +10 |
| A peace between an outsider and a German state (as they were when the war began) leaves the outsider holding settlements of the Empire that are the German state's core | −5 each |
| The Emperor refuses to defend the Empire | −10 |
| The Emperor puts a state under the ban (below) | −10 |
| The Emperor declares war on a German state | −15 |
| The crown passes to another country | −10 |
| An Emperor elected from 1519 signs his capitulation | −10 |

**Defender of the Empire.** When an outsider declares war on a German state, the Emperor — if it is neither of them, at war with
neither, nobody's vassal and no subject or overlord of the attacker — is called into the war on the German state's side, like a
military ally. A person is asked, and no answer in 6 months is a yes; a computer Emperor comes if its military power is at least
half the attacker's and no pact, truce or alliance binds it to the attacker, and otherwise refuses. Refusing costs the crown 10.
**The Emperor's mercenaries.** The Emperor may have as many mercenaries as his army cap **and Imperial Authority's share of every
other German state's army cap** — half of theirs at authority 50, all of it at 100: the Empire's contingents, paid in coin. The
companies for hire in the world and each settlement's room (§8) bind him as anyone.
**The free cities' dues.** Each free city the scenario names pays the Emperor **5% of its yearly money**, when positive, while the
two are not at war — tribute, as a subject's is (on top of any it pays an overlord).

**The imperial ban.** For **10 authority** the Emperor may put a German state under the ban — one with a **warmonger score of 30**
or more, or that has **taken a settlement of the Empire from another German state in the last 10 years** (by force or in a peace,
and not from one under the ban); not one it is at war with already, **bound to by a truce or a pact**, nor its subject or overlord.
The Emperor is then at war with it: a **war of execution**, in which the Emperor counts as the **defending side** — no warmonger
score, no authority lost for attacking a German state. The two sides' vassals, defensive allies and guarantors come in as in any
war, and their military allies are called. **Every German state that thinks 0 or better of the Emperor is called to its side** —
a computer comes, if no pact, truce, alliance or guarantee binds it to the banned state; a person is asked, and no answer in 6 months
is a no — as the defending side too, with no warmonger score. **The ban lasts as long as its war**, however that ends — a peace, the
banned state out of the game; the reigning Emperor's own peace with a war score of 0 or more is a war of execution won: **+10
authority**.

**Imperial reform: the estates'.** The reforms were pushed by the estates, led by the Archbishop of Mainz, to bind the Emperor as
much as to strengthen the Empire. **The Emperor or the Archbishop of Mainz** (whoever casts that church vote) may put the next
reform in order to the **Diet** once the crown's authority reaches its level. The Diet votes at once in **three colleges**: the
**electors** (every vote cast), the **princes** (each German state but the free cities, a vote each) and the **cities** (each free
city that is a German state). A person votes in each as they have said in the Diplomacy tab (yes, no, or as a computer would); a
computer votes yes if it proposed the reform or thinks 0 or better of the one who did. A college is for it with more yes than no,
and **the reform passes with the electors and the princes both** — the cities vote, but only advise, as their college did
before 1648. A reform voted down may be put again after 5 years. A reform passed
stands for good, whoever wears the crown and whatever its authority later.

| Reform | Authority | Effect |
|---|---|---|
| **1. Eternal Public Peace** | 40 | A German state that declares war on another — **the Emperor too** — **breaks an agreement** (§10), unless the target is under the ban. Wars already fought go on. |
| **2. Imperial Chamber Court** | 55 | A German state that has **taken a settlement of the Empire from another German state** in the last 10 years (by force or in a peace, not from one under the ban) is thought **10 worse** of by every German state. |
| **3. Common Penny** | 70 | Every German state but the Emperor pays **1%** of its yearly money, when positive, into the Empire's **war chest**, not to anyone — barely collected, as it was. The chest is paid out each month to the Emperor while he is **at war with an outsider** — the Empire's foreign wars, as the Penny was raised against the Turks — **or in a war of execution**, and waits otherwise. |
| **4. Imperial Circles** | 85 | Every German state gives the Emperor **military access** (to every settlement of the Empire). When an outsider declares war on a German state, **every German state that thinks 0 or better of the Emperor joins the defence** — a computer at once, unless bound to the attacker; a person is asked, and no answer is a yes. |

**Winning** is checked every day: a country with the scenario's number of settlements — its own and its vassals' count 1, its
protectorates' ½, and so on up a chain of subjects (a vassal's vassal counts 1 for the top, a protectorate's vassal ½) — wins
at once. A subject's settlements count for it and for its overlords alike, so several may reach the number on the same day:
the one with the most settlements wins, then the most people, then the lower code. A vassal never beats its overlord, who
counts all of its settlements besides its own; a protectorate may — it keeps its own diplomacy, and wins as itself.
Otherwise, at the start of the end year, the most settlements win, then the most people (its
own and its subjects'), then the lower code. When the game is won it stops: nothing more happens and nothing is accepted. A
computer country may win, and then every human has lost.

**A long game** is a choice its host makes when opening the table (*Game length*): instead of the scenario's number, **60% of the
map's settlements** (rounded up: 53 of Central Europe: Balanced's 87, 101 of Central Europe 1440's 168, 267 of Europe's 445) — or the scenario's own
number, where that is more (Italy's two thirds, 48 of 71), so a long game is never won with less — counted the same way, and
**held for 2 years**: the first to reach it wins if it still has it 730 days later — its count may rise and fall above it
meanwhile. Every player is told when a country reaches it and when it drops below, which stops the clock; reaching it again starts
the 2 years afresh, and so does another country reaching it ahead. The end year is the same. Everything measured against victory —
the leader the others gang up on, three quarters of it where nobody bows (§10) — is measured against the long game's number.

**A short game**, the host's other choice on a map of **300 settlements or more** (Europe 1440 — on the smaller maps a normal game is
short enough), is won sooner: **a third of the map's settlements** (rounded up: 149 of Europe's 445) — or the scenario's own number,
where that is less — counted the same way and won the day it is reached, as a normal game is. The end year is the same, and everything measured against victory is
measured against the short game's number.

**The score.** A scenario may say that at the end year the highest **score** wins instead of the most settlements (World 1440, where
Ming starts with a sixth of the world and would win by holding it). Reaching the scenario's number of settlements still wins at once.
A country's **standing** is its share of the world's — of the countries still in the game — in six measures, weighted out of 100:

| Measure | Weight | What counts |
|---|---|---|
| Land | 25 | settlements, as victory counts them (a subject's for its overlord too) |
| People | 20 | its own and its subjects' |
| Wealth | 20 | what its land yields a year (§2): its settlements' tax, its capitals' money and silver, before upkeep, interest and tribute — the army is counted on its own; a subject's for its overlord too |
| Research | 15 | its own technologies at their cost in millions of R (§4); swords, cavalry, cannons and cogs at what a people without them pays to learn them (§5, Arms) — so 1, 1, 1.5 and 1; pikes and stone nothing |
| Army | 10 | its military power (§5), **averaged**: each month the average moves a 120th of the way to today's; a subject's for its overlord too |
| Navy | 10 | its ships at their price, a cog 1, a carrack 2, a galleon 3.3, a man-of-war 5, averaged as the army is; a subject's for its overlord too |

A subject counts for its overlord as victory counts its land — a **vassal's whole, a protectorate's half**, up a chain of subjects — in land,
wealth, army and navy (and its people in full); its research is its own alone. All that times its **wealth per head** — that yield over
its people, its subjects' counted the same way, against the world's — under a square root, kept between
**0.5 and 2**. A country with all of everything, as rich a head as the rest, would stand at 100. Its **score** is its standing now
**plus what it has gained** since the game began: standing + (standing − standing at the start). A country that holds what
it had keeps its standing; one that grows from 2 to 7 scores 12; one that shrinks scores less than it stands at. A country risen in
the game (§11) starts from its standing the first month it is counted: only what it gains after counts again. The score is worked out on the first of every month: everyone sees each country's score, and only its
own player what it is made of (its wealth and research tell of its money and techs). At the end year the highest score wins, then the
most settlements, then the most people, then the lower code; a long or short game is scored the same way.

**Starting wars, agreements and subjects** of a scenario count as if declared, signed and made in play: the wars are on from
the first day, the agreements are in force, the subjects are subjects (a vassal counting its years from the start), a pact has the years it has left, an alliance 20 years (or the years the scenario says it has left),
and every warmonger score is 0.

## 11. RANDOM EVENTS

Rolled at the start of each year.

| Event | Chance | Effect |
|---|---|---|
| Good harvest | 10% | +10% money that year |
| Plague | 5% (2.5% with Quarantine, §4: World 1440) | −10% pop |
| Peasant uprising | (average tax − 2)² × 25% — **0%** at tax 2, **25%** at tax 3 (§2) — plus the law's unrest: +5% under Mass levy, +15% under Scrape the barrel (§9), plus the unrest of faith, up to +10%, and +5% for 5 years after adopting the Reformation (§2, Religion), and +5% for 10 years after the Inquisition last worked (§2, Converting) | See below |

**Peasant uprising.** Overtaxed peasants rise against you. Each country rolls once a year, on 1 January, against the chance in
the table: at the starting tax of 2, under the Feudal levy, with no conquered land of another faith, it is **0%** — peasants rise
only where tax, law or faith push them. A rebel country forms with soldiers
equal to **3% of your total population** (every settlement you own, core and non-core), armed
with swords, spawning outside your capital. It holds cores on everything and attacks towns and
cities, favouring undefended ones and your core territory. **There is no peace with peasants.**

**By region**, where a scenario says so (World 1440): an uprising breaks out in **one of your towns**, drawn by the dice, and that town
and **your towns within two roads of it** each raise **3% of their own people** — a band in each, falling on its own town — not 3% of
your whole country at your capital. An empire's peasants are then no greater a danger than a small realm's, where its garrisons stand;
a province stripped of its garrisons for a war is what falls.

**Religious uprisings.** On a map with religions an uprising may be the faithful's rather than the overtaxed's: the
year's roll comes up as a religious one in proportion to the part of the chance that faith made, if the country holds any
settlement whose people are of another faith than its ruler's. Then those people **rise where they live**: in each such
settlement a band of **3% of its people**, as the rebels of their faith — *Orthodox rebels of Poland* — and they fight only
for **the settlements of their faith**, never marching on the rest. A tax uprising rises outside the capital as below, as the
country's own rebels; the two are separate bands, each joining only its own kind when it rises again.

**The rebels' behaviour.** The rebels are a country of their own, `REB1`, `REB2`…, with no money. Every
10 days each rebel band:
- **storms the town it besieges** once it is **1.35 times** the garrison behind its walls; below that it waits out the siege;
- otherwise marches on a settlement of the country it rose against (of its faith alone, for religious rebels) that it is **at
  least 1.2 times as strong as** behind its walls, by a way on which **no stronger enemy army** stands — **undefended ones
  first, then the nearest, then core ones**;
- leaving a town of its own empty, **leaves a fifth of its men to hold it**;
- with nothing it can attack, **joins the largest band** of the same rebels; and bands of the same rebels in one place
  **become one**.

**The rebels recruit.** At the start of each month:
- **a town they hold gives 1% of its people** to their band in it — a garrison forms if none stands there — up to **a tenth
  of its people** in all, however long they hold it;
- **the unrest that raised them goes on feeding them**: **0.3% of their country's people** a month for each 100% of the
  chance of an uprising, as it stands that day — at tax 3 under the Feudal levy, 25%, so 0.075% a month. The tax and the
  law's part go to the tax rebels, the faith's to the rebels of each faith, by their share of the country's people of another
  faith. Lowering the tax, or changing the law, dries them up; land of another faith made core stops feeding its faithful.

The unrest's recruits join the largest band. All are armed with swords (stone, among a people without steel: §5, Arms) and are the country's people like the first rebels (below).

Rebels take no orders and make no peace. They are fed by their own people, but still sicken in a siege. If
the country has lost its capital, they rise outside its largest settlement. The uprising is over when the
rebels have no army and hold no settlement. **A new uprising while the country's rebels are still up joins them**: the
new peasants are added to their army where they rise, if it stands there, or form a new army of the same rebels — not a
band of their own.

**Rebels who hold out become a state.** Rebels who have held land for **5 years on end** (or as many as a scenario says: World
1440, **10**) — religious rebels, all the land
of their faith, the country they rose against holding none of it — or who hold any once that country is **out of the game**, rise
as a country of their own: a *Peasant Republic of* their largest town, or for religious rebels an *Orthodox* (or other) *League of*
it. That town is its capital and every town they hold its core; it begins with a treasury of x × pop × 2, as every country began
(§2), the knowledge of the country it rose against, and that country's faith or its own. Its men are its own soldiers now, no
longer the people of the country they rose from. Its wars as rebels end; with the country it rose against, if that is still in
the game, it is at war — a war like any other, with a score, allies and a peace. From then on the computer plays it like any
country: it raises men from its own people, trades, makes alliances and peace — as a *defender*, holding what it took rather than
conquering more (one a scenario's event names, as Li Zicheng's Shun, as any other). On the map it has a code from its capital's name and
a colour of its own. Losing all its land before the 5 years are up starts them again.

**Who fights the rebels.** The rebels are at war with the country they rose against **and with every country at war with
it**: its enemies may fight them and take the towns they hold, and they fight back. Once their country is out of the game,
they are at war with **every** country, and their towns are anyone's to take. Nobody declares these wars (no warmonger
score, no allies called) and none ends in a peace; a country that makes peace with the rebels' country is no longer at war
with them, and its armies leave their land as after any peace.

**The rebels are your own people.** They are taken from your civilians (§2), spread over your
settlements in proportion to their pop, and pay no tax while they are under arms — but they stay
in your population and still count toward growth. Rebels killed are lost from your population
like any casualty (§2). A beaten rebel army with no settlement of its own to fall back to does not
die to the last man (§5): after the battle's losses, its **survivors scatter home** and become
your civilians again. The uprising is crushed when it has no army left; any settlement it still
holds is then undefended and yours to walk back into (§6).

**Leading a revolt.** A person may leave their country for its peasants: while the chance of an uprising this year — tax, law, faith
and all, at today's tax — is above **0%**, the Country tab's **Stage a peasant revolt** raises them at once, as the year's roll would
(joining a band of theirs already up), and the person leads that band. The country they left is the **computer's** from then on, for
good; a union's rulers may not leave it. A led band takes its person's orders — its armies' alone: march, besiege, storm (a town, or a
pass's post), sally out, split and merge; no money, no laws, no envoys, no peace — and no longer marches by itself; it recruits, grows,
is fought and **rises as a state** as any rebels do, and the person rules that state as any country — or, if they chose it before
(the rebels' Country tab), as **the Peasant Republic of the World**: at war with **every country** in the game, now and any that rises
later, **for good** — it treats with no one and no one with it: no peace, no treaty, no ally, no subject — and **every town it takes is
its core** at once. These wars are nobody's declaration (no warmonger score, no allies called). It wins as any country does. Crushed — no men and no settlement
— the band is no more and its person is **out of the game**. The same may be done with what a scenario's event makes (*History*,
below).

**The Great Dying.** A scenario may name peoples **without immunity** to the Old World's diseases (its SCENARIO.md, *No
immunity*), **region by region**, and for each region the share of its people it loses a year — one for the **first two years**, one
after — and the regions its epidemic spreads from, with how many years it takes to arrive. A region's epidemic begins the first time
any other country's army **reaches one of its towns** — or takes one, by force or in a peace; not their own rebels — or, if sooner, the
years given after a neighbouring region's began: the disease ran ahead of the conquerors. From the next 1 January, for **30 years**,
every town the region's peoples held at the start loses its people's share each 1 January, whoever holds it then — the first share
twice, then the other — and **every army of those peoples**, wherever it stands, loses the same share of its men: the soldiers died
with the rest. Each region's comes once in a game, and takes no dice.

**History.** A scenario may have **events** (its SCENARIO.md, *Events*: World 1440's Later Jin, the risings in Shaanxi, the fall of
Beijing): what history did on a date, **if your country has come to look like it then**. From its year, on 1 January of each of the
next **10 years**, an event befalls its country if the country is still in the game and any clause of its test is true of it: **fewer
towns** than it began with, in **debt**, a named country **holding** any of its towns of the start, **weaker** or **stronger than** a
named country, **of a named faith** (the Dutch rose against a Catholic master), **at war with** a named country, or a named country
**not holding** a named town (the Qing came through Shanhaiguan once Ming had lost Beijing).
Do well and it passes you by; an event with no test always comes. It may be:
- a **rising**: in each named town you hold, a share of its people **less your own soldiers standing there** rises, all of them one
  band of rebels (as above), which takes the name the scenario gives it if it rises as a state;
- a **new state** rising in the named towns you hold — a share of each town's people its army — at war with you (the Safavids at Tabriz);
  it may come with a commercial economy (§2), the Indies to sail for (§6), walls or a star fort on its towns, another country's guarantee (§10), ten years' truce with its other neighbours,
  the colonies a named country founded that you hold, wherever they lie (the Dutch Republic takes Burgundy's: §2, *Colonies*),
  a fleet in its port and a sea power's allowance of ships (the Dutch Republic, behind its star forts and waters and England's guarantee);
- a **split**: groups of your towns become new countries of their own, at peace with you (the Bahmani sultanate in five); it may come with
  ten years' truce for each with its neighbours, you among them, and **for good**: the towns no longer core for you (the Deccan
  sultanates, never won back by Bidar);
- an **inheritance**: your country passes whole to another, as a union does — never a person's country (Hungary after Mohács,
  Aragon to Castile in 1479);
- a **cession**: named towns you hold pass to another country, core for it, without a war (Dijon to France in 1482) — and **for good**
  if the scenario says so: no longer core for you either, so no war for them back but as for any other town (Liaodong to the Later Jin);
- a **strengthening**: an army at your capital — or at a named town, if you hold it (the Qing at Shanhaiguan) — money, cores on
  named towns, perhaps a new name;
- a **war** you declare, as declaring does — **to the end** if the scenario says so: then your computer makes no peace in it, however it
  goes, and asks none (World 1440's Cortés and Pizarro); a person is free; or only the news.

An event may befall **whoever holds a town** then, not a named country (the Safavids rise against the holder of Tabriz).

A test may be for **people only** (World 1440's late Ming, the Wars of the Roses): a computer's country meets it always — the computer's Ming falls as
history's did — and a person's only if they play as badly. **Five years before** its year an event is foretold to you, and the Country tab's *History* lists what the next 20 years hold, with its
test and where you stand — and another country's events that would give you its crown or its towns (Aragon's to Castile in 1479), with that country's test. A rising, a new state or a split may be **put off 10 years** by buying **relief** — remitted taxes, grain, gifts to the lords — for two
years of the tax of the towns it names (of all your land if it names none) — but never less than **half a year of all your tax** — as much
again the second time, and **no more than twice**; unless the scenario says it
**cannot be bought off** (Ming's peasants). No dice: what an event does is decided by the state alone. A port an event gives away (a
new state's, a split's, a town ceded) is lost to the fleets as a captured one is (§7): the old owner's fleets in it slip out, and a
country left with no port has its fleets paid off. A state an event makes is a computer country like any,
its code and colour on the map the scenario's — unless a person leads it. **Leading what an event makes** (a rising's rebels, a new
state, one of a split's countries; the Dutch Republic, the Safavids, the Later Jin): a person whose own country it befalls may, from the
*History* list, **stage it now and lead it** once its year has come — it happens at once, **whatever its test**, if they still hold any of
the towns it names — or, before its year, sign up to **lead it when it comes**, which they may take back until then. When it happens they
leave their country for good, the computer's from then on, and play what it made; a rising none rose in (its towns' garrisons as large
as its share) leaves them where they were. A union's rulers may not.

