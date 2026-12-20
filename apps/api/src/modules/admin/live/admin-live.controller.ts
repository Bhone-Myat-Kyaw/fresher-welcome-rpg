import type { Request, Response } from "express";
import type { ValidatedData } from "@/shared/validate.middleware.js";
import {
  formatSseFrame,
  type AdminLiveBus,
  type AdminLiveFrame,
} from "./admin-live.bus.js";
import type { AdminLiveRepository } from "./admin-live.repository.js";
import type { adminLiveParamsSchema } from "./admin-live.schema.js";
import {
  createSseConnectionRegistry,
  type SseConnectionRegistry,
} from "@/shared/sse-connections.js";

const HEARTBEAT_INTERVAL_MS = 25_000;

export type AdminLiveControllerDeps = {
  repo: AdminLiveRepository;
  bus: AdminLiveBus;
  sseConnections?: SseConnectionRegistry | undefined;
  now?: () => Date;
};

export const createAdminLiveController = ({
  repo,
  bus,
  sseConnections = createSseConnectionRegistry(),
  now = () => new Date(),
}: AdminLiveControllerDeps) => {
  const stream = async (req: Request, res: Response): Promise<void> => {
    const { params } = res.locals.validated as ValidatedData<
      undefined,
      undefined,
      typeof adminLiveParamsSchema
    >;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    const writeFrame = (frame: AdminLiveFrame) => {
      if (!res.writableEnded && !res.destroyed) {
        res.write(formatSseFrame(frame));
      }
    };

    const currentTime = now();
    const stats = await repo.getInitialEventStats(params.eventId, currentTime);

    if (!stats) {
      writeFrame({
        type: "ERROR",
        code: "EVENT_NOT_FOUND",
        message: `Event '${params.eventId}' was not found.`,
      });
      res.end();
      return;
    }

    writeFrame({
      type: "CONNECTED",
      eventId: params.eventId,
      stats,
      serverTime: currentTime.toISOString(),
    });

    const unsubscribe = bus.subscribe(params.eventId, (frame) => {
      writeFrame(frame);
    });

    const heartbeatTimer = setInterval(() => {
      writeFrame({
        type: "HEARTBEAT",
        serverTime: now().toISOString(),
      });
    }, HEARTBEAT_INTERVAL_MS);

    let cleanedUp = false;
    let unregister: () => void = () => {};
    const cleanup = (): void => {
      if (cleanedUp) return;
      cleanedUp = true;
      clearInterval(heartbeatTimer);
      unsubscribe();
      unregister();
      if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    };

    unregister = sseConnections.register(cleanup);

    req.on("close", cleanup);
    res.on("close", cleanup);
  };

  return { stream };
};
