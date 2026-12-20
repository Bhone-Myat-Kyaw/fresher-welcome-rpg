import { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  collectItemBodySchema,
  sessionIdParamsSchema,
} from "./progression.schema.js";
import type {
  ProgressionService,
  ProgressionError,
} from "./progression.service.js";

export type ProgressionControllerDeps = {
  service: ProgressionService;
};

const handleProgressionError = createErrorHandler<ProgressionError>({
  SESSION_NOT_FOUND: (error) => ({
    status: 404,
    message: `Game session '${error.sessionId}' does not exist.`,
  }),
  SESSION_EXPIRED: () => ({
    status: 401,
    message: "Game session has expired.",
  }),
  EVENT_NOT_ACTIVE: (error) => ({
    status: 403,
    message: `Event '${error.eventId}' is no longer active.`,
  }),
  ITEM_SPAWN_NOT_FOUND: (error) => ({
    status: 404,
    message: `Item spawn '${error.itemSpawnId}' was not found.`,
  }),
  ITEM_SPAWN_INACTIVE: (error) => ({
    status: 400,
    message: `Item spawn '${error.itemSpawnId}' is inactive.`,
  }),
  NOT_A_NORMAL_ITEM: (error) => ({
    status: 400,
    message: `Item spawn '${error.itemSpawnId}' is not a normal collectible item.`,
  }),
  ITEM_ALREADY_COLLECTED: () => ({
    status: 409,
    message: "You have already collected this item spawn.",
  }),
  PARTICIPANT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Participant '${error.participantId}' was not found.`,
  }),
});

export const createProgressionController = ({
  service,
}: ProgressionControllerDeps) => {

  const collect = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof collectItemBodySchema
    >;

    const result = await service.collectNormalItem(body);
    if (!result.ok) {
      handleProgressionError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, 201);
  };


  const getState = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof sessionIdParamsSchema
    >;

    const result = await service.getProgressionBySession(params.sessionId);
    if (!result.ok) {
      handleProgressionError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  return {
    collect,
    getState,
  };
};
