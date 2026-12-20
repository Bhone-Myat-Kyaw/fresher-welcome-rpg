
import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminScoreTransactionsRepository } from "./admin-scoreTransactions.repository.js";
import { createAdminScoreTransactionsService } from "./admin-scoreTransactions.service.js";
import { createAdminScoreTransactionsController } from "./admin-scoreTransactions.controller.js";
import { listAdminScoreTransactionsQuerySchema } from "./admin-scoreTransactions.schema.js";

export const createAdminScoreTransactionsModule = ({
  db,
}: {
  db: DbClient;
}) => {
  const repo = createAdminScoreTransactionsRepository({ db });
  const service = createAdminScoreTransactionsService({ repo });
  const controller = createAdminScoreTransactionsController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminScoreTransactionsQuerySchema }),
    controller.list,
  );

  return { router, service };
};
