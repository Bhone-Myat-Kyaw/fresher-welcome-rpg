import { Result, ok, err } from "@/shared/result.js";
import { SESSION_CONFIG } from "@/config/game.config.js";
import type {
  GameSessionRecord,
  ParticipantRecord,
  SessionRepository,
} from "@/modules/player/sessions/session.repository.js";
import crypto from "crypto";
import type { WorldEventBus } from "@/shared/world-events";
import type {
  EndSessionResponse,
  HeartbeatResponse,
  JoinSessionResponse,
  ResumeSessionResponse,
} from "@fresher/contracts";

export type {
  EndSessionResponse,
  HeartbeatResponse,
  JoinSessionResponse,
  ResumeSessionResponse,
} from "@fresher/contracts";

export type SessionError =
  | { readonly type: "EVENT_NOT_FOUND"; readonly eventId: string }
  | {
      readonly type: "EVENT_NOT_ACTIVE";
      readonly eventId: string;
      readonly status: string;
    }
  | { readonly type: "DISPLAY_NAME_TAKEN"; readonly displayName: string }
  | {
      readonly type: "ADMISSION_ID_ALREADY_REGISTERED";
      readonly admissionId: string;
    }
  | { readonly type: "PARTICIPANT_NOT_FOUND"; readonly participantId: string }
  | { readonly type: "INVALID_RECOVERY_TOKEN" }
  | { readonly type: "SESSION_NOT_FOUND"; readonly sessionId: string }
  | { readonly type: "SESSION_EXPIRED"; readonly sessionId: string };

export type JoinEventInput = {
  eventId: string;
  displayName: string;
  admissionId?: string | undefined;
  characterPreset: string;
};

export type ResumeSessionInput = {
  participantId: string;
  recoveryToken: string;
};

type SessionResponseBase = ResumeSessionResponse;

export type SessionServiceDeps = {
  repo: SessionRepository;
  now?: () => Date;
  ttlMs?: number;
  worldEvents?: WorldEventBus | undefined;
};

const generateRecoveryToken = (): string =>
  crypto.randomBytes(32).toString("hex");

const hashRecoveryToken = (token: string): string =>
  crypto.createHash("sha256").update(token).digest("hex");

const verifyRecoveryToken = (rawToken: string, storedHash: string): boolean => {
  const incomingHash = hashRecoveryToken(rawToken);
  const a = Buffer.from(incomingHash, "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};
const toSessionResponseBase = (
  participant: ParticipantRecord,
  session: GameSessionRecord,
): SessionResponseBase => {
  return {
    participant: {
      id: participant.id,
      eventId: participant.eventId,
      displayName: participant.displayName,
      admissionId: participant.admissionId,
      characterPreset: participant.characterPreset,
      scoreTotal: participant.scoreTotal,
    },
    session: {
      id: session.id,
      lastSeenAt: session.lastSeenAt.toISOString(),
      expiresAt: session.expiresAt.toISOString(),
      heartbeatIntervalMs: SESSION_CONFIG.heartbeatIntervalMs,
    },
  };
};

export const createSessionService = ({
  repo,
  now = () => new Date(),
  ttlMs = SESSION_CONFIG.ttlMs,
  worldEvents,
}: SessionServiceDeps) => {
  const joinEvent = async (
    input: JoinEventInput,
  ): Promise<Result<JoinSessionResponse, SessionError>> => {

    const event = await repo.findEventById(input.eventId);

    if (!event) {
      return err({ type: "EVENT_NOT_FOUND", eventId: input.eventId });
    }

    if (event.status !== "ACTIVE") {
      return err({
        type: "EVENT_NOT_ACTIVE",
        eventId: event.id,
        status: event.status,
      });
    }

    const currentTime = now();
    const expiresAt = new Date(currentTime.getTime() + ttlMs);
    const rawToken = generateRecoveryToken();
    const tokenHash = hashRecoveryToken(rawToken);

    const created = await repo.createParticipantWithSession({
      eventId: event.id,
      displayName: input.displayName.trim(),
      admissionId: input.admissionId?.trim() || undefined,
      characterPreset: input.characterPreset,
      recoveryTokenHash: tokenHash,
      now: currentTime,
      expiresAt,
    });

    if (!created.ok) {
      if (created.conflict === "ADMISSION_ID") {
        return err({
          type: "ADMISSION_ID_ALREADY_REGISTERED",
          admissionId: input.admissionId ?? "",
        });
      }

      return err({
        type: "DISPLAY_NAME_TAKEN",
        displayName: input.displayName,
      });
    }

    worldEvents?.publish({
      type: "SESSION_STARTED",
      eventId: event.id,
      sessionId: created.session.id,
      eventParticipantId: created.participant.id,
      displayName: created.participant.displayName,
      startedAt: currentTime,
      activeSessionCount: created.activeSessionCount,
      participantCount: created.participantCount,
    });

    return ok({
      ...toSessionResponseBase(created.participant, created.session),
      recoveryToken: rawToken,
    });
  };

  const resumeSession = async (
    input: ResumeSessionInput,
  ): Promise<Result<ResumeSessionResponse, SessionError>> => {

    const participant = await repo.findParticipantWithActiveCredential(
      input.participantId,
    );

    if (!participant) {
      return err({
        type: "PARTICIPANT_NOT_FOUND",
        participantId: input.participantId,
      });
    }

    const activeCredential = participant.credentials[0];
    if (
      !activeCredential ||
      !verifyRecoveryToken(
        input.recoveryToken,
        activeCredential.recoveryTokenHash,
      )
    ) {
      return err({ type: "INVALID_RECOVERY_TOKEN" });
    }

    const event = await repo.findEventById(participant.eventId);

    if (!event || event.status !== "ACTIVE") {
      return err({
        type: "EVENT_NOT_ACTIVE",
        eventId: participant.eventId,
        status: event?.status ?? "UNKNOWN",
      });
    }

    const currentTime = now();
    const expiresAt = new Date(currentTime.getTime() + ttlMs);


    const resumed = await repo.resumeSession(
      participant.id,
      currentTime,
      expiresAt,
    );

    worldEvents?.publish({
      type: "SESSION_STARTED",
      eventId: participant.eventId,
      sessionId: resumed.session.id,
      eventParticipantId: participant.id,
      displayName: participant.displayName,
      startedAt: currentTime,
      activeSessionCount: resumed.activeSessionCount,
      participantCount: resumed.participantCount,
    });

    return ok(toSessionResponseBase(participant, resumed.session));
  };

  const heartbeat = async (
    sessionId: string,
  ): Promise<Result<HeartbeatResponse, SessionError>> => {
    const currentTime = now();
    const session = await repo.findSessionById(sessionId);

    if (!session) {
      return err({ type: "SESSION_NOT_FOUND", sessionId });
    }


    if (session.expiresAt.getTime() <= currentTime.getTime()) {
      await repo.deleteSession(sessionId, currentTime);
      return err({ type: "SESSION_EXPIRED", sessionId });
    }

    const nextExpiresAt = new Date(currentTime.getTime() + ttlMs);
    const updated = await repo.renewSession(
      sessionId,
      currentTime,
      nextExpiresAt,
    );

    return ok({
      sessionId: updated.id,
      expiresAt: updated.expiresAt.toISOString(),
    });
  };

  const endSession = async (
    sessionId: string,
  ): Promise<Result<EndSessionResponse, never>> => {
    const ended = await repo.deleteSession(sessionId, new Date());

    if (ended) {
      worldEvents?.publish({
        type: "SESSION_ENDED",
        eventId: ended.eventId,
        sessionId: ended.sessionId,
        eventParticipantId: ended.eventParticipantId,
        displayName: ended.displayName,
        reason: "LOGOUT",
        endedAt: now(),
        activeSessionCount: ended.activeSessionCount,
      });
    }
    return ok({ ended: true });
  };

  const cleanupExpiredSessions = async (): Promise<number> => {
    const currentTime = now();
    const expired = await repo.deleteExpiredSessions(currentTime);

    for (const session of expired) {
      worldEvents?.publish({
        type: "SESSION_ENDED",
        eventId: session.eventId,
        sessionId: session.sessionId,
        eventParticipantId: session.eventParticipantId,
        displayName: session.displayName,
        reason: "EXPIRED",
        endedAt: currentTime,
        activeSessionCount: session.activeSessionCount,
      });
    }

    return expired.length;
  };

  return {
    joinEvent,
    resumeSession,
    heartbeat,
    endSession,
    cleanupExpiredSessions,
  };
};

export type SessionService = ReturnType<typeof createSessionService>;
