import { Router } from "express";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminBossesRepository } from "./admin-bosses.repository.js";
import { createAdminBossesService } from "./admin-bosses.service.js";
import { createAdminBossesController } from "./admin-bosses.controller.js";
import {
  bossIdParamsSchema,
  createAdminBossBodySchema,
  listAdminBossesQuerySchema,
  updateAdminBossBodySchema,
} from "./admin-bosses.schema.js";
import type { DbClient } from "@/db/prisma.js";

export const createAdminBossesModule = ({ db }: { db: DbClient }) => {
  const repo = createAdminBossesRepository({ db });
  const service = createAdminBossesService({ repo });
  const controller = createAdminBossesController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminBossesQuerySchema }),
    controller.list,
  );
  router.post(
    "/",
    validateRequest({ body: createAdminBossBodySchema }),
    controller.create,
  );
  router.patch(
    "/:id",
    validateRequest({
      params: bossIdParamsSchema,
      body: updateAdminBossBodySchema,
    }),
    controller.update,
  );
  router.delete(
    "/:id",
    validateRequest({ params: bossIdParamsSchema }),
    controller.remove,
  );

  return { router };
};
