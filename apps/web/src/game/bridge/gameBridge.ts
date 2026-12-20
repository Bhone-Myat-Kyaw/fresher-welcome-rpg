export type SpawnItemType = "NORMAL" | "ARTIFACT";

export interface MapSpawnInput {
  itemSpawnId: string;
  mapKey: string;
  x: number;
  y: number;
  itemType: SpawnItemType;
  hint: string;
  isClaimed: boolean;
}

export interface BossGateConfig {
  bossId: string;
  bossName: string;
  x: number;
  y: number;
  minimumScore: number;
}

export interface StartBossFightPayload {
  encounterId: string;
  bossId: string;
  bossName: string;
  attemptNumber: number;
}

export interface GameBridgeEvents {

  ITEM_SEARCHED: {
    itemSpawnId: string;
    itemType: SpawnItemType;
  };
  BOSS_GATE_TOUCHED: {
    bossId: string;
  };


  SPAWN_REMOVED: {
    itemSpawnId: string;
  };
  SET_INPUT_ENABLED: {
    enabled: boolean;
  };
  SCORE_UPDATED: {
    scoreTotal: number;
  };
  START_BOSS_FIGHT: StartBossFightPayload;
}

type EventKey = keyof GameBridgeEvents;
type Listener<K extends EventKey> = (payload: GameBridgeEvents[K]) => void;

export interface GameBridge {
  on<K extends EventKey>(event: K, listener: Listener<K>): () => void;
  off<K extends EventKey>(event: K, listener: Listener<K>): void;
  emit<K extends EventKey>(event: K, payload: GameBridgeEvents[K]): void;
  clear(): void;
}

export function createGameBridge(): GameBridge {
  const listeners = new Map<EventKey, Set<Listener<never>>>();

  const on = <K extends EventKey>(
    event: K,
    listener: Listener<K>,
  ): (() => void) => {
    let set = listeners.get(event);
    if (!set) {
      set = new Set();
      listeners.set(event, set);
    }
    set.add(listener);
    return () => off(event, listener);
  };

  const off = <K extends EventKey>(event: K, listener: Listener<K>): void => {
    listeners.get(event)?.delete(listener);
  };

  const emit = <K extends EventKey>(
    event: K,
    payload: GameBridgeEvents[K],
  ): void => {
    listeners.get(event)?.forEach((fn) => (fn as Listener<K>)(payload));
  };

  const clear = (): void => {
    listeners.clear();
  };

  return { on, off, emit, clear };
}
