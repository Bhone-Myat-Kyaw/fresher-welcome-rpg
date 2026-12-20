import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createAdminArtifactClaimsRepository } from "./admin-artifactClaims.repository.js";
import { createAdminArtifactClaimsService } from "./admin-artifactClaims.service.js";
import { createAdminArtifactClaimsController } from "./admin-artifactClaims.controller.js";
import { listAdminArtifactClaimsQuerySchema } from "./admin-artifactClaims.schema.js";

export const createAdminArtifactClaimsModule = ({ db }: { db: DbClient }) => {
  const repo = createAdminArtifactClaimsRepository({ db });
  const service = createAdminArtifactClaimsService({ repo });
  const controller = createAdminArtifactClaimsController({ service });

  const router = Router();
  router.get(
    "/",
    validateRequest({ query: listAdminArtifactClaimsQuerySchema }),
    controller.list,
  );

  return { router, service };
};
