import type { BossEncounterStatus } from "@fresher/contracts";
import { ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminBossEncounterDto,
  AdminBossEncountersRepository,
} from "./admin-bossEncounters.repository.js";

export const createAdminBossEncountersService = ({
  repo,
}: {
  repo: AdminBossEncountersRepository;
}) => {
  const listBossEncounters = async (
    query: PaginationQuery & {
      eventId?: string | undefined;
      status?: BossEncounterStatus | undefined;
    },
  ): Promise<Result<Paginated<AdminBossEncounterDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      status: query.status,
      skip,
      take,
    });
    return ok(buildPaginated(items, total, query));
  };

  return { listBossEncounters };
};

export type AdminBossEncountersService = ReturnType<
  typeof createAdminBossEncountersService
>;
