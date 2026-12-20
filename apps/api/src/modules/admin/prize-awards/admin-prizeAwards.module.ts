import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminPrizeAwardsRepository } from "./admin-prizeAwards.repository.js";
import { createAdminPrizeAwardsService } from "./admin-prizeAwards.service.js";
import { createAdminPrizeAwardsController } from "./admin-prizeAwards.controller.js";
import {
  listAdminPrizeAwardsQuerySchema,
  prizeAwardIdParamsSchema,
  updateAdminPrizeAwardBodySchema,
} from "./admin-prizeAwards.schema.js";

export type AdminPrizeAwardsModuleDeps = {
  db: DbClient;
};

export const createAdminPrizeAwardsModule = ({
  db,
}: AdminPrizeAwardsModuleDeps) => {
  const repo = createAdminPrizeAwardsRepository({ db });
  const service = createAdminPrizeAwardsService({ repo });
  const controller = createAdminPrizeAwardsController({ service });

  const router = Router();

  router.get(
    "/",
    validateRequest({ query: listAdminPrizeAwardsQuerySchema }),
    controller.list,
  );
  router.patch(
    "/:id",
    validateRequest({
      params: prizeAwardIdParamsSchema,
      body: updateAdminPrizeAwardBodySchema,
    }),
    controller.update,
  );

  return {
    router,
    service,
  };
};
