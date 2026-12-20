import { WorldEventBus } from "@/shared/world-events.js";
import { Result, ok, err } from "../../../shared/result.js";
import {
  ensureActiveSession,
  ensureSession,
} from "@/shared/session-guard.js";
import type { CollectItemResponse, ProgressionResponse } from "@fresher/contracts";
import type { ProgressionRepository } from "./progression.repository.js";

export type { CollectItemResponse } from "@fresher/contracts";

export type ProgressionError =
  | { readonly type: "SESSION_NOT_FOUND"; readonly sessionId: string }
  | { readonly type: "SESSION_EXPIRED"; readonly sessionId: string }
  | { readonly type: "EVENT_NOT_ACTIVE"; readonly eventId: string }
  | { readonly type: "ITEM_SPAWN_NOT_FOUND"; readonly itemSpawnId: string }
  | { readonly type: "ITEM_SPAWN_INACTIVE"; readonly itemSpawnId: string }
  | { readonly type: "NOT_A_NORMAL_ITEM"; readonly itemSpawnId: string }
  | { readonly type: "ITEM_ALREADY_COLLECTED"; readonly itemSpawnId: string }
  | { readonly type: "PARTICIPANT_NOT_FOUND"; readonly participantId: string };

export type CollectItemInput = {
  sessionId: string;
  itemSpawnId: string;
};

export type ProgressionServiceDeps = {
  repo: ProgressionRepository;
  now?: () => Date;
  worldEvents?: WorldEventBus | undefined;
};

export const createProgressionService = ({
  repo,
  now = () => new Date(),
  worldEvents,
}: ProgressionServiceDeps) => {
  const collectNormalItem = async (
    input: CollectItemInput,
  ): Promise<Result<CollectItemResponse, ProgressionError>> => {
    const sessionResult = await ensureActiveSession(
      (sessionId) => repo.findSessionContext(sessionId),
      input.sessionId,
      now(),
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionCtx = sessionResult.data;

    const spawn = await repo.findItemSpawnById(input.itemSpawnId);
    if (!spawn) {
      return err({
        type: "ITEM_SPAWN_NOT_FOUND",
        itemSpawnId: input.itemSpawnId,
      });
    }

    if (!spawn.isActive) {
      return err({ type: "ITEM_SPAWN_INACTIVE", itemSpawnId: spawn.id });
    }

    if (spawn.itemDefinition.itemType !== "NORMAL") {
      return err({ type: "NOT_A_NORMAL_ITEM", itemSpawnId: spawn.id });
    }

    const idempotencyKey = `ITEM_COLLECTION:${sessionCtx.participantId}:${spawn.id}`;

    const txResult = await repo.collectNormalItem({
      participantId: sessionCtx.participantId,
      itemSpawnId: spawn.id,
      itemDefinitionId: spawn.itemDefinition.id,
      points: spawn.itemDefinition.points,
      idempotencyKey,
    });

    if (!txResult.ok) {
      return err({ type: "ITEM_ALREADY_COLLECTED", itemSpawnId: spawn.id });
    }

    if (spawn.itemDefinition.points > 0) {
      worldEvents?.publish({
        type: "SCORE_UPDATED",
        eventId: sessionCtx.eventId,
        eventParticipantId: sessionCtx.participantId,
        displayName: sessionCtx.participantDisplayName,
        delta: spawn.itemDefinition.points,
        scoreTotal: txResult.scoreTotal,
        sourceType: "ITEM_COLLECTION",
        sourceLabel: spawn.itemDefinition.name,
      });
    }

    return ok({
      itemSpawnId: spawn.id,
      item: {
        id: spawn.itemDefinition.id,
        name: spawn.itemDefinition.name,
        description: spawn.itemDefinition.description,
        iconKey: spawn.itemDefinition.iconKey,
        pointsAwarded: spawn.itemDefinition.points,
      },
      inventoryQuantity: txResult.inventoryQuantity,
      scoreTotal: txResult.scoreTotal,
      collectedAt: txResult.collectedAt.toISOString(),
    });
  };

  const getProgressionBySession = async (
    sessionId: string,
  ): Promise<Result<ProgressionResponse, ProgressionError>> => {
    const sessionResult = await ensureSession(
      (sessionId) => repo.findSessionContext(sessionId),
      sessionId,
      now(),
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionCtx = sessionResult.data;

    const progression = await repo.getParticipantProgression(
      sessionCtx.participantId,
    );
    if (!progression) {
      return err({
        type: "PARTICIPANT_NOT_FOUND",
        participantId: sessionCtx.participantId,
      });
    }

    return ok(progression);
  };

  return {
    collectNormalItem,
    getProgressionBySession,
  };
};

export type ProgressionService = ReturnType<typeof createProgressionService>;
