import { ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminParticipantDto,
  AdminParticipantsRepository,
} from "./admin-participants.repository.js";

export const createAdminParticipantsService = ({
  repo,
  now = () => new Date(),
}: {
  repo: AdminParticipantsRepository;
  now?: () => Date;
}) => {
  const listParticipants = async (
    query: PaginationQuery & {
      eventId?: string | undefined;
      search?: string | undefined;
    },
  ): Promise<Result<Paginated<AdminParticipantDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      search: query.search,
      skip,
      take,
      now: now(),
    });
    return ok(buildPaginated(items, total, query));
  };
  return { listParticipants };
};

export type AdminParticipantsService = ReturnType<
  typeof createAdminParticipantsService
>;
