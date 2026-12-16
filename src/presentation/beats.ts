// The clickable presentation of corrugated-mycobolism/corrugated-mycobolism.png, rebuilt as vector
// text, ink connectors and the separate illustrations, and spread into a landscape layout (same
// arrangement as the picture, widened and with its long vertical gaps pulled in) so the map fills a
// widescreen. Coordinates are in world units. Each beat is one click; its links draw first, then its
// items fade in. Words without an arrow of their own appear with the click before them (the question
// at 10 gets its own click, zoomed in). The camera
// only moves at the picture's numbered transitions (the numbers themselves are not drawn), framing the
// whole section including its incoming arrow.

export const WORLD = { w: 3000, h: 1800 }

export type Rect = readonly [x: number, y: number, w: number, h: number]

export type Item =
  | { kind: 'text'; x: number; y: number; lines: string[]; size: number; bold?: boolean }
  | { kind: 'img'; src: string; alt: string; x: number; y: number; w: number; h: number }
  | { kind: 'panel'; x: number; y: number; w: number; h: number }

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
const TITLE = 28

/** Text whose left edge is x and whose first line is centred on y; '\n' breaks lines. */
const text = (x: number, y: number, s: string, size = TEXT, bold = false): Item => ({
  kind: 'text',
  x,
  y,
  lines: s.split('\n'),
  size,
  bold,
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
const grey = (d: string): Link => ({ d })
const red = (d: string): Link => ({ d, red: true })

export const BEATS: Beat[] = [
  // 1
  { move: true, items: [text(60, 420, 'Temporary structures', TITLE)] },

  // 2
  {
    move: true,
    links: [grey('M292,406 C330,398 345,330 362,290 C380,250 400,229 430,229')],
    items: [img('tent.png', 'Red tent', 410, 38, 200, 133), text(440, 200, 'Temporary\nstructures of\ntoday', TITLE)],
  },
  { links: [grey('M590,222 C612,200 620,150 645,150')], items: [text(650, 150, 'not organic')] },
  { links: [grey('M592,226 C612,215 622,200 645,200')], items: [text(650, 200, 'often single-use')] },
  { links: [grey('M592,231 C612,240 622,255 645,255')], items: [text(650, 255, 'Around 30kg Co2e', 21)] },
  { links: [grey('M590,236 C612,260 620,300 645,305')], items: [text(650, 305, 'easy to travel with', SMALL)] },

  // 3
  {
    move: true,
    links: [grey('M292,432 C330,445 362,600 430,600')],
    items: [
      img('shelter-yurt.png', 'Yurt', 425, 468, 92, 48),
      img('shelter-tent.png', 'Black goat-hair tent', 523, 468, 92, 48),
      img('shelter-leaf.png', 'Leaf shelter', 425, 520, 92, 48),
      img('shelter-stone.png', 'Stone hut', 523, 520, 92, 48),
      text(440, 600, 'Nomadic\ntemporary\nStructures', TITLE),
    ],
  },
  { links: [grey('M590,612 C612,598 620,560 645,560')], items: [text(650, 560, 'organic')] },
  { links: [grey('M592,622 C612,622 622,625 645,625')], items: [text(650, 625, 'minimal embodied carbon', SMALL)] },
  { links: [grey('M590,632 C612,650 620,690 645,690')], items: [text(650, 690, 'typically not portable', SMALL)] },

  // 4: leaves from the bottom of "Nomadic temporary Structures", round the left of the picture
  {
    move: true,
    links: [grey('M455,690 C400,712 300,740 292,800 C286,850 296,880 318,888')],
    items: [
      img('clan-blue.png', 'Travellers in blue furs', 335, 752, 56, 50),
      img('clan-orange.png', 'Travellers in orange robes', 397, 752, 56, 50),
      img('clan-green.png', 'Travellers in green with packs', 459, 752, 56, 50),
      img('clan-beige.png', 'Desert travellers', 335, 808, 56, 50),
      img('clan-red.png', 'Travellers in red', 397, 808, 56, 50),
      img('clan-bison.png', 'Traveller leading a sky bison', 459, 808, 56, 50),
      text(330, 890, 'Decline of nomadism', TITLE),
    ],
  },
  {
    links: [grey('M405,920 C370,955 180,950 150,986')],
    items: [text(100, 1010, 'State power'), img('state-power.png', 'Fortress, cannon and infantry', 105, 1024, 100, 66)],
  },
  {
    links: [grey('M432,920 C480,935 600,930 625,976')],
    items: [text(600, 1000, 'Land loss'), img('land-loss.png', 'Guard before a fenced field', 615, 1014, 90, 60)],
  },
  {
    links: [grey('M440,920 C520,920 760,900 795,926')],
    items: [text(760, 950, 'Climate stress'), img('climate.png', 'Cracked earth under the sun', 785, 972, 70, 32)],
  },
  {
    links: [grey('M420,920 C421,960 423,1000 424,1030')],
    items: [
      text(330, 1060, 'Market integration', TITLE),
      img('market.png', 'Herders trading at a market beside a tobacco field', 340, 1080, 150, 61),
    ],
  },

  // 6
  {
    move: true,
    links: [grey('M416,1150 C418,1170 426,1185 430,1198')],
    items: [
      panel(280, 1200, 700, 120),
      text(420, 1224, 'Evolution of trade', TITLE),
      text(300, 1276, 'barter', SMALL),
      img('barter.png', 'Apple traded for a bowl', 270, 1293, 140, 93),
    ],
  },
  {
    links: [grey('M357,1276 L373,1276')],
    items: [text(378, 1276, 'invention of money', SMALL), img('money.png', 'Bags of coins', 430, 1293, 96, 64)],
  },
  { links: [grey('M516,1276 L540,1276')], items: [text(546, 1276, 'safe routes', SMALL)] },
  {
    links: [grey('M634,1276 L656,1276')],
    items: [
      text(662, 1276, 'industrialization', SMALL),
      img('steamship.png', 'Steamship with triskelion banners', 640, 1300, 224, 112),
    ],
  },
  { links: [grey('M792,1276 L814,1276')], items: [text(820, 1276, 'liberalization', SMALL)] },

  // 7
  {
    move: true,
    links: [grey('M985,1262 C1150,1262 1300,1318 1412,1318')],
    items: [
      panel(1380, 1290, 900, 120),
      text(1420, 1318, 'Evolution of transport packaging', TITLE),
      text(1400, 1362, 'leaves, skins, gourds', SMALL),
      img('leaves.png', 'Leaf-wrapped parcels, hides and gourds', 1400, 1382, 124, 83),
    ],
  },
  {
    links: [grey('M1559,1362 L1583,1362')],
    items: [text(1589, 1362, 'wine amphorae, barrels', SMALL), img('amphorae.png', 'Amphorae and barrels', 1610, 1386, 117, 78)],
  },
  {
    links: [grey('M1755,1362 L1779,1362')],
    items: [
      text(1785, 1362, 'cans, glass, crates.', SMALL),
      img('crates.png', 'Crates, cans, glass bottles and jars', 1800, 1180, 156, 104),
      // 8: the box joins the crates stack, as the next thing on the shelf
      text(1940, 1362, 'cardboard box', TITLE),
      img('cardboard-box.png', 'Cardboard box printed with a triskelion', 1920, 1208, 112, 75),
    ],
  },

  // 8: what the box offers
  {
    move: true,
    links: [grey('M2092,1362 C2110,1362 2122,1342 2145,1340')],
    items: [text(2150, 1340, 'Plastics', SMALL), img('plastics.png', 'Plastic bags, bottle and clamshell', 2140, 1240, 114, 76)],
  },
  {
    links: [grey('M2000,1392 C1950,1430 1820,1440 1800,1496')],
    items: [text(1750, 1520, '55.9M tonnes of\ncardboard box\ndemand in North\nAmerica', SMALL)],
  },
  { links: [grey('M2002,1392 C1980,1450 1920,1490 1912,1536')], items: [text(1890, 1560, 'cheap', SMALL)] },
  { links: [grey('M2004,1392 C2000,1480 2000,1540 2000,1576')], items: [text(1980, 1600, 'weight to\nstrength\nratio', SMALL)] },
  { links: [grey('M2007,1392 C2040,1450 2090,1490 2105,1536')], items: [text(2090, 1560, 'large\navailability', SMALL)] },
  { links: [grey('M2009,1392 C2120,1440 2200,1500 2205,1596')], items: [text(2180, 1620, 'hygroscopic', SMALL)] },
  { links: [grey('M2011,1392 C2120,1420 2300,1460 2325,1516')], items: [text(2290, 1540, 'compactability', SMALL)] },
  { links: [grey('M2013,1392 C2150,1398 2400,1410 2450,1446')], items: [text(2430, 1470, 'Good LCA?', 22)] },

  // 9
  {
    move: true,
    links: [grey('M2480,1494 C2490,1530 2530,1535 2550,1552')],
    items: [text(2500, 1580, 'show cardboard box LCA', TITLE)],
  },
  { links: [grey('M2630,1608 C2640,1640 2700,1630 2732,1652')], items: [text(2740, 1660, 'monocrop?', SMALL)] },

  // 10: zoom in on the question
  {
    move: true,
    items: [
      text(
        1250,
        380,
        'how can we make\ntemporary structures for\nthe new age of\ninterconnectedness, fast\npace without sacrificing\nits temporal nature?',
        TITLE,
      ),
    ],
  },

  // The red thread back to the start
  {
    move: true,
    include: [430, 360, 1080, 440],
    links: [red('M1240,530 C1100,600 900,780 700,780 C600,780 548,740 540,688')],
  },
  {
    move: true,
    include: [1240, 360, 800, 930],
    links: [red('M1400,558 C1460,800 1900,960 1985,1206')],
  },

  // 11
  {
    move: true,
    // Keep the question the arrow leaves from in view
    include: [1240, 360, 260, 190],
    links: [red('M1516,445 C1560,446 1600,450 1640,450')],
    items: [text(1650, 450, 'binder', TITLE)],
  },
  { links: [red('M1722,445 C1745,440 1755,420 1782,420')], items: [text(1790, 420, 'ORGANIC', 20, true)] },
  { links: [red('M1722,455 C1745,460 1755,480 1782,480')], items: [text(1790, 480, 'HYDROPHOBIC', 20, true)] },

  // 12: both properties lead to it, so both connectors draw together
  {
    links: [red('M1884,420 C1970,420 2050,440 2120,448'), red('M1932,480 C2010,480 2050,458 2120,452')],
    items: [text(2130, 450, 'mycelium!', TITLE)],
  },

  // Whole map
  { overview: true },
]
