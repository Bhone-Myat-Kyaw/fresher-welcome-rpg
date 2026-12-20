import { requireBossGatePosition, requireEventId } from "@/shared/env";

export const EVENT_ID = requireEventId();

export const INITIAL_MAP_KEY = "beginning-fields";
export const STORAGE_KEY = "campus_rpg_credentials";
export const BOSS_SCENE_KEY = "BossRoomScene";

export const WORLD_SPAWN = { x: 320, y: 240 };
export const BOSS_GATE_POSITION = requireBossGatePosition();
export const DEFAULT_HEARTBEAT_INTERVAL_MS = 20_000;
