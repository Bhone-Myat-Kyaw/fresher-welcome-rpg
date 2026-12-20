import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  createAdminItemDefinitionBodySchema,
  itemDefinitionIdParamsSchema,
  listAdminItemDefinitionsQuerySchema,
  updateAdminItemDefinitionBodySchema,
} from "./admin-itemDefinitions.schema.js";
import type {
  AdminItemDefinitionsError,
  AdminItemDefinitionsService,
} from "./admin-itemDefinitions.service.js";

const sendItemDefinitionError = createErrorHandler<AdminItemDefinitionsError>({
  ITEM_DEFINITION_NOT_FOUND: (error) => ({
    status: 404,
    message: `ItemDefinition ${error.id} not found`,
    details: { id: error.id },
  }),
  ITEM_DEFINITION_IN_USE: (error) => ({
    status: 409,
    message: "Cannot delete item definition while referenced by spawns",
    details: { spawnCount: error.spawnCount },
  }),
});

export const createAdminItemDefinitionsController = ({
  service,
}: {
  service: AdminItemDefinitionsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminItemDefinitionsQuerySchema
    >;

    const result = await service.listItemDefinitions(query);
    if (!result.ok) {
      sendItemDefinitionError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const getById = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof itemDefinitionIdParamsSchema
    >;

    const result = await service.getItemDefinitionById(params.id);
    if (!result.ok) {
      sendItemDefinitionError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const create = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof createAdminItemDefinitionBodySchema
    >;

    const result = await service.createItemDefinition(body);
    if (!result.ok) {
      sendItemDefinitionError(res, result.error);
      return;
    }
    sendSuccess(res, result.data, 201);
  };

  const update = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof updateAdminItemDefinitionBodySchema,
      undefined,
      typeof itemDefinitionIdParamsSchema
    >;

    const result = await service.updateItemDefinition(params.id, body);
    if (!result.ok) {
      sendItemDefinitionError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const remove = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof itemDefinitionIdParamsSchema
    >;

    const result = await service.deleteItemDefinition(params.id);
    if (!result.ok) {
      sendItemDefinitionError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  return { list, getById, create, update, remove };
};
