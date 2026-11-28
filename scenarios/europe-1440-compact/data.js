// Geography of the Europe 1440: Compact scenario: the Europe map (scenarios/europe-1440) with fewer, larger states and a settlement for
// about every 600,000 people — 122 instead of 445 — at 3 km a map unit instead of 1.6. tools/make-base.js projects it onto the map
// (`node tools/make-base.js scenarios/europe-1440-compact`). The towns are the large map's, where they really are; the coasts, the grey
// lands, the rivers, the seas and the mountains are its own (its data.js). The Empire keeps the seven electors' seats.

import {
    COUNTRIES as EUROPE_COUNTRIES, SETTLEMENTS as EUROPE_SETTLEMENTS, SEEDS as EUROPE_SEEDS, COAST, RIVERS, DIVIDERS as EUROPE_DIVIDERS, ZONES,
    MOUNTAINS, WASTE,
} from "../europe-1440/data.js";

const NAME = "EUROPE 1440: COMPACT";
// the large map's projection and corners, at 3 km a map unit
const PROJECTION = { parallels: [38, 62], origin: [50, 15], kmPerUnit: 3, margin: 30, include: [[29.6, 18.5], [53.0, -11.3], [72.0, 27.0]] };

// ---------------------------------------------------------------------------------------------------------
// The countries and their settlements, by the large map's names, in its order. A country's capital is its first settlement unless
// the large map's capital is kept. The states left out are folded into their neighbours, whose land takes theirs: the Irish
// lordships, Navarre, Armagnac and Foix; the bishoprics, counties and towns of the Low Countries; Siena, Ferrara, Mantua,
// Montferrat and Rimini; most of the Empire's free cities, bishoprics and small duchies (Hamburg, Bremen, Mecklenburg, Hesse, Münster,
// Würzburg, Ulm, Augsburg, Salzburg, Silesia's dukes — Breslau is Bohemia's — and the Bavarian partitions, one Bavaria); Gotland;
// Masovia; Upper Hungary; Serbia (conquered in 1439), Bosnia and the Adriatic's lords; Athens and Epirus; the Anatolian beyliks but
// Karaman; Cyprus and the Knights; Pskov, Tver, Ryazan and Theodoro. Tyrol is Austria's, the Morea Byzantium's (both one house).
// ---------------------------------------------------------------------------------------------------------
const KEEP = {
    NOR: ["Bergen", "Oslo"],
    SWE: ["Stockholm", "Linköping", "Åbo"],
    DEN: ["Copenhagen", "Aarhus", "Schleswig"],
    LIV: ["Riga", "Reval"],
    TEU: ["Danzig", "Königsberg"],
    ENG: ["London", "York", "Bristol", "Dublin", "Calais", "Rouen", "Bordeaux"],
    SCO: ["Edinburgh", "Inverness"],
    FRA: ["Paris", "Orléans", "Tours", "Bourges", "Poitiers", "Limoges", "Toulouse", "Montpellier", "Lyon", "Reims"],
    BOU: ["Clermont"],
    ANJ: ["Marseille", "Angers"],
    BUR: ["Brussels", "Dijon", "Bruges", "Amsterdam"],
    BRI: ["Nantes", "Rennes"],
    SAV: ["Chambéry", "Turin"],
    CAS: ["Toledo", "Seville", "Murcia", "Valladolid", "Burgos", "Santiago"],
    ARA: ["Barcelona", "Zaragoza", "Valencia", "Palermo", "Cagliari"],
    POR: ["Lisbon", "Porto"],
    GRA: ["Granada"],
    MIL: ["Milan", "Parma"],
    VEN: ["Venice", "Verona", "Candia"],
    GEN: ["Genoa"],
    FLO: ["Florence"],
    PAP: ["Rome", "Bologna"],
    NAP: ["Naples", "Bari", "Reggio"],
    LUB: ["Lübeck"],
    POM: ["Stettin"],
    BRA: ["Brandenburg", "Frankfurt (Oder)"],
    BRU: ["Brunswick", "Lüneburg"],
    SAX: ["Wittenberg", "Dresden"],
    COL: ["Cologne"],
    TRI: ["Trier"],
    MAI: ["Mainz"],
    PAL: ["Heidelberg"],
    NUR: ["Nuremberg"],
    WRT: ["Stuttgart", "Ulm"],
    BMU: ["Munich", "Regensburg"],
    BOH: ["Prague", "Brno", "Breslau"],
    AUS: ["Vienna", "Linz", "Innsbruck"],
    STY: ["Graz", "Ljubljana"],
    SWI: ["Bern", "Zürich"],
    POL: ["Kraków", "Poznań", "Lwów"],
    LIT: ["Vilnius", "Brest-Litovsk", "Smolensk", "Kiev"],
    HUN: ["Buda", "Zagreb", "Temesvár", "Belgrade", "Kolozsvár"],
    WAL: ["Târgoviște"],
    MOL: ["Suceava"],
    OTT: ["Edirne", "Tarnovo", "Sofia", "Skopje", "Salonica", "Bursa", "Smyrna", "Ankara"],
    BYZ: ["Constantinople", "Mistra"],
    KAR: ["Konya", "Kayseri"],
    MOS: ["Moscow", "Vladimir", "Vologda"],
    NOV: ["Novgorod", "Kholmogory"],
    GHO: ["Azak"],
    MRC: ["Fez", "Marrakesh"],
    TLE: ["Tlemcen", "Algiers"],
    TUN: ["Tunis", "Tripoli"],
};
// names that change with the folding: one Bavaria; and a capital moved — a country owning a city has one for its capital (RULES.md
// §2), and Aragon's is Barcelona, Zaragoza a town here
const RENAME = { BMU: "Bavaria" };
const CAPITAL = { ARA: "Barcelona" };

const COUNTRIES = EUROPE_COUNTRIES.filter(([code]) => KEEP[code]).map(([code, name, capital, colour]) => {
    const own = KEEP[code];
    return [code, RENAME[code] ?? name, CAPITAL[code] ?? (own.includes(capital) ? capital : own[0]), ...(colour ? [colour] : [])];
});
const KEPT = new Map(Object.entries(KEEP).flatMap(([code, names]) => names.map((n) => [n, code])));
// The cities (20K) are only the great towns of 1440, some 40,000 people or more, and the largest of a few great realms (Buda, Kraków,
// Toledo, Edirne): a settlement here stands for 600,000 people, so a country's weight should follow its settlements, not its count of
// cities — with the large map's cities, 58 of 121 were cities, and England outweighed France (experiments/README.md, 34)
const CITIES = new Set(["Paris", "London", "Brussels", "Venice", "Milan", "Genoa", "Florence", "Naples", "Rome", "Barcelona", "Seville", "Toledo", "Granada", "Lisbon", "Constantinople", "Edirne", "Cologne", "Prague", "Lübeck", "Vienna", "Moscow",
    "Novgorod", "Fez", "Tunis", "Buda", "Kraków"]);
// markers moved apart a little where two kept towns were nearer than 70 km: the electors' seats of Brandenburg and Saxony
const NUDGE = { "Brandenburg": [52.48, 12.45], "Wittenberg": [51.78, 12.70] };
const SETTLEMENTS = EUROPE_SETTLEMENTS.filter((s) => KEPT.has(s.name))
    .map((s) => ({ ...s, country: KEPT.get(s.name), city: CITIES.has(s.name) ? 1 : 0, ...(NUDGE[s.name] ? { lat: NUDGE[s.name][0], lon: NUDGE[s.name][1] } : {}) }));
for (const name of CITIES) if (!KEPT.has(name)) throw new Error(`data.js: the city ${name} is not kept`);
for (const name of KEPT.keys()) if (!SETTLEMENTS.some((s) => s.name === name)) throw new Error(`data.js: no settlement ${name} on the Europe map`);

// Sea zones: the large map's dividers, three of them moved. Skagerrak | Kattegat aimed into Jutland's coast south of Skagen: at 3 km a
// unit the point of Skagen is too thin to stop it, and it ran on across the North Sea to England. And a strait lies in the zone of a
// port at one of its ends, or no fleet of either end's can carry an army over: North Sea | English Channel from Gris-Nez to Dungeness,
// the southern end of the Strait of Dover, not across it, so that London–Calais lies in the North Sea, both towns' sea; Gulf of Cádiz |
// Alboran Sea at Gibraltar and Ceuta, the strait's eastern end, so that Seville–Fez lies in Seville's sea
const MOVED = {
    "57.75 10.65 57.92 11.55": " 57.55 10.40 57.92 11.55 ",            // Skagen
    "51.04 1.62  51.13 1.38": " 50.87 1.58  50.91 0.97 ",              // Dover: Gris-Nez – Dungeness
    "36.01 -5.60 35.78 -5.81": " 36.13 -5.35 35.89 -5.31 ",            // Gibraltar – Ceuta
};
for (const d of Object.keys(MOVED)) if (!EUROPE_DIVIDERS.some((e) => e.trim() === d)) throw new Error(`data.js: the divider ${d} has moved on the Europe map`);
const DIVIDERS = EUROPE_DIVIDERS.map((d) => MOVED[d.trim()] ?? d);

// Islands with no settlement of their own (or more land than theirs reaches), given to one: ring name -> settlement
const ISLAND_OWNER = {
    "Corsica": "Genoa", "Sardinia": "Cagliari", "Sicily": "Palermo", "Crete": "Candia", "Cyprus": "Konya", "Rhodes": "Smyrna",
    "Euboea": "Salonica", "Lesbos": "Bursa", "Chios": "Smyrna", "Corfu": "Salonica", "Mallorca": "Barcelona", "Menorca": "Barcelona",
    "Ibiza": "Barcelona", "Zealand": "Copenhagen", "Funen": "Copenhagen", "Lolland-Falster": "Copenhagen", "Fehmarn": "Schleswig",
    "Rügen": "Stettin", "Usedom": "Stettin", "Bornholm": "Copenhagen", "Öland": "Linköping", "Gotland": "Stockholm", "Saaremaa": "Riga",
    "Hiiumaa": "Reval", "Åland": "Åbo", "Texel": "Amsterdam",
};
const PIECE_OWNER = [];
// Extra seeds: a settlement's land is everything nearer (over land) to one of its seeds than to any other. The large map's, for the
// settlements kept; and with a settlement for 600,000 people the land between went to whichever great town was nearest, not to its
// 1440 lord — Perugia to Florence, Kalisz to Bohemia — so a kept settlement also has a seed at each large-map town that was its
// country's (or its folded neighbour's) and fell to another's land: the check of experiments/README.md, 34. Where the owner's land
// does not reach (Venice's Dalmatia, Genoa's colonies, Ceuta), a seed would make a detached patch, and is not used.
const TOWN_SEEDS = {
    "Rome": ["Perugia", "Ancona"], "Naples": ["L'Aquila"], "Poznań": ["Kalisz"],
    "Vilnius": ["Medininkai"], "Kiev": ["Lutsk", "Bratslav"], "Lwów": ["Kamieniec"], "Lyon": ["Nîmes", "Grenoble"],
    "Poitiers": ["La Rochelle", "Angoulême"], "Limoges": ["Périgueux"], "Dijon": ["Auxerre"], "Bruges": ["Arras", "Amiens"],
    "Buda": ["Pozsony"], "Kolozsvár": ["Brassó"], "Barcelona": ["Perpignan"], "Valencia": ["Alicante"], "Toledo": ["Jaén"],
    "Åbo": ["Viborg"], "Linköping": ["Älvsborg"], "Suceava": ["Akkerman"], "Dresden": ["Eisenach"],
    "Novgorod": ["Torzhok", "Kargopol", "Korela"], "Chambéry": ["Lausanne"], "Turin": ["Nice"],
    // and where the first seeds overreached: Lublin, Troyes, Narbonne, Le Mans, Korela, Memel to their 1440 lords again; Anatolia's north
    // and Antalya the Sultan's; Brăila, Beloozero and Bratslav
    "Kraków": ["Sieradz", "Lublin"], "Reims": ["Troyes"], "Montpellier": ["Narbonne"], "Rouen": ["Le Mans"], "Königsberg": ["Memel"],
    "Ankara": ["Amasya", "Tokat", "Samsun"], "Smyrna": ["Antalya"], "Târgoviște": ["Brăila"], "Vologda": ["Beloozero"],
};
const AT = new Map(EUROPE_SETTLEMENTS.map((s) => [s.name, [s.lat, s.lon]]));
const SEEDS = Object.fromEntries(Object.entries(EUROPE_SEEDS).filter(([name]) => KEPT.has(name)));
for (const [name, towns] of Object.entries(TOWN_SEEDS)) {
    if (!KEPT.has(name)) throw new Error(`data.js: a seed for ${name}, which is not kept`);
    // at the town, a sixth of the way towards the settlement: a coastal town's spot may lie in the sea at 3 km a unit
    const [la, lo] = AT.get(name);
    SEEDS[name] = [...(SEEDS[name] ?? []), ...towns.map((t) => {
        const at = AT.get(t) ?? (() => { throw new Error(`data.js: no town ${t}`); })();
        return [at[0] + (la - at[0]) / 6, at[1] + (lo - at[1]) / 6].map((v) => Math.round(v * 100) / 100);
    })];
}

// Mountain passes: id, lat, lon, routes (settlement name pairs) that go through it — the large map's, between the towns kept
const PASSES = [
    ["P1",  47.13, 10.21, [ ["Innsbruck", "Zürich"] ] ],                              // Arlberg
    ["P2",  47.63, 15.83, [ ["Vienna", "Graz"] ] ],                                   // Semmering
    ["P3",  50.70, 13.95, [ ["Prague", "Dresden"] ] ],                                // Nollendorf, Ore Mountains
    ["P4",  50.42, 16.20, [ ["Prague", "Breslau"] ] ],                                // Náchod, Sudetes
    ["P5",  45.26,  6.90, [ ["Chambéry", "Turin"] ] ],                                // Mont Cenis
    ["P6",  42.80, -0.53, [ ["Zaragoza", "Toulouse"] ] ],                             // Somport
    ["P7",  44.10, 11.27, [ ["Bologna", "Florence"] ] ],                              // Futa, Apennines
];

// Routes not to draw although the lands touch: the long sides of thin triangles (by Danzig, Turin, Stuttgart, Chambéry and Wittenberg it
// is hardly longer), and Stockholm–Åbo, over the sea of Åland (a strait instead)
const NO_ROUTE = [["Königsberg", "Poznań"], ["Chambéry", "Genoa"], ["Heidelberg", "Zürich"], ["Lyon", "Turin"], ["Brunswick", "Dresden"],
    ["Stockholm", "Åbo"]];

// Sea crossings for armies (dashed lines): settlement name pairs
const STRAITS = [
    ["Copenhagen", "Aarhus"], ["Copenhagen", "Linköping"], ["Calais", "London"], ["Palermo", "Reggio"], ["Seville", "Fez"],
    ["Constantinople", "Bursa"], ["Stockholm", "Åbo"],
    // the islands' ways to the mainland: no island is out of reach of an army with the ships
    ["Cagliari", "Genoa"], ["Candia", "Mistra"], ["Dublin", "Bristol"],
];

// ---------------------------------------------------------------------------------------------------------
// Special coring (SCENARIO.md): name, what it was, its settlements as country codes or settlement names, and if proclaiming it makes a
// new state, [name, code, colour]. The large map's, less those a single country here already holds whole. make-base.js writes their
// table without the Needs column: the Kaiserreich's (Cologne, Mainz and half in all; the Emperor, authority 75) is added by hand.
// ---------------------------------------------------------------------------------------------------------
const FORMABLES = [
  [ "Kalmar Union",              "the three northern crowns under one king",              ["NOR", "SWE", "DEN"], ["Kalmar Union", "KAL", "#4f7fc0"] ],
  [ "Spain",                     "the crowns of Castile and Aragon and Granada (1512)",   ["CAS", "ARA", "GRA"], ["Spain", "SPA", "#f0b030"] ],
  [ "Great Britain",             "England and Scotland under one crown (1603)",           ["London", "York", "Bristol", "SCO"], ["Great Britain", "GBR", "#b03040"] ],
  [ "Kingdom of France",         "the realm whole again: the apanages and the great fiefs under the king", ["FRA", "ANJ", "BRI", "BOU"] ],
  [ "Italian League",            "the five powers of the Peace of Lodi (1454)",           ["MIL", "Venice", "Verona", "FLO", "PAP", "NAP"] ],
  [ "Habsburg Austria",          "the hereditary lands of the house of Habsburg",         ["AUS", "STY"] ],
  [ "Danubian Monarchy",         "the three crowns Ferdinand of Habsburg gathered in 1526", ["AUS", "STY", "BOH", "HUN"], ["Habsburg Monarchy", "HAB", "#c8b820"] ],
  [ "Hanseatic League",          "its leading towns, under Lübeck",                       ["LUB", "Danzig", "Riga", "Reval", "Cologne", "Stettin"], ["Hanseatic League", "HSL", "#a07850"] ],
  [ "Brandenburg-Prussia",       "the Hohenzollern lands of 1618",                        ["BRA", "Königsberg"], ["Brandenburg-Prussia", "BPR", "#a0a0a0"] ],
  [ "Crown of Poland",           "Poland and Royal Prussia (1466)",                       ["POL", "Danzig"] ],
  [ "Polish-Lithuanian Commonwealth", "Poland and Lithuania joined at Lublin (1569)",     ["POL", "LIT", "TEU", "LIV"], ["Poland-Lithuania", "PLC", "#e05aa0"] ],
  [ "Tsardom of Russia",         "the Russian lands gathered by Moscow (1547)",           ["MOS", "NOV"], ["Russia", "RUS", "#6fb07a"] ],
  [ "Rum",                       "Anatolia whole under the house of Osman (1515)",        ["Bursa", "Smyrna", "Ankara", "KAR"] ],
  [ "Restored Empire",           "the Empire of the Romans as the Palaiologoi dreamt it: Thrace, Macedonia and Greece", ["BYZ", "Edirne", "Salonica", "Skopje"], ["Eastern Roman Empire", "ERE", "#7a5c9e"] ],
  [ "The Maghreb",               "North Africa from the Atlantic to Tripoli, as the Almohads held it", ["MRC", "TLE", "TUN"], ["Maghreb", "MGH", "#c89050"] ],
  [ "Electoral Rhine",           "the four electors on the Rhine: Cologne, Mainz, Trier and the Palatine", ["COL", "MAI", "TRI", "PAL"] ],
  [ "Germany",                   "the German lands of the Empire as one realm",           ["Schleswig", "LUB", "POM", "BRU", "BRA", "COL", "SAX", "TRI", "MAI", "NUR", "PAL", "WRT", "BMU", "Innsbruck"], ["Germany", "GER", "#6e7f99"] ],
  [ "Kaiserreich",               "the Empire made one realm under a hereditary Kaiser — what Maximilian's reforms reached for and never won", ["Brussels", "Amsterdam", "SAV", "LUB", "POM", "BRU", "BRA", "COL", "SAX", "TRI", "MAI", "NUR", "PAL", "WRT", "BMU", "BOH", "AUS", "STY", "SWI"], ["Kaiserreich", "KSR", "#8a6d1f"] ],
  [ "Iberian Union",             "Spain and Portugal under one king (1580)",              ["CAS", "ARA", "GRA", "POR"], ["Iberian Union", "IBR", "#b9862a"] ],
  [ "Kingdom of Italy",          "the peninsula and its islands as one realm, the dream of the age's Italians", ["Turin", "MIL", "Venice", "Verona", "GEN", "FLO", "PAP", "NAP", "Palermo", "Cagliari"], ["Italy", "ITA", "#4e9a7a"] ],
  [ "Swedish Empire",            "the Baltic dominion of the Vasas (1561–1648): Finland, Livonia and Estonia, Pomerania", ["SWE", "LIV", "Stettin"], ["Swedish Empire", "SVE", "#2f5f9f"] ],
];

export {
    NAME, PROJECTION, COUNTRIES, SETTLEMENTS, SEEDS, ISLAND_OWNER, PIECE_OWNER, COAST, RIVERS, PASSES, MOUNTAINS, DIVIDERS,
    ZONES, STRAITS, NO_ROUTE, FORMABLES, WASTE,
};
