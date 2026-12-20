import {
  adminPrizeAwardDtoSchema,
  paginatedSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";
import type { PrizeAwardStatus } from "@/shared/types/domain";

const paginatedPrizeAwardsSchema = paginatedSchema(adminPrizeAwardDtoSchema);

export type AdminPrizeAwardListQuery = {
  eventId: string;
  page?: number;
  pageSize?: number;
  status?: PrizeAwardStatus;
};


export type PrizeAwardTransitionStatus = Exclude<PrizeAwardStatus, "PENDING">;

export type UpdatePrizeAwardInput = {
  status: PrizeAwardTransitionStatus;
  winnerRealName?: string;
};

export function getPrizeAwards(query: AdminPrizeAwardListQuery) {
  return apiFetch("/api/admin/prize-awards", {
    query,
    schema: paginatedPrizeAwardsSchema,
  });
}

export function updatePrizeAward(id: string, input: UpdatePrizeAwardInput) {
  return apiFetch(`/api/admin/prize-awards/${id}`, {
    method: "PATCH",
    body: input,
    schema: adminPrizeAwardDtoSchema,
  });
}
