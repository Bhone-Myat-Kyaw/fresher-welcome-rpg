import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminEventsRepository } from "./admin-events.repository.js";
import { createAdminEventsService } from "./admin-events.service.js";
import { createAdminEventsController } from "./admin-events.controller.js";
import {
  createAdminEventBodySchema,
  eventIdParamsSchema,
  listAdminEventsQuerySchema,
  transitionEventStatusBodySchema,
  updateAdminEventBodySchema,
} from "./admin-events.schema.js";
import { WorldEventBus } from "@/shared/world-events.js";

export type AdminEventsModuleDeps = {
  db: DbClient;
  worldEvents?: WorldEventBus | undefined;
};

export const createAdminEventsModule = ({
  db,
  worldEvents,
}: AdminEventsModuleDeps) => {
  const repo = createAdminEventsRepository({ db });
  const service = createAdminEventsService({ repo, worldEvents });
  const controller = createAdminEventsController({ service });

  const router = Router();

  router.get(
    "/",
    validateRequest({ query: listAdminEventsQuerySchema }),
    controller.list,
  );
  router.get(
    "/:id",
    validateRequest({ params: eventIdParamsSchema }),
    controller.getById,
  );
  router.post(
    "/",
    validateRequest({ body: createAdminEventBodySchema }),
    controller.create,
  );
  router.patch(
    "/:id",
    validateRequest({
      params: eventIdParamsSchema,
      body: updateAdminEventBodySchema,
    }),
    controller.update,
  );
  router.patch(
    "/:id/status",
    validateRequest({
      params: eventIdParamsSchema,
      body: transitionEventStatusBodySchema,
    }),
    controller.transitionStatus,
  );
  router.post(
    "/:id/snapshot",
    validateRequest({ params: eventIdParamsSchema }),
    controller.recaptureSnapshot,
  );

  return {
    router,
    service,
  };
};
