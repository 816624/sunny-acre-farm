// Every tuning number and colour in one place for Sunny Acre Farm.
// The playfield is a fixed 1280x480 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 480 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real time in one farm day before night falls on its own. */
export const DAY_SECONDS = 75;

/** The farm plot: columns x rows of tiles, top-left corner and tile size. */
export const PLOT = { cols: 8, rows: 4, x: 40, y: 64, tile: 100 };

/** The right-hand panel (shop, basket, help). */
export const PANEL = { x: 880, y: 64, width: 360, height: 400 };

export const PLAYER = {
  width: 34,
  height: 44,
  speed: 270,
};

export const GOAL_COINS = 500;
export const START_COINS = 40;
export const DAYS_TOTAL = 28;
export const SEASON_DAYS = 7;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', mult: { wheat: 1.5, tomato: 1.0, pumpkin: 0.8 } },
  { name: 'Summer', color: '#f2b13c', mult: { wheat: 1.0, tomato: 1.5, pumpkin: 1.0 } },
  { name: 'Autumn', color: '#e07b39', mult: { wheat: 0.8, tomato: 1.0, pumpkin: 1.5 } },
  { name: 'Winter', color: '#9fc4e8', mult: { wheat: 0.5, tomato: 0.5, pumpkin: 0.5 } },
];

export const CROPS = [
  {
    key: 'wheat',
    name: 'Sunny Wheat',
    days: 2,
    seedCost: 3,
    sell: 10,
    sprout: '#8fce6b',
    leaf: '#5da83f',
    ripe: '#e8c33c',
    fruit: '#f5d76e',
    blurb: 'Fast and cheap. Loves Spring.',
  },
  {
    key: 'tomato',
    name: 'Ruby Tomato',
    days: 3,
    seedCost: 6,
    sell: 22,
    sprout: '#7cc46a',
    leaf: '#3f8f3a',
    ripe: '#c9402e',
    fruit: '#e84a35',
    blurb: 'Juicy mid crop. Loves Summer.',
  },
  {
    key: 'pumpkin',
    name: 'Golden Pumpkin',
    days: 4,
    seedCost: 10,
    sell: 40,
    sprout: '#86c96e',
    leaf: '#2f7d33',
    ripe: '#e07b1f',
    fruit: '#f08c1e',
    blurb: 'Slow but rich. Loves Autumn.',
  },
];

export const WEATHERS = [
  { key: 'sunny', name: 'Sunny', weight: 0.6 },
  { key: 'rain', name: 'Rainy', weight: 0.25 },
  { key: 'cloudy', name: 'Cloudy', weight: 0.15 },
];

export const PALETTE = {
  backdrop: '#20291c',
  sky: '#bfe3f0',
  skyNight: '#2c3a5e',
  grass: '#79b657',
  grassDark: '#6aa84e',
  soil: '#8a5a33',
  soilWet: '#5f3d22',
  soilLine: '#6e4525',
  hud: '#2f4a26',
  hudText: '#f4f1de',
  panel: '#f7f3e3',
  panelEdge: '#c9b98a',
  text: '#2b2b22',
  muted: '#6b6b58',
  coin: '#f2c94c',
  accent: '#e07b39',
  danger: '#c9402e',
  water: '#4aa3df',
  weed: '#3f7d2e',
  title: '#fff8e1',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-acre-farm.best';
