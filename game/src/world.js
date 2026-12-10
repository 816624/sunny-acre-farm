// The game's rules and state, with no drawing and no browser in it: the farmer, the plot of
// tilled land, crops growing through stages, watering, weeds, weather, seasons, the seed shop,
// the harvest basket and the day counter. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens or
// sound. Nothing here allocates after createWorld returns.

import {
  CROPS,
  DAY_SECONDS,
  DAYS_TOTAL,
  FIELD,
  GOAL_COINS,
  PLOT,
  PLAYER,
  SEASONS,
  SEASON_DAYS,
  START_COINS,
  WEATHERS,
} from './config.js';

export const EVENT_TILL = 1;
export const EVENT_PLANT = 2;
export const EVENT_WATER = 4;
export const EVENT_HARVEST = 8;
export const EVENT_BUY = 16;
export const EVENT_WEED = 32;
export const EVENT_SLEEP = 64;
export const EVENT_ERROR = 128;
export const EVENT_WIN = 256;
export const EVENT_OVER = 512;
export const EVENT_RAIN = 1024;

export const TILE_GRASS = 0;
export const TILE_SOIL = 1;

function tileAt(state, col, row) {
  if (col < 0 || col >= PLOT.cols || row < 0 || row >= PLOT.rows) return null;
  return state.tiles[row * PLOT.cols + col];
}

function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS))];
}

function rollWeather(random) {
  let pick = random();
  for (const weather of WEATHERS) {
    if (pick < weather.weight) return weather.key;
    pick -= weather.weight;
  }
  return 'sunny';
}

export function createWorld(random) {
  const tiles = [];
  for (let index = 0; index < PLOT.cols * PLOT.rows; index += 1) {
    tiles.push({ kind: TILE_GRASS, crop: -1, growth: 0, watered: false, weed: false });
  }
  const state = {
    day: 1,
    timeOfDay: 0,
    weather: 'sunny',
    coins: START_COINS,
    seeds: [3, 2, 1],
    basket: [0, 0, 0],
    selectedSeed: 0,
    player: {
      x: PLOT.x + PLOT.cols * PLOT.tile / 2,
      y: PLOT.y + PLOT.rows * PLOT.tile + 8,
      dir: 0,
      tool: 'hoe',
      moving: false,
    },
    tiles,
    stats: { earned: 0, harvested: 0, planted: 0, tilled: 0, weeded: 0 },
    summary: null,
    message: '',
    messageT: 0,
    over: false,
    won: false,
    muted: false,
  };

  function season() {
    return seasonOf(state.day);
  }

  function seasonDay() {
    return ((state.day - 1) % SEASON_DAYS) + 1;
  }

  function reset() {
    state.day = 1;
    state.timeOfDay = 0;
    state.weather = 'sunny';
    state.coins = START_COINS;
    state.seeds = [3, 2, 1];
    state.basket = [0, 0, 0];
    state.selectedSeed = 0;
    state.player.x = PLOT.x + (PLOT.cols / 2 - 0.5) * PLOT.tile;
    state.player.y = PLOT.y + (PLOT.rows - 0.5) * PLOT.tile;
    state.player.dir = 0;
    state.player.tool = 'hoe';
    state.player.moving = false;
    for (const tile of tiles) {
      tile.kind = TILE_GRASS;
      tile.crop = -1;
      tile.growth = 0;
      tile.watered = false;
      tile.weed = false;
    }
    state.stats.earned = 0;
    state.stats.harvested = 0;
    state.stats.planted = 0;
    state.stats.tilled = 0;
    state.stats.weeded = 0;
    state.summary = null;
    state.message = '';
    state.messageT = 0;
    state.over = false;
    state.won = false;
  }

  function say(message) {
    state.message = message;
    state.messageT = 3;
  }

  function playerTile() {
    const col = Math.floor((state.player.x - PLOT.x) / PLOT.tile);
    const row = Math.floor((state.player.y - PLOT.y) / PLOT.tile);
    return { col, row, tile: tileAt(state, col, row) };
  }

  /** The one tool action on a tile: till, clear a weed, plant, water or harvest, by context. */
  function actOn(col, row) {
    const tile = tileAt(state, col, row);
    if (tile === null || state.over) return EVENT_ERROR;
    if (tile.weed) {
      tile.weed = false;
      state.stats.weeded += 1;
      state.player.tool = 'hoe';
      say('Weed cleared!');
      return EVENT_WEED;
    }
    if (tile.kind === TILE_GRASS) {
      tile.kind = TILE_SOIL;
      tile.watered = false;
      state.stats.tilled += 1;
      state.player.tool = 'hoe';
      say('Soil tilled.');
      return EVENT_TILL;
    }
    if (tile.crop === -1) {
      const crop = state.selectedSeed;
      if (state.seeds[crop] <= 0) {
        say(`No ${CROPS[crop].name} seeds! Buy more.`);
        return EVENT_ERROR;
      }
      state.seeds[crop] -= 1;
      tile.crop = crop;
      tile.growth = 0;
      tile.watered = false;
      state.stats.planted += 1;
      state.player.tool = 'seeds';
      say(`${CROPS[crop].name} planted.`);
      return EVENT_PLANT;
    }
    if (tile.growth >= 1) {
      const crop = tile.crop;
      state.basket[crop] += 1;
      state.stats.harvested += 1;
      tile.crop = -1;
      tile.growth = 0;
      tile.watered = false;
      state.player.tool = 'basket';
      say(`${CROPS[crop].name} harvested! +${CROPS[crop].sell} coins at market.`);
      return EVENT_HARVEST;
    }
    if (!tile.watered) {
      tile.watered = true;
      state.player.tool = 'can';
      say('Watered.');
      return EVENT_WATER;
    }
    say('Already watered. It will grow overnight.');
    return EVENT_ERROR;
  }

  function useTool() {
    const { col, row } = playerTile();
    return actOn(col, row);
  }

  function buySeed(index) {
    if (state.over) return EVENT_ERROR;
    const crop = CROPS[index];
    if (state.coins < crop.seedCost) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedCost}).`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedCost;
    state.seeds[index] += 1;
    state.selectedSeed = index;
    say(`Bought 1 ${crop.name} seed.`);
    return EVENT_BUY;
  }

  function selectSeed(index) {
    state.selectedSeed = index;
  }

  function basketValue() {
    let value = 0;
    for (let index = 0; index < CROPS.length; index += 1) value += state.basket[index] * CROPS[index].sell;
    return value;
  }

  /** End the day: sell the basket, grow the crops, roll tomorrow's weather and weeds. */
  function sleep() {
    if (state.over) return EVENT_ERROR;
    const earned = basketValue();
    const harvestedToday = state.basket[0] + state.basket[1] + state.basket[2];
    state.coins += earned;
    state.stats.earned += earned;
    state.basket = [0, 0, 0];
    const mult = season().mult;
    for (const tile of tiles) {
      if (tile.crop === -1) continue;
      const crop = CROPS[tile.crop];
      const rate = (tile.watered ? 1 : 0.5) * mult[crop.key];
      tile.growth = Math.min(1, tile.growth + rate / crop.days);
      tile.watered = false;
    }
    state.summary = {
      day: state.day,
      earned,
      harvested: harvestedToday,
      coins: state.coins,
      season: season().name,
    };
    let events = EVENT_SLEEP;
    if (state.coins >= GOAL_COINS) {
      state.won = true;
      state.over = true;
      return events | EVENT_WIN;
    }
    if (state.day >= DAYS_TOTAL) {
      state.over = true;
      return events | EVENT_OVER;
    }
    state.day += 1;
    state.timeOfDay = 0;
    state.weather = rollWeather(random);
    // A few weeds sneak onto empty tilled soil overnight.
    const empty = [];
    for (let index = 0; index < tiles.length; index += 1) {
      const tile = tiles[index];
      if (tile.kind === TILE_SOIL && tile.crop === -1 && !tile.weed) empty.push(index);
    }
    const weeds = Math.min(empty.length, 1 + Math.floor(random() * 3));
    for (let count = 0; count < weeds; count += 1) {
      const pick = empty.splice(Math.floor(random() * empty.length), 1)[0];
      if (pick !== undefined) tiles[pick].weed = true;
    }
    if (state.weather === 'rain') {
      for (const tile of tiles) if (tile.crop !== -1) tile.watered = true;
      events |= EVENT_RAIN;
    }
    return events;
  }

  /**
   * One fixed step. `move` is {x, y} in -1..1; `tool` asks for one tool use this step.
   * The day clock runs; at night the day ends on its own.
   */
  function step(dt, move, tool) {
    let events = 0;
    if (state.over) return events;
    if (state.messageT > 0) state.messageT -= dt;

    const player = state.player;
    const dx = move.x * PLAYER.speed * dt;
    const dy = move.y * PLAYER.speed * dt;
    player.moving = dx !== 0 || dy !== 0;
    if (dx < 0) player.dir = -1;
    else if (dx > 0) player.dir = 1;
    player.x = Math.min(FIELD.width - 20, Math.max(20, player.x + dx));
    player.y = Math.min(FIELD.height - 14, Math.max(66, player.y + dy));

    if (tool) events |= useTool();

    state.timeOfDay += dt / DAY_SECONDS;
    if (state.timeOfDay >= 1) events |= sleep();
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    actOn,
    useTool,
    buySeed,
    selectSeed,
    sleep,
    season,
    seasonDay,
    basketValue,
    playerTile,
    say,
  };
}
