import {
  adminEventDtoSchema,
  adminEventSnapshotResponseSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";
import type { EventStatus } from "@/shared/types/domain";

const paginatedEventsSchema = paginatedSchema(adminEventDtoSchema);

export type AdminEventListQuery = {
  page?: number;
  pageSize?: number;
  status?: EventStatus;
};

export type CreateEventInput = {
  name: string;
  startsAt: string;
  endsAt: string;
};
export type UpdateEventInput = Partial<CreateEventInput>;
export type EventStatusTransition = "ACTIVE" | "ENDED" | "ARCHIVED";

export function getAdminEvents(query: AdminEventListQuery = {}) {
  return apiFetch("/api/admin/events", {
    query,
    schema: paginatedEventsSchema,
  });
}

export function getAdminEvent(id: string) {
  return apiFetch(`/api/admin/events/${id}`, {
    schema: adminEventDtoSchema,
  });
}

export function createEvent(input: CreateEventInput) {
  return apiFetch("/api/admin/events", {
    method: "POST",
    body: input,
    schema: adminEventDtoSchema,
  });
}

export function updateEvent(id: string, input: UpdateEventInput) {
  return apiFetch(`/api/admin/events/${id}`, {
    method: "PATCH",
    body: input,
    schema: adminEventDtoSchema,
  });
}

export function transitionEventStatus(
  id: string,
  status: EventStatusTransition,
) {
  return apiFetch(`/api/admin/events/${id}/status`, {
    method: "PATCH",
    body: { status },
    schema: adminEventDtoSchema,
  });
}

export function createEventSnapshot(id: string) {
  return apiFetch(`/api/admin/events/${id}/snapshot`, {
    method: "POST",
    schema: adminEventSnapshotResponseSchema,
  });
}
