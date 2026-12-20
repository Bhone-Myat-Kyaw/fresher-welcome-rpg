import {
  adminBossDtoSchema,
  deletedResponseSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";

const paginatedBossesSchema = paginatedSchema(adminBossDtoSchema);

export type AdminBossListQuery = {
  eventId: string;
  page?: number;
  pageSize?: number;
  search?: string;
};

export type CreateBossInput = {
  eventId: string;
  name: string;
  minimumScore: number;
  minimumArtifactCount: number;
  rewardPoints: number;
};

export type UpdateBossInput = Partial<Omit<CreateBossInput, "eventId">>;

export function getBosses(query: AdminBossListQuery) {
  return apiFetch("/api/admin/bosses", {
    query,
    schema: paginatedBossesSchema,
  });
}

export function createBoss(input: CreateBossInput) {
  return apiFetch("/api/admin/bosses", {
    method: "POST",
    body: input,
    schema: adminBossDtoSchema,
  });
}

export function updateBoss(id: string, input: UpdateBossInput) {
  return apiFetch(`/api/admin/bosses/${id}`, {
    method: "PATCH",
    body: input,
    schema: adminBossDtoSchema,
  });
}

export function deleteBoss(id: string) {
  return apiFetch(`/api/admin/bosses/${id}`, {
    method: "DELETE",
    schema: deletedResponseSchema,
  });
}
