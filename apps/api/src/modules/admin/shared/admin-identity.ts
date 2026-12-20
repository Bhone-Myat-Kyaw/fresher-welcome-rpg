import { env } from "@/config/env.js";

export const ADMIN_JWT_SUBJECT = "admin";
export const ADMIN_DISPLAY_NAME = "System";

export const createAdminIdentity = (
  adminUserId: string = ADMIN_JWT_SUBJECT,
) => ({
  id: adminUserId,
  email: env.ADMIN_EMAIL,
  displayName: ADMIN_DISPLAY_NAME,
});
