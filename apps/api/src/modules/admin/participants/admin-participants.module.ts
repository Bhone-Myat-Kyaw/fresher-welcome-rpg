import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminParticipantsRepository } from "./admin-participants.repository.js";
import { createAdminParticipantsService } from "./admin-participants.service.js";
import { createAdminParticipantsController } from "./admin-participants.controller.js";
import { listAdminParticipantsQuerySchema } from "./admin-participants.schema.js";

export const createAdminParticipantsModule = ({ db }: { db: DbClient }) => {
  const repo = createAdminParticipantsRepository({ db });
  const service = createAdminParticipantsService({ repo });
  const controller = createAdminParticipantsController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminParticipantsQuerySchema }),
    controller.list,
  );

  return { router, service };
};
