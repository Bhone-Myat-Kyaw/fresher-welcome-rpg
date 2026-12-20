import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminBossEncountersRepository } from "./admin-bossEncounters.repository.js";
import { createAdminBossEncountersService } from "./admin-bossEncounters.service.js";
import { createAdminBossEncountersController } from "./admin-bossEncounters.controller.js";
import { listAdminBossEncountersQuerySchema } from "./admin-bossEncounters.schema.js";

export const createAdminBossEncountersModule = ({
  db,
}: {
  db: DbClient;
}) => {
  const repo = createAdminBossEncountersRepository({ db });
  const service = createAdminBossEncountersService({ repo });
  const controller = createAdminBossEncountersController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminBossEncountersQuerySchema }),
    controller.list,
  );

  return { router, service };
};
