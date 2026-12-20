import { Router } from "express";
import type { DbClient } from "@/db/prisma";
import { validateRequest } from "@/shared/validate.middleware.js";
import { createLeaderboardRepository } from "./leaderboard.repository.js";
import { createLeaderboardService } from "./leaderboard.service.js";
import { createLeaderboardController } from "./leaderboard.controller.js";
import {
  eventIdParamsSchema,
  leaderboardQuerySchema,
} from "./leaderboard.schema.js";

export type LeaderboardModuleDeps = {
  db: DbClient;
};

export const createLeaderboardModule = ({ db }: LeaderboardModuleDeps) => {
  const repo = createLeaderboardRepository({ db });
  const service = createLeaderboardService({ repo });
  const controller = createLeaderboardController({ service });

  const router = Router();
  router.get(
    "/event/:eventId",
    validateRequest({
      params: eventIdParamsSchema,
      query: leaderboardQuerySchema,
    }),
    controller.getByEvent,
  );

  return {
    router,
    service,
  };
};
