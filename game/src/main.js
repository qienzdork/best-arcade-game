// EMBER DRIFT — game loop, states, scoring and collisions. The one file that wires it all.
import { ARENA, SHIP, CORE, GAME, COLORS } from './config.js';
import { SoundBank } from './audio.js';
import { InputState } from './input.js';
import { waveTitle } from './waves.js';
import { makeShip, moveShip, spawnCore, spawnWaveEnemies, moveEnemies, makeBurst, drawShip, drawCore, drawEnemy } from './entities.js';
import { drawHud, drawTitle, drawWaveBanner, drawGameOver, drawPaused } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new InputState(canvas);
const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// --- state ---------------------------------------------------------------
const state = {
  screen: 'title', // title | playing | paused | over
  score: 0, lives: GAME.startLives, wave: 1,
  combo: 1, comboTimer: 0, coresCollected: 0, riskyGrabs: 0,
  waveCoresLeft: GAME.coreTarget, best: 0,
  deathCause: '', deathTimer: 0, bannerTimer: 0, bannerTitle: '',
  time: 0, flashRed: 0,
};
let ship = makeShip();
let enemies = [];
let cores = [];
let particles = [];
let floats = []; // floating score popups {x,y,text,life,color}
let nextLifeAt = GAME.extraLifeEvery;

function resetGame() {
  state.score = 0; state.lives = GAME.startLives; state.wave = 1;
  state.combo = 1; state.comboTimer = 0; state.coresCollected = 0; state.riskyGrabs = 0;
  state.waveCoresLeft = GAME.coreTarget; state.deathCause = '';
  nextLifeAt = GAME.extraLifeEvery;
  ship = makeShip();
  enemies = spawnWaveEnemies(1);
  cores = [];
  for (let i = 0; i < 3; i++) spawnCore(cores, enemies, Math.random);
  particles = []; floats = [];
  state.bannerTitle = waveTitle(1);
  state.bannerTimer = 2.2;
  state.screen = 'playing';
  sound.unlock();
  sound.startMusic();
}

function startWave(n) {
  state.wave = n;
  state.waveCoresLeft = GAME.coreTarget;
  enemies = spawnWaveEnemies(n);
  cores = [];
  for (let i = 0; i < 3; i++) spawnCore(cores, enemies, Math.random);
  state.bannerTitle = waveTitle(n);
  state.bannerTimer = 2.2;
  sound.waveClear();
}

function addFloat(x, y, text, color) {
  floats.push({ x, y, text, life: 1.1, color: color || '#ffffff' });
}

function collectCore(core) {
  const nearest = enemies.reduce((m, e) => Math.min(m, Math.hypot(e.x - core.x, e.y - core.y)), Infinity);
  const risky = nearest < CORE.riskRadius;
  if (risky) {
    state.combo = Math.min(GAME.comboCap, state.combo + GAME.comboStep);
    state.riskyGrabs++;
  }
  state.comboTimer = GAME.comboWindow;
  const value = Math.round((risky ? CORE.riskValue : CORE.baseValue) * state.combo);
  state.score += value;
  state.coresCollected++;
  state.waveCoresLeft--;
  addFloat(core.x, core.y - 14, '+' + value + (risky ? ' RISKY!' : ''), risky ? '#ffd14d' : '#39e6a3');
  particles.push(...makeBurst(core.x, core.y, risky ? '#ffd14d' : '#39e6a3', risky ? 22 : 12, 180));
  sound.pickup(risky);
  if (state.score >= nextLifeAt && state.lives < GAME.maxLives) {
    state.lives++;
    nextLifeAt += GAME.extraLifeEvery;
    addFloat(ship.x, ship.y - 26, '+1 LIFE', '#ff4d6d');
  }
  if (state.waveCoresLeft <= 0) {
    state.score += GAME.waveClearBonus;
    addFloat(ARENA.width / 2, 150, 'WAVE CLEAR +' + GAME.waveClearBonus, '#ffd14d');
    startWave(state.wave + 1);
  }
}

function killShip(killerKind) {
  const names = {
    drifter: 'SLICED BY A DRIFTER SHARD',
    spinner: 'CAUGHT BY A SPINNER SHARD',
    charger: 'RAMMED BY A CHARGER SHARD',
    seeker: 'HUNTED DOWN BY A SEEKER SHARD',
  };
  state.deathCause = names[killerKind] || 'LOST IN THE EMBER FIELD';
  state.lives--;
  state.combo = 1; state.comboTimer = 0;
  state.flashRed = 0.35;
  particles.push(...makeBurst(ship.x, ship.y, '#ff4d6d', 34, 260));
  sound.hit();
  if (state.lives <= 0) {
    state.screen = 'over';
    state.deathTimer = 0;
    if (state.score > state.best) state.best = state.score;
    sound.gameOver();
  } else {
    ship = makeShip();
    ship.invuln = SHIP.invulnTime;
  }
}

function update(dt) {
  state.time += dt;
  state.flashRed = Math.max(0, state.flashRed - dt);
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  particles = particles.filter((p) => p.life > 0);
  for (const f of floats) { f.y -= 34 * dt; f.life -= dt; }
  floats = floats.filter((f) => f.life > 0);
  if (state.screen !== 'playing') return;
  const dashed = moveShip(ship, input, dt);
  if (dashed) { sound.dash(); particles.push(...makeBurst(ship.x, ship.y, '#ffb02e', 8, 120)); }
  moveEnemies(enemies, ship, dt, state.time);
  for (const c of cores) c.born += dt;
  // cores: collect on touch
  for (let i = cores.length - 1; i >= 0; i--) {
    const c = cores[i];
    if (Math.hypot(c.x - ship.x, c.y - ship.y) < c.radius + ship.radius + 4) {
      cores.splice(i, 1);
      collectCore(c);
      spawnCore(cores, enemies, Math.random);
    }
  }
  // enemies: a touch costs a life (unless dashing or invulnerable)
  if (ship.invuln <= 0 && ship.dashTime <= 0) {
    for (const e of enemies) {
      if (Math.hypot(e.x - ship.x, e.y - ship.y) < e.radius + ship.radius - 3) {
        killShip(e.kind);
        break;
      }
    }
  } else if (ship.dashTime > 0) {
    // dashing through a shard shatters it — small points, big relief
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (Math.hypot(e.x - ship.x, e.y - ship.y) < e.radius + ship.radius + 6) {
        enemies.splice(i, 1);
        state.score += 25;
        addFloat(e.x, e.y - 12, '+25 SHATTER', '#b46bff');
        particles.push(...makeBurst(e.x, e.y, '#b46bff', 16, 200));
      }
    }
  }
}

function drawBackground() {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // starfield grid dots
  ctx.fillStyle = 'rgba(143,143,176,0.25)';
  for (let x = 24; x < ARENA.width; x += 48) {
    for (let y = 78; y < ARENA.height; y += 48) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // arena border glow
  ctx.strokeStyle = 'rgba(255,122,26,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 58, ARENA.width - 12, ARENA.height - 64);
}

function draw() {
  drawBackground();
  for (const c of cores) drawCore(ctx, c, state.time);
  for (const e of enemies) drawEnemy(ctx, e, state.time);
  if (state.screen === 'playing' || state.screen === 'paused') drawShip(ctx, ship, state.time);
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, {
    score: state.score, lives: state.lives, wave: state.wave,
    combo: state.combo, comboTimer: state.comboTimer,
    dashReady: ship.dashCooldown <= 0,
  });
  if (state.bannerTimer > 0 && state.screen === 'playing') {
    drawWaveBanner(ctx, state.bannerTitle, state.wave, Math.min(1, state.bannerTimer));
  }
  if (state.screen === 'title') drawTitle(ctx, state.time, state.best);
  if (state.screen === 'over') drawGameOver(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx);
  if (state.flashRed > 0) {
    ctx.fillStyle = 'rgba(255,45,80,' + (state.flashRed * 0.9) + ')';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
}

// --- deterministic screenshot states (?shot=start|play|over) ----------------
function stageShot(kind) {
  resetGame();
  if (kind === 'start') {
    state.screen = 'title';
    state.best = 1840;
    enemies = spawnWaveEnemies(1);
    cores = [];
    spawnCore(cores, enemies, Math.random); spawnCore(cores, enemies, Math.random);
    return;
  }
  if (kind === 'play') {
    // a busy mid-play moment: wave 3, score ticking, combo hot, shards closing in
    state.screen = 'playing';
    state.wave = 3;
    state.score = 1250;
    state.combo = 2.5;
    state.comboTimer = GAME.comboWindow * 0.7;
    state.lives = 3;
    state.coresCollected = 11;
    state.riskyGrabs = 4;
    enemies = spawnWaveEnemies(3);
    enemies.push({ kind: 'charger', x: ship.x + 150, y: ship.y - 60, radius: 17, baseSpeed: 60, angle: Math.PI, orbit: 0, state: 'aim', stateTime: 0.3, vx: 0, vy: 0, flash: 0 });
    enemies.push({ kind: 'seeker', x: ship.x - 190, y: ship.y + 80, radius: 12, baseSpeed: 135, angle: 0, orbit: 0, state: 'hunt', stateTime: 0, vx: 0, vy: 0, flash: 0 });
    cores = [];
    for (let i = 0; i < 4; i++) spawnCore(cores, enemies, Math.random);
    cores.push({ x: ship.x + 92, y: ship.y + 40, radius: CORE.radius, pulse: 0, born: 0 }); // a risky grab waiting
    ship.invuln = 5; // staged moment: the ship cannot die before the screenshot lands
    particles.push(...makeBurst(ship.x - 60, ship.y - 40, '#39e6a3', 14, 160));
    addFloat(ship.x + 40, ship.y - 40, '+150 RISKY!', '#ffd14d');
    state.bannerTimer = 0;
    return;
  }
  if (kind === 'over') {
    state.screen = 'over';
    state.score = 1840;
    state.best = 1840;
    state.wave = 4;
    state.lives = 0;
    state.coresCollected = 23;
    state.riskyGrabs = 7;
    state.deathCause = 'RAMMED BY A CHARGER SHARD';
    enemies = spawnWaveEnemies(2);
    return;
  }
}

// --- main loop -------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.wasPressed('m')) sound.toggleMute();
  if (state.screen === 'title') {
    if (input.wasPressed('enter') || input.clicked) resetGame();
  } else if (state.screen === 'playing') {
    if (input.wasPressed('p')) state.screen = 'paused';
    else if (input.wasPressed('r')) resetGame();
    else update(dt);
  } else if (state.screen === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('enter')) state.screen = 'playing';
  } else if (state.screen === 'over') {
    if (input.wasPressed('r') || input.wasPressed('enter') || input.clicked) resetGame();
    update(dt);
  }
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// expose a tiny probe handle for automated play-testing
window.__emberDrift = {
  state: () => ({ screen: state.screen, score: state.score, lives: state.lives, wave: state.wave, cores: cores.length, enemies: enemies.length, shipX: Math.round(ship.x), shipY: Math.round(ship.y), combo: state.combo, core0: cores[0] ? { x: Math.round(cores[0].x), y: Math.round(cores[0].y) } : null }),
  start: () => resetGame(),
};

if (shot) stageShot(shot);
requestAnimationFrame(frame);
