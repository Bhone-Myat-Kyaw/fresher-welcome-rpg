import { useQuery } from "@tanstack/react-query";
import {
  getArtifactClaims,
  getBossEncounters,
  getScoreTransactions,
  type ArtifactClaimListQuery,
  type BossEncounterListQuery,
  type ScoreTransactionListQuery,
} from "./api";

export const auditKeys = {
  all: ["admin", "audit"] as const,
  scoreTransactions: (q: ScoreTransactionListQuery) =>
    [...auditKeys.all, "score-transactions", q] as const,
  artifactClaims: (q: ArtifactClaimListQuery) =>
    [...auditKeys.all, "artifact-claims", q] as const,
  bossEncounters: (q: BossEncounterListQuery) =>
    [...auditKeys.all, "boss-encounters", q] as const,
};

export function useScoreTransactionsList(
  query: ScoreTransactionListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: auditKeys.scoreTransactions(query),
    queryFn: () => getScoreTransactions(query),
    enabled,
  });
}

export function useArtifactClaimsList(
  query: ArtifactClaimListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: auditKeys.artifactClaims(query),
    queryFn: () => getArtifactClaims(query),
    enabled,
  });
}

export function useBossEncountersList(
  query: BossEncounterListQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: auditKeys.bossEncounters(query),
    queryFn: () => getBossEncounters(query),
    enabled,
  });
}
