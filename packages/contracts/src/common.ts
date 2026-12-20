import { z } from "zod";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

export const paginatedSchema = <TItem extends z.ZodType>(
  itemSchema: TItem,
) =>
  z.object({
    items: z.array(itemSchema),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });

export const eventIdParamsSchema = z.object({
  eventId: z.uuid(),
});

export const deletedResponseSchema = z.object({
  deleted: z.literal(true),
});
export type DeletedResponse = z.infer<typeof deletedResponseSchema>;

export const endedResponseSchema = z.object({
  ended: z.literal(true),
});
export type EndedResponse = z.infer<typeof endedResponseSchema>;
