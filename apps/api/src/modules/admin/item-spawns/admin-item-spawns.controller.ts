import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type {
  createAdminItemSpawnBodySchema,
  createAdminItemSpawnQuerySchema,
  itemSpawnIdParamsSchema,
  listAdminItemSpawnsQuerySchema,
  toggleAdminItemSpawnBodySchema,
  updateAdminItemSpawnBodySchema,
} from "./admin-item-spawns.schema.js";
import type {
  AdminItemSpawnsError,
  AdminItemSpawnsService,
} from "./admin-item-spawns.service.js";

const handleItemSpawnError = createErrorHandler<AdminItemSpawnsError>({
  EVENT_NOT_FOUND: (error) => ({
    status: 404,
    message: `Event ${error.eventId} not found`,
    details: { eventId: error.eventId },
  }),
  ITEM_DEFINITION_NOT_FOUND: (error) => ({
    status: 404,
    message: `ItemDefinition ${error.itemDefinitionId} not found`,
    details: { itemDefinitionId: error.itemDefinitionId },
  }),
  ITEM_SPAWN_NOT_FOUND: (error) => ({
    status: 404,
    message: `ItemSpawn ${error.id} not found`,
    details: { id: error.id },
  }),
  ITEM_SPAWN_DUPLICATE_POSITION: (error) => ({
    status: 409,
    message: "Another spawn already exists at this map position",
    details: { existingSpawnId: error.existingSpawnId },
  }),
  ITEM_SPAWN_HAS_HISTORY: (error) => ({
    status: 409,
    message: "Cannot modify or delete spawn with existing collections",
    details: { collectionCount: error.collectionCount },
  }),
});

export const createAdminItemSpawnsController = ({
  service,
}: {
  service: AdminItemSpawnsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminItemSpawnsQuerySchema
    >;

    const result = await service.listSpawns(query);
    if (!result.ok) {
      handleItemSpawnError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const getById = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof itemSpawnIdParamsSchema
    >;

    const result = await service.getSpawnById(params.id);
    if (!result.ok) {
      handleItemSpawnError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const create = async (_req: Request, res: Response): Promise<void> => {
    const { body, query } = res.locals.validated as ValidatedData<
      typeof createAdminItemSpawnBodySchema,
      typeof createAdminItemSpawnQuerySchema
    >;

    const result = await service.createSpawn({
      ...body,
      allowDuplicate: query.allowDuplicate,
    });
    if (!result.ok) {
      handleItemSpawnError(res, result.error);
      return;
    }
    sendSuccess(res, result.data, 201);
  };

  const update = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof updateAdminItemSpawnBodySchema,
      undefined,
      typeof itemSpawnIdParamsSchema
    >;

    const result = await service.updateSpawn(params.id, body);
    if (!result.ok) {
      handleItemSpawnError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const toggle = async (_req: Request, res: Response): Promise<void> => {
    const { body, params } = res.locals.validated as ValidatedData<
      typeof toggleAdminItemSpawnBodySchema,
      undefined,
      typeof itemSpawnIdParamsSchema
    >;

    const result = await service.toggleSpawn(params.id, body.isActive);
    if (!result.ok) {
      handleItemSpawnError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  const remove = async (_req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof itemSpawnIdParamsSchema
    >;

    const result = await service.deleteSpawn(params.id);
    if (!result.ok) {
      handleItemSpawnError(res, result.error);
      return;
    }
    sendSuccess(res, result.data);
  };

  return { list, getById, create, update, toggle, remove };
};
