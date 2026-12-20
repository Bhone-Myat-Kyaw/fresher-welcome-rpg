import { jwtVerify } from "jose";
import type { Request } from "express";
import type { AdminSessionVerifier } from "../shared/admin.auth.middleware.js";
import { ADMIN_JWT_SUBJECT } from "../shared/admin-identity.js";

export const ADMIN_COOKIE_NAME = "campus_rpg_admin";
export const ADMIN_SESSION_TTL_SEC = 12 * 60 * 60; 

const parseCookieValue = (
  cookieHeader: string | undefined,
  name: string,
): string | undefined => {
  if (!cookieHeader) return undefined;

  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  if (!match) return undefined;
  return decodeURIComponent(match.slice(name.length + 1));
};

export const createJwtAdminVerifier = ({
  secret,
}: {
  secret: string;
}): AdminSessionVerifier => {
  const encodedSecret = new TextEncoder().encode(secret);

  return {
    verifyCookieSession: async (req: Request) => {
      const token = parseCookieValue(req.headers.cookie, ADMIN_COOKIE_NAME);

      if (!token) {
        return { status: "UNAUTHENTICATED" };
      }

      try {
        const { payload } = await jwtVerify(token, encodedSecret, {
          algorithms: ["HS256"],
        });

        if (payload.role !== "admin") {
          return { status: "FORBIDDEN" };
        }

        return {
          status: "OK",
          adminUserId:
            typeof payload.sub === "string" && payload.sub.length > 0
              ? payload.sub
              : ADMIN_JWT_SUBJECT,
        };
      } catch {
        return { status: "UNAUTHENTICATED" };
      }
    },
  };
};
