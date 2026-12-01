// GameWorld: the whole simulation — state machine, waves, spawning,
// collisions, scoring, combo, lives. The renderer only draws what this holds.
import {
  BULLET, COLORS, DRONE, HUD_H, SCORE, SHIP, VIEW_H, VIEW_W, WAVES,
} from './config.js';
import {
  burst, createAsteroid, createBullet, createDrone, createPowerUp, createShip,
  splitAsteroid,
} from './entities.js';

export const STATES = { TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', GAMEOVER: 'gameover' };

export function createWorld(rng, sounds) {
  const world = {
    state: STATES.TITLE,
    rng,
    sounds,
    time: 0,
    score: 0,
    hiScore: 0,
    lives: 3,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    ship: createShip(),
    bullets: [],
    enemyBullets: [],
    asteroids: [],
    drones: [],
    powerups: [],
    particles: [],
    floaters: [],
    shake: 0,
    banner: '',
    bannerTimer: 0,
    waveSpawned: 0,
    waveTotal: 0,
    spawnTimer: 0,
    droneTimer: 0,
    dronesSpawned: 0,
    respawnTimer: 0,
    kills: 0,
    shotsFired: 0,
    deathCause: '',
    flash: 0,
  };
  try {
    world.hiScore = Number(window.localStorage.getItem('voidblaster-hi') || 0) || 0;
  } catch {
    world.hiScore = 0;
  }
  return world;
}

export function startGame(world) {
  world.state = STATES.PLAYING;
  world.score = 0;
  world.lives = 3;
  world.wave = 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.ship = createShip();
  world.bullets = [];
  world.enemyBullets = [];
  world.asteroids = [];
  world.drones = [];
  world.powerups = [];
  world.particles = [];
  world.floaters = [];
  world.kills = 0;
  world.shotsFired = 0;
  world.deathCause = '';
  world.flash = 0;
  beginWave(world, 1);
}

export function beginWave(world, n) {
  world.wave = n;
  world.waveTotal = WAVES.baseAsteroids + WAVES.perWave * n;
  world.waveSpawned = 0;
  world.spawnTimer = 0.4;
  world.dronesSpawned = 0;
  world.droneTimer = 3 + world.rng() * 2;
  world.banner = n === 1 ? 'WAVE 1 — BLAST THE ROCKS!' : `WAVE ${n}`;
  world.bannerTimer = 2.2;
  // Opening rocks, so the wave starts busy instead of trickling in empty.
  for (let i = 0; i < WAVES.openingRocks && world.waveSpawned < world.waveTotal; i++) {
    world.asteroids.push(createAsteroid(world.rng, world.rng() < 0.6 ? 'large' : 'medium'));
    world.waveSpawned += 1;
  }
}

function addScore(world, base, x, y, label) {
  const gained = base * world.multiplier;
  world.score += gained;
  world.floaters.push({ x, y, text: `+${gained}${label ? ' ' + label : ''}`, life: 0.9, maxLife: 0.9 });
  return gained;
}

function bumpCombo(world) {
  world.combo += 1;
  world.comboTimer = SCORE.comboWindowSec;
  world.multiplier = Math.min(SCORE.comboMax, 1 + Math.floor(world.combo / 4));
}

function dropPowerUp(world, x, y) {
  if (world.rng() < 0.14) world.powerups.push(createPowerUp(world.rng, x, y));
}

function explodeAsteroid(world, a, index) {
  world.asteroids.splice(index, 1);
  bumpCombo(world);
  addScore(world, a.score, a.x, a.y);
  world.kills += 1;
  burst(world.particles, a.x, a.y, COLORS.asteroid, a.size === 'large' ? 22 : 12, 260, world.rng);
  burst(world.particles, a.x, a.y, '#ff9d5c', 8, 180, world.rng);
  world.sounds.explosion(a.size === 'large');
  for (const child of splitAsteroid(a, world.rng)) world.asteroids.push(child);
  dropPowerUp(world, a.x, a.y);
}

function killDrone(world, d, index) {
  world.drones.splice(index, 1);
  bumpCombo(world);
  addScore(world, d.score, d.x, d.y, 'DRONE DOWN');
  world.kills += 1;
  burst(world.particles, d.x, d.y, COLORS.drone, 26, 300, world.rng);
  burst(world.particles, d.x, d.y, COLORS.gold, 10, 200, world.rng);
  world.sounds.explosion(true);
  dropPowerUp(world, d.x, d.y);
}

function damageShip(world, cause) {
  const ship = world.ship;
  if (!ship.alive || ship.invulnerable > 0 || world.state !== STATES.PLAYING) return;
  if (ship.shield > 0) {
    ship.shield -= 1;
    ship.invulnerable = 1.2;
    world.shake = 10;
    world.sounds.hit();
    burst(world.particles, ship.x, ship.y, COLORS.shield, 18, 220, world.rng);
    world.floaters.push({ x: ship.x, y: ship.y - 30, text: 'SHIELD DOWN!', life: 1, maxLife: 1 });
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.multiplier = 1;
  world.deathCause = cause;
  world.shake = 16;
  world.flash = 0.35;
  world.sounds.explosion(true);
  burst(world.particles, ship.x, ship.y, COLORS.ship, 34, 340, world.rng);
  burst(world.particles, ship.x, ship.y, '#ffffff', 12, 200, world.rng);
  ship.alive = false;
  ship.invulnerable = 0;
  if (world.lives <= 0) {
    endGame(world);
  } else {
    world.respawnTimer = SHIP.respawnSec;
  }
}

function endGame(world) {
  world.state = STATES.GAMEOVER;
  world.sounds.gameOver();
  if (world.score > world.hiScore) {
    world.hiScore = world.score;
    try {
      window.localStorage.setItem('voidblaster-hi', String(world.hiScore));
    } catch {
      /* storage unavailable: hi-score lives for this session only */
    }
  }
}

function applyPowerUp(world, p) {
  const now = world.time;
  if (p.power === 'triple') {
    world.ship.tripleUntil = now + 12;
    world.floaters.push({ x: p.x, y: p.y, text: 'TRIPLE SHOT!', life: 1.1, maxLife: 1.1 });
  } else if (p.power === 'shield') {
    world.ship.shield = Math.min(3, world.ship.shield + 1);
    world.floaters.push({ x: p.x, y: p.y, text: 'SHIELD +1', life: 1.1, maxLife: 1.1 });
  } else if (p.power === 'rapid') {
    world.ship.rapidUntil = now + 10;
    world.floaters.push({ x: p.x, y: p.y, text: 'RAPID FIRE!', life: 1.1, maxLife: 1.1 });
  } else if (p.power === 'life') {
    world.lives = Math.min(5, world.lives + 1);
    world.floaters.push({ x: p.x, y: p.y, text: 'EXTRA LIFE!', life: 1.1, maxLife: 1.1 });
  }
  world.sounds.powerup();
}

function fireShip(world) {
  const ship = world.ship;
  const cd = world.time < ship.rapidUntil ? SHIP.rapidCooldown : SHIP.fireCooldown;
  if (ship.fireTimer > 0) return;
  ship.fireTimer = cd;
  world.shotsFired += 1;
  const triple = world.time < ship.tripleUntil;
  const shots = triple ? [-0.16, 0, 0.16] : [0];
  for (const a of shots) {
    const ang = -Math.PI / 2 + a;
    world.bullets.push(createBullet(
      ship.x + Math.cos(ang) * 20,
      ship.y + Math.sin(ang) * 20,
      Math.cos(ang) * BULLET.speed,
      Math.sin(ang) * BULLET.speed,
    ));
  }
  world.sounds.laser();
}

function updateShip(world, input, dt) {
  const ship = world.ship;
  if (!ship.alive) return;
  const mv = input.moveVector;
  ship.vx += mv.x * SHIP.accel * dt;
  ship.vy += mv.y * SHIP.accel * dt;
  if (input.pointer.active && input.pointer.down) {
    const dx = input.pointer.x - ship.x;
    const dy = input.pointer.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      ship.vx += (dx / dist) * SHIP.accel * 0.9 * dt;
      ship.vy += (dy / dist) * SHIP.accel * 0.9 * dt;
    }
  }
  ship.vx *= Math.pow(SHIP.drag, dt * 60);
  ship.vy *= Math.pow(SHIP.drag, dt * 60);
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > SHIP.maxSpeed) {
    ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
    ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
  }
  ship.x = Math.max(20, Math.min(VIEW_W - 20, ship.x + ship.vx * dt));
  ship.y = Math.max(HUD_H + 20, Math.min(VIEW_H - 20, ship.y + ship.vy * dt));
  ship.thrust = Math.min(1, Math.abs(mv.x) + Math.abs(mv.y) + (input.pointer.down ? 0.7 : 0));
  ship.angle = -Math.PI / 2 + Math.max(-0.5, Math.min(0.5, ship.vx / 900));
  ship.fireTimer = Math.max(0, ship.fireTimer - dt);
  ship.invulnerable = Math.max(0, ship.invulnerable - dt);
  if (input.firing) fireShip(world);
}

function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function updatePlaying(world, input, dt) {
  const ship = world.ship;

  if (!ship.alive) {
    world.respawnTimer -= dt;
    if (world.respawnTimer <= 0 && world.lives > 0) {
      world.ship = createShip();
      world.ship.invulnerable = SHIP.invulnerableSec;
      world.ship.x = VIEW_W / 2;
      world.ship.y = VIEW_H - 120;
    }
  } else {
    updateShip(world, input, dt);
  }

  // Spawning: trickle asteroids in, drones from wave 2.
  if (world.waveSpawned < world.waveTotal) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.asteroids.push(createAsteroid(world.rng, world.rng() < 0.55 ? 'large' : 'medium'));
      world.waveSpawned += 1;
      world.spawnTimer = Math.max(0.3, 0.95 - world.wave * 0.05);
    }
  }
  const maxDrones = Math.min(WAVES.maxDrones, WAVES.dronesPerWave * Math.max(0, world.wave - WAVES.droneFromWave + 1));
  if (world.wave >= WAVES.droneFromWave && world.dronesSpawned < maxDrones) {
    world.droneTimer -= dt;
    if (world.droneTimer <= 0) {
      world.drones.push(createDrone(world.rng, world.wave));
      world.dronesSpawned += 1;
      world.droneTimer = Math.max(2.5, 6 - world.wave * 0.3);
    }
  }

  // Bullets.
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.y < HUD_H - 10 || b.x < -10 || b.x > VIEW_W + 10) world.bullets.splice(i, 1);
  }
  for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
    const b = world.enemyBullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.y > VIEW_H + 10 || b.x < -10 || b.x > VIEW_W + 10) world.enemyBullets.splice(i, 1);
  }

  // Asteroids drift and spin; bullets chip them, big ones split.
  for (let i = world.asteroids.length - 1; i >= 0; i--) {
    const a = world.asteroids[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < -60) a.x = VIEW_W + 50;
    if (a.x > VIEW_W + 60) a.x = -50;
    if (a.y > VIEW_H + 70) {
      world.asteroids.splice(i, 1);
      continue;
    }
    for (let j = world.bullets.length - 1; j >= 0; j--) {
      const b = world.bullets[j];
      const rr = a.radius + b.radius;
      if (dist2(a, b) < rr * rr) {
        world.bullets.splice(j, 1);
        a.hp -= 1;
        burst(world.particles, b.x, b.y, '#ffe45e', 4, 120, world.rng);
        if (a.hp <= 0) {
          explodeAsteroid(world, a, i);
        }
        break;
      }
    }
  }

  // Drones weave, shoot, and take hits.
  for (let i = world.drones.length - 1; i >= 0; i--) {
    const d = world.drones[i];
    d.t += dt;
    if (Math.abs(d.x - d.enterX) > 4 && ((d.vx > 0 && d.x < d.enterX) || (d.vx < 0 && d.x > d.enterX))) {
      d.x += d.vx * dt;
    } else {
      d.x += Math.sin(d.t * 1.7) * 90 * dt;
      d.y += Math.cos(d.t * 1.1) * 40 * dt;
    }
    d.y = Math.max(HUD_H + 30, Math.min(320, d.y));
    d.fireTimer -= dt;
    if (d.fireTimer <= 0 && ship.alive && world.rng() < 0.9) {
      const ang = Math.atan2(ship.y - d.y, ship.x - d.x);
      world.enemyBullets.push(createBullet(d.x, d.y + 10, Math.cos(ang) * DRONE.speed * (1 + world.wave * 0.03), Math.sin(ang) * DRONE.speed * (1 + world.wave * 0.03), false));
      d.fireTimer = Math.max(DRONE.fireIntervalMin, DRONE.fireInterval - world.wave * 0.12);
      world.sounds.enemyLaser();
    }
    for (let j = world.bullets.length - 1; j >= 0; j--) {
      const b = world.bullets[j];
      const rr = d.radius + b.radius;
      if (dist2(d, b) < rr * rr) {
        world.bullets.splice(j, 1);
        d.hp -= 1;
        burst(world.particles, b.x, b.y, '#ff5d7a', 5, 140, world.rng);
        if (d.hp <= 0) killDrone(world, d, i);
        break;
      }
    }
  }

  // Power-ups drift down; the ship collects them.
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const p = world.powerups[i];
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0 || p.y > VIEW_H + 20) {
      world.powerups.splice(i, 1);
      continue;
    }
    if (ship.alive) {
      const rr = p.radius + ship.radius;
      if (dist2(p, ship) < rr * rr) {
        applyPowerUp(world, p);
        world.powerups.splice(i, 1);
      }
    }
  }

  // Ship collisions: rocks, drones, enemy fire. A near miss pays a graze bonus.
  if (ship.alive && ship.invulnerable <= 0) {
    for (const a of world.asteroids) {
      const rr = a.radius * 0.82 + ship.radius * 0.8;
      if (dist2(a, ship) < rr * rr) {
        damageShip(world, 'Smashed by an asteroid');
        break;
      }
    }
  }
  if (ship.alive && ship.invulnerable <= 0) {
    for (const d of world.drones) {
      const rr = d.radius + ship.radius * 0.8;
      if (dist2(d, ship) < rr * rr) {
        damageShip(world, 'Rammed by a drone');
        break;
      }
    }
  }
  if (ship.alive && ship.invulnerable <= 0) {
    for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
      const b = world.enemyBullets[i];
      const rr = b.radius + ship.radius * 0.8;
      if (dist2(b, ship) < rr * rr) {
        world.enemyBullets.splice(i, 1);
        damageShip(world, 'Shot down by a drone');
        break;
      }
    }
  }

  // Wave cleared: bonus, banner, next wave.
  if (world.state === STATES.PLAYING
    && world.waveSpawned >= world.waveTotal
    && world.asteroids.length === 0
    && world.drones.length === 0) {
    const bonus = WAVES.waveClearBonus * world.wave;
    world.score += bonus;
    world.floaters.push({ x: VIEW_W / 2, y: VIEW_H / 2 - 40, text: `WAVE BONUS +${bonus}`, life: 1.6, maxLife: 1.6 });
    world.sounds.waveClear();
    beginWave(world, world.wave + 1);
  }

  // Combo decay.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt * 30);
  world.flash = Math.max(0, world.flash - dt);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  if (world.state === STATES.PLAYING) updatePlaying(world, input, dt);
}
