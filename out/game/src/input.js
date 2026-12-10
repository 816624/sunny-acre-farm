// Keyboard and pointer input. Held keys give a movement direction; one-shot presses (tool
// use, start, sleep, pause, restart, seed picks, mute) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice. Pointer
// clicks are reported in the playfield's logical coordinates, so the game can act on the tile
// or shop row that was clicked.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_TOOL = 4;
export const ACTION_SLEEP = 8;
export const ACTION_RESTART = 16;
export const ACTION_MUTE = 32;
export const ACTION_SELECT_1 = 64;
export const ACTION_SELECT_2 = 128;
export const ACTION_SELECT_3 = 256;
export const ACTION_BUY = 512;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const TOOL = new Set(['Space', 'KeyE']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SLEEP = new Set(['KeyN', 'Enter']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);
const BUY = new Set(['KeyB']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let clicks = [];

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (TOOL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_TOOL | ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SLEEP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SLEEP;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (BUY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BUY;
    } else if (event.code === 'Digit1') {
      if (!event.repeat) actions |= ACTION_SELECT_1;
    } else if (event.code === 'Digit2') {
      if (!event.repeat) actions |= ACTION_SELECT_2;
    } else if (event.code === 'Digit3') {
      if (!event.repeat) actions |= ACTION_SELECT_3;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event.clientX, event.clientY));
    actions |= ACTION_CONFIRM;
  });

  return {
    /** {x, y} in -1..1: the held movement direction. */
    direction() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The pointer clicks since the last call, in logical playfield coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
