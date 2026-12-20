import { z } from "zod";
import { adminLoginBodySchema as sharedAdminLoginBodySchema } from "@fresher/contracts";
import { env } from "@/config/env";

export const adminLoginBodySchema = sharedAdminLoginBodySchema.extend({
  email: z.literal(env.ADMIN_EMAIL),
});

export type AdminLoginBody = z.infer<typeof adminLoginBodySchema>;
