import { err, ok, type Result } from "./result.js";

export type SessionGuardError =
  | { readonly type: "SESSION_NOT_FOUND"; readonly sessionId: string }
  | { readonly type: "SESSION_EXPIRED"; readonly sessionId: string }
  | { readonly type: "EVENT_NOT_ACTIVE"; readonly eventId: string };

export type SessionGuardContext = {
  readonly sessionId: string;
  readonly expiresAt: Date;
  readonly participantId: string;
  readonly eventId: string;
  readonly eventStatus: string;
};

export type LoadSessionContext<TContext extends SessionGuardContext> = (
  sessionId: string,
) => Promise<TContext | null>;

export const ensureSession = async <TContext extends SessionGuardContext>(
  loadSession: LoadSessionContext<TContext>,
  sessionId: string,
  now: Date,
): Promise<Result<TContext, SessionGuardError>> => {
  const session = await loadSession(sessionId);
  if (!session) {
    return err({ type: "SESSION_NOT_FOUND", sessionId });
  }

  if (session.expiresAt.getTime() <= now.getTime()) {
    return err({ type: "SESSION_EXPIRED", sessionId });
  }

  return ok(session);
};

export const ensureActiveSession = async <
  TContext extends SessionGuardContext,
>(
  loadSession: LoadSessionContext<TContext>,
  sessionId: string,
  now: Date,
): Promise<Result<TContext, SessionGuardError>> => {
  const sessionResult = await ensureSession(loadSession, sessionId, now);
  if (!sessionResult.ok) {
    return sessionResult;
  }

  if (sessionResult.data.eventStatus !== "ACTIVE") {
    return err({
      type: "EVENT_NOT_ACTIVE",
      eventId: sessionResult.data.eventId,
    });
  }

  return sessionResult;
};
