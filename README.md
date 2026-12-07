# Ember Foxes vs Harbour Herons

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/bimasetmuse61/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/bimasetmuse61/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original 2D soccer game for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600): a two-minute match, played with keyboard and mouse in a desktop browser, from static files with no network requests.

You are the **Ember Foxes** (red) against the **Harbour Herons** (blue). Steer the ringed player — the Fox nearest the ball — dribble, pass, shoot, and manage sprint stamina while the Herons press, pass and shoot back. Goals, a live scoreboard and clock, a crowd that jumps when the ball crosses the line, and a full-time result screen with a restart.

## How to play

- **WASD / arrow keys** — move
- **SPACE** — shoot (hold to charge a harder shot)
- **X** — pass to a team-mate
- **SHIFT** — sprint (drains stamina)
- **Click** — pass toward the pointer
- **M** — mute, **R** — restart after full time

## Run it

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

## Layout

- `game/index.html` — the page; `game/src/` — the game, split by job:
  `config.js` (tuning), `rng.js` (seeded random), `audio.js` (synthesised sound),
  `input.js` (keyboard + mouse), `players.js` (movement + AI), `ball.js` (physics + goals),
  `match.js` (phases, clock, score), `render.js` (all drawing), `shots.js` (staged scenes),
  `main.js` (the loop)
- `screenshots/` — real renders of the game
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
