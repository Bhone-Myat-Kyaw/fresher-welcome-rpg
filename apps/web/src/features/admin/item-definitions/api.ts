import {
  adminItemDefinitionDtoSchema,
  deletedResponseSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";
import type { ItemType } from "@/shared/types/domain";

const paginatedItemDefinitionsSchema = paginatedSchema(
  adminItemDefinitionDtoSchema,
);

export type AdminItemDefinitionListQuery = {
  page?: number;
  pageSize?: number;
  itemType?: ItemType;
  search?: string;
};

export type CreateItemDefinitionInput = {
  name: string;
  itemType: ItemType;
  iconKey: string;
  description: string;
  points: number;
};

export type UpdateItemDefinitionInput = Partial<CreateItemDefinitionInput>;

export function getItemDefinitions(query: AdminItemDefinitionListQuery = {}) {
  return apiFetch("/api/admin/item-definitions", {
    query,
    schema: paginatedItemDefinitionsSchema,
  });
}

export function createItemDefinition(input: CreateItemDefinitionInput) {
  return apiFetch("/api/admin/item-definitions", {
    method: "POST",
    body: input,
    schema: adminItemDefinitionDtoSchema,
  });
}

export function updateItemDefinition(
  id: string,
  input: UpdateItemDefinitionInput,
) {
  return apiFetch(`/api/admin/item-definitions/${id}`, {
    method: "PATCH",
    body: input,
    schema: adminItemDefinitionDtoSchema,
  });
}

export function deleteItemDefinition(id: string) {
  return apiFetch(`/api/admin/item-definitions/${id}`, {
    method: "DELETE",
    schema: deletedResponseSchema,
  });
}
