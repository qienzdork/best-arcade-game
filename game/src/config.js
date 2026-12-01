// EMBER DRIFT — tuning constants. One place for every number the game balances on.
export const ARENA = { width: 960, height: 600 };
export const SHIP = {
  radius: 13,
  accel: 2400,
  maxSpeed: 330,
  friction: 0.86,
  dashSpeed: 760,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnTime: 2.0,
};
export const CORE = { radius: 9, baseValue: 50, riskRadius: 110, riskValue: 150 };
export const ENEMY = {
  drifter: { radius: 16, speed: 62, score: 0 },
  spinner: { radius: 15, speed: 95, score: 0 },
  charger: { radius: 17, speed: 55, score: 0 },
  seeker: { radius: 12, speed: 135, score: 0 },
};
export const GAME = {
  startLives: 3,
  maxLives: 5,
  coreTarget: 6,          // cores to collect before the next wave rolls in
  waveClearBonus: 250,
  comboWindow: 4.0,       // seconds before the combo meter cools off
  comboStep: 0.5,         // +0.5x per risky grab, capped
  comboCap: 4,
  extraLifeEvery: 4000,   // score points per bonus life
};
export const COLORS = {
  bg: '#0a0918',
  ember: '#ffb02e',
  emberCore: '#fff3c4',
  core: '#39e6a3',
  coreHot: '#ffe14d',
  drifter: '#ff4d6d',
  spinner: '#b46bff',
  charger: '#ff8c1a',
  seeker: '#ff2e88',
  hud: '#f5f2ff',
  dim: '#8f8fb0',
};
