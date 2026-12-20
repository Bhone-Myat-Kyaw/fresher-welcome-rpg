import { useEffect, useState } from "react";
import { sendHeartbeat } from "@/shared/api/endpoints";
import { getApiErrorMessage, isSessionExpiredError } from "@/shared/api/client";
import { DEFAULT_HEARTBEAT_INTERVAL_MS } from "../constants";

export interface UseHeartbeatOptions {
  sessionId: string | null;
  intervalMs?: number | undefined;
}

export interface UseHeartbeatResult {
  heartbeatError: string | null;
}

export function useHeartbeat({
  sessionId,
  intervalMs,
}: UseHeartbeatOptions): UseHeartbeatResult {
  const [heartbeatError, setHeartbeatError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    let cancelled = false;
    let inFlight = false;
    const periodMs =
      intervalMs && intervalMs > 0
        ? intervalMs
        : DEFAULT_HEARTBEAT_INTERVAL_MS;

    const sendBeat = (): void => {
      if (inFlight) return;
      inFlight = true;

      void (async () => {
        try {
          await sendHeartbeat(sessionId);
          if (cancelled) return;
          setHeartbeatError(null);
        } catch (error) {
          if (cancelled || isSessionExpiredError(error)) return;
          setHeartbeatError(
            getApiErrorMessage(error, "Unable to reach game server"),
          );
        } finally {
          inFlight = false;
        }
      })();
    };

    const timerId = window.setInterval(sendBeat, periodMs);

    return () => {
      cancelled = true;
      window.clearInterval(timerId);
    };
  }, [sessionId, intervalMs]);

  return { heartbeatError };
}
