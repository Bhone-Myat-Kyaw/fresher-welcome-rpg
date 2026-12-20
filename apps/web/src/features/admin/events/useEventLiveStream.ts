import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { eventsKeys } from "./hooks";
import { patchEventStats } from "./live-cache";
import type {
  ActivityItem,
  LiveFrameArtifactClaimed,
  LiveFrameConnected,
  LiveFrameEventStatusChanged,
  LiveFrameScoreUpdated,
  LiveFrameSessionEnded,
  LiveFrameSessionStarted,
} from "./live-types";
import { apiUrl } from "@/shared/api/client";

const ACTIVITY_BUFFER_SIZE = 25;

export type LiveConnectionState =
  "idle" | "connecting" | "connected" | "reconnecting" | "closed";

type ConnectionLifecycle =
  "connecting" | "connected" | "reconnecting" | "closed";

export type UseEventLiveStreamResult = {
  state: LiveConnectionState;
  activity: ActivityItem[];
  clearActivity: () => void;
};

export function useEventLiveStream(
  eventId: string | null,
): UseEventLiveStreamResult {
  const queryClient = useQueryClient();
  const [isVisible, setIsVisible] = useState(
    () => document.visibilityState === "visible",
  );
  const [connectionState, setConnectionState] =
    useState<ConnectionLifecycle>("connecting");
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [reconnectKey, setReconnectKey] = useState(0);



  const [prevEventId, setPrevEventId] = useState(eventId);
  if (prevEventId !== eventId) {
    setPrevEventId(eventId);
    setConnectionState("connecting");
    setActivity([]);
  }


  useEffect(() => {
    const onVis = () => {
      const visible = document.visibilityState === "visible";
      setIsVisible(visible);
      if (visible) {
        setConnectionState("connecting");
        setReconnectKey((k) => k + 1);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);


  useEffect(() => {
    if (!eventId || !isVisible) return;

    const es = new EventSource(
      apiUrl(`/api/admin/events/${eventId}/live`),
      {
        withCredentials: true,
      },
    );

    es.onopen = () => setConnectionState("connected");
    es.onerror = () => {
      setConnectionState(
        es.readyState === EventSource.CLOSED ? "closed" : "reconnecting",
      );
    };

    function pushActivity(item: Omit<ActivityItem, "id">) {
      const full: ActivityItem = { ...item, id: crypto.randomUUID() };
      setActivity((prev) => [full, ...prev].slice(0, ACTIVITY_BUFFER_SIZE));
    }

    function handleConnected(e: MessageEvent) {
      const frame = parseFrame<LiveFrameConnected>(e);
      if (!frame) return;
      patchEventStats(queryClient, eventId!, frame.stats);
    }

    function handleSessionStarted(e: MessageEvent) {
      const frame = parseFrame<LiveFrameSessionStarted>(e);
      if (!frame) return;
      patchEventStats(queryClient, eventId!, frame.stats);
      pushActivity({ receivedAt: new Date().toISOString(), frame });
    }

    function handleSessionEnded(e: MessageEvent) {
      const frame = parseFrame<LiveFrameSessionEnded>(e);
      if (!frame) return;
      patchEventStats(queryClient, eventId!, frame.stats);
      pushActivity({ receivedAt: new Date().toISOString(), frame });
    }

    function handleArtifactClaimed(e: MessageEvent) {
      const frame = parseFrame<LiveFrameArtifactClaimed>(e);
      if (!frame) return;
      patchEventStats(queryClient, eventId!, frame.stats);
      pushActivity({ receivedAt: new Date().toISOString(), frame });
    }

    function handleScoreUpdated(e: MessageEvent) {
      const frame = parseFrame<LiveFrameScoreUpdated>(e);
      if (!frame) return;
      pushActivity({ receivedAt: new Date().toISOString(), frame });
    }

    function handleEventStatusChanged(e: MessageEvent) {
      const frame = parseFrame<LiveFrameEventStatusChanged>(e);
      if (!frame) return;
      queryClient.invalidateQueries({ queryKey: eventsKeys.all });
      pushActivity({ receivedAt: new Date().toISOString(), frame });
    }

    function handleServerError(e: MessageEvent) {
      try {
        const payload = JSON.parse(e.data) as { code: string; message: string };
        console.warn("[admin/live] server error frame", payload);
        setConnectionState("closed");
      } catch {
        return;
      }
    }

    es.addEventListener("CONNECTED", handleConnected);
    es.addEventListener("SESSION_STARTED", handleSessionStarted);
    es.addEventListener("SESSION_ENDED", handleSessionEnded);
    es.addEventListener("ARTIFACT_CLAIMED", handleArtifactClaimed);
    es.addEventListener("SCORE_UPDATED", handleScoreUpdated);
    es.addEventListener("EVENT_STATUS_CHANGED", handleEventStatusChanged);
    es.addEventListener("ERROR", handleServerError);


    return () => {
      es.close();
    };
  }, [eventId, isVisible, reconnectKey, queryClient]);

  const state: LiveConnectionState =
    !eventId || !isVisible ? "idle" : connectionState;

  return {
    state,
    activity,
    clearActivity: () => setActivity([]),
  };
}

function parseFrame<T>(e: MessageEvent): T | null {
  try {
    return JSON.parse(e.data) as T;
  } catch (err) {
    console.warn("[admin/live] malformed frame", err, e.data);
    return null;
  }
}
