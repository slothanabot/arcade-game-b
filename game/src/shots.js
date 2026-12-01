// Staged scenes for screenshots: ?shot=start|play|end&seed=N builds a fixed,
// deterministic frame of the game so the maker's screenshots are repeatable.
// These scenes use the same world and renderer as live play — no mock art.
import { COLORS, VIEW_H, VIEW_W } from './config.js';
import { mulberry32, hashSeed } from './random.js';
import { burst, createAsteroid, createDrone, createPowerUp, createStars } from './entities.js';
import { STATES, beginWave, createWorld, startGame } from './world.js';

export function applyShot(world, stars, shot, seedText) {
  const rng = mulberry32(hashSeed(seedText || 'void-blaster-1'));
  // Fresh starfield from the same seed, so the backdrop matches every run.
  stars.length = 0;
  stars.push(...createStars(rng, 110));

  if (shot === 'start') {
    world.state = STATES.TITLE;
    world.score = 0;
    world.hiScore = 12450;
    world.lives = 3;
    world.wave = 1;
    // A few drifting rocks behind the title, for depth.
    for (let i = 0; i < 5; i++) {
      const a = createAsteroid(rng, i % 2 === 0 ? 'large' : 'medium');
      a.y = 380 + rng() * 200;
      world.asteroids.push(a);
    }
    return;
  }

  if (shot === 'end') {
    startGame(world);
    world.state = STATES.GAMEOVER;
    world.score = 18750;
    world.hiScore = 18750;
    world.wave = 6;
    world.lives = 0;
    world.kills = 94;
    world.shotsFired = 412;
    world.deathCause = 'Smashed by an asteroid';
    world.time = 3;
    for (let i = 0; i < 4; i++) {
      const a = createAsteroid(rng, 'medium');
      a.y = 120 + rng() * 300;
      world.asteroids.push(a);
    }
    burst(world.particles, VIEW_W / 2, VIEW_H - 160, COLORS.ship, 30, 300, rng);
    burst(world.particles, VIEW_W / 2, VIEW_H - 160, '#ffffff', 12, 200, rng);
    return;
  }

  // Default: 'play' — a busy mid-game frame on wave 3.
  startGame(world);
  beginWave(world, 3);
  world.score = 12450;
  world.hiScore = 18750;
  world.lives = 3;
  world.wave = 3;
  world.combo = 9;
  world.multiplier = 3;
  world.comboTimer = 2.0;
  world.ship.x = VIEW_W / 2 - 40;
  world.ship.y = VIEW_H - 150;
  world.ship.shield = 1;
  world.ship.tripleUntil = world.time + 8;
  const sizes = ['large', 'large', 'medium', 'medium', 'small', 'small', 'large', 'medium'];
  const spots = [
    [140, 130], [330, 100], [520, 160], [700, 110], [840, 200],
    [230, 240], [620, 260], [430, 90],
  ];
  sizes.forEach((size, i) => {
    const a = createAsteroid(rng, size, spots[i][0], spots[i][1]);
    world.asteroids.push(a);
  });
  const d1 = createDrone(rng, 3);
  d1.x = 200;
  d1.y = 190;
  d1.enterX = 200;
  const d2 = createDrone(rng, 3);
  d2.x = 760;
  d2.y = 150;
  d2.enterX = 760;
  world.drones.push(d1, d2);
  // Player bullets mid-flight and one enemy shot, for action.
  for (const [x, y] of [[440, 380], [470, 320], [410, 290], [500, 430]]) {
    world.bullets.push({ kind: 'bullet', x, y, vx: 0, vy: -720, radius: 4, life: 1 });
  }
  world.enemyBullets.push({ kind: 'enemyBullet', x: 700, y: 260, vx: -90, vy: 240, radius: 5, life: 2 });
  const p = createPowerUp(rng, 640, 330);
  p.power = 'triple';
  world.powerups.push(p);
  // An explosion mid-bloom where a rock just died.
  burst(world.particles, 330, 240, COLORS.asteroid, 20, 260, rng);
  burst(world.particles, 330, 240, '#ff9d5c', 8, 180, rng);
  world.floaters.push({ x: 330, y: 210, text: '+300', life: 0.8, maxLife: 0.9 });
  world.banner = '';
  world.bannerTimer = 0;
  world.time = 1.5;
}
