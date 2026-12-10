# Sunny Acre Farm

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/816624/sunny-acre-farm/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/816624/sunny-acre-farm/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

A complete, original farming game that runs offline in a desktop browser from its own
static files — no network requests, no libraries, just canvas, code and synthesised sound.

You are the farmer of Sunny Acre, a little 8×4 plot under a big sky. Till the soil, plant
seeds, water them, and harvest before market day. Three crops grow at different speeds
and prices — Sunny Wheat (2 days, 10 coins), Ruby Tomato (3 days, 22 coins) and Golden
Pumpkin (4 days, 40 coins) — and each of the four seasons favours a different one. Rain
waters your crops for free, weeds sneak onto empty soil overnight, and the day ends
when the sun goes down. Reach **500 coins by the end of Day 28** to win the harvest
festival.

## How to play

Serve the game folder with any static server, for example:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through a local server of your choice. The game needs no
build step and makes no network requests.

### Controls

- **WASD / arrow keys** — walk the farmer around the plot
- **Space / E** — use your tool on the tile under your feet: till grass, clear a weed,
  plant the selected seed, water a crop, or harvest a ripe one
- **Mouse** — click a tile to work it, click a shop row to buy that seed, click Sleep
- **1 / 2 / 3** — pick Wheat, Tomato or Pumpkin seeds
- **B** — buy one seed of the selected crop
- **N / Enter** — sleep and end the day (the basket is sold at market overnight)
- **P / Esc** — pause, **R** — restart, **M** — mute

### The day

- Crops grow overnight: watered crops grow full speed, dry ones half speed. The
  season multiplies growth — Wheat loves Spring, Tomato loves Summer, Pumpkin loves
  Autumn, and Winter is harsh for everything.
- Rainy days water every crop for free. Weeds appear on empty tilled soil overnight;
  clear them with your hoe before planting.
- Each day lasts 75 seconds of real time; when night falls the day ends on its own.
  Sleeping early is fine too.

## Layout

- `game/index.html` + `game/src/` — the game (boot/loop, tuning, seeded random,
  rules, rendering, input, sound, screenshot staging)
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to the
  output and writes the dossier
- `serve.ts` — a tiny static server for local play
- `screenshots/` — four real renders of the game's own code
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit unchanged

Built for the make.fun bounty
[best-farming-game-20261210-0800](https://make.fun/bounty/best-farming-game-20261210-0800).
MIT licensed.
