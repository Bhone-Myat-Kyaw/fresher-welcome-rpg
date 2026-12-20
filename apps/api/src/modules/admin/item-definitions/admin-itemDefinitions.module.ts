import { Router } from "express";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminItemDefinitionsRepository } from "./admin-itemDefinitions.repository.js";
import { createAdminItemDefinitionsService } from "./admin-itemDefinitions.service.js";
import { createAdminItemDefinitionsController } from "./admin-itemDefinitions.controller.js";
import {
  createAdminItemDefinitionBodySchema,
  itemDefinitionIdParamsSchema,
  listAdminItemDefinitionsQuerySchema,
  updateAdminItemDefinitionBodySchema,
} from "./admin-itemDefinitions.schema.js";
import type { DbClient } from "@/db/prisma.js";

export const createAdminItemDefinitionsModule = ({ db }: { db: DbClient }) => {
  const repo = createAdminItemDefinitionsRepository({ db });
  const service = createAdminItemDefinitionsService({ repo });
  const controller = createAdminItemDefinitionsController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminItemDefinitionsQuerySchema }),
    controller.list,
  );
  router.get(
    "/:id",
    validateRequest({ params: itemDefinitionIdParamsSchema }),
    controller.getById,
  );
  router.post(
    "/",
    validateRequest({ body: createAdminItemDefinitionBodySchema }),
    controller.create,
  );
  router.patch(
    "/:id",
    validateRequest({
      params: itemDefinitionIdParamsSchema,
      body: updateAdminItemDefinitionBodySchema,
    }),
    controller.update,
  );
  router.delete(
    "/:id",
    validateRequest({ params: itemDefinitionIdParamsSchema }),
    controller.remove,
  );

  return { router };
};
