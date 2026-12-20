import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  listAdminSessionsQuerySchema,
  sessionIdParamsSchema,
} from "./admin-sessions.schema.js";
import type {
  AdminSessionsError,
  AdminSessionsService,
} from "./admin-sessions.service.js";

const handleSessionError = createErrorHandler<AdminSessionsError>({
  SESSION_NOT_FOUND: (error) => ({
    status: 404,
    message: `Session '${error.id}' was not found.`,
    details: { id: error.id },
  }),
});

export const createAdminSessionsController = ({
  service,
}: {
  service: AdminSessionsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminSessionsQuerySchema
    >;
    const result = await service.listSessions(query);
    if (!result.ok) return handleSessionError(res, result.error);
    return sendSuccess(res, result.data);
  };

  const forceEnd = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof sessionIdParamsSchema
    >;
    const result = await service.forceEndSession(params.id);
    if (!result.ok) {
      handleSessionError(res, result.error);
      return;
    }
    return sendSuccess(res, result.data);
  };

  return { list, forceEnd };
};
