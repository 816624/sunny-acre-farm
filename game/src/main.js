// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, end-of-day summary and
// game over. Clicks on the plot act on that tile, clicks on a shop row buy that seed, and
// the sleep button ends the day.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|harvest|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { BEST_KEY, PLOT, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BUY,
  EVENT_ERROR,
  EVENT_HARVEST,
  EVENT_OVER,
  EVENT_PLANT,
  EVENT_RAIN,
  EVENT_SLEEP,
  EVENT_TILL,
  EVENT_WATER,
  EVENT_WEED,
  EVENT_WIN,
  createWorld,
} from './world.js';
import {
  ACTION_BUY,
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  ACTION_SELECT_1,
  ACTION_SELECT_2,
  ACTION_SELECT_3,
  ACTION_SLEEP,
  ACTION_TOOL,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_SUMMARY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.playerTile());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Till soil, plant seeds, water them, harvest for coins.');
  }

  function afterSleep(events) {
    if (events & EVENT_WIN) {
      audio.play('win');
      screen = SCREEN_OVER;
      if (world.state.coins > best) {
        best = world.state.coins;
        saveBest(best);
      }
      announce(`Harvest festival! You reached ${world.state.coins} coins.`);
    } else if (events & EVENT_OVER) {
      screen = SCREEN_OVER;
      if (world.state.coins > best) {
        best = world.state.coins;
        saveBest(best);
      }
      announce(`Season over. ${world.state.coins} coins.`);
    } else {
      audio.play('sleep');
      screen = SCREEN_SUMMARY;
      announce(`Day ${world.state.summary.day} done. Sold ${world.state.summary.earned} coins of harvest.`);
    }
    if (events & EVENT_RAIN) announce('Rain is coming — the crops are watered for free.');
  }

  function playSound(events) {
    if (events & EVENT_TILL) audio.play('till');
    if (events & EVENT_PLANT) audio.play('plant');
    if (events & EVENT_WATER) audio.play('water');
    if (events & EVENT_HARVEST) audio.play('harvest');
    if (events & EVENT_BUY) audio.play('buy');
    if (events & EVENT_WEED) audio.play('weed');
    if (events & EVENT_ERROR) audio.play('error');
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen !== SCREEN_PLAY) continue;
      // Shop rows buy that seed.
      let handled = false;
      for (let index = 0; index < 3; index += 1) {
        const rect = renderer.shopRowRect(index);
        if (click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h) {
          playSound(world.buySeed(index));
          handled = true;
        }
      }
      if (handled) continue;
      const sleep = renderer.sleepButtonRect();
      if (click.x >= sleep.x && click.x <= sleep.x + sleep.w && click.y >= sleep.y && click.y <= sleep.y + sleep.h) {
        afterSleep(world.sleep());
        continue;
      }
      // A click on the plot acts on that tile.
      const col = Math.floor((click.x - PLOT.x) / PLOT.tile);
      const row = Math.floor((click.y - PLOT.y) / PLOT.tile);
      if (col >= 0 && col < PLOT.cols && row >= 0 && row < PLOT.rows) {
        playSound(world.actOn(col, row));
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      world.state.muted = audio.toggleMute();
      announce(world.state.muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      if (actions & ACTION_CONFIRM) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    // SCREEN_PLAY.
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return actions;
    }
    if (actions & ACTION_SELECT_1) world.selectSeed(0);
    if (actions & ACTION_SELECT_2) world.selectSeed(1);
    if (actions & ACTION_SELECT_3) world.selectSeed(2);
    if (actions & ACTION_BUY) playSound(world.buySeed(world.state.selectedSeed));
    if (actions & ACTION_SLEEP) afterSleep(world.sleep());
    return actions;
  }

  function step(tool) {
    const events = world.step(STEP, input.direction(), tool);
    if (events !== 0) {
      playSound(events);
      if (events & (EVENT_SLEEP | EVENT_WIN | EVENT_OVER)) afterSleep(events);
    }
  }

  let toolQueued = false;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const screenBefore = screen;
    const actions = handleActions();
    handleClicks();
    // A tool press only counts when the game was already playing: the Space that starts
    // the game must not also till a tile on the first frame.
    if (screenBefore === SCREEN_PLAY && (actions & ACTION_TOOL)) toolQueued = true;
    if (screen === SCREEN_PLAY) {
      // A tool press is one use, on the first fixed step of this frame. Keep it queued
      // until a step actually runs, so a fast frame never swallows a press.
      let used = false;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const use = toolQueued && !used;
        step(use);
        used = used || use;
        accumulator -= STEP;
      }
      if (used) toolQueued = false;
    } else {
      accumulator = 0;
      toolQueued = false;
    }
    renderer.draw(world.state, screen, best, world.playerTile());
  }

  // Leaving the tab pauses a running game rather than letting the day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // For automated play-tests: the live world and screen, read-only from outside.
  window.__farm = { world, get screen() { return screen; } };

  announce('Sunny Acre Farm. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
