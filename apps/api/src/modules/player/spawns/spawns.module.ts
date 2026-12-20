import { Router } from "express";
import type { DbClient } from "@/db/prisma.js";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createSpawnsRepository } from "./spawns.repository.js";
import { createSpawnsService } from "./spawns.service.js";
import { createSpawnsController } from "./spawns.controller.js";
import {
  getMapSpawnsParamsSchema,
  getMapSpawnsQuerySchema,
} from "./spawns.schema.js";

export const createSpawnsModule = ({ db }: { db: DbClient }) => {
  const router = Router();
  const repo = createSpawnsRepository({ db });
  const service = createSpawnsService({ repo });
  const controller = createSpawnsController({ service });

  router.get(
    "/event/:eventId",
    validateRequest({
      params: getMapSpawnsParamsSchema,
      query: getMapSpawnsQuerySchema,
    }),
    controller.handleGetMapSpawns,
  );

  return { router, service };
};
