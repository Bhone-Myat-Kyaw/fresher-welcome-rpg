import {
  adminParticipantDtoSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";

const paginatedParticipantsSchema = paginatedSchema(
  adminParticipantDtoSchema,
);

export type AdminParticipantListQuery = {
  eventId: string;
  page?: number;
  pageSize?: number;
  search?: string;
};

export function getParticipants(query: AdminParticipantListQuery) {
  return apiFetch("/api/admin/participants", {
    query,
    schema: paginatedParticipantsSchema,
  });
}
