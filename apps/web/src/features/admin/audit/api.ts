import {
  adminScoreTransactionDtoSchema,
  adminArtifactClaimDtoSchema,
  adminBossEncounterDtoSchema,
  paginatedSchema,
} from "@fresher/contracts";
import type { BossEncounterStatus, ScoreSourceType } from "@/shared/types/domain";
import { apiFetch } from "@/shared/api/client";

const paginatedScoreTransactionsSchema = paginatedSchema(
  adminScoreTransactionDtoSchema,
);
const paginatedArtifactClaimsSchema = paginatedSchema(
  adminArtifactClaimDtoSchema,
);
const paginatedBossEncountersSchema = paginatedSchema(
  adminBossEncounterDtoSchema,
);

export type ScoreTransactionListQuery = {
  eventId: string;
  participantId?: string;
  sourceType?: ScoreSourceType;
  idempotencyKey?: string;
  page?: number;
  pageSize?: number;
};

export type ArtifactClaimListQuery = {
  eventId: string;
  page?: number;
  pageSize?: number;
};

export type BossEncounterListQuery = {
  eventId: string;
  status?: BossEncounterStatus;
  page?: number;
  pageSize?: number;
};

export function getScoreTransactions(query: ScoreTransactionListQuery) {
  return apiFetch("/api/admin/score-transactions", {
    query,
    schema: paginatedScoreTransactionsSchema,
  });
}

export function getArtifactClaims(query: ArtifactClaimListQuery) {
  return apiFetch("/api/admin/artifact-claims", {
    query,
    schema: paginatedArtifactClaimsSchema,
  });
}

export function getBossEncounters(query: BossEncounterListQuery) {
  return apiFetch("/api/admin/boss-encounters", {
    query,
    schema: paginatedBossEncountersSchema,
  });
}
