import { PrismaClient } from "@prisma/client";

// Singleton pattern so hot-reload in dev (and serverless warm invocations)
// don't exhaust database connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
