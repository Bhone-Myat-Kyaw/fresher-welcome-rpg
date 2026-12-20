import crypto from "node:crypto";
import { SignJWT } from "jose";
import { ADMIN_SESSION_TTL_SEC } from "./admin-jwt.verifier.js";
import { ADMIN_JWT_SUBJECT } from "../shared/admin-identity.js";
import { ok, type Result } from "@/shared/result.js";

export type AdminAuthError = { type: "INVALID_CREDENTIALS" };
export type AdminAuthServiceDeps = {
  adminPassword: string;
  cookieSecret: string;
};

export const createAdminAuthService = ({
  adminPassword,
  cookieSecret,
}: AdminAuthServiceDeps) => {
  const encodedSecret = new TextEncoder().encode(cookieSecret);

  const login = async (
    password: string,
  ): Promise<Result<{ token: string }, AdminAuthError>> => {
    const providedBuff = Buffer.from(password);
    const expectedBuff = Buffer.from(adminPassword);

    const isMatch =
      providedBuff.length === expectedBuff.length &&
      crypto.timingSafeEqual(providedBuff, expectedBuff);

    if (!isMatch) {
      return {
        ok: false,
        error: { type: "INVALID_CREDENTIALS" },
      };
    }

    const token = await new SignJWT({ role: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(ADMIN_JWT_SUBJECT)
      .setIssuedAt()
      .setExpirationTime(`${ADMIN_SESSION_TTL_SEC}s`)
      .sign(encodedSecret);

    return ok({ token });
  };

  return { login };
};

export type AdminAuthService = ReturnType<typeof createAdminAuthService>;
