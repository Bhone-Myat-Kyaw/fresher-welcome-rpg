import type { Request, Response } from "express";
import { sendSuccess } from "@/shared/http-response.js";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import type { listAdminBossEncountersQuerySchema } from "./admin-bossEncounters.schema.js";
import type { AdminBossEncountersService } from "./admin-bossEncounters.service.js";

export const createAdminBossEncountersController = ({
  service,
}: {
  service: AdminBossEncountersService;
}) => {
  const list = async (_req: Request, res: Response): Promise<void> => {
    const { query } = res.locals.validated as ValidatedData<
      undefined,
      typeof listAdminBossEncountersQuerySchema
    >;
    const result = await service.listBossEncounters(query);
    if (!result.ok) {
      return;
    }
    sendSuccess(res, result.data);
  };

  return { list };
};
