// Drawing only: the world's state and the current screen in, pixels out. The 1280x480
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the shop panel and the screens. The farmer,
// the tilled soil and every crop stage are drawn in code; nothing is loaded from a file.
import { CROPS, FIELD, FONT, GOAL_COINS, PALETTE, PANEL, PLOT, SEASONS } from './config.js';
import { TILE_SOIL } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_OVER = 'over';

const HUD_H = 56;
const SHOP_ROW_H = 62;
const SHOP_TOP = 100;

function hash(index) {
  let value = (index * 2654435761) >>> 0;
  value ^= value >>> 13;
  value = Math.imul(value, 0x5bd1e995) >>> 0;
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('Coins ');
  const dayLabel = cachedLabel('Day ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawTile(tile, index, col, row) {
    const x = PLOT.x + col * PLOT.tile;
    const y = PLOT.y + row * PLOT.tile;
    const cx = x + PLOT.tile / 2;
    const cy = y + PLOT.tile / 2;
    const shade = hash(index) * 10 - 5;
    if (tile.kind === TILE_SOIL) {
      context.fillStyle = tile.watered ? PALETTE.soilWet : PALETTE.soil;
      context.fillRect(x + 2, y + 2, PLOT.tile - 4, PLOT.tile - 4);
      context.strokeStyle = PALETTE.soilLine;
      context.lineWidth = 3;
      for (let line = 0; line < 3; line += 1) {
        const ly = y + 26 + line * 26;
        context.beginPath();
        context.moveTo(x + 12, ly);
        context.lineTo(x + PLOT.tile - 12, ly);
        context.stroke();
      }
    } else {
      context.fillStyle = shade > 0 ? PALETTE.grass : PALETTE.grassDark;
      context.fillRect(x + 2, y + 2, PLOT.tile - 4, PLOT.tile - 4);
      if (hash(index + 50) > 0.75) {
        context.fillStyle = '#ffffff';
        context.beginPath();
        context.arc(x + 20 + hash(index + 7) * 60, y + 20 + hash(index + 9) * 60, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    if (tile.weed) {
      context.strokeStyle = PALETTE.weed;
      context.lineWidth = 4;
      for (let spike = 0; spike < 5; spike += 1) {
        const sx = cx - 24 + spike * 12;
        context.beginPath();
        context.moveTo(sx, cy + 16);
        context.lineTo(sx + (spike - 2) * 3, cy - 18 - hash(index + spike) * 8);
        context.stroke();
      }
      return;
    }
    if (tile.crop === -1) return;
    const crop = CROPS[tile.crop];
    const g = tile.growth;
    if (g < 0.25) {
      // Sprout: two small leaves.
      context.strokeStyle = crop.sprout;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(cx, cy + 8);
      context.lineTo(cx - 10, cy - 8);
      context.moveTo(cx, cy + 8);
      context.lineTo(cx + 10, cy - 8);
      context.stroke();
    } else if (g < 0.6) {
      // Growing: stem with leaves.
      context.strokeStyle = crop.leaf;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(cx, cy + 14);
      context.lineTo(cx, cy - 14);
      context.stroke();
      context.beginPath();
      context.moveTo(cx, cy - 2);
      context.lineTo(cx - 14, cy - 12);
      context.moveTo(cx, cy - 6);
      context.lineTo(cx + 14, cy - 16);
      context.stroke();
    } else if (g < 1) {
      // Nearly grown: tall plant with buds.
      context.strokeStyle = crop.leaf;
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(cx, cy + 18);
      context.lineTo(cx, cy - 22);
      context.stroke();
      context.fillStyle = crop.ripe;
      context.beginPath();
      context.arc(cx - 12, cy - 16, 6, 0, Math.PI * 2);
      context.arc(cx + 12, cy - 20, 6, 0, Math.PI * 2);
      context.fill();
    } else if (tile.crop === 0) {
      // Mature wheat: golden stalks.
      context.strokeStyle = crop.ripe;
      context.lineWidth = 4;
      for (let stalk = -1; stalk <= 1; stalk += 1) {
        const sx = cx + stalk * 18;
        context.beginPath();
        context.moveTo(sx, cy + 20);
        context.lineTo(sx, cy - 26);
        context.stroke();
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.ellipse(sx, cy - 30, 6, 10, 0, 0, Math.PI * 2);
        context.fill();
      }
    } else if (tile.crop === 1) {
      // Mature tomato: bush full of red fruit.
      context.fillStyle = crop.leaf;
      context.beginPath();
      context.arc(cx, cy + 4, 26, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = crop.fruit;
      for (const [ox, oy] of [[-14, -4], [10, -10], [0, 10], [16, 6], [-6, -14]]) {
        context.beginPath();
        context.arc(cx + ox, cy + oy, 8, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      // Mature pumpkin: big orange pumpkins on the vine.
      context.strokeStyle = crop.leaf;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(cx - 26, cy + 14);
      context.quadraticCurveTo(cx, cy - 6, cx + 26, cy + 14);
      context.stroke();
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.arc(cx - 16, cy + 8, 15, 0, Math.PI * 2);
      context.arc(cx + 16, cy + 10, 13, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = crop.leaf;
      context.fillRect(cx - 18, cy - 10, 4, 8);
      context.fillRect(cx + 14, cy - 6, 4, 8);
    }
  }

  function drawFarmer(player) {
    const x = player.x;
    const y = player.y;
    const bob = player.moving ? Math.sin(performance.now() / 90) * 2 : 0;
    // Legs (overalls).
    context.fillStyle = '#3a6ea5';
    context.fillRect(x - 11, y + 8 + bob, 9, 14);
    context.fillRect(x + 2, y + 8 - bob, 9, 14);
    // Body.
    context.fillStyle = '#3a6ea5';
    roundRect(x - 13, y - 8, 26, 18, 5);
    context.fill();
    context.fillStyle = '#e2574c';
    context.fillRect(x - 13, y - 8, 26, 7);
    // Arms.
    context.fillStyle = '#f2c89b';
    context.fillRect(x - 17, y - 6, 6, 14);
    context.fillRect(x + 11, y - 6, 6, 14);
    // Head.
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(x, y - 16, 11, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = '#e8c33c';
    context.beginPath();
    context.ellipse(x, y - 22, 17, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x, y - 24, 9, Math.PI, 0);
    context.fill();
    // Tool in the right hand.
    const tx = x + 16;
    const ty = y - 4;
    if (player.tool === 'hoe') {
      context.strokeStyle = '#8a5a33';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(tx, ty - 16);
      context.lineTo(tx + 4, ty + 12);
      context.stroke();
      context.fillStyle = '#9aa0a6';
      context.beginPath();
      context.moveTo(tx - 2, ty - 18);
      context.lineTo(tx + 10, ty - 12);
      context.lineTo(tx + 6, ty - 6);
      context.lineTo(tx - 4, ty - 12);
      context.closePath();
      context.fill();
    } else if (player.tool === 'can') {
      context.fillStyle = '#4aa3df';
      roundRect(tx - 2, ty - 10, 14, 14, 3);
      context.fill();
      context.strokeStyle = '#4aa3df';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(tx + 12, ty - 6);
      context.lineTo(tx + 20, ty - 12);
      context.stroke();
    } else if (player.tool === 'seeds') {
      context.fillStyle = '#c9a86a';
      context.beginPath();
      context.arc(tx + 4, ty, 8, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7ec850';
      context.beginPath();
      context.arc(tx + 1, ty - 2, 2, 0, Math.PI * 2);
      context.arc(tx + 7, ty + 1, 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = '#8a5a33';
      roundRect(tx - 2, ty - 6, 16, 12, 4);
      context.fill();
      context.fillStyle = '#e8c33c';
      context.beginPath();
      context.arc(tx + 6, ty - 8, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawField(state, highlight) {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
    for (let row = 0; row < PLOT.rows; row += 1) {
      for (let col = 0; col < PLOT.cols; col += 1) {
        drawTile(state.tiles[row * PLOT.cols + col], row * PLOT.cols + col, col, row);
      }
    }
    // Plot border.
    context.strokeStyle = '#5d3f1e';
    context.lineWidth = 4;
    context.strokeRect(PLOT.x - 2, PLOT.y - 2, PLOT.cols * PLOT.tile + 4, PLOT.rows * PLOT.tile + 4);
    // Highlight the tile the farmer stands on.
    if (highlight) {
      const hx = PLOT.x + highlight.col * PLOT.tile;
      const hy = PLOT.y + highlight.row * PLOT.tile;
      context.strokeStyle = '#ffffff';
      context.lineWidth = 3;
      context.strokeRect(hx + 3, hy + 3, PLOT.tile - 6, PLOT.tile - 6);
    }
    drawFarmer(state.player);
    // Dusk darkens the field as night comes.
    if (state.timeOfDay > 0.7) {
      context.fillStyle = `rgba(20, 28, 64, ${((state.timeOfDay - 0.7) / 0.3) * 0.35})`;
      context.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
    }
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, HUD_H);
    context.textBaseline = 'alphabetic';
    text('SUNNY ACRE FARM', 24, 36, 24, PALETTE.hudText, 'left', 'bold');
    const season = SEASONS[Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / 7))];
    text(`${dayLabel(state.day)} / 28  ·  ${season.name}  ·  ${state.weather === 'rain' ? 'Rainy' : state.weather === 'cloudy' ? 'Cloudy' : 'Sunny'}`, 300, 35, 20, PALETTE.hudText, 'left');
    // Time-of-day bar with a sun that travels across it.
    const barX = 640;
    const barW = 150;
    context.fillStyle = '#1d3315';
    roundRect(barX, 20, barW, 12, 6);
    context.fill();
    context.fillStyle = state.timeOfDay > 0.85 ? '#f5e6a3' : '#f2c94c';
    context.beginPath();
    context.arc(barX + 8 + state.timeOfDay * (barW - 16), 26, 7, 0, Math.PI * 2);
    context.fill();
    text(state.timeOfDay > 0.85 ? 'Night' : state.timeOfDay > 0.6 ? 'Evening' : state.timeOfDay > 0.3 ? 'Afternoon' : 'Morning', barX + barW + 12, 35, 18, PALETTE.hudText, 'left');
    text(coinsLabel(state.coins), FIELD.width - 24, 36, 24, PALETTE.coin, 'right', 'bold');
  }

  function shopRowRect(index) {
    return { x: PANEL.x + 12, y: SHOP_TOP + index * SHOP_ROW_H, w: PANEL.width - 24, h: SHOP_ROW_H - 8 };
  }

  function sleepButtonRect() {
    return { x: PANEL.x + 12, y: PANEL.y + PANEL.height - 52, w: PANEL.width - 24, h: 40 };
  }

  function drawPanel(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, 10);
    context.stroke();
    text('SEED SHOP', PANEL.x + 16, PANEL.y + 26, 18, PALETTE.text, 'left', 'bold');
    text('click a row to buy  ·  1/2/3 to pick', PANEL.x + PANEL.width - 16, PANEL.y + 26, 13, PALETTE.muted, 'right');
    for (let index = 0; index < CROPS.length; index += 1) {
      const crop = CROPS[index];
      const rect = shopRowRect(index);
      const selected = state.selectedSeed === index;
      context.fillStyle = selected ? '#fff3c4' : '#ffffff';
      roundRect(rect.x, rect.y, rect.w, rect.h, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.accent : '#ddd5b8';
      context.lineWidth = selected ? 3 : 1;
      roundRect(rect.x, rect.y, rect.w, rect.h, 8);
      context.stroke();
      context.fillStyle = crop.ripe;
      context.beginPath();
      context.arc(rect.x + 22, rect.y + rect.h / 2, 12, 0, Math.PI * 2);
      context.fill();
      text(crop.name, rect.x + 42, rect.y + 24, 17, PALETTE.text, 'left', 'bold');
      text(`${crop.seedCost} coins  ·  sells ${crop.sell}  ·  ${crop.days} days`, rect.x + 42, rect.y + 44, 13, PALETTE.muted, 'left');
      text(`Owned ${state.seeds[index]}`, rect.x + rect.w - 14, rect.y + 24, 15, PALETTE.text, 'right', 'bold');
      text(selected ? 'SELECTED' : `press ${index + 1}`, rect.x + rect.w - 14, rect.y + 44, 12, selected ? PALETTE.accent : PALETTE.muted, 'right');
    }
    // Basket.
    const basketY = SHOP_TOP + 3 * SHOP_ROW_H + 8;
    text('BASKET (sold at market when you sleep)', PANEL.x + 16, basketY, 14, PALETTE.text, 'left', 'bold');
    let bx = PANEL.x + 16;
    for (let index = 0; index < CROPS.length; index += 1) {
      context.fillStyle = CROPS[index].ripe;
      context.beginPath();
      context.arc(bx + 8, basketY + 22, 8, 0, Math.PI * 2);
      context.fill();
      text(`x${state.basket[index]}`, bx + 20, basketY + 27, 15, PALETTE.text, 'left');
      bx += 80;
    }
    const value = state.basket[0] * CROPS[0].sell + state.basket[1] * CROPS[1].sell + state.basket[2] * CROPS[2].sell;
    text(`worth ${value} coins`, PANEL.x + PANEL.width - 16, basketY + 27, 15, PALETTE.text, 'right', 'bold');
    // Goal progress.
    const goalY = basketY + 52;
    text(`GOAL: ${GOAL_COINS} coins by end of Day 28`, PANEL.x + 16, goalY, 14, PALETTE.text, 'left', 'bold');
    context.fillStyle = '#e3dcc0';
    roundRect(PANEL.x + 16, goalY + 8, PANEL.width - 32, 12, 6);
    context.fill();
    context.fillStyle = PALETTE.accent;
    const fillW = Math.min(1, state.coins / GOAL_COINS) * (PANEL.width - 32);
    if (fillW > 0) {
      roundRect(PANEL.x + 16, goalY + 8, fillW, 12, 6);
      context.fill();
    }
    // Sleep button.
    const sleep = sleepButtonRect();
    context.fillStyle = '#3a6ea5';
    roundRect(sleep.x, sleep.y, sleep.w, sleep.h, 8);
    context.fill();
    text('Sleep — end the day  (N)', sleep.x + sleep.w / 2, sleep.y + 27, 18, '#ffffff', 'center', 'bold');
    // Controls.
    text('Move WASD / arrows · Space use tool · N sleep', PANEL.x + 16, sleep.y - 28, 12, PALETTE.muted, 'left');
    text('P pause · R restart · M sound · B buy seed', PANEL.x + 16, sleep.y - 10, 12, PALETTE.muted, 'left');
  }

  function drawMessage(state) {
    if (state.messageT <= 0 || !state.message) return;
    context.textBaseline = 'alphabetic';
    text(state.message, PLOT.x + (PLOT.cols * PLOT.tile) / 2, PLOT.y + PLOT.rows * PLOT.tile + 52, 17, '#ffffff', 'center', 'bold');
  }

  function drawOverlayPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 120 + lines.length * 32 + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 28, 20, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, width, height, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 58, 40, accent || PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 104 + index * 32, 19, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 28, 20, PALETTE.accent, 'center', 'bold');
  }

  const TITLE_LINES = [
    'Till the soil, plant seeds, water them, harvest at market.',
    'Three crops: Wheat (2 days), Tomato (3 days), Pumpkin (4 days).',
    'Each season favours one crop. Rain waters for free — weeds do not.',
    `Reach ${GOAL_COINS} coins by the end of Day 28 to win the harvest festival.`,
    'WASD/arrows move · Space uses your tool · N sleeps · P pauses',
  ];

  /** Paint one frame: the field and HUD, the shop panel, then a screen overlay. */
  function draw(state, screen, best, highlight) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state, screen === SCREEN_PLAY ? highlight : null);
    drawHud(state);
    drawPanel(state);
    drawMessage(state);
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES];
      if (best > 0) lines.push(`Best so far: ${best} coins.`);
      drawOverlayPanel('SUNNY ACRE FARM', lines, 'Press Space or click to start', '#2f7d33');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlayPanel('Paused', ['The crops will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_SUMMARY && state.summary) {
      const s = state.summary;
      const nextDay = s.day + 1;
      const nextSeason = SEASONS[Math.min(SEASONS.length - 1, Math.floor((nextDay - 1) / 7))].name;
      const dawn = nextDay > 28
        ? 'That was the last day.'
        : `Day ${nextDay} dawns. ${nextSeason === s.season ? `${nextSeason} continues.` : `${nextSeason} begins.`}`;
      drawOverlayPanel(`Day ${s.day} done`, [
        `Harvested ${s.harvested} crops, sold for ${s.earned} coins.`,
        `You now have ${s.coins} coins — ${GOAL_COINS - s.coins > 0 ? `${GOAL_COINS - s.coins} to go` : 'goal reached!'} (${s.season}).`,
        dawn,
      ], 'Press Space or click to keep farming');
    } else if (screen === SCREEN_OVER) {
      const lines = state.won
        ? [`You reached ${state.coins} coins — the harvest festival is yours!`, `Crops harvested: ${state.stats.harvested} · Seeds planted: ${state.stats.planted}`]
        : [`You finished with ${state.coins} coins — ${GOAL_COINS} were needed.`, `Crops harvested: ${state.stats.harvested} · Seeds planted: ${state.stats.planted}`];
      if (best > 0) lines.push(`Best: ${best} coins.`);
      drawOverlayPanel(state.won ? 'Harvest Festival!' : 'Season Over', lines, 'Press Space or click to play again', state.won ? '#2f7d33' : PALETTE.danger);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, shopRowRect, sleepButtonRect };
}
