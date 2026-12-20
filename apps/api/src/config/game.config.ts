export {
  CHARACTER_PRESETS,
  type CharacterPreset,
} from "@fresher/contracts";

import { env } from "./env.js";

export const SESSION_CONFIG = {


  ttlMs: env.NODE_ENV === "development" ? 15 * 60_000 : 60_000,

  heartbeatIntervalMs: 20_000,
} as const;
