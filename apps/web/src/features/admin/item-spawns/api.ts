import {
  adminItemSpawnDtoSchema,
  deletedResponseSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";
import type { ItemType } from "@/shared/types/domain";

const paginatedItemSpawnsSchema = paginatedSchema(adminItemSpawnDtoSchema);

export type AdminItemSpawnListQuery = {
  eventId: string;
  page?: number;
  pageSize?: number;
  mapKey?: string;
  isActive?: boolean;
  itemType?: ItemType;
};

export type CreateItemSpawnInput = {
  eventId: string;
  itemDefinitionId: string;
  mapKey: string;
  x: number;
  y: number;
  hint?: string;
};

export type UpdateItemSpawnInput = {
  itemDefinitionId?: string;
  mapKey?: string;
  x?: number;
  y?: number;
  hint?: string;
  isActive?: boolean;
};

export function getItemSpawn(id: string) {
  return apiFetch(`/api/admin/item-spawns/${id}`, {
    schema: adminItemSpawnDtoSchema,
  });
}

export function getItemSpawns(query: AdminItemSpawnListQuery) {
  return apiFetch("/api/admin/item-spawns", {
    query,
    schema: paginatedItemSpawnsSchema,
  });
}

export function createItemSpawn(input: CreateItemSpawnInput) {
  return apiFetch("/api/admin/item-spawns", {
    method: "POST",
    body: input,
    schema: adminItemSpawnDtoSchema,
  });
}

export function updateItemSpawn(id: string, input: UpdateItemSpawnInput) {
  return apiFetch(`/api/admin/item-spawns/${id}`, {
    method: "PATCH",
    body: input,
    schema: adminItemSpawnDtoSchema,
  });
}

export function toggleItemSpawn(id: string, isActive: boolean) {
  return apiFetch(`/api/admin/item-spawns/${id}/toggle`, {
    method: "PATCH",
    body: { isActive },
    schema: adminItemSpawnDtoSchema,
  });
}

export function deleteItemSpawn(id: string) {
  return apiFetch(`/api/admin/item-spawns/${id}`, {
    method: "DELETE",
    schema: deletedResponseSchema,
  });
}
