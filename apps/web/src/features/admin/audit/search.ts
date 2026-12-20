import type { BossEncounterStatus, ScoreSourceType } from "@/shared/types/domain";

export const AUDIT_TABS = [
  "score-transactions",
  "artifact-claims",
  "boss-encounters",
] as const;
export type AuditTab = (typeof AUDIT_TABS)[number];

export const SCORE_SOURCE_TYPES: readonly ScoreSourceType[] = [
  "ITEM_COLLECTION",
  "ARTIFACT_CLAIM",
  "BOSS_REWARD",
];

export const BOSS_STATUSES: readonly BossEncounterStatus[] = [
  "IN_PROGRESS",
  "WON",
  "QUIT",
];



export type AuditSearchParams = {
  tab: AuditTab;
  page: number;
  participantId?: string;
  sourceType?: ScoreSourceType;
  idempotencyKey?: string;
  bossStatus?: BossEncounterStatus;
};
