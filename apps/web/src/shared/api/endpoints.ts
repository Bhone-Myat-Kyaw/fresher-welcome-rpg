import {
  artifactClaimedSseEventSchema,
  claimArtifactResponseSchema,
  collectItemResponseSchema,
  endSessionResponseSchema,
  enterBossResponseSchema,
  eventArtifactsResponseSchema,
  eventBossesResponseSchema,
  healthResponseSchema,
  heartbeatResponseSchema,
  joinSessionResponseSchema,
  leaderboardResponseSchema,
  mapSpawnsResponseSchema,
  progressionResponseSchema,
  quitBossResponseSchema,
  resumeSessionResponseSchema,
  retryBossResponseSchema,
  winBossResponseSchema,
  worldConnectedSseEventSchema,
} from "@fresher/contracts";
import type {
  ArtifactClaimedSseEvent,
  ClaimArtifactBody,
  ClaimArtifactResponse,
  CollectItemBody,
  CollectItemResponse,
  EndSessionResponse,
  EnterBossBody,
  EnterBossResponse,
  EventArtifactsResponse,
  EventBossesResponse,
  HeartbeatResponse,
  HealthResponse,
  JoinEventBodyInput,
  JoinSessionResponse,
  LeaderboardResponse,
  MapSpawnsResponse,
  ProgressionResponse,
  QuitBossResponse,
  ResumeSessionBody,
  ResumeSessionResponse,
  RetryBossResponse,
  WinBossResponse,
} from "@fresher/contracts";
import { apiFetch, apiUrl } from "./client.js";

export type {
  ArtifactClaimedSseEvent,
  ArtifactSpawnDto,
  BossEncounterStatus,
  BossSummaryDto,
  CharacterPreset,
  ClaimArtifactBody,
  ClaimArtifactResponse,
  CollectItemBody,
  CollectItemResponse,
  EndSessionResponse,
  EnterBossBody,
  EnterBossResponse,
  EventArtifactsResponse,
  EventBossesResponse,
  HeartbeatResponse,
  HealthResponse,
  InventoryItemDto,
  JoinSessionResponse,
  LeaderboardEntryDto,
  LeaderboardResponse,
  MapSpawnDto,
  MapSpawnsResponse,
  ParticipantDto,
  ProgressionResponse,
  QuitBossResponse,
  ResumeSessionBody,
  ResumeSessionResponse,
  RetryBossResponse,
  SessionDto,
  WinBossResponse,
} from "@fresher/contracts";

export type JoinSessionBody = JoinEventBodyInput;





export function getHealth(): Promise<HealthResponse> {
  return apiFetch("/health", {
    method: "GET",
    schema: healthResponseSchema,
  });
}





export function joinSession(
  body: JoinSessionBody,
): Promise<JoinSessionResponse> {
  return apiFetch("/api/sessions", {
    method: "POST",
    body,
    schema: joinSessionResponseSchema,
  });
}

export function resumeSession(
  body: ResumeSessionBody,
): Promise<ResumeSessionResponse> {
  return apiFetch("/api/sessions/resume", {
    method: "POST",
    body,
    schema: resumeSessionResponseSchema,
  });
}

export function sendHeartbeat(sessionId: string): Promise<HeartbeatResponse> {
  return apiFetch(`/api/sessions/${sessionId}/heartbeat`, {
    method: "POST",
    schema: heartbeatResponseSchema,
  });
}

export function endSession(sessionId: string): Promise<EndSessionResponse> {
  return apiFetch(`/api/sessions/${sessionId}`, {
    method: "DELETE",
    schema: endSessionResponseSchema,
  });
}





export function getMapSpawns(
  eventId: string,
  mapKey?: string,
): Promise<MapSpawnsResponse> {
  return apiFetch(`/api/spawns/event/${eventId}`, {
    method: "GET",
    query: { mapKey },
    schema: mapSpawnsResponseSchema,
  });
}





export function getProgression(
  sessionId: string,
): Promise<ProgressionResponse> {
  return apiFetch(`/api/progression/${sessionId}`, {
    method: "GET",
    schema: progressionResponseSchema,
  });
}

export function collectNormalItem(
  body: CollectItemBody,
): Promise<CollectItemResponse> {
  return apiFetch("/api/progression/collect", {
    method: "POST",
    body,
    schema: collectItemResponseSchema,
  });
}





export function getEventArtifacts(
  eventId: string,
): Promise<EventArtifactsResponse> {
  return apiFetch(`/api/artifacts/event/${eventId}`, {
    method: "GET",
    schema: eventArtifactsResponseSchema,
  });
}

export function claimArtifact(
  body: ClaimArtifactBody,
): Promise<ClaimArtifactResponse> {
  return apiFetch("/api/artifacts/claim", {
    method: "POST",
    body,
    schema: claimArtifactResponseSchema,
  });
}





export function enterBossEncounter(
  body: EnterBossBody,
): Promise<EnterBossResponse> {
  return apiFetch("/api/boss-encounters/enter", {
    method: "POST",
    body,
    schema: enterBossResponseSchema,
  });
}

export function retryBossEncounter(
  encounterId: string,
  sessionId: string,
): Promise<RetryBossResponse> {
  return apiFetch(`/api/boss-encounters/${encounterId}/retry`, {
    method: "POST",
    body: { sessionId },
    schema: retryBossResponseSchema,
  });
}

export function quitBossEncounter(
  encounterId: string,
  sessionId: string,
): Promise<QuitBossResponse> {
  return apiFetch(`/api/boss-encounters/${encounterId}/quit`, {
    method: "POST",
    body: { sessionId },
    schema: quitBossResponseSchema,
  });
}

export function winBossEncounter(
  encounterId: string,
  sessionId: string,
  attemptScore: number,
): Promise<WinBossResponse> {
  return apiFetch(`/api/boss-encounters/${encounterId}/win`, {
    method: "POST",
    body: { sessionId, attemptScore },
    schema: winBossResponseSchema,
  });
}

export function getEventBosses(eventId: string): Promise<EventBossesResponse> {
  return apiFetch(`/api/boss-encounters/events/${eventId}`, {
    method: "GET",
    schema: eventBossesResponseSchema,
  });
}





export function getEventLeaderboard(
  eventId: string,
  limit = 20,
): Promise<LeaderboardResponse> {
  return apiFetch(`/api/leaderboard/event/${eventId}`, {
    method: "GET",
    query: { limit },
    schema: leaderboardResponseSchema,
  });
}





function parseJson(data: string): unknown {
  try {
    return JSON.parse(data) as unknown;
  } catch {
    return null;
  }
}

export function subscribeToWorldEvents(
  eventId: string,
  handlers: {
    onConnected?: (payload: { eventId: string }) => void;
    onArtifactClaimed?: (payload: ArtifactClaimedSseEvent) => void;
    onError?: (err: Event) => void;
  },
): () => void {
  const source = new EventSource(
    apiUrl(`/api/world-events/stream/${eventId}`),
  );

  source.addEventListener("CONNECTED", (event: MessageEvent) => {
    const connected = worldConnectedSseEventSchema.safeParse(
      parseJson(event.data),
    );
    if (connected.success) {
      handlers.onConnected?.(connected.data);
    }
  });

  source.addEventListener("ARTIFACT_CLAIMED", (event: MessageEvent) => {
    const claimed = artifactClaimedSseEventSchema.safeParse(
      parseJson(event.data),
    );
    if (claimed.success) {
      handlers.onArtifactClaimed?.(claimed.data);
    }
  });

  source.onerror = (err) => {
    handlers.onError?.(err);
  };


  return () => {
    source.close();
  };
}
