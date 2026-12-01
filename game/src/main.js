// Void Blaster boot: canvas setup, fixed-timestep loop, screen transitions,
// and the ?shot= staged scenes used for screenshots. No network, no assets.
import { VIEW_H, VIEW_W } from './config.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { createStars } from './entities.js';
import { mulberry32 } from './random.js';
import { STATES, createWorld, startGame, updateWorld } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = params.get('seed') || 'void-blaster-1';

const sounds = createSoundBank();
const input = createInput(canvas);
const rng = shot ? mulberry32(1) : mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
const world = createWorld(rng, sounds);
const stars = createStars(mulberry32(20261201), 110);

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shot) {
  applyShot(world, stars, shot, seed);
  render(ctx, world, stars);
  announce();
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  let frame = 0;

  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      step(STEP);
      acc -= STEP;
    }
    render(ctx, world, stars);
    frame += 1;
    if (frame % 30 === 0) announce();
    requestAnimationFrame(loop);
  }

  function step(dt) {
    handleKeys();
    updateWorld(world, input, dt);
    // Starfield scrolls with play.
    for (const s of stars) {
      s.y += s.z * 24 * dt;
      if (s.y > VIEW_H) {
        s.y = -2;
        s.x = Math.random() * VIEW_W;
      }
    }
    input.endFrame();
  }

  function handleKeys() {
    if (input.wasPressed('Enter', 'Space') && world.state === STATES.TITLE) {
      sounds.unlock();
      startGame(world);
      return;
    }
    if (input.wasPressed('KeyR') && world.state === STATES.GAMEOVER) {
      startGame(world);
      return;
    }
    if (input.wasPressed('KeyP', 'Escape')) {
      if (world.state === STATES.PLAYING) world.state = STATES.PAUSED;
      else if (world.state === STATES.PAUSED) world.state = STATES.PLAYING;
      return;
    }
    if (input.wasPressed('KeyM')) {
      const muted = sounds.toggleMute();
      world.floaters.push({
        x: VIEW_W / 2, y: 120, text: muted ? 'SOUND OFF' : 'SOUND ON', life: 1, maxLife: 1,
      });
      return;
    }
    if (input.wasPressed('Pointer')) {
      sounds.unlock();
      if (world.state === STATES.TITLE) startGame(world);
      else if (world.state === STATES.GAMEOVER) startGame(world);
      else if (world.state === STATES.PAUSED) world.state = STATES.PLAYING;
    }
  }

  requestAnimationFrame(loop);
}

function announce() {
  if (!statusEl) return;
  const state = world.state;
  statusEl.textContent = state === STATES.TITLE
    ? 'Void Blaster title screen. Press Enter to launch.'
    : state === STATES.GAMEOVER
      ? `Game over. Final score ${world.score}, wave ${world.wave}. Press R to fly again.`
      : `Score ${world.score}, lives ${world.lives}, wave ${world.wave}.`;
}

// Play-test hook: the CDP driver reads live state without touching the game.
window.__voidBlaster = {
  world,
  state() {
    return world.state;
  },
  score() {
    return world.score;
  },
  wave() {
    return world.wave;
  },
  lives() {
    return world.lives;
  },
};
