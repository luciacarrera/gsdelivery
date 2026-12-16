// The clickable presentation of the corrugated mycobolism map, rebuilt as vector text, ink connectors
// and the separate illustrations. Placement follows images/myc3234.png (3000 world units = its width). Coordinates are in world units. Each beat is one click; its links draw first, then its
// items fade in. Words without an arrow of their own appear with the click before them (the question
// at 10 gets its own click, zoomed in). The camera
// only moves at the picture's numbered transitions (the numbers themselves are not drawn), framing the
// whole section including its incoming arrow.

export const WORLD = { w: 3000, h: 1876 }

export type Rect = readonly [x: number, y: number, w: number, h: number]

export type Item =
  // center: x is the middle of each line rather than its left edge
  | { kind: 'text'; x: number; y: number; lines: string[]; size: number; bold?: boolean; center?: boolean }
  | { kind: 'img'; src: string; alt: string; x: number; y: number; w: number; h: number }
  | { kind: 'panel'; x: number; y: number; w: number; h: number }
  // The interactive 3D cardboard box from the old diagram site, drawn over the map in this rect
  | { kind: 'box3d'; x: number; y: number; w: number; h: number }

export type Link = { d: string; red?: boolean }

/**
 * move: the camera moves here, framing everything this beat and the following ones (up to the next
 * move) will show, measured from the drawing. include: extra area to keep in that frame.
 * overview: frame the whole map, filling the window.
 */
export type Beat = { move?: boolean; include?: Rect; overview?: boolean; links?: Link[]; items?: Item[] }

const TEXT = 21
const SMALL = 20
// The labels that carry a number in the picture: the steps of the story
const TITLE = 32

/** Text whose left edge (or, with center, middle) is x and whose first line is centred on y; '\n' breaks lines. */
const text = (x: number, y: number, s: string, size = TEXT, bold = false, center = false): Item => ({
  kind: 'text',
  x,
  y,
  lines: s.split('\n'),
  size,
  bold,
  center,
})
const img = (src: string, alt: string, x: number, y: number, w: number, h: number): Item => ({
  kind: 'img',
  src,
  alt,
  x,
  y,
  w,
  h,
})
const panel = (x: number, y: number, w: number, h: number): Item => ({ kind: 'panel', x, y, w, h })
const box3d = (x: number, y: number, w: number, h: number): Item => ({ kind: 'box3d', x, y, w, h })
const grey = (d: string): Link => ({ d })
const red = (d: string): Link => ({ d, red: true })

export const BEATS: Beat[] = [
  // 1
  { move: true, items: [text(300, 366, 'Temporary structures', TITLE)] },

  // 2
  {
    move: true,
    links: [grey('M552,352 C760,250 1050,139 1265,139')],
    items: [img('tent.png', 'Red tent', 1290, 145, 190, 120), text(1275, 139, 'Temporary structures of today', SMALL)],
  },
  { links: [grey('M1497,150 C1515,125 1530,100 1552,100')], items: [text(1560, 100, 'not organic', SMALL)] },
  { links: [grey('M1499,154 C1530,145 1555,140 1577,140')], items: [text(1585, 140, 'often single-use', SMALL)] },
  { links: [grey('M1499,162 C1530,172 1560,179 1585,179')], items: [text(1593, 179, 'Around 30kg Co2e', SMALL)] },
  { links: [grey('M1497,168 C1515,195 1535,225 1562,225')], items: [text(1570, 225, 'easy to travel with', SMALL)] },

  // 3
  {
    move: true,
    links: [grey('M552,378 C650,400 720,461 806,461')],
    items: [
      img('shelter-tent.png', 'Black goat-hair tent', 768, 362, 145, 76),
      img('shelter-leaf.png', 'Leaf shelter', 993, 362, 115, 80),
      img('shelter-yurt.png', 'Yurt', 797, 512, 120, 78),
      img('shelter-stone.png', 'Stone hut', 978, 508, 106, 80),
      text(911, 461, 'Nomadic temporary\nStructures', 28, false, true),
    ],
  },
  { links: [grey('M1014,461 C1080,462 1150,464 1200,464')], items: [text(1210, 464, 'organic', SMALL)] },
  { links: [grey('M1014,467 C1080,472 1100,512 1130,515')], items: [text(1140, 515, 'minimal embodied carbon', SMALL)] },
  { links: [grey('M1014,473 C1110,475 1110,570 1142,576')], items: [text(1152, 576, 'typically not portable', SMALL)] },

  // 4: leaves "Nomadic temporary Structures" past the black tent and the yurt
  {
    move: true,
    links: [grey('M806,474 C700,520 650,700 582,700')],
    items: [
      img('clan-green.png', 'Travellers in green with packs', 300, 584, 96, 90),
      img('clan-orange.png', 'Travellers in orange robes', 425, 584, 70, 90),
      img('clan-beige.png', 'Desert travellers', 510, 584, 86, 90),
      text(340, 700, 'Decline of nomadism', TITLE),
    ],
  },
  {
    links: [grey('M400,728 C380,790 260,800 250,843')],
    items: [text(203, 865, 'State power'), img('state-power.png', 'Fortress, cannon and infantry', 175, 878, 172, 112)],
  },
  {
    links: [grey('M440,728 C437,770 434,810 433,843')],
    items: [text(398, 863, 'Land loss'), img('land-loss.png', 'Guard before a fenced field', 363, 880, 145, 102)],
  },
  {
    links: [grey('M500,728 C540,780 610,800 615,843')],
    items: [text(568, 863, 'Climate stress'), img('climate.png', 'Cracked earth under the sun', 528, 895, 184, 92)],
  },
  {
    links: [grey('M560,728 C650,760 800,780 830,842')],
    items: [
      text(766, 862, 'Market integration'),
      img('market.png', 'Herders trading at a market beside a tobacco field', 726, 872, 275, 120),
    ],
  },

  // 6
  {
    move: true,
    links: [grey('M860,996 C860,1100 700,1150 644,1250')],
    items: [
      panel(265, 1230, 707, 192),
      text(425, 1256, 'Evolution of trade', TITLE),
      text(329, 1300, 'barter', SMALL),
      img('barter.png', 'Apple traded for a bowl', 273, 1312, 184, 92),
    ],
  },
  {
    links: [grey('M382,1300 L408,1300')],
    items: [text(419, 1300, 'invention of money', SMALL), img('money.png', 'Bags of coins', 472, 1308, 120, 100)],
  },
  { links: [grey('M553,1300 L571,1300')], items: [text(582, 1300, 'safe routes', SMALL)] },
  {
    links: [grey('M664,1296 C676,1294 680,1276 688,1274')],
    items: [
      text(700, 1272, 'industrialization', SMALL),
      img('steamship.png', 'Steamship with triskelion banners', 655, 1290, 250, 125),
    ],
  },
  { links: [grey('M828,1264 C838,1254 845,1247 857,1246')], items: [text(865, 1245, 'Liberalization', SMALL)] },

  // 7
  {
    move: true,
    links: [grey('M968,1252 C1060,1262 990,1560 1034,1574')],
    items: [
      panel(1008, 1545, 910, 195),
      text(1050, 1574, 'Evolution of transport packaging', TITLE),
      text(1028, 1616, 'leaves, skins, gourds', SMALL),
      img('leaves.png', 'Leaf-wrapped parcels, hides and gourds', 1020, 1626, 164, 108),
    ],
  },
  {
    links: [grey('M1174,1616 L1212,1616')],
    items: [text(1222, 1616, 'wine amphorae, barrels', SMALL), img('amphorae.png', 'Amphorae and barrels', 1236, 1630, 145, 100)],
  },
  {
    links: [grey('M1388,1616 L1416,1616')],
    items: [
      text(1425, 1616, 'cans, glass, crates, cardboard box', SMALL),
      img('crates.png', 'Crates, cans, glass bottles, jars and cardboard boxes', 1462, 1628, 165, 108),
    ],
  },
  {
    links: [grey('M1660,1612 C1700,1608 1740,1592 1766,1590')],
    items: [text(1775, 1590, 'Plastics', SMALL), img('plastics.png', 'Plastic bags, bottle and clamshell', 1732, 1624, 152, 104)],
  },

  // 8: the box, and what it offers
  {
    move: true,
    links: [grey('M1610,1597 C1620,1450 1680,1330 1690,1247')],
    items: [img('cardboard-box.png', 'Cardboard box printed with a triskelion', 1670, 1114, 104, 82), text(1608, 1217, 'Cardboard box', TITLE)],
  },
  {
    links: [grey('M1780,1203 C1860,1170 1900,1116 1982,1116')],
    items: [text(1992, 1116, '55.9M tonnes of cardboard box\ndemand in North America', SMALL)],
  },
  { links: [grey('M1782,1209 C1900,1195 2000,1179 2067,1179')], items: [text(2077, 1179, 'cheap', SMALL)] },
  { links: [grey('M1782,1214 C1900,1214 2000,1214 2107,1214')], items: [text(2117, 1214, 'weight to strength ratio', SMALL)] },
  { links: [grey('M1782,1220 C1950,1240 2100,1261 2176,1261')], items: [text(2186, 1261, 'compactability', SMALL)] },
  { links: [grey('M1780,1226 C1950,1280 2100,1307 2193,1307')], items: [text(2203, 1307, 'large availability', SMALL)] },
  { links: [grey('M1776,1232 C1900,1380 2050,1412 2153,1412')], items: [text(2163, 1412, 'Good LCA?', 22)] },

  // 9
  {
    move: true,
    links: [grey('M2252,1405 C2350,1380 2420,1270 2498,1262')],
    items: [text(2508, 1259, 'Corrugated metabolism', TITLE)],
  },
  // The box itself, in 3D: drag to turn it
  { links: [grey('M2638,1292 C2640,1330 2642,1365 2644,1400')], items: [box3d(2350, 1296, 620, 560)] },
  { links: [grey('M2650,1230 C2660,1160 2700,1110 2728,1096')], items: [text(2715, 1072, 'monocrop?', SMALL)] },

  // 10: zoom in on the question
  {
    move: true,
    items: [
      text(
        1625,
        627,
        'how can we make temporary structures\nfor the new age of interconnectedness\nwithout sacrificing its temporal nature?',
        TITLE,
      ),
    ],
  },

  // The red thread back to the start
  {
    move: true,
    include: [800, 440, 1290, 280],
    links: [red('M1615,652 C1300,662 940,640 935,514')],
  },
  {
    move: true,
    include: [1600, 600, 500, 630],
    links: [red('M1800,724 C1790,900 1730,1000 1722,1112')],
  },

  // 11
  {
    move: true,
    // Keep the question the arrow leaves from in view
    include: [1620, 600, 460, 110],
    links: [red('M2086,600 C2110,520 2120,460 2145,449')],
    items: [text(2155, 446, 'binder', TEXT)],
  },
  { links: [red('M2214,440 C2250,400 2280,378 2320,378')], items: [text(2330, 378, 'ORGANIC', 19, true)] },
  { links: [red('M2214,452 C2250,490 2280,496 2313,496')], items: [text(2323, 496, 'HYDROPHOBIC', 19, true)] },

  // 12: both properties lead to it, so both connectors draw together
  {
    links: [red('M2411,378 C2470,380 2500,420 2541,428'), red('M2449,496 C2490,494 2510,440 2541,434')],
    items: [text(2552, 430, 'mycelium!', TITLE)],
  },
  // What it makes: the folding animation (images/GIFforPizzaBox1-transparent.gif)
  {
    links: [grey('M2606,462 C2608,485 2610,505 2612,528')],
    items: [img('mycelium-fold.gif', 'Animated panels folding together into a box', 2400, 500, 520, 390)],
  },

  // Whole map
  { overview: true },
]
