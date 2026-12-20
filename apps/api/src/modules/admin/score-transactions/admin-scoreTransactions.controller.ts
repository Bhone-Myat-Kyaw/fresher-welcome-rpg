import type { Request, Response } from "express";
import { sendError, sendSuccess } from "@/shared/http-response.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type { listAdminScoreTransactionsQuerySchema } from "./admin-scoreTransactions.schema.js";
import type { AdminScoreTransactionsService } from "./admin-scoreTransactions.service.js";

export const createAdminScoreTransactionsController = ({
  service,
}: {
  service: AdminScoreTransactionsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminScoreTransactionsQuerySchema
    >;
    const result = await service.listScoreTransactions(query);
    if (!result.ok) {
      return sendError(res, 500, {
        code: "INTERNAL_SERVER_ERROR",
        message: "Error getting score transaction list",
      });
    }
    sendSuccess(res, result.data);
  };

  return { list };
};
