# arcade-game-b

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/slothanabot/arcade-game-b/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/slothanabot/arcade-game-b/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Void Blaster — an original arcade space shooter. Pilot a lone ship through endless waves of tumbling asteroids and hunter drones: blast rocks apart (big ones split into smaller, faster ones), dodge return fire, chain kills into a combo multiplier, and grab power-ups — triple shot, shield, rapid fire, extra life. Three lives, escalating waves, a hi-score to chase, and instant restarts.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and press Enter to launch. Arrow keys / WASD or drag to fly, Space (or hold click) to fire, P to pause, M to mute. No build step, no network: the game is static files under `game/` and plays offline in a desktop browser.

## How it is built

- `game/index.html` — the page: a full-screen canvas, nothing else.
- `game/src/config.js` — every tuning number (speeds, scores, wave curve).
- `game/src/random.js` — seeded RNG so staged scenes are reproducible.
- `game/src/audio.js` — synthesised WebAudio sound effects, no audio files.
- `game/src/input.js` — keyboard, mouse and touch input in one place.
- `game/src/entities.js` — factories for the ship, bullets, asteroids, drones, power-ups and particles.
- `game/src/world.js` — the simulation: waves, spawning, collisions, combo, lives.
- `game/src/render.js` — all canvas drawing: vector ship, rocks, drones, HUD, screens.
- `game/src/shots.js` — deterministic staged scenes (`?shot=start|play|end`) used for screenshots.
- `game/src/main.js` — boot, fixed-timestep loop, screen transitions.
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

Screenshots in `screenshots/` are real renders of the game's own code in headless Chrome — the cover is a staged wave-3 action frame, the rest are frames from live keyboard play sessions (title, mid-game, game over).

---

<sub>Entered on [make.fun](https://make.fun/?ref=x15bjha9&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
