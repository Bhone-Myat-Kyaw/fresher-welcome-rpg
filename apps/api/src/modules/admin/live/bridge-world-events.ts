import type { WorldEventBus } from "@/shared/world-events.js";
import type { AdminLiveBus } from "./admin-live.bus.js";

export const bridgeWorldEventsToAdminLive = ({
  worldEvents,
  adminLiveBus,
}: {
  worldEvents: WorldEventBus;
  adminLiveBus: AdminLiveBus;
}): (() => void) => {
  return worldEvents.subscribe((event) => {
    switch (event.type) {
      case "ARTIFACT_CLAIMED":
        adminLiveBus.publish(event.eventId, {
          type: "ARTIFACT_CLAIMED",
          artifactName: event.artifactName,
          claimedByName: event.claimedByName,
          claimedAt: event.claimedAt.toISOString(),
          remainingArtifacts: event.remainingArtifacts,
          stats: {
            artifactClaimed: event.totalArtifactClaimed ?? 0,
          },
        });
        return;

      case "SESSION_STARTED":
        adminLiveBus.publish(event.eventId, {
          type: "SESSION_STARTED",
          sessionId: event.sessionId,
          eventParticipantId: event.eventParticipantId,
          displayName: event.displayName,
          startedAt: event.startedAt.toISOString(),
          stats: {
            activeSessionCount: event.activeSessionCount,
            participantCount: event.participantCount,
          },
        });
        return;

      case "SESSION_ENDED":
        adminLiveBus.publish(event.eventId, {
          type: "SESSION_ENDED",
          sessionId: event.sessionId,
          eventParticipantId: event.eventParticipantId,
          displayName: event.displayName,
          reason: event.reason,
          endedAt: event.endedAt.toISOString(),
          stats: {
            activeSessionCount: event.activeSessionCount,
          },
        });
        return;

      case "SCORE_UPDATED":
        adminLiveBus.publish(event.eventId, {
          type: "SCORE_UPDATED",
          eventParticipantId: event.eventParticipantId,
          displayName: event.displayName,
          delta: event.delta,
          scoreTotal: event.scoreTotal,
          sourceType: event.sourceType,
          sourceLabel: event.sourceLabel,
        });
        return;

      case "EVENT_STATUS_CHANGED":
        adminLiveBus.publish(event.eventId, {
          type: "EVENT_STATUS_CHANGED",
          eventId: event.eventId,
          status: event.status,
          changedAt: event.changedAt.toISOString(),
        });
        return;

      default: {
        const _exhaustive: never = event;
        return _exhaustive;
      }
    }
  });
};
