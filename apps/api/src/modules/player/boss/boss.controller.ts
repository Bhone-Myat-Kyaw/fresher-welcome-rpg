import { Request, Response } from "express";
import { sendSuccess } from "../../../shared/http-response.js";
import { createErrorHandler } from "../../../shared/error-mapper.js";
import type { ValidatedData } from "../../../shared/validate.middleware.js";
import type { BossService, BossError } from "./boss.service.js";
import type {
  encounterActionBodySchema,
  encounterIdParamsSchema,
  enterBossBodySchema,
  getEventBossesParamsSchema,
  winBossBodySchema,
} from "./bosses.schema.js";

export type BossControllerDeps = {
  service: BossService;
};

const handleBossError = createErrorHandler<BossError>({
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
  BOSS_NOT_FOUND: (error) => ({
    status: 404,
    message: `Boss '${error.bossId}' was not found.`,
  }),
  BOSS_REQUIREMENTS_NOT_MET: (error) => ({
    status: 403,
    message: "Boss entry requirements are not met yet.",
    details: {
      requiredScore: error.requiredScore,
      currentScore: error.currentScore,
      requiredArtifacts: error.requiredArtifacts,
      currentArtifacts: error.currentArtifacts,
    },
  }),
  ENCOUNTER_NOT_FOUND: (error) => ({
    status: 404,
    message: `Boss encounter '${error.encounterId}' was not found.`,
  }),
  ENCOUNTER_FORBIDDEN: () => ({
    status: 403,
    message: "This boss encounter belongs to another player.",
  }),
  ENCOUNTER_NOT_IN_PROGRESS: (error) => ({
    status: 409,
    message: `Encounter is already finished with status '${error.status}'.`,
  }),
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event id: ${error.eventId} doesn't exist`,
  }),
});

export const createBossController = ({ service }: BossControllerDeps) => {
  const enter = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof enterBossBodySchema
    >;

    const result = await service.enterBoss(body);
    if (!result.ok) {
      handleBossError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, result.data.resumedExisting ? 200 : 201);
  };

  const retry = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof encounterActionBodySchema,
      undefined,
      typeof encounterIdParamsSchema
    >;

    const result = await service.retryEncounter({
      encounterId: params.encounterId,
      sessionId: body.sessionId,
    });
    if (!result.ok) {
      handleBossError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const quit = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof encounterActionBodySchema,
      undefined,
      typeof encounterIdParamsSchema
    >;

    const result = await service.quitEncounter({
      encounterId: params.encounterId,
      sessionId: body.sessionId,
    });
    if (!result.ok) {
      handleBossError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const win = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof winBossBodySchema,
      undefined,
      typeof encounterIdParamsSchema
    >;

    const result = await service.submitWin({
      encounterId: params.encounterId,
      sessionId: body.sessionId,
      attemptScore: body.attemptScore,
    });
    if (!result.ok) {
      handleBossError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const getEventBosses = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof getEventBossesParamsSchema
    >;

    const result = await service.getEventBosses({
      eventId: params.eventId,
    });
    if (!result.ok) {
      handleBossError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  return {
    enter,
    retry,
    quit,
    win,
    getEventBosses,
  };
};
