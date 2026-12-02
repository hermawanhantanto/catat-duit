import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set.");
}

const POOL_MAX_CONNECTIONS = 5;

const adapter = new PrismaPg({
  connectionString,
  max: POOL_MAX_CONNECTIONS,
});

declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.prisma ??
  new PrismaClient({
    adapter,
  });

// WHY: Reuse a single PrismaClient and pg pool across warm serverless invocations and dev reloads
globalThis.prisma = prisma;
