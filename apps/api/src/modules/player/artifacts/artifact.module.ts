import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import type { WorldEventBus } from "@/shared/world-events.js";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createArtifactRepository } from "@/modules/player/artifacts/artifact.repository.js";
import { createArtifactService } from "@/modules/player/artifacts/artifact.service.js";
import { createArtifactController } from "@/modules/player/artifacts/artifact.controller.js";
import {
  claimArtifactBodySchema,
  eventIdParamsSchema,
} from "@/modules/player/artifacts/artifact.schema.js";

export type ArtifactModuleDeps = {
  db: DbClient;
  worldEvents?: WorldEventBus | undefined;
};

export const createArtifactModule = ({
  db,
  worldEvents,
}: ArtifactModuleDeps) => {
  const repo = createArtifactRepository({ db });
  const service = createArtifactService({ repo, worldEvents });
  const controller = createArtifactController({ service });

  const router = Router();

  router.get(
    "/event/:eventId",
    validateRequest({ params: eventIdParamsSchema }),
    controller.listByEvent,
  );
  router.post(
    "/claim",
    validateRequest({ body: claimArtifactBodySchema }),
    controller.claim,
  );

  return {
    router,
    service,
  };
};
