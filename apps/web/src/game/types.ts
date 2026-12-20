import type Phaser from "phaser";

export type Screen = "title" | "story" | "playing" | "paused" | "victory" | "defeat";

export type FightResult = "victory" | "defeat";

export type TouchActionId = "jump" | "slash" | "arcSlash" | "dash" | "power";

export type MoveDirection = "left" | "right";

export type BossAttackType = "slash" | "shockwave" | "dash" | "orbs";

export type BossState =
  | "IDLE"
  | "CHASE"
  | "WINDUP"
  | "STRIKE"
  | "RECOVER"
  | "DEAD";

export interface HudState {
  playerHp: number;
  playerMaxHp: number;
  bossHp: number;
  bossMaxHp: number;
  phase: number;
  score: number;
  combo: number;
  maxCombo: number;
  timeMs: number;
  power: number;
  maxPower: number;
  powerReady: boolean;
  powerDenied: number;
  muted: boolean;
}






export interface GameOverPayload {
  result: FightResult;
  score: number;
  maxCombo: number;
  timeMs: number;
}

export interface BossFightCallbacks {
  onVictory?: (payload: GameOverPayload) => void;
  onDefeat?: (payload: GameOverPayload) => void;
  onExit?: () => void;
  onAttempt?: (payload: GameOverPayload) => void;
}





export interface GameBridge extends Phaser.Events.EventEmitter {
  sceneReady?: boolean;
}

export interface TouchMovePayload {
  dir?: MoveDirection;
  down?: boolean;
}
