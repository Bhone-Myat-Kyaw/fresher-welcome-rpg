import { Router, Request, Response } from "express";
import { validateRequest } from "../../../shared/validate.middleware.js";
import type { ValidatedData } from "../../../shared/validate.middleware.js";
import type { WorldEventBus } from "../../../shared/world-events.js";
import { worldEventStreamParamsSchema } from "./world-event.schema.js";
import {
  createSseConnectionRegistry,
  type SseConnectionRegistry,
} from "@/shared/sse-connections.js";

export type WorldEventsModuleDeps = {
  worldEvents: WorldEventBus;
  sseConnections?: SseConnectionRegistry | undefined;
};

export const createWorldEventsModule = ({
  worldEvents,
  sseConnections = createSseConnectionRegistry(),
}: WorldEventsModuleDeps) => {
  const router = Router();

  router.get(
    "/stream/:eventId",
    validateRequest({ params: worldEventStreamParamsSchema }),
    (req: Request, res: Response) => {
      const { params } = res.locals.validated as ValidatedData<
        undefined,
        undefined,
        typeof worldEventStreamParamsSchema
      >;
      const { eventId } = params;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();


      res.write(`event: CONNECTED\ndata: ${JSON.stringify({ eventId })}\n\n`);

      const unsubscribe = worldEvents.subscribe((event) => {
        if (event.eventId !== eventId) return;
        if (event.type !== "ARTIFACT_CLAIMED") return;
        if (res.writableEnded || res.destroyed) return;
        res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      });


      const keepAliveTimer = setInterval(() => {
        if (res.writableEnded || res.destroyed) return;
        res.write(": keep-alive\n\n");
      }, 25_000);

      let closed = false;
      let unregister: () => void = () => {};
      const cleanup = (): void => {
        if (closed) return;
        closed = true;
        clearInterval(keepAliveTimer);
        unsubscribe();
        unregister();
        if (!res.writableEnded && !res.destroyed) {
          res.end();
        }
      };

      unregister = sseConnections.register(cleanup);

      req.on("close", cleanup);
      res.on("close", cleanup);
    },
  );

  return {
    router,
  };
};
