import { WorldEventBus } from "@/shared/world-events.js";
import { Result, ok, err } from "../../../shared/result.js";
import {
  ensureActiveSession,
  ensureSession,
} from "../../../shared/session-guard.js";
import { MAX_ATTEMPT_SCORE } from "./boss.constants.js";
import type {
  EnterBossResponse,
  EventBossesResponse,
  QuitBossResponse,
  RetryBossResponse,
  WinBossResponse,
} from "@fresher/contracts";
import type { BossRepository } from "./boss.repository.js";

export type {
  ConsumedItemDto,
  EnterBossResponse,
  EventBossesResponse,
  QuitBossResponse,
  RetryBossResponse,
  WinBossResponse,
} from "@fresher/contracts";

export type BossError =
  | { readonly type: "SESSION_NOT_FOUND"; readonly sessionId: string }
  | { readonly type: "SESSION_EXPIRED"; readonly sessionId: string }
  | { readonly type: "EVENT_NOT_ACTIVE"; readonly eventId: string }
  | { readonly type: "BOSS_NOT_FOUND"; readonly bossId: string }
  | {
      readonly type: "BOSS_REQUIREMENTS_NOT_MET";
      readonly requiredScore: number;
      readonly currentScore: number;
      readonly requiredArtifacts: number;
      readonly currentArtifacts: number;
    }
  | { readonly type: "ENCOUNTER_NOT_FOUND"; readonly encounterId: string }
  | { readonly type: "ENCOUNTER_FORBIDDEN"; readonly encounterId: string }
  | {
      readonly type: "ENCOUNTER_NOT_IN_PROGRESS";
      readonly encounterId: string;
      readonly status: string;
    }
  | {
      readonly type: "EVENT_NOT_FOUND";
      readonly eventId: string;
    };

export type EnterBossInput = {
  sessionId: string;
  bossId: string;
};

export type RetryBossInput = {
  sessionId: string;
  encounterId: string;
};

export type QuitBossInput = {
  sessionId: string;
  encounterId: string;
};

export type WinBossInput = {
  sessionId: string;
  encounterId: string;
  attemptScore: number;
};

export type GetEventBossesInput = {
  eventId: string;
};

export type BossServiceDeps = {
  repo: BossRepository;
  now?: () => Date;
  worldEvents?: WorldEventBus | undefined;
};

export const createBossService = ({
  repo,
  now = () => new Date(),
  worldEvents,
}: BossServiceDeps) => {
  const enterBoss = async (
    input: EnterBossInput,
  ): Promise<Result<EnterBossResponse, BossError>> => {
    const currentTime = now();
    const sessionResult = await ensureActiveSession(
      (sessionId) => repo.findSessionContext(sessionId),
      input.sessionId,
      currentTime,
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionCtx = sessionResult.data;

    const boss = await repo.findBossById(input.bossId);
    if (!boss) {
      return err({ type: "BOSS_NOT_FOUND", bossId: input.bossId });
    }


    const existing = await repo.findInProgressEncounter(
      sessionCtx.participantId,
      boss.id,
    );
    if (existing) {
      const latestAttempt = existing.attempts[0]?.attemptNumber ?? 1;
      return ok({
        encounter: {
          id: existing.id,
          bossId: boss.id,
          bossName: boss.name,
          status: "IN_PROGRESS",
          attemptNumber: latestAttempt,
        },
        consumedItems: existing.consumedItems.map((ci) => ({
          itemDefinitionId: ci.itemDefinitionId,
          name: ci.itemDefinition.name,
          quantity: ci.quantity,
        })),
        resumedExisting: true,
      });
    }


    const currentArtifacts = await repo.countParticipantArtifactsInEvent(
      sessionCtx.eventId,
      sessionCtx.participantId,
    );

    if (
      sessionCtx.scoreTotal < boss.minimumScore ||
      currentArtifacts < boss.minimumArtifactCount
    ) {
      return err({
        type: "BOSS_REQUIREMENTS_NOT_MET",
        requiredScore: boss.minimumScore,
        currentScore: sessionCtx.scoreTotal,
        requiredArtifacts: boss.minimumArtifactCount,
        currentArtifacts,
      });
    }

    const entered = await repo.enterEncounterAtomically(
      sessionCtx.participantId,
      boss.id,
      currentTime,
    );

    return ok({
      encounter: {
        id: entered.encounter.id,
        bossId: boss.id,
        bossName: boss.name,
        status: "IN_PROGRESS",
        attemptNumber: entered.attempt.attemptNumber,
      },
      consumedItems: entered.consumedItems,
      resumedExisting: false,
    });
  };

  const retryEncounter = async (
    input: RetryBossInput,
  ): Promise<Result<RetryBossResponse, BossError>> => {
    const currentTime = now();
    const sessionResult = await ensureSession(
      (sessionId) => repo.findSessionContext(sessionId),
      input.sessionId,
      currentTime,
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionCtx = sessionResult.data;

    const encounter = await repo.findEncounterById(input.encounterId);
    if (!encounter) {
      return err({
        type: "ENCOUNTER_NOT_FOUND",
        encounterId: input.encounterId,
      });
    }
    if (encounter.eventParticipantId !== sessionCtx.participantId) {
      return err({ type: "ENCOUNTER_FORBIDDEN", encounterId: encounter.id });
    }
    if (encounter.status !== "IN_PROGRESS") {
      return err({
        type: "ENCOUNTER_NOT_IN_PROGRESS",
        encounterId: encounter.id,
        status: encounter.status,
      });
    }

    const currentAttemptNumber = encounter.attempts[0]?.attemptNumber ?? 1;
    const nextAttempt = await repo.retryEncounterAtomically(
      encounter.id,
      currentAttemptNumber + 1,
      currentTime,
    );

    return ok({
      encounterId: encounter.id,
      status: "IN_PROGRESS",
      attemptNumber: nextAttempt.attemptNumber,
    });
  };

  const quitEncounter = async (
    input: QuitBossInput,
  ): Promise<Result<QuitBossResponse, BossError>> => {
    const currentTime = now();
    const sessionResult = await ensureSession(
      (sessionId) => repo.findSessionContext(sessionId),
      input.sessionId,
      currentTime,
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionCtx = sessionResult.data;

    const encounter = await repo.findEncounterById(input.encounterId);
    if (!encounter) {
      return err({
        type: "ENCOUNTER_NOT_FOUND",
        encounterId: input.encounterId,
      });
    }
    if (encounter.eventParticipantId !== sessionCtx.participantId) {
      return err({ type: "ENCOUNTER_FORBIDDEN", encounterId: encounter.id });
    }
    if (encounter.status !== "IN_PROGRESS") {
      return err({
        type: "ENCOUNTER_NOT_IN_PROGRESS",
        encounterId: encounter.id,
        status: encounter.status,
      });
    }

    await repo.quitEncounterAtomically(encounter.id, currentTime);

    return ok({
      encounterId: encounter.id,
      status: "QUIT",
    });
  };

  const submitWin = async (
    input: WinBossInput,
  ): Promise<Result<WinBossResponse, BossError>> => {
    const currentTime = now();
    const sessionResult = await ensureActiveSession(
      (sessionId) => repo.findSessionContext(sessionId),
      input.sessionId,
      currentTime,
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionCtx = sessionResult.data;

    const encounter = await repo.findEncounterById(input.encounterId);
    if (!encounter) {
      return err({
        type: "ENCOUNTER_NOT_FOUND",
        encounterId: input.encounterId,
      });
    }
    if (encounter.eventParticipantId !== sessionCtx.participantId) {
      return err({ type: "ENCOUNTER_FORBIDDEN", encounterId: encounter.id });
    }
    if (encounter.status !== "IN_PROGRESS") {
      return err({
        type: "ENCOUNTER_NOT_IN_PROGRESS",
        encounterId: encounter.id,
        status: encounter.status,
      });
    }

    const attemptScore = Number.isFinite(input.attemptScore)
      ? Math.min(
          MAX_ATTEMPT_SCORE,
          Math.max(0, Math.round(input.attemptScore)),
        )
      : 0;
    const idempotencyKey = `BOSS_REWARD:${sessionCtx.participantId}:${encounter.bossId}`;

    const result = await repo.completeEncounterWinAtomically(
      {
        encounterId: encounter.id,
        participantId: sessionCtx.participantId,
        bossId: encounter.bossId,
        rewardPoints: encounter.boss.rewardPoints,
        attemptScore,
        idempotencyKey,
      },
      currentTime,
    );

    if (result.pointsAwarded > 0) {
      worldEvents?.publish({
        type: "SCORE_UPDATED",
        eventId: sessionCtx.eventId,
        eventParticipantId: sessionCtx.participantId,
        displayName: sessionCtx.participantDisplayName,
        delta: result.pointsAwarded,
        scoreTotal: result.scoreTotal,
        sourceType: "BOSS_REWARD",
        sourceLabel: encounter.boss.name,
      });
    }

    return ok({
      encounterId: encounter.id,
      status: "WON",
      rewardGranted: result.rewardGranted,
      rewardPointsAwarded: result.rewardPointsAwarded,
      attemptScoreAwarded: result.attemptScoreAwarded,
      pointsAwarded: result.pointsAwarded,
      scoreTotal: result.scoreTotal,
    });
  };

  const getEventBosses = async (
    input: GetEventBossesInput,
  ): Promise<Result<EventBossesResponse, BossError>> => {
    const event = await repo.findEventById(input.eventId);

    if (!event) {
      return {
        ok: false,
        error: {
          type: "EVENT_NOT_FOUND",
          eventId: input.eventId,
        },
      };
    }

    const rows = await repo.findBossesByEventId(input.eventId);
    const bosses = rows.map((boss) => ({
      bossId: boss.id,
      name: boss.name,
      minimumScore: boss.minimumScore,
      minimumArtifactCount: boss.minimumArtifactCount,
      rewardPoints: boss.rewardPoints,
    }));

    return ok({ eventId: input.eventId, bosses });
  };
  return {
    enterBoss,
    retryEncounter,
    quitEncounter,
    submitWin,
    getEventBosses,
  };
};

export type BossService = ReturnType<typeof createBossService>;
