import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import type { WorldEventBus } from "@/shared/world-events";
import type { SseConnectionRegistry } from "@/shared/sse-connections.js";
import { env } from "@/config/env.js";
import { createAdminAuthModule } from "@/modules/admin/auth/admin-auth.module.js";
import { createAdminLiveModule } from "@/modules/admin/live/admin-live.module.js";
import { bridgeWorldEventsToAdminLive } from "@/modules/admin/live/bridge-world-events.js";
import { createAdminEventsModule } from "@/modules/admin/events/admin-events.module.js";
import { createAdminEventPrizesModule } from "@/modules/admin/event-prizes/admin-event-prizes.module.js";
import { createAdminPrizeAwardsModule } from "@/modules/admin/prize-awards/admin-prizeAwards.module.js";
import { createAdminParticipantsModule } from "@/modules/admin/participants/admin-participants.module.js";
import { createAdminSessionsModule } from "@/modules/admin/sessions/admin-sessions.module.js";
import { createAdminScoreTransactionsModule } from "@/modules/admin/score-transactions/admin-scoreTransactions.module.js";
import { createAdminArtifactClaimsModule } from "@/modules/admin/artifact-claims/admin-artifactClaims.module.js";
import { createAdminBossEncountersModule } from "@/modules/admin/boss-encounters/admin-bossEncounters.module.js";
import { createAdminItemDefinitionsModule } from "@/modules/admin/item-definitions/admin-itemDefinitions.module.js";
import { createAdminItemSpawnsModule } from "@/modules/admin/item-spawns/admin-item-spawns.module.js";
import { createAdminBossesModule } from "@/modules/admin/bosses/admin-bosses.module.js";

export type AdminRoutesDeps = {
  db: DbClient;
  worldEvents: WorldEventBus;
  sseConnections: SseConnectionRegistry;
};





export const createAdminRoutes = ({
  db,
  worldEvents,
  sseConnections,
}: AdminRoutesDeps) => {
  const router = Router();

  const adminLiveModule = createAdminLiveModule({ db, sseConnections });
  bridgeWorldEventsToAdminLive({
    worldEvents,
    adminLiveBus: adminLiveModule.bus,
  });

  const adminAuthModule = createAdminAuthModule({
    adminPassword: env.ADMIN_PASSWORD,
    cookieSecret: env.COOKIE_SECRET,
    isProduction: env.NODE_ENV === "production",
  });
  const adminEventsModule = createAdminEventsModule({ db, worldEvents });
  const adminEventPrizesModule = createAdminEventPrizesModule({ db });
  const adminPrizeAwardsModule = createAdminPrizeAwardsModule({ db });
  const adminParticipantsModule = createAdminParticipantsModule({ db });
  const adminSessionsModule = createAdminSessionsModule({ db, worldEvents });
  const adminScoreTransactionsModule = createAdminScoreTransactionsModule({ db });
  const adminArtifactClaimsModule = createAdminArtifactClaimsModule({ db });
  const adminBossEncountersModule = createAdminBossEncountersModule({ db });
  const adminItemDefinitionsModule = createAdminItemDefinitionsModule({ db });
  const adminItemSpawnsModule = createAdminItemSpawnsModule({ db });
  const adminBossesModule = createAdminBossesModule({ db });

  const requireAdmin = adminAuthModule.requireAdmin.auth;

  router.use("/auth", adminAuthModule.router);
  router.use("/events", requireAdmin, adminEventsModule.router);
  router.use("/events/:eventId/live", requireAdmin, adminLiveModule.router);
  router.use("/event-prizes", requireAdmin, adminEventPrizesModule.router);
  router.use("/prize-awards", requireAdmin, adminPrizeAwardsModule.router);
  router.use("/participants", requireAdmin, adminParticipantsModule.router);
  router.use("/sessions", requireAdmin, adminSessionsModule.router);
  router.use(
    "/score-transactions",
    requireAdmin,
    adminScoreTransactionsModule.router,
  );
  router.use(
    "/artifact-claims",
    requireAdmin,
    adminArtifactClaimsModule.router,
  );
  router.use(
    "/boss-encounters",
    requireAdmin,
    adminBossEncountersModule.router,
  );
  router.use(
    "/item-definitions",
    requireAdmin,
    adminItemDefinitionsModule.router,
  );
  router.use("/item-spawns", requireAdmin, adminItemSpawnsModule.router);
  router.use("/bosses", requireAdmin, adminBossesModule.router);

  return { router };
};
