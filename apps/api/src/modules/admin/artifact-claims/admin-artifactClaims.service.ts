import { ok, type Result } from "@/shared/result.js";
import {
  buildPaginated,
  toSkipTake,
  type Paginated,
  type PaginationQuery,
} from "../shared/admin.pagination.js";
import type {
  AdminArtifactClaimDto,
  AdminArtifactClaimsRepository,
} from "./admin-artifactClaims.repository.js";

export const createAdminArtifactClaimsService = ({
  repo,
}: {
  repo: AdminArtifactClaimsRepository;
}) => {
  const listArtifactClaims = async (
    query: PaginationQuery & { eventId?: string | undefined },
  ): Promise<Result<Paginated<AdminArtifactClaimDto>, never>> => {
    const { skip, take } = toSkipTake(query);
    const { items, total } = await repo.list({
      eventId: query.eventId,
      skip,
      take,
    });
    return ok(buildPaginated(items, total, query));
  };

  return { listArtifactClaims };
};

export type AdminArtifactClaimsService = ReturnType<
  typeof createAdminArtifactClaimsService
>;
