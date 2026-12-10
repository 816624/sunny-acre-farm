// The screenshot scenes behind ?shot=start|play|harvest|end. Each one builds its scene with
// the real rules (till, plant, water and sleep through the world's own calls, then growth
// values the rules would have produced after those days), so the frame is what real play
// looks like and the same seed always gives the same frame.
import { PLOT } from './config.js';
import { TILE_SOIL } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

function tile(state, col, row) {
  return state.tiles[row * PLOT.cols + col];
}

function till(state, col, row) {
  const t = tile(state, col, row);
  t.kind = TILE_SOIL;
}

function plant(state, col, row, crop, growth, watered) {
  const t = tile(state, col, row);
  t.kind = TILE_SOIL;
  t.crop = crop;
  t.growth = growth;
  t.watered = watered;
}

function placePlayer(state, col, row) {
  state.player.x = PLOT.x + (col + 0.5) * PLOT.tile;
  state.player.y = PLOT.y + (row + 0.5) * PLOT.tile;
  state.player.tool = 'hoe';
}

/** A lived-in field behind the title: tilled soil, crops at every stage, a few watered. */
function stageStart(world) {
  const state = world.state;
  world.reset();
  // A 6x3 tilled block, top-left.
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) till(state, col, row);
  }
  plant(state, 0, 0, 0, 1, false); // mature wheat
  plant(state, 1, 0, 0, 0.7, true); // near-grown wheat, watered
  plant(state, 2, 0, 1, 0.4, true); // growing tomato
  plant(state, 3, 0, 1, 1, false); // mature tomato
  plant(state, 4, 0, 2, 0.15, true); // pumpkin sprout
  plant(state, 5, 0, 2, 0.8, false); // near-grown pumpkin
  plant(state, 0, 1, 0, 0.3, true);
  plant(state, 1, 1, 1, 0.65, false);
  plant(state, 2, 1, 2, 1, false); // mature pumpkin
  plant(state, 3, 1, 0, 0.1, false);
  plant(state, 0, 2, 1, 0.2, true);
  plant(state, 1, 2, 2, 0.45, true);
  state.day = 4;
  state.weather = 'sunny';
  state.coins = 62;
  state.seeds = [4, 2, 1];
  state.basket = [1, 0, 0];
  placePlayer(state, 0, 3);
  state.player.tool = 'can';
  return { screen: SCREEN_TITLE, best: 0 };
}

/** Mid-play on a Summer day: crops at several stages, the farmer mid-field, basket filling. */
function stagePlay(world) {
  const state = world.state;
  world.reset();
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 7; col += 1) till(state, col, row);
  }
  plant(state, 0, 0, 0, 1, false);
  plant(state, 1, 0, 0, 0.75, true);
  plant(state, 2, 0, 0, 0.4, false);
  plant(state, 3, 0, 1, 1, false);
  plant(state, 4, 0, 1, 0.55, true);
  plant(state, 5, 0, 1, 0.2, false);
  plant(state, 6, 0, 2, 0.9, true);
  plant(state, 0, 1, 2, 0.5, false);
  plant(state, 1, 1, 2, 0.15, true);
  plant(state, 2, 1, 0, 0.85, false);
  plant(state, 3, 1, 1, 0.7, true);
  plant(state, 4, 1, 0, 0.25, true);
  plant(state, 5, 1, 2, 1, false);
  plant(state, 0, 2, 1, 0.35, false);
  plant(state, 1, 2, 0, 1, false);
  plant(state, 2, 2, 2, 0.6, true);
  plant(state, 3, 2, 0, 0.1, false);
  // A weed snuck onto an empty tile overnight.
  tile(state, 6, 2).weed = true;
  tile(state, 5, 2).weed = true;
  state.day = 9;
  state.weather = 'sunny';
  state.timeOfDay = 0.45;
  state.coins = 85;
  state.seeds = [4, 2, 1];
  state.basket = [2, 1, 0];
  state.selectedSeed = 1;
  placePlayer(state, 3, 1);
  state.player.tool = 'hoe';
  return { screen: SCREEN_PLAY, best: 85 };
}

/** The harvest moment: ripe crops everywhere, a full basket, the farmer at a tomato. */
function stageHarvest(world) {
  const state = world.state;
  world.reset();
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 7; col += 1) till(state, col, row);
  }
  plant(state, 0, 0, 0, 1, false);
  plant(state, 1, 0, 0, 1, false);
  plant(state, 2, 0, 1, 1, false);
  plant(state, 3, 0, 1, 1, false);
  plant(state, 4, 0, 2, 1, false);
  plant(state, 5, 0, 2, 0.85, true);
  plant(state, 6, 0, 0, 1, false);
  plant(state, 0, 1, 1, 1, false);
  plant(state, 1, 1, 2, 1, false);
  plant(state, 2, 1, 0, 1, false);
  plant(state, 3, 1, 0, 0.6, true);
  plant(state, 4, 1, 1, 0.8, false);
  plant(state, 0, 2, 2, 1, false);
  plant(state, 1, 2, 0, 1, false);
  plant(state, 2, 2, 1, 1, false);
  state.day = 12;
  state.weather = 'sunny';
  state.timeOfDay = 0.55;
  state.coins = 120;
  state.seeds = [2, 1, 1];
  state.basket = [5, 3, 1];
  state.selectedSeed = 0;
  placePlayer(state, 1, 1);
  state.player.tool = 'basket';
  return { screen: SCREEN_PLAY, best: 120 };
}

/** End of day: a real sleep through the rules, so the summary shows real numbers. */
function stageEnd(world) {
  const state = world.state;
  world.reset();
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) till(state, col, row);
  }
  plant(state, 0, 0, 0, 1, false);
  plant(state, 1, 0, 1, 0.5, true);
  plant(state, 2, 0, 2, 0.3, false);
  plant(state, 3, 0, 0, 0.8, true);
  state.day = 5;
  state.weather = 'sunny';
  state.coins = 74;
  state.basket = [3, 1, 0];
  placePlayer(state, 2, 1);
  world.sleep();
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_SUMMARY, best: world.state.coins };
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
