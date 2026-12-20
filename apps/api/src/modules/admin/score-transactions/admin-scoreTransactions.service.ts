import type { ScoreSourceType } from "@fresher/contracts";
import { ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminScoreTransactionDto,
  AdminScoreTransactionsRepository,
} from "./admin-scoreTransactions.repository.js";

export const createAdminScoreTransactionsService = ({
  repo,
}: {
  repo: AdminScoreTransactionsRepository;
}) => {
  const listScoreTransactions = async (
    query: PaginationQuery & {
      eventId?: string | undefined;
      participantId?: string | undefined;
      sourceType?: ScoreSourceType | undefined;
      idempotencyKey?: string | undefined;
    },
  ): Promise<Result<Paginated<AdminScoreTransactionDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      participantId: query.participantId,
      sourceType: query.sourceType,
      idempotencyKey: query.idempotencyKey,
      skip,
      take,
    });
    return ok(buildPaginated(items, total, query));
  };

  return { listScoreTransactions };
};

export type AdminScoreTransactionsService = ReturnType<
  typeof createAdminScoreTransactionsService
>;
