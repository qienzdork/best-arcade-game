// EMBER DRIFT — entities: the ship, the cores, the shard enemies, sparks and floating text.
import { ARENA, SHIP, CORE, ENEMY, COLORS } from './config.js';
import { waveRecipe, spawnPoint, enemyKindStats } from './waves.js';

export function makeShip() {
  return {
    x: ARENA.width / 2, y: ARENA.height / 2, vx: 0, vy: 0,
    angle: -Math.PI / 2, radius: SHIP.radius,
    dashTime: 0, dashCooldown: 0, invuln: 0, trail: [],
  };
}

export function moveShip(ship, input, dt) {
  const ax = input.axis();
  if (ax.x !== 0 || ax.y !== 0) {
    const len = Math.hypot(ax.x, ax.y);
    ship.vx += (ax.x / len) * SHIP.accel * dt;
    ship.vy += (ax.y / len) * SHIP.accel * dt;
  } else if (input.mouseActive) {
    // Mouse steers: the ember drifts toward the cursor when no keys are held.
    const dx = input.mouseX - ship.x, dy = input.mouseY - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) { ship.vx += (dx / d) * SHIP.accel * 0.7 * dt; ship.vy += (dy / d) * SHIP.accel * 0.7 * dt; }
  }
  if (input.dashPressed() && ship.dashCooldown <= 0 && ship.dashTime <= 0) {
    let dx = ship.vx, dy = ship.vy;
    const d = Math.hypot(dx, dy);
    if (d < 1) { dx = Math.cos(ship.angle); dy = Math.sin(ship.angle); }
    else { dx /= d; dy /= d; }
    ship.vx = dx * SHIP.dashSpeed; ship.vy = dy * SHIP.dashSpeed;
    ship.dashTime = SHIP.dashTime; ship.dashCooldown = SHIP.dashCooldown;
    return true; // dashed
  }
  ship.dashCooldown = Math.max(0, ship.dashCooldown - dt);
  if (ship.dashTime > 0) ship.dashTime -= dt;
  else {
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > SHIP.maxSpeed) { ship.vx *= SHIP.maxSpeed / sp; ship.vy *= SHIP.maxSpeed / sp; }
    ship.vx *= Math.pow(SHIP.friction, dt * 60);
    ship.vy *= Math.pow(SHIP.friction, dt * 60);
  }
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  ship.x = Math.max(ship.radius, Math.min(ARENA.width - ship.radius, ship.x));
  ship.y = Math.max(ship.radius, Math.min(ARENA.height - ship.radius, ship.y));
  if (Math.hypot(ship.vx, ship.vy) > 40) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.invuln = Math.max(0, ship.invuln - dt);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 14) ship.trail.shift();
  return false;
}

export function spawnCore(cores, enemies, rng) {
  const m = 46;
  for (let tries = 0; tries < 20; tries++) {
    const x = m + rng() * (ARENA.width - 2 * m);
    const y = m + rng() * (ARENA.height - 2 * m);
    if (enemies.some((e) => Math.hypot(e.x - x, e.y - y) < 70)) continue;
    cores.push({ x, y, radius: CORE.radius, pulse: rng() * Math.PI * 2, born: 0 });
    return;
  }
  cores.push({ x: ARENA.width / 2, y: 90, radius: CORE.radius, pulse: 0, born: 0 });
}

// One enemy object. kind: drifter (slow chase), spinner (orbits), charger (telegraphs, then lunges), seeker (fast, fragile).
export function makeEnemy(kind, x, y, speedScale) {
  const s = enemyKindStats(kind);
  return {
    kind, x, y, radius: s.radius, baseSpeed: s.speed * speedScale,
    angle: Math.random() * Math.PI * 2, orbit: Math.random() * Math.PI * 2,
    state: 'hunt', stateTime: 0, vx: 0, vy: 0, flash: 0,
  };
}

export function spawnWaveEnemies(wave) {
  const recipe = waveRecipe(wave);
  const out = [];
  for (const [kind, count, style] of recipe.groups) {
    for (let i = 0; i < count; i++) {
      const [x, y] = spawnPoint(style, i, count, ARENA.width, ARENA.height);
      out.push(makeEnemy(kind, x, y, recipe.speedScale));
    }
  }
  return out;
}

export function moveEnemies(enemies, ship, dt, time) {
  for (const e of enemies) {
    e.stateTime += dt;
    e.flash = Math.max(0, e.flash - dt);
    const dx = ship.x - e.x, dy = ship.y - e.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    if (e.kind === 'drifter') {
      e.vx = (dx / d) * e.baseSpeed; e.vy = (dy / d) * e.baseSpeed;
    } else if (e.kind === 'spinner') {
      e.orbit += dt * 1.6;
      const ox = Math.cos(e.orbit) * 90, oy = Math.sin(e.orbit) * 90;
      const tx = ship.x + ox - e.x, ty = ship.y + oy - e.y;
      const td = Math.max(1, Math.hypot(tx, ty));
      e.vx = (tx / td) * e.baseSpeed; e.vy = (ty / td) * e.baseSpeed;
    } else if (e.kind === 'seeker') {
      e.vx = (dx / d) * e.baseSpeed; e.vy = (dy / d) * e.baseSpeed;
      e.angle = Math.atan2(dy, dx);
    } else if (e.kind === 'charger') {
      if (e.state === 'hunt') {
        e.vx = (dx / d) * e.baseSpeed; e.vy = (dy / d) * e.baseSpeed;
        if (d < 230 && e.stateTime > 1.2) { e.state = 'aim'; e.stateTime = 0; }
      } else if (e.state === 'aim') {
        e.vx *= 0.9; e.vy *= 0.9; // telegraph: it stops and glows before the lunge
        e.angle = Math.atan2(dy, dx);
        if (e.stateTime > 0.55) { e.state = 'lunge'; e.stateTime = 0; e.vx = Math.cos(e.angle) * 430; e.vy = Math.sin(e.angle) * 430; }
      } else {
        if (e.stateTime > 0.5) { e.state = 'hunt'; e.stateTime = 0; }
      }
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.x = Math.max(e.radius, Math.min(ARENA.width - e.radius, e.x));
    e.y = Math.max(e.radius, Math.min(ARENA.height - e.radius, e.y));
  }
}

export function makeBurst(x, y, color, n, speed) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 2 + Math.random() * 3 });
  }
  return parts;
}

export function drawShip(ctx, ship, time) {
  const blink = ship.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = blink ? 0.35 : 1;
  // ember trail
  ship.trail.forEach((p, i) => {
    ctx.globalAlpha = (i / ship.trail.length) * 0.35;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3 + i * 0.3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = COLORS.ember;
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-11, -11); ctx.lineTo(-6, 0); ctx.lineTo(-11, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.emberCore;
  ctx.beginPath(); ctx.arc(2, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCore(ctx, core, time) {
  const pulse = 1 + Math.sin(time * 5 + core.pulse) * 0.18;
  ctx.save();
  ctx.translate(core.x, core.y);
  ctx.rotate(time * 1.2 + core.pulse);
  ctx.fillStyle = COLORS.core;
  ctx.shadowColor = COLORS.core; ctx.shadowBlur = 14;
  const r = core.radius * pulse;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, -r * 0.7); ctx.lineTo(r, 0); ctx.lineTo(r * 0.7, r * 0.7);
  ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, r * 0.7); ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.7, -r * 0.7);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eafff5';
  ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const color = COLORS[e.kind] || COLORS.drifter;
  ctx.shadowColor = color; ctx.shadowBlur = e.kind === 'charger' && e.state === 'aim' ? 26 : 12;
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : color;
  if (e.kind === 'drifter') {
    ctx.rotate(time * 0.8 + e.orbit);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * e.radius, py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else if (e.kind === 'spinner') {
    ctx.rotate(time * 2.4);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const px = Math.cos(a) * e.radius, py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe6ff';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'charger') {
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.moveTo(e.radius + 6, 0); ctx.lineTo(-e.radius, -e.radius * 0.85); ctx.lineTo(-e.radius * 0.5, 0); ctx.lineTo(-e.radius, e.radius * 0.85);
    ctx.closePath(); ctx.fill();
    if (e.state === 'aim') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, e.radius + 8 + Math.sin(time * 20) * 3, 0, Math.PI * 2); ctx.stroke();
    }
  } else {
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.moveTo(e.radius + 5, 0); ctx.lineTo(-e.radius, -e.radius * 0.7); ctx.lineTo(-e.radius, e.radius * 0.7);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
