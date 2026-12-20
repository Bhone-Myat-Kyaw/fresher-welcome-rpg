import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createBossRepository } from "./boss.repository.js";
import { createBossService } from "./boss.service.js";
import { createBossController } from "./boss.controller.js";
import {
  encounterActionBodySchema,
  encounterIdParamsSchema,
  enterBossBodySchema,
  getEventBossesParamsSchema,
  winBossBodySchema,
} from "./bosses.schema.js";
import { WorldEventBus } from "@/shared/world-events.js";

export type BossModuleDeps = {
  db: DbClient;
  worldEvents?: WorldEventBus | undefined;
};

export const createBossModule = ({ db, worldEvents }: BossModuleDeps) => {
  const repo = createBossRepository({ db });
  const service = createBossService({ repo, worldEvents });
  const controller = createBossController({ service });

  const router = Router();

  router.post(
    "/enter",
    validateRequest({ body: enterBossBodySchema }),
    controller.enter,
  );
  router.post(
    "/:encounterId/retry",
    validateRequest({
      params: encounterIdParamsSchema,
      body: encounterActionBodySchema,
    }),
    controller.retry,
  );
  router.post(
    "/:encounterId/quit",
    validateRequest({
      params: encounterIdParamsSchema,
      body: encounterActionBodySchema,
    }),
    controller.quit,
  );
  router.post(
    "/:encounterId/win",
    validateRequest({
      params: encounterIdParamsSchema,
      body: winBossBodySchema,
    }),
    controller.win,
  );
  router.get(
    "/events/:eventId",
    validateRequest({ params: getEventBossesParamsSchema }),
    controller.getEventBosses,
  );

  return {
    router,
    service,
  };
};
