import type { NextFunction, Request, Response } from "express";
import { sendError } from "@/shared/http-response.js";

export interface AdminSessionVerifier {
  verifyCookieSession: (
    req: Request,
  ) => Promise<
    | { status: "OK"; adminUserId: string }
    | { status: "UNAUTHENTICATED" }
    | { status: "FORBIDDEN" }
  >;
}

export const createRequireAdminMiddlewares = ({
  verifier,
}: {
  verifier: AdminSessionVerifier;
}) => {
  const auth = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = await verifier.verifyCookieSession(req);

      if (auth.status === "UNAUTHENTICATED") {
        sendError(res, 401, {
          code: "UNAUTHENTICATED",
          message: "Admin authentication required",
          details: {},
        });
        return;
      }

      if (auth.status === "FORBIDDEN") {
        sendError(res, 403, {
          code: "FORBIDDEN",
          message: "Admin privileges required",
          details: {},
        });
        return;
      }

      res.locals.adminUserId = auth.adminUserId;
      next();
    } catch (error) {
      next(error);
    }
  };

  return { auth };
};
