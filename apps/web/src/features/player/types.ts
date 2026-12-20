import type { ProgressionResponse } from "@/shared/api/endpoints";
import type { BossGateConfig, MapSpawnInput } from "@/game/bridge/gameBridge";

export interface ActiveEncounter {
  id: string;
  bossId: string;
  bossName: string;
  attemptNumber: number;
}

export type EncounterStatus = "IN_PROGRESS" | "WON" | "QUIT";

export type BootPhase =
  | "CHECKING_SESSION"
  | "NEEDS_JOIN"
  | "LOADING_WORLD"
  | "READY";

export type PlayerView = "world" | "boss";

export interface WorldBootstrapData {
  progression: ProgressionResponse;
  mapSpawns: MapSpawnInput[];
  bossGate: BossGateConfig | undefined;
}
