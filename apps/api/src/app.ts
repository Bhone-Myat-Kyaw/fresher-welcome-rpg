import express, { Request, Response } from "express";
import helmet from "helmet";
import { Scalar } from "@scalar/express-api-reference";
import { env } from "./config/env.js";
import type { DbClient } from "./db/prisma.js";
import { sendError, sendSuccess } from "./shared/http-response.js";
import {
  notFoundHandler,
  unexpectedErrorHandler,
} from "./shared/error-handler.js";
import { buildOpenApiDocument } from "@/docs/openapi.js";
import { logger } from "./shared/logger.js";
import { requestIdMiddleware } from "./shared/request-id.middleware.js";
import { createRequestLoggerMiddleware } from "./shared/request-logger.middleware.js";
import { createCorsMiddleware } from "./shared/cors.middleware.js";
import { createSseConnectionRegistry } from "./shared/sse-connections.js";
import { createWorldEventBus } from "./shared/world-events.js";
import { createPlayerRoutes } from "./routes/player.routes.js";
import { createAdminRoutes } from "./routes/admin.routes.js";

const JSON_BODY_LIMIT = "100kb";

export type AppDeps = {
  db: DbClient;
};

export const createApp = ({ db }: AppDeps) => {
  const app = express();
  const sseConnections = createSseConnectionRegistry();

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(requestIdMiddleware);
  app.use(createRequestLoggerMiddleware({ logger }));
  app.use(
    helmet(
      env.NODE_ENV === "production"
        ? {}
        : { contentSecurityPolicy: false },
    ),
  );
  app.use(createCorsMiddleware(env.CORS_ORIGINS));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  const live = (_req: Request, res: Response): void => {
    sendSuccess(res, {
      status: "ok",
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  };

  const ready = async (_req: Request, res: Response): Promise<void> => {
    try {
      await db.$queryRaw`SELECT 1`;
    } catch {
      sendError(res, 503, {
        code: "SERVICE_UNAVAILABLE",
        message: "Database is not reachable.",
      });
      return;
    }

    sendSuccess(res, {
      status: "ok",
      environment: env.NODE_ENV,
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  };

  app.get("/health", ready);
  app.get("/health/live", live);
  app.get("/health/ready", ready);

  const worldEvents = createWorldEventBus();
  const playerRoutes = createPlayerRoutes({ db, worldEvents, sseConnections });
  const adminRoutes = createAdminRoutes({ db, worldEvents, sseConnections });

  app.use("/api", playerRoutes.router);
  app.use("/api/admin", adminRoutes.router);

  if (env.NODE_ENV !== "production") {
    const openApiSpec = buildOpenApiDocument();

    app.get("/openapi.json", (_req, res) => {
      res.json(openApiSpec);
    });

    app.use(
      "/docs",
      Scalar({
        spec: { content: openApiSpec },
        theme: "purple",
      }),
    );
  }


  app.use(notFoundHandler);
  app.use(unexpectedErrorHandler);

  return {
    app,
    services: {
      sessionService: playerRoutes.sessionService,
    },
    sseConnections,
  };
};
