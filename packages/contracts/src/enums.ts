import { z } from "zod";

export const EVENT_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "ENDED",
  "ARCHIVED",
] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const PRIZE_AWARD_STATUSES = [
  "PENDING",
  "VERIFIED",
  "CLAIMED",
  "FORFEITED",
] as const;
export type PrizeAwardStatus = (typeof PRIZE_AWARD_STATUSES)[number];

export const ITEM_TYPES = ["NORMAL", "ARTIFACT"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const SCORE_SOURCE_TYPES = [
  "ITEM_COLLECTION",
  "ARTIFACT_CLAIM",
  "BOSS_REWARD",
] as const;
export type ScoreSourceType = (typeof SCORE_SOURCE_TYPES)[number];

export const BOSS_ENCOUNTER_STATUSES = ["IN_PROGRESS", "WON", "QUIT"] as const;
export type BossEncounterStatus = (typeof BOSS_ENCOUNTER_STATUSES)[number];

export const BOSS_ATTEMPT_RESULTS = ["WIN", "LOSS", "QUIT"] as const;
export type BossAttemptResult = (typeof BOSS_ATTEMPT_RESULTS)[number];

export const CHARACTER_PRESETS = ["student_a", "student_b"] as const;
export type CharacterPreset = (typeof CHARACTER_PRESETS)[number];


export const MAX_ATTEMPT_SCORE = 1_000_000;

export const eventStatusSchema = z.enum(EVENT_STATUSES);
export const prizeAwardStatusSchema = z.enum(PRIZE_AWARD_STATUSES);
export const itemTypeSchema = z.enum(ITEM_TYPES);
export const scoreSourceTypeSchema = z.enum(SCORE_SOURCE_TYPES);
export const bossEncounterStatusSchema = z.enum(BOSS_ENCOUNTER_STATUSES);
export const characterPresetSchema = z.enum(CHARACTER_PRESETS);
