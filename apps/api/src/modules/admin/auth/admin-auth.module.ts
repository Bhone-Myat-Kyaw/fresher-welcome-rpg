import { Router, type RequestHandler } from "express";
import { createRequireAdminMiddlewares } from "../shared/admin.auth.middleware.js";
import { createJwtAdminVerifier } from "./admin-jwt.verifier.js";
import { createAdminAuthService } from "./admin-auth.service.js";
import { createAdminAuthController } from "./admin-auth.controller.js";
import { validateRequest } from "@/shared/validate.middleware.js";
import { adminLoginBodySchema } from "./admin-auth.schema.js";
import { env } from "@/config/env.js";
import { logger } from "@/shared/logger.js";
import { createRateLimiter } from "@/shared/rate-limit.middleware.js";

type AdminAuthModuleDeps = {
  adminPassword: string;
  cookieSecret: string;
  isProduction: boolean;
  loginRateLimiter?: RequestHandler | undefined;
};

export const createAdminAuthModule = ({
  adminPassword,
  isProduction,
  cookieSecret,
  loginRateLimiter,
}: AdminAuthModuleDeps) => {
  const verifier = createJwtAdminVerifier({ secret: cookieSecret });
  const requireAdmin = createRequireAdminMiddlewares({ verifier });
  const service = createAdminAuthService({
    adminPassword,
    cookieSecret,
  });
  const controller = createAdminAuthController({ service, isProduction });
  const adminLoginRateLimiter =
    loginRateLimiter ??
    createRateLimiter({
      name: "admin_login",
      windowMs: env.RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS,
      limit: env.RATE_LIMIT_ADMIN_LOGIN_MAX,
      logger,
    });

  const router = Router();
  router.post(
    "/login",
    adminLoginRateLimiter,
    validateRequest({ body: adminLoginBodySchema }),
    controller.login,
  );
  router.post("/logout", controller.logout);
  router.get("/me", requireAdmin.auth, controller.me);

  return {
    router,
    requireAdmin,
  };
};
