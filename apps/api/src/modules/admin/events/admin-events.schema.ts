import { adminEventIdParamsSchema } from "@fresher/contracts";

export {
  createAdminEventBodySchema,
  eventStatusSchema,
  listAdminEventsQuerySchema,
  transitionEventStatusBodySchema,
  updateAdminEventBodySchema,
} from "@fresher/contracts";

export const eventIdParamsSchema = adminEventIdParamsSchema;
