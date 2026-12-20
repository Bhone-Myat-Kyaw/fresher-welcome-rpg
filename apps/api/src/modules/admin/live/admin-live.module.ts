import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminLiveBus, type AdminLiveBus } from "./admin-live.bus.js";
import { createAdminLiveRepository } from "./admin-live.repository.js";
import { createAdminLiveController } from "./admin-live.controller.js";
import { adminLiveParamsSchema } from "./admin-live.schema.js";
import {
  createSseConnectionRegistry,
  type SseConnectionRegistry,
} from "@/shared/sse-connections.js";

export type AdminLiveModuleDeps = {
  db: DbClient;
  bus?: AdminLiveBus;
  sseConnections?: SseConnectionRegistry | undefined;
};

export const createAdminLiveModule = ({
  db,
  bus = createAdminLiveBus(),
  sseConnections = createSseConnectionRegistry(),
}: AdminLiveModuleDeps) => {
  const repo = createAdminLiveRepository({ db });
  const controller = createAdminLiveController({ repo, bus, sseConnections });

  const router = Router({ mergeParams: true });

  router.get(
    "/",
    validateRequest({ params: adminLiveParamsSchema }),
    controller.stream,
  );

  return {
    router,
    bus,
  };
};
