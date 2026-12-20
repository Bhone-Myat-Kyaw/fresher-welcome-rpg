import { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  joinEventBodySchema,
  resumeSessionBodySchema,
  sessionIdParamsSchema,
} from "./sessions.schema.js";
import type {
  SessionService,
  SessionError,
} from "@/modules/player/sessions/session.service.js";

export type SessionControllerDeps = {
  service: SessionService;
};

const handleSessionError = createErrorHandler<SessionError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event '${error.eventId}' was not found.`,
  }),
  EVENT_NOT_ACTIVE: (error) => ({
    status: 403,
    message: `Event '${error.eventId}' is not active (status: ${error.status}).`,
  }),
  DISPLAY_NAME_TAKEN: (error) => ({
    status: 409,
    message: `Display name '${error.displayName}' is already taken in this event.`,
  }),
  ADMISSION_ID_ALREADY_REGISTERED: (error) => ({
    status: 409,
    message: `Admission ID '${error.admissionId}' is already registered in this event.`,
  }),
  PARTICIPANT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Participant '${error.participantId}' was not found.`,
  }),
  INVALID_RECOVERY_TOKEN: () => ({
    status: 401,
    message: "Invalid or revoked recovery token.",
  }),
  SESSION_NOT_FOUND: (error) => ({
    status: 404,
    message: `Game session '${error.sessionId}' does not exist.`,
  }),
  SESSION_EXPIRED: () => ({
    status: 401,
    message:
      "Game session has expired. Please resume using your recovery token.",
  }),
});

export const createSessionController = ({ service }: SessionControllerDeps) => {
  const join = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof joinEventBodySchema
    >;

    const result = await service.joinEvent(body);
    if (!result.ok) {
      handleSessionError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, 201);
  };

  const resume = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof resumeSessionBodySchema
    >;

    const result = await service.resumeSession(body);
    if (!result.ok) {
      handleSessionError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, 201);
  };

  const heartbeat = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof sessionIdParamsSchema
    >;

    const result = await service.heartbeat(params.sessionId);
    if (!result.ok) {
      handleSessionError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const end = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof sessionIdParamsSchema
    >;

    const result = await service.endSession(params.sessionId);
    if (result.ok) {
      sendSuccess(res, result.data);
    }
  };

  return {
    join,
    resume,
    heartbeat,
    end,
  };
};
