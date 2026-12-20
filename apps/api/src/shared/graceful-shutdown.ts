import type { Server } from "node:http";
import type { Logger } from "./logger.js";
import type { SseConnectionRegistry } from "./sse-connections.js";

export type GracefulShutdownDeps = {
  server: Server;
  logger: Logger;
  sseConnections: SseConnectionRegistry;
  disconnectDatabase: () => Promise<void>;
  clearTimers?: () => void;
  timeoutMs?: number;
  exit?: (code: number) => void;
};






export const createGracefulShutdown = ({
  server,
  logger,
  sseConnections,
  disconnectDatabase,
  clearTimers = () => {},
  timeoutMs = 10_000,
  exit = (code) => process.exit(code),
}: GracefulShutdownDeps) => {
  let shuttingDown = false;
  let finishing = false;

  return (signal: string): void => {
    if (shuttingDown) {
      logger.warn("shutdown_already_in_progress", { signal });
      return;
    }
    shuttingDown = true;

    logger.info("shutdown_signal_received", { signal });
    clearTimers();

    const closedStreams = sseConnections.closeAll();
    logger.info("sse_streams_closed", { count: closedStreams });

    server.closeIdleConnections?.();

    const forceExitTimer = setTimeout(() => {
      finishing = true;
      logger.error("shutdown_timeout", { timeoutMs, signal });
      server.closeAllConnections?.();
      exit(1);
    }, timeoutMs);

    server.close((closeError?: Error) => {
      clearTimeout(forceExitTimer);
      if (finishing) {
        return;
      }
      finishing = true;

      if (closeError) {
        logger.error("http_server_close_failed", { error: closeError });
      }

      void disconnectDatabase()
        .then(() => {
          logger.info("database_disconnected");
        })
        .catch((disconnectError: unknown) => {
          logger.error("database_disconnect_failed", {
            error: disconnectError,
          });
        })
        .finally(() => {
          exit(closeError ? 1 : 0);
        });
    });
  };
};
