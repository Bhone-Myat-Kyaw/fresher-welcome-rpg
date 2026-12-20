
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";
import { createApp } from "./app.js";
import { logger } from "./shared/logger.js";
import { createGracefulShutdown } from "./shared/graceful-shutdown.js";

const SESSION_CLEANUP_INTERVAL_MS = 60_000;

const bootstrap = async () => {
  try {

    await prisma.$connect();
    logger.info("database_connected");


    const { app, services, sseConnections } = createApp({ db: prisma });


    const cleanupTimer = setInterval(() => {
      void services.sessionService.cleanupExpiredSessions().catch((error) => {
        logger.error("session_cleanup_failed", { error });
      });
    }, SESSION_CLEANUP_INTERVAL_MS);


    const server = app.listen(env.PORT, () => {
      logger.info("server_started", {
        port: env.PORT,
        environment: env.NODE_ENV,
      });
    });



    const shutdown = createGracefulShutdown({
      server,
      logger,
      sseConnections,
      clearTimers: () => {
        clearInterval(cleanupTimer);
      },
      disconnectDatabase: async () => {
        await prisma.$disconnect();
      },
      timeoutMs: env.SHUTDOWN_TIMEOUT_MS,
    });

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.error("server_start_failed", { error });
    await prisma.$disconnect();
    process.exit(1);
  }
};

void bootstrap();






