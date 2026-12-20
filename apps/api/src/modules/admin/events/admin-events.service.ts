import type {
  AdminEventDto,
  AdminEventSnapshotResponse,
  EventStatus,
} from "@fresher/contracts";
import { err, ok, type Result } from "@/shared/result.js";

import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";

import type { AdminEventsRepository } from "./admin-events.repository.js";
import { WorldEventBus } from "@/shared/world-events.js";

export type AdminEventsError =
  | { readonly type: "EVENT_NOT_FOUND"; readonly id: string }
  | {
      readonly type: "EVENT_INVALID_TRANSITION";
      readonly from: EventStatus;
      readonly to?: EventStatus;
      readonly reason?: string;
    }
  | {
      readonly type: "EVENT_ALREADY_IN_STATUS";
      readonly status: EventStatus;
    }
  | {
      readonly type: "EVENT_HAS_ACTIVE_SESSIONS";
      readonly activeSessionCount: number;
    }
  | { readonly type: "EVENT_NOT_ENDED"; readonly status: EventStatus }
  | {
      readonly type: "INVALID_DATE_RANGE";
      readonly message: string;
    };

const ALLOWED_STATUS_TRANSITIONS: Record<
  EventStatus,
  Array<"ACTIVE" | "ENDED" | "ARCHIVED">
> = {
  DRAFT: ["ACTIVE"],
  ACTIVE: ["ENDED"],
  ENDED: ["ARCHIVED"],
  ARCHIVED: [],
};

export type AdminEventsServiceDeps = {
  repo: AdminEventsRepository;
  worldEvents?: WorldEventBus | undefined;
  now?: () => Date;
};

export const createAdminEventsService = ({
  repo,
  worldEvents,
  now = () => new Date(),
}: AdminEventsServiceDeps) => {
  const listEvents = async (
    query: PaginationQuery & { status?: EventStatus | undefined },
  ): Promise<Result<Paginated<AdminEventDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      status: query.status,
      skip,
      take,
      now: now(),
    });

    return ok(buildPaginated(items, total, query));
  };

  const getEventById = async (
    id: string,
  ): Promise<Result<AdminEventDto, AdminEventsError>> => {
    const event = await repo.findById(id, now());

    if (!event) {
      return err({ type: "EVENT_NOT_FOUND", id: id });
    }

    return ok(event);
  };

  const createEvent = async (input: {
    name: string;
    startsAt: string;
    endsAt: string;
  }): Promise<Result<AdminEventDto, AdminEventsError>> => {
    const created = await repo.create(
      {
        name: input.name,
        startsAt: new Date(input.startsAt),
        endsAt: new Date(input.endsAt),
      },
      now(),
    );

    return ok(created);
  };

  const updateEvent = async (
    id: string,
    patch: {
      name?: string | undefined;
      startsAt?: string | undefined;
      endsAt?: string | undefined;
    },
  ): Promise<Result<AdminEventDto, AdminEventsError>> => {
    const currentTime = now();
    const existing = await repo.findById(id, currentTime);

    if (!existing) {
      return err({ type: "EVENT_NOT_FOUND", id });
    }

    if (existing.status === "ARCHIVED") {
      return err({
        type: "EVENT_INVALID_TRANSITION",
        from: existing.status,
        reason: "Cannot edit an ARCHIVED event",
      });
    }

    const nextStartsAt = patch.startsAt
      ? new Date(patch.startsAt)
      : new Date(existing.startsAt);

    const nextEndsAt = patch.endsAt
      ? new Date(patch.endsAt)
      : new Date(existing.endsAt);

    if (nextEndsAt <= nextStartsAt) {
      return err({
        type: "INVALID_DATE_RANGE",
        message: "endsAt must be after startsAt.",
      });
    }

    const updated = await repo.update(
      id,
      {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.startsAt !== undefined ? { startsAt: nextStartsAt } : {}),
        ...(patch.endsAt !== undefined ? { endsAt: nextEndsAt } : {}),
      },
      currentTime,
    );

    return ok(updated);
  };

  const transitionEventStatus = async (
    id: string,
    targetStatus: "ACTIVE" | "ENDED" | "ARCHIVED",
  ): Promise<Result<AdminEventDto, AdminEventsError>> => {
    const currentTime = now();
    const existing = await repo.findById(id, currentTime);

    if (!existing) {
      return err({ type: "EVENT_NOT_FOUND", id });
    }

    if (existing.status === targetStatus) {
      return err({ type: "EVENT_ALREADY_IN_STATUS", status: targetStatus });
    }

    if (!ALLOWED_STATUS_TRANSITIONS[existing.status].includes(targetStatus)) {
      return err({
        type: "EVENT_INVALID_TRANSITION",
        from: existing.status,
        to: targetStatus,
      });
    }

    if (targetStatus === "ENDED" && existing.stats.activeSessionCount > 0) {
      return err({
        type: "EVENT_HAS_ACTIVE_SESSIONS",
        activeSessionCount: existing.stats.activeSessionCount,
      });
    }

    const updated = await repo.transitionStatus(id, targetStatus, currentTime);
    worldEvents?.publish({
      type: "EVENT_STATUS_CHANGED",
      eventId: id,
      status: targetStatus,
      changedAt: currentTime,
    });
    return ok(updated);
  };

  const recaptureSnapshot = async (
    id: string,
  ): Promise<Result<AdminEventSnapshotResponse, AdminEventsError>> => {
    const currentTime = now();
    const existing = await repo.findById(id, currentTime);
    if (!existing) return err({ type: "EVENT_NOT_FOUND", id });

    if (existing.status !== "ENDED") {
      return err({ type: "EVENT_NOT_ENDED", status: existing.status });
    }

    const result = await repo.recaptureSnapshot(id, currentTime);
    return ok({
      eventId: id,
      snapshotCount: result.snapshotCount,
      awardCount: result.awardCount,
      capturedAt: currentTime.toISOString(),
    });
  };

  return {
    listEvents,
    getEventById,
    createEvent,
    updateEvent,
    transitionEventStatus,
    recaptureSnapshot,
  };
};

export type AdminEventsService = ReturnType<typeof createAdminEventsService>;
