// Entity factories: plain objects the world updates, the renderer draws.
// Nothing here knows about the canvas or the DOM.
import { ASTEROID, DRONE, POWERUP, VIEW_W, VIEW_H, HUD_H } from './config.js';
import { range, pickWeighted } from './random.js';

export function createShip() {
  return {
    kind: 'ship',
    x: VIEW_W / 2,
    y: VIEW_H - 120,
    vx: 0,
    vy: 0,
    radius: 16,
    angle: -Math.PI / 2,
    fireTimer: 0,
    invulnerable: 0,
    shield: 0,
    tripleUntil: 0,
    rapidUntil: 0,
    alive: true,
    thrust: 0,
  };
}

export function createBullet(x, y, vx, vy, friendly = true) {
  return { kind: friendly ? 'bullet' : 'enemyBullet', x, y, vx, vy, radius: friendly ? 4 : 5, life: friendly ? 1.1 : 3.2 };
}

export function createAsteroid(rng, size, x, y) {
  const def = ASTEROID[size];
  const verts = [];
  const n = 9 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    verts.push(0.72 + rng() * 0.38);
  }
  return {
    kind: 'asteroid',
    size,
    x: x ?? range(rng, 30, VIEW_W - 30),
    y: y ?? range(rng, -80, -30),
    vx: range(rng, -40, 40),
    vy: def.speed * range(rng, 0.7, 1.3),
    radius: def.radius,
    rot: range(rng, 0, Math.PI * 2),
    spin: range(rng, -1.2, 1.2),
    verts,
    score: def.score,
    hp: size === 'large' ? 3 : size === 'medium' ? 2 : 1,
  };
}

export function splitAsteroid(a, rng) {
  if (a.size === 'small') return [];
  const next = a.size === 'large' ? 'medium' : 'small';
  return [0, 1].map(() => {
    const child = createAsteroid(rng, next, a.x + range(rng, -14, 14), a.y + range(rng, -14, 14));
    child.vx = range(rng, -110, 110);
    child.vy = Math.abs(a.vy) * range(rng, 0.8, 1.3);
    return child;
  });
}

export function createDrone(rng, wave) {
  const fromLeft = rng() < 0.5;
  return {
    kind: 'drone',
    x: fromLeft ? -30 : VIEW_W + 30,
    y: range(rng, HUD_H + 40, 220),
    vx: (fromLeft ? 1 : -1) * DRONE.speed * range(rng, 0.8, 1.2),
    vy: 0,
    radius: DRONE.radius,
    score: DRONE.score,
    hp: 2 + Math.min(2, Math.floor(wave / 3)),
    fireTimer: range(rng, 1.0, 2.2),
    t: range(rng, 0, Math.PI * 2),
    baseY: 0,
    enterX: fromLeft ? 90 : VIEW_W - 90,
  };
}

export function createPowerUp(rng, x, y) {
  const kind = pickWeighted(rng, POWERUP.kinds, POWERUP.weights);
  return {
    kind: 'powerup',
    power: kind,
    x,
    y,
    vx: range(rng, -20, 20),
    vy: POWERUP.fallSpeed,
    radius: POWERUP.radius,
    life: POWERUP.lifeSec,
    t: 0,
  };
}

export function createParticle(x, y, vx, vy, color, life, size) {
  return { kind: 'particle', x, y, vx, vy, color, life, maxLife: life, size };
}

export function burst(particles, x, y, color, count, speed, rng) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const s = speed * (0.3 + rng() * 0.7);
    particles.push(createParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, color, 0.4 + rng() * 0.6, 1.5 + rng() * 2.5));
  }
}

export function createStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW_W,
      y: rng() * VIEW_H,
      z: 0.25 + rng() * 0.75,
      r: 0.6 + rng() * 1.6,
      tw: rng() * Math.PI * 2,
    });
  }
  return stars;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
