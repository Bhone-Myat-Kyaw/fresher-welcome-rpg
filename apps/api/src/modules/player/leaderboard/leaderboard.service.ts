import { Result, ok, err } from "../../../shared/result.js";
import type {
  LeaderboardEntryDto,
  LeaderboardResponse,
} from "@fresher/contracts";
import type { LeaderboardRepository } from "./leaderboard.repository.js";

export type {
  LeaderboardEntryDto,
  LeaderboardResponse,
} from "@fresher/contracts";

export type LeaderboardError = {
  readonly type: "EVENT_NOT_FOUND";
  readonly eventId: string;
};

export type LeaderboardServiceDeps = {
  repo: LeaderboardRepository;
  now?: () => Date;
};

export const createLeaderboardService = ({
  repo,
  now = () => new Date(),
}: LeaderboardServiceDeps) => {
  const getActiveLeaderboard = async (
    eventId: string,
    limit = 20,
  ): Promise<Result<LeaderboardResponse, LeaderboardError>> => {
    const exists = await repo.eventExists(eventId);
    if (!exists) {
      return err({ type: "EVENT_NOT_FOUND", eventId });
    }

    const { totalActive, rows } = await repo.findActiveLeaderboard(
      eventId,
      now(),
      limit,
    );

    const entries: LeaderboardEntryDto[] = rows.map((row, index) => ({
      rank: index + 1,
      participantId: row.id,
      displayName: row.displayName,
      characterPreset: row.characterPreset,
      scoreTotal: row.scoreTotal,
    }));

    return ok({
      eventId,
      activePlayerCount: totalActive,
      entries,
    });
  };

  return {
    getActiveLeaderboard,
  };
};

export type LeaderboardService = ReturnType<typeof createLeaderboardService>;
