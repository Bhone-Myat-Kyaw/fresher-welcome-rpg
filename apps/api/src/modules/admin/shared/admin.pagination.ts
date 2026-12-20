import type { Paginated, PaginationQuery } from "@fresher/contracts";

export { paginationQuerySchema, type Paginated, type PaginationQuery } from "@fresher/contracts";

export const toSkipTake = ({ page, pageSize }: PaginationQuery) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export const buildPaginated = <T>(
  items: T[],
  total: number,
  { page, pageSize }: PaginationQuery,
): Paginated<T> => ({
  items,
  pageSize,
  page,
  total,
});
