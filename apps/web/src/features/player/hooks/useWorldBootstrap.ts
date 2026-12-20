import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getEventBosses,
  getMapSpawns,
  getProgression,
} from "@/shared/api/endpoints";
import {
  BOSS_GATE_POSITION,
  INITIAL_MAP_KEY,
} from "../constants";
import type { WorldBootstrapData } from "../types";

export interface UseWorldBootstrapOptions {
  eventId: string;
  sessionId: string;
  onReady: () => void;
  onError: (error: unknown) => void;
}

export interface UseWorldBootstrapResult {
  data: WorldBootstrapData | null;
  isLoading: boolean;
  error: unknown;
}

export function playerWorldQueryKey(eventId: string, sessionId: string) {
  return ["player", "world", eventId, sessionId] as const;
}

export function useWorldBootstrap({
  eventId,
  sessionId,
  onReady,
  onError,
}: UseWorldBootstrapOptions): UseWorldBootstrapResult {
  const query = useQuery<WorldBootstrapData>({
    queryKey: playerWorldQueryKey(eventId, sessionId),
    queryFn: async () => {
      const [progression, spawnsData, bossesData] = await Promise.all([
        getProgression(sessionId),
        getMapSpawns(eventId, INITIAL_MAP_KEY),
        getEventBosses(eventId).catch(() => null),
      ]);

      const primaryBoss = bossesData?.bosses[0] ?? null;

      return {
        progression,
        mapSpawns: spawnsData.spawns,
        bossGate: primaryBoss
          ? {
              bossId: primaryBoss.bossId,
              bossName: primaryBoss.name,
              x: BOSS_GATE_POSITION.x,
              y: BOSS_GATE_POSITION.y,
              minimumScore: primaryBoss.minimumScore,
            }
          : undefined,
      };
    },
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    if (query.data) onReady();
  }, [query.data, onReady]);

  useEffect(() => {
    if (query.isError) onError(query.error);
  }, [query.isError, query.error, onError]);

  return {
    data: query.data ?? null,
    isLoading: query.isPending,
    error: query.error,
  };
}
