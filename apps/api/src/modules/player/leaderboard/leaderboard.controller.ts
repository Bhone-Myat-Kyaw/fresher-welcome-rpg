import { Request, Response } from "express";
import { sendSuccess } from "../../../shared/http-response.js";
import { createErrorHandler } from "../../../shared/error-mapper.js";
import type { ValidatedData } from "../../../shared/validate.middleware.js";
import type {
  eventIdParamsSchema,
  leaderboardQuerySchema,
} from "./leaderboard.schema.js";
import type {
  LeaderboardService,
  LeaderboardError,
} from "./leaderboard.service.js";

export type LeaderboardControllerDeps = {
  service: LeaderboardService;
};

const handleLeaderboardError = createErrorHandler<LeaderboardError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event '${error.eventId}' was not found.`,
  }),
});

export const createLeaderboardController = ({
  service,
}: LeaderboardControllerDeps) => {
  const getByEvent = async (_req: Request, res: Response): Promise<void> => {
    const { params, query } = res.locals.validated as ValidatedData<
      undefined,
      typeof leaderboardQuerySchema,
      typeof eventIdParamsSchema
    >;

    const result = await service.getActiveLeaderboard(
      params.eventId,
      query.limit,
    );

    if (!result.ok) {
      handleLeaderboardError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  return {
    getByEvent,
  };
};
