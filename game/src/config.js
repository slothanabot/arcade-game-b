// Void Blaster tuning: every number the game balances on lives here, so a
// balance pass touches this file and nothing else.
export const VIEW_W = 960;
export const VIEW_H = 640;
export const HUD_H = 56;

export const SHIP = {
  radius: 16,
  accel: 2600,
  maxSpeed: 460,
  drag: 0.86,
  fireCooldown: 0.16,
  rapidCooldown: 0.08,
  invulnerableSec: 2.2,
  respawnSec: 1.0,
};

export const BULLET = { speed: 720, radius: 4, lifeSec: 1.1 };
export const ENEMY_BULLET = { speed: 260, radius: 5, lifeSec: 3.2 };

export const ASTEROID = {
  large: { radius: 46, score: 50, speed: 55 },
  medium: { radius: 28, score: 100, speed: 95 },
  small: { radius: 16, score: 150, speed: 150 },
};

export const DRONE = {
  radius: 18,
  score: 250,
  fireInterval: 2.4,
  fireIntervalMin: 1.3,
  speed: 120,
};

export const POWERUP = {
  fallSpeed: 90,
  radius: 15,
  lifeSec: 12,
  kinds: ['triple', 'shield', 'rapid', 'life'],
  weights: [0.38, 0.3, 0.24, 0.08],
};

export const WAVES = {
  baseAsteroids: 6,
  perWave: 3,
  droneFromWave: 2,
  dronesPerWave: 1,
  maxDrones: 4,
  waveClearBonus: 250,
  openingRocks: 2,
};

export const SCORE = {
  comboWindowSec: 2.5,
  comboMax: 5,
  grazeBonus: 25,
};

export const COLORS = {
  bgTop: '#0a0620',
  bgBottom: '#160a33',
  nebulaA: '#2b1055',
  nebulaB: '#0d2b45',
  ship: '#4de8ff',
  shipTrim: '#ffffff',
  bullet: '#ffe45e',
  enemyBullet: '#ff5d7a',
  asteroid: '#b8a88f',
  asteroidDark: '#7d6f5c',
  drone: '#ff5d7a',
  droneEye: '#ffd166',
  triple: '#4de8ff',
  shield: '#7CFC9A',
  rapid: '#ffe45e',
  life: '#ff7ad9',
  text: '#eaf6ff',
  dim: '#8fa8c8',
  danger: '#ff5d7a',
  gold: '#ffd166',
};
