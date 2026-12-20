import {
  adminEventPrizeDtoSchema,
  deletedResponseSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";

const paginatedEventPrizesSchema = paginatedSchema(adminEventPrizeDtoSchema);

export type AdminEventPrizeListQuery = {
  eventId: string;
  page?: number;
  pageSize?: number;
};

export type CreateEventPrizeInput = {
  eventId: string;
  rank: number;
  prizeName: string;
};

export type UpdateEventPrizeInput = {
  rank?: number;
  prizeName?: string;
};

export function getEventPrizes(query: AdminEventPrizeListQuery) {
  return apiFetch("/api/admin/event-prizes", {
    query,
    schema: paginatedEventPrizesSchema,
  });
}

export function createEventPrize(input: CreateEventPrizeInput) {
  return apiFetch("/api/admin/event-prizes", {
    method: "POST",
    body: input,
    schema: adminEventPrizeDtoSchema,
  });
}

export function updateEventPrize(id: string, input: UpdateEventPrizeInput) {
  return apiFetch(`/api/admin/event-prizes/${id}`, {
    method: "PATCH",
    body: input,
    schema: adminEventPrizeDtoSchema,
  });
}

export function deleteEventPrize(id: string) {
  return apiFetch(`/api/admin/event-prizes/${id}`, {
    method: "DELETE",
    schema: deletedResponseSchema,
  });
}
