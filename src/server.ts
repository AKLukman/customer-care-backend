import type { Server } from "node:http";

import app from "./app.js";

import { env } from "./config/env.js";
import { logger } from "./app/lib/logger.js";

import { connectDatabase, disconnectDatabase } from "./app/lib/prisma.js";

let server: Server | undefined;
let isShuttingDown = false;

const shutdown = async (signal: string, exitCode = 0): Promise<void> => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info({ signal }, "Shutting down application");

  const timeout = setTimeout(() => {
    logger.fatal("Graceful shutdown timed out");
    process.exit(1);
  }, 10_000);

  timeout.unref();

  try {
    if (server?.listening) {
      const activeServer = server;

      await new Promise<void>((resolve, reject) => {
        activeServer.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }

    await disconnectDatabase();

    logger.info("Application shut down successfully");

    clearTimeout(timeout);

    process.exit(exitCode);
  } catch (error) {
    logger.error({ err: error }, "Application shutdown failed");

    clearTimeout(timeout);

    process.exit(1);
  }
};

const bootstrap = async (): Promise<void> => {
  try {
    await connectDatabase();

    if (isShuttingDown) {
      return;
    }

    server = app.listen(env.PORT, () => {
      logger.info(
        {
          port: env.PORT,
          environment: env.NODE_ENV,
        },
        "Server started successfully",
      );
    });

    server.on("error", (error) => {
      logger.fatal({ err: error }, "HTTP server error");

      void shutdown("SERVER_ERROR", 1);
    });
  } catch (error) {
    logger.fatal({ err: error }, "Application startup failed");

    void shutdown("STARTUP_ERROR", 1);
  }
};

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

void bootstrap();
