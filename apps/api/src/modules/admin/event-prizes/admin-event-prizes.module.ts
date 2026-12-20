import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminEventPrizesRepository } from "./admin-event-prizes.repository.js";
import { createAdminEventPrizesService } from "./admin-event-prizes.service.js";
import { createAdminEventPrizesController } from "./admin-event-prizes.controller.js";
import {
  createAdminEventPrizeBodySchema,
  eventPrizeIdParamsSchema,
  listAdminEventPrizesQuerySchema,
  updateAdminEventPrizeBodySchema,
} from "./admin-event-prizes.schema.js";

export type AdminEventPrizesModuleDeps = {
  db: DbClient;
};

export const createAdminEventPrizesModule = ({
  db,
}: AdminEventPrizesModuleDeps) => {
  const repo = createAdminEventPrizesRepository({ db });
  const service = createAdminEventPrizesService({ repo });
  const controller = createAdminEventPrizesController({ service });

  const router = Router();

  router.get(
    "/",
    validateRequest({ query: listAdminEventPrizesQuerySchema }),
    controller.list,
  );
  router.post(
    "/",
    validateRequest({ body: createAdminEventPrizeBodySchema }),
    controller.create,
  );
  router.patch(
    "/:id",
    validateRequest({
      params: eventPrizeIdParamsSchema,
      body: updateAdminEventPrizeBodySchema,
    }),
    controller.update,
  );
  router.delete(
    "/:id",
    validateRequest({ params: eventPrizeIdParamsSchema }),
    controller.remove,
  );

  return {
    router,
    service,
  };
};
