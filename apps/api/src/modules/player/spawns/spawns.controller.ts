import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  getMapSpawnsParamsSchema,
  getMapSpawnsQuerySchema,
} from "./spawns.schema.js";
import type { SpawnsError, SpawnsService } from "./spawns.service.js";

export interface SpawnsControllerDeps {
  service: SpawnsService;
}

const handleSpawnsError = createErrorHandler<SpawnsError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event ${error.eventId} was not found`,
  }),
});

export const createSpawnsController = ({ service }: SpawnsControllerDeps) => {
  const handleGetMapSpawns = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const { params, query } = res.locals.validated as ValidatedData<
      undefined,
      typeof getMapSpawnsQuerySchema,
      typeof getMapSpawnsParamsSchema
    >;

    const result = await service.getMapSpawns({
      eventId: params.eventId,
      mapKey: query.mapKey,
    });

    if (!result.ok) {
      handleSpawnsError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  return {
    handleGetMapSpawns,
  };
};
