import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import type { WorldEventBus } from "@/shared/world-events.js";
import { createProgressionRepository } from "@/modules/player/progression/progression.repository.js";
import { createProgressionService } from "@/modules/player/progression/progression.service.js";
import { createProgressionController } from "@/modules/player/progression/progression.controller.js";
import {
  collectItemBodySchema,
  sessionIdParamsSchema,
} from "@/modules/player/progression/progression.schema.js";

export type ProgressionModuleDeps = {
  db: DbClient;
  worldEvents?: WorldEventBus | undefined;
};

export const createProgressionModule = ({
  db,
  worldEvents,
}: ProgressionModuleDeps) => {
  const repo = createProgressionRepository({ db });
  const service = createProgressionService({ repo, worldEvents });
  const controller = createProgressionController({ service });

  const router = Router();

  router.get(
    "/:sessionId",
    validateRequest({ params: sessionIdParamsSchema }),
    controller.getState,
  );
  router.post(
    "/collect",
    validateRequest({ body: collectItemBodySchema }),
    controller.collect,
  );

  return {
    router,
    service,
  };
};
