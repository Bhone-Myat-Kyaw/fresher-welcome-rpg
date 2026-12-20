import type { EventStatus, ScoreSourceType } from "@fresher/contracts";

export type ArtifactClaimedWorldEvent = {
  readonly type: "ARTIFACT_CLAIMED";
  readonly eventId: string;
  readonly artifactName: string;
  readonly claimedByName: string;
  readonly remainingArtifacts: number;
  readonly claimedAt: Date;
  readonly totalArtifactClaimed?: number; 
};

export type SessionStartedWorldEvent = {
  readonly type: "SESSION_STARTED";
  readonly eventId: string;
  readonly sessionId: string;
  readonly eventParticipantId: string;
  readonly displayName: string;
  readonly startedAt: Date;
  readonly activeSessionCount: number;
  readonly participantCount: number;
};

export type SessionEndedWorldEvent = {
  readonly type: "SESSION_ENDED";
  readonly eventId: string;
  readonly sessionId: string;
  readonly eventParticipantId: string;
  readonly displayName: string;
  readonly reason: "LOGOUT" | "EXPIRED" | "FORCED";
  readonly endedAt: Date;
  readonly activeSessionCount: number;
};

export type ScoreUpdatedWorldEvent = {
  readonly type: "SCORE_UPDATED";
  readonly eventId: string;
  readonly eventParticipantId: string;
  readonly displayName: string;
  readonly delta: number;
  readonly scoreTotal: number;
  readonly sourceType: ScoreSourceType;
  readonly sourceLabel: string;
};

export type EventStatusChangedWorldEvent = {
  readonly type: "EVENT_STATUS_CHANGED";
  readonly eventId: string;
  readonly status: EventStatus;
  readonly changedAt: Date;
};

export type WorldEvent =
  | ArtifactClaimedWorldEvent
  | SessionStartedWorldEvent
  | SessionEndedWorldEvent
  | ScoreUpdatedWorldEvent
  | EventStatusChangedWorldEvent;

export type WorldEventListener = (event: WorldEvent) => void;

export const createWorldEventBus = () => {
  const listeners = new Set<WorldEventListener>();

  const subscribe = (listener: WorldEventListener): (() => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

  const publish = (event: WorldEvent): void => {
    for (const listener of listeners) {
      listener(event);
    }
  };

  return { subscribe, publish };
};

export type WorldEventBus = ReturnType<typeof createWorldEventBus>;
