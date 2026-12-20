import { err, ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminSessionDto,
  AdminSessionsRepository,
} from "./admin-sessions.repository.js";
import { WorldEventBus } from "@/shared/world-events.js";

export type AdminSessionsError = {
  readonly type: "SESSION_NOT_FOUND";
  readonly id: string;
};

export const createAdminSessionsService = ({
  repo,
  worldEvents,
  now = () => new Date(),
}: {
  repo: AdminSessionsRepository;
  worldEvents?: WorldEventBus | undefined;
  now?: () => Date;
}) => {
  const listSessions = async (
    query: PaginationQuery & {
      eventId?: string | undefined;
      active?: boolean | undefined;
    },
  ): Promise<Result<Paginated<AdminSessionDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      active: query.active,
      skip,
      take,
      now: now(),
    });
    return ok(buildPaginated(items, total, query));
  };

  const forceEndSession = async (
    id: string,
  ): Promise<Result<{ ended: true }, AdminSessionsError>> => {
    const existing = await repo.findById(id);
    if (!existing) {
      return err({ type: "SESSION_NOT_FOUND", id });
    }

    const currentTime = now();
    const { activeSessionCount } = await repo.forceEnd(
      id,
      existing.eventId,
      currentTime,
    );

    worldEvents?.publish({
      type: "SESSION_ENDED",
      eventId: existing.eventId,
      sessionId: existing.id,
      eventParticipantId: existing.eventParticipantId,
      displayName: existing.displayName,
      reason: "FORCED",
      endedAt: currentTime,
      activeSessionCount,
    });

    return ok({ ended: true });
  };

  return { listSessions, forceEndSession };
};

export type AdminSessionsService = ReturnType<
  typeof createAdminSessionsService
>;
