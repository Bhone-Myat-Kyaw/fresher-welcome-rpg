import { Result, ok, err } from "@/shared/result.js";
import { ensureActiveSession } from "@/shared/session-guard.js";
import type { WorldEventBus } from "@/shared/world-events.js";
import type { ClaimArtifactResponse } from "@fresher/contracts";
import type { ArtifactRepository } from "@/modules/player/artifacts/artifact.repository.js";

export type { ClaimArtifactResponse } from "@fresher/contracts";

export type ArtifactError =
  | { readonly type: "SESSION_NOT_FOUND"; readonly sessionId: string }
  | { readonly type: "SESSION_EXPIRED"; readonly sessionId: string }
  | { readonly type: "EVENT_NOT_ACTIVE"; readonly eventId: string }
  | { readonly type: "ARTIFACT_SPAWN_NOT_FOUND"; readonly itemSpawnId: string }
  | { readonly type: "ARTIFACT_SPAWN_INACTIVE"; readonly itemSpawnId: string }
  | { readonly type: "NOT_AN_ARTIFACT"; readonly itemSpawnId: string }
  | { readonly type: "ARTIFACT_ALREADY_CLAIMED"; readonly itemSpawnId: string };

export type ClaimArtifactInput = {
  sessionId: string;
  itemSpawnId: string;
};

export type ArtifactServiceDeps = {
  repo: ArtifactRepository;
  worldEvents?: WorldEventBus | undefined;
  now?: () => Date;
};

export const createArtifactService = ({
  repo,
  worldEvents,
  now = () => new Date(),
}: ArtifactServiceDeps) => {
  const claimArtifact = async (
    input: ClaimArtifactInput,
  ): Promise<Result<ClaimArtifactResponse, ArtifactError>> => {
    const sessionResult = await ensureActiveSession(
      (sessionId) => repo.findSessionContext(sessionId),
      input.sessionId,
      now(),
    );
    if (!sessionResult.ok) {
      return sessionResult;
    }
    const sessionContext = sessionResult.data;

    const spawn = await repo.findItemSpawnById(input.itemSpawnId);
    if (!spawn) {
      return err({
        type: "ARTIFACT_SPAWN_NOT_FOUND",
        itemSpawnId: input.itemSpawnId,
      });
    }

    if (!spawn.isActive) {
      return err({ type: "ARTIFACT_SPAWN_INACTIVE", itemSpawnId: spawn.id });
    }

    if (spawn.itemDefinition.itemType !== "ARTIFACT") {
      return err({ type: "NOT_AN_ARTIFACT", itemSpawnId: spawn.id });
    }

    const idempotencyKey = `ARTIFACT_CLAIM:${sessionContext.eventId}:${spawn.id}`;

    const txResult = await repo.claimArtifactAtomically({
      eventId: sessionContext.eventId,
      participantId: sessionContext.participantId,
      itemSpawnId: spawn.id,
      itemDefinitionId: spawn.itemDefinition.id,
      points: spawn.itemDefinition.points,
      idempotencyKey,
    });

    if (!txResult.ok) {
      return err({ type: "ARTIFACT_ALREADY_CLAIMED", itemSpawnId: spawn.id });
    }


    worldEvents?.publish({
      type: "ARTIFACT_CLAIMED",
      eventId: sessionContext.eventId,
      artifactName: spawn.itemDefinition.name,

      claimedByName: sessionContext.participantDisplayName,
      remainingArtifacts: txResult.remainingArtifacts,
      claimedAt: txResult.claimedAt,
    });

    if (spawn.itemDefinition.points > 0) {
      worldEvents?.publish({
        type: "SCORE_UPDATED",
        eventId: sessionContext.eventId,
        eventParticipantId: sessionContext.participantId,
        displayName: sessionContext.participantDisplayName,
        delta: spawn.itemDefinition.points,
        scoreTotal: txResult.scoreTotal,
        sourceType: "ARTIFACT_CLAIM",
        sourceLabel: spawn.itemDefinition.name,
      });
    }

    return ok({
      claimId: txResult.claimId,
      itemSpawnId: spawn.id,
      artifact: {
        id: spawn.itemDefinition.id,
        name: spawn.itemDefinition.name,
        description: spawn.itemDefinition.description,
        pointsAwarded: spawn.itemDefinition.points,
        iconKey: spawn.itemDefinition.iconKey,
      },
      claimedByName: sessionContext.participantDisplayName,
      remainingArtifacts: txResult.remainingArtifacts,
      scoreTotal: txResult.scoreTotal,
      claimedAt: txResult.claimedAt.toISOString(),
    });
  };

  const listEventArtifacts = async (eventId: string) => {
    const status = await repo.getEventArtifactStatus(eventId);
    return ok(status);
  };

  return {
    claimArtifact,
    listEventArtifacts,
  };
};

export type ArtifactService = ReturnType<typeof createArtifactService>;
