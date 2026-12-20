import { Request, Response } from "express";
import { sendSuccess } from "../../../shared/http-response.js";
import type { ValidatedData } from "../../../shared/validate.middleware.js";
import { createErrorHandler } from "../../../shared/error-mapper.js";
import type {
  claimArtifactBodySchema,
  eventIdParamsSchema,
} from "./artifact.schema.js";
import type { ArtifactService, ArtifactError } from "./artifact.service.js";

export type ArtifactControllerDeps = {
  service: ArtifactService;
};

const handleArtifactError = createErrorHandler<ArtifactError>({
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
    message: `Event '${error.eventId}' is not active.`,
  }),
  ARTIFACT_SPAWN_NOT_FOUND: (error) => ({
    status: 404,
    message: `Artifact spawn '${error.itemSpawnId}' was not found.`,
  }),
  ARTIFACT_SPAWN_INACTIVE: (error) => ({
    status: 400,
    message: `Artifact spawn '${error.itemSpawnId}' is inactive.`,
  }),
  NOT_AN_ARTIFACT: (error) => ({
    status: 400,
    message: `Item spawn '${error.itemSpawnId}' is not a global artifact.`,
  }),
  ARTIFACT_ALREADY_CLAIMED: () => ({
    status: 409,
    message: "This artifact has already been claimed by another player.",
  }),
});

export const createArtifactController = ({
  service,
}: ArtifactControllerDeps) => {
  const claim = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof claimArtifactBodySchema
    >;

    const result = await service.claimArtifact(body);
    if (!result.ok) {
      handleArtifactError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, 201);
  };

  const listByEvent = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof eventIdParamsSchema
    >;

    const result = await service.listEventArtifacts(params.eventId);
    if (result.ok) {
      sendSuccess(res, result.data);
    }
  };

  return {
    claim,
    listByEvent,
  };
};
