import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import type { WorldEventBus } from "@/shared/world-events";
import { createSessionModule } from "@/modules/player/sessions/session.module.js";
import { createProgressionModule } from "@/modules/player/progression/progression.module.js";
import { createArtifactModule } from "@/modules/player/artifacts/artifact.module.js";
import { createBossModule } from "@/modules/player/boss/boss.module.js";
import { createSpawnsModule } from "@/modules/player/spawns/spawns.module.js";
import { createWorldEventsModule } from "@/modules/player/world-events/world-event.module.js";
import { createLeaderboardModule } from "@/modules/player/leaderboard/leaderboard.module.js";
import type { SseConnectionRegistry } from "@/shared/sse-connections.js";

export type PlayerRoutesDeps = {
  db: DbClient;
  worldEvents: WorldEventBus;
  sseConnections: SseConnectionRegistry;
};





export const createPlayerRoutes = ({
  db,
  worldEvents,
  sseConnections,
}: PlayerRoutesDeps) => {
  const router = Router();

  const sessionModule = createSessionModule({ db, worldEvents });
  const progressionModule = createProgressionModule({ db, worldEvents });
  const artifactModule = createArtifactModule({ db, worldEvents });
  const bossModule = createBossModule({ db, worldEvents });
  const spawnsModule = createSpawnsModule({ db });
  const worldEventsModule = createWorldEventsModule({
    worldEvents,
    sseConnections,
  });
  const leaderboardModule = createLeaderboardModule({ db });

  router.use("/sessions", sessionModule.router);
  router.use("/progression", progressionModule.router);
  router.use("/artifacts", artifactModule.router);
  router.use("/boss-encounters", bossModule.router);
  router.use("/spawns", spawnsModule.router);
  router.use("/world-events", worldEventsModule.router);
  router.use("/leaderboard", leaderboardModule.router);

  return {
    router,
    sessionService: sessionModule.service,
  };
};
