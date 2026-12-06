// Geography of the World 1440: Grand scenario (TODO.md #43), in real latitude and longitude (degrees north, east; east of 180 a
// longitude runs on past it, so that the Bering Strait's two shores stay at the map's two edges). tools/make-base.js projects it
// with the Natural Earth projection, centred on 11 E, at 5 km a map unit — so that settlements some 100 km apart, the nearest here,
// are 20 units apart on the map, as on the Europe map. Coastlines are typed by hand: Europe's, from the Europe map
// (scenarios/europe-1440/data.js), the rest of the Old World's here — the Arctic and the Pacific shores of Asia, the Indian Ocean,
// the Red Sea and Africa — and the Americas, round the coast of 1440 in points some 100 to 300 km apart.
//
// Its settlements and states (step 2): about one settlement for a million people, Europe's the Europe map's towns.

import { COAST as EUROPE_COAST, COUNTRIES as EUROPE_COUNTRIES, RIVERS as EUROPE_RIVERS, SETTLEMENTS as EUROPE_SETTLEMENTS } from "../europe-1440/data.js";
import { DIVIDERS as COMPACT_DIVIDERS, ZONES as COMPACT_ZONES } from "../europe-1440-compact/data.js";

const NAME = "WORLD 1440: GRAND";
// the map reaches the Arctic coasts of Siberia and Alaska, the Bering Strait on both sides, the Cape and Cape Horn, Iceland and Australia
const PROJECTION = { kind: "naturalEarth", origin: [0, 11], kmPerUnit: 5, margin: 30, include: [[77.7, 104.3], [66.2, 190.2], [71.4, -156.5], [65.6, -171.0], [54.0, -167.0], [-34.8, 20.0], [-39, 146], [-56.0, -67.3], [66.5, -24.5]] };

// ---------------------------------------------------------------------------------------------------------
// Coastlines. Europe's mainland ring leaves the White Sea at Kanin and closed far outside its map, to come back on the Atlantic coast
// of Morocco at Cape Juby; here it goes round instead — east along the Arctic to the Bering Strait, down the Pacific shore, round
// Southeast Asia and India, in and out of the Persian Gulf and the Red Sea, round the Horn of Africa and the Cape, and up the west
// coast to Cape Juby. The Caspian, a sea with no outlet, is a lake (LAKES: made sea again inside the land).
// ---------------------------------------------------------------------------------------------------------
const ASIA_AFRICA = `
    67.9 48.5   68.5 52.5   68.6 54.5   68.9 57.5   69.7 60.3   68.9 63.0   68.7 66.5   70.5 66.8   72.5 69.0   73.5 70.5
    72.5 72.5   70.0 73.4   66.8 72.4   68.5 74.5   71.0 73.8   72.6 75.5   72.0 78.5   70.9 80.8   72.0 81.0   73.6 80.4
    74.2 86.5   76.0 96.0   77.7 104.3  76.5 112.0  73.6 107.0  73.0 112.5  73.4 120.0  73.5 126.5  72.0 129.5  71.5 132.5
    71.6 137.0  71.5 142.0  72.4 150.0  70.8 155.0  69.6 161.0  69.8 167.5  69.6 170.5  68.9 179.4  67.0 184.5  66.2 190.2
    65.6 188.5  64.4 187.4  64.7 183.5  62.3 179.5  60.0 171.0  59.5 165.5  56.0 163.3  53.0 160.0  50.9 156.7  52.5 155.9
    56.0 155.7  58.7 157.5  60.8 162.0  61.9 160.3  59.7 154.2  59.3 149.0  59.3 143.2  56.5 137.7  54.5 136.8  53.2 141.0
    51.5 140.8  48.5 140.3  45.8 137.7  43.1 131.9  42.6 130.8  41.0 129.7  39.2 127.6  38.0 128.7  36.0 129.5  35.1 129.1
    34.7 127.7  34.6 126.4  35.6 126.5  37.0 126.6  37.8 126.2  38.7 125.2  39.8 124.3  39.5 123.0  39.0 122.0  38.8 121.2
    39.5 121.6  40.3 122.1  40.9 121.8  40.9 121.0  40.0 119.8  39.1 117.8  38.2 117.9  37.6 118.9  37.4 120.3  37.5 121.4  37.4 122.6  36.4 120.9
    36.0 120.3  35.1 119.4  34.5 119.6  33.5 120.5  32.2 121.4  31.4 121.8  30.8 121.0  30.2 121.9  29.0 121.8  27.8 120.8
    26.0 119.6  25.0 118.8  24.4 118.1  23.4 116.8  22.7 115.4  22.3 114.2  21.8 112.5  21.4 111.0  20.3 110.2  21.0 109.8
    21.6 108.5  20.9 106.7  19.8 105.8  18.5 105.9  17.0 107.2  16.0 108.2  14.0 109.2  12.2 109.2  11.0 108.6  10.4 107.1
    9.6 106.6   8.6 104.8   10.0 104.6  10.6 103.6  11.4 103.0  12.5 102.1  13.4 100.9  13.5 100.5  12.6 99.9   11.0 99.4
    9.0 99.9    7.0 100.6   6.3 102.1   5.3 103.1   3.0 103.4   1.4 104.2   1.6 103.5   2.2 102.2   3.0 101.3   4.0 100.6
    5.5 100.3   6.9 100.0   8.0 98.3    9.8 98.5    12.0 98.6   14.0 98.0   16.4 97.6   16.4 97.0   15.9 95.6   15.8 94.6
    17.4 94.5   19.0 93.8   20.4 92.8   22.3 91.8   22.7 90.5   21.8 89.5   21.6 88.0   21.4 87.0   20.3 86.7   19.5 85.2
    17.7 83.3   16.3 81.5   15.0 80.1   13.1 80.3   11.5 79.8   10.3 79.9   9.3 79.0    8.1 77.5    8.9 76.5    9.9 76.2
    11.3 75.7   12.9 74.8   14.8 74.1   15.5 73.8   17.0 73.3   18.9 72.8   20.7 72.9   21.7 72.6   22.3 72.4   21.0 72.1
    20.9 71.0   21.6 69.6   22.3 69.0   22.8 70.0   23.0 68.5   23.7 68.2   24.2 67.4   24.8 66.9   25.4 65.0   25.1 62.3
    25.3 60.6   25.6 57.8   27.1 56.3   26.8 54.7   27.5 52.6   28.9 50.8   29.9 49.2   30.0 48.6   29.3 48.0   28.0 48.7
    27.0 49.6   26.2 50.2   25.0 50.8   26.1 51.3   25.3 51.6   24.6 51.4   24.1 52.6   24.5 54.4   25.3 55.3   26.4 56.4
    25.6 56.3   24.3 56.8   23.6 58.6   22.5 59.8   21.0 59.0   20.4 58.4   18.8 57.7   17.0 54.6   16.0 52.5   15.2 50.5
    14.0 48.0   13.0 45.0   12.6 43.5   13.7 42.9   15.5 42.7   17.0 42.4   18.5 41.4   20.0 40.3   21.5 39.2   22.9 38.9
    24.1 38.1   25.8 36.8   27.5 35.4   28.5 34.8   29.5 35.0   28.5 34.6   27.73 34.25 28.6 33.4   29.95 32.55 29.4 32.7
    28.2 33.2   27.2 33.8   25.6 34.6   24.0 35.6   22.0 36.9   20.5 37.2   19.6 37.2   18.0 38.4   16.5 39.1   15.6 39.5
    14.5 40.5   13.0 42.5   12.5 43.3   11.6 43.1   11.3 43.5   10.4 45.0   10.9 47.0   11.3 49.0   11.8 51.3   10.4 51.3
    8.5 50.3    6.0 49.0    4.0 47.8    2.0 45.4    0.5 43.6    -0.4 42.5   -2.3 40.9   -4.0 39.7   -5.5 39.0   -6.8 39.3
    -8.9 39.5   -10.5 40.4  -12.5 40.6  -15.0 40.7  -16.8 39.3  -18.0 37.0  -19.8 34.8  -21.5 35.4  -24.0 35.5  -25.0 33.6
    -25.97 32.6 -28.8 32.1  -29.9 31.0  -31.5 29.6  -33.0 27.9  -33.96 25.6 -34.2 22.1  -34.8 20.0  -34.35 18.5 -33.9 18.4
    -32.0 18.3  -29.0 16.5  -26.6 15.15 -22.9 14.5  -20.0 13.0  -17.3 11.7  -15.2 12.1  -12.4 13.5  -8.8 13.2   -6.0 12.3
    -4.8 11.8   -2.3 9.6    -0.7 8.8    1.0 9.4     2.9 9.8     4.0 9.5     4.6 8.3     4.4 7.0     4.3 6.0     5.4 5.2
    6.4 3.4     6.2 1.5     5.5 -0.2    4.8 -2.2    5.2 -4.0    4.4 -7.7    6.3 -10.8   7.5 -12.5   8.5 -13.2   10.0 -14.5
    11.8 -15.6  12.6 -16.8  14.7 -17.4  16.0 -16.5  18.0 -16.1  20.8 -17.0  22.0 -16.4  23.7 -15.9  26.1 -14.5  27.9 -12.9 `;
// the Caspian's shore, from the Absheron peninsula round by the north
const CASPIAN = `
    40.45 50.05 41.9 48.6   43.0 47.5   44.3 47.2   45.5 47.6   45.8 48.6   46.6 49.5   46.9 51.5   46.6 53.0   45.3 53.1
    44.4 50.6   43.6 51.2   42.3 52.4   41.0 52.9   40.0 53.0   38.6 53.9   37.3 53.9   36.9 52.5   37.2 51.0   37.6 49.5
    38.5 48.9   39.5 49.3   40.0 49.6   40.45 50.05 `;
function worldRing(ring) {
    const n = ring.trim().split(/\s+/).map(Number), p = [];
    for (let i = 0; i < n.length; i += 2) p.push(`${n[i]} ${n[i + 1]}`);          // as numbers: "67.60" is "67.6"
    const kanin = p.indexOf("67.6 46.5"), juby = p.indexOf("28 -13.2");
    if (kanin < 0 || juby !== kanin + 9) throw new Error("data.js: Europe's coast has moved — find Kanin and Cape Juby again");
    // the three fingers of Chalkidiki, a unit wide at 5 km a unit — their outline would touch itself — drawn as one shore
    const chalk = p.indexOf("40.15 24.35");
    if (chalk < 0 || p[chalk + 5] !== "40.2 23.3") throw new Error("data.js: Europe's coast has moved — find Chalkidiki again");
    p.splice(chalk, 6, "40.35 23.9", "40.2 23.55");
    return [...p.slice(0, kanin + 1), ASIA_AFRICA.trim(), ...p.slice(juby)].join("  ");
}
const ISLANDS = [
  [ "Okinawa", ` 26.08 127.65  26.25 127.62  26.45 127.75  26.70 127.88  26.88 128.27  26.72 128.32  26.42 127.98  26.18 127.85 ` ],
  [ "the Banda Islands", ` -4.40 129.70  -4.40 130.10  -4.70 130.10  -4.70 129.70 ` ],
  [ "Halmahera and Ternate", ` 2.2 127.9  1.6 128.1  1.1 128.6  0.5 128.5  -0.1 128.3  -0.8 128.0  -0.3 127.6  0.4 127.45  0.75 127.25
    1.1 127.45  1.6 127.6 ` ],
  [ "Honshu", ` 41.5 140.9  40.5 141.5  39.3 141.9  38.3 141.5  37.05 140.9 35.7 140.85 34.9 139.9  34.6 138.85 34.6 138.2
    33.45 135.75 34.3 134.0  33.95 130.95 34.7 131.8  35.5 133.0  35.6 134.5  35.6 135.8  37.5 137.3  37.9 139.0  39.7 140.0
    40.8 140.0  41.2 140.3 ` ],
  [ "Hokkaido", ` 41.4 140.1  42.3 140.3  43.2 141.0  45.5 141.9  44.0 144.3  43.4 145.8  42.9 144.4  42.0 143.25 42.6 141.6
    41.8 141.0 ` ],
  [ "Kyushu", ` 33.95 130.9  33.5 131.7  32.5 131.7  31.5 131.4  31.0 130.65 31.2 130.2  32.0 130.2  32.7 129.8  33.3 129.4
    33.6 130.3 ` ],
  [ "Shikoku", ` 34.3 133.0  34.2 134.6  33.25 134.18 32.7 133.0  33.3 132.4  33.9 132.7 ` ],
  [ "Sakhalin", ` 54.4 142.7  52.0 143.2  48.6 144.7  46.0 142.0  45.9 142.1  47.0 142.0  50.0 142.1  52.0 141.7 ` ],
  [ "Taiwan", ` 25.3 121.6  24.0 121.65 22.0 120.85 22.6 120.3  24.0 120.4  25.0 121.0 ` ],
  [ "Hainan", ` 20.1 110.3  19.7 111.0  18.2 109.5  18.7 108.6  19.9 109.2 ` ],
  [ "Sri Lanka", ` 9.8 80.2  8.6 81.2  6.0 81.3  5.9 80.6  6.9 79.85  8.0 79.8  9.0 79.9 ` ],
  [ "Madagascar", ` -12.0 49.3  -15.5 50.5  -18.1 49.4  -21.0 48.4  -25.0 47.0  -25.6 45.1  -23.3 43.6  -20.3 44.3  -16.0 44.6
    -15.7 46.3  -13.6 48.0 ` ],
  [ "Sumatra", ` 5.6 95.3  5.2 97.5  3.6 98.7  1.6 101.4  0.0 103.8  -2.5 106.0  -3.5 106.0  -5.9 105.8  -5.5 104.6  -3.8 102.3
    -0.95 100.35  1.7 98.8  4.0 96.2 ` ],
  [ "Java", ` -5.9 106.0  -6.1 106.8  -6.7 108.6  -6.9 110.4  -6.6 111.5  -6.9 112.7  -8.0 114.4  -8.4 114.2  -8.3 111.0
    -7.7 108.6  -7.0 106.5  -6.8 105.3 ` ],
  [ "Borneo", ` 6.9 116.8  5.9 118.1  4.4 118.6  1.0 118.9  -1.2 116.9  -3.4 116.2  -4.0 114.6  -3.3 111.8  -2.9 110.0  -1.3 109.0
    0.0 109.1  2.1 109.65  1.6 110.3  2.9 111.5  4.4 113.9  5.0 115.0  6.0 116.1 ` ],
  [ "Sulawesi", ` 1.6 125.1  1.2 123.5  1.0 122.0  1.1 120.8  0.6 119.8  -0.9 119.8  -2.5 118.8  -5.1 119.4  -5.6 120.4  -3.2 120.6
    -4.2 121.0  -4.8 122.0  -4.0 123.0  -2.8 122.1  -1.0 123.3  -0.9 121.9  -0.2 120.6  0.4 121.6  0.5 123.0  0.9 124.3 ` ],
  [ "Luzon", ` 18.6 120.8  18.4 122.2  16.1 122.0  14.2 122.5  13.0 124.1  13.8 121.0  14.5 120.6  15.6 119.8  17.6 120.4 ` ],
  [ "Mindanao", ` 9.8 125.5  7.0 126.6  5.6 125.4  7.0 124.0  6.9 122.0  8.5 123.4  8.9 124.6 ` ],
  [ "Iceland", ` 66.5 -16.0  65.0 -13.6  63.4 -19.0  63.9 -22.7  65.5 -24.5  66.4 -22.5 ` ],
  [ "New Guinea", ` -0.8 131.2  -2.6 141.0  -3.8 144.5  -6.0 147.8  -10.3 150.6  -8.0 146.0  -9.0 143.3  -8.1 138.9  -5.0 136.0
    -4.0 132.5 ` ],
  [ "Australia", ` -10.7 142.5  -17.0 145.8  -25.0 153.0  -33.9 151.2  -37.8 147.0  -38.5 145.0  -38.0 140.6  -35.0 137.8
    -32.0 133.0  -31.7 128.9  -33.9 123.0  -34.9 117.8  -31.9 115.8  -26.0 113.5  -22.0 114.1  -19.0 121.4  -15.0 125.0
    -14.5 129.6  -12.4 130.8  -11.2 132.5  -12.1 136.0  -16.0 136.5  -17.6 140.8  -12.5 141.6 ` ],
];
// the Americas, one ring: from the Bering Strait round Alaska's north, the Arctic coast, Hudson Bay, Labrador and the Atlantic coast,
// the Gulf of Mexico and the Caribbean coast, round South America by the Strait of Magellan, and up the Pacific coast to Alaska
const AMERICAS = `
    65.6 -168.1 68.9 -166.2 70.6 -160.0 71.4 -156.5 70.4 -150.0 70.1 -143.0 69.5 -138.0 69.4 -134.0 69.8 -129.0 69.4 -124.0
    68.0 -115.0 68.5 -105.0 68.0 -98.0  69.5 -95.0  67.0 -90.0  68.5 -84.0  66.5 -86.0  64.0 -87.0  61.0 -94.0  58.8 -94.2
    57.0 -92.5  55.0 -82.5  51.5 -80.5  54.5 -79.5  58.5 -78.0  62.3 -77.5  60.0 -69.5  60.4 -64.5  56.5 -61.5  53.5 -56.0
    52.0 -55.7  50.3 -60.0  49.3 -66.6  48.7 -68.4  48.0 -69.6  47.3 -70.4  46.95 -71.05  46.8 -71.0  47.2 -70.2
    47.8 -69.3  48.45 -68.3  49.0 -66.3  48.8 -64.4  47.0 -65.0  46.0 -64.0  45.6 -61.5  44.6 -63.6  43.5 -65.7  45.2 -66.0
    44.4 -68.0  43.6 -70.2  42.0 -70.0  41.3 -71.5  40.6 -73.9  39.0 -74.8  36.9 -76.0  35.2 -75.5  32.0 -80.9  30.3 -81.4
    27.0 -80.1  25.1 -81.1  26.5 -82.0  29.0 -83.0  30.1 -84.3  30.4 -87.2  29.1 -89.2  29.5 -91.5  29.7 -94.0  27.0 -97.3
    25.0 -97.5  22.3 -97.8  19.2 -96.1  18.2 -94.5  18.6 -91.8  21.3 -89.7  21.5 -87.0  18.5 -88.3  16.0 -88.6  15.8 -86.0
    15.0 -83.3  11.0 -83.7  9.3 -82.2   9.4 -79.5   8.9 -77.6   10.4 -75.5  11.2 -74.2  12.4 -71.7  11.0 -71.6  11.5 -70.0
    10.5 -66.9  10.6 -62.5  8.6 -60.5   6.8 -58.2   5.8 -55.2   4.9 -52.3   1.5 -50.0   0.0 -50.0   -1.4 -48.5  -1.0 -46.0
    -2.5 -44.3  -2.9 -40.0  -3.7 -38.5  -5.2 -35.5  -8.1 -34.9  -12.97 -38.5 -16.0 -38.9 -20.3 -40.3 -22.9 -42.0 -23.0 -43.2
    -24.0 -46.3 -25.5 -48.5 -28.5 -48.8 -32.0 -52.1 -34.9 -54.9 -34.9 -56.2 -34.4 -58.3 -36.3 -56.7 -38.0 -57.5 -38.9 -62.3
    -41.0 -63.0 -42.5 -64.0 -45.0 -66.5 -47.0 -66.0 -50.0 -68.5 -52.4 -68.4 -53.9 -71.3 -52.0 -74.0 -48.0 -75.5 -46.0 -75.0
    -43.0 -74.0 -41.5 -73.5 -38.0 -73.5 -36.8 -73.1 -33.0 -71.6 -29.9 -71.3 -23.6 -70.4 -18.5 -70.3 -17.0 -72.0 -14.0 -76.2
    -12.05 -77.15 -8.1 -79.0 -5.1 -81.2 -4.6 -81.3 -2.2 -80.9 0.0 -80.1   1.8 -78.8   4.0 -77.4   7.0 -77.9   8.5 -79.0
    7.2 -80.4   8.3 -82.9   9.6 -85.1   11.0 -85.8  12.5 -87.5  13.3 -88.9  14.0 -91.0  15.0 -92.8  16.2 -95.2  15.7 -96.5
    16.8 -99.9  17.9 -102.2 19.1 -104.5 20.6 -105.3 23.2 -106.4 25.8 -109.3 27.9 -110.9 30.3 -112.7 31.7 -114.7 30.0 -114.5
    28.0 -112.8 24.8 -110.7 22.9 -109.9 24.8 -112.2 27.8 -114.9 30.0 -115.8 32.5 -117.1 34.0 -118.5 34.5 -120.5 36.6 -121.9
    37.8 -122.5 40.4 -124.4 42.8 -124.5 46.2 -124.0 48.4 -124.7 49.0 -123.1 50.5 -126.0 52.0 -128.0 54.0 -130.3 56.0 -133.5
    58.3 -136.5 59.5 -139.7 60.3 -146.0 59.3 -151.8 58.0 -153.5 57.0 -157.0 55.0 -162.0 54.8 -164.0 55.9 -160.0 58.5 -157.5
    59.0 -161.8 60.9 -164.0 61.5 -165.8 63.0 -164.5 64.5 -165.4 `;
const AMERICAN_ISLANDS = [
  [ "Greenland", ` 59.8 -43.9  61.0 -48.0  64.2 -51.7  68.7 -51.0  70.5 -54.0  72.8 -56.0  76.5 -68.5  78.0 -72.5  81.5 -61.0
    83.6 -32.0  81.5 -12.0  77.0 -18.0  72.0 -22.0  70.0 -22.5  68.0 -29.0  65.6 -37.6  62.0 -42.0 ` ],
  [ "Baffin Island", ` 70.5 -68.5  73.6 -79.5  72.0 -86.0  70.0 -84.5  68.5 -76.0  65.0 -72.5  62.5 -64.8  64.0 -63.0  67.0 -61.5 ` ],
  [ "Newfoundland", ` 51.6 -55.5  49.5 -53.5  47.6 -52.7  46.6 -53.1  47.6 -55.9  47.6 -59.3  49.0 -58.3  50.5 -57.4 ` ],
  [ "Cuba", ` 23.1 -82.4  22.6 -79.2  21.2 -76.2  20.2 -74.1  19.9 -75.8  20.6 -77.7  21.6 -79.0  22.0 -81.0  21.9 -84.95 ` ],
  [ "Hispaniola", ` 19.9 -72.8  19.8 -70.0  19.3 -68.5  18.5 -68.3  18.2 -70.0  18.2 -71.5  18.0 -74.5  19.0 -73.5 ` ],
  [ "Jamaica", ` 18.5 -78.3  18.5 -76.3  17.9 -76.2  17.8 -78.0 ` ],
  [ "Puerto Rico", ` 18.5 -67.2  18.4 -65.6  18.0 -65.8  18.0 -67.2 ` ],
  [ "Vancouver Island", ` 50.8 -127.9  48.4 -123.4  48.6 -124.7  50.0 -127.5 ` ],
  [ "Tierra del Fuego", ` -52.6 -68.6  -53.0 -70.5  -54.9 -71.5  -55.98 -67.3  -54.6 -65.1  -53.6 -67.7 ` ],
];
const LAKES = [["the Caspian", CASPIAN]];
// Europe's islands but Euboea, a unit off the mainland at 5 km a unit: the land of one settlement round both would touch itself
const COAST = [...EUROPE_COAST.filter(([name]) => name !== "Euboea").map(([name, ring]) => [name, name === "mainland" ? worldRing(ring) : ring]), ...ISLANDS, ["the Americas", AMERICAS], ...AMERICAN_ISLANDS];

// ---------------------------------------------------------------------------------------------------------
// The states of 1440 and their settlements: about one for a million people, so that each country's share of the map's settlements is
// about its share of the world's people — Europe's towns the Europe map's, by name (as the Compact map picks them), the rest of the
// world's here. [name, country, lat, lon, flags]: city (20K), port.
// ---------------------------------------------------------------------------------------------------------
// Europe, North Africa and Anatolia: the Europe map's towns, fewer — the Compact map's states, the smallest of them folded again
// (Bourbon, Pomerania, Brunswick, Nuremberg, Württemberg and the Morea into their neighbours); the Empire's seven electors kept
const EUROPE_KEEP = {
    NOR: ["Bergen", "Oslo"], SWE: ["Stockholm", "Åbo"], DEN: ["Copenhagen", "Aarhus", "Schleswig"], LIV: ["Riga", "Reval"],
    TEU: ["Danzig", "Königsberg"], ENG: ["London", "York", "Dublin", "Calais", "Rouen", "Bordeaux"], SCO: ["Edinburgh"],
    FRA: ["Paris", "Orléans", "Bourges", "Poitiers", "Toulouse", "Montpellier", "Lyon", "Reims"], ANJ: ["Marseille"],
    BUR: ["Brussels", "Dijon", "Amsterdam"], BRI: ["Nantes"], SAV: ["Turin"],
    CAS: ["Toledo", "Seville", "Murcia", "Valladolid", "Burgos", "Santiago"], ARA: ["Barcelona", "Zaragoza", "Valencia", "Palermo", "Cagliari"],
    POR: ["Lisbon", "Porto"], GRA: ["Granada"], MIL: ["Milan"], VEN: ["Venice", "Verona", "Candia"], GEN: ["Genoa"], FLO: ["Florence"],
    PAP: ["Rome", "Bologna"], NAP: ["Naples", "Bari"], LUB: ["Lübeck"], BRA: ["Brandenburg"], SAX: ["Wittenberg"], COL: ["Cologne"],
    TRI: ["Trier"], MAI: ["Mainz"], PAL: ["Heidelberg"], BMU: ["Munich"], BOH: ["Prague"], SIL: ["Breslau"], AUS: ["Vienna"], STY: ["Graz"],
    SWI: ["Bern"], POL: ["Kraków", "Poznań", "Lwów"], LIT: ["Vilnius", "Smolensk", "Kiev"], HUN: ["Buda", "Zagreb", "Belgrade", "Kolozsvár"],
    WAL: ["Târgoviște"], MOL: ["Suceava"], OTT: ["Edirne", "Sofia", "Skopje", "Salonica", "Bursa", "Smyrna", "Ankara"],
    BYZ: ["Constantinople"], KAR: ["Konya"], TRE: ["Trebizond"], AQQ: ["Diyarbakır"], MOS: ["Moscow", "Vladimir", "Vologda"],
    NOV: ["Novgorod", "Kholmogory"], GHO: ["Azak"], MRC: ["Fez", "Marrakesh"], TLE: ["Tlemcen"], TUN: ["Tunis", "Tripoli"],
};
const EUROPE_RENAME = { BMU: "Bavaria" };
const EUROPE_CAPITAL = { ARA: "Barcelona", GHO: "Sarai" };
// the world's capitals where a country's first town listed is not its seat
const WORLD_CAPITAL = { HOR: "Hormuz", FRS: "Shiraz", LOD: "Lahore", JAU: "Jaunpur", BEN: "Pandua", MLW: "Mandu", GUJ: "Ahmedabad", BAH: "Bidar", VIJ: "Vijayanagara", MEW: "Chittor" };
// the cities of the Europe map that stay cities: the great towns of 1440 (as on the Compact map)
const EUROPE_CITIES = new Set(["Paris", "London", "Brussels", "Venice", "Milan", "Genoa", "Florence", "Naples", "Rome", "Barcelona", "Seville",
    "Toledo", "Granada", "Lisbon", "Constantinople", "Edirne", "Cologne", "Prague", "Lübeck", "Vienna", "Moscow", "Novgorod", "Fez", "Tunis",
    "Buda", "Kraków"]);

// the rest of the world's states: code, name, capital (its first settlement below), colour for the great ones
const WORLD_COUNTRIES = [
    // the Middle East, Persia and the steppe
    ["MAM", "Mamluk Sultanate", "#e8d090"], ["HEJ", "Sharifate of Mecca"], ["YEM", "Rasulid Yemen"], ["ZAY", "Zaydi Imamate"],
    ["OMN", "Imamate of Oman"], ["HOR", "Hormuz"], ["QAR", "Qara Qoyunlu", "#b8a0c8"], ["GEO", "Georgia"], ["SHI", "Shirvan"],
    ["TRX", "Transoxiana", "#b8d890"], ["FRS", "Fars", "#a0d0e0"], ["TIM", "Timurid Empire", "#9fc8a0"], ["UZB", "Uzbek Khanate"], ["KAZ", "Khanate of Kazan"],
    ["MOG", "Moghulistan"], ["OIR", "Oirats", "#d0b890"], ["NYU", "Northern Yuan"], ["KDL", "Kara Del"], ["TIB", "Tibet"],
    // East Asia
    ["MNG", "Ming", "#f0c870"], ["JIA", "Jianzhou Jurchens"], ["JOS", "Joseon", "#a8c8e8"], ["RYU", "Ryukyu"], ["JPN", "Ashikaga Japan", "#e8a8a8"], ["OUC", "Ōuchi"], ["SHM", "Shimazu"],
    // Southeast Asia
    ["DVT", "Đại Việt", "#d8a0a0"], ["CHA", "Champa"], ["KHM", "Khmer Empire"], ["AYU", "Ayutthaya", "#c8b0e0"], ["LNA", "Lan Na"],
    ["LXA", "Lan Xang"], ["AVA", "Ava"], ["MMO", "Möng Mao"], ["HAN", "Hanthawaddy"], ["ARK", "Arakan"], ["MLC", "Malacca"], ["SAM", "Samudera Pasai"],
    ["MJP", "Majapahit", "#c0d8a0"], ["SUN", "Sunda"], ["BRN", "Brunei"], ["TER", "Ternate"], ["BAN", "Banda"], ["TON", "Tondo"], ["LUW", "Luwu"],
    // the Russian principalities Moscow had still to gather (added after the first map: their towns' ids after every other town's)
    ["TVE", "Tver", "#c8b4d8"], ["RYA", "Ryazan"], ["PSK", "Pskov"], ["PRM", "Great Perm"],
    // South Asia
    ["LOD", "Lodis"], ["JSL", "Jaisalmer"], ["CHP", "Champaner"], ["COC", "Cochin"], ["DEL", "Delhi Sultanate", "#a8d0c0"], ["JAU", "Jaunpur"], ["BEN", "Bengal Sultanate", "#c8d890"], ["ORI", "Gajapati Orissa"],
    ["MLW", "Malwa"], ["GUJ", "Gujarat Sultanate"], ["KHA", "Khandesh"], ["BAH", "Bahmani Sultanate", "#d8b8a0"],
    ["VIJ", "Vijayanagara", "#e8b8d0"], ["CLT", "Calicut"], ["VND", "Venad"], ["KOT", "Kotte"], ["JAF", "Jaffna"], ["MEW", "Mewar"],
    ["GWA", "Gwalior"], ["KSH", "Kashmir"], ["SND", "Sindh"], ["AHO", "Ahom"], ["NEP", "Nepal"], ["GON", "Gondwana"],
    ["KMT", "Kamata"],
    // Africa south of the Sahara
    ["ALW", "Alodia"], ["ETH", "Ethiopia", "#d0a878"], ["ADA", "Adal"], ["AJU", "Ajuran"], ["MOM", "Mombasa"], ["MLN", "Malindi"],
    ["KIL", "Kilwa"], ["MUT", "Mutapa"], ["ZIM", "Zimbabwe"], ["NDO", "Ndongo"], ["KON", "Kongo"], ["KIT", "Kitara"], ["KNB", "Kanem-Bornu"], ["HAU", "Kano"], ["SON", "Songhai"],
    ["TUA", "Timbuktu"], ["MAL", "Mali", "#e0c080"], ["MSI", "Mossi"], ["JOL", "Jolof"], ["EDO", "Benin"], ["OYO", "Oyo"], ["DAR", "Darfur"],
    ["AIR", "Aïr"], ["BON", "Bono"], ["LOA", "Loango"],
    // the Americas
    ["TCH", "Tochtepec"], ["AZT", "Triple Alliance", "#a0c8a8"], ["TOT", "Totonacs"], ["TLX", "Tlaxcala"], ["PUR", "Purépecha"], ["ZCT", "Zacatecos"], ["MIX", "Tututepec"], ["ZAP", "Zaachila"],
    ["HUA", "Huastec"], ["MAY", "Mayapan"], ["QUI", "K'iche'"], ["ITZ", "Itza"], ["PIP", "Cuzcatlan"], ["ZAQ", "Hunza"], ["MUI", "Bacatá"],
    ["INC", "Inca", "#e0b870"], ["COA", "Colla"], ["CRC", "Charka"], ["CHM", "Chimor", "#c8a8c0"], ["CHI", "Chincha"], ["QTO", "Quito"], ["CNR", "Cañari"],
    ["DIA", "Diaguita"], ["MAP", "Mapuche"], ["TUP", "Tupinambá"], ["GUA", "Guaraní"], ["TAI", "Taíno"], ["IRO", "Haudenosaunee"],
    ["ALG", "Chesapeake Algonquians"], ["COS", "Coosa"], ["NAT", "Natchez"], ["PUE", "Pueblo"], ["CAL", "Calusa"],
];
const WORLD_SETTLEMENTS = [
    // the Mamluks: Egypt and Syria; Mecca, the Yemen, Oman and Hormuz
    ["Cairo", "MAM", 30.05, 31.25, "city"], ["Alexandria", "MAM", 31.2, 29.92, "port"],
    ["Jerusalem", "MAM", 31.78, 35.23, ""], ["Damascus", "MAM", 33.51, 36.29, "city"],
    ["Aleppo", "MAM", 36.2, 37.15, "city"],
    ["Mecca", "HEJ", 21.42, 39.83, ""],
    ["Ta'izz", "YEM", 13.58, 44.02, ""], ["Aden", "YEM", 12.8, 45.03, "port"], ["Sana'a", "ZAY", 15.35, 44.2, ""],
    ["Nizwa", "OMN", 22.93, 57.53, ""], ["Muscat", "HOR", 23.6, 58.55, "port"], ["Hormuz", "HOR", 27.1, 56.45, "port"],
    // the Qara Qoyunlu, Georgia and Shirvan
    ["Tabriz", "QAR", 38.08, 46.29, "city"], ["Baghdad", "QAR", 33.31, 44.36, "city"], ["Basra", "QAR", 30.51, 47.81, "port"],
    ["Tbilisi", "GEO", 41.72, 44.79, ""], ["Shamakhi", "SHI", 40.63, 48.64, ""],
    // the Timurids of Shah Rukh
    ["Herat", "TIM", 34.35, 62.2, "city"], ["Samarkand", "TRX", 39.65, 66.96, "city"], ["Bukhara", "TRX", 39.77, 64.42, ""],
    ["Mashhad", "TIM", 36.3, 59.6, ""], ["Isfahan", "FRS", 32.65, 51.67, "city"], ["Shiraz", "FRS", 29.6, 52.53, "city"], ["Kabul", "TIM", 34.53, 69.17, ""],
    ["Kandahar", "TIM", 31.62, 65.71, ""], ["Tashkent", "TRX", 41.3, 69.24, ""],
    // the steppe and the high plateau
    ["Chimgi-Tura", "UZB", 57.15, 65.53, ""], ["Kazan", "KAZ", 55.79, 49.12, ""],
    ["Sarai", "GHO", 48.6, 45.0, ""], ["Astrakhan", "GHO", 46.35, 48.05, ""],
    ["Kashgar", "MOG", 39.47, 75.99, ""], ["Turfan", "MOG", 42.95, 89.18, ""],
    ["Khovd", "OIR", 48.0, 91.64, ""], ["Karakorum", "OIR", 47.2, 102.83, ""], ["Kherlen", "NYU", 47.6, 109.5, ""],
    ["Hami", "KDL", 42.83, 93.5, ""], ["Lhasa", "TIB", 29.65, 91.11, ""], ["Shigatse", "TIB", 29.27, 88.88, ""],
    // Ming China
    ["Beijing", "MNG", 39.9, 116.4, "city"], ["Nanjing", "MNG", 32.06, 118.78, "city"], ["Hangzhou", "MNG", 30.27, 120.15, "city port"],
    ["Suzhou", "MNG", 31.3, 120.6, "city"], ["Kaifeng", "MNG", 34.8, 114.35, "city"],
    ["Xi'an", "MNG", 34.27, 108.94, "city"], ["Chengdu", "MNG", 30.66, 104.07, "city"], ["Wuchang", "MNG", 30.55, 114.3, "city"],
    ["Changsha", "MNG", 28.2, 112.97, ""], ["Nanchang", "MNG", 28.68, 115.89, ""], ["Fuzhou", "MNG", 26.07, 119.3, "port"],
    ["Quanzhou", "MNG", 24.9, 118.59, "port"], ["Guangzhou", "MNG", 23.13, 113.26, "city port"], ["Guilin", "MNG", 25.27, 110.29, ""],
    ["Kunming", "MNG", 25.04, 102.71, ""], ["Guiyang", "MNG", 26.65, 106.63, ""], ["Chongqing", "MNG", 29.56, 106.55, ""],
    ["Taiyuan", "MNG", 37.87, 112.55, ""], ["Datong", "MNG", 40.08, 113.3, ""], ["Jinan", "MNG", 36.65, 117.0, ""],
    ["Dengzhou", "MNG", 37.8, 120.75, "port"], ["Tianjin", "MNG", 39.13, 117.2, "port"], ["Liaoyang", "MNG", 41.27, 123.17, ""],
    ["Lanzhou", "MNG", 36.06, 103.83, ""], ["Yinchuan", "MNG", 38.47, 106.27, ""], ["Zhangye", "MNG", 38.93, 100.45, ""],
    ["Jiuquan", "MNG", 39.73, 98.5, ""], ["Hanzhong", "MNG", 33.07, 107.03, ""], ["Xiangyang", "MNG", 32.0, 112.12, ""],
    ["Luoyang", "MNG", 34.62, 112.45, ""], ["Anqing", "MNG", 30.53, 117.05, ""], ["Huizhou", "MNG", 29.87, 118.43, ""],
    ["Ningbo", "MNG", 29.87, 121.55, "port"], ["Wenzhou", "MNG", 28.0, 120.67, "port"], ["Jiujiang", "MNG", 29.7, 116.0, ""],
    ["Ganzhou", "MNG", 25.85, 114.93, ""], ["Chaozhou", "MNG", 23.66, 116.62, "port"], ["Wuzhou", "MNG", 23.48, 111.28, ""],
    ["Nanning", "MNG", 22.82, 108.32, ""], ["Dali", "MNG", 25.6, 100.27, ""], ["Yulin", "MNG", 38.28, 109.73, ""],
    ["Linqing", "MNG", 36.84, 115.7, ""], ["Huai'an", "MNG", 33.5, 119.13, ""], ["Xuzhou", "MNG", 34.27, 117.18, ""],
    ["Fengyang", "MNG", 32.87, 117.56, ""], ["Hefei", "MNG", 31.82, 117.23, ""], ["Yueyang", "MNG", 29.37, 113.1, ""],
    ["Changde", "MNG", 29.03, 111.7, ""], ["Hengyang", "MNG", 26.9, 112.6, ""], ["Leizhou", "MNG", 20.9, 110.08, "port"],
    ["Qiongzhou", "MNG", 20.04, 110.34, "port"], ["Baoding", "MNG", 38.87, 115.48, ""], ["Zhengding", "MNG", 38.14, 114.57, ""],
    ["Xuanfu", "MNG", 40.6, 115.0, ""], ["Shanhaiguan", "MNG", 40.0, 119.75, "port"], ["Luzhou", "MNG", 28.88, 105.43, ""],
    ["Kuizhou", "MNG", 31.02, 109.53, ""], ["Yan'an", "MNG", 36.6, 109.48, ""], ["Pingyang", "MNG", 36.08, 111.52, ""],
    ["Zhangde", "MNG", 36.1, 114.35, ""], ["Nanyang", "MNG", 33.0, 112.53, ""], ["Jinhua", "MNG", 29.08, 119.65, ""],
    // Korea and Japan
    ["Hanseong", "JOS", 37.57, 126.98, "city"], ["Pyongyang", "JOS", 39.02, 125.75, ""], ["Gyeongju", "JOS", 35.84, 129.21, ""],
    ["Jeonju", "JOS", 35.82, 127.15, ""], ["Hamhung", "JOS", 39.92, 127.54, ""], ["Jianzhou", "JIA", 41.73, 125.0, ""],
    ["Kyoto", "JPN", 35.01, 135.77, "city"], ["Kiyosu", "JPN", 35.22, 136.85, ""],
    ["Kamakura", "JPN", 35.32, 139.55, "port"], ["Kasugayama", "JPN", 37.15, 138.24, ""], ["Kaga", "JPN", 36.56, 136.65, ""],
    ["Hiraizumi", "JPN", 38.99, 141.11, ""], ["Tosaminato", "JPN", 41.03, 140.33, "port"], ["Fukuoka", "JPN", 34.66, 133.92, ""],
    ["Ōtakasaka", "JPN", 33.56, 133.53, "port"], ["Yamaguchi", "OUC", 34.18, 131.47, ""], ["Hakata", "OUC", 33.59, 130.4, "port"],
    ["Kagoshima", "SHM", 31.6, 130.56, "port"], ["Shuri", "RYU", 26.22, 127.72, "port"],
    // Southeast Asia
    ["Thăng Long", "DVT", 21.03, 105.85, "city"], ["Thanh Hóa", "DVT", 19.8, 105.78, ""], ["Vinh", "DVT", 18.68, 105.68, "port"],
    ["Vijaya", "CHA", 13.9, 109.1, "port"], ["Panduranga", "CHA", 11.57, 108.98, "port"], ["Phnom Penh", "KHM", 11.56, 104.92, ""],
    ["Angkor", "KHM", 13.41, 103.87, ""], ["Ayutthaya", "AYU", 14.35, 100.57, "city"], ["Phitsanulok", "AYU", 16.82, 100.26, ""],
    ["Nakhon Si Thammarat", "AYU", 8.43, 99.96, "port"], ["Chiang Mai", "LNA", 18.79, 98.98, ""], ["Luang Prabang", "LXA", 19.89, 102.14, ""],
    ["Vientiane", "LXA", 17.97, 102.6, ""], ["Ava", "AVA", 21.86, 95.98, ""], ["Möng Mao", "MMO", 24.0, 97.85, ""], ["Möng Yang", "MMO", 24.78, 96.37, ""], ["Prome", "AVA", 18.82, 95.22, ""], ["Pegu", "HAN", 17.33, 96.48, ""],
    ["Martaban", "HAN", 16.53, 97.6, "port"], ["Mrauk U", "ARK", 20.59, 93.19, ""], ["Malacca", "MLC", 2.2, 102.25, "port"],
    ["Samudera", "SAM", 5.2, 97.15, "port"], ["Trowulan", "MJP", -7.56, 112.38, "city"], 
    ["Palembang", "MJP", -2.98, 104.75, "port"], ["Pakuan", "SUN", -6.6, 106.8, ""], ["Brunei", "BRN", 4.89, 114.94, "port"],
    ["Tondo", "TON", 14.6, 120.97, "port"], ["Malangke", "LUW", -2.75, 120.7, "port"], ["Ternate", "TER", 0.79, 127.38, "port"],
    // South Asia
    ["Awadh", "JAU", 26.8, 82.2, ""], ["Bihar", "JAU", 25.2, 85.52, ""], ["Kalpi", "JAU", 26.12, 79.74, ""], ["Sirhind", "LOD", 30.65, 76.39, ""],
    ["Ajmer", "MEW", 26.45, 74.64, ""], ["Jaisalmer", "JSL", 26.92, 70.9, ""], ["Broach", "GUJ", 21.7, 72.98, "port"], ["Champaner", "CHP", 22.49, 73.54, ""],
    ["Ujjain", "MLW", 23.18, 75.78, ""], ["Gulbarga", "BAH", 17.33, 76.83, ""], ["Warangal", "BAH", 17.97, 79.6, ""], ["Raichur", "BAH", 16.2, 77.36, ""],
    ["Goa", "VIJ", 15.5, 73.83, "port"], ["Kanchipuram", "VIJ", 12.83, 79.7, ""], ["Thanjavur", "VIJ", 10.79, 79.14, ""], ["Cochin", "COC", 9.97, 76.27, "port"],
    ["Sylhet", "BEN", 24.9, 91.87, ""],
    ["Delhi", "DEL", 28.61, 77.21, "city"], ["Lahore", "LOD", 31.55, 74.34, "city"], ["Multan", "DEL", 30.2, 71.47, ""],
    ["Jaunpur", "JAU", 25.75, 82.69, "city"], ["Kannauj", "JAU", 27.05, 79.92, ""], ["Pandua", "BEN", 24.87, 88.13, "city"],
    ["Sonargaon", "BEN", 23.65, 90.6, ""], ["Chittagong", "BEN", 22.34, 91.83, "port"], ["Satgaon", "BEN", 22.97, 88.4, "port"],
    ["Cuttack", "ORI", 20.46, 85.88, ""], ["Rajahmundry", "ORI", 17.0, 81.78, ""], ["Mandu", "MLW", 22.36, 75.39, ""],
    ["Chanderi", "MLW", 24.72, 78.13, ""], ["Ahmedabad", "GUJ", 23.03, 72.58, "city"], 
    ["Diu", "GUJ", 20.71, 70.98, "port"], ["Burhanpur", "KHA", 21.31, 76.23, ""], ["Bidar", "BAH", 17.91, 77.52, "city"],
    ["Daulatabad", "BAH", 19.94, 75.22, ""], ["Golconda", "BAH", 17.38, 78.4, ""],
    ["Dabhol", "BAH", 17.59, 73.18, "port"], ["Vijayanagara", "VIJ", 15.33, 76.46, "city"], ["Penukonda", "VIJ", 14.08, 77.6, ""],
    ["Chandragiri", "VIJ", 13.58, 79.31, ""], ["Madurai", "VIJ", 9.93, 78.12, ""],
    ["Srirangapatna", "VIJ", 12.42, 76.68, ""], ["Mangalore", "VIJ", 12.87, 74.84, "port"], ["Honavar", "VIJ", 14.28, 74.45, "port"],
    ["Calicut", "CLT", 11.25, 75.78, "port"], ["Kollam", "VND", 8.89, 76.6, "port"], ["Kotte", "KOT", 6.89, 79.92, "port"],
    ["Jaffna", "JAF", 9.66, 80.01, "port"], ["Chittor", "MEW", 24.88, 74.65, ""], ["Mandore", "MEW", 26.35, 73.03, ""],
    ["Gwalior", "GWA", 26.22, 78.18, ""], ["Srinagar", "KSH", 34.08, 74.8, ""], ["Thatta", "SND", 24.75, 67.92, "port"],
    ["Charaideo", "AHO", 26.98, 94.73, ""], ["Kathmandu", "NEP", 27.71, 85.32, ""], ["Garha", "GON", 23.12, 79.93, ""],
    ["Kamatapur", "KMT", 26.3, 89.45, ""],
    // Africa south of the Sahara
    ["Soba", "ALW", 15.5, 32.68, ""], ["Tegulet", "ETH", 9.68, 39.53, ""], ["Aksum", "ETH", 14.12, 38.72, ""],
    ["Lalibela", "ETH", 12.03, 39.04, ""], ["Dakkar", "ADA", 9.31, 42.12, ""], ["Zeila", "ADA", 11.35, 43.47, "port"],
    ["Mogadishu", "AJU", 2.04, 45.34, "port"], ["Mombasa", "MOM", -4.04, 39.67, "port"], ["Malindi", "MLN", -3.22, 40.12, "port"],
    ["Kilwa", "KIL", -8.96, 39.51, "port"], ["Sofala", "KIL", -20.15, 34.73, "port"], ["Great Zimbabwe", "ZIM", -20.27, 30.93, ""],
    ["Zvongombe", "MUT", -16.3, 31.3, ""], ["Mbanza Kongo", "KON", -6.27, 14.24, ""], ["Kabasa", "NDO", -9.2, 15.8, ""],
    ["Mubende", "KIT", 0.56, 31.39, ""], ["Bornu", "KNB", 13.1, 12.7, ""], ["Kano", "HAU", 12.0, 8.52, ""], ["Gao", "SON", 16.27, -0.04, ""],
    ["Timbuktu", "TUA", 16.77, -3.0, ""], ["Niani", "MAL", 11.4, -8.4, ""], ["Djenné", "MAL", 13.9, -4.55, ""],
    ["Ouagadougou", "MSI", 12.37, -1.52, ""], ["Linguère", "JOL", 15.4, -15.12, ""], ["Benin", "EDO", 6.34, 5.63, ""],
    ["Oyo-Ile", "OYO", 8.98, 4.26, ""], ["Ain Farah", "DAR", 15.0, 23.6, ""], ["Agadez", "AIR", 16.97, 7.99, ""],
    ["Bono Manso", "BON", 7.83, -1.83, ""], ["Loango", "LOA", -4.65, 11.8, "port"],
    // the Americas
    ["Tenochtitlan", "AZT", 19.43, -99.13, "city"], ["Cempoala", "TOT", 19.44, -96.39, "port"], ["Tochtepec", "TCH", 18.09, -96.12, ""],
    ["Tlaxcala", "TLX", 19.32, -98.24, ""], ["Tzintzuntzan", "PUR", 19.63, -101.58, ""], ["Zacatecas", "ZCT", 22.77, -102.58, ""], ["Tututepec", "MIX", 16.13, -97.6, ""],
    ["Zaachila", "ZAP", 16.95, -96.75, ""], ["Tamuín", "HUA", 22.0, -98.78, ""], ["Mayapan", "MAY", 20.63, -89.46, ""],
    ["Q'umarkaj", "QUI", 15.02, -91.17, ""], ["Nojpetén", "ITZ", 16.93, -89.89, ""], ["Cuzcatlán", "PIP", 13.7, -89.2, ""],
    ["Bacatá", "MUI", 4.7, -74.1, ""], ["Hunza", "ZAQ", 5.53, -73.36, ""], ["Cusco", "INC", -13.53, -71.97, "city"],
    ["Vilcashuamán", "INC", -13.65, -73.95, ""], ["Hatuncolla", "COA", -15.62, -70.17, ""], ["Potosí", "CRC", -19.58, -65.75, ""], ["Chan Chan", "CHM", -8.1, -79.07, "port"],
    ["Lambayeque", "CHM", -6.7, -79.9, "port"], ["Tumbes", "CHM", -3.57, -80.45, "port"], ["Chincha", "CHI", -13.42, -76.13, "port"],
    ["Quito", "QTO", -0.22, -78.51, ""], ["Guapondelig", "CNR", -2.9, -79.0, ""], ["Copiapó", "DIA", -27.37, -70.33, ""],
    ["Arauco", "MAP", -37.25, -73.32, "port"], ["Guanabara", "TUP", -22.8, -43.3, "port"], ["Lambaré", "GUA", -25.3, -57.6, ""],
    ["Jaragua", "TAI", 18.5, -72.3, "port"], ["Maisí", "TAI", 20.35, -74.5, "port"], ["Onondaga", "IRO", 43.0, -76.2, ""],
    ["Werowocomoco", "ALG", 37.4, -76.8, ""], ["Coosa", "COS", 34.6, -84.9, ""], ["Natchez", "NAT", 31.56, -91.39, ""],
    ["Pecos", "PUE", 35.55, -105.68, ""], ["Mound Key", "CAL", 26.42, -81.86, "port"],
    // the nutmeg islands' town, the only source in the world of nutmeg and mace (the Dutch took it in 1621)
    ["Banda Neira", "BAN", -4.53, 129.9, "port"],
    // the Russian lands of 1440 beyond Moscow's first three towns: Tver, Ryazan and Pskov, still their own; Nizhny Novgorod (Muscovy's
    // since 1392); and Cherdyn, the seat of Great Perm, the fur country beyond the Kama, Moscow's client and its way over the Urals
    ["Tver", "TVE", 56.86, 35.92, ""], ["Ryazan", "RYA", 54.63, 39.74, ""], ["Pskov", "PSK", 57.82, 28.33, ""],
    ["Nizhny Novgorod", "MOS", 56.33, 44.0, ""], ["Cherdyn", "PRM", 60.40, 56.48, ""],
    // colony sites (TODO.md #64): empty places on unheld coasts, each a town a country may found (RULES.md §2, Colonies) — no one's at the
    // start, and so in no country; ids after every town of 1440
    ["Quebec", "—", 46.81, -71.21, "port site"], ["Port Royal", "—", 44.74, -65.52, "port site"], ["Plymouth", "—", 41.96, -70.67, "port site"],
    ["New Amsterdam", "—", 40.71, -74.01, "port site"], ["St Augustine", "—", 29.89, -81.31, "port site"], ["Bahia", "—", -12.97, -38.51, "port site"], ["Recife", "—", -8.05, -34.88, "port site"],
    ["São Vicente", "—", -23.96, -46.39, "port site"], ["Buenos Aires", "—", -34.6, -58.38, "port site"], ["Cape Town", "—", -33.92, 18.42, "port site"],
    ["Fort Dauphin", "—", -25.03, 46.98, "port site"], ["Okhotsk", "—", 59.36, 143.24, "port site"], ["Luanda", "—", -8.84, 13.23, "port site"],
    ["Mozambique Island", "—", -15.03, 40.73, "port site"],
    // Siberia's inland sites (TODO.md #92): the Russians' river forts, founded by land from a town on a road to them — the roads across
    // the taiga are drawn by hand in SCENARIO.md (Chimgi-Tura to Tomsk and Mangazeya, Kholmogory to Mangazeya — the Pomors' way — Tomsk
    // and Mangazeya to Yakutsk, Yakutsk to Okhotsk)
    ["Tomsk", "—", 56.49, 84.95, "site"], ["Mangazeya", "—", 66.6, 82.3, "site"], ["Yakutsk", "—", 62.03, 129.73, "site"],
];

const EUROPE_KEPT = new Map(Object.entries(EUROPE_KEEP).flatMap(([code, names]) => names.map((n) => [n, code])));
// markers moved apart a little where two kept towns were nearer than 100 km: the electors' seats of Brandenburg and Saxony, of Mainz
// and the Palatine, and Florence and Bologna
const NUDGE = { "Brandenburg": [52.48, 12.45], "Wittenberg": [51.78, 12.70], "Mainz": [50.05, 8.1], "Heidelberg": [49.35, 8.8],
    "Florence": [43.7, 11.3], "Bologna": [44.55, 11.3] };
const COUNTRIES = [
    ...EUROPE_COUNTRIES.filter(([code]) => EUROPE_KEEP[code]).map(([code, name, capital, colour]) => {
        const own = EUROPE_KEEP[code];
        return [code, EUROPE_RENAME[code] ?? name, EUROPE_CAPITAL[code] ?? (own.includes(capital) ? capital : own[0]), ...(colour ? [colour] : [])];
    }),
    ...WORLD_COUNTRIES.map(([code, name, colour]) => [code, name, WORLD_CAPITAL[code] ?? WORLD_SETTLEMENTS.find((x) => x[1] === code)[0], ...(colour ? [colour] : [])]),
];
const SETTLEMENTS = [
    ...EUROPE_SETTLEMENTS.filter((x) => EUROPE_KEPT.has(x.name)).map((x) => ({ ...x, country: EUROPE_KEPT.get(x.name), city: EUROPE_CITIES.has(x.name) ? 1 : 0,
        ...(NUDGE[x.name] ? { lat: NUDGE[x.name][0], lon: NUDGE[x.name][1] } : {}) })),
    ...WORLD_SETTLEMENTS.map(([name, country, lat, lon, flags = ""]) => ({ name, country, lat, lon, city: /city/.test(flags) ? 1 : 0, port: /port/.test(flags) ? 1 : 0, hre: 0, ...(/site/.test(flags) ? { site: 1 } : {}) })),
];
for (const name of EUROPE_KEPT.keys()) if (!SETTLEMENTS.some((x) => x.name === name)) throw new Error(`data.js: no settlement ${name} on the Europe map`);
for (const [code] of WORLD_COUNTRIES) if (!WORLD_SETTLEMENTS.some((x) => x[1] === code)) throw new Error(`data.js: ${code} has no settlement`);

const ISLAND_OWNER = {
    "Honshu": "Kyoto", "Hokkaido": "— forest", "Kyushu": "Hakata", "Shikoku": "Ōtakasaka", "Sumatra": "Palembang", "Java": "Trowulan",
    "Borneo": "Brunei", "Sri Lanka": "Kotte", "Madagascar": "Kilwa", "Taiwan": "— jungle", "Hainan": "Qiongzhou", "Iceland": "Bergen", "Sulawesi": "Malangke",
    "Luzon": "Tondo", "Hispaniola": "Jaragua", "Cuba": "Maisí", "Jamaica": "Maisí", "Puerto Rico": "Jaragua", "Sakhalin": "— taiga",
    // no one's in 1440 (TODO.md #99): the Ainu's Ezo and Sakhalin, Taiwan's peoples, Mindanao's sultans, the Lusignans' Cyprus, the Knights' Rhodes
    "Mindanao": "— jungle", "Cyprus": "— forest", "Rhodes": "— forest",
};
const PIECE_OWNER = [], SEEDS = {}, FORMABLES = [];
// Mountains (decoration: tools/map.js moves one that touches something, or drops it): apexes along the world's great ranges, in the
// lands of the settlements — the ranges in the waste are its mountain kind (WASTE, below)
const MOUNTAINS = [
  // the Pyrenees, the Cantabrian range, the Alps, the Apennines, the Dinaric Alps, the Carpathians, the Balkan range, Scandinavia's
  ` 42.70 -0.90  42.60 1.20  43.05 -4.80  45.90 6.90  46.50 8.20  46.80 10.40  47.10 12.80  44.30 10.30  43.00 13.00  41.50 14.30
    44.20 16.60  43.10 18.80  49.20 20.10  48.40 24.30  46.50 25.80  45.50 23.50  42.75 24.60  42.40 23.40  62.00 9.20  65.00 14.00
    68.00 17.50 `,
  // the Atlas; the Taurus, the Pontic range and the Caucasus; Armenia's highlands; the Zagros and the Elburz
  ` 31.10 -7.60  32.80 -5.00  34.60 -1.50  37.40 32.80  38.00 36.50  40.70 39.00  43.20 42.00  42.80 44.80  42.00 46.80  39.60 42.80
    39.00 44.50  34.30 47.20  32.30 49.50  30.00 52.30  28.50 55.00  36.30 51.30  36.50 53.80 `,
  // the Hindu Kush and the Pamirs; the Himalaya; the Karakoram; the Tian Shan; the Altai
  ` 35.30 70.00  34.70 67.50  38.50 73.20  30.60 79.80  29.40 82.20  28.40 84.60  27.90 87.00  27.80 89.40  28.10 92.00  35.80 76.50
    42.20 75.00  42.80 78.50  43.20 82.00  43.60 85.50  48.70 89.00  47.50 92.00 `,
  // the Hengduan, Yunnan's ranges and the Annamites; the Qinling and the Taihang; Korea's and Japan's mountains
  ` 28.50 99.50  25.80 100.50  24.50 103.00  19.50 104.50  17.00 106.50  33.90 107.80  33.50 111.00  37.50 113.30  39.30 114.80
    38.50 128.30  36.00 137.60  35.30 138.70  33.20 131.50 `,
  // the Western and Eastern Ghats, the Vindhyas, the Arakan range
  ` 17.00 73.80  14.00 74.70  11.50 76.00  9.50 77.20  18.50 83.00  23.20 78.50  22.00 93.60 `,
  // the Ethiopian highlands, Kilimanjaro, the Drakensberg, the Fouta Djallon
  ` 13.20 38.10  11.50 39.30  9.20 38.70  7.80 39.80  -3.10 37.30  -29.20 29.40  11.00 -12.00 `,
  // the Sierra Madre and the volcanoes of Mexico; Guatemala's highlands; the Appalachians
  ` 25.50 -106.20  23.20 -104.80  24.50 -100.20  19.00 -98.60  19.60 -101.50  17.40 -99.60  15.20 -91.00  35.60 -83.50  37.60 -80.40
    39.80 -78.40  41.80 -75.40  44.20 -71.80 `,
  // the Andes, from New Granada to the south of the Incas' land
  ` 6.00 -75.30  3.00 -76.20  0.00 -78.20  -2.50 -78.70  -5.50 -79.00  -8.50 -77.70  -11.00 -76.40  -13.00 -74.50  -14.50 -71.80
    -16.50 -70.00  -18.50 -68.80  -21.00 -67.80  -24.00 -67.50  -27.50 -68.80  -30.50 -70.00  -33.50 -70.00  -36.50 -70.80 `,
];
// Routes not to draw although the lands touch: the long sides of thin triangles — the town between is hardly further (tools/map.js)
const NO_ROUTE = [
    ["Tenochtitlan", "Zaachila"], ["Xuanfu", "Shanhaiguan"], ["Liaoyang", "Xuanfu"], ["Soba", "Tegulet"],
    ["Tegulet", "Mogadishu"], ["Zeila", "Mogadishu"], ["Malindi", "Mubende"], ["Bornu", "Benin"], ["Tzintzuntzan", "Pecos"],
    ["Vilcashuamán", "Chan Chan"], ["Chan Chan", "Guapondelig"], ["Onondaga", "Coosa"],
];

// ---------------------------------------------------------------------------------------------------------
// Waste: the lands beyond the game — deserts, the frozen north, and lands no state of 1440 held — grey, held by no one. A ring may run
// through the sea, which stays sea. The oases and river valleys at their edges are left out: the Nile's, Mesopotamia's, the Tarim's.
// ---------------------------------------------------------------------------------------------------------
// (no patch of it small enough to look like a hole in someone's land: TODO.md #66 — the Thar, the Karakum and the other small
// deserts went to their neighbours' towns). Each ring says its kind — desert, jungle, mountain, steppe, taiga — which the map paints in
// a colour of its own (TODO.md #72); the last rings only paint a kind inside the waste of those before them.
const WASTE = [
  [ "the Sahara", ` 27.6 -13.6  29.5 -9.5   30.5 -5.0   32.0 -1.5   33.4 1.0    34.0 3.0    34.0 7.0    32.4 11.0   31.9 12.5   31.5 15.0
    30.5 18.5   31.5 21.0   31.6 25.0   30.5 29.0   29.0 30.5   26.0 31.5   24.0 32.5   22.0 31.3   19.5 30.5   17.5 32.0
    16.0 30.0   15.6 26.0   16.0 23.0   17.0 20.0   16.5 16.0   18.0 11.0   17.8 8.5    18.5 6.0    18.0 2.0    17.5 0.0
    17.5 -3.0   17.0 -6.0   17.5 -10.0  18.5 -12.5  19.5 -15.5  21.0 -17.5  23.7 -16.5  26.1 -15.0 `, "desert" ],
  [ "Arabia", ` 29.5 36.5  32.0 38.5  33.0 40.5  32.0 43.5  30.5 46.5  28.5 47.5  26.5 49.0  24.0 51.0  23.0 55.5  21.5 57.5  19.0 57.0
    18.0 54.0  17.0 51.0  16.5 47.0  16.0 45.5  17.5 44.0  19.5 42.5  21.5 41.5  23.5 40.5  24.5 40.5  26.5 38.5  28.0 37.0 `, "desert" ],
  [ "the Kazakh steppe", ` 46.0 60.0  49.0 60.0  50.0 72.0  47.0 78.0  45.5 74.0  45.0 69.5  46.0 63.0 `, "steppe" ],
  [ "Siberia", ` 59.5 69.0  60.2 63.0  64.0 52.0  69.0 51.5  80.0 51.5  80.0 200.0 58.0 200.0 50.0 160.0 47.0 147.0 55.0 145.5 55.0 141.3 46.3 141.0
    46.0 139.0  45.0 136.5  44.0 134.0  45.5 133.0  48.0 131.0  49.5 127.5  50.0 122.0  49.5 117.0  50.0 110.0  51.0 104.0
    51.5 97.0   51.0 92.0   51.5 85.0   53.0 80.0   55.0 75.0   57.5 71.0 `, "taiga" ],
  [ "the Taklamakan", ` 40.5 77.0  41.5 80.0  41.8 84.0  41.0 88.0  40.5 92.0  39.0 92.0  37.5 88.0  37.0 82.0  37.5 78.5  39.0 77.0 `, "desert" ],
  [ "the Gobi", ` 44.5 95.5  45.5 100.0  46.0 105.0  45.5 110.0  44.5 114.0  42.5 114.0  41.5 109.0  41.0 104.5  41.0 99.0  42.0 96.5 `, "desert" ],
  [ "the Tibetan plateau", ` 36.0 80.0  36.5 90.0  36.0 97.0  34.5 100.0  32.0 97.5  30.5 95.0  30.0 92.5  30.5 88.0  31.0 83.0  32.5 80.0
    35.0 78.5 `, "mountain" ],
  [ "the Kalahari and the Namib", ` -17.5 11.0  -18.0 16.0  -18.5 21.0  -20.0 25.5  -23.5 26.5  -26.0 25.0  -28.0 22.0  -30.0 20.0
    -33.0 19.5  -35.0 18.0  -33.0 17.0  -26.0 13.5 `, "desert" ],
  [ "the Congo forest", ` 3.5 17.0  3.0 24.0  1.0 28.0  -3.0 27.5  -6.0 24.0  -6.0 18.5  -3.0 16.0  1.0 15.5 `, "jungle" ],
  [ "Madagascar", ` -11.5 50.5  -11.5 43.0  -26.5 42.5  -26.5 48.5 `, "jungle" ],
  [ "Australia and New Guinea", ` -0.3 130.8  -1.0 150.0  -11.0 156.0  -44.0 155.0  -44.0 110.0  -21.0 110.0  -12.0 122.0  -9.5 127.5
    -6.0 130.0 `, "desert" ],
  [ "the north and west of North America", ` 49.0 -126.0  55.0 -170.0  72.0 -185.0  84.0 -185.0  84.0 -10.0  72.0 -15.0  67.5 -26.0
    62.0 -38.0  58.5 -44.0  60.0 -55.0  52.0 -57.0  50.5 -62.0  49.0 -68.0  48.0 -72.0  47.0 -78.0  47.5 -84.0  49.0 -90.0  49.0 -97.0
    37.0 -100.0 37.0 -104.0 36.8 -106.5 37.5 -108.0 37.0 -112.0 34.0 -114.0 32.0 -114.5 32.5 -118.0 40.0 -125.5 `, "taiga" ],
  [ "the Amazon and the Brazilian interior", ` 4.0 -67.0  3.0 -60.0  2.0 -55.0  -1.5 -52.0  -4.0 -48.0  -8.0 -47.0  -12.0 -44.5
    -17.0 -44.5  -21.0 -47.5  -21.5 -52.0  -19.0 -58.0  -20.0 -62.0  -18.0 -64.0  -14.0 -66.0  -12.0 -68.0  -8.0 -74.0  -3.0 -76.0
    0.0 -75.0  2.0 -72.0 `, "jungle" ],
  [ "the Pampas and Patagonia", ` -33.0 -69.0  -30.0 -64.0  -29.0 -59.5  -33.5 -58.5  -35.0 -56.0  -40.5 -61.5  -57.0 -62.0  -57.0 -78.0
    -40.0 -78.0  -40.0 -71.5  -36.0 -70.5 `, "steppe" ],
  // the woodlands between the eastern peoples' towns, and Brazil's coast between the Tupi's (TODO.md #88): one town of 1440 coloured
  // an area the size of France; the forest between them no one held
  [ "the northern woodlands and the St Lawrence", ` 49.5 -82.0  49.5 -58.0  45.5 -58.0  44.0 -63.5  43.0 -66.5  42.3 -69.0  41.2 -69.5
    40.9 -71.8  41.6 -73.2  43.8 -73.3  44.8 -74.6  45.4 -77.2  45.9 -80.0 `, "forest" ],
  [ "the woods of the Hudson and the Jersey shore", ` 41.4 -71.0  40.2 -72.8  39.4 -73.6  38.6 -74.6  39.2 -75.4  40.4 -75.0  41.0 -74.3
    41.6 -73.2 `, "forest" ],
  [ "the Appalachian forest", ` 39.0 -79.2  37.2 -80.2  36.4 -82.0  37.6 -82.8  39.6 -80.6 `, "forest" ],
  [ "the Ohio and the Great Lakes", ` 46.2 -80.6  46.2 -88.5  43.2 -91.6  39.6 -91.2  37.6 -88.2  38.4 -84.6  39.9 -81.6  41.8 -80.2
    43.5 -79.6 `, "forest" ],
  [ "the woods west of the Mississippi", ` 36.6 -93.6  36.6 -99.2  33.0 -99.2  30.4 -97.0  29.4 -94.6  31.0 -93.9  33.6 -93.2 `, "forest" ],
  [ "the southern pine woods", ` 35.9 -75.2  34.4 -76.8  32.6 -79.4  30.7 -80.6  28.6 -79.8  28.4 -82.9  29.8 -84.4  30.4 -86.6  31.6 -85.6
    32.6 -83.4  33.6 -81.4  35.0 -79.4  36.0 -77.8 `, "forest" ],
  [ "the Atlantic forest of the north-east", ` -4.0 -37.5  -4.8 -34.0  -8.0 -33.8  -13.2 -37.6  -18.2 -38.4  -20.4 -39.8  -20.2 -42.4
    -15.0 -44.8  -10.0 -45.0  -6.0 -42.5  -3.5 -41.0 `, "jungle" ],
  [ "the Atlantic forest of the south", ` -24.0 -45.6  -25.6 -47.6  -28.6 -48.2  -29.4 -50.6  -27.6 -53.6  -25.6 -53.4  -24.2 -50.0
    -23.6 -47.8 `, "jungle" ],
  // the kinds of land inside the rings above, painted over them where the ring lies in the waste and nowhere else (within)
  [ "New Guinea", ` -0.3 130.5  -1.0 151.0  -11.0 152.5  -10.8 141.0  -8.5 138.0  -6.0 130.5 `, "jungle", { within: true } ],
  [ "the Great Plains", ` 56.0 -113.0  56.0 -99.0  49.0 -96.5  37.0 -99.5  37.0 -104.5  41.0 -105.0  45.0 -108.5  49.0 -112.5 `, "steppe", { within: true } ],
  [ "the Great Basin and the deserts of the south-west", ` 44.0 -121.0  44.0 -112.0  41.0 -110.5  37.0 -109.5  33.5 -109.5  32.0 -114.8
    34.0 -117.5  38.0 -119.0  42.0 -121.0 `, "desert", { within: true } ],
  [ "the Rocky Mountains", ` 61.0 -135.0  61.0 -125.0  54.0 -118.0  49.0 -112.0  45.0 -108.0  41.0 -104.8  37.0 -104.2  37.0 -108.0
    41.0 -110.5  45.0 -113.5  49.0 -117.0  54.0 -123.0  58.0 -131.0 `, "mountain", { within: true } ],
  [ "the Sierra Nevada and the Cascades", ` 49.5 -122.5  49.5 -120.0  42.0 -120.0  38.0 -118.2  35.4 -117.8  35.4 -119.2  39.0 -121.0
    42.0 -122.0  46.0 -121.8 `, "mountain", { within: true } ],
  [ "the Andes of the south", ` -39.5 -70.0  -39.5 -73.5  -57.0 -74.0  -57.0 -66.5  -52.0 -70.5  -45.0 -70.5 `, "mountain", { within: true } ],
];

// ---------------------------------------------------------------------------------------------------------
// Rivers: the Europe map's (the Volga drawn on to the Caspian), and the world's great rivers of 1440 — the Yellow River on its course of
// the time, south of Shandong into the Huai (from 1128 to 1855)
// ---------------------------------------------------------------------------------------------------------
const WORLD_RIVERS = [
  [ "Volga", ` 57.25 32.47 56.86 35.92 56.87 37.36 57.53 38.33 58.05 38.83 57.63 39.87 57.77 40.93 57.45 42.15 56.33 44.0
    55.79 49.12 53.2 50.1  51.5 46.0  48.7 44.5  48.6 45.0  46.35 48.05 45.9 48.5 ` ],
  [ "Nile", ` 0.43 33.2  2.3 31.6  5.5 31.6  9.5 31.6  15.6 32.5  17.6 33.97 19.2 32.5  18.0 31.0  19.5 30.4  21.9 31.3  24.1 32.9
    25.7 32.6  27.2 31.2  30.05 31.25 31.4 30.4 ` ],
  [ "Niger", ` 9.5 -10.5  12.6 -8.0  14.5 -4.2  16.7 -3.0  16.27 -0.04 13.5 2.1  11.0 3.6  9.0 5.7  7.8 6.75  5.5 6.6  4.3 6.1 ` ],
  [ "Congo", ` -8.5 26.0  -5.0 27.0  0.5 25.2  1.5 22.0  0.0 18.0  -2.5 16.5  -4.3 15.3  -5.8 13.4  -6.0 12.3 ` ],
  [ "Zambezi", ` -13.5 23.0  -17.9 25.85  -16.5 29.0  -15.6 30.4  -16.2 33.6  -17.5 35.3  -18.6 36.3 ` ],
  [ "Senegal", ` 13.0 -11.0  14.5 -12.2  16.0 -14.0  16.5 -15.5  16.0 -16.5 ` ],
  [ "Tigris", ` 38.3 39.5  37.9 40.2  36.34 43.13  34.6 43.7  33.31 44.36  32.5 45.8  31.0 47.4  29.9 48.5 ` ],
  [ "Euphrates", ` 39.5 39.0  38.5 38.5  37.0 38.0  36.0 38.3  35.0 40.4  34.4 41.0  33.5 43.0  32.5 44.4  31.3 45.3  31.0 47.4 ` ],
  [ "Indus", ` 34.5 76.5  35.7 74.6  34.0 72.5  33.0 71.6  30.5 70.8  28.5 69.8  26.5 68.3  25.4 68.4  24.2 67.5 ` ],
  [ "Ganges", ` 30.9 78.9  29.9 78.2  27.1 79.9  25.4 81.9  25.3 83.0  25.6 85.1  25.2 87.2  24.6 88.0  23.5 89.5  22.5 90.3  22.0 90.8 ` ],
  [ "Brahmaputra", ` 29.3 90.0  29.2 94.0  27.8 95.5  26.6 93.0  26.1 91.7  25.5 89.8  24.0 89.8  23.0 90.6 ` ],
  [ "Yangtze", ` 34.0 92.5  32.0 97.5  28.0 99.5  26.6 101.3  28.8 104.6  28.88 105.43 29.56 106.55 31.0 109.5  30.7 111.3  29.4 113.1
    30.55 114.3 29.7 116.0  30.53 117.05 32.06 118.78 32.2 119.5  31.4 121.6 ` ],
  [ "Yellow River", ` 35.0 97.0  36.06 103.83 37.5 105.0  38.47 106.27 40.5 107.5  40.5 111.0  38.5 111.0  35.6 110.4  34.6 110.3
    34.9 113.0  34.8 114.35 34.27 117.18 33.5 119.13 34.0 120.3 ` ],
  [ "Mekong", ` 32.0 95.5  29.0 98.5  25.0 99.5  21.5 100.6  20.2 100.1  19.89 102.14 17.97 102.6 16.5 104.75 15.1 105.8  13.5 106.0
    11.56 104.92 10.5 105.6  9.8 106.4 ` ],
  [ "Irrawaddy", ` 25.5 97.4  24.3 96.3  22.0 96.0  21.86 95.98 20.0 94.9  18.82 95.22 17.0 95.0  15.8 95.0 ` ],
  [ "Mississippi", ` 47.2 -95.2  44.9 -93.1  42.5 -90.7  38.6 -90.2  37.0 -89.2  35.1 -90.1  32.3 -90.9  31.56 -91.39 30.0 -90.5  29.1 -89.2 ` ],
  [ "St Lawrence", ` 44.2 -76.5  45.5 -73.6  46.8 -71.2 ` ],
  [ "Rio Grande", ` 37.5 -106.5  35.1 -106.6  32.3 -106.8  31.7 -106.4  29.5 -104.4  29.8 -101.4  27.5 -99.5  26.0 -97.2 ` ],
  [ "Amazon", ` -10.0 -75.0  -4.5 -73.5  -4.2 -69.9  -3.1 -60.0  -2.4 -54.7  -1.5 -52.0  -0.5 -50.0 ` ],
  [ "Orinoco", ` 3.0 -65.5  6.2 -67.5  7.9 -66.0  8.1 -63.5  8.6 -61.5  8.6 -60.5 ` ],
  [ "Paraná", ` -20.0 -51.0  -25.5 -54.6  -27.3 -55.9  -27.5 -58.8  -31.6 -60.7  -33.0 -60.6  -34.4 -58.3 ` ],
  [ "Magdalena", ` 2.0 -76.3  4.2 -74.8  7.0 -73.9  9.2 -74.4  11.0 -74.8 ` ],
];
const RIVERS = [...EUROPE_RIVERS.filter(([name]) => name !== "Volga"), ...WORLD_RIVERS];

// ---------------------------------------------------------------------------------------------------------
// Sea zones: the Compact map's dividers for Europe's seas (but the Norwegian Sea's, which ran out west into the open Atlantic), and the
// world's: the Atlantic in three, each cut in three — the Old World's shores, the open ocean, the New World's — the Caribbean and the Gulf
// of Mexico, the Arctic's seas, the Indian Ocean's, the seas of East Asia, the
// Pacific in two — the map's edges cut it at the 180th meridian, and the Bering Sea with it. A divider is drawn from its middle out to
// the nearest coast (or the map's edge) at each end; a zone is named at a point inside it.
// ---------------------------------------------------------------------------------------------------------
const WORLD_DIVIDERS = [
  ` 58.62 -5.0  63.4 -19.0 `,          // Norwegian Sea | North Atlantic (Cape Wrath - Iceland)
  ` 66.1 -22.2  68.7 -28.0 `,          // Norwegian Sea | the open ocean (the Denmark Strait: Iceland to where the ocean's eastern edge meets Greenland)
  ` 71.1 25.8  76.0 25.8 `,            // Norwegian Sea | Barents Sea (the North Cape, out north)
  ` 69.7 60.3  76.0 60.3 `,            // Barents Sea | Siberian Sea (the Yugorsky Strait, out north)
  ` 66.0 189.0  66.0 192.5 `,          // Siberian Sea | Bering Sea (Uelen, out east)
  ` 51.2 156.6  51.2 170.0 `,          // Bering Sea | Western Pacific (Cape Lopatka, out east)
  ` 43.3 145.6  51.2 156.9 `,          // Sea of Okhotsk | Western Pacific (Hokkaido - Kamchatka)
  ` 45.2 142.15  46.5 142.15 `,       // Sea of Japan | Sea of Okhotsk (La Pérouse)
  ` 51.8 141.2  51.8 141.6 `,          // Sea of Japan | Sea of Okhotsk (the Tatar Strait)
  ` 41.2 140.5  41.7 140.5 `,         // Sea of Japan | Western Pacific (Tsugaru)
  ` 34.9 129.0  33.8 130.1 `,          // Sea of Japan | East China Sea (the Korea Strait)
  ` 31.0 130.65  25.3 121.6 `,         // East China Sea | Western Pacific (Kyushu - Taiwan)
  ` 31.2 121.6  34.8 126.6 `,          // East China Sea | Yellow Sea (the Yangtze's mouth - Korea's south-west)
  ` 25.1 121.1  25.6 119.6 `,          // East China Sea | South China Sea (the Taiwan Strait)
  ` 22.0 120.85  18.6 120.8 `,         // South China Sea | Western Pacific (the Luzon Strait)
  ` 13.1 123.9  9.5 125.6 `,           // Celebes Sea | Western Pacific (Luzon - Mindanao)
  ` 14.0 121.3  6.6 116.9 `,           // South China Sea | Celebes Sea (Luzon - Borneo)
  ` 5.9 125.3  1.3 124.6 `,            // Celebes Sea | Western Pacific (Mindanao - Sulawesi)
  ` -1.0 117.0  -0.9 120.1 `,          // Celebes Sea | Java Sea (the Makassar Strait)
  ` 1.3 103.8  0.5 103.8 `,            // South China Sea | Bay of Bengal (the Strait of Malacca)
  ` -3.0 106.2  -2.9 109.9 `,          // South China Sea | Java Sea (Sumatra - Borneo)
  ` -5.85 105.78  -6.05 105.98 `,      // Java Sea | Indian Ocean (the Sunda Strait)
  ` -8.0 114.5  -5.4 120.2 `,          // Java Sea | Banda Sea (Java - Sulawesi)
  ` 1.35 124.6  1.0 127.8 `,           // Banda Sea | Western Pacific (Sulawesi - Halmahera)
  ` -0.4 128.1  -1.0 131.5 `,           // Banda Sea | Western Pacific (Halmahera - New Guinea)
  ` -8.1 114.0  -12.8 131.0 `,         // Banda Sea | Indian Ocean (Java - northern Australia)
  ` -10.5 142.6  -9.1 142.9 `,         // Banda Sea | Western Pacific (the Torres Strait)
  ` -38.5 145.0  -45.0 145.0 `,        // Indian Ocean | Western Pacific (Bass, out south)
  ` 6.1 80.7  5.3 95.6 `,              // Bay of Bengal | Indian Ocean (Sri Lanka - Sumatra)
  ` 9.4 79.3  9.2 79.8 `,              // Bay of Bengal | Indian Ocean (the Palk Strait)
  ` 11.3 50.5  8.4 77.4 `,             // Arabian Sea | Indian Ocean (Cape Guardafui - Cape Comorin)
  ` 26.5 56.4  27.0 56.4 `,            // Arabian Sea | Persian Gulf (the Strait of Hormuz)
  ` 12.8 42.6  12.8 43.6 `,           // Arabian Sea | Red Sea (Bab el Mandeb)
  ` -34.8 20.0  -40.0 20.0 `,          // South Atlantic | Indian Ocean (Cape Agulhas, out south)
  ` -55.3 -66.5  -57.0 -66.5 `,        // South Atlantic | Eastern Pacific (Cape Horn, out south)
  ` 4.4 -7.7  -5.2 -35.4 `,            // Atlantic | South Atlantic (Cape Palmas - Cabo São Roque): the African coast to Guinea is the Old
                                       // World's own sea, coasted by the Portuguese long before anyone crossed the ocean
  // the open ocean between the Old World and the New (RULES.md §8): a band down the middle of the Atlantic, from Iceland and Greenland to
  // the map's foot, west of Cape Verde and east of Brazil's bulge — its eastern edge and its western
  ` 45.0 -21.3  0.0 -18.0 `,           // the Old World's Atlantic | the open ocean (aimed at Iceland's south shore)
  ` 45.0 -37.7  0.0 -32.0 `,           // the open ocean | the New World's Atlantic
  ` 37.0 -9.0  31.5 -9.8 `,            // Gulf of Cádiz | Atlantic (Cape St Vincent - Essaouira)
  ` 25.0 -81.0  23.15 -81.0 `,         // Gulf of Mexico | Atlantic (the Florida Straits)
  ` 21.5 -86.9  21.9 -84.95 `,         // Gulf of Mexico | Caribbean Sea (the Yucatán Channel)
  ` 20.1 -74.0  19.7 -73.2 `,          // Caribbean Sea | Atlantic (the Windward Passage)
  ` 18.5 -68.3  18.4 -67.2 `,          // Caribbean Sea | Atlantic (the Mona Passage)
  ` 18.0 -65.8  10.6 -62.5 `,          // Caribbean Sea | Atlantic (Puerto Rico - Paria)
  ` 60.1 -44.3  56.3 -61.9 `,          // North Atlantic | Labrador Sea (Cape Farewell - Labrador)
  ` 66.6 -53.8  66.6 -61.5 `,          // Labrador Sea | Arctic Ocean (the Davis Strait)
  ` 61.8 -70.0  63.3 -70.0 `,          // Labrador Sea | Hudson Bay (the Hudson Strait)
  ` 66.5 -86.0  68.5 -80.0 `,          // Hudson Bay | Arctic Ocean (Foxe Basin)
  ` 65.6 -168.1  65.6 -171.0 `,        // Arctic Ocean | Eastern Bering Sea (Cape Prince of Wales, out west)
  ` 55.2 -162.0  55.2 -167.0 `,        // Eastern Bering Sea | Eastern Pacific (the Alaska Peninsula, out west)
  ` 23.6 -110.2  23.4 -106.2 `,        // Gulf of California | Eastern Pacific
  // the oceans cut down to size (a zone no wider than some 4,000 km): coast to coast, so as not to cross the open ocean's band
  ` 9.5 77.5  -40.0 77.5 `,            // Indian Ocean | Eastern Indian Ocean (Cape Comorin, out south)
  ` -7.2 106.5  -40.0 106.5 `,         // Eastern | Southern Indian Ocean (Java, out south)
  ` -10.5 39.5  -13.5 49.0 `,          // Indian Ocean | Mozambique Channel (Cape Delgado - Madagascar's north)
  ` -24.5 45.0  -25.5 32.0 `,          // Mozambique Channel | Indian Ocean (Madagascar's south - Mozambique)
  ` 8.3 -80.3  8.3 -175.0 `,           // the Pacific's north | its south (Panama, out west)
  ` 24.0 -110.5  -40.0 -110.5 `,       // the Pacific's east | its middle (Cabo San Lucas, out south)
  ` 43.35 144.0  43.35 185.0 `,        // Western Pacific | North-West Pacific (Hokkaido, out east)
  ` -5.0 143.0  43.0 143.0 `,          // Western Pacific | Pacific Ocean (New Guinea - Hokkaido)
  ` 6.8 5.0  -40.0 5.0 `,              // South Atlantic | Gulf of Guinea (the Niger's mouth, out south)
];
const NORWEGIAN_OUT_WEST = "58.62 -5.00 58.62 -9.00";
if (!COMPACT_DIVIDERS.some((d) => d.trim() === NORWEGIAN_OUT_WEST)) throw new Error("data.js: the Norwegian Sea's divider has moved on the Compact map");
const DIVIDERS = [...COMPACT_DIVIDERS.filter((d) => d.trim() !== NORWEGIAN_OUT_WEST), ...WORLD_DIVIDERS];
const ZONES = [
    ...COMPACT_ZONES.map(([name, lat, lon]) => (name === "Atlantic" ? ["North Atlantic", 50.0, -15.0] : [name, lat, lon])),
    ["Atlantic", 25.0, -18.0], ["South Atlantic", -25.0, -10.0],
    ["Eastern Indian Ocean", -15.0, 90.0], ["Southern Indian Ocean", -32.0, 108.0], ["Mozambique Channel", -18.0, 41.0],
    ["Coast of Mexico", 14.0, -100.0], ["North Pacific", 38.0, -130.0], ["South Pacific", -25.0, -130.0],
    ["North-West Pacific", 47.0, 165.0], ["Pacific Ocean", 15.0, 150.0], ["Gulf of Guinea", -5.0, 8.0],
    ["North Atlantic Ocean", 50.0, -30.0], ["Mid-Atlantic Ocean", 25.0, -28.0], ["South Atlantic Ocean", -20.0, -23.0],
    ["Western North Atlantic", 47.0, -45.0], ["Sargasso Sea", 28.0, -60.0], ["Western South Atlantic", -25.0, -40.0], ["Caribbean Sea", 15.0, -75.0], ["Gulf of Mexico", 25.0, -90.0],
    ["Labrador Sea", 61.5, -56.0], ["Hudson Bay", 60.0, -85.0], ["Arctic Ocean", 76.0, -120.0], ["Barents Sea", 73.0, 40.0],
    ["Siberian Sea", 76.0, 130.0], ["Bering Sea", 58.0, 177.0], ["Eastern Bering Sea", 60.0, -169.0], ["Western Pacific", 20.0, 133.0],
    ["Eastern Pacific", -15.0, -88.0], ["Gulf of California", 27.0, -111.0], ["Sea of Okhotsk", 55.0, 148.0], ["Sea of Japan", 40.0, 135.0],
    ["East China Sea", 29.0, 125.5], ["Yellow Sea", 35.5, 123.5], ["South China Sea", 12.0, 113.0], ["Celebes Sea", 3.0, 121.5],
    ["Java Sea", -5.0, 111.0], ["Banda Sea", -5.0, 127.0], ["Bay of Bengal", 15.0, 88.0], ["Indian Ocean", -10.0, 62.0],
    ["Arabian Sea", 15.0, 63.0], ["Persian Gulf", 27.0, 51.0], ["Red Sea", 20.0, 38.5], ["Caspian Sea", 42.0, 51.0],
];

// Mountain passes: id, lat, lon, routes (settlement name pairs) that go through it
const PASSES = [
    ["P1", 42.80, -0.53, [["Zaragoza", "Toulouse"]]],                // Somport, the Pyrenees
    ["P2", 45.26, 6.90, [["Turin", "Lyon"]]],                        // Mont Cenis, the Alps
    ["P3", 47.00, 11.50, [["Munich", "Verona"]]],                    // the Brenner
    ["P4", 44.10, 11.27, [["Bologna", "Florence"]]],                 // the Futa, the Apennines
    ["P5", 42.47, 2.86, [["Barcelona", "Montpellier"]]],             // Le Perthus, the eastern Pyrenees
    ["P6", 47.63, 15.83, [["Vienna", "Graz"]]],                      // the Semmering
    ["P7", 49.43, 21.70, [["Kraków", "Buda"]]],                      // the Dukla, the Carpathians
    ["P8", 48.80, 23.10, [["Lwów", "Kolozsvár"]]],                   // the Verecke, the Carpathians
    ["P9", 44.00, 25.30, [["Sofia", "Târgoviște"]]],                 // the Danube's crossing over the Balkan range
    ["P10", 37.28, 34.78, [["Konya", "Aleppo"]]],                    // the Cilician Gates, the Taurus
    ["P11", 42.75, 44.62, [["Tbilisi", "Sarai"]]],                   // the Darial, the Caucasus
    ["P12", 34.40, 46.40, [["Baghdad", "Isfahan"]]],                 // the Zagros Gates, on the road by Behistun
    ["P13", 35.20, 68.90, [["Kabul", "Samarkand"], ["Kabul", "Tashkent"]]],   // the Hindu Kush
    ["P14", 34.08, 71.10, [["Kabul", "Multan"]]],                    // the Khyber
    ["P15", 29.60, 67.50, [["Kandahar", "Thatta"]]],                 // the Bolan
    ["P16", 35.50, 77.80, [["Srinagar", "Kashgar"]]],                // the Karakoram
    ["P17", 40.10, 73.60, [["Kashgar", "Tashkent"]]],                // the Terek, the Tian Shan
    ["P18", 28.30, 85.40, [["Kathmandu", "Shigatse"]]],              // Kyirong, the Himalaya
    ["P19", 27.40, 88.90, [["Lhasa", "Kamatapur"]]],                 // the Chumbi valley, the Himalaya
    ["P20", 32.20, 105.60, [["Chengdu", "Hanzhong"]]],               // the Jianmen, the road to Shu
    ["P21", 33.80, 108.00, [["Hanzhong", "Xi'an"]]],                 // the Qinling
    ["P22", -13.40, -72.60, [["Cusco", "Vilcashuamán"]]],            // the Apurímac gorge, the Andes
    ["P23", 2.00, -76.50, [["Quito", "Bacatá"]]],                    // the Andes of the north
];

// Sea crossings for armies (dashed lines): settlement name pairs — an island's way to the mainland, the narrow seas
const STRAITS = [
    ["Calais", "London"], ["Copenhagen", "Aarhus"], ["Seville", "Fez"], ["Constantinople", "Bursa"], ["Palermo", "Naples"],
    ["Cagliari", "Genoa"], ["Candia", "Smyrna"], ["Dublin", "York"],
    ["Hakata", "Gyeongju"], ["Qiongzhou", "Leizhou"], ["Jaffna", "Madurai"], ["Malacca", "Samudera"],
    ["Pakuan", "Palembang"], ["Brunei", "Malacca"], ["Malangke", "Trowulan"], ["Tondo", "Quanzhou"], ["Aden", "Zeila"],
    ["Maisí", "Jaragua"], ["Shuri", "Kagoshima"], ["Ternate", "Malangke"],
];


export {
    NAME, PROJECTION, COUNTRIES, SETTLEMENTS, SEEDS, ISLAND_OWNER, PIECE_OWNER, COAST, RIVERS, PASSES, MOUNTAINS, DIVIDERS,
    ZONES, STRAITS, NO_ROUTE, FORMABLES, WASTE, LAKES,
};
