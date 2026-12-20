import { Router, type RequestHandler } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createSessionRepository } from "@/modules/player/sessions/session.repository.js";
import { createSessionService } from "@/modules/player/sessions/session.service.js";
import { createSessionController } from "@/modules/player/sessions/session.controller.js";
import {
  joinEventBodySchema,
  resumeSessionBodySchema,
  sessionIdParamsSchema,
} from "@/modules/player/sessions/sessions.schema.js";
import { WorldEventBus } from "@/shared/world-events";
import { env } from "@/config/env.js";
import { logger } from "@/shared/logger.js";
import { createRateLimiter } from "@/shared/rate-limit.middleware.js";

export type SessionModuleDeps = {
  db: DbClient;
  worldEvents?: WorldEventBus | undefined;
  sessionRateLimiter?: RequestHandler | undefined;
};

export const createSessionModule = ({
  db,
  worldEvents,
  sessionRateLimiter,
}: SessionModuleDeps) => {
  const repo = createSessionRepository({ db });
  const service = createSessionService({ repo, worldEvents });
  const controller = createSessionController({ service });
  const joinResumeRateLimiter =
    sessionRateLimiter ??
    createRateLimiter({
      name: "session_join_resume",
      windowMs: env.RATE_LIMIT_SESSION_WINDOW_MS,
      limit: env.RATE_LIMIT_SESSION_MAX,
      logger,
    });

  const router = Router();

  router.post(
    "/",
    joinResumeRateLimiter,
    validateRequest({ body: joinEventBodySchema }),
    controller.join,
  );
  router.post(
    "/resume",
    joinResumeRateLimiter,
    validateRequest({ body: resumeSessionBodySchema }),
    controller.resume,
  );
  router.post(
    "/:sessionId/heartbeat",
    validateRequest({ params: sessionIdParamsSchema }),
    controller.heartbeat,
  );
  router.delete(
    "/:sessionId",
    validateRequest({ params: sessionIdParamsSchema }),
    controller.end,
  );

  return {
    router,
    service,
  };
};
