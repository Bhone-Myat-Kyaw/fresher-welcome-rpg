import {
  adminSessionDtoSchema,
  endedResponseSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";

const paginatedSessionsSchema = paginatedSchema(adminSessionDtoSchema);

export type AdminSessionListQuery = {
  eventId: string;
  active?: boolean;
  page?: number;
  pageSize?: number;
};

export function getSessions(query: AdminSessionListQuery) {
  return apiFetch("/api/admin/sessions", {
    query,
    schema: paginatedSessionsSchema,
  });
}

export function forceEndSession(sessionId: string) {
  return apiFetch(`/api/admin/sessions/${sessionId}`, {
    method: "DELETE",
    schema: endedResponseSchema,
  });
}


export function getActiveSessions(eventId: string) {
  return apiFetch("/api/admin/sessions", {
    query: { eventId, active: true, pageSize: 100 },
    schema: paginatedSessionsSchema,
  });
}
