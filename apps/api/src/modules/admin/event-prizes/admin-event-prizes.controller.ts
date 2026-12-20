import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  createAdminEventPrizeBodySchema,
  eventPrizeIdParamsSchema,
  listAdminEventPrizesQuerySchema,
  updateAdminEventPrizeBodySchema,
} from "./admin-event-prizes.schema.js";
import type {
  AdminEventPrizesError,
  AdminEventPrizesService,
} from "./admin-event-prizes.service.js";

const handlePrizeError = createErrorHandler<AdminEventPrizesError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event '${error.eventId}' was not found.`,
    details: { eventId: error.eventId },
  }),
  EVENT_PRIZE_NOT_FOUND: (error) => ({
    status: 404,
    message: `EventPrize '${error.id}' was not found.`,
    details: { id: error.id },
  }),
  EVENT_PRIZE_RANK_CONFLICT: (error) => ({
    status: 409,
    message: "A prize already exists for this rank in this event.",
    details: { existingPrizeId: error.existingPrizeId },
  }),
  EVENT_PRIZE_HAS_AWARDS: (error) => ({
    status: 409,
    message: "Cannot delete prize with existing awards.",
    details: { awardCount: error.awardCount },
  }),
});

export const createAdminEventPrizesController = ({
  service,
}: {
  service: AdminEventPrizesService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminEventPrizesQuerySchema
    >;

    const result = await service.listPrizes(query);
    if (!result.ok) {
      handlePrizeError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const create = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof createAdminEventPrizeBodySchema
    >;

    const result = await service.createPrize(body);
    if (!result.ok) {
      handlePrizeError(res, result.error);
      return;
    }

    sendSuccess(res, result.data, 201);
  };

  const update = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof updateAdminEventPrizeBodySchema,
      undefined,
      typeof eventPrizeIdParamsSchema
    >;

    const result = await service.updatePrize(params.id, body);
    if (!result.ok) {
      handlePrizeError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  const remove = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof eventPrizeIdParamsSchema
    >;

    const result = await service.deletePrize(params.id);
    if (!result.ok) {
      handlePrizeError(res, result.error);
      return;
    }

    sendSuccess(res, result.data);
  };

  return { list, create, update, remove };
};
