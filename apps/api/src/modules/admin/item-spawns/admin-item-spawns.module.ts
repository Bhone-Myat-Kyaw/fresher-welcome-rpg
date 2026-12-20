import { Router } from "express";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminItemSpawnsRepository } from "./admin-item-spawns.repository.js";
import type { DbClient } from "@/db/prisma.js";
import { createAdminItemSpawnsService } from "./admin-item-spawns.service.js";
import { createAdminItemSpawnsController } from "./admin-item-spawns.controller.js";
import {
  createAdminItemSpawnBodySchema,
  createAdminItemSpawnQuerySchema,
  itemSpawnIdParamsSchema,
  listAdminItemSpawnsQuerySchema,
  toggleAdminItemSpawnBodySchema,
  updateAdminItemSpawnBodySchema,
} from "./admin-item-spawns.schema.js";

export const createAdminItemSpawnsModule = ({ db }: { db: DbClient }) => {
  const repo = createAdminItemSpawnsRepository({ db });
  const service = createAdminItemSpawnsService({ repo });
  const controller = createAdminItemSpawnsController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminItemSpawnsQuerySchema }),
    controller.list,
  );
  router.get(
    "/:id",
    validateRequest({ params: itemSpawnIdParamsSchema }),
    controller.getById,
  );
  router.post(
    "/",
    validateRequest({
      body: createAdminItemSpawnBodySchema,
      query: createAdminItemSpawnQuerySchema,
    }),
    controller.create,
  );
  router.patch(
    "/:id",
    validateRequest({
      params: itemSpawnIdParamsSchema,
      body: updateAdminItemSpawnBodySchema,
    }),
    controller.update,
  );
  router.patch(
    "/:id/toggle",
    validateRequest({
      params: itemSpawnIdParamsSchema,
      body: toggleAdminItemSpawnBodySchema,
    }),
    controller.toggle,
  );
  router.delete(
    "/:id",
    validateRequest({ params: itemSpawnIdParamsSchema }),
    controller.remove,
  );

  return { router };
};
