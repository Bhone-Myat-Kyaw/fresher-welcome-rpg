import type { Request, Response } from "express";
import { sendError, sendSuccess } from "@/shared/http-response.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type { listAdminArtifactClaimsQuerySchema } from "./admin-artifactClaims.schema.js";
import type { AdminArtifactClaimsService } from "./admin-artifactClaims.service.js";

export const createAdminArtifactClaimsController = ({
  service,
}: {
  service: AdminArtifactClaimsService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminArtifactClaimsQuerySchema
    >;
    const result = await service.listArtifactClaims(query);
    if (!result.ok) {
      return sendError(res, 500, {
        code: "INTERNAL_SERVER_ERROR",
        message: "Error getting score transaction list",
      });
    }
    sendSuccess(res, result.data);
  };

  return { list };
};
