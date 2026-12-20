import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminSessionsRepository } from "./admin-sessions.repository.js";
import { createAdminSessionsService } from "./admin-sessions.service.js";
import { createAdminSessionsController } from "./admin-sessions.controller.js";
import {
  listAdminSessionsQuerySchema,
  sessionIdParamsSchema,
} from "./admin-sessions.schema.js";
import { WorldEventBus } from "@/shared/world-events.js";

export const createAdminSessionsModule = ({
  db,
  worldEvents,
}: {
  db: DbClient;
  worldEvents?: WorldEventBus;
}) => {
  const repo = createAdminSessionsRepository({ db });
  const service = createAdminSessionsService({ repo, worldEvents });
  const controller = createAdminSessionsController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminSessionsQuerySchema }),
    controller.list,
  );
  router.delete(
    "/:id",
    validateRequest({ params: sessionIdParamsSchema }),
    controller.forceEnd,
  );

  return { router, service };
};
