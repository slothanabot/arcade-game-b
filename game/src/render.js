// Renderer: every pixel Void Blaster draws. Canvas 2D only, no images —
// the ship, rocks, drones and power-ups are all vector shapes, so the game
// stays offline with zero asset files.
import { COLORS, HUD_H, VIEW_H, VIEW_W } from './config.js';
import { STATES } from './world.js';

function drawBackground(ctx, stars, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Two soft nebulae, fixed in place so the backdrop never distracts.
  for (const [x, y, r, color] of [
    [180, 180, 260, COLORS.nebulaA],
    [780, 420, 300, COLORS.nebulaB],
  ]) {
    const neb = ctx.createRadialGradient(x, y, 0, x, y, r);
    neb.addColorStop(0, color);
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = neb;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  for (const s of stars) {
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + s.tw);
    ctx.globalAlpha = (0.35 + 0.65 * tw) * s.z;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, time) {
  if (!ship.alive) return;
  if (ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame.
  const flame = 10 + Math.random() * 8 * Math.max(0.3, ship.thrust);
  const fg = ctx.createLinearGradient(0, 10, 0, 10 + flame);
  fg.addColorStop(0, '#ffe45e');
  fg.addColorStop(1, 'rgba(255,93,122,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-5, 10);
  ctx.lineTo(0, 10 + flame);
  ctx.lineTo(5, 10);
  ctx.closePath();
  ctx.fill();
  // Hull: a dart with swept wings.
  ctx.fillStyle = COLORS.ship;
  ctx.strokeStyle = COLORS.shipTrim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(7, 6);
  ctx.lineTo(16, 12);
  ctx.lineTo(5, 10);
  ctx.lineTo(0, 6);
  ctx.lineTo(-5, 10);
  ctx.lineTo(-16, 12);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -8, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield ring.
  if (ship.shield > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time * 5);
    ctx.strokeStyle = COLORS.shield;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  const n = a.verts.length;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const r = a.radius * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.asteroid;
  ctx.fill();
  ctx.strokeStyle = COLORS.asteroidDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Craters.
  ctx.fillStyle = COLORS.asteroidDark;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.arc(-a.radius * 0.25, -a.radius * 0.1, a.radius * 0.18, 0, Math.PI * 2);
  ctx.arc(a.radius * 0.3, a.radius * 0.3, a.radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawDrone(ctx, d, time) {
  ctx.save();
  ctx.translate(d.x, d.y);
  const bob = Math.sin(time * 3 + d.t) * 2;
  ctx.translate(0, bob);
  // Rotor blur.
  ctx.strokeStyle = 'rgba(255,93,122,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -8);
  ctx.lineTo(24, -8);
  ctx.stroke();
  // Hull.
  ctx.fillStyle = COLORS.drone;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 12);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7a1030';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Eye: tracks the player.
  ctx.fillStyle = COLORS.droneEye;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#201018';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // HP pips.
  if (d.hp > 1) {
    ctx.fillStyle = COLORS.droneEye;
    for (let i = 0; i < d.hp; i++) ctx.fillRect(-8 + i * 6, 16, 4, 3);
  }
  ctx.restore();
}

function drawPowerUp(ctx, p, time) {
  const colors = { triple: COLORS.triple, shield: COLORS.shield, rapid: COLORS.rapid, life: COLORS.life };
  const labels = { triple: '3X', shield: 'SH', rapid: '>>', life: '+1' };
  const color = colors[p.power] || COLORS.triple;
  const blink = p.life < 3 ? (Math.floor(time * 8) % 2 === 0 ? 0.35 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.translate(p.x, p.y + Math.sin(time * 4 + p.t) * 2);
  ctx.fillStyle = 'rgba(5,10,30,0.85)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[p.power] || '?', 0, 0.5);
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(4,8,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.strokeStyle = 'rgba(77,232,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, HUD_H - 0.5);
  ctx.lineTo(VIEW_W, HUD_H - 0.5);
  ctx.stroke();

  // Lives, top-left, as little ships.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LIVES', 16, 20);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    const x = 20 + i * 26;
    const y = 38;
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 6, y + 6);
    ctx.lineTo(x - 6, y + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Score, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 18);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 44);
  if (world.multiplier > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.multiplier}`, VIEW_W / 2 + 150, 40);
  }

  // Wave + hi-score, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HI-SCORE', VIEW_W - 16, 18);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(Math.max(world.hiScore, world.score)).padStart(6, '0'), VIEW_W - 16, 38);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, VIEW_W - 16, 54);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,209,102,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, VIEW_W / 2, 150);
  ctx.restore();
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ship;
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(77,232,255,0.9)';
  ctx.shadowBlur = 26;
  ctx.fillText('VOID BLASTER', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BLAST THE ROCKS  ·  DODGE THE DRONES  ·  CHASE THE COMBO', VIEW_W / 2, 232);
  ctx.fillStyle = COLORS.text;
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD or drag to fly  ·  SPACE or hold click to fire', VIEW_W / 2, 300);
  ctx.fillText('P pause  ·  M mute  ·  Grab power-ups: 3X triple shot, SH shield, >> rapid, +1 life', VIEW_W / 2, 330);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, 420);
  ctx.globalAlpha = 1;
  if (world.hiScore > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`HI-SCORE ${String(world.hiScore).padStart(6, '0')}`, VIEW_W / 2, 470);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('An original arcade shooter — no two waves play the same.', VIEW_W / 2, 580);
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 300);
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Press P or click to keep flying', VIEW_W / 2, 340);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 56px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,93,122,0.8)';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', VIEW_W / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  if (world.deathCause) ctx.fillText(world.deathCause, VIEW_W / 2, 240);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 300);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 352);
  ctx.fillStyle = COLORS.text;
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Wave reached: ${world.wave}   ·   Rocks blasted: ${world.kills}   ·   Shots fired: ${world.shotsFired}`, VIEW_W / 2, 400);
  if (world.score >= world.hiScore && world.score > 0) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ NEW HI-SCORE! ★', VIEW_W / 2, 440);
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Hi-score: ${String(world.hiScore).padStart(6, '0')}`, VIEW_W / 2, 440);
  }
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.ship;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_W / 2, 500);
  ctx.restore();
}

export function render(ctx, world, stars) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, stars, world.time);

  for (const p of world.powerups) drawPowerUp(ctx, p, world.time);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  for (const d of world.drones) drawDrone(ctx, d, world.time);

  // Bullets with a glow trail.
  ctx.save();
  ctx.shadowBlur = 8;
  for (const b of world.bullets) {
    ctx.shadowColor = COLORS.bullet;
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of world.enemyBullets) {
    ctx.shadowColor = COLORS.enemyBullet;
    ctx.fillStyle = COLORS.enemyBullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawShip(ctx, world.ship, world.time);

  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  drawFloaters(ctx, world);
  drawBanner(ctx, world);
  drawHud(ctx, world);

  if (world.state === STATES.TITLE) drawTitle(ctx, world);
  else if (world.state === STATES.PAUSED) drawPaused(ctx, world);
  else if (world.state === STATES.GAMEOVER) drawGameOver(ctx, world);

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,60,80,${world.flash})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}
