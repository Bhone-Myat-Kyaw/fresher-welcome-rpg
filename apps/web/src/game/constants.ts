export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const GROUND_Y = 470;

export const PLAYER_CONFIG = {
  maxHp: 100,
  speed: 280,
  jumpVelocity: 640,
  gravity: 1500,
  dashSpeed: 660,
  dashDuration: 190,
  dashCooldown: 850,
  slashDamage: 14,
  arcSlashDamage: 8,
  attackCooldown: 320,
  arcSlashCooldown: 430,
  invulnerableMs: 1000,
  contactDamage: 6,


  powerMax: 100,
  powerDamage: [12, 12, 32],
  powerHitDelays: [120, 340, 520],
  powerDuration: 750,
  powerInvuln: 850,
  powerLunge: 60,
  powerRange: 185,
  powerVerticalTolerance: 92,
  powerGain: {
    slash: 9,
    arcSlash: 5,
    damage: 6,
    perfectDodge: 15,
  },
};

export const BOSS_CONFIG = {
  maxHp: 240,
  phaseTwoHp: 160,
  phaseThreeHp: 80,
  contactDamage: 6,
  dashDamage: 18,
  slashDamage: 16,
  waveDamage: 12,
  orbDamage: 10,
};

export const PLAYER_START = { x: 220, y: GROUND_Y - 80 };
export const BOSS_START = { x: 740, y: GROUND_Y - 96 };

export const DEPTH = {
  background: 0,
  backProp: 1,
  floor: 2,
  torch: 3,
  entities: 10,
  projectiles: 12,
  effects: 20,
  text: 30,
  announcement: 40,
};
