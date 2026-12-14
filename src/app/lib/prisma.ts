import { PrismaPg } from "@prisma/adapter-pg";

import { env } from "../../config/env.js";
import { logger } from "./logger.js";
import { PrismaClient } from "../../generated/prisma/client.js";

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

export const prisma = new PrismaClient({
  adapter,
});

export const connectDatabase = async (): Promise<void> => {
  await prisma.$connect();

  await prisma.$queryRaw`SELECT 1`;

  logger.info("PostgreSQL connected successfully");
};

export const disconnectDatabase = async (): Promise<void> => {
  await prisma.$disconnect();

  logger.info("PostgreSQL disconnected successfully");
};
