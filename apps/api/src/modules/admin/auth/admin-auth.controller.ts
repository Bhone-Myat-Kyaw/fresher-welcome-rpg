import type { Request, Response } from "express";
import type { adminLoginBodySchema } from "./admin-auth.schema.js";
import type { AdminAuthError, AdminAuthService } from "./admin-auth.service.js";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SEC,
} from "./admin-jwt.verifier.js";
import { sendSuccess } from "@/shared/http-response.js";
import { createErrorHandler } from "@/shared/error-mapper.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import { env } from "@/config/env.js";
import {
  ADMIN_JWT_SUBJECT,
  createAdminIdentity,
} from "../shared/admin-identity.js";

type AdminAuthControllerDeps = {
  service: AdminAuthService;
  isProduction: boolean;
};
const sendAuthError = createErrorHandler<AdminAuthError>({
  INVALID_CREDENTIALS: () => ({
    status: 401,
    code: "UNAUTHENTICATED",
    message: "Invalid admin password",
    details: {},
  }),
});

export const createAdminAuthController = ({
  service,
  isProduction = env.NODE_ENV === "production",
}: AdminAuthControllerDeps) => {
  const login = async (_req: Request, res: Response): Promise<void> => {
    const { body } = res.locals.validated as ValidatedData<
      typeof adminLoginBodySchema
    >;

    const result = await service.login(body.password);
    if (!result.ok) {
      sendAuthError(res, result.error);
      return;
    }

    res.cookie(ADMIN_COOKIE_NAME, result.data.token, {
      httpOnly: true,
      sameSite: isProduction ? "strict" : "lax",
      secure: isProduction,
      maxAge: ADMIN_SESSION_TTL_SEC * 1000,
      path: "/",
    });

    sendSuccess(res, { user: createAdminIdentity() });
  };

  const logout = (_req: Request, res: Response): void => {
    res.clearCookie(ADMIN_COOKIE_NAME, { path: "/" });
    sendSuccess(res, { loggedOut: true });
  };

  const me = (_req: Request, res: Response): void => {
    const adminUserId: unknown = res.locals.adminUserId;
    sendSuccess(res, {
      user: createAdminIdentity(
        typeof adminUserId === "string" && adminUserId.length > 0
          ? adminUserId
          : ADMIN_JWT_SUBJECT,
      ),
    });
  };

  return { login, logout, me };
};
