import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// ---------------------------------------------------------------------------
// Singleton Prisma Client — Prisma v7 adapter-based setup
// ---------------------------------------------------------------------------
// Prisma v7 requires a database adapter instead of a URL in the schema.
// We use @prisma/adapter-pg which connects via the pg (node-postgres) driver.
//
// The DATABASE_URL is already read by prisma.config.ts for migrations. Here
// we read it again for the runtime client connection.
//
// Next.js hot-reload in development would exhaust the connection pool without
// the globalThis singleton pattern below.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
