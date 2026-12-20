import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  createAdminEventBodySchema,
  eventIdParamsSchema,
  listAdminEventsQuerySchema,
  transitionEventStatusBodySchema,
  updateAdminEventBodySchema,
} from "./admin-events.schema.js";
import type {
  AdminEventsError,
  AdminEventsService,
} from "./admin-events.service.js";

const handleAdminEventsError = createErrorHandler<AdminEventsError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event '${error.id}' was not found.`,
    details: { id: error.id },
  }),
  EVENT_INVALID_TRANSITION: (error) => ({
    status: 409,
    message:
      error.reason ??
      `Cannot transition event from ${error.from} to ${error.to}.`,
    details: {
      from: error.from,
      ...(error.to ? { to: error.to } : {}),
    },
  }),
  EVENT_ALREADY_IN_STATUS: (error) => ({
    status: 409,
    message: `Event is already in status ${error.status}.`,
    details: { status: error.status },
  }),
  EVENT_HAS_ACTIVE_SESSIONS: (error) => ({
    status: 409,
    message: `Event still has ${error.activeSessionCount} active session(s).`,
    details: { activeSessionCount: error.activeSessionCount },
  }),
  EVENT_NOT_ENDED: (error) => ({
    status: 409,
    message: `Snapshot capture requires event status ENDED (current: ${error.status}).`,
    details: { status: error.status },
  }),
  INVALID_DATE_RANGE: (error) => ({
    status: 400,
    code: "VALIDATION_FAILED",
    message: error.message,
    details: [{ path: "endsAt", message: error.message }],
  }),
});

export type AdminEventsControllerDeps = {
  service: AdminEventsService;
};

export const createAdminEventsController = ({
  service,
}: AdminEventsControllerDeps) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminEventsQuerySchema
    >;

    const result = await service.listEvents(query);
    if (!result.ok) {
      handleAdminEventsError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const getById = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof eventIdParamsSchema
    >;

    const result = await service.getEventById(params.id);
    if (!result.ok) {
      handleAdminEventsError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const create = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof createAdminEventBodySchema
    >;

    const result = await service.createEvent(body);
    if (!result.ok) {
      handleAdminEventsError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, 201);
  };

  const update = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof updateAdminEventBodySchema,
      undefined,
      typeof eventIdParamsSchema
    >;

    const result = await service.updateEvent(params.id, body);

    if (!result.ok) {
      handleAdminEventsError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const transitionStatus = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof transitionEventStatusBodySchema,
      undefined,
      typeof eventIdParamsSchema
    >;

    const result = await service.transitionEventStatus(params.id, body.status);
    if (!result.ok) {
      handleAdminEventsError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const recaptureSnapshot = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof eventIdParamsSchema
    >;

    const result = await service.recaptureSnapshot(params.id);
    if (!result.ok) {
      handleAdminEventsError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  return {
    list,
    getById,
    create,
    update,
    transitionStatus,
    recaptureSnapshot,
  };
};
