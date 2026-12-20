import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  bossIdParamsSchema,
  createAdminBossBodySchema,
  listAdminBossesQuerySchema,
  updateAdminBossBodySchema,
} from "./admin-bosses.schema.js";
import type {
  AdminBossesError,
  AdminBossesService,
} from "./admin-bosses.service.js";

const sendBossError = createErrorHandler<AdminBossesError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event ${error.eventId} not found`,
    details: { eventId: error.eventId },
  }),
  BOSS_NOT_FOUND: (error) => ({
    status: 404,
    message: `Boss ${error.id} not found`,
    details: { id: error.id },
  }),
  BOSS_HAS_ENCOUNTERS: (error) => ({
    status: 409,
    message: "Cannot delete boss with existing encounters",
    details: { encounterCount: error.encounterCount },
  }),
});

export const createAdminBossesController = ({
  service,
}: {
  service: AdminBossesService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminBossesQuerySchema
    >;

    const result = await service.listBosses(query);
    if (!result.ok) {
      sendBossError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const create = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof createAdminBossBodySchema
    >;

    const result = await service.createBoss(body);
    if (!result.ok) {
      sendBossError(res, result.error);
      return;
    }
    sendSuccess(res, result.data, 201);
  };

  const update = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof updateAdminBossBodySchema,
      undefined,
      typeof bossIdParamsSchema
    >;

    const result = await service.updateBoss(params.id, body);
    if (!result.ok) {
      sendBossError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const remove = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof bossIdParamsSchema
    >;

    const result = await service.deleteBoss(params.id);
    if (!result.ok) {
      sendBossError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  return { list, create, update, remove };
};
