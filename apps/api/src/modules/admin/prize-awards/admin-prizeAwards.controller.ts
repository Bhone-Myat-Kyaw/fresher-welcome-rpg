import type { Request, Response } from "express";
import { sendError, sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  listAdminPrizeAwardsQuerySchema,
  prizeAwardIdParamsSchema,
  updateAdminPrizeAwardBodySchema,
} from "./admin-prizeAwards.schema.js";
import type {
  AdminPrizeAwardsError,
  AdminPrizeAwardsService,
} from "./admin-prizeAwards.service.js";

const handleAwardsError = createErrorHandler<AdminPrizeAwardsError>({
  PRIZE_AWARD_NOT_FOUND: (error) => ({
    status: 404,
    message: `PrizeAward '${error.id}' was not found.`,
    details: { id: error.id },
  }),
  PRIZE_AWARD_INVALID_TRANSITION: (error) => ({
    status: 409,
    message: `Cannot transition prize award from ${error.from} to ${error.to}.`,
    details: { from: error.from, to: error.to },
  }),
});

export const createAdminPrizeAwardsController = ({
  service,
}: {
  service: AdminPrizeAwardsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminPrizeAwardsQuerySchema
    >;

    const result = await service.listAwards(query);
    if (!result.ok) {
      sendError(res, 500, {
        code: "INTERNAL_SERVER_ERROR",
        message: "Error fetching prize awards list",
        details: result.error,
      });
      return;
    }
    sendSuccess(res, result.data);
  };

  const update = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof updateAdminPrizeAwardBodySchema,
      undefined,
      typeof prizeAwardIdParamsSchema
    >;

    const result = await service.updateAward(params.id, body);

    if (!result.ok) {
      handleAwardsError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  return { list, update };
};
