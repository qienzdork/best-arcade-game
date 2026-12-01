// EMBER DRIFT — HUD and screens: score on top, lives in a corner, wave number, game over.
import { ARENA, COLORS, GAME } from './config.js';

function hearts(ctx, lives, x, y) {
  for (let i = 0; i < GAME.maxLives; i++) {
    const cx = x + i * 26;
    ctx.save();
    ctx.translate(cx, y);
    ctx.fillStyle = i < lives ? '#ff4d6d' : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-9, -3, -5, -10, 0, -4);
    ctx.bezierCurveTo(5, -10, 9, -3, 0, 6);
    ctx.fill();
    ctx.restore();
  }
}

export function drawHud(ctx, state) {
  const { score, lives, wave, combo, comboTimer, dashReady } = state;
  ctx.save();
  // top bar
  ctx.fillStyle = 'rgba(7,6,15,0.72)';
  ctx.fillRect(0, 0, ARENA.width, 52);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(0, 52, ARENA.width, 2);
  // lives, top-left corner
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 16, 20);
  hearts(ctx, lives, 22, 36);
  // score, top centre
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('SCORE', ARENA.width / 2, 20);
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(String(score).padStart(6, '0'), ARENA.width / 2, 46);
  // wave, top-right corner
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('WAVE', ARENA.width - 16, 20);
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(String(wave), ARENA.width - 16, 46);
  // combo meter under the score
  if (combo > 1) {
    const w = 130 * (comboTimer / GAME.comboWindow);
    ctx.fillStyle = 'rgba(255,209,77,0.25)';
    ctx.fillRect(ARENA.width / 2 - 65, 58, 130, 6);
    ctx.fillStyle = '#ffd14d';
    ctx.fillRect(ARENA.width / 2 - 65, 58, Math.max(0, w), 6);
    ctx.fillStyle = '#ffd14d';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMBO x' + combo.toFixed(1), ARENA.width / 2, 80);
  }
  // dash readiness, bottom-left
  ctx.textAlign = 'left';
  ctx.fillStyle = dashReady ? '#39e6a3' : COLORS.dim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText(dashReady ? 'DASH READY — SPACE / CLICK' : 'DASH CHARGING…', 14, ARENA.height - 12);
  ctx.restore();
}

export function drawTitle(ctx, time, best) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a1a';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.shadowColor = '#ff7a1a'; ctx.shadowBlur = 30;
  ctx.fillText('EMBER DRIFT', ARENA.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('Grab the cores. Dodge the shards.', ARENA.width / 2, 232);
  ctx.fillStyle = '#39e6a3';
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('A core grabbed beside a shard pays TRIPLE — play dangerously, score big.', ARENA.width / 2, 262);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS or MOUSE to fly  ·  SPACE / CLICK to dash through danger', ARENA.width / 2, 300);
  ctx.fillText('Clear every wave of cores to summon the next, harder wave.', ARENA.width / 2, 324);
  const blink = Math.floor(time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd14d';
    ctx.font = 'bold 24px Verdana, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO START', ARENA.width / 2, 392);
  }
  if (best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillText('BEST SCORE: ' + best, ARENA.width / 2, 436);
  }
  ctx.restore();
}

export function drawWaveBanner(ctx, title, wave, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd14d';
  ctx.font = 'bold 40px Verdana, sans-serif';
  ctx.shadowColor = '#ffd14d'; ctx.shadowBlur = 24;
  ctx.fillText('WAVE ' + wave, ARENA.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(title, ARENA.width / 2, 288);
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  const { score, wave, best, deathCause, coresCollected, riskyGrabs } = state;
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,15,0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d6d';
  ctx.font = 'bold 56px Verdana, sans-serif';
  ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', ARENA.width / 2, 180);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillText(deathCause, ARENA.width / 2, 220);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 272);
  ctx.fillStyle = '#ffd14d';
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.fillText(String(score), ARENA.width / 2, 330);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('WAVE ' + wave + '  ·  ' + coresCollected + ' cores  ·  ' + riskyGrabs + ' risky grabs', ARENA.width / 2, 368);
  if (score >= best && score > 0) {
    ctx.fillStyle = '#39e6a3';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', ARENA.width / 2, 402);
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillText('BEST: ' + best, ARENA.width / 2, 402);
  }
  ctx.fillStyle = '#ffd14d';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', ARENA.width / 2, 462);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,15,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 40px Verdana, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, 300);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('Press P to resume', ARENA.width / 2, 336);
  ctx.restore();
}
