import type Phaser from "phaser";

type PlayerAnimation = readonly [
  key: string,
  texture: string,
  frameRate: number,
  repeat: number,
];

type BossAnimation = readonly [
  key: string,
  start: number,
  end: number,
  frameRate: number,
  repeat: number,
];

const PLAYER_ANIMS: readonly PlayerAnimation[] = [
  ["idle", "player-idle", 8, -1],
  ["run", "player-run", 14, -1],
  ["jump", "player-jump", 10, 0],
  ["fall", "player-fall", 8, 0],
  ["slash", "player-attack", 22, 0],
  ["cast", "player-attack2", 16, 0],
  ["power", "player-power", 14, 0],
  ["hit", "player-hit", 10, 0],
  ["roll", "player-roll", 18, 0],
  ["death", "player-death", 10, 0],
];



const BOSS_ANIMS: readonly BossAnimation[] = [
  ["idle", 0, 8, 8, -1],
  ["run", 23, 28, 12, -1],
  ["attack", 46, 57, 16, 0],
  ["hurt", 69, 73, 12, 0],
  ["death", 92, 114, 12, 0],
];

export function createAnimations(scene: Phaser.Scene): void {
  for (const [key, texture, frameRate, repeat] of PLAYER_ANIMS) {
    if (scene.anims.exists(`player-${key}`)) continue;

    scene.anims.create({
      key: `player-${key}`,
      frames: scene.anims.generateFrameNumbers(texture),
      frameRate,
      repeat,
    });
  }

  for (const [key, start, end, frameRate, repeat] of BOSS_ANIMS) {
    if (scene.anims.exists(`boss-${key}`)) continue;

    scene.anims.create({
      key: `boss-${key}`,
      frames: scene.anims.generateFrameNumbers("boss", { start, end }),
      frameRate,
      repeat,
    });
  }
}
