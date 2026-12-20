import type { Request, Response } from "express";
import { sendError, sendSuccess } from "@/shared/http-response.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type { listAdminParticipantsQuerySchema } from "./admin-participants.schema.js";
import type { AdminParticipantsService } from "./admin-participants.service.js";

export const createAdminParticipantsController = ({
  service,
}: {
  service: AdminParticipantsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminParticipantsQuerySchema
    >;
    const result = await service.listParticipants(query);
    if (!result.ok) {
      return sendError(res, 500, {
        code: "INTERNAL_SERVER_ERROR",
        message: "Unexpect error occurred while retrieving participants",
      });
    }
    sendSuccess(res, result.data);
  };

  return { list };
};
