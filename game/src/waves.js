// EMBER DRIFT — wave patterns. Each wave is a readable recipe: what spawns, where, how fast.
import { ENEMY } from './config.js';

// A wave recipe: list of [kind, count, spawnStyle] plus a speed scale for the whole wave.
export function waveRecipe(wave) {
  const scale = 1 + (wave - 1) * 0.09;
  const table = [
    [['drifter', 4, 'ring']],
    [['drifter', 5, 'ring'], ['spinner', 2, 'corners']],
    [['drifter', 5, 'ring'], ['spinner', 3, 'corners'], ['charger', 1, 'edges']],
    [['spinner', 4, 'corners'], ['charger', 2, 'edges'], ['drifter', 4, 'ring']],
    [['charger', 3, 'edges'], ['seeker', 2, 'corners'], ['spinner', 3, 'corners']],
    [['seeker', 4, 'corners'], ['charger', 3, 'edges'], ['drifter', 6, 'ring'], ['spinner', 3, 'corners']],
  ];
  const picked = table[Math.min(wave - 1, table.length - 1)];
  // Past wave 6 the swarm keeps growing: +1 drifter and +1 spinner per extra wave.
  const extra = wave > 6 ? [['drifter', wave - 6, 'ring'], ['spinner', wave - 6, 'corners']] : [];
  return { groups: [...picked, ...extra], speedScale: Math.min(scale, 2.1) };
}

export function waveTitle(wave) {
  const names = ['FIRST SPARKS', 'SHARD RING', 'CROSSFIRE', 'THE SWARM', 'HOT PURSUIT', 'EMBER STORM'];
  return names[Math.min(wave - 1, names.length - 1)] || 'EMBER STORM';
}

// Where one enemy enters the arena for a given spawn style.
export function spawnPoint(style, i, total, w, h) {
  const m = 30;
  if (style === 'corners') {
    const corners = [[m, m], [w - m, m], [m, h - m], [w - m, h - m]];
    return corners[i % 4];
  }
  if (style === 'edges') {
    return i % 2 === 0 ? [m + Math.random() * (w - 2 * m), m] : [m + Math.random() * (w - 2 * m), h - m];
  }
  // ring: evenly spaced around the arena edge
  const angle = (i / Math.max(1, total)) * Math.PI * 2;
  return [w / 2 + Math.cos(angle) * (w / 2 - 40), h / 2 + Math.sin(angle) * (h / 2 - 40)];
}

export function enemyKindStats(kind) { return ENEMY[kind] || ENEMY.drifter; }
